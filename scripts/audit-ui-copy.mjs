import fs from 'node:fs';
import path from 'node:path';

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
  });
}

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

const cycleGenPath = path.join(root, 'src/data/cycleGenerator.ts');
const cycleGenText = fs.readFileSync(cycleGenPath, 'utf8');
for (const requiredPath of ['Workouts → Sweet Spot', 'Workouts → Testing → Ramp Test']) {
  if (!cycleGenText.includes(requiredPath)) {
    errors.push(`src/data/cycleGenerator.ts missing verbatim MyWhoosh path "${requiredPath}"`);
  }
}

if (errors.length > 0) {
  console.error(`audit-ui-copy FAIL (${errors.length} issue(s)):`);
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log(`audit-ui-copy PASS (${srcFiles.length} src files verified, 0 violations)`);
