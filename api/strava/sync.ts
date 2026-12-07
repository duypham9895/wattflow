import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  getSupabaseAdmin,
  requireAuthUser,
  UnauthorizedError,
} from '../_lib/supabaseAdmin.js';

const CYCLING_SPORT_TYPES = new Set(['Ride', 'VirtualRide', 'GravelRide']);
const MAX_STRAVA_PAGES = 3;
const STRAVA_PER_PAGE = 50;

export interface StravaActivity {
  id: number;
  name?: string;
  type?: string;
  sport_type?: string;
  trainer?: boolean;
  start_date?: string;
  start_date_local?: string;
  elapsed_time?: number;
  moving_time?: number;
  distance?: number;
  total_elevation_gain?: number;
  average_heartrate?: number;
  max_heartrate?: number;
  average_watts?: number;
  weighted_average_watts?: number;
  max_watts?: number;
  device_watts?: boolean;
  average_cadence?: number;
  calories?: number;
  kilojoules?: number;
}

export interface MappedStravaActivity {
  transientActivity: Record<string, unknown>;
  logFields: {
    stravaActivityId: number;
    workoutDate: string;
    durationMin: number | null;
    distanceKm: number | null;
    avgHr: number | null;
    avgWatts: number | null;
    calories: number | null;
  };
}

export function mapStravaSummaryToTransientActivity(
  act: StravaActivity,
  transientExpiresAt: string,
): MappedStravaActivity | null {
  if (!act.start_date_local) return null;
  const workoutDate = act.start_date_local.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(workoutDate)) return null;

  const movingSec = act.moving_time ? Math.round(act.moving_time) : 0;
  const durationSec = act.elapsed_time ? Math.round(act.elapsed_time) : movingSec;
  const durationMin = movingSec > 0 ? Math.round(movingSec / 60) : null;
  const distanceKm = act.distance ? Number((act.distance / 1000).toFixed(2)) : null;
  const avgHr = act.average_heartrate ? Math.round(act.average_heartrate) : null;
  const maxHr = act.max_heartrate ? Math.round(act.max_heartrate) : null;
  const hasPowerMeter = act.device_watts === true;
  const avgWatts =
    hasPowerMeter && act.average_watts ? Math.round(act.average_watts) : null;
  const normalizedPower =
    hasPowerMeter && act.weighted_average_watts
      ? Math.round(act.weighted_average_watts)
      : avgWatts;
  const maxWatts =
    hasPowerMeter && act.max_watts ? Math.round(act.max_watts) : null;
  const kilojoules =
    hasPowerMeter && act.kilojoules ? Math.round(act.kilojoules) : null;
  const calories = act.calories
    ? Math.round(act.calories)
    : kilojoules
      ? kilojoules
      : null;
  const isIndoor = Boolean(
    act.trainer ||
      act.sport_type === 'VirtualRide' ||
      act.type === 'VirtualRide',
  );

  return {
    transientActivity: {
      id: `strava-${act.id}`,
      source: 'strava',
      externalId: `strava:${act.id}`,
      name: act.name || (isIndoor ? 'Virtual Ride' : 'Outdoor Ride'),
      startTimeIso: act.start_date || act.start_date_local,
      workoutDate,
      isIndoor,
      durationSec,
      movingSec,
      distanceKm,
      elevationGainM:
        typeof act.total_elevation_gain === 'number'
          ? Math.round(act.total_elevation_gain)
          : null,
      avgWatts,
      normalizedPower,
      maxWatts,
      hasPowerMeter,
      kilojoules,
      avgHr,
      maxHr,
      avgCadence: act.average_cadence ? Math.round(act.average_cadence) : null,
      stravaTransientExpiresAt: transientExpiresAt,
    },
    logFields: {
      stravaActivityId: act.id,
      workoutDate,
      durationMin,
      distanceKm,
      avgHr,
      avgWatts,
      calories,
    },
  };
}

export async function fetchStravaCyclingActivitiesWindow(
  accessToken: string,
  afterEpoch: number,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true; activities: StravaActivity[] } | { ok: false; status: number }> {
  const all: StravaActivity[] = [];
  const seenIds = new Set<number>();

  for (let page = 1; page <= MAX_STRAVA_PAGES; page += 1) {
    const resp = await fetchImpl(
      `https://www.strava.com/api/v3/athlete/activities?after=${afterEpoch}&per_page=${STRAVA_PER_PAGE}&page=${page}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    if (!resp.ok) {
      return { ok: false, status: resp.status };
    }
    const batch = (await resp.json()) as StravaActivity[];
    if (!Array.isArray(batch) || batch.length === 0) {
      break;
    }
    for (const act of batch) {
      if (act && typeof act.id === 'number' && !seenIds.has(act.id)) {
        seenIds.add(act.id);
        all.push(act);
      }
    }
    if (batch.length < STRAVA_PER_PAGE) {
      break;
    }
  }

  return {
    ok: true,
    activities: all.filter(
      (a) =>
        CYCLING_SPORT_TYPES.has(a.sport_type ?? '') ||
        CYCLING_SPORT_TYPES.has(a.type ?? ''),
    ),
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await requireAuthUser(req);
    const admin = getSupabaseAdmin();

    const { data: conn, error: connErr } = await admin
      .from('strava_connections')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (connErr || !conn) {
      return res.status(400).json({ error: 'Strava account not connected' });
    }

    let accessToken = String(conn.access_token);
    const nowSec = Math.floor(Date.now() / 1000);

    // Refresh token proactively when expired or within 5 minutes of expiry
    if (Number(conn.expires_at) <= nowSec + 300) {
      const clientId = process.env.STRAVA_CLIENT_ID;
      const clientSecret = process.env.STRAVA_CLIENT_SECRET;
      if (!clientId || !clientSecret) {
        return res.status(500).json({ error: 'Missing Strava client configuration' });
      }
      const refreshResp = await fetch('https://www.strava.com/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'refresh_token',
          refresh_token: conn.refresh_token,
        }),
      });
      if (!refreshResp.ok) {
        return res.status(502).json({ error: 'Failed to refresh Strava token' });
      }
      const refreshed = (await refreshResp.json()) as {
        access_token?: string;
        refresh_token?: string;
        expires_at?: number;
      };
      if (!refreshed.access_token || !refreshed.refresh_token || !refreshed.expires_at) {
        return res.status(502).json({ error: 'Invalid Strava refresh response' });
      }
      accessToken = refreshed.access_token;
      await admin
        .from('strava_connections')
        .update({
          access_token: refreshed.access_token,
          refresh_token: refreshed.refresh_token,
          expires_at: refreshed.expires_at,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id);
    }

    // Fetch active cycle
    const { data: cycles } = await admin
      .from('cycles')
      .select('id, start_date, total_weeks, status')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1);

    const activeCycle = cycles?.[0];
    if (!activeCycle) {
      return res.status(400).json({ error: 'No active training cycle found' });
    }

    // Strava API Policy (June 1, 2026) §6.2 & §5.5: transient 7-day window, zero Persistent Index
    const afterEpoch = nowSec - 7 * 86_400;
    const windowRes = await fetchStravaCyclingActivitiesWindow(accessToken, afterEpoch);
    if (!windowRes.ok) {
      return res.status(502).json({ error: 'Strava activities fetch failed' });
    }

    const transientExpiresAt = new Date((nowSec + 7 * 86_400) * 1000).toISOString();
    const updatedLogs: Array<Record<string, unknown>> = [];
    const transientActivities: Array<Record<string, unknown>> = [];

    for (const act of windowRes.activities) {
      const mapped = mapStravaSummaryToTransientActivity(act, transientExpiresAt);
      if (!mapped) continue;

      transientActivities.push(mapped.transientActivity);
      const { logFields } = mapped;

      // Avoid duplicate insertion if same strava_activity_id already synced
      const { data: dupCheck } = await admin
        .from('workout_logs')
        .select('id')
        .eq('strava_activity_id', logFields.stravaActivityId)
        .maybeSingle();

      if (dupCheck) continue;

      const { data: upserted, error: upErr } = await admin
        .from('workout_logs')
        .upsert(
          {
            user_id: user.id,
            cycle_id: activeCycle.id,
            workout_date: logFields.workoutDate,
            completed: true,
            strava_activity_id: logFields.stravaActivityId,
            duration_min: logFields.durationMin,
            distance_km: logFields.distanceKm,
            avg_hr: logFields.avgHr,
            avg_watts: logFields.avgWatts,
            calories: logFields.calories,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,cycle_id,workout_date' },
        )
        .select('*')
        .single();

      if (!upErr && upserted) {
        updatedLogs.push(upserted as Record<string, unknown>);
      }
    }

    const lastSyncedAt = new Date().toISOString();
    await admin
      .from('strava_connections')
      .update({ last_synced_at: lastSyncedAt, updated_at: lastSyncedAt })
      .eq('user_id', user.id);

    return res.status(200).json({
      syncedCount: updatedLogs.length,
      lastSyncedAt,
      updatedLogs,
      transientActivities,
    });
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return res.status(401).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Strava sync failed' });
  }
}
