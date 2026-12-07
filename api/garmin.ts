import { timingSafeEqual } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { decryptSecret, encryptSecret } from './_lib/cryptoBox.js';
import { generatePkcePair, signPkceState, verifyPkceState } from './_lib/pkceState.js';
import {
  buildGarminWorkoutPayload,
  normalizeGarminWebhookPayload,
  type NormalizedRideRow,
  type WorkoutPushInput,
} from './_lib/providerPayloads.js';
import { getSupabaseAdmin, requireAuthUser, UnauthorizedError } from './_lib/supabaseAdmin.js';
import {
  fetchLatestUserFtp,
  getAppBaseUrl,
  upsertProviderActivities,
  upsertProviderWellness,
} from './_lib/syncStore.js';

export interface GarminTokenJson {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
}

export function enrichGarminActivityRowWithFtp(
  row: NormalizedRideRow,
  ftpWatts: number,
): NormalizedRideRow {
  if (!row.has_power_meter || row.moving_sec <= 0 || ftpWatts <= 0) {
    return row;
  }
  const np = row.normalized_power ?? row.avg_watts;
  if (!np || np <= 0) {
    return row;
  }
  const intensityFactor =
    row.intensity_factor ?? Math.round((np / ftpWatts) * 100) / 100;
  const tss =
    row.tss ??
    Math.round(((row.moving_sec * np * intensityFactor) / (ftpWatts * 3600)) * 100);
  return {
    ...row,
    normalized_power: np,
    intensity_factor: intensityFactor,
    tss,
    tss_source: 'power',
  };
}

export async function ensureFreshGarminToken(
  admin: SupabaseClient,
  userId: string,
  opts?: {
    forceRefresh?: boolean;
    fetchImpl?: typeof fetch;
    nowSec?: number;
    clientId?: string;
    clientSecret?: string;
  },
): Promise<{ accessToken: string; refreshed: boolean }> {
  const fetchImpl = opts?.fetchImpl ?? fetch;
  const nowSec = opts?.nowSec ?? Math.floor(Date.now() / 1000);
  const { data: conn } = await admin
    .from('provider_connections')
    .select('access_token_enc, refresh_token_enc, expires_at')
    .eq('user_id', userId)
    .eq('provider', 'garmin')
    .maybeSingle();
  if (!conn) {
    throw new Error('Garmin Connect is not connected');
  }

  const expiresAt = conn.expires_at != null ? Number(conn.expires_at) : null;
  const needsRefresh =
    Boolean(opts?.forceRefresh) || (expiresAt !== null && expiresAt <= nowSec + 300);

  if (!needsRefresh) {
    return { accessToken: decryptSecret(conn.access_token_enc), refreshed: false };
  }
  if (!conn.refresh_token_enc) {
    if (opts?.forceRefresh) {
      throw new Error('Garmin refresh token expired');
    }
    return { accessToken: decryptSecret(conn.access_token_enc), refreshed: false };
  }

  const clientId = opts?.clientId ?? process.env.GARMIN_CLIENT_ID;
  const clientSecret = opts?.clientSecret ?? process.env.GARMIN_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    if (opts?.forceRefresh) {
      throw new Error('Missing Garmin OAuth configuration');
    }
    return { accessToken: decryptSecret(conn.access_token_enc), refreshed: false };
  }

  const refreshToken = decryptSecret(conn.refresh_token_enc);
  const resp = await fetchImpl('https://diauth.garmin.com/di-oauth2-service/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
    }).toString(),
  });
  if (!resp.ok) {
    throw new Error('Garmin refresh token expired');
  }
  const refreshed = (await resp.json()) as GarminTokenJson;
  if (!refreshed.access_token) {
    throw new Error('Invalid Garmin refresh response');
  }

  await admin
    .from('provider_connections')
    .update({
      access_token_enc: encryptSecret(refreshed.access_token),
      refresh_token_enc: refreshed.refresh_token
        ? encryptSecret(refreshed.refresh_token)
        : conn.refresh_token_enc,
      expires_at: nowSec + (Number(refreshed.expires_in) || 3600),
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('provider', 'garmin');

  return { accessToken: refreshed.access_token, refreshed: true };
}

export async function pushGarminWorkoutsWithRetry(params: {
  workouts: WorkoutPushInput[];
  ftpWatts: number;
  accessToken: string;
  refreshAccessToken: () => Promise<string>;
  fetchImpl?: typeof fetch;
}): Promise<{ pushedCount: number; retriedAuth: boolean }> {
  const fetchImpl = params.fetchImpl ?? fetch;
  let currentToken = params.accessToken;
  let pushedCount = 0;
  let retriedAuth = false;

  const postWorkout = (token: string, payload: Record<string, unknown>) =>
    fetchImpl('https://apis.garmin.com/training-api/workout', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

  for (const w of params.workouts) {
    const garminPayload = buildGarminWorkoutPayload(w, params.ftpWatts);
    let resp = await postWorkout(currentToken, garminPayload);
    if (resp.status === 401 && !retriedAuth) {
      retriedAuth = true;
      currentToken = await params.refreshAccessToken();
      resp = await postWorkout(currentToken, garminPayload);
    }
    if (resp.ok) pushedCount += 1;
  }

  return { pushedCount, retriedAuth };
}

function actionParam(req: VercelRequest): string {
  return typeof req.query.action === 'string' ? req.query.action : '';
}

function verifyWebhookToken(req: VercelRequest): boolean {
  const expected = process.env.GARMIN_WEBHOOK_TOKEN;
  if (!expected) return true;
  const provided =
    (typeof req.headers['x-garmin-webhook-token'] === 'string'
      ? req.headers['x-garmin-webhook-token']
      : typeof req.query.token === 'string'
        ? req.query.token
        : '') || '';
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  const action = actionParam(req);
  const oauthEnabled = Boolean(
    process.env.GARMIN_CLIENT_ID && process.env.GARMIN_CLIENT_SECRET,
  );

  if (action === 'webhook' && req.method === 'POST') {
    if (!verifyWebhookToken(req)) {
      return res.status(401).json({ error: 'Invalid webhook token' });
    }
    try {
      const admin = getSupabaseAdmin();
      const body = (req.body ?? {}) as Record<string, unknown>;
      const parsed = normalizeGarminWebhookPayload(body);
      const extIds = Array.from(
        new Set([
          ...parsed.activities.map((a) => a.externalAthleteId),
          ...parsed.wellness.map((w) => w.externalAthleteId),
        ]),
      );
      if (extIds.length === 0) {
        return res.status(200).json({ received: true, matchedUsers: 0 });
      }

      const { data: conns } = await admin
        .from('provider_connections')
        .select('user_id, external_athlete_id')
        .eq('provider', 'garmin')
        .in('external_athlete_id', extIds);

      const userByExt = new Map<string, string>();
      for (const c of conns ?? []) {
        if (c.external_athlete_id) userByExt.set(String(c.external_athlete_id), String(c.user_id));
      }

      let storedActivities = 0;
      let storedWellness = 0;
      const nowIso = new Date().toISOString();

      for (const [extId, userId] of userByExt.entries()) {
        const rawUserActs = parsed.activities
          .filter((a) => a.externalAthleteId === extId)
          .map((a) => a.row);
        const ftpWatts =
          rawUserActs.length > 0 ? await fetchLatestUserFtp(admin, userId) : 200;
        const userActs = rawUserActs.map((row) =>
          enrichGarminActivityRowWithFtp(row, ftpWatts),
        );
        const userWell = parsed.wellness
          .filter((w) => w.externalAthleteId === extId)
          .map((w) => w.row);
        storedActivities += await upsertProviderActivities(admin, userId, userActs);
        storedWellness += await upsertProviderWellness(admin, userId, userWell);
        await admin
          .from('provider_connections')
          .update({ last_synced_at: nowIso, updated_at: nowIso })
          .eq('user_id', userId)
          .eq('provider', 'garmin');
      }

      return res.status(200).json({
        received: true,
        matchedUsers: userByExt.size,
        storedActivities,
        storedWellness,
      });
    } catch {
      return res.status(500).json({ error: 'Garmin webhook processing failed' });
    }
  }

  if (action === 'callback' && req.method === 'GET') {
    const baseUrl = getAppBaseUrl();
    const failRedirect = `${baseUrl || ''}/progress/settings?garmin=error`;
    try {
      const code = typeof req.query.code === 'string' ? req.query.code : '';
      const state = typeof req.query.state === 'string' ? req.query.state : '';
      const clientId = process.env.GARMIN_CLIENT_ID;
      const clientSecret = process.env.GARMIN_CLIENT_SECRET;
      if (!code || !state || !clientId || !clientSecret) {
        return res.redirect(302, failRedirect);
      }
      const verified = verifyPkceState(state, 'garmin');
      if (!verified?.codeVerifier) return res.redirect(302, failRedirect);

      const tokenResp = await fetch('https://diauth.garmin.com/di-oauth2-service/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code,
          code_verifier: verified.codeVerifier,
          redirect_uri: `${baseUrl}/api/garmin?action=callback`,
        }).toString(),
      });
      if (!tokenResp.ok) return res.redirect(302, failRedirect);

      const tokenJson = (await tokenResp.json()) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        scope?: string;
      };
      if (!tokenJson.access_token) return res.redirect(302, failRedirect);

      const idResp = await fetch('https://apis.garmin.com/wellness-api/rest/user/id', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });
      const idJson = idResp.ok ? ((await idResp.json()) as { userId?: string }) : {};

      const admin = getSupabaseAdmin();
      const { error } = await admin.from('provider_connections').upsert(
        {
          user_id: verified.userId,
          provider: 'garmin',
          auth_mode: 'oauth2',
          external_athlete_id: idJson.userId ? String(idJson.userId) : null,
          access_token_enc: encryptSecret(tokenJson.access_token),
          refresh_token_enc: tokenJson.refresh_token ? encryptSecret(tokenJson.refresh_token) : null,
          expires_at: Math.floor(Date.now() / 1000) + (Number(tokenJson.expires_in) || 3600),
          scopes: tokenJson.scope ?? 'WORKOUT_IMPORT,ACTIVITY_EXPORT,HEALTH_EXPORT',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,provider' },
      );
      if (error) return res.redirect(302, failRedirect);
      return res.redirect(302, `${baseUrl || ''}/progress/settings?garmin=connected`);
    } catch {
      return res.redirect(302, failRedirect);
    }
  }

  try {
    const user = await requireAuthUser(req);
    const admin = getSupabaseAdmin();

    if (action === 'status' && req.method === 'GET') {
      const { data } = await admin
        .from('provider_connections')
        .select('external_athlete_id, last_synced_at')
        .eq('user_id', user.id)
        .eq('provider', 'garmin')
        .maybeSingle();
      return res.status(200).json({
        connected: Boolean(data),
        authMode: data ? 'oauth2' : null,
        externalAthleteId: data?.external_athlete_id ?? null,
        lastSyncedAt: data?.last_synced_at ?? null,
        oauthEnabled,
      });
    }

    if (action === 'auth' && req.method === 'GET') {
      const clientId = process.env.GARMIN_CLIENT_ID;
      const baseUrl = getAppBaseUrl();
      if (!oauthEnabled || !clientId || !baseUrl) {
        return res.status(501).json({ error: 'Garmin Connect Starter OAuth is pending vendor app approval' });
      }
      const { codeVerifier, codeChallenge } = generatePkcePair();
      const state = signPkceState({
        userId: user.id,
        provider: 'garmin',
        codeVerifier,
      });
      const params = new URLSearchParams({
        client_id: clientId,
        response_type: 'code',
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
        redirect_uri: `${baseUrl}/api/garmin?action=callback`,
        state,
      });
      return res.status(200).json({ url: `https://connect.garmin.com/oauth2Confirm?${params.toString()}` });
    }

    if (action === 'disconnect' && req.method === 'POST') {
      await admin
        .from('provider_connections')
        .delete()
        .eq('user_id', user.id)
        .eq('provider', 'garmin');
      return res.status(200).json({ connected: false });
    }

    if (action === 'push-plan' && req.method === 'POST') {
      let accessToken: string;
      try {
        ({ accessToken } = await ensureFreshGarminToken(admin, user.id));
      } catch (err) {
        if (err instanceof Error && err.message === 'Garmin Connect is not connected') {
          return res.status(400).json({ error: err.message });
        }
        throw err;
      }

      const ftpWatts = await fetchLatestUserFtp(admin, user.id);
      const body = (req.body ?? {}) as { workouts?: WorkoutPushInput[] };
      const workouts = Array.isArray(body.workouts) ? body.workouts.slice(0, 14) : [];
      if (workouts.length === 0) {
        return res.status(400).json({ error: 'No workouts provided' });
      }

      const { pushedCount } = await pushGarminWorkoutsWithRetry({
        workouts,
        ftpWatts,
        accessToken,
        refreshAccessToken: async () =>
          (await ensureFreshGarminToken(admin, user.id, { forceRefresh: true })).accessToken,
      });

      const syncedAt = new Date().toISOString();
      await admin
        .from('provider_connections')
        .update({ last_synced_at: syncedAt, updated_at: syncedAt })
        .eq('user_id', user.id)
        .eq('provider', 'garmin');

      return res.status(200).json({ pushedCount, lastSyncedAt: syncedAt });
    }

    return res.status(405).json({ error: 'Unsupported method or action' });
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return res.status(401).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Garmin Connect connector error' });
  }
}
