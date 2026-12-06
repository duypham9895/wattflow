# WattFlow Design System

Single-source visual, component, and transactional email specification for WattFlow (`wattflow.duypham.me`), backed by [`src/design/tokens.json`](../src/design/tokens.json).

---

## 1. Brand Identity & Mark

- **Product Name:** `WattFlow`
- **Primary Domain:** `wattflow.duypham.me` (`https://wattflow.duypham.me`)
- **Tagline (`VI | EN`):** `Lịch đạp xe & theo dõi cân nặng` | `Indoor + outdoor cycling & weight tracker`
- **Sender Identity:** `WattFlow <noreply@wattflow.duypham.me>`

### Canonical Mark (`WattFlowMark`)
- **Geometry (`512x512` viewBox):** Squircle container (`rx="112"`) in `#0C0D0F`, inset hairline border (`rx="96"`, `#252930`), upper cadence arc (`#38BDF8`), lower track arc (`#262A31`), and central Volt lightning bolt (`#D4F34A`).
- **Minimum Size & Clearspace:** Never render smaller than `28x28 px` in web UI and standalone signatures (`26x26 px` allowed in compact auth email headers); keep clearspace at least `25%` of mark width around all edges.
- **Asset Targets:**
  - Web App Header: [`src/design/WattFlowMark.tsx`](../src/design/WattFlowMark.tsx)
  - Favicon & PWA Icons: [`public/favicon.svg`](../public/favicon.svg)
  - Share Card Canvas (`1080x1920`): [`src/utils/shareCard.ts`](../src/utils/shareCard.ts)
  - Email & Signature Raster (`96x96` transparent RGBA PNG): [`public/email/wattflow-mark-96.png`](../public/email/wattflow-mark-96.png)

---

## 2. Color Tokens & WCAG Contrast

All hex values live in [`src/design/tokens.json`](../src/design/tokens.json), map directly to `:root` CSS variables in [`src/index.css`](../src/index.css), and feed the email generators via `scripts/build-emails.mjs`.

### Dark App & Transactional Email Palette (Carbon Obsidian)

| Token | Value | Role | Contrast Notes |
|---|---|---|---|
| `--bg-app` | `#0C0D0F` | App canvas & email outer backdrop | Base canvas |
| `--bg-chrome` | `rgba(12, 13, 15, 0.94)` | Sticky header & bottom tab bar | Translucent backdrop |
| `--bg-surface` | `#15171A` | Primary cards & email card container | Surface step 1 |
| `--bg-surface-subtle` | `rgba(21, 23, 26, 0.6)` | Translucent card strip background | Subtle container tint |
| `--bg-elevated` | `#1E2126` | Modals, OTP code box & inline banners | Surface step 2 |
| `--bg-hover` | `#262A31` | Fine-pointer hover & lower mark arc | Surface step 3 |
| `--rule` | `#252930` | `1px` structural hairlines | Subtle divider |
| `--rule-ui` | `#6B7585` | Input, select & focus boundaries | `3.86:1` on `#15171A` |
| `--dot-rest` | `#5B6575` | Inactive rest-day dots | Non-text indicator |
| `--text-primary` | `#F4F5F7` | Headlines, values & account email | `16.46:1` on `#15171A` |
| `--text-secondary` | `#A4ABB6` | Body copy & descriptions | `7.76:1` on `#15171A` |
| `--text-muted` | `#8C95A3` | Timestamps, labels & expiry notes | `5.94:1` on `#15171A` |
| `--accent-volt` | `#D4F34A` | Primary CTA & active tab accent | `15.48:1` with `#0C0D0F` ink |
| `--accent-volt-ink` | `#0C0D0F` | Text inside Volt buttons | Pairs with `#D4F34A` |
| `--accent-volt-border` | `rgba(212, 243, 74, 0.45)` | Active Volt card or badge outline | Highlight border |
| `--indoor` / `--indoor-text` / `--indoor-bg` | `#38BDF8` / `#7DD3FC` / `#112433` | Indoor rides, cadence arc & email links | `10.77:1` (`#7DD3FC` on card) |
| `--outdoor` / `--outdoor-text` / `--outdoor-bg` | `#34D399` / `#6EE7B7` / `#102621` | Outdoor rides & weight loss status | `>= 10.0:1` (`#6EE7B7` on card) |
| `--recovery` / `--recovery-text` / `--recovery-bg` | `#A78BFA` / `#C4B5FD` / `#1E1A2E` | Deload & recovery blocks | `>= 9.0:1` (`#C4B5FD` on card) |
| `--amber` / `--amber-text` / `--amber-bg` | `#FBBF24` / `#FDE68A` / `#292112` | Sweet Spot & caution notices | `>= 13.0:1` (`#FDE68A` on card) |
| `--danger` / `--danger-border` / `--danger-fill` | `#F87171` / `rgba(248, 113, 113, 0.62)` / `#DC2626` | Form validation & destructive actions | `6.49:1` (`#F87171` on card) |
| `--strava` / `--strava-text` | `#FC4C02` / `#FF8A50` | Strava connect/sync CTA & badge | `5.72:1` with `#0C0D0F` ink |

### Training Zone Ramp (`POWER_ZONES` / `HR_ZONES`)

| Zone | Hex | Token |
|---|---|---|
| `Z1` Recovery | `#94A3B8` | `--zone-z1` |
| `Z2` Endurance | `#38BDF8` | `--zone-z2` |
| `Z3` Tempo | `#34D399` | `--zone-z3` |
| `SS` Sweet Spot | `#FBBF24` | `--zone-ss` |
| `Z4` Threshold | `#FB923C` | `--zone-z4` |
| `Z5` VO2max | `#F87171` | `--zone-z5` |

### Adaptive Light Signature Palette (Light Inbox & Copy-Paste Safe)
Volt `#D4F34A` text cannot pass contrast on white mail backgrounds. Standalone signatures reserve `#D4F34A` strictly for the `3px` vertical accent bar and the dark squircle PNG mark, while switching text inks to high-contrast light-mode tokens:
- `light.surface`: `#FFFFFF`
- `light.inkPrimary`: `#111317` (`18.59:1` on white)
- `light.inkSecondary`: `#4B5260` (`7.85:1` on white)
- `light.link`: `#0369A1` (`5.93:1` on white)

---

## 3. Typography, Spacing & Motion

- **Font Families (max 2):**
  - Display: `ui-rounded, -apple-system, BlinkMacSystemFont, "SF Pro Rounded", "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif`
  - Body / Email: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`
  - No external font CDN calls; `.tabular-nums` replaces a third monospace font for Watts, kg, timers, and 6-digit codes.
- **Scale:** Hero `30px`, Section heading `20–22px`, Body `15px`, Meta/labels `13px`, Form inputs `max(16px, 1rem)`.
- **Spacing & Radii:** Base 4px rhythm (`4`, `8`, `12`, `16`, `20`, `24`, `32`, `40px`), radii `8px` (`sm`), `12px` (`md`), `16px` (`lg`), `20px` (`xl`), `9999px` (`pill`).
- **Motion:** Explicit property transitions (`150ms–260ms`, `cubic-bezier(0.22, 1, 0.36, 1)`), `@starting-style` modal/panel entrance, zero `transition: all`, full `prefers-reduced-motion: reduce` support.

---

## 4. Email & Signature Architecture

1. Edit shared tokens in [`src/design/tokens.json`](../src/design/tokens.json) or email layout/signature partials in [`emails/partials/`](../emails/partials/layout.mjs).
2. Run `npm run build:emails` to deterministically regenerate:
   - 6 minimal authentication templates (`460px` card, OTP-first, full-width Volt CTA) in `supabase/templates/*.html` (`magic_link`, `confirmation`, `email_change`, `recovery`, `invite`, `reauthentication`)
   - `supabase/functions/send-auth-email/templates.generated.js` single-source ESM template bundle for the Edge Function hook
   - `supabase/config.toml` with nil-safe bilingual subjects (`VI` default, `EN` when `.Data.preferred_lang == "en"`)
   - Standalone adaptive signatures in `emails/dist/signature.html` and `emails/dist/signature-personal.html`
   - Interactive workbench at [`docs/design-system-preview.html`](./design-system-preview.html)
3. Run `npm run audit` (`scripts/audit-ui-copy.mjs` + `node scripts/build-emails.mjs --check`) to enforce token parity, PNG availability, `< 12 KB` auth template budgets, single-logo hygiene, balanced Go template syntax, and copy hygiene.
