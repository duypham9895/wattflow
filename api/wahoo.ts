import type { SupabaseClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { decryptSecret, encryptSecret } from './_lib/cryptoBox.js';
import { generatePkcePair, signPkceState, verifyPkceState } from './_lib/pkceState.js';
import {
  buildWahooPlanPayload,
  normalizeWahooWorkout,
  type WorkoutPushInput,
} from './_lib/providerPayloads.js';
import { getSupabaseAdmin, requireAuthUser, UnauthorizedError } from './_lib/supabaseAdmin.js';
import {
  dateDaysAgoIso,
  fetchLatestUserFtp,
  getAppBaseUrl,
  upsertProviderActivities,
} from './_lib/syncStore.js';

interface WahooTokenJson {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
}

function actionParam(req: VercelRequest): string {
  return typeof req.query.action === 'string' ? req.query.action : '';
}

export async function ensureFreshWahooToken(
  userId: string,
  opts?: {
    forceRefresh?: boolean;
    admin?: SupabaseClient;
    fetchImpl?: typeof fetch;
    nowSec?: number;
    clientId?: string;
    clientSecret?: string;
  },
): Promise<{ accessToken: string; refreshed: boolean }> {
  const admin = opts?.admin ?? getSupabaseAdmin();
  const fetchImpl = opts?.fetchImpl ?? fetch;
  const nowSec = opts?.nowSec ?? Math.floor(Date.now() / 1000);
  const { data: conn } = await admin
    .from('provider_connections')
    .select('access_token_enc, refresh_token_enc, expires_at')
    .eq('user_id', userId)
    .eq('provider', 'wahoo')
    .maybeSingle();
  if (!conn) throw new Error('Wahoo Cloud is not connected');

  const expiresAt = conn.expires_at != null ? Number(conn.expires_at) : null;
  const needsRefresh =
    Boolean(opts?.forceRefresh) || (expiresAt !== null && expiresAt <= nowSec + 120);
  if (!needsRefresh) {
    return { accessToken: decryptSecret(conn.access_token_enc), refreshed: false };
  }
  if (!conn.refresh_token_enc) {
    if (opts?.forceRefresh) throw new Error('Wahoo refresh token expired');
    return { accessToken: decryptSecret(conn.access_token_enc), refreshed: false };
  }

  const clientId = opts?.clientId ?? process.env.WAHOO_CLIENT_ID;
  const clientSecret = opts?.clientSecret ?? process.env.WAHOO_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    if (opts?.forceRefresh) throw new Error('Missing Wahoo OAuth configuration');
    return { accessToken: decryptSecret(conn.access_token_enc), refreshed: false };
  }

  const refreshToken = decryptSecret(conn.refresh_token_enc);
  const resp = await fetchImpl('https://api.wahooligan.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }).toString(),
  });
  if (!resp.ok) {
    throw new Error('Wahoo refresh token expired');
  }
  const refreshed = (await resp.json()) as WahooTokenJson;
  if (!refreshed.access_token) throw new Error('Invalid Wahoo refresh response');

  // Persist refreshed OAuth tokens atomically
  await admin
    .from('provider_connections')
    .update({
      access_token_enc: encryptSecret(refreshed.access_token),
      refresh_token_enc: refreshed.refresh_token
        ? encryptSecret(refreshed.refresh_token)
        : conn.refresh_token_enc,
      expires_at: nowSec + (Number(refreshed.expires_in) || 7200),
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('provider', 'wahoo');

  return { accessToken: refreshed.access_token, refreshed: true };
}

export async function fetchWahooWorkoutsWithRetry(params: {
  accessToken: string;
  refreshAccessToken: () => Promise<string>;
  fetchImpl?: typeof fetch;
  perPage?: number;
}): Promise<{ resp: Response; retriedAuth: boolean; accessToken: string }> {
  const fetchImpl = params.fetchImpl ?? fetch;
  const perPage = params.perPage ?? 50;
  const url = `https://api.wahooligan.com/v1/workouts?per_page=${perPage}`;
  let currentToken = params.accessToken;
  let resp = await fetchImpl(url, {
    headers: { Authorization: `Bearer ${currentToken}` },
  });
  let retriedAuth = false;
  if (resp.status === 401) {
    retriedAuth = true;
    currentToken = await params.refreshAccessToken();
    resp = await fetchImpl(url, {
      headers: { Authorization: `Bearer ${currentToken}` },
    });
  }
  return { resp, retriedAuth, accessToken: currentToken };
}

export async function pushWahooPlansWithRetry(params: {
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

  const postPlan = (token: string, planPayload: Record<string, unknown>) =>
    fetchImpl('https://api.wahooligan.com/v1/plans', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ plan: planPayload }),
    });

  for (const w of params.workouts) {
    const planPayload = buildWahooPlanPayload(w, params.ftpWatts);
    let resp = await postPlan(currentToken, planPayload);
    if (resp.status === 401 && !retriedAuth) {
      retriedAuth = true;
      currentToken = await params.refreshAccessToken();
      resp = await postPlan(currentToken, planPayload);
    }
    if (resp.ok) pushedCount += 1;
  }

  return { pushedCount, retriedAuth };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  const action = actionParam(req);
  const oauthEnabled = Boolean(
    process.env.WAHOO_CLIENT_ID && process.env.WAHOO_CLIENT_SECRET,
  );

  if (action === 'callback' && req.method === 'GET') {
    const baseUrl = getAppBaseUrl();
    const failRedirect = `${baseUrl || ''}/progress/settings?wahoo=error`;
    try {
      const code = typeof req.query.code === 'string' ? req.query.code : '';
      const state = typeof req.query.state === 'string' ? req.query.state : '';
      const clientId = process.env.WAHOO_CLIENT_ID;
      const clientSecret = process.env.WAHOO_CLIENT_SECRET;
      if (!code || !state || !clientId || !clientSecret) {
        return res.redirect(302, failRedirect);
      }
      const verified = verifyPkceState(state, 'wahoo');
      if (!verified?.codeVerifier) return res.redirect(302, failRedirect);

      const tokenResp = await fetch('https://api.wahooligan.com/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          code_verifier: verified.codeVerifier,
          grant_type: 'authorization_code',
          redirect_uri: `${baseUrl}/api/wahoo?action=callback`,
        }).toString(),
      });
      if (!tokenResp.ok) return res.redirect(302, failRedirect);

      const tokenJson = (await tokenResp.json()) as WahooTokenJson;
      if (!tokenJson.access_token) return res.redirect(302, failRedirect);

      const userResp = await fetch('https://api.wahooligan.com/v1/user', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });
      const wahooUser = userResp.ok ? ((await userResp.json()) as { id?: number | string }) : {};

      const admin = getSupabaseAdmin();
      const { error } = await admin.from('provider_connections').upsert(
        {
          user_id: verified.userId,
          provider: 'wahoo',
          auth_mode: 'oauth2',
          external_athlete_id: wahooUser.id ? String(wahooUser.id) : null,
          access_token_enc: encryptSecret(tokenJson.access_token),
          refresh_token_enc: tokenJson.refresh_token ? encryptSecret(tokenJson.refresh_token) : null,
          expires_at: Math.floor(Date.now() / 1000) + (Number(tokenJson.expires_in) || 7200),
          scopes: tokenJson.scope ?? 'user_read workouts_read plans_write offline_data',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,provider' },
      );
      if (error) return res.redirect(302, failRedirect);
      return res.redirect(302, `${baseUrl || ''}/progress/settings?wahoo=connected`);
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
        .eq('provider', 'wahoo')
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
      const clientId = process.env.WAHOO_CLIENT_ID;
      const baseUrl = getAppBaseUrl();
      if (!oauthEnabled || !clientId || !baseUrl) {
        return res.status(501).json({ error: 'Wahoo Cloud OAuth is pending vendor app configuration' });
      }
      const { codeVerifier, codeChallenge } = generatePkcePair();
      const state = signPkceState({
        userId: user.id,
        provider: 'wahoo',
        codeVerifier,
      });
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: `${baseUrl}/api/wahoo?action=callback`,
        response_type: 'code',
        scope: 'user_read workouts_read plans_write offline_data',
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
        state,
      });
      return res.status(200).json({ url: `https://api.wahooligan.com/oauth/authorize?${params.toString()}` });
    }

    if (action === 'disconnect' && req.method === 'POST') {
      await admin
        .from('provider_connections')
        .delete()
        .eq('user_id', user.id)
        .eq('provider', 'wahoo');
      return res.status(200).json({ connected: false });
    }

    if (action === 'sync' && req.method === 'POST') {
      const { accessToken } = await ensureFreshWahooToken(user.id, { admin });
      const ftpWatts = await fetchLatestUserFtp(admin, user.id);
      const { resp } = await fetchWahooWorkoutsWithRetry({
        accessToken,
        perPage: 50,
        refreshAccessToken: async () =>
          (await ensureFreshWahooToken(user.id, { forceRefresh: true, admin })).accessToken,
      });
      if (!resp.ok) {
        return res.status(502).json({ error: 'Failed to fetch Wahoo Cloud workouts' });
      }
      const rawJson = (await resp.json()) as { workouts?: Array<Record<string, unknown>> } | Array<Record<string, unknown>>;
      const rawList = Array.isArray(rawJson) ? rawJson : rawJson.workouts ?? [];
      const rows = rawList
        .map((w) => normalizeWahooWorkout(w, ftpWatts))
        .filter((r): r is NonNullable<typeof r> => r !== null);

      const syncedActivities = await upsertProviderActivities(admin, user.id, rows);
      const syncedAt = new Date().toISOString();
      await admin
        .from('provider_connections')
        .update({ last_synced_at: syncedAt, updated_at: syncedAt })
        .eq('user_id', user.id)
        .eq('provider', 'wahoo');

      const { data: actsOut } = await admin
        .from('ride_activities')
        .select('*')
        .eq('user_id', user.id)
        .gte('workout_date', dateDaysAgoIso(180))
        .order('start_time_iso', { ascending: false })
        .limit(200);

      return res.status(200).json({
        syncedActivities,
        lastSyncedAt: syncedAt,
        rideActivities: actsOut ?? [],
      });
    }

    if (action === 'push-plan' && req.method === 'POST') {
      const { accessToken } = await ensureFreshWahooToken(user.id, { admin });
      const ftpWatts = await fetchLatestUserFtp(admin, user.id);
      const body = (req.body ?? {}) as { workouts?: WorkoutPushInput[] };
      const workouts = Array.isArray(body.workouts) ? body.workouts.slice(0, 14) : [];
      if (workouts.length === 0) {
        return res.status(400).json({ error: 'No workouts provided' });
      }

      const { pushedCount } = await pushWahooPlansWithRetry({
        workouts,
        ftpWatts,
        accessToken,
        refreshAccessToken: async () =>
          (await ensureFreshWahooToken(user.id, { forceRefresh: true, admin })).accessToken,
      });

      const syncedAt = new Date().toISOString();
      await admin
        .from('provider_connections')
        .update({ last_synced_at: syncedAt, updated_at: syncedAt })
        .eq('user_id', user.id)
        .eq('provider', 'wahoo');

      return res.status(200).json({ pushedCount, lastSyncedAt: syncedAt });
    }

    return res.status(405).json({ error: 'Unsupported method or action' });
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return res.status(401).json({ error: err.message });
    }
    if (err instanceof Error && err.message === 'Wahoo Cloud is not connected') {
      return res.status(400).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Wahoo Cloud connector error' });
  }
}
