import fs from 'node:fs';
import { goBi } from './signature.mjs';

const DEFAULT_TOKENS = JSON.parse(
  fs.readFileSync(new URL('../../src/design/tokens.json', import.meta.url), 'utf8'),
);

function pickCopy(lang, vi, en) {
  if (lang === 'en') return en;
  if (lang === 'vi') return vi;
  return goBi(vi, en);
}

const PREHEADER_PADDING = '&#847;&zwnj;&nbsp;'.repeat(24);

export function renderAuthEmailLayout({
  titleVi,
  titleEn,
  preheaderVi,
  preheaderEn,
  headingVi,
  headingEn,
  bodyHtmlVi,
  bodyHtmlEn,
  ctaLabelVi = '',
  ctaLabelEn = '',
  showButton = true,
  buttonHref = '{{ .ConfirmationURL }}',
  showOtp = false,
  securityVi,
  securityEn,
  lang = 'bilingual-go',
  tokens = DEFAULT_TOKENS,
}) {
  const c = tokens.color;
  const font = tokens.typography.email.replace(/"/g, "'");
  const preheader = pickCopy(lang, preheaderVi, preheaderEn);
  const title = pickCopy(lang, titleVi, titleEn);
  const heading = pickCopy(lang, headingVi, headingEn);
  const body = pickCopy(lang, bodyHtmlVi, bodyHtmlEn);
  const ctaLabel = showButton ? pickCopy(lang, ctaLabelVi, ctaLabelEn) : '';
  const security = pickCopy(lang, securityVi, securityEn);

  const otpBlock = showOtp
    ? `<tr>
                  <td style="padding:20px 0 0 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:separate;border-spacing:0;background-color:${c.surface.elevated};border:1px solid ${c.border.rule};border-radius:12px;">
                      <tr>
                        <td align="center" style="padding:18px 16px;text-align:center;">
                          <span class="wf-otp" style="display:inline-block;font-family:${font};font-size:32px;line-height:38px;font-weight:800;letter-spacing:8px;padding-left:8px;font-variant-numeric:tabular-nums;color:${c.ink.primary};">{{ .Token }}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>`
    : '';

  const buttonBlock = showButton
    ? `<tr>
                  <td style="padding:${showOtp ? '12px' : '22px'} 0 0 0;">
                    <!--[if mso]>
                    <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${buttonHref}" style="height:46px;v-text-anchor:middle;width:404px;" arcsize="22%" stroke="f" fillcolor="${c.brand.volt}">
                      <w:anchorlock/>
                      <center style="color:${c.brand.voltInk};font-family:${font};font-size:15px;font-weight:700;">${ctaLabel}</center>
                    </v:roundrect>
                    <![endif]-->
                    <!--[if !mso]><!-- -->
                    <a href="${buttonHref}" target="_blank" rel="noopener noreferrer" style="display:block;width:100%;box-sizing:border-box;text-align:center;background-color:${c.brand.volt};background-image:linear-gradient(${c.brand.volt},${c.brand.volt});color:${c.brand.voltInk};font-family:${font};font-size:15px;line-height:20px;font-weight:700;text-decoration:none;padding:13px 20px;border-radius:10px;mso-hide:all;">${ctaLabel}</a>
                    <!--<![endif]-->
                  </td>
                </tr>`
    : '';

  return `<!doctype html>
<html lang="${pickCopy(lang, 'vi', 'en')}" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="color-scheme" content="dark light" />
  <meta name="supported-color-schemes" content="dark light" />
  <title>${title}</title>
  <!--[if gte mso 9]>
  <xml>
    <o:OfficeDocumentSettings>
      <o:AllowPNG/>
      <o:PixelsPerInch>96</o:PixelsPerInch>
    </o:OfficeDocumentSettings>
  </xml>
  <![endif]-->
  <style>
    :root { color-scheme: dark light; supported-color-schemes: dark light; }
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    img { border: 0; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic; }
    @media only screen and (max-width: 520px) {
      .wf-shell { padding: 16px 12px !important; }
      .wf-card-pad { padding: 24px 20px !important; }
      .wf-otp { font-size: 28px !important; line-height: 34px !important; letter-spacing: 6px !important; padding-left: 6px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${c.surface.app};color:${c.ink.primary};font-family:${font};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${c.surface.app};">
    ${preheader}
    ${PREHEADER_PADDING}
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background-color:${c.surface.app};">
    <tr>
      <td align="center" class="wf-shell" style="padding:32px 16px;">
        <table role="presentation" width="460" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:460px;border-collapse:separate;border-spacing:0;background-color:${c.surface.card};border:1px solid ${c.border.rule};border-radius:16px;">
          <tr>
            <td class="wf-card-pad" style="padding:28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
                <tr>
                  <td style="padding:0 0 24px 0;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                      <tr>
                        <td valign="middle" style="padding:0 9px 0 0;vertical-align:middle;">
                          <a href="${tokens.brand.url}" target="_blank" rel="noopener noreferrer" style="display:block;text-decoration:none;">
                            <img src="${tokens.brand.emailMarkUrl}" width="26" height="26" alt="${tokens.brand.name}" style="display:block;width:26px;height:26px;border:0;border-radius:7px;" />
                          </a>
                        </td>
                        <td valign="middle" style="vertical-align:middle;font-family:${font};font-size:15px;line-height:20px;font-weight:700;letter-spacing:-0.015em;color:${c.ink.primary};">
                          <a href="${tokens.brand.url}" target="_blank" rel="noopener noreferrer" style="color:${c.ink.primary};text-decoration:none;">${tokens.brand.name}</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding:0 0 8px 0;font-family:${font};font-size:22px;line-height:28px;font-weight:700;letter-spacing:-0.025em;color:${c.ink.primary};">
                    ${heading}
                  </td>
                </tr>
                <tr>
                  <td style="padding:0;font-family:${font};font-size:15px;line-height:22px;color:${c.ink.secondary};word-break:break-word;">
                    ${body}
                  </td>
                </tr>
                ${otpBlock}
                ${buttonBlock}
                <tr>
                  <td style="padding:22px 0 0 0;font-family:${font};font-size:13px;line-height:20px;color:${c.ink.muted};">
                    ${security}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <table role="presentation" width="460" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:460px;border-collapse:collapse;">
          <tr>
            <td align="center" style="padding:16px 12px 4px 12px;text-align:center;font-family:${font};font-size:12px;line-height:18px;color:${c.ink.muted};">
              ${tokens.brand.name} &middot; <a href="${tokens.brand.url}" target="_blank" rel="noopener noreferrer" style="color:${c.ink.muted};text-decoration:none;">${tokens.brand.domain}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
}
