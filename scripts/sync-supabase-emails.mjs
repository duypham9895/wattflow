import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT_DIR = path.resolve(__dirname, '..');
const MAX_TEMPLATE_BYTES = 25000;
const REQUEST_TIMEOUT_MS = 20000;
const MAX_ERROR_SNIPPET_CHARS = 500;
const ALLOWED_PAYLOAD_KEY_RE = /^mailer_(subjects|templates)_[a-z_]+$/;
const PROJECT_REF_RE = /^[a-z0-9-]+$/i;

export const TEMPLATE_SPECS = Object.freeze({
  magic_link: { requiredVars: ['{{ .ConfirmationURL }}', '{{ .Token }}'] },
  confirmation: { requiredVars: ['{{ .ConfirmationURL }}', '{{ .Token }}'] },
  email_change: { requiredVars: ['{{ .ConfirmationURL }}', '{{ .NewEmail }}'] },
  recovery: { requiredVars: ['{{ .ConfirmationURL }}'] },
  invite: { requiredVars: ['{{ .ConfirmationURL }}'] },
  reauthentication: { requiredVars: ['{{ .Token }}'] },
});

const TEMPLATE_SLOTS = Object.keys(TEMPLATE_SPECS);

/**
 * Strips trailing whitespace and optional TOML inline comment outside quotes.
 */
function parseQuotedTomlValue(rawValue, lineNumber) {
  const trimmed = rawValue.trimStart();
  if (!trimmed) {
    throw new Error(`supabase/config.toml:${lineNumber}: empty value`);
  }

  const quote = trimmed[0];
  if (quote === "'") {
    const closeIdx = trimmed.indexOf("'", 1);
    if (closeIdx === -1) {
      throw new Error(
        `supabase/config.toml:${lineNumber}: unterminated literal string`,
      );
    }
    const trailing = trimmed.slice(closeIdx + 1).trim();
    if (trailing && !trailing.startsWith('#')) {
      throw new Error(
        `supabase/config.toml:${lineNumber}: unexpected trailing tokens "${trailing}"`,
      );
    }
    return trimmed.slice(1, closeIdx);
  }

  if (quote === '"') {
    let i = 1;
    let escaped = false;
    while (i < trimmed.length) {
      const ch = trimmed[i];
      if (escaped) {
        escaped = false;
        i += 1;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        i += 1;
        continue;
      }
      if (ch === '"') {
        const trailing = trimmed.slice(i + 1).trim();
        if (trailing && !trailing.startsWith('#')) {
          throw new Error(
            `supabase/config.toml:${lineNumber}: unexpected trailing tokens "${trailing}"`,
          );
        }
        return JSON.parse(trimmed.slice(0, i + 1));
      }
      i += 1;
    }
    throw new Error(
      `supabase/config.toml:${lineNumber}: unterminated double-quoted string`,
    );
  }

  throw new Error(
    `supabase/config.toml:${lineNumber}: expected quoted string value`,
  );
}

/**
 * Parses [auth.email.template.<slot>] sections from supabase/config.toml.
 */
export function parseEmailTemplatesFromToml(tomlText) {
  if (typeof tomlText !== 'string' || !tomlText.trim()) {
    throw new Error('supabase/config.toml is empty');
  }

  const parsed = {};
  let currentSlot = null;
  let currentSection = null;
  const lines = tomlText.split(/\r?\n/);

  for (let idx = 0; idx < lines.length; idx += 1) {
    const lineNumber = idx + 1;
    const rawLine = lines[idx].trim();
    if (!rawLine || rawLine.startsWith('#')) continue;

    if (rawLine.startsWith('[')) {
      const headerMatch = rawLine.match(/^\[([^\[\]]+)\]\s*(?:#.*)?$/);
      if (!headerMatch) {
        throw new Error(
          `supabase/config.toml:${lineNumber}: invalid section header "${rawLine}"`,
        );
      }
      currentSection = headerMatch[1].trim();
      const tplPrefix = 'auth.email.template.';
      if (currentSection.startsWith(tplPrefix)) {
        const slot = currentSection.slice(tplPrefix.length);
        if (!Object.hasOwn(TEMPLATE_SPECS, slot)) {
          throw new Error(
            `supabase/config.toml:${lineNumber}: unsupported email template slot "${slot}"`,
          );
        }
        if (Object.hasOwn(parsed, slot)) {
          throw new Error(
            `supabase/config.toml:${lineNumber}: duplicate template section "${slot}"`,
          );
        }
        parsed[slot] = {};
        currentSlot = slot;
      } else {
        currentSlot = null;
      }
      continue;
    }

    if (!currentSlot) continue;

    const eqIdx = rawLine.indexOf('=');
    if (eqIdx === -1) {
      throw new Error(
        `supabase/config.toml:${lineNumber}: expected key = value assignment`,
      );
    }
    const key = rawLine.slice(0, eqIdx).trim();
    const rawVal = rawLine.slice(eqIdx + 1);
    if (key === 'subject' || key === 'content_path') {
      parsed[currentSlot][key] = parseQuotedTomlValue(rawVal, lineNumber);
    }
  }

  for (const slot of TEMPLATE_SLOTS) {
    const entry = parsed[slot];
    if (!entry) {
      throw new Error(
        `supabase/config.toml missing [auth.email.template.${slot}] section`,
      );
    }
    if (typeof entry.subject !== 'string' || !entry.subject.trim()) {
      throw new Error(
        `supabase/config.toml [auth.email.template.${slot}] missing non-empty subject`,
      );
    }
    if (typeof entry.content_path !== 'string' || !entry.content_path.trim()) {
      throw new Error(
        `supabase/config.toml [auth.email.template.${slot}] missing non-empty content_path`,
      );
    }
  }

  return parsed;
}

/**
 * Validates templates on disk and constructs a strict 12-key PATCH payload.
 */
export function buildAuthEmailPatchPayload(rootDir = DEFAULT_ROOT_DIR) {
  const resolvedRoot = path.resolve(rootDir);
  const configPath = path.join(resolvedRoot, 'supabase', 'config.toml');
  if (!fs.existsSync(configPath)) {
    throw new Error(`Missing config file: ${configPath}`);
  }

  const parsedTemplates = parseEmailTemplatesFromToml(
    fs.readFileSync(configPath, 'utf8'),
  );
  const payload = {};
  const summary = [];

  for (const slot of TEMPLATE_SLOTS) {
    const { subject, content_path: contentPath } = parsedTemplates[slot];
    const resolvedTemplatePath = path.resolve(resolvedRoot, contentPath);
    if (!resolvedTemplatePath.startsWith(resolvedRoot + path.sep)) {
      throw new Error(
        `Template path traversal rejected for "${slot}": ${contentPath}`,
      );
    }
    if (!fs.existsSync(resolvedTemplatePath)) {
      throw new Error(`Missing HTML template for "${slot}": ${contentPath}`);
    }

    const html = fs.readFileSync(resolvedTemplatePath, 'utf8');
    if (!html.trim()) {
      throw new Error(`Empty HTML template for "${slot}": ${contentPath}`);
    }
    const htmlBytes = Buffer.byteLength(html, 'utf8');
    if (htmlBytes >= MAX_TEMPLATE_BYTES) {
      throw new Error(
        `Template "${slot}" (${contentPath}) is ${htmlBytes} bytes (limit < ${MAX_TEMPLATE_BYTES})`,
      );
    }

    for (const reqVar of TEMPLATE_SPECS[slot].requiredVars) {
      if (!html.includes(reqVar)) {
        throw new Error(
          `Template "${slot}" (${contentPath}) missing required variable ${reqVar}`,
        );
      }
    }

    const subjectKey = `mailer_subjects_${slot}`;
    const templateKey = `mailer_templates_${slot}_content`;
    payload[subjectKey] = subject;
    payload[templateKey] = html;

    summary.push({
      slot,
      subjectKey,
      templateKey,
      contentPath,
      subjectLength: subject.length,
      htmlBytes,
    });
  }

  const keys = Object.keys(payload);
  if (keys.length !== 12) {
    throw new Error(`Expected exact 12 payload keys, built ${keys.length}`);
  }
  for (const key of keys) {
    if (!ALLOWED_PAYLOAD_KEY_RE.test(key)) {
      throw new Error(`Disallowed payload key generated: ${key}`);
    }
  }

  return { payload, summary };
}

function redactValue(text, sensitiveValue) {
  if (!text) return '';
  if (!sensitiveValue || sensitiveValue.length < 4) return text;
  return text.split(sensitiveValue).join('[REDACTED]');
}

function formatErrorSnippet(rawText, sensitiveValue) {
  const clean = redactValue(String(rawText || '').replace(/\s+/g, ' ').trim(), sensitiveValue);
  if (!clean) return '(empty response body)';
  return clean.length > MAX_ERROR_SNIPPET_CHARS
    ? `${clean.slice(0, MAX_ERROR_SNIPPET_CHARS)}...`
    : clean;
}

function diffPayloadKeys(liveConfig, payload) {
  const changed = [];
  for (const key of Object.keys(payload)) {
    if (!liveConfig || liveConfig[key] !== payload[key]) {
      changed.push(key);
    }
  }
  return changed;
}

async function requestAuthConfig({ method, url, accessToken, body }) {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: 'application/json',
  };
  const init = {
    method,
    headers,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  const res = await fetch(url, init);
  const rawBody = await res.text();
  return { status: res.status, ok: res.ok, rawBody };
}

function buildApiErrorMessage(method, status, rawBody, accessToken) {
  const snippet = formatErrorSnippet(rawBody, accessToken);
  let msg = `Supabase Management API ${method} /config/auth failed with HTTP ${status}: ${snippet}`;
  if (/custom\s+smtp|smtp\s+provider|enable\s+custom\s+smtp/i.test(snippet)) {
    msg +=
      '\nHint: Enable Custom SMTP in Supabase Authentication settings to allow custom email templates (see docs/SUPABASE-EMAIL-SETUP.md).';
  }
  return msg;
}

/**
 * Executes validation, dry-run inspection, live drift check, or idempotent PATCH sync.
 */
export async function syncSupabaseEmails(options = {}) {
  const rootDir = options.rootDir ?? DEFAULT_ROOT_DIR;
  const dryRun = Boolean(options.dryRun);
  const checkLive = Boolean(options.checkLive);
  const log = options.log ?? console.log;

  if (dryRun && checkLive) {
    throw new Error('Cannot combine --dry-run and --check-live');
  }

  const { payload, summary } = buildAuthEmailPatchPayload(rootDir);

  if (dryRun) {
    log('sync-supabase-emails DRY RUN PASS (12 API fields across 6 slots):');
    for (const item of summary) {
      log(
        ` - ${item.slot}: ${item.templateKey} (${item.htmlBytes} B), ${item.subjectKey} (${item.subjectLength} chars)`,
      );
    }
    log(`Target API keys (${Object.keys(payload).length}): ${Object.keys(payload).join(', ')}`);
    return { mode: 'dry-run', ok: true, summary, payloadKeys: Object.keys(payload) };
  }

  const projectRef = (options.projectRef ?? process.env.SUPABASE_PROJECT_REF ?? '').trim();
  if (!projectRef || !PROJECT_REF_RE.test(projectRef)) {
    throw new Error(
      'Missing or invalid SUPABASE_PROJECT_REF (expected alphanumeric/hyphen project ref)',
    );
  }

  const accessToken = (
    options.accessToken ?? process.env.SUPABASE_ACCESS_TOKEN ?? ''
  ).trim();
  if (!accessToken) {
    throw new Error(
      'Missing SUPABASE_ACCESS_TOKEN environment variable for Supabase Management API',
    );
  }

  const apiBaseUrl = (
    options.apiBaseUrl ?? process.env.SUPABASE_API_BASE_URL ?? 'https://api.supabase.com'
  )
    .trim()
    .replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(apiBaseUrl)) {
    throw new Error(`Invalid SUPABASE_API_BASE_URL: ${apiBaseUrl}`);
  }

  const authConfigUrl = `${apiBaseUrl}/v1/projects/${projectRef}/config/auth`;

  const fetchLive = async () => {
    const res = await requestAuthConfig({
      method: 'GET',
      url: authConfigUrl,
      accessToken,
    });
    if (!res.ok) {
      throw new Error(
        buildApiErrorMessage('GET', res.status, res.rawBody, accessToken),
      );
    }
    let data;
    try {
      data = JSON.parse(res.rawBody);
    } catch {
      throw new Error(
        `Supabase Management API GET returned invalid JSON: ${formatErrorSnippet(res.rawBody, accessToken)}`,
      );
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Supabase Management API GET returned non-object payload');
    }
    return data;
  };

  const liveBefore = await fetchLive();
  const changedKeys = diffPayloadKeys(liveBefore, payload);

  if (checkLive) {
    if (changedKeys.length === 0) {
      log('Check passed: all 6 Supabase Auth email templates and subjects are in sync.');
      return { mode: 'check-live', ok: true, driftedKeys: [] };
    }
    throw new Error(
      `Drift detected (${changedKeys.length}/12 keys differ): ${changedKeys.join(', ')}`,
    );
  }

  if (changedKeys.length === 0) {
    log('All 6 Supabase Auth email templates and subjects are already in sync (no-op).');
    return { mode: 'sync', ok: true, noop: true, changedKeys: [] };
  }

  log(`Drifted keys (${changedKeys.length}): ${changedKeys.join(', ')}`);

  const patchPayload = {};
  for (const key of Object.keys(payload)) {
    if (!ALLOWED_PAYLOAD_KEY_RE.test(key)) {
      throw new Error(`Refusing unexpected PATCH key: ${key}`);
    }
    patchPayload[key] = payload[key];
  }

  const patchRes = await requestAuthConfig({
    method: 'PATCH',
    url: authConfigUrl,
    accessToken,
    body: patchPayload,
  });
  if (!patchRes.ok) {
    throw new Error(
      buildApiErrorMessage('PATCH', patchRes.status, patchRes.rawBody, accessToken),
    );
  }

  const liveAfter = await fetchLive();
  const mismatchedKeys = diffPayloadKeys(liveAfter, payload);
  if (mismatchedKeys.length > 0) {
    throw new Error(
      `Post-PATCH read-back verification failed (${mismatchedKeys.length} mismatched key(s)): ${mismatchedKeys.join(', ')}`,
    );
  }

  log(
    `Synced and verified all 6 Supabase Auth email templates (${TEMPLATE_SLOTS.join(', ')}) for project ${projectRef}.`,
  );
  return {
    mode: 'sync',
    ok: true,
    noop: false,
    changedKeys,
    syncedSlots: [...TEMPLATE_SLOTS],
  };
}

export function parseCliArgs(argv) {
  const opts = {
    dryRun: false,
    checkLive: false,
    help: false,
    projectRef: undefined,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--check-live') {
      opts.checkLive = true;
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--project-ref') {
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        throw new Error('Missing value for --project-ref');
      }
      opts.projectRef = next;
      i += 1;
    } else if (arg.startsWith('--project-ref=')) {
      const val = arg.slice('--project-ref='.length);
      if (!val) {
        throw new Error('Missing value for --project-ref=');
      }
      opts.projectRef = val;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return opts;
}

async function runCli() {
  try {
    const opts = parseCliArgs(process.argv.slice(2));
    if (opts.help) {
      console.log(
        [
          'Usage: node scripts/sync-supabase-emails.mjs [options]',
          '',
          'Options:',
          '  --dry-run             Validate templates and print payload summary without HTTP calls',
          '  --check-live          Check whether hosted Auth email templates match repo (exit 1 on drift)',
          '  --project-ref <ref>   Override SUPABASE_PROJECT_REF',
          '  --help, -h            Show this help message',
        ].join('\n'),
      );
      return;
    }
    await syncSupabaseEmails(opts);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`sync-supabase-emails FAIL: ${msg}`);
    process.exit(1);
  }
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await runCli();
}
