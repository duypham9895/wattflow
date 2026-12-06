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
- Hosted PNG brand mark (`https://wattflow.duypham.me/email/wattflow-mark-96.png`) and HTML `WattFlow` wordmark header
- Bilingual Go template switching (`VI` default, `EN` when `.Data.preferred_lang == "en"`)
- **Primary Volt CTA button** (`{{ .ConfirmationURL }}`) for 1-tap desktop/browser login
- **6-digit verification code box** (`{{ .Token }}`) so iPhone Home Screen users can also copy and enter the code in-app
- Reusable WattFlow email signature and clean footer with zero third-party auth branding

### Option A: Paste in Supabase Dashboard

Open **Authentication → Email Templates** and apply all 6 templates from `supabase/templates/`:

| Template Slot | HTML File | Subject Expression |
|---|---|---|
| **Magic Link** | [`supabase/templates/magic_link.html`](../supabase/templates/magic_link.html) | `{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}Your WattFlow sign-in code & link{{ else }}Mã & liên kết đăng nhập WattFlow{{ end }}{{ else }}Mã & liên kết đăng nhập WattFlow{{ end }}` |
| **Confirm signup** | [`supabase/templates/confirmation.html`](../supabase/templates/confirmation.html) | `{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}Confirm your email for WattFlow{{ else }}Xác nhận email cho WattFlow{{ end }}{{ else }}Xác nhận email cho WattFlow{{ end }}` |
| **Change Email Address** | [`supabase/templates/email_change.html`](../supabase/templates/email_change.html) | `{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}Confirm your new WattFlow email{{ else }}Xác nhận đổi email WattFlow{{ end }}{{ else }}Xác nhận đổi email WattFlow{{ end }}` |
| **Reset Password** | [`supabase/templates/recovery.html`](../supabase/templates/recovery.html) | `{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}Reset your WattFlow password{{ else }}Đặt lại mật khẩu WattFlow{{ end }}{{ else }}Đặt lại mật khẩu WattFlow{{ end }}` |
| **Invite user** | [`supabase/templates/invite.html`](../supabase/templates/invite.html) | `{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}You are invited to WattFlow{{ else }}Lời mời tham gia WattFlow{{ end }}{{ else }}Lời mời tham gia WattFlow{{ end }}` |
| **Reauthentication** | [`supabase/templates/reauthentication.html`](../supabase/templates/reauthentication.html) | `{{ if .Data }}{{ if eq (printf "%v" .Data.preferred_lang) "en" }}Your WattFlow verification code{{ else }}Mã xác minh bảo mật WattFlow{{ end }}{{ else }}Mã xác minh bảo mật WattFlow{{ end }}` |

*(Tip: Open [`docs/design-system-preview.html`](./design-system-preview.html#emails) in any browser for 1-click **Copy Go Template HTML** and **Copy Subject Expression**.)*

### Option B: Push Auth Config via Supabase CLI

[`supabase/config.toml`](../supabase/config.toml) is pre-configured with all 6 template paths and subjects. From the project root after linking your hosted project, push the config with `supabase config push`.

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
