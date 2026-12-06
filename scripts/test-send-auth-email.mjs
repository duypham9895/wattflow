import assert from 'node:assert/strict';
import http from 'node:http';
import {
  encodeBase64,
  handleSendEmailHookRequest,
  verifyStandardWebhook,
} from '../supabase/functions/send-auth-email/core.js';

const encoder = new TextEncoder();

async function signStandardWebhook(rawBody, secretBase64, webhookId, timestampSec) {
  const keyBytes = Uint8Array.from(Buffer.from(secretBase64, 'base64'));
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signedPayload = `${webhookId}.${timestampSec}.${rawBody}`;
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(signedPayload));
  const sigB64 = encodeBase64(new Uint8Array(sig));
  return {
    'webhook-id': webhookId,
    'webhook-timestamp': String(timestampSec),
    'webhook-signature': `v1,${sigB64}`,
  };
}

function startMockResendServer() {
  const calls = [];
  let nextResponse = { status: 200, body: { id: 're_mock_123' } };

  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toString('utf8');
    calls.push({
      method: req.method,
      url: req.url,
      authorization: req.headers.authorization,
      idempotencyKey: req.headers['idempotency-key'],
      body: raw ? JSON.parse(raw) : null,
    });

    res.statusCode = nextResponse.status;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      typeof nextResponse.body === 'string'
        ? nextResponse.body
        : JSON.stringify(nextResponse.body),
    );
  });

  return {
    calls,
    setNextResponse(status, body) {
      nextResponse = { status, body };
    },
    listen: () =>
      new Promise((resolve) => {
        server.listen(0, '127.0.0.1', () => {
          const addr = server.address();
          resolve(`http://127.0.0.1:${addr.port}/emails`);
        });
      }),
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

const RAW_KEY_1 = Buffer.from('wattflow-hook-signing-material-0001').toString('base64');
const RAW_KEY_2 = Buffer.from('wattflow-hook-signing-material-0002').toString('base64');
const HOOK_SECRET_1 = `v1,whsec_${RAW_KEY_1}`;
const RESEND_TEST_CRED = 're_test_mock_token_987654';
const SUPABASE_URL = 'https://bafhczoitnzlvbqcfuju.supabase.co';
const FIXED_NOW = 1765000000;

function makeBaseEnv(overrides = {}) {
  return {
    SUPABASE_URL,
    RESEND_API_KEY: RESEND_TEST_CRED,
    SEND_EMAIL_HOOK_SECRET: HOOK_SECRET_1,
    AUTH_EMAIL_FROM: '',
    AUTH_EMAIL_REPLY_TO: '',
    ...overrides,
  };
}

const mockResend = startMockResendServer();
const resendApiUrl = await mockResend.listen();

try {
  // 1. Reject GET / non-POST with 405
  {
    const req = new Request('https://example.com/functions/v1/send-auth-email', {
      method: 'GET',
    });
    const res = await handleSendEmailHookRequest(req, makeBaseEnv(), {
      resendApiUrl,
      nowSec: FIXED_NOW,
    });
    assert.equal(res.status, 405);
    const json = await res.json();
    assert.equal(json.error.http_code, 405);
  }

  // 2. Reject missing webhook headers with 401
  {
    const req = new Request('https://example.com/functions/v1/send-auth-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const res = await handleSendEmailHookRequest(req, makeBaseEnv(), {
      resendApiUrl,
      nowSec: FIXED_NOW,
    });
    assert.equal(res.status, 401);
  }

  // 3. Reject invalid signature, tampered body, and stale timestamp (>300s)
  {
    const payload = JSON.stringify({
      user: { email: 'rider@wattflow.test' },
      email_data: { email_action_type: 'magiclink', token: '123456', token_hash: 'h1' },
    });
    const headers = await signStandardWebhook(payload, RAW_KEY_1, 'msg_bad_sig', FIXED_NOW);

    // Wrong key signature
    const badSigRes = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers: {
          ...headers,
          'webhook-signature': `v1,${encodeBase64(new Uint8Array(32).fill(7))}`,
        },
        body: payload,
      }),
      makeBaseEnv(),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(badSigRes.status, 401);

    // Tampered body
    const tamperedRes = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers,
        body: payload.replace('rider@wattflow.test', 'attacker@evil.test'),
      }),
      makeBaseEnv(),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(tamperedRes.status, 401);

    // Expired timestamp (> 300s tolerance)
    const staleVerify = await verifyStandardWebhook({
      rawBody: payload,
      headers,
      secretEnv: HOOK_SECRET_1,
      nowSec: FIXED_NOW + 305,
    });
    assert.equal(staleVerify.ok, false);
    assert.equal(staleVerify.reason, 'timestamp_out_of_tolerance');
  }

  // 4. Valid magiclink (default VI) -> full branded email + URL-encoded redirect_to
  {
    mockResend.calls.length = 0;
    const rawBody = JSON.stringify({
      user: {
        email: 'duy@wattflow.test',
        user_metadata: {},
      },
      email_data: {
        token: '482910',
        token_hash: 'hash_magic_vi',
        redirect_to: 'https://wattflow.duypham.me/today?from=email',
        email_action_type: 'magiclink',
        site_url: 'https://wattflow.duypham.me',
      },
    });
    const headers = await signStandardWebhook(rawBody, RAW_KEY_1, 'msg_magic_vi', FIXED_NOW);
    const res = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: rawBody,
      }),
      makeBaseEnv(),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {});
    assert.equal(mockResend.calls.length, 1);

    const call = mockResend.calls[0];
    assert.equal(call.authorization, `Bearer ${RESEND_TEST_CRED}`);
    assert.equal(call.idempotencyKey, 'msg_magic_vi-0');
    assert.equal(call.body.from, 'WattFlow <noreply@wattflow.duypham.me>');
    assert.deepEqual(call.body.to, ['duy@wattflow.test']);
    assert.equal(call.body.subject, 'Mã đăng nhập WattFlow');
    assert.ok(call.body.html.includes('<html lang="vi"'));
    assert.ok(call.body.html.includes('482910'));
    assert.ok(call.body.html.includes('wattflow-mark-96.png'));
    assert.ok(!/>[^<]*supabase\.co\/auth\/v1\/verify/i.test(call.body.html));
    const cardHtml = call.body.html.slice(call.body.html.indexOf('</div>'));
    const otpIdx = cardHtml.indexOf('482910');
    const ctaHrefIdx = cardHtml.indexOf('/auth/v1/verify');
    const ctaLabelIdx = cardHtml.lastIndexOf('Đăng nhập WattFlow');
    assert.ok(otpIdx > 0 && ctaHrefIdx > otpIdx && ctaLabelIdx > otpIdx);
    assert.ok(
      call.body.text.includes(
        'https://bafhczoitnzlvbqcfuju.supabase.co/auth/v1/verify?token=hash_magic_vi&type=magiclink&redirect_to=https%3A%2F%2Fwattflow.duypham.me%2Ftoday%3Ffrom%3Demail',
      ),
    );
    assert.ok(!/supabase/i.test(call.body.subject));
    assert.ok(!/powered by/i.test(call.body.html));
    assert.ok(!call.body.html.includes('{{ .ConfirmationURL }}'));
    assert.ok(!call.body.html.includes('{{ .Token }}'));
    assert.ok(!call.body.html.includes('{{ .Email }}'));
  }

  // 5. Valid magiclink with preferred_lang = 'en'
  {
    mockResend.calls.length = 0;
    const rawBody = JSON.stringify({
      user: {
        email: 'en-rider@wattflow.test',
        user_metadata: { preferred_lang: 'en' },
      },
      email_data: {
        token: '771122',
        token_hash: 'hash_magic_en',
        redirect_to: 'https://wattflow.duypham.me/today',
        email_action_type: 'magiclink',
        site_url: 'https://wattflow.duypham.me',
      },
    });
    const headers = await signStandardWebhook(rawBody, RAW_KEY_1, 'msg_magic_en', FIXED_NOW);
    const res = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers,
        body: rawBody,
      }),
      makeBaseEnv(),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(res.status, 200);
    assert.equal(mockResend.calls.length, 1);
    assert.equal(mockResend.calls[0].body.subject, 'Your WattFlow sign-in code');
    assert.ok(mockResend.calls[0].body.html.includes('<html lang="en"'));
    assert.ok(mockResend.calls[0].body.html.includes('Sign in to WattFlow'));
  }

  // 6. Valid signup maps to confirmation template (OTP first, then CTA)
  {
    mockResend.calls.length = 0;
    const rawBody = JSON.stringify({
      user: {
        email: 'newcomer@wattflow.test',
        user_metadata: { preferred_lang: 'en' },
      },
      email_data: {
        token: '654321',
        token_hash: 'hash_signup_1',
        redirect_to: 'https://wattflow.duypham.me',
        email_action_type: 'signup',
        site_url: 'https://wattflow.duypham.me',
      },
    });
    const headers = await signStandardWebhook(rawBody, RAW_KEY_1, 'msg_signup', FIXED_NOW);
    const res = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers,
        body: rawBody,
      }),
      makeBaseEnv(),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(res.status, 200);
    assert.equal(mockResend.calls[0].body.subject, 'Confirm your WattFlow email');
    assert.ok(mockResend.calls[0].body.html.includes('654321'));
    assert.ok(!/>[^<]*supabase\.co\/auth\/v1\/verify/i.test(mockResend.calls[0].body.html));
    const cardHtml = mockResend.calls[0].body.html.slice(mockResend.calls[0].body.html.indexOf('</div>'));
    const otpIdx = cardHtml.indexOf('654321');
    const ctaHrefIdx = cardHtml.indexOf('/auth/v1/verify');
    const ctaLabelIdx = cardHtml.lastIndexOf('Confirm email');
    assert.ok(otpIdx > 0 && ctaHrefIdx > otpIdx && ctaLabelIdx > otpIdx);
    assert.ok(mockResend.calls[0].body.text.includes('type=signup'));
  }

  // 7. Valid recovery, invite, reauthentication (OTP-only), and email alias
  {
    const cases = [
      { action: 'recovery', lang: 'vi', expectedSubject: 'Đặt lại mật khẩu WattFlow', expectLink: true, expectOtp: false },
      { action: 'invite', lang: 'en', expectedSubject: 'You are invited to WattFlow', expectLink: true, expectOtp: false },
      { action: 'reauthentication', lang: 'en', expectedSubject: 'Your WattFlow verification code', expectLink: false, expectOtp: true },
      { action: 'email', lang: 'vi', expectedSubject: 'Mã đăng nhập WattFlow', expectLink: true, expectOtp: true },
    ];
    for (let i = 0; i < cases.length; i += 1) {
      mockResend.calls.length = 0;
      const c = cases[i];
      const rawBody = JSON.stringify({
        user: {
          email: `user-${i}@wattflow.test`,
          user_metadata: { preferred_lang: c.lang },
        },
        email_data: {
          token: '908070',
          token_hash: `hash_${c.action}`,
          redirect_to: 'https://wattflow.duypham.me',
          email_action_type: c.action,
          site_url: 'https://wattflow.duypham.me',
        },
      });
      const headers = await signStandardWebhook(rawBody, RAW_KEY_1, `msg_case_${i}`, FIXED_NOW);
      const res = await handleSendEmailHookRequest(
        new Request('https://example.com/send-auth-email', {
          method: 'POST',
          headers,
          body: rawBody,
        }),
        makeBaseEnv(),
        { resendApiUrl, nowSec: FIXED_NOW },
      );
      assert.equal(res.status, 200);
      assert.equal(mockResend.calls.length, 1);
      assert.equal(mockResend.calls[0].body.subject, c.expectedSubject);
      assert.equal(mockResend.calls[0].body.text.includes('/auth/v1/verify'), c.expectLink);
      assert.equal(mockResend.calls[0].body.text.includes('908070'), c.expectOtp);
    }
  }

  // 8. Secure email_change enabled -> 2 emails with reversed hash mapping & distinct Idempotency-Keys
  {
    mockResend.calls.length = 0;
    const rawBody = JSON.stringify({
      user: {
        email: 'old@wattflow.test',
        new_email: 'new@wattflow.test',
        user_metadata: { preferred_lang: 'en' },
      },
      email_data: {
        token: '111111',
        token_new: '222222',
        token_hash: 'hash_for_new_email',
        token_hash_new: 'hash_for_current_email',
        redirect_to: 'https://wattflow.duypham.me',
        email_action_type: 'email_change',
        site_url: 'https://wattflow.duypham.me',
      },
    });
    const headers = await signStandardWebhook(rawBody, RAW_KEY_1, 'msg_email_chg_2', FIXED_NOW);
    const res = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers,
        body: rawBody,
      }),
      makeBaseEnv(),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(res.status, 200);
    assert.equal(mockResend.calls.length, 2);

    // Current email gets token + token_hash_new
    assert.deepEqual(mockResend.calls[0].body.to, ['old@wattflow.test']);
    assert.equal(mockResend.calls[0].idempotencyKey, 'msg_email_chg_2-0');
    assert.ok(mockResend.calls[0].body.text.includes('token=hash_for_current_email&type=email_change'));

    // New email gets token_new + token_hash
    assert.deepEqual(mockResend.calls[1].body.to, ['new@wattflow.test']);
    assert.equal(mockResend.calls[1].idempotencyKey, 'msg_email_chg_2-1');
    assert.ok(mockResend.calls[1].body.text.includes('token=hash_for_new_email&type=email_change'));
  }

  // 9. Secure email_change disabled -> 1 email to user.new_email using token_hash
  {
    mockResend.calls.length = 0;
    const rawBody = JSON.stringify({
      user: {
        email: 'old@wattflow.test',
        new_email: 'solo-new@wattflow.test',
        user_metadata: { preferred_lang: 'vi' },
      },
      email_data: {
        token: '333333',
        token_new: '',
        token_hash: 'hash_single_new',
        token_hash_new: '',
        redirect_to: 'https://wattflow.duypham.me',
        email_action_type: 'email_change',
        site_url: 'https://wattflow.duypham.me',
      },
    });
    const headers = await signStandardWebhook(rawBody, RAW_KEY_1, 'msg_email_chg_1', FIXED_NOW);
    const res = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers,
        body: rawBody,
      }),
      makeBaseEnv(),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(res.status, 200);
    assert.equal(mockResend.calls.length, 1);
    assert.deepEqual(mockResend.calls[0].body.to, ['solo-new@wattflow.test']);
    assert.ok(mockResend.calls[0].body.text.includes('token=hash_single_new&type=email_change'));
  }

  // 10. Multi-secret webhook rotation + multi-signature header -> 200
  {
    mockResend.calls.length = 0;
    const rawBody = JSON.stringify({
      user: {
        email: 'rotate@wattflow.test',
        user_metadata: { preferred_lang: 'vi' },
      },
      email_data: {
        token: '445566',
        token_hash: 'hash_rotate',
        redirect_to: 'https://wattflow.duypham.me',
        email_action_type: 'magiclink',
        site_url: 'https://wattflow.duypham.me',
      },
    });
    const headers = await signStandardWebhook(rawBody, RAW_KEY_2, 'msg_rotate', FIXED_NOW);
    headers['webhook-signature'] = `v1,${encodeBase64(new Uint8Array(32).fill(1))} ${headers['webhook-signature']}`;

    const res = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers,
        body: rawBody,
      }),
      makeBaseEnv({
        SEND_EMAIL_HOOK_SECRET: `${HOOK_SECRET_1}|v1,whsec_${RAW_KEY_2}`,
      }),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(res.status, 200);
    assert.equal(mockResend.calls.length, 1);
  }

  // 11. HTML escaping (+ "$" replaceAll hazard) & upstream Resend 422 returns redacted 502
  {
    mockResend.calls.length = 0;
    const rawBody = JSON.stringify({
      user: {
        email: 'rider+$&test"<script>@wattflow.test',
        user_metadata: { preferred_lang: 'vi' },
      },
      email_data: {
        token: '12<34>$&',
        token_hash: 'hash_xss',
        redirect_to: 'https://wattflow.duypham.me',
        email_action_type: 'magiclink',
        site_url: 'https://wattflow.duypham.me',
      },
    });
    const headers = await signStandardWebhook(rawBody, RAW_KEY_1, 'msg_escape', FIXED_NOW);
    const okRes = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers,
        body: rawBody,
      }),
      makeBaseEnv(),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(okRes.status, 200);
    const sentHtml = mockResend.calls[0].body.html;
    assert.ok(!sentHtml.includes('<script>'));
    assert.ok(!sentHtml.includes('{{ .Email }}'));
    assert.ok(sentHtml.includes('rider+$&amp;test&quot;&lt;script&gt;@wattflow.test'));
    assert.ok(sentHtml.includes('12&lt;34&gt;$&amp;'));

    // Upstream Resend 422 must return 502 and redact sensitive values
    mockResend.setNextResponse(422, {
      message: `Invalid sender using ${RESEND_TEST_CRED}`,
    });
    const headersFail = await signStandardWebhook(rawBody, RAW_KEY_1, 'msg_upstream_fail', FIXED_NOW);
    const failRes = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers: headersFail,
        body: rawBody,
      }),
      makeBaseEnv(),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(failRes.status, 502);
    const failJson = await failRes.json();
    assert.equal(failJson.error.http_code, 502);
    assert.ok(!failJson.error.message.includes(RESEND_TEST_CRED));
    assert.ok(failJson.error.message.includes('[REDACTED]'));
    mockResend.setNextResponse(200, { id: 're_mock_ok' });
  }

  // 12. Missing/malformed config returns 500 cleanly; unsupported action returns 400
  {
    const rawBody = JSON.stringify({
      user: { email: 'cfg@wattflow.test' },
      email_data: { email_action_type: 'magiclink', token: '123456', token_hash: 'h1' },
    });
    const headers = await signStandardWebhook(rawBody, RAW_KEY_1, 'msg_cfg_err', FIXED_NOW);

    const noHookCfgRes = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers,
        body: rawBody,
      }),
      makeBaseEnv({ SEND_EMAIL_HOOK_SECRET: '' }),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(noHookCfgRes.status, 500);

    const malformedHookCfgRes = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers,
        body: rawBody,
      }),
      makeBaseEnv({ SEND_EMAIL_HOOK_SECRET: 'v1,whsec_!!!invalid!!!' }),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(malformedHookCfgRes.status, 500);

    const noResendCfgRes = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers,
        body: rawBody,
      }),
      makeBaseEnv({ RESEND_API_KEY: '' }),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(noResendCfgRes.status, 500);

    const malformedUrlRes = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers,
        body: rawBody,
      }),
      makeBaseEnv({ SUPABASE_URL: 'not a valid url' }),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(malformedUrlRes.status, 500);

    const badActionBody = JSON.stringify({
      user: { email: 'bad@wattflow.test' },
      email_data: { email_action_type: 'unknown_action', token: '123456', token_hash: 'h1' },
    });
    const badHeaders = await signStandardWebhook(badActionBody, RAW_KEY_1, 'msg_bad_act', FIXED_NOW);
    const badActionRes = await handleSendEmailHookRequest(
      new Request('https://example.com/send-auth-email', {
        method: 'POST',
        headers: badHeaders,
        body: badActionBody,
      }),
      makeBaseEnv(),
      { resendApiUrl, nowSec: FIXED_NOW },
    );
    assert.equal(badActionRes.status, 400);
  }

  console.log('test-send-auth-email PASS (all 12 suites verified)');
} finally {
  await mockResend.close();
}
