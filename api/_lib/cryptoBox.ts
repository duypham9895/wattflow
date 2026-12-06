import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

function deriveKey(overrideSecret?: string): Buffer {
  const raw =
    overrideSecret ??
    process.env.INTEGRATION_TOKEN_SECRET ??
    process.env.STRAVA_STATE_SECRET ??
    '';
  if (raw.length < 16) {
    throw new Error('Missing or short encryption secret');
  }
  return createHash('sha256').update(raw, 'utf8').digest();
}

/**
 * Authenticated AES-256-GCM encryption for storing provider access/refresh tokens at rest.
 */
export function encryptSecret(plaintext: string, overrideSecret?: string): string {
  const key = deriveKey(overrideSecret);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64url')}:${tag.toString('base64url')}:${encrypted.toString('base64url')}`;
}

export function decryptSecret(envelope: string, overrideSecret?: string): string {
  const parts = envelope.split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Invalid encrypted secret format');
  }
  const [, ivB64, tagB64, dataB64] = parts;
  const key = deriveKey(overrideSecret);
  const iv = Buffer.from(ivB64, 'base64url');
  const tag = Buffer.from(tagB64, 'base64url');
  const data = Buffer.from(dataB64, 'base64url');
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}
