import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const srcDir = path.join(root, 'src');

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx|css)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const errors = [];
const srcFiles = walk(srcDir);

const DINGBAT_RE = /[♥✦✎⇅◷♪★☆📍✉↺🚀✨]/;
const TRANSITION_ALL_RE = /\btransition\s*:\s*all\b|\btransition-all\b/i;
const FONT_CDN_RE = /fonts\.googleapis\.com|\bNewsreader\b|['"]Inter['"]/i;
const VW_100_RE = /\b100vw\b/;
const OUTER_RING_RE = /\bring-(?:[0-9]+|inset)\b/;
const NEG_CHART_LEFT_MARGIN_RE = /margin=\{\{[^}]*left\s*:\s*-/;
const SMALL_CHART_TICK_RE = /tick=\{\{[^}]*fontSize\s*:\s*(?:[0-9]|1[0-2])\b/;
const SMALL_DOM_TEXT_RE = /\btext-\[(?:[0-9]|1[0-2])px\]/;

for (const file of srcFiles) {
  const rel = path.relative(root, file);
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, idx) => {
    const ln = idx + 1;
    if (DINGBAT_RE.test(line)) {
      errors.push(`${rel}:${ln} contains Unicode dingbat`);
    }
    if (TRANSITION_ALL_RE.test(line)) {
      errors.push(`${rel}:${ln} contains forbidden transition: all / transition-all`);
    }
    if (FONT_CDN_RE.test(line)) {
      errors.push(`${rel}:${ln} references Newsreader / Inter / Google Fonts CDN`);
    }
    if (VW_100_RE.test(line)) {
      errors.push(`${rel}:${ln} contains forbidden 100vw (use % / clip instead)`);
    }
    if (OUTER_RING_RE.test(line)) {
      errors.push(`${rel}:${ln} contains outer ring-* utility (use inside border or focus-visible outline)`);
    }
    if (NEG_CHART_LEFT_MARGIN_RE.test(line)) {
      errors.push(`${rel}:${ln} contains negative Recharts left margin (causes Y/X axis label collision)`);
    }
    if (SMALL_CHART_TICK_RE.test(line)) {
      errors.push(`${rel}:${ln} contains Recharts axis tick fontSize < 13px`);
    }
    if (SMALL_DOM_TEXT_RE.test(line)) {
      errors.push(`${rel}:${ln} contains text-[<13px] font size (minimum UI font size is 13px)`);
    }
  });
}

const cssPath = path.join(srcDir, 'index.css');
const cssText = fs.readFileSync(cssPath, 'utf8');
if (!/@layer\s+base\s*\{/.test(cssText)) {
  errors.push('src/index.css must wrap element resets inside @layer base');
}
if (!/select\s*\{[^}]*appearance\s*:\s*none/i.test(cssText)) {
  errors.push('src/index.css must style <select> with appearance: none and custom chevron inside @layer base');
}
const cssClean = cssText.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
let braceDepth = 0;
let inLayerBlock = false;
let layerStartDepth = -1;
cssClean.split(/\r?\n/).forEach((rawLine, idx) => {
  const ln = idx + 1;
  const line = rawLine.trim();
  if (!inLayerBlock && /^@layer\b[^{;]*\{/.test(line)) {
    inLayerBlock = true;
    layerStartDepth = braceDepth;
  }
  if (!inLayerBlock && braceDepth === 0 && /^(html|body|input|select|textarea)\b/.test(line)) {
    errors.push(`src/index.css:${ln} declares unlayered element rule outside @layer base: ${line}`);
  }
  const opens = (rawLine.match(/\{/g) || []).length;
  const closes = (rawLine.match(/\}/g) || []).length;
  braceDepth += opens - closes;
  if (inLayerBlock && braceDepth <= layerStartDepth) {
    inLayerBlock = false;
    layerStartDepth = -1;
  }
});

function checkCopyFile(relPath, options = {}) {
  const full = path.join(root, relPath);
  const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);

  const DEV_LEAK_RE = /biến môi trường|environment variable|supabase|\bsql\b|api key|magic link|\bPWA\b/i;
  const EM_DASH_RE = /—/;
  const CLICHE_RE = /\b(delve|seamless|elevate|tapestry|reimagined|tailored)\b|bức tranh toàn cảnh|đối phương|thông minh cho mọi cấp độ|\bBền vững\b/i;
  // Unicode-safe boundary so Vietnamese diacritics like 'sự' match cleanly
  const VI_NOM_RE = /(?<![\p{L}\p{N}_])(việc|sự|quá trình)(?![\p{L}\p{N}_])/iu;

  lines.forEach((line, idx) => {
    const ln = idx + 1;
    if (/^\s*\/\//.test(line)) return;
    const literals = line.match(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g) ?? [];
    for (const lit of literals) {
      const val = lit.slice(1, -1);
      if (DEV_LEAK_RE.test(val)) {
        errors.push(`${relPath}:${ln} leaks dev/infra jargon: ${lit}`);
      }
      if (EM_DASH_RE.test(val)) {
        errors.push(`${relPath}:${ln} contains prose em-dash (—): ${lit}`);
      }
      if (CLICHE_RE.test(val)) {
        errors.push(`${relPath}:${ln} contains banned AI cliché: ${lit}`);
      }
      if (options.checkViNominalizations && VI_NOM_RE.test(val)) {
        errors.push(`${relPath}:${ln} contains VI nominalization (việc/sự/quá trình): ${lit}`);
      }
    }
  });
}

checkCopyFile('src/i18n/vi.ts', { checkViNominalizations: true });
checkCopyFile('src/i18n/en.ts', { checkViNominalizations: false });
checkCopyFile('src/utils/shareCard.ts', { checkViNominalizations: true });
checkCopyFile('src/data/cycleGenerator.ts', { checkViNominalizations: true });
checkCopyFile('src/data/workoutLibrary.ts', { checkViNominalizations: true });

const cycleGenPath = path.join(root, 'src/data/cycleGenerator.ts');
const cycleGenText = fs.readFileSync(cycleGenPath, 'utf8');
for (const requiredPath of ['Workouts → Sweet Spot', 'Workouts → Testing → Ramp Test']) {
  if (!cycleGenText.includes(requiredPath)) {
    errors.push(`src/data/cycleGenerator.ts missing verbatim MyWhoosh path "${requiredPath}"`);
  }
}

// Design token parity between src/design/tokens.json and src/index.css
const tokensPath = path.join(srcDir, 'design', 'tokens.json');
const tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf8'));
const cssVars = new Map();
for (const match of cssText.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
  cssVars.set(match[1], match[2].trim());
}
const expectedCssTokenMap = {
  '--bg-app': tokens.color.surface.app,
  '--bg-chrome': tokens.color.surface.chrome,
  '--bg-surface': tokens.color.surface.card,
  '--bg-surface-subtle': tokens.color.surface.cardSubtle,
  '--bg-elevated': tokens.color.surface.elevated,
  '--bg-hover': tokens.color.surface.hover,
  '--rule': tokens.color.border.rule,
  '--rule-ui': tokens.color.border.control,
  '--dot-rest': tokens.color.border.dotRest,
  '--text-primary': tokens.color.ink.primary,
  '--text-secondary': tokens.color.ink.secondary,
  '--text-muted': tokens.color.ink.muted,
  '--accent-volt': tokens.color.brand.volt,
  '--accent-volt-ink': tokens.color.brand.voltInk,
  '--accent-volt-border': tokens.color.border.volt,
  '--indoor': tokens.color.mode.indoor.base,
  '--indoor-text': tokens.color.mode.indoor.text,
  '--indoor-bg': tokens.color.mode.indoor.bg,
  '--outdoor': tokens.color.mode.outdoor.base,
  '--outdoor-text': tokens.color.mode.outdoor.text,
  '--outdoor-bg': tokens.color.mode.outdoor.bg,
  '--recovery': tokens.color.mode.recovery.base,
  '--recovery-text': tokens.color.mode.recovery.text,
  '--recovery-bg': tokens.color.mode.recovery.bg,
  '--amber': tokens.color.status.amber.base,
  '--amber-text': tokens.color.status.amber.text,
  '--amber-bg': tokens.color.status.amber.bg,
  '--danger': tokens.color.status.danger.base,
  '--danger-border': tokens.color.border.danger,
  '--danger-fill': tokens.color.status.danger.fill,
  '--strava': tokens.color.partner.strava.base,
  '--strava-text': tokens.color.partner.strava.text,
  '--zone-z1': tokens.color.zones.Z1,
  '--zone-z2': tokens.color.zones.Z2,
  '--zone-z3': tokens.color.zones.Z3,
  '--zone-ss': tokens.color.zones.SS,
  '--zone-z4': tokens.color.zones.Z4,
  '--zone-z5': tokens.color.zones.Z5,
  '--zone-z6': tokens.color.zones.Z6,
  '--zone-z7': tokens.color.zones.Z7,
};
for (const [cssVar, expectedVal] of Object.entries(expectedCssTokenMap)) {
  const actual = cssVars.get(cssVar);
  if (!actual || actual.toLowerCase() !== expectedVal.toLowerCase()) {
    errors.push(
      `src/index.css ${cssVar} (${actual ?? 'missing'}) drifted from src/design/tokens.json (${expectedVal})`,
    );
  }
}

// Raster brand, favicon, BIMI & HTML head icon verification
for (const pngRel of [
  'public/email/wattflow-mark-96.png',
  'public/email/wattflow-avatar-512.png',
  'public/favicon-32x32.png',
  'public/favicon-48x48.png',
  'public/favicon-96x96.png',
]) {
  const pngAbs = path.join(root, pngRel);
  if (!fs.existsSync(pngAbs)) {
    errors.push(`Missing raster asset: ${pngRel}`);
    continue;
  }
  const buf = fs.readFileSync(pngAbs);
  const isPng =
    buf.length > 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47;
  if (!isPng) {
    errors.push(`${pngRel} is not a valid PNG file`);
  }
}

const icoRel = 'public/favicon.ico';
const icoAbs = path.join(root, icoRel);
if (!fs.existsSync(icoAbs)) {
  errors.push(`Missing favicon ICO asset: ${icoRel}`);
} else {
  const icoBuf = fs.readFileSync(icoAbs);
  const isIco =
    icoBuf.length > 100 &&
    icoBuf[0] === 0x00 &&
    icoBuf[1] === 0x00 &&
    icoBuf[2] === 0x01 &&
    icoBuf[3] === 0x00;
  if (!isIco) {
    errors.push(`${icoRel} is not a valid ICO file`);
  }
}

const bimiRel = 'public/email/wattflow-bimi.svg';
const bimiAbs = path.join(root, bimiRel);
if (!fs.existsSync(bimiAbs)) {
  errors.push(`Missing BIMI SVG asset: ${bimiRel}`);
} else {
  const bimiSvg = fs.readFileSync(bimiAbs, 'utf8');
  if (Buffer.byteLength(bimiSvg, 'utf8') >= 32768) {
    errors.push(`${bimiRel} must stay under 32768 bytes`);
  }
  for (const required of [
    'version="1.2"',
    'baseProfile="tiny-ps"',
    'viewBox="0 0 512 512"',
    '<title>WattFlow</title>',
    '<rect width="512" height="512" fill="#0C0D0F"/>',
  ]) {
    if (!bimiSvg.includes(required)) {
      errors.push(`${bimiRel} missing BIMI Tiny-PS requirement "${required}"`);
    }
  }
  if (/<script|<style|<image|xlink:href/i.test(bimiSvg)) {
    errors.push(`${bimiRel} contains disallowed BIMI SVG element/attribute`);
  }
  const svgOpenTag = bimiSvg.match(/<svg\b[^>]*>/i)?.[0] ?? '';
  if (/\s[xy]=/i.test(svgOpenTag)) {
    errors.push(`${bimiRel} root <svg> must not specify x= or y=`);
  }
}

const indexHtmlPath = path.join(root, 'index.html');
if (!fs.existsSync(indexHtmlPath)) {
  errors.push('Missing index.html');
} else {
  const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');
  for (const required of [
    '/favicon.ico',
    '/favicon-96x96.png',
    '/favicon.svg',
    'https://wattflow.duypham.me/email/wattflow-avatar-512.png',
  ]) {
    if (!indexHtml.includes(required)) {
      errors.push(`index.html missing icon/OG reference "${required}"`);
    }
  }
}

// Auth email templates & reusable signature audits
const EM_DASH_RE = /—/;
const CLICHE_RE = /\b(delve|seamless|elevate|tapestry|reimagined|tailored)\b|bức tranh toàn cảnh|đối phương|thông minh cho mọi cấp độ|\bBền vững\b/i;
const VI_NOM_RE = /(?<![\p{L}\p{N}_])(việc|sự|quá trình)(?![\p{L}\p{N}_])/iu;

const authTemplateExpectations = {
  'supabase/templates/magic_link.html': ['{{ .ConfirmationURL }}', '{{ .Token }}'],
  'supabase/templates/confirmation.html': ['{{ .ConfirmationURL }}', '{{ .Token }}'],
  'supabase/templates/email_change.html': ['{{ .ConfirmationURL }}', '{{ .NewEmail }}'],
  'supabase/templates/recovery.html': ['{{ .ConfirmationURL }}'],
  'supabase/templates/invite.html': ['{{ .ConfirmationURL }}'],
  'supabase/templates/reauthentication.html': ['{{ .Token }}'],
};
const emailSignatureFiles = [
  'emails/dist/signature.html',
  'emails/dist/signature-personal.html',
];
const allEmailFiles = [
  ...Object.keys(authTemplateExpectations),
  ...emailSignatureFiles,
];

for (const rel of allEmailFiles) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    errors.push(`Missing generated email artifact: ${rel}`);
    continue;
  }
  const html = fs.readFileSync(full, 'utf8');
  const bytes = Buffer.byteLength(html, 'utf8');
  const maxBytes = rel.startsWith('supabase/templates/') ? 12000 : 25000;
  if (bytes >= maxBytes) {
    errors.push(`${rel} is ${bytes} bytes (must stay under ${maxBytes} bytes)`);
  }
  if (/supabase/i.test(html)) {
    errors.push(`${rel} leaks third-party auth brand text`);
  }
  if (/magic\s+link/i.test(html)) {
    errors.push(`${rel} contains dev jargon ("magic link")`);
  }
  if (/<svg/i.test(html) || /data:image\//i.test(html)) {
    errors.push(`${rel} contains <svg> or data:image/ URI (unsafe for mail clients)`);
  }
  if (TRANSITION_ALL_RE.test(html)) {
    errors.push(`${rel} contains transition: all`);
  }
  if (DINGBAT_RE.test(html)) {
    errors.push(`${rel} contains Unicode dingbat`);
  }
  if (EM_DASH_RE.test(html)) {
    errors.push(`${rel} contains prose em-dash`);
  }
  if (CLICHE_RE.test(html)) {
    errors.push(`${rel} contains banned AI cliché`);
  }
  const textOnly = html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\{\{[\s\S]*?\}\}/g, ' ');
  if (VI_NOM_RE.test(textOnly)) {
    errors.push(`${rel} contains VI nominalization (việc/sự/quá trình)`);
  }
  for (const required of ['WattFlow', 'wattflow.duypham.me', 'wattflow-mark-96.png']) {
    if (!html.includes(required)) {
      errors.push(`${rel} missing required brand token "${required}"`);
    }
  }
  if (rel.startsWith('supabase/templates/')) {
    const markOccurrences = html.split('wattflow-mark-96.png').length - 1;
    if (markOccurrences !== 1) {
      errors.push(`${rel} must reference wattflow-mark-96.png exactly once (found ${markOccurrences})`);
    }
    if (/>[^<]*\{\{\s*\.ConfirmationURL\s*\}\}/.test(html)) {
      errors.push(`${rel} prints raw {{ .ConfirmationURL }} inside visible HTML text`);
    }
    const ifCount = (html.match(/\{\{\s*if\b/g) ?? []).length;
    const endCount = (html.match(/\{\{\s*end\s*\}\}/g) ?? []).length;
    if (ifCount !== endCount || ifCount === 0) {
      errors.push(`${rel} has unbalanced Go template blocks (if=${ifCount}, end=${endCount})`);
    }
    for (const reqVar of authTemplateExpectations[rel]) {
      if (!html.includes(reqVar)) {
        errors.push(`${rel} missing required Go variable ${reqVar}`);
      }
    }
  }
}

const previewPath = path.join(root, 'docs/design-system-preview.html');
if (!fs.existsSync(previewPath)) {
  errors.push('Missing docs/design-system-preview.html');
} else {
  const previewHtml = fs.readFileSync(previewPath, 'utf8');
  if (DINGBAT_RE.test(previewHtml)) errors.push('docs/design-system-preview.html contains Unicode dingbat');
  if (EM_DASH_RE.test(previewHtml)) errors.push('docs/design-system-preview.html contains em-dash');
  if (FONT_CDN_RE.test(previewHtml)) errors.push('docs/design-system-preview.html references external font CDN');
  if (TRANSITION_ALL_RE.test(previewHtml)) errors.push('docs/design-system-preview.html contains transition: all');
  if (VW_100_RE.test(previewHtml)) errors.push('docs/design-system-preview.html contains 100vw');
}

// Public landing page (index.html) & PWA shell entry (app.html)
const DEV_COPY_LEAK_RE = /biến môi trường|environment variable|supabase|\bsql\b|api key|magic link|\bPWA\b/i;
for (const entryRel of ['index.html', 'app.html']) {
  const entryAbs = path.join(root, entryRel);
  if (!fs.existsSync(entryAbs)) {
    errors.push(`Missing MPA entry HTML: ${entryRel}`);
    continue;
  }
  const html = fs.readFileSync(entryAbs, 'utf8');
  if (DINGBAT_RE.test(html)) errors.push(`${entryRel} contains Unicode dingbat`);
  if (TRANSITION_ALL_RE.test(html)) errors.push(`${entryRel} contains transition: all`);
  if (FONT_CDN_RE.test(html)) errors.push(`${entryRel} references external font CDN`);
  if (VW_100_RE.test(html)) errors.push(`${entryRel} contains forbidden 100vw`);

  if (entryRel === 'index.html') {
    const bodyWithoutStyle = html
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/\/\*[\s\S]*?\*\//g, ' ');
    const visibleText = bodyWithoutStyle
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ');
    if (EM_DASH_RE.test(bodyWithoutStyle)) {
      errors.push('index.html contains prose em-dash (—)');
    }
    if (CLICHE_RE.test(bodyWithoutStyle)) {
      errors.push('index.html contains banned AI cliché');
    }
    if (VI_NOM_RE.test(visibleText)) {
      errors.push('index.html visible HTML contains VI nominalization (việc/sự/quá trình)');
    }
    const scriptMatch = html.match(/<script>[\s\S]*COPY\s*=\s*([\s\S]*?);\s*var ZONES/);
    if (scriptMatch) {
      const copyBlock = scriptMatch[1];
      if (VI_NOM_RE.test(copyBlock)) {
        errors.push('index.html COPY dictionary contains VI nominalization (việc/sự/quá trình)');
      }
      if (DEV_COPY_LEAK_RE.test(copyBlock)) {
        errors.push('index.html COPY dictionary leaks dev/infra jargon');
      }
    }
    if (DEV_COPY_LEAK_RE.test(visibleText)) {
      errors.push('index.html visible copy leaks dev/infra jargon');
    }
  }
}

// Edge Function generated templates module audit
const edgeTemplatesRel = 'supabase/functions/send-auth-email/templates.generated.js';
const edgeTemplatesAbs = path.join(root, edgeTemplatesRel);
if (!fs.existsSync(edgeTemplatesAbs)) {
  errors.push(`Missing generated Edge Function module: ${edgeTemplatesRel}`);
} else {
  const rawModule = fs.readFileSync(edgeTemplatesAbs, 'utf8');
  if (/supabase/i.test(rawModule)) {
    errors.push(`${edgeTemplatesRel} leaks third-party auth brand text`);
  }
  if (/magic\s+link/i.test(rawModule)) {
    errors.push(`${edgeTemplatesRel} contains dev jargon ("magic link")`);
  }
  if (EM_DASH_RE.test(rawModule)) {
    errors.push(`${edgeTemplatesRel} contains prose em-dash`);
  }
  if (DINGBAT_RE.test(rawModule)) {
    errors.push(`${edgeTemplatesRel} contains Unicode dingbat`);
  }
  if (CLICHE_RE.test(rawModule)) {
    errors.push(`${edgeTemplatesRel} contains banned AI cliché`);
  }

  const { EMAIL_TEMPLATES } = await import(pathToFileURL(edgeTemplatesAbs).href);
  const slotMap = {
    magic_link: authTemplateExpectations['supabase/templates/magic_link.html'],
    confirmation: authTemplateExpectations['supabase/templates/confirmation.html'],
    email_change: authTemplateExpectations['supabase/templates/email_change.html'],
    recovery: authTemplateExpectations['supabase/templates/recovery.html'],
    invite: authTemplateExpectations['supabase/templates/invite.html'],
    reauthentication: authTemplateExpectations['supabase/templates/reauthentication.html'],
  };
  for (const [slot, reqVars] of Object.entries(slotMap)) {
    const entry = EMAIL_TEMPLATES?.[slot];
    if (!entry) {
      errors.push(`${edgeTemplatesRel} missing slot "${slot}"`);
      continue;
    }
    for (const lang of ['vi', 'en']) {
      const subject = entry.subject?.[lang];
      const html = entry.html?.[lang];
      if (!subject || !html) {
        errors.push(`${edgeTemplatesRel} slot "${slot}" missing ${lang} subject or html`);
        continue;
      }
      if (/supabase/i.test(subject) || /supabase/i.test(html)) {
        errors.push(`${edgeTemplatesRel} [${slot}.${lang}] leaks third-party brand text`);
      }
      if (/<svg/i.test(html) || /data:image\//i.test(html)) {
        errors.push(`${edgeTemplatesRel} [${slot}.${lang}] contains <svg> or data:image/`);
      }
      if (/\{\{\s*if\b/.test(html)) {
        errors.push(`${edgeTemplatesRel} [${slot}.${lang}] contains unresolved Go conditional`);
      }
      for (const required of ['WattFlow', 'wattflow.duypham.me', 'wattflow-mark-96.png']) {
        if (!html.includes(required)) {
          errors.push(`${edgeTemplatesRel} [${slot}.${lang}] missing brand token "${required}"`);
        }
      }
      const markOccurrences = html.split('wattflow-mark-96.png').length - 1;
      if (markOccurrences !== 1) {
        errors.push(`${edgeTemplatesRel} [${slot}.${lang}] must reference wattflow-mark-96.png exactly once (found ${markOccurrences})`);
      }
      if (/>[^<]*\{\{\s*\.ConfirmationURL\s*\}\}/.test(html)) {
        errors.push(`${edgeTemplatesRel} [${slot}.${lang}] prints raw {{ .ConfirmationURL }} inside visible HTML text`);
      }
      for (const reqVar of reqVars) {
        if (!html.includes(reqVar)) {
          errors.push(`${edgeTemplatesRel} [${slot}.${lang}] missing placeholder ${reqVar}`);
        }
      }
      const textOnly = html
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\{\{[\s\S]*?\}\}/g, ' ');
      if (VI_NOM_RE.test(textOnly)) {
        errors.push(`${edgeTemplatesRel} [${slot}.${lang}] contains VI nominalization`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`audit-ui-copy FAIL (${errors.length} issue(s)):`);
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log(`audit-ui-copy PASS (${srcFiles.length} src files, ${allEmailFiles.length} email files, token parity verified)`);
