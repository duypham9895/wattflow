import type { VercelRequest, VercelResponse } from '@vercel/node';
import { verifyOAuthState } from '../_lib/hmacState.js';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';

interface StravaTokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
  athlete?: { id?: number };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const baseUrl = (process.env.APP_BASE_URL || '').replace(/\/+$/, '');
  const failRedirect = `${baseUrl || ''}/progress/settings?strava=error`;

  try {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    if (!code || !state) {
      return res.redirect(302, failRedirect);
    }

    const userId = verifyOAuthState(state);
    if (!userId) {
      return res.redirect(302, failRedirect);
    }

    const clientId = process.env.STRAVA_CLIENT_ID;
    const clientSecret = process.env.STRAVA_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      return res.redirect(302, failRedirect);
    }

    const tokenResp = await fetch('https://www.strava.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResp.ok) {
      return res.redirect(302, failRedirect);
    }

    const tokenJson = (await tokenResp.json()) as StravaTokenResponse;
    if (
      !tokenJson.access_token ||
      !tokenJson.refresh_token ||
      !tokenJson.expires_at ||
      !tokenJson.athlete?.id
    ) {
      return res.redirect(302, failRedirect);
    }

    const admin = getSupabaseAdmin();
    const { error: upsertErr } = await admin.from('strava_connections').upsert({
      user_id: userId,
      strava_athlete_id: tokenJson.athlete.id,
      access_token: tokenJson.access_token,
      refresh_token: tokenJson.refresh_token,
      expires_at: tokenJson.expires_at,
      updated_at: new Date().toISOString(),
    });

    if (upsertErr) {
      return res.redirect(302, failRedirect);
    }

    return res.redirect(302, `${baseUrl || ''}/progress/settings?strava=connected`);
  } catch {
    return res.redirect(302, failRedirect);
  }
}
