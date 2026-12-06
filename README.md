# WattFlow (`wattflow`)

Mobile-first iOS PWA for tracking a 16-week Indoor + Outdoor cycling plan and sustainable weight loss, with instant Vietnamese (`VI`) and English (`EN`) switching and offline support.

## Features
- **Today (`Hôm nay`)**: Auto-detects current date in `Asia/Ho_Chi_Minh`, 7-day status strip, beginner-friendly MyWhoosh ERG & Magene C606 V2 pacing guidance, conditional Sunday/Wednesday wheel-swap reminders, interactive pre-ride checklist, fatigue rating (1–5), and notes.
- **Plan (`Lộ trình`)**: Full 16-week schedule grouped by 4 phases (Base, Aerobic Build, Power & VO2max, Consolidate) with deload and FTP test milestones.
- **Zones (`Vùng tập`)**: FTP & W/kg tracker, 6 Power Zones matched to MyWhoosh folders, 5 HR Zones by editable Max HR, and Mifflin-St Jeor daily calorie + protein targets.
- **Progress (`Tiến độ`)**: Recharts weight trajectory chart vs. ideal straight goal line, KPI cards, profile settings, and JSON export/import backup (`wattflow_data_v1` in `localStorage`).

## Local Development

```bash
npm install
npm run dev
```

Build production PWA bundle (`dist/` with Service Worker & Web Manifest):

```bash
npm run build
npm run preview
```

## Deploy for Free on Vercel

1. Push the `wattflow` directory to a private GitHub repository (or install Vercel CLI: `npm i -g vercel`).
2. With GitHub: import the repo at [vercel.com](https://vercel.com), keep Framework Preset as **Vite**, Build Command `npm run build`, Output Directory `dist`, and deploy.
3. With CLI:
   ```bash
   vercel --prod
   ```
Vercel serves over HTTPS automatically, which is required for iPhone Safari PWA installation and offline caching.

## Host on a Personal VPS (Nginx + HTTPS)

> iOS Safari requires **HTTPS** to register the Service Worker and enable full offline PWA mode.

1. Build locally or on the server:
   ```bash
   npm ci && npm run build
   ```
2. Copy `dist/` to your server (for example `/var/www/wattflow`).
3. Configure Nginx with TLS (Let's Encrypt / Certbot) and SPA fallback:
   ```nginx
   server {
       listen 443 ssl http2;
       server_name wattflow.yourdomain.com;

       root /var/www/wattflow;
       index index.html;

       location = /sw.js {
           add_header Cache-Control "no-cache";
       }

       location / {
           try_files $uri $uri/ /index.html;
       }
   }
   ```

## Install on iPhone (Safari)

1. Open your deployed HTTPS URL in **Safari** on iPhone.
2. Tap the **Share** button (square with upward arrow) in Safari's toolbar.
3. Scroll down and tap **Add to Home Screen** (`Thêm vào Màn hình chính`), confirm name **WattFlow**, then tap **Add** (`Thêm`).
4. Launch **WattFlow** from your Home Screen for full-screen standalone mode and offline access.
