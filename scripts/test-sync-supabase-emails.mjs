import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import {
  buildAuthEmailPatchPayload,
  parseEmailTemplatesFromToml,
} from './sync-supabase-emails.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const syncScriptPath = path.join(__dirname, 'sync-supabase-emails.mjs');

const EXPECTED_SLOTS = [
  'magic_link',
  'confirmation',
  'email_change',
  'recovery',
  'invite',
  'reauthentication',
];

const EXPECTED_KEYS = EXPECTED_SLOTS.flatMap((slot) => [
  `mailer_subjects_${slot}`,
  `mailer_templates_${slot}_content`,
]);

async function runSyncCli(args = [], envOverrides = {}) {
  const env = { ...process.env, ...envOverrides };
  try {
    const { stdout, stderr } = await execFileAsync(
      process.execPath,
      [syncScriptPath, ...args],
      { cwd: rootDir, env },
    );
    return { code: 0, stdout, stderr };
  } catch (err) {
    return {
      code: typeof err.code === 'number' ? err.code : 1,
      stdout: err.stdout ?? '',
      stderr: err.stderr ?? '',
    };
  }
}

function startMockSupabaseServer({
  initialConfig = {},
  patchStatus = 200,
  patchErrorBody = null,
  ignoreMagicLinkWrite = false,
} = {}) {
  const state = { ...initialConfig };
  const requests = [];

  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const bodyText = Buffer.concat(chunks).toString('utf8');
    let parsedBody = null;
    if (bodyText) {
      parsedBody = JSON.parse(bodyText);
    }

    requests.push({
      method: req.method,
      url: req.url,
      authorization: req.headers.authorization,
      body: parsedBody,
    });

    res.setHeader('Content-Type', 'application/json');

    if (req.url !== '/v1/projects/testref123/config/auth') {
      res.statusCode = 404;
      res.end(JSON.stringify({ message: 'Not found' }));
      return;
    }

    if (req.method === 'GET') {
      res.statusCode = 200;
      res.end(JSON.stringify(state));
      return;
    }

    if (req.method === 'PATCH') {
      if (patchStatus !== 200) {
        res.statusCode = patchStatus;
        res.end(JSON.stringify(patchErrorBody ?? { message: 'Error' }));
        return;
      }

      for (const [k, v] of Object.entries(parsedBody ?? {})) {
        if (ignoreMagicLinkWrite && k === 'mailer_templates_magic_link_content') {
          continue;
        }
        state[k] = v;
      }
      res.statusCode = 200;
      res.end(JSON.stringify(state));
      return;
    }

    res.statusCode = 405;
    res.end(JSON.stringify({ message: 'Method not allowed' }));
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        state,
        requests,
        close: () =>
          new Promise((closeResolve, closeReject) => {
            server.close((err) => (err ? closeReject(err) : closeResolve()));
          }),
      });
    });
  });
}

// 0. Unit check on TOML parser & payload builder
{
  const { payload, summary } = buildAuthEmailPatchPayload(rootDir);
  assert.equal(summary.length, 6);
  assert.deepEqual(Object.keys(payload).sort(), [...EXPECTED_KEYS].sort());
  assert.ok(payload.mailer_templates_magic_link_content.includes('{{ .Token }}'));
  assert.ok(payload.mailer_templates_confirmation_content.includes('{{ .Token }}'));

  assert.throws(
    () =>
      parseEmailTemplatesFromToml(
        '[auth.email.template.unknown_slot]\nsubject = "x"\ncontent_path = "./a.html"\n',
      ),
    /unsupported email template slot/,
  );
}

// 1. --dry-run on real repo
{
  const res = await runSyncCli(['--dry-run'], {
    SUPABASE_ACCESS_TOKEN: '',
    SUPABASE_PROJECT_REF: '',
  });
  assert.equal(res.code, 0, `--dry-run failed: ${res.stderr}`);
  for (const slot of EXPECTED_SLOTS) {
    assert.ok(
      res.stdout.includes(slot),
      `--dry-run stdout missing slot "${slot}"`,
    );
  }
}

// 2. Live drift -> PATCH (exact 12 keys) -> post-PATCH GET verify & unrelated keys intact
const sharedLiveState = {
  site_url: 'https://wattflow.duypham.me',
  uri_allow_list: 'https://wattflow-hazel.vercel.app',
  external_google_enabled: true,
  mailer_subjects_magic_link: 'Your sign-in link',
  mailer_templates_magic_link_content:
    '<h2>Your sign-in link</h2><p><a href="{{ .ConfirmationURL }}">Sign in</a></p>',
};
const dummyToken = 'dummy-test-val';

{
  const mock = await startMockSupabaseServer({ initialConfig: sharedLiveState });
  try {
    const res = await runSyncCli([], {
      SUPABASE_API_BASE_URL: mock.baseUrl,
      SUPABASE_PROJECT_REF: 'testref123',
      SUPABASE_ACCESS_TOKEN: dummyToken,
    });
    assert.equal(res.code, 0, `Live sync failed: ${res.stderr}`);

    const gets = mock.requests.filter((r) => r.method === 'GET');
    const patches = mock.requests.filter((r) => r.method === 'PATCH');
    assert.equal(gets.length, 2, 'Expected pre-check GET and post-write verify GET');
    assert.equal(patches.length, 1, 'Expected exactly 1 PATCH');

    const patchBody = patches[0].body;
    assert.deepEqual(Object.keys(patchBody).sort(), [...EXPECTED_KEYS].sort());
    assert.equal(mock.state.site_url, 'https://wattflow.duypham.me');
    assert.equal(mock.state.uri_allow_list, 'https://wattflow-hazel.vercel.app');
    assert.equal(mock.state.external_google_enabled, true);
    assert.ok(mock.state.mailer_templates_magic_link_content.includes('{{ .Token }}'));
    assert.ok(mock.state.mailer_templates_confirmation_content.includes('{{ .Token }}'));

    const { payload } = buildAuthEmailPatchPayload(rootDir);
    for (const k of EXPECTED_KEYS) {
      assert.equal(mock.state[k], payload[k], `Synced value mismatch on ${k}`);
    }

    // 3. Idempotent no-op when already synced
    const syncedMock = await startMockSupabaseServer({ initialConfig: mock.state });
    try {
      const noopRes = await runSyncCli([], {
        SUPABASE_API_BASE_URL: syncedMock.baseUrl,
        SUPABASE_PROJECT_REF: 'testref123',
        SUPABASE_ACCESS_TOKEN: dummyToken,
      });
      assert.equal(noopRes.code, 0, `Idempotent no-op failed: ${noopRes.stderr}`);
      assert.equal(syncedMock.requests.filter((r) => r.method === 'GET').length, 1);
      assert.equal(syncedMock.requests.filter((r) => r.method === 'PATCH').length, 0);
      assert.ok(noopRes.stdout.includes('already in sync'));

      const checkSyncedRes = await runSyncCli(['--check-live'], {
        SUPABASE_API_BASE_URL: syncedMock.baseUrl,
        SUPABASE_PROJECT_REF: 'testref123',
        SUPABASE_ACCESS_TOKEN: dummyToken,
      });
      assert.equal(checkSyncedRes.code, 0, `--check-live failed on synced state: ${checkSyncedRes.stderr}`);
      assert.ok(checkSyncedRes.stdout.includes('Check passed'));
    } finally {
      await syncedMock.close();
    }
  } finally {
    await mock.close();
  }
}

// 3b. --check-live exits non-zero when live config has drifted without sending PATCH
{
  const mock = await startMockSupabaseServer({ initialConfig: sharedLiveState });
  try {
    const res = await runSyncCli(['--check-live'], {
      SUPABASE_API_BASE_URL: mock.baseUrl,
      SUPABASE_PROJECT_REF: 'testref123',
      SUPABASE_ACCESS_TOKEN: dummyToken,
    });
    assert.notEqual(res.code, 0, 'Expected --check-live to fail on drifted live state');
    assert.match(res.stderr, /Drift detected/);
    assert.equal(mock.requests.filter((r) => r.method === 'PATCH').length, 0);
  } finally {
    await mock.close();
  }
}

// 4. Silent-ignore guard on PATCH HTTP 200
{
  const mock = await startMockSupabaseServer({
    initialConfig: sharedLiveState,
    ignoreMagicLinkWrite: true,
  });
  try {
    const res = await runSyncCli([], {
      SUPABASE_API_BASE_URL: mock.baseUrl,
      SUPABASE_PROJECT_REF: 'testref123',
      SUPABASE_ACCESS_TOKEN: dummyToken,
    });
    assert.notEqual(res.code, 0, 'Expected failure when PATCH silently dropped a template');
    assert.match(res.stderr, /mailer_templates_magic_link_content/);
  } finally {
    await mock.close();
  }
}

// 5. API 403 error & token redaction
{
  const mock = await startMockSupabaseServer({
    initialConfig: sharedLiveState,
    patchStatus: 403,
    patchErrorBody: {
      message: `Custom SMTP required (token echo check: ${dummyToken})`,
    },
  });
  try {
    const res = await runSyncCli([], {
      SUPABASE_API_BASE_URL: mock.baseUrl,
      SUPABASE_PROJECT_REF: 'testref123',
      SUPABASE_ACCESS_TOKEN: dummyToken,
    });
    assert.notEqual(res.code, 0, 'Expected non-zero exit on HTTP 403');
    assert.match(res.stderr, /403/);
    assert.match(res.stderr, /Custom SMTP/);
    assert.equal(res.stdout.includes(dummyToken), false, 'Token leaked to stdout');
    assert.equal(res.stderr.includes(dummyToken), false, 'Token leaked to stderr');
  } finally {
    await mock.close();
  }
}

// 6. Missing env without --dry-run
{
  const res = await runSyncCli([], {
    SUPABASE_PROJECT_REF: 'testref123',
    SUPABASE_ACCESS_TOKEN: '',
  });
  assert.notEqual(res.code, 0, 'Expected non-zero exit when token is missing');
  assert.match(res.stderr, /SUPABASE_ACCESS_TOKEN/);
}

console.log('test-sync-supabase-emails PASS (all 8 test suites verified)');
