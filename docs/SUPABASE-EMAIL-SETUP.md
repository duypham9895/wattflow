# Branded Auth Emails & Reusable Signature Setup

## Why the Default Sign-In Email Showed "Supabase Auth"

Supabase's built-in shared test mailer forces two transport-level defaults:
1. **Sender Name:** `Supabase Auth` (`noreply@mail.app.supabase.io`)
2. **Injected Footer:** `You're receiving this email because you signed up for an application powered by Supabase`

Because both come from the shared mailer rather than the app code, branding the experience completely requires two steps: applying the **WattFlow** HTML templates to all auth email slots and enabling **Custom SMTP** under your own domain.

---

## Step 1: Apply WattFlow Email Templates & Subjects

> **Important:** When a new user requests email sign-in (`signInWithOtp`) for the first time, Supabase triggers the **Confirm signup** template rather than **Magic Link**. Update **both** templates so first-time and returning riders get identical WattFlow branding.

Both `magic_link.html` and `confirmation.html` include:
- Minimal `WattFlow` brand header with hosted PNG mark (`https://wattflow.duypham.me/email/wattflow-mark-96.png`)
- Bilingual Go template switching (`VI` default, `EN` when `.Data.preferred_lang == "en"`)
- **Centered 6-digit verification code box first** (`{{ .Token }}`) so iPhone Home Screen riders can grab and enter the code in-app immediately
- **Full-width Volt CTA button** (`{{ .ConfirmationURL }}`) for 1-tap desktop/browser login without exposing raw verify URLs
- Quiet expiry footnote and minimal single-line footer (`WattFlow · wattflow.duypham.me`) with zero third-party auth branding

### Option A: Paste in Supabase Dashboard

Open **Authentication → Email Templates** and apply all 6 templates from `supabase/templates/`:

| Template Slot | HTML File | Subject Expression |
|---|---|---|
| **Magic Link** | [`supabase/templates/magic_link.html`](../supabase/templates/magic_link.html) | `{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}Your WattFlow sign-in code{{ else }}Mã đăng nhập WattFlow{{ end }}{{ else }}Mã đăng nhập WattFlow{{ end }}` |
| **Confirm signup** | [`supabase/templates/confirmation.html`](../supabase/templates/confirmation.html) | `{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}Confirm your WattFlow email{{ else }}Xác nhận email WattFlow{{ end }}{{ else }}Xác nhận email WattFlow{{ end }}` |
| **Change Email Address** | [`supabase/templates/email_change.html`](../supabase/templates/email_change.html) | `{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}Confirm your new WattFlow email{{ else }}Xác nhận đổi email WattFlow{{ end }}{{ else }}Xác nhận đổi email WattFlow{{ end }}` |
| **Reset Password** | [`supabase/templates/recovery.html`](../supabase/templates/recovery.html) | `{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}Reset your WattFlow password{{ else }}Đặt lại mật khẩu WattFlow{{ end }}{{ else }}Đặt lại mật khẩu WattFlow{{ end }}` |
| **Invite user** | [`supabase/templates/invite.html`](../supabase/templates/invite.html) | `{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}You are invited to WattFlow{{ else }}Lời mời tham gia WattFlow{{ end }}{{ else }}Lời mời tham gia WattFlow{{ end }}` |
| **Reauthentication** | [`supabase/templates/reauthentication.html`](../supabase/templates/reauthentication.html) | `{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}Your WattFlow verification code{{ else }}Mã xác minh WattFlow{{ end }}{{ else }}Mã xác minh WattFlow{{ end }}` |

*(Tip: Open [`docs/design-system-preview.html`](./design-system-preview.html#emails) in any browser for 1-click **Copy Go Template HTML** and **Copy Subject Expression**.)*

### Option B: Automatic Sync in CI/CD (Recommended)

[`.github/workflows/sync-supabase-emails.yml`](../.github/workflows/sync-supabase-emails.yml) runs [`scripts/sync-supabase-emails.mjs`](../scripts/sync-supabase-emails.mjs) automatically whenever changes under `supabase/templates/**`, `supabase/config.toml`, `scripts/build-emails.mjs`, `scripts/sync-supabase-emails.mjs`, or `emails/**` land on `main` (and supports manual `workflow_dispatch` with an optional `dry_run` flag).

Unlike `supabase config push`, which reads the partial [`supabase/config.toml`](../supabase/config.toml) (`site_url` + email blocks only, without redirect URLs or OAuth provider flags) and risks overwriting live Auth settings, `sync-supabase-emails.mjs` sends a strict 12-field `PATCH /v1/projects/{ref}/config/auth` request updating only `mailer_subjects_*` and `mailer_templates_*_content` across all 6 templates:

- **Token parity pre-check:** CI runs `node scripts/build-emails.mjs --check` first so drifted templates cannot sync.
- **Idempotent diff & read-back verification:** Fetches live Auth config with `GET`, skips `PATCH` when all 12 fields already match, and performs a second `GET` after `PATCH` to confirm every template landed verbatim.
- **Scoped safety & local helpers:** Run `npm run sync:emails:dry` to inspect payload sizes offline, `npm run test:sync-emails` to run the mock-server test suite, or set `SUPABASE_ACCESS_TOKEN` (and optional `SUPABASE_PROJECT_REF`) in GitHub Actions repository settings for automated `main` syncs and local `npm run sync:emails` runs.

*(Note: Avoid running `supabase config push` against the hosted project until `supabase/config.toml` mirrors all live redirect URLs and OAuth settings.)*

### Option C: Send Email Auth Hook + Resend via `supabase_mcp` (Recommended for Full Branding)

Unlike built-in auth templates, Supabase Edge Functions can be deployed directly through `supabase_mcp` (`deploy_edge_function` with `verify_jwt: false`) and completely bypass the default shared mailer (removing both the `Supabase Auth` sender name and default footer).

- **Single-source templates:** `npm run build:emails` compiles all 6 bilingual slots (`magic_link`, `confirmation`, `email_change`, `recovery`, `invite`, `reauthentication`) from [`src/design/tokens.json`](../src/design/tokens.json) and [`emails/partials/`](../emails/partials/layout.mjs) into [`supabase/functions/send-auth-email/templates.generated.js`](../supabase/functions/send-auth-email/templates.generated.js).
- **Zero-dependency Edge Function:** [`supabase/functions/send-auth-email/`](../supabase/functions/send-auth-email/index.ts) uses Web Standard Crypto and `fetch` to verify Standard Webhooks signatures, render localized `VI | EN` HTML + plain-text emails, handle dual `email_change` confirmations, and deliver through Resend (`WattFlow <noreply@wattflow.duypham.me>`). Resend's free tier covers up to 3,000 emails/month (100/day) with custom domains and zero third-party footer branding.
- **Automated CI deploy & tests:** Run `npm run test:send-email-hook` locally to verify the mock-server test suite. Pushes to `main` touching [`supabase/functions/send-auth-email/**`](../supabase/functions/send-auth-email/index.ts), `src/design/tokens.json`, `emails/**`, or `scripts/build-emails.mjs` also trigger [`.github/workflows/deploy-send-auth-email.yml`](../.github/workflows/deploy-send-auth-email.yml).
- **One-time activation on Resend & Supabase Dashboard:**
  1. Verify DNS records (`SPF` and `DKIM`) for `wattflow.duypham.me` (or `duypham.me`) in Resend, and keep click-tracking link rewrites **off** so auth confirmation links stay intact.
  2. Open **Supabase Dashboard → Authentication → Hooks → Send Email**, choose **HTTPS**, and point the hook URL to `https://bafhczoitnzlvbqcfuju.supabase.co/functions/v1/send-auth-email`.

---

## Step 2: Enable Custom SMTP to Remove "Supabase Auth" & Default Footer

1. Set up a transactional SMTP provider (such as Resend, Postmark, or Brevo) and verify DNS records (`SPF` and `DKIM`) on `wattflow.duypham.me` (or `duypham.me`).
2. In your SMTP provider dashboard, turn **off** click-tracking link rewrites so auth URLs and tokens pass through untouched.
3. In **Supabase Dashboard → Project Settings → Authentication → SMTP Settings**, turn on **Enable Custom SMTP** and configure:
   - **Sender Name:** `WattFlow`
   - **Sender Email:** `noreply@wattflow.duypham.me`
   - **Host / Port / Auth:** enter the SMTP connection details from your email provider.
4. Trigger a test sign-in email from `https://wattflow.duypham.me` and confirm the inbox displays `From: WattFlow <noreply@wattflow.duypham.me>`, clean preheader text, the 6-digit code + Volt button, and zero third-party footer.

---

## Step 3: Reuse the WattFlow Email Signature

Two standalone adaptive signatures (`Light` & `Dark` inbox safe) live in `emails/dist/`:
- Brand support/system signature: [`emails/dist/signature.html`](../emails/dist/signature.html)
- Personal founder signature: [`emails/dist/signature-personal.html`](../emails/dist/signature-personal.html)

To install in **Gmail** or **Apple Mail**:
1. Open [`docs/design-system-preview.html`](./design-system-preview.html#signature).
2. Pick `Brand` or `Personal` and `VI` or `EN`.
3. Click **Copy Rich Signature** and paste directly into your email client's signature settings box.

---

## Step 4: Inbox Sender Avatar & BIMI Setup (`wattflow.duypham.me`)

### Why Some Mail Apps Showed the `duypham.me` Favicon

When an email comes from `noreply@wattflow.duypham.me` and the mail client checks external avatar or domain-logo sources before showing a sender icon:
1. Missing `/favicon.ico` on `wattflow.duypham.me` caused Vercel's SPA rewrite to return `index.html` (`text/html`) instead of an image, so favicon aggregators (Google Favicon V2, DuckDuckGo) returned `404`.
2. Without a Gravatar profile on `noreply@wattflow.duypham.me` or subdomain DMARC + BIMI records (`_dmarc.wattflow.duypham.me` and `default._bimi.wattflow.duypham.me`), domain enrichment falls back to the parent domain `duypham.me`.

### Hosted Brand Assets Ready on `wattflow.duypham.me`

- Multi-resolution ICO (`16x16`, `32x32`, `48x48`): `https://wattflow.duypham.me/favicon.ico`
- PNG favicons: `https://wattflow.duypham.me/favicon-96x96.png`, `https://wattflow.duypham.me/favicon-48x48.png`, `https://wattflow.duypham.me/favicon-32x32.png`
- BIMI SVG Tiny 1.2 PS logo (solid `#0C0D0F` square): `https://wattflow.duypham.me/email/wattflow-bimi.svg`
- Full-bleed `512x512` avatar for Gravatar / Apple Business Connect / OpenGraph: `https://wattflow.duypham.me/email/wattflow-avatar-512.png`

### DNS Records for `wattflow.duypham.me`

Add these `TXT` records on your DNS zone (`duypham.me`):

- `_dmarc.wattflow.duypham.me` (`TXT`): `v=DMARC1; p=quarantine; pct=100; adkim=r; aspf=r;`
- `default._bimi.wattflow.duypham.me` (`TXT`): `v=BIMI1; l=https://wattflow.duypham.me/email/wattflow-bimi.svg;`

### Per-Client Sender Avatar Behavior

- **Spark Mail:** Resolves `Local Contacts -> Gravatar (exact sender address noreply@wattflow.duypham.me) -> Domain enrichment/favicon`. Setting a Gravatar for `noreply@wattflow.duypham.me` with `wattflow-avatar-512.png` overrides parent-domain `duypham.me` fallback for all Spark users. Receiving the Gravatar verification email on `noreply@wattflow.duypham.me` requires an `MX` record on `wattflow.duypham.me` (replace the `CNAME` on `wattflow.duypham.me` with Vercel's `A` record first, then enable Cloudflare Email Routing for the subdomain or Resend Receiving). To flush cached avatars locally in Spark: open **Settings → Appearance → Show Avatars → Off**, restart Spark, then switch **Show Avatars** back **On**.
- **Fastmail / Yahoo / AOL:** Honor self-asserted BIMI (`default._bimi.wattflow.duypham.me` paired with DMARC `p=quarantine` or `p=reject`) at zero cost.
- **Apple Mail:** Uses **Apple Business Connect (Branded Mail)** or a VMC.
- **Gmail:** Requires a BIMI **CMC** or **VMC** certificate for third-party SMTP/API senders such as Resend.
