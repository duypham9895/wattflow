import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderAuthEmailLayout } from '../emails/partials/layout.mjs';
import {
  goBi,
  renderEmailSignature,
  renderStandaloneSignatureDoc,
} from '../emails/partials/signature.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const isCheck = process.argv.includes('--check');

const tokens = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src/design/tokens.json'), 'utf8'),
);

const AUTH_EMAIL_SPECS = [
  {
    key: 'magic_link',
    label: 'Magic Link (Sign In)',
    subjectVi: 'Mã & liên kết đăng nhập WattFlow',
    subjectEn: 'Your WattFlow sign-in code & link',
    preheaderVi:
      'Đăng nhập tài khoản {{ .Email }} trên WattFlow bằng nút hoặc mã 6 số.',
    preheaderEn:
      'Sign in to {{ .Email }} on WattFlow using the button or 6-digit code.',
    headingVi: 'Đăng nhập vào WattFlow',
    headingEn: 'Sign in to WattFlow',
    bodyHtmlVi:
      'Bạn vừa yêu cầu đăng nhập tài khoản <strong style="color:#F4F5F7;font-weight:600;">{{ .Email }}</strong> trên <strong style="color:#F4F5F7;font-weight:600;">WattFlow</strong> (lịch đạp xe và theo dõi cân nặng tại wattflow.duypham.me). Nhập mã 6 số bên dưới vào ứng dụng WattFlow (nhất là khi mở từ Màn hình chính iPhone) hoặc bấm nút để đăng nhập ngay trên trình duyệt.',
    bodyHtmlEn:
      'You requested access for <strong style="color:#F4F5F7;font-weight:600;">{{ .Email }}</strong> on <strong style="color:#F4F5F7;font-weight:600;">WattFlow</strong> (your cycling and weight tracker at wattflow.duypham.me). Enter the 6-digit code inside the WattFlow app (recommended on iPhone Home Screen) or tap the button below in your browser.',
    ctaLabelVi: 'Đăng nhập WattFlow',
    ctaLabelEn: 'Sign in to WattFlow',
    showButton: true,
    showOtp: true,
    otpLabelVi: 'Mã xác nhận 6 số (nhập trong ứng dụng WattFlow)',
    otpLabelEn: '6-digit code (enter inside the WattFlow app)',
    securityVi:
      'Liên kết và mã xác nhận này chỉ dùng một lần và tự hết hạn sau 1 giờ. Nếu bạn không yêu cầu đăng nhập WattFlow, hãy bỏ qua thư này.',
    securityEn:
      'This link and code work once and expire after 1 hour. If you did not request WattFlow access, you can safely ignore this email.',
    showFallbackUrl: true,
  },
  {
    key: 'confirmation',
    label: 'Confirm Signup (New User)',
    subjectVi: 'Xác nhận email cho WattFlow',
    subjectEn: 'Confirm your email for WattFlow',
    preheaderVi:
      'Xác nhận địa chỉ {{ .Email }} để bắt đầu lịch đạp xe trên WattFlow.',
    preheaderEn:
      'Confirm {{ .Email }} to start tracking your rides on WattFlow.',
    headingVi: 'Xác nhận email cho WattFlow',
    headingEn: 'Confirm your email for WattFlow',
    bodyHtmlVi:
      'Bạn đang tạo tài khoản <strong style="color:#F4F5F7;font-weight:600;">WattFlow</strong> với email <strong style="color:#F4F5F7;font-weight:600;">{{ .Email }}</strong> để lưu lịch tập trong nhà, ngoài trời, vùng công suất Watt và cân nặng. Nhập mã 6 số trong ứng dụng WattFlow hoặc bấm nút bên dưới để hoàn tất.',
    bodyHtmlEn:
      'You are setting up a <strong style="color:#F4F5F7;font-weight:600;">WattFlow</strong> account for <strong style="color:#F4F5F7;font-weight:600;">{{ .Email }}</strong> to sync indoor and outdoor rides, power zones, and weight progress. Enter the 6-digit code in the WattFlow app or tap the button below to finish.',
    ctaLabelVi: 'Xác nhận & mở WattFlow',
    ctaLabelEn: 'Confirm & open WattFlow',
    showButton: true,
    showOtp: true,
    otpLabelVi: 'Mã xác nhận 6 số (nhập trong ứng dụng WattFlow)',
    otpLabelEn: '6-digit code (enter inside the WattFlow app)',
    securityVi:
      'Mã và liên kết xác nhận chỉ dùng một lần. Nếu bạn chưa từng mở WattFlow (wattflow.duypham.me), đừng bấm liên kết và hãy bỏ qua thư này.',
    securityEn:
      'This confirmation works once. If you never signed up on WattFlow (wattflow.duypham.me), ignore this message without clicking the link.',
    showFallbackUrl: true,
  },
  {
    key: 'email_change',
    label: 'Email Change',
    subjectVi: 'Xác nhận đổi email WattFlow',
    subjectEn: 'Confirm your new WattFlow email',
    preheaderVi:
      'Xác nhận đổi email WattFlow sang {{ .NewEmail }}.',
    preheaderEn:
      'Confirm changing your WattFlow email to {{ .NewEmail }}.',
    headingVi: 'Xác nhận địa chỉ email mới trên WattFlow',
    headingEn: 'Confirm your new WattFlow email',
    bodyHtmlVi:
      'Tài khoản <strong style="color:#F4F5F7;font-weight:600;">WattFlow</strong> của bạn đang yêu cầu đổi địa chỉ đăng nhập từ <strong style="color:#F4F5F7;font-weight:600;">{{ .Email }}</strong> sang <strong style="color:#F4F5F7;font-weight:600;">{{ .NewEmail }}</strong>. Bấm nút bên dưới để xác nhận.',
    bodyHtmlEn:
      'Your <strong style="color:#F4F5F7;font-weight:600;">WattFlow</strong> account requested an email update from <strong style="color:#F4F5F7;font-weight:600;">{{ .Email }}</strong> to <strong style="color:#F4F5F7;font-weight:600;">{{ .NewEmail }}</strong>. Tap below to confirm.',
    ctaLabelVi: 'Xác nhận đổi email',
    ctaLabelEn: 'Confirm new email',
    showButton: true,
    showOtp: false,
    securityVi:
      'Địa chỉ cũ chỉ thay đổi sau khi bạn bấm xác nhận. Nếu bạn không gửi yêu cầu này, hãy bỏ qua thư và giữ nguyên mật khẩu.',
    securityEn:
      'Your sign-in email stays unchanged until you confirm. If you did not ask for this update, ignore this email.',
    showFallbackUrl: true,
  },
  {
    key: 'recovery',
    label: 'Reset Password',
    subjectVi: 'Đặt lại mật khẩu WattFlow',
    subjectEn: 'Reset your WattFlow password',
    preheaderVi:
      'Liên kết đặt lại mật khẩu cho {{ .Email }} trên WattFlow.',
    preheaderEn:
      'Password reset link for {{ .Email }} on WattFlow.',
    headingVi: 'Đặt lại mật khẩu WattFlow',
    headingEn: 'Reset your WattFlow password',
    bodyHtmlVi:
      'Hệ thống nhận được yêu cầu đặt lại mật khẩu cho tài khoản <strong style="color:#F4F5F7;font-weight:600;">{{ .Email }}</strong> trên <strong style="color:#F4F5F7;font-weight:600;">WattFlow</strong>. Bấm nút bên dưới để tạo mật khẩu mới.',
    bodyHtmlEn:
      'We received a request to reset the password for <strong style="color:#F4F5F7;font-weight:600;">{{ .Email }}</strong> on <strong style="color:#F4F5F7;font-weight:600;">WattFlow</strong>. Tap below to choose a new password.',
    ctaLabelVi: 'Đặt lại mật khẩu',
    ctaLabelEn: 'Reset password',
    showButton: true,
    showOtp: false,
    securityVi:
      'Liên kết đặt lại chỉ dùng một lần và tự hết hạn sau 1 giờ. Nếu bạn không yêu cầu đổi mật khẩu, tài khoản vẫn an toàn khi bỏ qua thư này.',
    securityEn:
      'This reset link expires after one use and 1 hour. If you did not request a reset, your account remains safe and you can ignore this email.',
    showFallbackUrl: true,
  },
  {
    key: 'invite',
    label: 'Invite User',
    subjectVi: 'Lời mời tham gia WattFlow',
    subjectEn: 'You are invited to WattFlow',
    preheaderVi:
      'Mở tài khoản WattFlow cho {{ .Email }} để theo dõi lịch đạp xe.',
    preheaderEn:
      'Accept your WattFlow invite for {{ .Email }}.',
    headingVi: 'Bạn được mời tham gia WattFlow',
    headingEn: 'You are invited to WattFlow',
    bodyHtmlVi:
      'Địa chỉ <strong style="color:#F4F5F7;font-weight:600;">{{ .Email }}</strong> vừa nhận lời mời dùng <strong style="color:#F4F5F7;font-weight:600;">WattFlow</strong> để lên lịch đạp xe trong nhà, ngoài trời và theo dõi cân nặng. Bấm nút bên dưới để kích hoạt.',
    bodyHtmlEn:
      '<strong style="color:#F4F5F7;font-weight:600;">{{ .Email }}</strong> has been invited to <strong style="color:#F4F5F7;font-weight:600;">WattFlow</strong> to plan indoor and outdoor rides, power zones, and weight progress. Tap below to accept.',
    ctaLabelVi: 'Chấp nhận lời mời',
    ctaLabelEn: 'Accept invite',
    showButton: true,
    showOtp: false,
    securityVi:
      'Lời mời này dành riêng cho địa chỉ email nhận thư và tự hết hạn sau khi kích hoạt.',
    securityEn:
      'This invitation is scoped to the recipient email above and expires once accepted.',
    showFallbackUrl: true,
  },
  {
    key: 'reauthentication',
    label: 'Reauthentication (OTP)',
    subjectVi: 'Mã xác minh bảo mật WattFlow',
    subjectEn: 'Your WattFlow verification code',
    preheaderVi:
      'Mã 6 số xác minh thao tác bảo mật trên WattFlow cho {{ .Email }}.',
    preheaderEn:
      '6-digit security verification code for {{ .Email }} on WattFlow.',
    headingVi: 'Mã xác minh tài khoản WattFlow',
    headingEn: 'Verify your WattFlow action',
    bodyHtmlVi:
      'Nhập mã 6 số bên dưới vào màn hình đang mở trên <strong style="color:#F4F5F7;font-weight:600;">WattFlow</strong> để hoàn tất bước xác minh cho tài khoản <strong style="color:#F4F5F7;font-weight:600;">{{ .Email }}</strong>.',
    bodyHtmlEn:
      'Enter the 6-digit code below inside your open <strong style="color:#F4F5F7;font-weight:600;">WattFlow</strong> session to verify this security step for <strong style="color:#F4F5F7;font-weight:600;">{{ .Email }}</strong>.',
    showButton: false,
    showOtp: true,
    otpLabelVi: 'Mã xác minh bảo mật',
    otpLabelEn: 'Security verification code',
    securityVi:
      'Không chia sẻ mã này cho bất kỳ ai. Nếu bạn không thực hiện thao tác bảo mật trên WattFlow, hãy bỏ qua thư này.',
    securityEn:
      'Never share this code with anyone. If you did not trigger this check on WattFlow, ignore this email.',
    showFallbackUrl: false,
  },
];

function buildConfigToml() {
  const lines = [
    '# Generated by scripts/build-emails.mjs from src/design/tokens.json',
    'project_id = "wattflow"',
    '',
    '[auth]',
    `site_url = "${tokens.brand.url}"`,
    '',
  ];

  for (const spec of AUTH_EMAIL_SPECS) {
    const subjectExpr = goBi(spec.subjectVi, spec.subjectEn);
    lines.push(`[auth.email.template.${spec.key}]`);
    lines.push(`subject = '${subjectExpr}'`);
    lines.push(`content_path = "./supabase/templates/${spec.key}.html"`);
    lines.push('');
  }

  return `${lines.join('\n')}`;
}

function escapeJsonForScript(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function buildDesignSystemPreviewHtml(renderedTemplates) {
  const c = tokens.color;
  const swatchGroups = [
    {
      title: 'Dark Surfaces & Rules',
      items: [
        { token: '--bg-app', hex: c.surface.app, usage: 'App canvas & email outer frame' },
        { token: '--bg-surface', hex: c.surface.card, usage: 'Primary card & auth card body' },
        { token: '--bg-elevated', hex: c.surface.elevated, usage: 'OTP box & callout surface' },
        { token: '--bg-hover', hex: c.surface.hover, usage: 'Hover state & lower track arc' },
        { token: '--rule', hex: c.border.rule, usage: 'Hairline dividers (1px)' },
        { token: '--rule-ui', hex: c.border.control, usage: 'Input & control borders (>=3:1)' },
      ],
    },
    {
      title: 'Ink Hierarchy & Brand Accents',
      items: [
        { token: '--text-primary', hex: c.ink.primary, usage: 'Headlines & values (16.5:1 on card)' },
        { token: '--text-secondary', hex: c.ink.secondary, usage: 'Body copy & descriptions (7.8:1)' },
        { token: '--text-muted', hex: c.ink.muted, usage: 'Meta labels & timestamps (5.9:1)' },
        { token: '--accent-volt', hex: c.brand.volt, usage: 'Primary CTA, bolt & active focus' },
        { token: '--indoor', hex: c.mode.indoor.base, usage: 'Indoor cadence arc & callout rule' },
        { token: '--outdoor', hex: c.mode.outdoor.base, usage: 'Outdoor & positive weight trend' },
        { token: '--recovery', hex: c.mode.recovery.base, usage: 'Deload & recovery sessions' },
        { token: '--amber', hex: c.status.amber.base, usage: 'Sweet Spot & warnings' },
        { token: '--danger', hex: c.status.danger.base, usage: 'Validation errors & VO2max' },
        { token: '--strava', hex: c.partner.strava.base, usage: 'Partner sync CTA' },
      ],
    },
    {
      title: 'Adaptive Light Signature Palette',
      items: [
        { token: 'light.surface', hex: c.light.surface, usage: 'Light inbox signature backdrop' },
        { token: 'light.inkPrimary', hex: c.light.inkPrimary, usage: 'Wordmark & name (18.6:1 on white)' },
        { token: 'light.inkSecondary', hex: c.light.inkSecondary, usage: 'Tagline & role (7.9:1 on white)' },
        { token: 'light.link', hex: c.light.link, usage: 'Domain & email link (5.9:1 on white)' },
      ],
    },
  ];

  const markSvg = `<svg width="44" height="44" viewBox="0 0 512 512" fill="none" aria-hidden="true">
    <rect width="512" height="512" rx="112" fill="${c.surface.app}"/>
    <rect x="20" y="20" width="472" height="472" rx="96" stroke="${c.border.rule}" stroke-width="8"/>
    <path d="M126 328C96 270 104 196 150 148C198 98 274 92 332 132" stroke="${c.brand.cadenceArc}" stroke-width="28" stroke-linecap="round"/>
    <path d="M386 184C416 242 408 316 362 364C314 414 238 420 180 380" stroke="${c.brand.cadenceTrack}" stroke-width="28" stroke-linecap="round"/>
    <path d="M278 134L198 266H262L234 378L318 242H252L278 134Z" fill="${c.brand.volt}" stroke="${c.brand.volt}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`;

  const markCompactSvg = `<svg width="28" height="28" viewBox="0 0 512 512" fill="none" aria-hidden="true">
    <rect width="512" height="512" rx="112" fill="${c.surface.app}"/>
    <rect x="20" y="20" width="472" height="472" rx="96" stroke="${c.border.rule}" stroke-width="8"/>
    <path d="M126 328C96 270 104 196 150 148C198 98 274 92 332 132" stroke="${c.brand.cadenceArc}" stroke-width="28" stroke-linecap="round"/>
    <path d="M386 184C416 242 408 316 362 364C314 414 238 420 180 380" stroke="${c.brand.cadenceTrack}" stroke-width="28" stroke-linecap="round"/>
    <path d="M278 134L198 266H262L234 378L318 242H252L278 134Z" fill="${c.brand.volt}" stroke="${c.brand.volt}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`;

  const zoneColorsHtml = Object.entries(tokens.color.zones)
    .map(
      ([z, hex]) => `<div class="zone-chip">
        <span class="zone-bar" style="background:${hex}"></span>
        <span class="zone-label tabular-nums">${z}</span>
        <span class="zone-hex tabular-nums">${hex}</span>
      </div>`,
    )
    .join('');

  const swatchesHtml = swatchGroups
    .map(
      (group) => `<div class="swatch-group">
        <h3>${group.title}</h3>
        <div class="swatch-grid">
          ${group.items
            .map(
              (item) => `<div class="swatch-row">
                <span class="swatch-tile" style="background:${item.hex}"></span>
                <div class="swatch-meta">
                  <div class="swatch-name">${item.token}</div>
                  <div class="swatch-usage">${item.usage}</div>
                </div>
                <span class="swatch-hex tabular-nums">${item.hex}</span>
              </div>`,
            )
            .join('')}
        </div>
      </div>`,
    )
    .join('');

  const localMarkPath = '../public/email/wattflow-mark-96.png';

  const previewData = {
    templates: AUTH_EMAIL_SPECS.map((spec) => ({
      key: spec.key,
      label: spec.label,
      subjectVi: spec.subjectVi,
      subjectEn: spec.subjectEn,
      preheaderVi: spec.preheaderVi,
      preheaderEn: spec.preheaderEn,
      rawHtml: renderedTemplates[spec.key],
    })),
    signatures: {
      brand: {
        vi: {
          raw: renderStandaloneSignatureDoc({ lang: 'vi', tokens }),
          snippetProd: renderEmailSignature({ theme: 'adaptive', lang: 'vi', compact: false, tokens }),
          snippetLocalDark: renderEmailSignature({ theme: 'dark', lang: 'vi', compact: false, tokens, markSrc: localMarkPath }),
          snippetLocalLight: renderEmailSignature({ theme: 'adaptive', lang: 'vi', compact: false, tokens, markSrc: localMarkPath }),
          plain: 'WattFlow\nLịch đạp xe & theo dõi cân nặng\nhttps://wattflow.duypham.me',
        },
        en: {
          raw: renderStandaloneSignatureDoc({ lang: 'en', tokens }),
          snippetProd: renderEmailSignature({ theme: 'adaptive', lang: 'en', compact: false, tokens }),
          snippetLocalDark: renderEmailSignature({ theme: 'dark', lang: 'en', compact: false, tokens, markSrc: localMarkPath }),
          snippetLocalLight: renderEmailSignature({ theme: 'adaptive', lang: 'en', compact: false, tokens, markSrc: localMarkPath }),
          plain: 'WattFlow\nIndoor + outdoor cycling & weight tracker\nhttps://wattflow.duypham.me',
        },
      },
      personal: {
        vi: {
          raw: renderStandaloneSignatureDoc({
            lang: 'vi',
            person: {
              name: 'Duy Phạm',
              roleVi: 'Người xây dựng',
              roleEn: 'Creator',
              email: 'duypham9895@gmail.com',
            },
            tokens,
          }),
          snippetProd: renderEmailSignature({
            theme: 'adaptive',
            lang: 'vi',
            compact: false,
            person: {
              name: 'Duy Phạm',
              roleVi: 'Người xây dựng',
              roleEn: 'Creator',
              email: 'duypham9895@gmail.com',
            },
            tokens,
          }),
          snippetLocalDark: renderEmailSignature({
            theme: 'dark',
            lang: 'vi',
            compact: false,
            person: {
              name: 'Duy Phạm',
              roleVi: 'Người xây dựng',
              roleEn: 'Creator',
              email: 'duypham9895@gmail.com',
            },
            tokens,
            markSrc: localMarkPath,
          }),
          snippetLocalLight: renderEmailSignature({
            theme: 'adaptive',
            lang: 'vi',
            compact: false,
            person: {
              name: 'Duy Phạm',
              roleVi: 'Người xây dựng',
              roleEn: 'Creator',
              email: 'duypham9895@gmail.com',
            },
            tokens,
            markSrc: localMarkPath,
          }),
          plain: 'Duy Phạm · Người xây dựng\nWattFlow · Lịch đạp xe & theo dõi cân nặng\nhttps://wattflow.duypham.me · duypham9895@gmail.com',
        },
        en: {
          raw: renderStandaloneSignatureDoc({
            lang: 'en',
            person: {
              name: 'Duy Phạm',
              roleVi: 'Người xây dựng',
              roleEn: 'Creator',
              email: 'duypham9895@gmail.com',
            },
            tokens,
          }),
          snippetProd: renderEmailSignature({
            theme: 'adaptive',
            lang: 'en',
            compact: false,
            person: {
              name: 'Duy Phạm',
              roleVi: 'Người xây dựng',
              roleEn: 'Creator',
              email: 'duypham9895@gmail.com',
            },
            tokens,
          }),
          snippetLocalDark: renderEmailSignature({
            theme: 'dark',
            lang: 'en',
            compact: false,
            person: {
              name: 'Duy Phạm',
              roleVi: 'Người xây dựng',
              roleEn: 'Creator',
              email: 'duypham9895@gmail.com',
            },
            tokens,
            markSrc: localMarkPath,
          }),
          snippetLocalLight: renderEmailSignature({
            theme: 'adaptive',
            lang: 'en',
            compact: false,
            person: {
              name: 'Duy Phạm',
              roleVi: 'Người xây dựng',
              roleEn: 'Creator',
              email: 'duypham9895@gmail.com',
            },
            tokens,
            markSrc: localMarkPath,
          }),
          plain: 'Duy Phạm · Creator\nWattFlow · Indoor + outdoor cycling & weight tracker\nhttps://wattflow.duypham.me · duypham9895@gmail.com',
        },
      },
    },
    senderName: tokens.brand.senderName,
    senderEmail: tokens.brand.senderEmail,
    emailMarkUrl: tokens.brand.emailMarkUrl,
    localMarkPath,
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="dark" />
  <link rel="icon" type="image/svg+xml" href="../public/favicon.svg" />
  <title>WattFlow Design System &amp; Email Studio</title>
  <style>
    :root {
      --bg-app: ${c.surface.app};
      --bg-chrome: ${c.surface.chrome};
      --bg-surface: ${c.surface.card};
      --bg-elevated: ${c.surface.elevated};
      --bg-hover: ${c.surface.hover};
      --rule: ${c.border.rule};
      --rule-ui: ${c.border.control};
      --text-primary: ${c.ink.primary};
      --text-secondary: ${c.ink.secondary};
      --text-muted: ${c.ink.muted};
      --accent-volt: ${c.brand.volt};
      --accent-volt-ink: ${c.brand.voltInk};
      --indoor: ${c.mode.indoor.base};
      --indoor-text: ${c.mode.indoor.text};
      --outdoor: ${c.mode.outdoor.base};
      --outdoor-text: ${c.mode.outdoor.text};
      --font-display: ${tokens.typography.display};
      --font-body: ${tokens.typography.body};
      --text-heading: 20px;
      --text-body: 15px;
      --text-meta: 13px;
    }

    *, *::before, *::after { box-sizing: border-box; }
    html {
      background: var(--bg-app);
      color: var(--text-primary);
      scroll-behavior: smooth;
      overflow-x: clip;
    }
    body {
      margin: 0;
      font-family: var(--font-body);
      font-size: var(--text-body);
      line-height: 1.5;
      background: var(--bg-app);
      color: var(--text-primary);
      overflow-x: clip;
      -webkit-font-smoothing: antialiased;
    }
    .tabular-nums {
      font-variant-numeric: tabular-nums lining-nums;
      font-feature-settings: "tnum" 1, "lnum" 1;
    }
    code {
      font-family: var(--font-body);
      font-weight: 600;
      color: var(--text-primary);
    }

    .masthead {
      position: sticky;
      top: 0;
      z-index: 30;
      border-bottom: 1px solid var(--rule);
      background: var(--bg-chrome);
      backdrop-filter: blur(10px);
    }
    .masthead-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 10px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .brand-lockup {
      display: flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: var(--text-primary);
      min-width: 0;
    }
    .brand-wordmark {
      font-family: var(--font-display);
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .nav-links a {
      color: var(--text-secondary);
      text-decoration: none;
      font-size: var(--text-meta);
      font-weight: 600;
      padding: 10px 10px;
      min-height: 44px;
      display: inline-flex;
      align-items: center;
      border-radius: 8px;
      transition: color 150ms ease-out, background-color 150ms ease-out;
    }

    .container {
      max-width: 1120px;
      margin: 0 auto;
      padding: 28px 20px 64px;
      display: grid;
      gap: 40px;
    }

    .intro {
      padding-bottom: 24px;
      border-bottom: 1px solid var(--rule);
    }
    h1 {
      margin: 0 0 8px;
      font-family: var(--font-display);
      font-size: 30px;
      line-height: 1.15;
      letter-spacing: -0.025em;
    }
    .intro p {
      margin: 0;
      max-width: 65ch;
      color: var(--text-secondary);
      font-size: var(--text-body);
    }

    section {
      display: grid;
      gap: 16px;
      scroll-margin-top: 96px;
      padding-bottom: 32px;
      border-bottom: 1px solid var(--rule);
    }
    section:last-of-type {
      border-bottom: 0;
      padding-bottom: 0;
    }
    h2 {
      margin: 0;
      font-family: var(--font-display);
      font-size: var(--text-heading);
      line-height: 1.25;
      letter-spacing: -0.02em;
    }
    h3 {
      margin: 0 0 10px;
      font-size: var(--text-body);
      font-weight: 700;
      color: var(--text-primary);
    }
    .section-desc {
      margin: 0;
      color: var(--text-secondary);
      font-size: var(--text-body);
      max-width: 65ch;
    }

    .mark-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
    }
    .mark-stage {
      border: 1px solid var(--rule);
      border-radius: 16px;
      padding: 20px;
      display: grid;
      gap: 14px;
      align-content: space-between;
    }
    .mark-stage.dark-app { background: var(--bg-app); }
    .mark-stage.dark-card { background: var(--bg-surface); }
    .mark-stage.light-mail { background: #FFFFFF; color: #111317; border-color: #DDE1E7; }
    .mark-lockup {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .mark-title {
      font-family: var(--font-display);
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .mark-caption {
      font-size: var(--text-meta);
      color: var(--text-muted);
    }
    .mark-stage.light-mail .mark-caption { color: #5E6675; }

    .swatch-groups {
      display: grid;
      gap: 20px;
    }
    .swatch-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .swatch-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      background: var(--bg-surface);
      border: 1px solid var(--rule);
      border-radius: 12px;
      min-width: 0;
    }
    .swatch-tile {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      flex-shrink: 0;
    }
    .swatch-meta { min-width: 0; flex: 1; }
    .swatch-name {
      font-size: var(--text-body);
      font-weight: 600;
      color: var(--text-primary);
    }
    .swatch-usage {
      font-size: var(--text-meta);
      color: var(--text-muted);
    }
    .swatch-hex {
      font-size: var(--text-meta);
      font-weight: 600;
      color: var(--text-secondary);
      flex-shrink: 0;
    }

    .zone-strip {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 8px;
    }
    .zone-chip {
      background: var(--bg-surface);
      border: 1px solid var(--rule);
      border-radius: 12px;
      padding: 10px;
      display: grid;
      gap: 6px;
    }
    .zone-bar {
      height: 6px;
      border-radius: 9999px;
      display: block;
    }
    .zone-label { font-size: var(--text-body); font-weight: 700; }
    .zone-hex { font-size: var(--text-meta); color: var(--text-muted); }

    .two-col {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }
    .panel {
      background: var(--bg-surface);
      border: 1px solid var(--rule);
      border-radius: 16px;
      padding: 20px;
      display: grid;
      gap: 14px;
      align-content: start;
      min-width: 0;
    }
    .type-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--rule);
    }
    .type-row:last-child { padding-bottom: 0; border-bottom: 0; }
    .type-meta {
      font-size: var(--text-meta);
      color: var(--text-muted);
      flex-shrink: 0;
    }

    .demo-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }
    .btn {
      min-height: 44px;
      padding: 0 16px;
      border-radius: 12px;
      font-family: var(--font-body);
      font-size: var(--text-body);
      font-weight: 700;
      border: 1px solid transparent;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 120ms ease-out;
    }
    .btn:active { transform: scale(0.98); }
    .btn-volt {
      background: var(--accent-volt);
      color: var(--accent-volt-ink);
    }
    .btn-ghost {
      background: transparent;
      color: var(--text-primary);
      border-color: var(--rule-ui);
    }
    .btn-surface {
      background: var(--bg-elevated);
      color: var(--text-primary);
      border-color: var(--rule);
    }
    .demo-input {
      width: 100%;
      min-height: 46px;
      padding: 0 14px;
      font-family: var(--font-body);
      font-size: 16px;
      color: var(--text-primary);
      background: var(--bg-app);
      border: 1px solid var(--rule-ui);
      border-radius: 12px;
    }
    .demo-callout {
      background: var(--bg-elevated);
      border-left: 3px solid var(--indoor);
      border-radius: 0 10px 10px 0;
      padding: 12px 14px;
      font-size: var(--text-meta);
      color: var(--text-secondary);
    }

    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      justify-content: space-between;
    }
    .seg-group {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 4px;
      background: var(--bg-surface);
      border: 1px solid var(--rule);
      padding: 4px;
      border-radius: 12px;
    }
    .seg-btn {
      min-height: 44px;
      padding: 0 12px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: var(--text-secondary);
      font-family: var(--font-body);
      font-size: var(--text-meta);
      font-weight: 600;
      cursor: pointer;
      transition: background-color 150ms ease-out, color 150ms ease-out;
    }
    .seg-btn[aria-pressed="true"] {
      background: var(--accent-volt);
      color: var(--accent-volt-ink);
    }

    .inbox-meta {
      background: var(--bg-surface);
      border: 1px solid var(--rule);
      border-radius: 14px;
      padding: 14px 16px;
      display: grid;
      gap: 6px;
      font-size: var(--text-meta);
    }
    .inbox-meta-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .inbox-meta-label {
      color: var(--text-muted);
      min-width: 78px;
      font-weight: 600;
    }
    .inbox-meta-val {
      color: var(--text-primary);
      font-weight: 600;
    }

    .stage-frame-wrap {
      border: 1px solid var(--rule);
      border-radius: 16px;
      padding: 20px;
      display: flex;
      justify-content: center;
      background: #08090B;
      overflow-x: auto;
    }
    .stage-frame-wrap.light-bg {
      background: #EEF1F4;
    }
    #email-iframe {
      width: 600px;
      max-width: 100%;
      height: 760px;
      border: 0;
      border-radius: 14px;
      background: transparent;
      display: block;
    }

    .sig-pair {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }
    .sig-card {
      border-radius: 16px;
      padding: 20px;
      display: grid;
      gap: 14px;
    }
    .sig-card.light {
      background: #FFFFFF;
      color: #111317;
      border: 1px solid #DDE1E7;
    }
    .sig-card.dark {
      background: var(--bg-surface);
      color: var(--text-primary);
      border: 1px solid var(--rule);
    }
    .sig-card-label {
      font-size: var(--text-meta);
      font-weight: 600;
    }
    .sig-card.light .sig-card-label { color: #5E6675; }
    .sig-card.dark .sig-card-label { color: var(--text-muted); }

    .copy-feedback {
      font-size: var(--text-meta);
      color: var(--outdoor-text);
      min-height: 20px;
    }

    @media (max-width: 900px) {
      .mark-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .swatch-grid, .two-col, .sig-pair { grid-template-columns: minmax(0, 1fr); }
      .zone-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 560px) {
      .mark-grid { grid-template-columns: minmax(0, 1fr); }
      .zone-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .stage-frame-wrap { padding: 10px; }
    }

    /* Interactive hover & focus rules placed after layout breakpoints */
    :where(button, a, input, select, [tabindex]):focus-visible {
      outline: 2px solid var(--accent-volt);
      outline-offset: 2px;
    }
    @media (hover: hover) and (pointer: fine) {
      .nav-links a:hover {
        color: var(--text-primary);
        background: var(--bg-surface);
      }
      .btn-ghost:hover, .btn-surface:hover {
        background: var(--bg-hover);
      }
      .seg-btn:not([aria-pressed="true"]):hover {
        color: var(--text-primary);
        background: var(--bg-elevated);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      html { scroll-behavior: auto; }
      .btn, .seg-btn, .nav-links a { transition: none; }
      .btn:active { transform: none; }
    }
  </style>
</head>
<body>
  <header class="masthead">
    <div class="masthead-inner">
      <a class="brand-lockup" href="#mark">
        ${markCompactSvg}
        <span class="brand-wordmark">WattFlow Design System</span>
      </a>
      <nav class="nav-links" aria-label="Sections">
        <a href="#mark">Mark</a>
        <a href="#colors">Colors</a>
        <a href="#typography">Typography</a>
        <a href="#components">Components</a>
        <a href="#emails">Auth Emails</a>
        <a href="#signature">Signature</a>
      </nav>
    </div>
  </header>

  <main class="container">
    <div class="intro">
      <h1>WattFlow Visual &amp; Email System</h1>
      <p>Single-source Carbon Obsidian palette, cadence mark, typography, authentication email templates, and reusable mail signatures driven by <code>src/design/tokens.json</code>.</p>
    </div>

    <section id="mark">
      <h2>Canonical Brand Mark</h2>
      <p class="section-desc">Squircle cadence ring and Volt bolt rendered in React SVG across the web app, PNG raster for email clients, and Canvas share card. Keep clearspace at least 25% of mark width.</p>
      <div class="mark-grid">
        <div class="mark-stage dark-app">
          <div class="mark-lockup">
            ${markSvg}
            <span class="mark-title">WattFlow</span>
          </div>
          <span class="mark-caption">App Header · #0C0D0F</span>
        </div>
        <div class="mark-stage dark-card">
          <div class="mark-lockup">
            ${markSvg}
            <span class="mark-title">WattFlow</span>
          </div>
          <span class="mark-caption">Auth Email Card · #15171A</span>
        </div>
        <div class="mark-stage light-mail">
          <div class="mark-lockup">
            ${markSvg}
            <span class="mark-title">WattFlow</span>
          </div>
          <span class="mark-caption">Light Inbox · #FFFFFF</span>
        </div>
        <div class="mark-stage dark-card">
          <div class="mark-lockup">
            <img src="${localMarkPath}" width="44" height="44" alt="WattFlow PNG" style="border-radius:11px;display:block;" />
            <div>
              <div class="mark-title" style="font-size:16px;">96px Email PNG</div>
              <div class="mark-caption">/email/wattflow-mark-96.png</div>
            </div>
          </div>
          <span class="mark-caption">Gmail &amp; Apple Mail safe</span>
        </div>
      </div>
    </section>

    <section id="colors">
      <h2>Color &amp; Contrast Tokens</h2>
      <p class="section-desc">Every UI surface, semantic border, training zone, and adaptive light signature ink derives from one token manifest meeting WCAG AA contrast.</p>
      <div class="swatch-groups">
        ${swatchesHtml}
        <div>
          <h3>Power &amp; Heart-Rate Zone Ramp</h3>
          <div class="zone-strip">${zoneColorsHtml}</div>
        </div>
      </div>
    </section>

    <section id="typography">
      <h2>Typography &amp; Telemetry Scale</h2>
      <p class="section-desc">Native Apple and system sans families with rounded display accents, three disciplined body scale steps, and lining tabular figures for Watts, weight, and 6-digit OTP codes.</p>
      <div class="two-col">
        <div class="panel">
          <div class="type-row">
            <span style="font-family:var(--font-display);font-size:30px;font-weight:700;letter-spacing:-0.025em;">Hero Display</span>
            <span class="type-meta tabular-nums">30px · 700 · ui-rounded</span>
          </div>
          <div class="type-row">
            <span style="font-family:var(--font-display);font-size:20px;font-weight:700;letter-spacing:-0.02em;">Section Heading</span>
            <span class="type-meta tabular-nums">20px · 700 · ui-rounded</span>
          </div>
          <div class="type-row">
            <span style="font-size:15px;">Primary body copy &amp; email paragraphs</span>
            <span class="type-meta tabular-nums">15px · 400 · 1.5</span>
          </div>
          <div class="type-row">
            <span style="font-size:13px;color:var(--text-secondary);">Helper labels, expiry callouts &amp; table captions</span>
            <span class="type-meta tabular-nums">13px · 600 · 1.4</span>
          </div>
        </div>
        <div class="panel">
          <div style="font-size:var(--text-meta);color:var(--text-secondary);font-weight:600;">Tabular Numerals</div>
          <div class="tabular-nums" style="font-size:32px;font-weight:800;letter-spacing:4px;color:var(--accent-volt);">482910</div>
          <div class="tabular-nums" style="font-size:18px;font-weight:700;color:var(--text-primary);">245 W · 3.27 W/kg · 74.8 kg</div>
          <p style="margin:0;font-size:var(--text-meta);color:var(--text-muted);">Consistent glyph widths prevent jitter in timers, workout tables, and verification codes.</p>
        </div>
      </div>
    </section>

    <section id="components">
      <h2>Core Interactive Primitives</h2>
      <p class="section-desc">Minimum 44px touch targets, 16px input sizing to block iOS auto-zoom, and left-accent status callouts without nested card borders.</p>
      <div class="two-col">
        <div class="panel">
          <div class="demo-actions">
            <button type="button" class="btn btn-volt">Send sign-in code</button>
            <button type="button" class="btn btn-ghost">Continue with Google</button>
          </div>
          <input class="demo-input" type="email" value="duy@wattflow.duypham.me" aria-label="Email input sample" />
        </div>
        <div class="panel">
          <div class="demo-callout">Single-use verification codes and links expire after 1 hour.</div>
          <div style="background:var(--bg-elevated);border:1px solid var(--rule-ui);border-radius:12px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-weight:600;">Sweet Spot 45m</span>
            <span class="tabular-nums" style="color:var(--indoor-text);font-weight:700;">190–215 W</span>
          </div>
        </div>
      </div>
    </section>

    <section id="emails">
      <h2>Auth Email Templates Studio</h2>
      <p class="section-desc">Branded transactional templates replacing the default mailer screen. Both sign-in and signup confirmation carry the 6-digit app code and 1-tap browser link.</p>

      <div class="toolbar">
        <div class="seg-group" id="tpl-tabs" role="group" aria-label="Email template selector"></div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <div class="seg-group" role="group" aria-label="Email language">
            <button type="button" class="seg-btn" data-email-lang="vi" aria-pressed="true">VI</button>
            <button type="button" class="seg-btn" data-email-lang="en" aria-pressed="false">EN</button>
          </div>
          <div class="seg-group" role="group" aria-label="Preview width">
            <button type="button" class="seg-btn" data-email-width="600px" aria-pressed="true">Desktop</button>
            <button type="button" class="seg-btn" data-email-width="390px" aria-pressed="false">Mobile 390px</button>
          </div>
          <div class="seg-group" role="group" aria-label="Inbox backdrop">
            <button type="button" class="seg-btn" data-email-bg="dark" aria-pressed="true">Dark Inbox</button>
            <button type="button" class="seg-btn" data-email-bg="light" aria-pressed="false">Light Inbox</button>
          </div>
        </div>
      </div>

      <div class="inbox-meta">
        <div class="inbox-meta-row">
          <span class="inbox-meta-label">From</span>
          <span class="inbox-meta-val" id="meta-from"></span>
        </div>
        <div class="inbox-meta-row">
          <span class="inbox-meta-label">Subject</span>
          <span class="inbox-meta-val" id="meta-subject"></span>
        </div>
        <div class="inbox-meta-row">
          <span class="inbox-meta-label">Preheader</span>
          <span class="inbox-meta-val" id="meta-preheader" style="color:var(--text-secondary);font-weight:500;"></span>
        </div>
      </div>

      <div class="demo-actions">
        <button type="button" class="btn btn-volt" id="copy-template-html">Copy Go Template HTML</button>
        <button type="button" class="btn btn-surface" id="copy-template-subject">Copy Subject Expression</button>
        <span class="copy-feedback" id="email-copy-status" role="status" aria-live="polite"></span>
      </div>

      <div class="stage-frame-wrap" id="email-stage-wrap">
        <iframe id="email-iframe" title="WattFlow email preview"></iframe>
      </div>
    </section>

    <section id="signature">
      <h2>Reusable Email Signature</h2>
      <p class="section-desc">Table-based WattFlow signature with hosted PNG mark and 3px Volt accent bar, engineered for both light and dark mail clients.</p>

      <div class="toolbar">
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <div class="seg-group" role="group" aria-label="Signature variant">
            <button type="button" class="seg-btn" data-sig-variant="brand" aria-pressed="true">Brand</button>
            <button type="button" class="seg-btn" data-sig-variant="personal" aria-pressed="false">Personal</button>
          </div>
          <div class="seg-group" role="group" aria-label="Signature language">
            <button type="button" class="seg-btn" data-sig-lang="vi" aria-pressed="true">VI</button>
            <button type="button" class="seg-btn" data-sig-lang="en" aria-pressed="false">EN</button>
          </div>
        </div>
        <div class="demo-actions">
          <button type="button" class="btn btn-volt" id="copy-sig-rich">Copy Rich Signature</button>
          <button type="button" class="btn btn-surface" id="copy-sig-html">Copy Raw HTML</button>
          <span class="copy-feedback" id="sig-copy-status" role="status" aria-live="polite"></span>
        </div>
      </div>

      <div class="sig-pair">
        <div class="sig-card light">
          <div class="sig-card-label">Light Mail Client (#FFFFFF)</div>
          <div id="sig-preview-light"></div>
        </div>
        <div class="sig-card dark">
          <div class="sig-card-label">Dark Mail Client (#15171A)</div>
          <div id="sig-preview-dark"></div>
        </div>
      </div>
    </section>
  </main>

  <script>
    const DATA = ${escapeJsonForScript(previewData)};

    let currentTplKey = DATA.templates[0].key;
    let currentEmailLang = 'vi';
    let currentSigVariant = 'brand';
    let currentSigLang = 'vi';

    function evaluateGoTemplate(rawHtml, lang) {
      let out = rawHtml;
      const condRe = /\\{\\{\\s*if\\s+\\.Data\\s*\\}\\}\\{\\{\\s*if\\s+eq\\s+\\(printf\\s+"%v"\\s+\\.Data\\.preferred_lang\\)\\s+"en"\\s*\\}\\}([\\s\\S]*?)\\{\\{\\s*else\\s*\\}\\}([\\s\\S]*?)\\{\\{\\s*end\\s*\\}\\}\\{\\{\\s*else\\s*\\}\\}[\\s\\S]*?\\{\\{\\s*end\\s*\\}\\}/g;
      out = out.replace(condRe, (_, enPart, viPart) => (lang === 'en' ? enPart : viPart));
      out = out
        .replace(/\\{\\{\\s*\\.Email\\s*\\}\\}/g, 'duy@example.com')
        .replace(/\\{\\{\\s*\\.NewEmail\\s*\\}\\}/g, 'duy.cycling@example.com')
        .replace(/\\{\\{\\s*\\.ConfirmationURL\\s*\\}\\}/g, 'https://wattflow.duypham.me/auth/verify?token=demo-token')
        .replace(/\\{\\{\\s*\\.Token\\s*\\}\\}/g, '482910')
        .replace(/\\{\\{\\s*\\.SiteURL\\s*\\}\\}/g, 'https://wattflow.duypham.me');
      return out;
    }

    function renderTemplateTabs() {
      const wrap = document.getElementById('tpl-tabs');
      wrap.innerHTML = '';
      for (const tpl of DATA.templates) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'seg-btn';
        btn.textContent = tpl.label;
        btn.setAttribute('aria-pressed', String(tpl.key === currentTplKey));
        btn.addEventListener('click', () => {
          currentTplKey = tpl.key;
          renderTemplateTabs();
          updateEmailPreview();
        });
        wrap.appendChild(btn);
      }
    }

    function updateEmailPreview() {
      const tpl = DATA.templates.find((t) => t.key === currentTplKey) || DATA.templates[0];
      const evaluatedSubject = currentEmailLang === 'en' ? tpl.subjectEn : tpl.subjectVi;
      const evaluatedPreheader = evaluateGoTemplate(
        currentEmailLang === 'en' ? tpl.preheaderEn : tpl.preheaderVi,
        currentEmailLang,
      );

      document.getElementById('meta-from').textContent = DATA.senderName + ' <' + DATA.senderEmail + '>';
      document.getElementById('meta-subject').textContent = evaluatedSubject;
      document.getElementById('meta-preheader').textContent = evaluatedPreheader;

      const rendered = evaluateGoTemplate(tpl.rawHtml, currentEmailLang)
        .split(DATA.emailMarkUrl)
        .join(DATA.localMarkPath);

      const iframe = document.getElementById('email-iframe');
      iframe.srcdoc = rendered;
    }

    function updateSignaturePreview() {
      const item = DATA.signatures[currentSigVariant][currentSigLang];
      document.getElementById('sig-preview-light').innerHTML = item.snippetLocalLight;
      document.getElementById('sig-preview-dark').innerHTML = item.snippetLocalDark;
    }

    async function copyPlainText(text, statusEl, message) {
      try {
        await navigator.clipboard.writeText(text);
        statusEl.textContent = message;
      } catch {
        statusEl.textContent = 'Clipboard permission blocked';
      }
    }

    document.querySelectorAll('[data-email-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentEmailLang = btn.dataset.emailLang;
        document.querySelectorAll('[data-email-lang]').forEach((b) =>
          b.setAttribute('aria-pressed', String(b === btn)),
        );
        updateEmailPreview();
      });
    });

    document.querySelectorAll('[data-email-width]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-email-width]').forEach((b) =>
          b.setAttribute('aria-pressed', String(b === btn)),
        );
        document.getElementById('email-iframe').style.width = btn.dataset.emailWidth;
      });
    });

    document.querySelectorAll('[data-email-bg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-email-bg]').forEach((b) =>
          b.setAttribute('aria-pressed', String(b === btn)),
        );
        const wrap = document.getElementById('email-stage-wrap');
        wrap.classList.toggle('light-bg', btn.dataset.emailBg === 'light');
      });
    });

    document.getElementById('copy-template-html').addEventListener('click', () => {
      const tpl = DATA.templates.find((t) => t.key === currentTplKey) || DATA.templates[0];
      copyPlainText(
        tpl.rawHtml,
        document.getElementById('email-copy-status'),
        'Copied production Go template HTML',
      );
    });

    document.getElementById('copy-template-subject').addEventListener('click', () => {
      const tpl = DATA.templates.find((t) => t.key === currentTplKey) || DATA.templates[0];
      const expr = '{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}' +
        tpl.subjectEn +
        '{{ else }}' +
        tpl.subjectVi +
        '{{ end }}{{ else }}' +
        tpl.subjectVi +
        '{{ end }}';
      copyPlainText(
        expr,
        document.getElementById('email-copy-status'),
        'Copied bilingual Go subject expression',
      );
    });

    document.querySelectorAll('[data-sig-variant]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentSigVariant = btn.dataset.sigVariant;
        document.querySelectorAll('[data-sig-variant]').forEach((b) =>
          b.setAttribute('aria-pressed', String(b === btn)),
        );
        updateSignaturePreview();
      });
    });

    document.querySelectorAll('[data-sig-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentSigLang = btn.dataset.sigLang;
        document.querySelectorAll('[data-sig-lang]').forEach((b) =>
          b.setAttribute('aria-pressed', String(b === btn)),
        );
        updateSignaturePreview();
      });
    });

    document.getElementById('copy-sig-rich').addEventListener('click', async () => {
      const item = DATA.signatures[currentSigVariant][currentSigLang];
      const statusEl = document.getElementById('sig-copy-status');
      try {
        if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
          const clip = new ClipboardItem({
            'text/html': new Blob([item.snippetProd], { type: 'text/html' }),
            'text/plain': new Blob([item.plain], { type: 'text/plain' }),
          });
          await navigator.clipboard.write([clip]);
          statusEl.textContent = 'Copied rich HTML signature for Gmail / Apple Mail';
          return;
        }
        await navigator.clipboard.writeText(item.snippetProd);
        statusEl.textContent = 'Copied HTML snippet';
      } catch {
        statusEl.textContent = 'Clipboard permission blocked';
      }
    });

    document.getElementById('copy-sig-html').addEventListener('click', () => {
      const item = DATA.signatures[currentSigVariant][currentSigLang];
      copyPlainText(
        item.raw,
        document.getElementById('sig-copy-status'),
        'Copied standalone HTML signature file',
      );
    });

    renderTemplateTabs();
    updateEmailPreview();
    updateSignaturePreview();
  </script>
</body>
</html>
`;
}

const outputs = new Map();
const renderedTemplates = {};

for (const spec of AUTH_EMAIL_SPECS) {
  const html = renderAuthEmailLayout({
    titleVi: spec.subjectVi,
    titleEn: spec.subjectEn,
    preheaderVi: spec.preheaderVi,
    preheaderEn: spec.preheaderEn,
    headingVi: spec.headingVi,
    headingEn: spec.headingEn,
    bodyHtmlVi: spec.bodyHtmlVi,
    bodyHtmlEn: spec.bodyHtmlEn,
    ctaLabelVi: spec.ctaLabelVi,
    ctaLabelEn: spec.ctaLabelEn,
    showButton: spec.showButton,
    showOtp: spec.showOtp,
    otpLabelVi: spec.otpLabelVi,
    otpLabelEn: spec.otpLabelEn,
    securityVi: spec.securityVi,
    securityEn: spec.securityEn,
    showFallbackUrl: spec.showFallbackUrl,
    tokens,
  });
  renderedTemplates[spec.key] = html;
  outputs.set(`supabase/templates/${spec.key}.html`, html);
}

outputs.set('supabase/config.toml', buildConfigToml());
outputs.set(
  'emails/dist/signature.html',
  renderStandaloneSignatureDoc({ lang: 'vi', tokens }),
);
outputs.set(
  'emails/dist/signature-personal.html',
  renderStandaloneSignatureDoc({
    lang: 'vi',
    person: {
      name: 'Duy Phạm',
      roleVi: 'Người xây dựng',
      roleEn: 'Creator',
      email: 'duypham9895@gmail.com',
    },
    tokens,
  }),
);
function buildEdgeFunctionTemplatesModule() {
  const templateMap = {};
  for (const spec of AUTH_EMAIL_SPECS) {
    const layoutInput = {
      titleVi: spec.subjectVi,
      titleEn: spec.subjectEn,
      preheaderVi: spec.preheaderVi,
      preheaderEn: spec.preheaderEn,
      headingVi: spec.headingVi,
      headingEn: spec.headingEn,
      bodyHtmlVi: spec.bodyHtmlVi,
      bodyHtmlEn: spec.bodyHtmlEn,
      ctaLabelVi: spec.ctaLabelVi,
      ctaLabelEn: spec.ctaLabelEn,
      showButton: spec.showButton,
      showOtp: spec.showOtp,
      otpLabelVi: spec.otpLabelVi,
      otpLabelEn: spec.otpLabelEn,
      securityVi: spec.securityVi,
      securityEn: spec.securityEn,
      showFallbackUrl: spec.showFallbackUrl,
      tokens,
    };

    templateMap[spec.key] = {
      showButton: spec.showButton,
      showOtp: spec.showOtp,
      subject: { vi: spec.subjectVi, en: spec.subjectEn },
      heading: { vi: spec.headingVi, en: spec.headingEn },
      security: { vi: spec.securityVi, en: spec.securityEn },
      html: {
        vi: renderAuthEmailLayout({ ...layoutInput, lang: 'vi' }),
        en: renderAuthEmailLayout({ ...layoutInput, lang: 'en' }),
      },
    };
  }

  return [
    '// Generated by scripts/build-emails.mjs from src/design/tokens.json. Do not edit directly.',
    `export const BRAND_SENDER_NAME = ${JSON.stringify(tokens.brand.senderName)};`,
    `export const BRAND_SENDER_EMAIL = ${JSON.stringify(tokens.brand.senderEmail)};`,
    `export const BRAND_SITE_URL = ${JSON.stringify(tokens.brand.url)};`,
    `export const EMAIL_TEMPLATES = Object.freeze(${JSON.stringify(templateMap, null, 2)});`,
    '',
  ].join('\n');
}

outputs.set(
  'docs/design-system-preview.html',
  buildDesignSystemPreviewHtml(renderedTemplates),
);
outputs.set(
  'supabase/functions/send-auth-email/templates.generated.js',
  buildEdgeFunctionTemplatesModule(),
);

if (isCheck) {
  const drifted = [];
  for (const [relPath, expected] of outputs.entries()) {
    const abs = path.join(rootDir, relPath);
    if (!fs.existsSync(abs)) {
      drifted.push(`${relPath} (missing)`);
      continue;
    }
    const actual = fs.readFileSync(abs, 'utf8');
    if (actual !== expected) {
      drifted.push(`${relPath} (out of sync with tokens/partials)`);
    }
  }
  if (drifted.length > 0) {
    console.error(`build-emails CHECK FAIL (${drifted.length} drifted file(s)):`);
    for (const d of drifted) console.error(' -', d);
    console.error('Run: npm run build:emails');
    process.exit(1);
  }
  console.log(`build-emails CHECK PASS (${outputs.size} generated files up to date)`);
} else {
  for (const [relPath, content] of outputs.entries()) {
    const abs = path.join(rootDir, relPath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  console.log(`build-emails PASS (generated ${outputs.size} files)`);
}
