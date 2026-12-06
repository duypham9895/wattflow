import fs from 'node:fs';
import { goBi, renderEmailSignature } from './signature.mjs';

const DEFAULT_TOKENS = JSON.parse(
  fs.readFileSync(new URL('../../src/design/tokens.json', import.meta.url), 'utf8'),
);

function pickCopy(lang, vi, en) {
  if (lang === 'en') return en;
  if (lang === 'vi') return vi;
  return goBi(vi, en);
}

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
  otpLabelVi = 'Mã xác nhận 6 số (nhập trực tiếp trong ứng dụng WattFlow)',
  otpLabelEn = '6-digit code (enter inside the WattFlow app)',
  securityVi,
  securityEn,
  showFallbackUrl = true,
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
  const otpLabel = showOtp ? pickCopy(lang, otpLabelVi, otpLabelEn) : '';
  const security = pickCopy(lang, securityVi, securityEn);

  const fallbackIntro = pickCopy(
    lang,
    'Nếu nút không bấm được, sao chép đường dẫn dưới đây vào trình duyệt:',
    'If the button does not open, copy this link into your browser:',
  );

  const footerLine = pickCopy(
    lang,
    `Thư xác thực tự động từ ${tokens.brand.name} (${tokens.brand.domain}). Bạn không cần trả lời thư này.`,
    `Automated security email from ${tokens.brand.name} (${tokens.brand.domain}). No reply needed.`,
  );

  const signatureHtml = renderEmailSignature({
    theme: 'dark',
    lang,
    compact: true,
    tokens,
  });

  const buttonBlock = showButton
    ? `<tr>
        <td style="padding:20px 0 0 0;">
          <!--[if mso]>
          <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${buttonHref}" style="height:48px;v-text-anchor:middle;width:248px;" arcsize="25%" stroke="f" fillcolor="${c.brand.volt}">
            <w:anchorlock/>
            <center style="color:${c.brand.voltInk};font-family:${font};font-size:15px;font-weight:700;">${ctaLabel}</center>
          </v:roundrect>
          <![endif]-->
          <!--[if !mso]><!-- -->
          <a href="${buttonHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:${c.brand.volt};background-image:linear-gradient(${c.brand.volt},${c.brand.volt});color:${c.brand.voltInk};font-family:${font};font-size:15px;line-height:20px;font-weight:700;text-decoration:none;padding:14px 24px;border-radius:12px;mso-hide:all;">
            ${ctaLabel}
          </a>
          <!--<![endif]-->
        </td>
      </tr>`
    : '';

  const otpBlock = showOtp
    ? `<tr>
        <td style="padding:${showButton ? '18px' : '20px'} 0 0 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background-color:${c.surface.elevated};border:1px solid ${c.border.control};border-radius:12px;">
            <tr>
              <td style="padding:14px 16px;">
                <div style="font-family:${font};font-size:13px;line-height:18px;font-weight:600;color:${c.ink.secondary};padding:0 0 6px 0;">
                  ${otpLabel}
                </div>
                <div style="font-family:${font};font-size:30px;line-height:36px;font-weight:800;letter-spacing:6px;font-variant-numeric:tabular-nums;color:${c.brand.volt};">
                  {{ .Token }}
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>`
    : '';

  const fallbackBlock = showFallbackUrl
    ? `<tr>
        <td style="padding:18px 0 0 0;">
          <p style="margin:0 0 8px 0;font-family:${font};font-size:13px;line-height:19px;color:${c.ink.muted};">
            ${fallbackIntro}
          </p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background-color:${c.surface.app};border:1px solid ${c.border.rule};border-radius:10px;">
            <tr>
              <td style="padding:10px 12px;font-family:${font};font-size:12px;line-height:18px;word-break:break-all;color:${c.mode.indoor.text};">
                <a href="${buttonHref}" style="color:${c.mode.indoor.text};text-decoration:none;word-break:break-all;">${buttonHref}</a>
              </td>
            </tr>
          </table>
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
    @media only screen and (max-width: 600px) {
      .wf-shell { padding: 16px 10px !important; }
      .wf-pad { padding-left: 20px !important; padding-right: 20px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${c.surface.app};color:${c.ink.primary};font-family:${font};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${c.surface.app};">
    ${preheader}
    &#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background-color:${c.surface.app};">
    <tr>
      <td align="center" class="wf-shell" style="padding:28px 16px;">
        <table role="presentation" width="540" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:540px;border-collapse:collapse;background-color:${c.surface.card};border:1px solid ${c.border.rule};border-radius:16px;overflow:hidden;">
          <!-- Brand telemetry accent stripe -->
          <tr>
            <td style="padding:0;font-size:0;line-height:0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
                <tr>
                  <td width="30%" height="3" style="width:30%;height:3px;background-color:${c.mode.indoor.base};font-size:0;line-height:0;">&nbsp;</td>
                  <td width="70%" height="3" style="width:70%;height:3px;background-color:${c.brand.volt};font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Header lockup -->
          <tr>
            <td class="wf-pad" style="padding:18px 24px;border-bottom:1px solid ${c.border.rule};">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
                <tr>
                  <td valign="middle" style="vertical-align:middle;">
                    <a href="${tokens.brand.url}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;color:${c.ink.primary};">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                        <tr>
                          <td valign="middle" style="padding:0 10px 0 0;vertical-align:middle;">
                            <img src="${tokens.brand.emailMarkUrl}" width="34" height="34" alt="${tokens.brand.name}" style="display:block;width:34px;height:34px;border:0;border-radius:9px;" />
                          </td>
                          <td valign="middle" style="vertical-align:middle;font-family:${font};font-size:20px;line-height:24px;font-weight:800;letter-spacing:-0.02em;color:${c.ink.primary};">
                            ${tokens.brand.name}
                          </td>
                        </tr>
                      </table>
                    </a>
                  </td>
                  <td align="right" valign="middle" style="vertical-align:middle;text-align:right;font-family:${font};font-size:13px;line-height:18px;color:${c.ink.muted};">
                    <a href="${tokens.brand.url}" target="_blank" rel="noopener noreferrer" style="color:${c.ink.muted};text-decoration:none;">
                      ${tokens.brand.domain}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Main content -->
          <tr>
            <td class="wf-pad" style="padding:26px 24px 24px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
                <tr>
                  <td style="padding:0 0 10px 0;font-family:${font};font-size:22px;line-height:29px;font-weight:700;letter-spacing:-0.02em;color:${c.ink.primary};">
                    ${heading}
                  </td>
                </tr>
                <tr>
                  <td style="padding:0;font-family:${font};font-size:15px;line-height:23px;color:${c.ink.secondary};">
                    ${body}
                  </td>
                </tr>
                ${buttonBlock}
                ${otpBlock}
                <tr>
                  <td style="padding:20px 0 0 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background-color:${c.surface.elevated};border-left:3px solid ${c.mode.indoor.base};border-radius:0 10px 10px 0;">
                      <tr>
                        <td style="padding:12px 14px;font-family:${font};font-size:13px;line-height:20px;color:${c.ink.secondary};">
                          ${security}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                ${fallbackBlock}
              </table>
            </td>
          </tr>
          <!-- Embedded reusable WattFlow signature -->
          <tr>
            <td class="wf-pad" style="padding:18px 24px 22px 24px;border-top:1px solid ${c.border.rule};">
              ${signatureHtml}
            </td>
          </tr>
        </table>
        <table role="presentation" width="540" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:540px;border-collapse:collapse;">
          <tr>
            <td align="center" style="padding:16px 12px 6px 12px;text-align:center;font-family:${font};font-size:12px;line-height:18px;color:${c.ink.muted};">
              ${footerLine}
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
