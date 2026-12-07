import type { VercelRequest, VercelResponse } from '@vercel/node';
import { decryptSecret, encryptSecret } from './_lib/cryptoBox.js';
import { signPkceState, verifyPkceState } from './_lib/pkceState.js';
import {
  buildIntervalsBulkEventsPayload,
  normalizeIntervalsActivity,
  normalizeIntervalsPlannedEvent,
  normalizeIntervalsWellness,
  type WorkoutPushInput,
} from './_lib/providerPayloads.js';
import { getSupabaseAdmin, requireAuthUser, UnauthorizedError } from './_lib/supabaseAdmin.js';
import {
  dateDaysAgoIso,
  fetchLatestUserFtp,
  getAppBaseUrl,
  upsertProviderActivities,
  upsertProviderWellness,
} from './_lib/syncStore.js';

function actionParam(req: VercelRequest): string {
  return typeof req.query.action === 'string' ? req.query.action : '';
}

function makeAuthHeader(authMode: string, token: string): string {
  if (authMode === 'personal_token') {
    return `Basic ${Buffer.from(`API_KEY:${token}`, 'utf8').toString('base64')}`;
  }
  return `Bearer ${token}`;
}

function sanitizeAthleteId(raw?: string): string {
  const trimmed = (raw || '0').trim();
  if (!trimmed) return '0';
  return /^[A-Za-z0-9_-]{1,32}$/.test(trimmed) ? trimmed : '0';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  const action = actionParam(req);

  if (action === 'oauth-callback' && req.method === 'GET') {
    const baseUrl = getAppBaseUrl();
    const failRedirect = `${baseUrl || ''}/progress/settings?intervals=error`;
    try {
      const code = typeof req.query.code === 'string' ? req.query.code : '';
      const state = typeof req.query.state === 'string' ? req.query.state : '';
      const clientId = process.env.INTERVALS_CLIENT_ID;
      const clientSecret = process.env.INTERVALS_CLIENT_SECRET;
      if (!code || !state || !clientId || !clientSecret) {
        return res.redirect(302, failRedirect);
      }
      const verified = verifyPkceState(state, 'intervals');
      if (!verified) return res.redirect(302, failRedirect);

      const form = new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
      });
      const tokenResp = await fetch('https://intervals.icu/api/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      });
      if (!tokenResp.ok) return res.redirect(302, failRedirect);
      const tokenJson = (await tokenResp.json()) as {
        access_token?: string;
        scope?: string;
        athlete?: { id?: string | number };
      };
      if (!tokenJson.access_token) return res.redirect(302, failRedirect);

      const admin = getSupabaseAdmin();
      const { error } = await admin.from('provider_connections').upsert(
        {
          user_id: verified.userId,
          provider: 'intervals',
          auth_mode: 'oauth2',
          external_athlete_id: tokenJson.athlete?.id ? String(tokenJson.athlete.id) : '0',
          access_token_enc: encryptSecret(tokenJson.access_token),
          scopes: tokenJson.scope ?? 'CALENDAR:READ,CALENDAR:WRITE,ACTIVITY:READ,WELLNESS:READ',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,provider' },
      );
      if (error) return res.redirect(302, failRedirect);
      return res.redirect(302, `${baseUrl || ''}/progress/settings?intervals=connected`);
    } catch {
      return res.redirect(302, failRedirect);
    }
  }

  try {
    const user = await requireAuthUser(req);
    const admin = getSupabaseAdmin();
    const oauthEnabled = Boolean(
      process.env.INTERVALS_CLIENT_ID && process.env.INTERVALS_CLIENT_SECRET,
    );

    if (action === 'status' && req.method === 'GET') {
      const { data } = await admin
        .from('provider_connections')
        .select('auth_mode, external_athlete_id, last_synced_at')
        .eq('user_id', user.id)
        .eq('provider', 'intervals')
        .maybeSingle();
      return res.status(200).json({
        connected: Boolean(data),
        authMode: data?.auth_mode ?? null,
        externalAthleteId: data?.external_athlete_id ?? null,
        lastSyncedAt: data?.last_synced_at ?? null,
        oauthEnabled,
      });
    }

    if (action === 'oauth-start' && req.method === 'GET') {
      const clientId = process.env.INTERVALS_CLIENT_ID;
      const baseUrl = getAppBaseUrl();
      if (!oauthEnabled || !clientId || !baseUrl) {
        return res.status(501).json({ error: 'Intervals.icu OAuth app is not configured on this server' });
      }
      const state = signPkceState({ userId: user.id, provider: 'intervals' });
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: `${baseUrl}/api/intervals?action=oauth-callback`,
        scope: 'CALENDAR:READ,CALENDAR:WRITE,ACTIVITY:READ,WELLNESS:READ',
        state,
      });
      return res.status(200).json({ url: `https://intervals.icu/oauth/authorize?${params.toString()}` });
    }

    if (action === 'connect' && req.method === 'POST') {
      const body = (req.body ?? {}) as { personalToken?: string; athleteId?: string };
      const token = (body.personalToken || '').trim();
      const athleteId = sanitizeAthleteId(body.athleteId);
      if (token.length < 8) {
        return res.status(400).json({ error: 'Invalid personal connection token' });
      }

      const verifyResp = await fetch(`https://intervals.icu/api/v1/athlete/${athleteId}`, {
        headers: { Authorization: makeAuthHeader('personal_token', token) },
      });
      if (!verifyResp.ok) {
        return res.status(400).json({ error: 'Intervals.icu rejected token or Athlete ID' });
      }
      const athleteJson = (await verifyResp.json()) as { id?: string | number; name?: string };
      const resolvedId = athleteJson.id ? String(athleteJson.id) : athleteId;

      const { error } = await admin.from('provider_connections').upsert(
        {
          user_id: user.id,
          provider: 'intervals',
          auth_mode: 'personal_token',
          external_athlete_id: resolvedId,
          access_token_enc: encryptSecret(token),
          scopes: 'CALENDAR:READ,CALENDAR:WRITE,ACTIVITY:READ,WELLNESS:READ',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,provider' },
      );
      if (error) throw error;

      return res.status(200).json({
        connected: true,
        authMode: 'personal_token',
        externalAthleteId: resolvedId,
        athleteName: athleteJson.name ?? resolvedId,
      });
    }

    if (action === 'disconnect' && req.method === 'POST') {
      const { error } = await admin
        .from('provider_connections')
        .delete()
        .eq('user_id', user.id)
        .eq('provider', 'intervals');
      if (error) throw error;
      return res.status(200).json({ connected: false });
    }

    if (action === 'sync' && req.method === 'POST') {
      const { data: conn } = await admin
        .from('provider_connections')
        .select('auth_mode, external_athlete_id, access_token_enc')
        .eq('user_id', user.id)
        .eq('provider', 'intervals')
        .maybeSingle();
      if (!conn) {
        return res.status(400).json({ error: 'Intervals.icu is not connected' });
      }

      const token = decryptSecret(conn.access_token_enc);
      const authHeader = makeAuthHeader(conn.auth_mode, token);
      const extId = sanitizeAthleteId(conn.external_athlete_id || '0');
      const newest = new Date().toISOString().slice(0, 10);
      const oldestActs = dateDaysAgoIso(90);
      const oldestWell = dateDaysAgoIso(42);

      const [actsResp, wellResp, ftpWatts] = await Promise.all([
        fetch(`https://intervals.icu/api/v1/athlete/${extId}/activities?oldest=${oldestActs}&newest=${newest}`, {
          headers: { Authorization: authHeader },
        }),
        fetch(`https://intervals.icu/api/v1/athlete/${extId}/wellness?oldest=${oldestWell}&newest=${newest}`, {
          headers: { Authorization: authHeader },
        }),
        fetchLatestUserFtp(admin, user.id),
      ]);

      if (!actsResp.ok) {
        return res.status(502).json({ error: 'Failed to fetch Intervals.icu activities' });
      }
      const rawActs = (await actsResp.json()) as Array<Record<string, unknown>>;
      const rawWell = wellResp.ok
        ? ((await wellResp.json()) as Array<Record<string, unknown>>)
        : [];

      const normActs = rawActs
        .map((a) => normalizeIntervalsActivity(a, ftpWatts))
        .filter((r): r is NonNullable<typeof r> => r !== null);
      const normWell = rawWell
        .map((w) => normalizeIntervalsWellness(w))
        .filter((r): r is NonNullable<typeof r> => r !== null);

      const [syncedActivities, syncedWellness] = await Promise.all([
        upsertProviderActivities(admin, user.id, normActs),
        upsertProviderWellness(admin, user.id, normWell),
      ]);

      const syncedAt = new Date().toISOString();
      await admin
        .from('provider_connections')
        .update({ last_synced_at: syncedAt, updated_at: syncedAt })
        .eq('user_id', user.id)
        .eq('provider', 'intervals');

      const [actsOut, wellOut] = await Promise.all([
        admin
          .from('ride_activities')
          .select('*')
          .eq('user_id', user.id)
          .gte('workout_date', dateDaysAgoIso(180))
          .order('start_time_iso', { ascending: false })
          .limit(200),
        admin
          .from('wellness_logs')
          .select('*')
          .eq('user_id', user.id)
          .gte('log_date', dateDaysAgoIso(60))
          .order('log_date', { ascending: true }),
      ]);

      return res.status(200).json({
        syncedActivities,
        syncedWellness,
        lastSyncedAt: syncedAt,
        rideActivities: actsOut.data ?? [],
        wellnessLogs: wellOut.data ?? [],
      });
    }

    if (action === 'push-plan' && req.method === 'POST') {
      const { data: conn } = await admin
        .from('provider_connections')
        .select('auth_mode, external_athlete_id, access_token_enc')
        .eq('user_id', user.id)
        .eq('provider', 'intervals')
        .maybeSingle();
      if (!conn) {
        return res.status(400).json({ error: 'Intervals.icu is not connected' });
      }

      const body = (req.body ?? {}) as { cycleId?: string; workouts?: WorkoutPushInput[] };
      const cycleId = String(body.cycleId || 'default');
      const workouts = Array.isArray(body.workouts) ? body.workouts : [];
      if (workouts.length === 0) {
        return res.status(400).json({ error: 'No workouts provided' });
      }

      const token = decryptSecret(conn.access_token_enc);
      const extId = sanitizeAthleteId(conn.external_athlete_id || '0');
      const payload = buildIntervalsBulkEventsPayload(cycleId, workouts);

      const pushResp = await fetch(
        `https://intervals.icu/api/v1/athlete/${extId}/events/bulk?upsert=true`,
        {
          method: 'POST',
          headers: {
            Authorization: makeAuthHeader(conn.auth_mode, token),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        },
      );
      if (!pushResp.ok) {
        return res.status(502).json({ error: 'Intervals.icu rejected workout push' });
      }

      const syncedAt = new Date().toISOString();
      await admin
        .from('provider_connections')
        .update({ last_synced_at: syncedAt, updated_at: syncedAt })
        .eq('user_id', user.id)
        .eq('provider', 'intervals');

      return res.status(200).json({
        pushedCount: payload.length,
        lastSyncedAt: syncedAt,
      });
    }

    if (action === 'pull-plan' && req.method === 'POST') {
      const { data: conn } = await admin
        .from('provider_connections')
        .select('auth_mode, external_athlete_id, access_token_enc')
        .eq('user_id', user.id)
        .eq('provider', 'intervals')
        .maybeSingle();
      if (!conn) {
        return res.status(400).json({ error: 'Intervals.icu is not connected' });
      }

      const body = (req.body ?? {}) as { daysBack?: number; daysAhead?: number };
      const rawDaysBack = Number(body.daysBack ?? 7);
      const rawDaysAhead = Number(body.daysAhead ?? 35);
      const daysBack = Math.max(0, Math.min(30, Math.round(Number.isFinite(rawDaysBack) ? rawDaysBack : 7)));
      const daysAhead = Math.max(7, Math.min(60, Math.round(Number.isFinite(rawDaysAhead) ? rawDaysAhead : 35)));
      const oldest = dateDaysAgoIso(daysBack);
      const newest = new Date(Date.now() + daysAhead * 86_400_000).toISOString().slice(0, 10);

      const token = decryptSecret(conn.access_token_enc);
      const extId = sanitizeAthleteId(conn.external_athlete_id || '0');
      const [eventsResp, ftpWatts] = await Promise.all([
        fetch(
          `https://intervals.icu/api/v1/athlete/${extId}/events?oldest=${oldest}&newest=${newest}&category=WORKOUT`,
          { headers: { Authorization: makeAuthHeader(conn.auth_mode, token) } },
        ),
        fetchLatestUserFtp(admin, user.id),
      ]);

      if (!eventsResp.ok) {
        const isScopeErr = eventsResp.status === 401 || eventsResp.status === 403;
        return res.status(isScopeErr ? 403 : 502).json({
          error: isScopeErr
            ? 'intervals_calendar_scope_required'
            : 'Failed to fetch Intervals.icu planned workouts',
        });
      }

      const rawJson = await eventsResp.json().catch(() => null);
      const rawEvents = Array.isArray(rawJson) ? (rawJson as Array<Record<string, unknown>>) : [];
      const workouts = rawEvents
        .map((ev) => normalizeIntervalsPlannedEvent(ev, ftpWatts))
        .filter((w): w is NonNullable<typeof w> => w !== null)
        .sort((a, b) => a.date.localeCompare(b.date));

      const syncedAt = new Date().toISOString();
      await admin
        .from('provider_connections')
        .update({ last_synced_at: syncedAt, updated_at: syncedAt })
        .eq('user_id', user.id)
        .eq('provider', 'intervals');

      return res.status(200).json({
        pulledCount: workouts.length,
        lastSyncedAt: syncedAt,
        windowStart: oldest,
        windowEnd: newest,
        workouts,
      });
    }

    return res.status(405).json({ error: 'Unsupported method or action' });
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return res.status(401).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Intervals.icu connector error' });
  }
}
