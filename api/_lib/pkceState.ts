import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { decryptSecret, encryptSecret } from './cryptoBox.js';

export type CloudProviderId = 'intervals' | 'wahoo' | 'garmin';

const STATE_TTL_SEC = 15 * 60;

function getStateSecret(overrideSecret?: string): string {
  const secret =
    overrideSecret ??
    process.env.INTEGRATION_TOKEN_SECRET ??
    process.env.STRAVA_STATE_SECRET ??
    '';
  if (!secret || secret.length < 16) {
    throw new Error('Missing or short OAuth state secret');
  }
  return secret;
}

export function generatePkcePair(): {
  codeVerifier: string;
  codeChallenge: string;
} {
  const codeVerifier = randomBytes(32).toString('base64url');
  const codeChallenge = createHash('sha256')
    .update(codeVerifier, 'ascii')
    .digest('base64url');
  return { codeVerifier, codeChallenge };
}

export function signPkceState(params: {
  userId: string;
  provider: CloudProviderId;
  codeVerifier?: string;
  overrideSecret?: string;
}): string {
  const secret = getStateSecret(params.overrideSecret);
  const exp = Math.floor(Date.now() / 1000) + STATE_TTL_SEC;
  const payloadObj: Record<string, unknown> = {
    userId: params.userId,
    provider: params.provider,
    exp,
  };
  if (params.codeVerifier) {
    payloadObj.cv = encryptSecret(params.codeVerifier, secret);
  }
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyPkceState(
  state: string,
  expectedProvider: CloudProviderId,
  overrideSecret?: string,
): { userId: string; codeVerifier?: string } | null {
  const parts = state.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const secret = getStateSecret(overrideSecret);
  const expectedSig = createHmac('sha256', secret).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      userId?: string;
      provider?: string;
      exp?: number;
      cv?: string;
    };
    if (!parsed.userId || parsed.provider !== expectedProvider || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Math.floor(Date.now() / 1000) > parsed.exp) {
      return null;
    }
    return {
      userId: parsed.userId,
      codeVerifier: parsed.cv ? decryptSecret(parsed.cv, secret) : undefined,
    };
  } catch {
    return null;
  }
}
