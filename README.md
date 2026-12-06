# WattFlow (`wattflow`)

Multi-user mobile-first PWA for structured Indoor + Outdoor cycling and sustainable weight management (`VI | EN`), optimized for iPhone **Safari → Add to Home Screen** with optional Supabase Cloud Sync and Strava auto-sync.

## Features
- **Dynamic Multi-Cycle Engine**: Choose `base_cut_16w`, `cut_8w`, `cut_12w`, infinite `maintenance_4w`, or `performance_12w` (`50–100 km` Gran Fondo); adapts to gender, 3–6 training days/week, `Indoor | Outdoor | Hybrid` (with 1-bike clustering), `MyWhoosh | Zwift | Rouvy | TrainerRoad | BikeComputer`, and `RPE | HR | Power` sensor tiers.
- **Today (`Hôm nay`)**: Weekly streak (`>= 80%`), 1-tap **Swap Day** to rest days, **Rain → Indoor / Quick 30m** adaptive overrides, conditional wheel-swap reminders, checklist, fatigue scale, notes, and Season Recap card.
- **Plan (`Lộ trình`)**: Season switcher, archive, `+ New Cycle`, and 1-tap **Export Calendar (`.ics`)** with reminders.
- **Zones (`Vùng tập`)**: FTP & W/kg tracker, platform-matched Power Zones, HR Zones, and Mifflin-St Jeor Calorie & Protein targets per cycle goal.
- **Progress (`Tiến độ`)**: `Current Cycle | All-Time` weight trajectory chart, **9:16 Achievement Story Card (PNG)** generator, Strava sync, JSON export/import backup, and Offline Guest mode (`wattflow_data_v2` with automatic non-destructive migration from `wattflow_data_v1`).

## Roadmap & Milestones

- **GitHub Project v2 Roadmap (`M0–M5`):** [WattFlow Roadmap (`#2`)](https://github.com/users/duypham9895/projects/2/views/1) · [Repo Projects](https://github.com/duypham9895/wattflow/projects)
- **Visual Gantt & Issue Map:** [`docs/ROADMAP.md`](./docs/ROADMAP.md) · [Milestones](https://github.com/duypham9895/wattflow/milestones) · [Coaching Backlog (`D01–D16`)](./docs/coaching-research/BACKLOG.md)

## Local Development

```bash
npm install
npm run dev
```

Verify TypeScript, UI/copy & email audits, and production PWA bundle:

```bash
npm run build:emails
npm run audit
npm run typecheck
npm run build
```

## Design System & Branded Auth Emails

- **Tokens & Spec:** [`src/design/tokens.json`](./src/design/tokens.json) and [`docs/DESIGN-SYSTEM.md`](./docs/DESIGN-SYSTEM.md)
- **Interactive Preview & Copy Workbench:** [`docs/design-system-preview.html`](./docs/design-system-preview.html)
- **Auth Templates (`Magic Link`, `Confirm signup`, `Email change`, `Recovery`, `Invite`, `Reauthentication`):** [`supabase/templates/`](./supabase/templates/) & [`supabase/config.toml`](./supabase/config.toml)
- **Reusable Email Signatures (`Brand` & `Personal`):** [`emails/dist/signature.html`](./emails/dist/signature.html) & [`emails/dist/signature-personal.html`](./emails/dist/signature-personal.html)
- **Supabase Dashboard & Custom SMTP Guide:** [`docs/SUPABASE-EMAIL-SETUP.md`](./docs/SUPABASE-EMAIL-SETUP.md)

## 4-Step Cloud & Vercel Deployment

1. **Supabase Database & RLS**
   - Create a Supabase project, open **SQL Editor**, and run [`supabase/schema.sql`](./supabase/schema.sql).
   - This creates `profiles`, `cycles`, `workout_logs`, `weight_logs`, `ftp_logs`, and server-locked `strava_connections` with `ENABLE ROW LEVEL SECURITY` (`auth.uid() = user_id`).

2. **Google Auth & Magic Link**
   - In Google Cloud Console (**APIs & Services → Credentials**), create a Web OAuth client with Authorized redirect URI `https://<project-ref>.supabase.co/auth/v1/callback` and Authorized JavaScript origin `https://wattflow.duypham.me`.
   - In Supabase **Authentication → Providers**, enable **Email** (Magic Link) and **Google** OAuth.
   - In Supabase **Authentication → URL Configuration**, set **Site URL** to `https://wattflow.duypham.me` and add `https://wattflow.duypham.me/**`, `https://wattflow-hazel.vercel.app/**`, and `http://localhost:5173/**` to **Redirect URLs**.

3. **Strava API Application**
   - Visit [https://www.strava.com/settings/api](https://www.strava.com/settings/api) and create an app.
   - **Important:** For **Authorization Callback Domain**, enter ONLY the bare hostname without `https://` or paths (for example `wattflow.duypham.me`).
   - Copy **Client ID** and **Client Secret** for Step 4.

4. **Vercel Environment Variables, Custom Domain & Deploy**
   - Import the repo on [vercel.com](https://vercel.com) (Vite preset, `npm run build`, output `dist`) and add all variables from [`.env.example`](./.env.example):
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_ANON_KEY`
     - `SUPABASE_SERVICE_ROLE_KEY`
     - `STRAVA_CLIENT_ID`
     - `STRAVA_CLIENT_SECRET`
     - `STRAVA_STATE_SECRET` (random >= 32 chars)
     - `APP_BASE_URL` (e.g. `https://wattflow.duypham.me`)
   - In Vercel **Settings → Domains**, attach `wattflow.duypham.me`, and add a Cloudflare DNS `CNAME` record (`wattflow` → `cname.vercel-dns.com`, DNS only / grey cloud) on `duypham.me`.
   - Deploy. On iPhone Safari, open `https://wattflow.duypham.me` → tap **Share** → **Add to Home Screen** (`Thêm vào Màn hình chính`).
