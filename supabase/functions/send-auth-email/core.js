import {
  BRAND_SENDER_EMAIL,
  BRAND_SENDER_NAME,
  BRAND_SITE_URL,
  EMAIL_TEMPLATES,
} from './templates.generated.js';

export const WEBHOOK_TOLERANCE_SECONDS = 300;
export const RESEND_API_URL = 'https://api.resend.com/emails';
export const RESEND_TIMEOUT_MS = 15000;
const MAX_ERROR_SNIPPET_CHARS = 300;

export const ACTION_TO_SLOT = Object.freeze({
  magiclink: 'magic_link',
  email: 'magic_link',
  signup: 'confirmation',
  email_change: 'email_change',
  recovery: 'recovery',
  invite: 'invite',
  reauthentication: 'reauthentication',
});

const textEncoder = new TextEncoder();

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getHeader(headers, targetName) {
  if (!headers) return '';
  const needle = targetName.toLowerCase();
  if (typeof headers.get === 'function') {
    return String(headers.get(targetName) ?? headers.get(needle) ?? '').trim();
  }
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === needle) {
      if (Array.isArray(v)) return String(v[0] ?? '').trim();
      return String(v ?? '').trim();
    }
  }
  return '';
}

export function decodeBase64(b64) {
  const clean = String(b64 ?? '').replace(/\s+/g, '');
  if (!clean || clean.length % 4 === 1) {
    throw new Error('Invalid base64 string');
  }
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function constantTimeEqual(aBytes, bBytes) {
  if (!(aBytes instanceof Uint8Array) || !(bBytes instanceof Uint8Array)) {
    return false;
  }
  if (aBytes.length !== bBytes.length || aBytes.length === 0) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < aBytes.length; i += 1) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

export function parseHookSecrets(secretEnv) {
  const rawParts = String(secretEnv ?? '')
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean);

  const keys = [];
  for (const part of rawParts) {
    let encoded = part;
    if (encoded.startsWith('v1,')) {
      encoded = encoded.slice(3);
    }
    if (encoded.startsWith('whsec_')) {
      encoded = encoded.slice(6);
    }
    try {
      const decoded = decodeBase64(encoded);
      if (decoded.length > 0) {
        keys.push(decoded);
      }
    } catch {
      // Ignore malformed entry while testing remaining keys
    }
  }
  return keys;
}

export async function computeWebhookHmac(keyBytes, message) {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuffer = await crypto.subtle.sign(
    'HMAC',
    cryptoKey,
    textEncoder.encode(message),
  );
  return new Uint8Array(sigBuffer);
}

export async function verifyStandardWebhook({
  rawBody,
  headers,
  secretEnv,
  nowSec = Math.floor(Date.now() / 1000),
  toleranceSec = WEBHOOK_TOLERANCE_SECONDS,
}) {
  const webhookId = getHeader(headers, 'webhook-id');
  const webhookTimestamp = getHeader(headers, 'webhook-timestamp');
  const webhookSignature = getHeader(headers, 'webhook-signature');

  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    return { ok: false, reason: 'missing_headers' };
  }

  if (!/^\d+$/.test(webhookTimestamp)) {
    return { ok: false, reason: 'invalid_timestamp' };
  }
  const tsNum = Number.parseInt(webhookTimestamp, 10);
  if (!Number.isSafeInteger(tsNum) || Math.abs(nowSec - tsNum) > toleranceSec) {
    return { ok: false, reason: 'timestamp_out_of_tolerance' };
  }

  const candidateSignatures = [];
  for (const token of webhookSignature.split(/\s+/)) {
    if (!token.startsWith('v1,')) continue;
    try {
      const sigBytes = decodeBase64(token.slice(3));
      if (sigBytes.length > 0) {
        candidateSignatures.push(sigBytes);
      }
    } catch {
      // Ignore malformed signature fragment
    }
  }
  if (candidateSignatures.length === 0) {
    return { ok: false, reason: 'no_valid_v1_signatures' };
  }

  const keys = parseHookSecrets(secretEnv);
  if (keys.length === 0) {
    return { ok: false, reason: 'unconfigured_signing_material' };
  }

  const signedPayload = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  for (const keyBytes of keys) {
    const expectedBytes = await computeWebhookHmac(keyBytes, signedPayload);
    for (const candidateBytes of candidateSignatures) {
      if (constantTimeEqual(expectedBytes, candidateBytes)) {
        return { ok: true, webhookId };
      }
    }
  }

  return { ok: false, reason: 'signature_mismatch' };
}

export function buildVerificationUrl({
  supabaseUrl,
  tokenHash,
  actionType,
  redirectTo,
}) {
  const baseUrl = String(supabaseUrl ?? '').trim();
  if (!baseUrl) {
    throw new Error('Missing SUPABASE_URL');
  }
  const url = new URL('/auth/v1/verify', baseUrl);
  url.searchParams.set('token', String(tokenHash ?? ''));
  url.searchParams.set('type', String(actionType ?? ''));
  const cleanRedirect = String(redirectTo ?? '').trim();
  if (cleanRedirect) {
    url.searchParams.set('redirect_to', cleanRedirect);
  }
  return url.toString();
}

export function resolvePreferredLang(user) {
  const raw = String(user?.user_metadata?.preferred_lang ?? '')
    .trim()
    .toLowerCase();
  return raw === 'en' ? 'en' : 'vi';
}

export function buildPlainTextEmail({
  slot,
  lang,
  email,
  newEmail,
  token,
  confirmationUrl,
}) {
  const tpl = EMAIL_TEMPLATES[slot];
  if (!tpl) {
    throw new Error(`Unsupported email slot: ${slot}`);
  }
  const isEn = lang === 'en';
  const lines = [
    `WattFlow - ${tpl.heading[lang]}`,
    '',
  ];

  if (slot === 'magic_link') {
    lines.push(
      isEn
        ? `Sign in to ${email} on WattFlow (wattflow.duypham.me).`
        : `Đăng nhập tài khoản ${email} trên WattFlow (wattflow.duypham.me).`,
    );
  } else if (slot === 'confirmation') {
    lines.push(
      isEn
        ? `Confirm ${email} to set up your WattFlow account (wattflow.duypham.me).`
        : `Xác nhận email ${email} để hoàn tất tài khoản WattFlow (wattflow.duypham.me).`,
    );
  } else if (slot === 'email_change') {
    lines.push(
      isEn
        ? `Confirm updating your WattFlow email from ${email} to ${newEmail}.`
        : `Xác nhận đổi email WattFlow từ ${email} sang ${newEmail}.`,
    );
  } else if (slot === 'recovery') {
    lines.push(
      isEn
        ? `Reset your WattFlow password for ${email}.`
        : `Đặt lại mật khẩu tài khoản ${email} trên WattFlow.`,
    );
  } else if (slot === 'invite') {
    lines.push(
      isEn
        ? `${email} has been invited to WattFlow (wattflow.duypham.me).`
        : `${email} vừa nhận lời mời tham gia WattFlow (wattflow.duypham.me).`,
    );
  } else if (slot === 'reauthentication') {
    lines.push(
      isEn
        ? `Verify your open WattFlow session for ${email}.`
        : `Xác minh thao tác bảo mật trên WattFlow cho tài khoản ${email}.`,
    );
  }

  if (tpl.showOtp && token) {
    lines.push('');
    if (slot === 'reauthentication') {
      lines.push(
        isEn
          ? `Security verification code: ${token}`
          : `Mã xác minh bảo mật: ${token}`,
      );
    } else {
      lines.push(
        isEn
          ? `6-digit code: ${token}`
          : `Mã xác nhận 6 số: ${token}`,
      );
    }
  }

  if (tpl.showButton && confirmationUrl) {
    lines.push('');
    lines.push(
      isEn
        ? `Open confirmation link: ${confirmationUrl}`
        : `Liên kết xác nhận: ${confirmationUrl}`,
    );
  }

  lines.push('');
  lines.push(tpl.security[lang]);
  lines.push('');
  lines.push(
    isEn
      ? `WattFlow - Indoor + outdoor cycling & weight tracker\n${BRAND_SITE_URL}`
      : `WattFlow - Lịch đạp xe & theo dõi cân nặng\n${BRAND_SITE_URL}`,
  );

  return lines.join('\n');
}

export function renderTemplateMessage({
  slot,
  lang,
  email,
  newEmail,
  token,
  confirmationUrl,
}) {
  const tpl = EMAIL_TEMPLATES[slot];
  if (!tpl) {
    throw new Error(`Unsupported email slot: ${slot}`);
  }
  const resolvedLang = lang === 'en' ? 'en' : 'vi';
  const htmlTemplate = tpl.html[resolvedLang];
  const safeEmail = escapeHtml(email);
  const safeNewEmail = escapeHtml(newEmail);
  const safeToken = escapeHtml(token);
  const safeConfirmationUrl = escapeHtml(confirmationUrl);
  // Use replacer functions so literal "$" sequences in inputs never trigger String.replaceAll patterns.
  const html = htmlTemplate
    .replaceAll('{{ .Email }}', () => safeEmail)
    .replaceAll('{{ .NewEmail }}', () => safeNewEmail)
    .replaceAll('{{ .Token }}', () => safeToken)
    .replaceAll('{{ .ConfirmationURL }}', () => safeConfirmationUrl);

  return {
    subject: tpl.subject[resolvedLang],
    html,
    text: buildPlainTextEmail({
      slot,
      lang: resolvedLang,
      email,
      newEmail,
      token,
      confirmationUrl,
    }),
  };
}

export function buildEmailDeliveries(payload, { supabaseUrl }) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Invalid webhook JSON payload');
  }
  const user = payload.user;
  const emailData = payload.email_data;
  if (!user || typeof user !== 'object' || !emailData || typeof emailData !== 'object') {
    throw new Error('Webhook payload missing user or email_data');
  }

  const actionType = String(emailData.email_action_type ?? '').trim();
  const slot = ACTION_TO_SLOT[actionType];
  if (!slot) {
    throw new Error(`Unsupported email_action_type: ${actionType || '(empty)'}`);
  }

  const tpl = EMAIL_TEMPLATES[slot];
  const lang = resolvePreferredLang(user);
  const currentEmail = String(user.email ?? '').trim();
  const pendingNewEmail = String(user.new_email ?? user.email_new ?? '').trim();
  const token = String(emailData.token ?? '').trim();
  const tokenNew = String(emailData.token_new ?? '').trim();
  const tokenHash = String(emailData.token_hash ?? '').trim();
  const tokenHashNew = String(emailData.token_hash_new ?? '').trim();
  const redirectTo =
    String(emailData.redirect_to ?? '').trim() ||
    String(emailData.site_url ?? '').trim() ||
    BRAND_SITE_URL;

  const jobs = [];
  if (actionType === 'email_change') {
    if (tokenHash && tokenHashNew && pendingNewEmail) {
      // Secure Email Change reversed fields:
      // current email receives token + token_hash_new; new email receives token_new + token_hash.
      if (!currentEmail) {
        throw new Error('Missing current user.email for double email_change');
      }
      jobs.push({
        to: currentEmail,
        email: currentEmail,
        newEmail: pendingNewEmail,
        token,
        tokenHash: tokenHashNew,
      });
      jobs.push({
        to: pendingNewEmail,
        email: currentEmail,
        newEmail: pendingNewEmail,
        token: tokenNew,
        tokenHash,
      });
    } else {
      const recipient = pendingNewEmail || currentEmail;
      if (!recipient) {
        throw new Error('Missing recipient email for email_change');
      }
      jobs.push({
        to: recipient,
        email: currentEmail || recipient,
        newEmail: pendingNewEmail || recipient,
        token: tokenNew || token,
        tokenHash: tokenHash || tokenHashNew,
      });
    }
  } else {
    if (!currentEmail) {
      throw new Error('Missing user.email in hook payload');
    }
    jobs.push({
      to: currentEmail,
      email: currentEmail,
      newEmail: pendingNewEmail,
      token,
      tokenHash,
    });
  }

  return jobs.map((job) => {
    let confirmationUrl = '';
    if (tpl.showButton) {
      if (!job.tokenHash) {
        throw new Error(`Missing token_hash for ${actionType}`);
      }
      confirmationUrl = buildVerificationUrl({
        supabaseUrl,
        tokenHash: job.tokenHash,
        actionType,
        redirectTo,
      });
    } else if (tpl.showOtp && !job.token) {
      throw new Error(`Missing token for ${actionType}`);
    }

    const rendered = renderTemplateMessage({
      slot,
      lang,
      email: job.email,
      newEmail: job.newEmail,
      token: job.token,
      confirmationUrl,
    });

    return {
      to: job.to,
      actionType,
      slot,
      lang,
      ...rendered,
    };
  });
}

export function redactSensitive(text, sensitiveValues = []) {
  let clean = String(text ?? '');
  for (const val of sensitiveValues) {
    const s = String(val ?? '').trim();
    if (s.length >= 4) {
      clean = clean.split(s).join('[REDACTED]');
    }
  }
  return clean;
}

function formatSnippet(rawText, sensitiveValues) {
  const clean = redactSensitive(rawText, sensitiveValues)
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return '(empty response body)';
  return clean.length > MAX_ERROR_SNIPPET_CHARS
    ? `${clean.slice(0, MAX_ERROR_SNIPPET_CHARS)}...`
    : clean;
}

export async function sendViaResend({
  delivery,
  from,
  replyTo,
  resendKey,
  idempotencyKey,
  resendApiUrl = RESEND_API_URL,
  fetchImpl = fetch,
  sensitiveValues = [],
}) {
  const headers = {
    Authorization: `Bearer ${resendKey}`,
    'Content-Type': 'application/json',
  };
  if (idempotencyKey) {
    headers['Idempotency-Key'] = idempotencyKey;
  }

  const body = {
    from,
    to: [delivery.to],
    subject: delivery.subject,
    html: delivery.html,
    text: delivery.text,
    tags: [
      { name: 'app', value: 'wattflow' },
      { name: 'action', value: delivery.actionType },
      { name: 'lang', value: delivery.lang },
    ],
  };
  if (replyTo) {
    body.reply_to = replyTo;
  }

  const res = await fetchImpl(resendApiUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
  });

  const rawBody = await res.text();
  if (!res.ok) {
    throw new Error(
      `Resend API HTTP ${res.status}: ${formatSnippet(rawBody, sensitiveValues)}`,
    );
  }
  return rawBody;
}

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function handleSendEmailHookRequest(req, env = {}, deps = {}) {
  if (req.method !== 'POST') {
    return jsonResponse(405, {
      error: { http_code: 405, message: 'Method not allowed' },
    });
  }

  const webhookId = getHeader(req.headers, 'webhook-id');
  const webhookTimestamp = getHeader(req.headers, 'webhook-timestamp');
  const webhookSignature = getHeader(req.headers, 'webhook-signature');
  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    return jsonResponse(401, {
      error: { http_code: 401, message: 'Missing webhook signature headers' },
    });
  }

  const hookSecret = String(env.SEND_EMAIL_HOOK_SECRET ?? '').trim();
  if (!hookSecret || parseHookSecrets(hookSecret).length === 0) {
    return jsonResponse(500, {
      error: { http_code: 500, message: 'Hook signing config missing' },
    });
  }

  const rawBody = await req.text();
  const verification = await verifyStandardWebhook({
    rawBody,
    headers: req.headers,
    secretEnv: hookSecret,
    nowSec: deps.nowSec,
  });
  if (!verification.ok) {
    return jsonResponse(401, {
      error: {
        http_code: 401,
        message: `Unauthorized webhook: ${verification.reason}`,
      },
    });
  }

  let parsedPayload;
  try {
    parsedPayload = JSON.parse(rawBody);
  } catch {
    return jsonResponse(400, {
      error: { http_code: 400, message: 'Invalid JSON request body' },
    });
  }

  const supabaseUrl = String(env.SUPABASE_URL ?? '').trim();
  const resendKey = String(env.RESEND_API_KEY ?? '').trim();
  let hasValidSupabaseUrl = false;
  if (supabaseUrl) {
    try {
      const parsedSupabaseUrl = new URL(supabaseUrl);
      hasValidSupabaseUrl =
        parsedSupabaseUrl.protocol === 'https:' ||
        parsedSupabaseUrl.protocol === 'http:';
    } catch {
      hasValidSupabaseUrl = false;
    }
  }
  if (!hasValidSupabaseUrl || !resendKey) {
    return jsonResponse(500, {
      error: { http_code: 500, message: 'Hook delivery runtime not configured' },
    });
  }

  let deliveries;
  try {
    deliveries = buildEmailDeliveries(parsedPayload, { supabaseUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return jsonResponse(400, {
      error: { http_code: 400, message },
    });
  }

  const from =
    String(env.AUTH_EMAIL_FROM ?? '').trim() ||
    `${BRAND_SENDER_NAME} <${BRAND_SENDER_EMAIL}>`;
  const replyTo = String(env.AUTH_EMAIL_REPLY_TO ?? '').trim();
  const sensitiveValues = [resendKey, hookSecret];

  try {
    for (let idx = 0; idx < deliveries.length; idx += 1) {
      await sendViaResend({
        delivery: deliveries[idx],
        from,
        replyTo,
        resendKey,
        idempotencyKey: `${webhookId}-${idx}`,
        resendApiUrl: deps.resendApiUrl || RESEND_API_URL,
        fetchImpl: deps.fetchImpl || fetch,
        sensitiveValues,
      });
    }
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const safeMsg = redactSensitive(rawMsg, sensitiveValues);
    console.error('send-auth-email delivery error:', safeMsg);
    return jsonResponse(502, {
      error: { http_code: 502, message: safeMsg },
    });
  }

  return jsonResponse(200, {});
}
