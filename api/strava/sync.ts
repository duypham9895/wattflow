import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  getSupabaseAdmin,
  requireAuthUser,
  UnauthorizedError,
} from '../_lib/supabaseAdmin.js';

const CYCLING_SPORT_TYPES = new Set(['Ride', 'VirtualRide', 'GravelRide']);

interface StravaActivity {
  id: number;
  type?: string;
  sport_type?: string;
  start_date_local?: string;
  moving_time?: number;
  distance?: number;
  average_heartrate?: number;
  average_watts?: number;
  calories?: number;
  kilojoules?: number;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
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

    const afterEpoch = nowSec - 14 * 86_400;
    const actResp = await fetch(
      `https://www.strava.com/api/v3/athlete/activities?after=${afterEpoch}&per_page=50`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );

    if (!actResp.ok) {
      return res.status(502).json({ error: 'Strava activities fetch failed' });
    }

    const activities = (await actResp.json()) as StravaActivity[];
    const cyclingActivities = activities.filter(
      (a) =>
        CYCLING_SPORT_TYPES.has(a.sport_type ?? '') ||
        CYCLING_SPORT_TYPES.has(a.type ?? ''),
    );

    const updatedLogs: Array<Record<string, unknown>> = [];
    for (const act of cyclingActivities) {
      if (!act.start_date_local) continue;
      const workoutDate = act.start_date_local.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(workoutDate)) continue;

      const durationMin = act.moving_time ? Math.round(act.moving_time / 60) : null;
      const distanceKm = act.distance ? Number((act.distance / 1000).toFixed(2)) : null;
      const avgHr = act.average_heartrate ? Math.round(act.average_heartrate) : null;
      const avgWatts = act.average_watts ? Math.round(act.average_watts) : null;
      const calories = act.calories
        ? Math.round(act.calories)
        : act.kilojoules
          ? Math.round(act.kilojoules)
          : null;

      // Avoid duplicate insertion if same strava_activity_id already synced
      const { data: dupCheck } = await admin
        .from('workout_logs')
        .select('id')
        .eq('strava_activity_id', act.id)
        .maybeSingle();

      if (dupCheck) continue;

      const { data: upserted, error: upErr } = await admin
        .from('workout_logs')
        .upsert(
          {
            user_id: user.id,
            cycle_id: activeCycle.id,
            workout_date: workoutDate,
            completed: true,
            strava_activity_id: act.id,
            duration_min: durationMin,
            distance_km: distanceKm,
            avg_hr: avgHr,
            avg_watts: avgWatts,
            calories,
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
    });
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return res.status(401).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Strava sync failed' });
  }
}
