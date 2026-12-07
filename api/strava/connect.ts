import type { VercelRequest, VercelResponse } from '@vercel/node';
import { signOAuthState } from '../_lib/hmacState.js';
import { requireAuthUser, UnauthorizedError } from '../_lib/supabaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await requireAuthUser(req);
    const clientId = process.env.STRAVA_CLIENT_ID;
    const clientSecret = process.env.STRAVA_CLIENT_SECRET;
    const stateSecret =
      process.env.STRAVA_STATE_SECRET || process.env.INTEGRATION_TOKEN_SECRET || '';
    const baseUrl = (process.env.APP_BASE_URL || '').replace(/\/+$/, '');
    if (!clientId || !clientSecret || stateSecret.length < 16 || !baseUrl) {
      return res.status(503).json({ error: 'strava_not_configured' });
    }

    const state = signOAuthState(user.id);
    const redirectUri = `${baseUrl}/api/strava/callback`;
    const params = new URLSearchParams({
      client_id: clientId,
      response_type: 'code',
      redirect_uri: redirectUri,
      approval_prompt: 'auto',
      scope: 'read,activity:read_all',
      state,
    });

    return res.status(200).json({
      url: `https://www.strava.com/oauth/authorize?${params.toString()}`,
    });
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return res.status(401).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Strava connect initialization failed' });
  }
}
