# WattFlow Changelog (VI | EN)

Quy chuẩn bắt buộc cho mọi lần nâng cấp, sửa UI/UX hoặc refactor: [docs/CHANGELOG-RULE.md](./docs/CHANGELOG-RULE.md).
Mandatory standard for every feature update, UI/UX polish, or refactor: [docs/CHANGELOG-RULE.md](./docs/CHANGELOG-RULE.md).

## 2026-12-06 · PR #4 (`babae3a`): Anti-AI UI, Anti-AI Writing & UX Đạp Xe / Cycling UX Polish

- **Tiếng Việt:** Áp dụng hệ thống thị giác Carbon Graphite (`H1–H7`), chuẩn hoá câu chữ (`A1–A5`) kèm `npm run audit`, bổ sung đồng hồ bấm giờ `SessionTimer` (Wake Lock), bộ lọc Lộ trình, thanh phổ 6 vùng Watt + thu gọn form FTP, tách sub-tab `Tiến độ | Cài đặt` kèm nhịp cân 14 ngày & ngày chạm đích, và sửa lỗi bảo vệ log hoán đổi cùng khôi phục `fatigue`.
- **English:** Applied Carbon Graphite visual hierarchy (`H1–H7`), concise `VI | EN` copy (`A1–A5`) enforced via `npm run audit`, live `SessionTimer` with Screen Wake Lock, Plan quick filters, 6-Zone Power Spectrum Bar + collapsible FTP form, `Progress | Settings` sub-tabs with 14-day weight pace & projected goal date, and swap/hydration reliability fixes.
- **Đối chiếu Before & After / Full Visual Comparison (9 màn hình / 9 screens):** [docs/changelog/2026-12-06-anti-ai-ui-writing-ux-polish.md](./docs/changelog/2026-12-06-anti-ai-ui-writing-ux-polish.md)

## 2026-12-06 · PR #3 (`9f3b3a9`): Production Custom Domain `wattflow.duypham.me`

- **Tiếng Việt:** Kết nối tên miền chính thức `https://wattflow.duypham.me` trên Vercel và đồng bộ cấu hình Auth Redirect URL trên Supabase.
- **English:** Bound custom production domain `https://wattflow.duypham.me` on Vercel and configured Supabase Auth redirect URLs.

## 2026-12-06 · PR #2 (`d31ad5f`): Multi-User Cloud PWA, Supabase RLS & Strava Sync

- **Tiếng Việt:** Chuyển từ lịch 16 tuần tĩnh sang bộ sinh chu kỳ động 4 loại (`base_cut_16w`, `cut_8w/12w`, `maintenance_4w`, `performance_12w`), gắn Supabase Auth + PostgreSQL RLS 6 bảng, auto-seed hồ sơ và Vercel Serverless Strava OAuth2 auto-sync.
- **English:** Upgraded from a static 16-week schedule to the dynamic 4-season cycle generator, added Supabase Auth + 6-table PostgreSQL RLS, user auto-bootstrap, and Vercel Serverless Strava OAuth2 sync.

## 2026-12-06 · PR #1 (`2451adc`): Khởi tạo WattFlow PWA / Initial WattFlow PWA

- **Tiếng Việt:** Xây dựng ứng dụng PWA song ngữ Việt-Anh đầu tiên với 4 tab theo dõi tập luyện, vùng Watt/HR, dinh dưỡng và biểu đồ cân nặng.
- **English:** Built the initial bilingual `VI | EN` offline-capable PWA with 4 tabs covering daily rides, schedule, Power/HR zones, nutrition, and weight charts.
