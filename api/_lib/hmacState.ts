import { createHmac, timingSafeEqual } from 'node:crypto';

const STATE_TTL_SEC = 15 * 60;

function getStateSecret(overrideSecret?: string): string {
  const secret =
    overrideSecret ??
    (process.env.STRAVA_STATE_SECRET || process.env.INTEGRATION_TOKEN_SECRET || '');
  if (!secret || secret.length < 16) {
    throw new Error('Missing or short OAuth state secret');
  }
  return secret;
}

export function signOAuthState(userId: string, overrideSecret?: string): string {
  const exp = Math.floor(Date.now() / 1000) + STATE_TTL_SEC;
  const payload = Buffer.from(JSON.stringify({ userId, exp })).toString('base64url');
  const sig = createHmac('sha256', getStateSecret(overrideSecret))
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyOAuthState(state: string, overrideSecret?: string): string | null {
  const parts = state.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = createHmac('sha256', getStateSecret(overrideSecret))
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      userId?: string;
      exp?: number;
    };
    if (!parsed.userId || typeof parsed.exp !== 'number') return null;
    if (Math.floor(Date.now() / 1000) > parsed.exp) return null;
    return parsed.userId;
  } catch {
    return null;
  }
}
