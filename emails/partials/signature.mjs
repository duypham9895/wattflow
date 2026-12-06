import fs from 'node:fs';

const DEFAULT_TOKENS = JSON.parse(
  fs.readFileSync(new URL('../../src/design/tokens.json', import.meta.url), 'utf8'),
);

export function goBi(vi, en) {
  return `{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}${en}{{ else }}${vi}{{ end }}{{ else }}${vi}{{ end }}`;
}

function resolveCopy(lang, vi, en) {
  if (lang === 'en') return en;
  if (lang === 'vi') return vi;
  return goBi(vi, en);
}

/**
 * Renders the table-based WattFlow email signature block.
 * - theme: 'dark' (for WattFlow Obsidian auth emails) | 'adaptive' (light-default inline styles + dark media overrides for mail clients)
 * - lang: 'vi' | 'en' | 'bilingual-go'
 */
export function renderEmailSignature({
  theme = 'adaptive',
  lang = 'vi',
  compact = false,
  person = null,
  tokens = DEFAULT_TOKENS,
  markSrc = DEFAULT_TOKENS.brand.emailMarkUrl,
} = {}) {
  const isDark = theme === 'dark';
  const markSize = compact ? 34 : 42;
  const markRadius = compact ? 9 : 11;
  const emailFont = tokens.typography.email.replace(/"/g, "'");

  const primaryColor = isDark ? tokens.color.ink.primary : tokens.color.light.inkPrimary;
  const secondaryColor = isDark ? tokens.color.ink.secondary : tokens.color.light.inkSecondary;
  const linkColor = isDark ? tokens.color.mode.indoor.text : tokens.color.light.link;

  const tagline = resolveCopy(
    lang,
    tokens.brand.tagline.vi,
    tokens.brand.tagline.en,
  );

  const personRole = person
    ? resolveCopy(lang, person.roleVi, person.roleEn)
    : '';

  const nameRow = person
    ? `<tr>
        <td class="wf-sig-primary" style="padding:0 0 2px 0;font-family:${emailFont};font-size:15px;line-height:20px;font-weight:700;letter-spacing:-0.01em;color:${primaryColor};">
          ${person.name}<span class="wf-sig-secondary" style="font-weight:500;font-size:13px;color:${secondaryColor};"> &middot; ${personRole}</span>
        </td>
      </tr>`
    : '';

  const brandSize = person ? '14px' : compact ? '14px' : '15px';
  const brandLineHeight = person ? '19px' : '20px';

  const brandLine = person
    ? `<strong class="wf-sig-primary" style="font-weight:700;color:${primaryColor};">${tokens.brand.name}</strong> &middot; ${tagline}`
    : `<strong class="wf-sig-primary" style="font-weight:700;color:${primaryColor};">${tokens.brand.name}</strong>`;

  const subtitleRow = person
    ? ''
    : `<tr>
        <td class="wf-sig-secondary" style="padding:1px 0 3px 0;font-family:${emailFont};font-size:13px;line-height:18px;color:${secondaryColor};">
          ${tagline}
        </td>
      </tr>`;

  const emailLinkHtml =
    person && person.email
      ? `<span class="wf-sig-secondary" style="color:${secondaryColor};"> &middot; </span><a class="wf-sig-link" href="mailto:${person.email}" style="color:${linkColor};text-decoration:none;font-weight:600;">${person.email}</a>`
      : '';

  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
  <tr>
    <td valign="top" style="padding:0 12px 0 0;vertical-align:top;">
      <a href="${tokens.brand.url}" target="_blank" rel="noopener noreferrer" style="display:block;text-decoration:none;">
        <img src="${markSrc}" width="${markSize}" height="${markSize}" alt="${tokens.brand.name}" style="display:block;width:${markSize}px;height:${markSize}px;border:0;border-radius:${markRadius}px;" />
      </a>
    </td>
    <td width="3" style="width:3px;min-width:3px;background-color:${tokens.color.brand.volt};border-radius:2px;font-size:0;line-height:0;">&nbsp;</td>
    <td valign="middle" style="padding:0 0 0 12px;vertical-align:middle;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
        ${nameRow}
        <tr>
          <td class="wf-sig-primary" style="padding:0;font-family:${emailFont};font-size:${brandSize};line-height:${brandLineHeight};color:${primaryColor};letter-spacing:-0.01em;">
            ${brandLine}
          </td>
        </tr>
        ${subtitleRow}
        <tr>
          <td style="padding:1px 0 0 0;font-family:${emailFont};font-size:13px;line-height:18px;">
            <a class="wf-sig-link" href="${tokens.brand.url}" target="_blank" rel="noopener noreferrer" style="color:${linkColor};text-decoration:none;font-weight:600;">${tokens.brand.domain}</a>${emailLinkHtml}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`;
}

export function renderStandaloneSignatureDoc({
  lang = 'vi',
  person = null,
  tokens = DEFAULT_TOKENS,
  markSrc = DEFAULT_TOKENS.brand.emailMarkUrl,
} = {}) {
  const snippet = renderEmailSignature({
    theme: 'adaptive',
    lang,
    compact: false,
    person,
    tokens,
    markSrc,
  });

  const title = person
    ? `${person.name} (${tokens.brand.name} Email Signature)`
    : `${tokens.brand.name} Email Signature`;

  return `<!doctype html>
<html lang="${lang === 'en' ? 'en' : 'vi'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>${title}</title>
  <style>
    :root { color-scheme: light dark; supported-color-schemes: light dark; }
    @media (prefers-color-scheme: dark) {
      .wf-sig-primary { color: ${tokens.color.ink.primary} !important; }
      .wf-sig-secondary { color: ${tokens.color.ink.secondary} !important; }
      .wf-sig-link { color: ${tokens.color.mode.indoor.text} !important; }
    }
    [data-ogsc] .wf-sig-primary { color: ${tokens.color.ink.primary} !important; }
    [data-ogsc] .wf-sig-secondary { color: ${tokens.color.ink.secondary} !important; }
    [data-ogsc] .wf-sig-link { color: ${tokens.color.mode.indoor.text} !important; }
  </style>
</head>
<body style="margin:0;padding:16px;background:transparent;">
${snippet}
</body>
</html>
`;
}
