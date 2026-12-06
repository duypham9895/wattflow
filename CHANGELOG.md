# WattFlow Changelog (VI | EN)

Quy chuẩn bắt buộc cho mọi lần nâng cấp, sửa UI/UX hoặc refactor: [docs/CHANGELOG-RULE.md](./docs/CHANGELOG-RULE.md).
Mandatory standard for every feature update, UI/UX polish, or refactor: [docs/CHANGELOG-RULE.md](./docs/CHANGELOG-RULE.md).

## 2026-12-06 · PR #12 (`feat/instant-boot-url-routing`): Instant-On SWR Cache, URL Routing, Persistent Timer & Code Splitting

- **Tiếng Việt:** Loại bỏ màn hình chờ khi mở khoá máy và rút gọn gói tải đầu từ `296,81 kB` xuống `49,93 kB` gzip (`index-*.js`): thêm bộ đệm `SWR` vẽ ngay từ `localStorage` kèm chấm `syncing` trên Header, điều hướng URL thật (`/today`, `/plan`, `/zones`, `/progress`, `/progress/settings`) kèm khôi phục vị trí trên iOS PWA từ `/`, giữ tab sống khi chuyển màn hình, lưu mốc đồng hồ `SessionTimer` qua reload và xin lại `Wake Lock`, nhúng app-shell tối tĩnh vào `index.html`, tách `recharts` sang chunk tải lười, và gộp `api/bootstrap.ts` còn 1 chặng đọc song song cho user cũ.
- **English:** Eliminated wake-up reload stalls and cut initial entry JS from `296.81 kB` to `49.93 kB` gzip (`index-*.js`): added cache-first `SWR` rendering with silent `syncing` header indicator, clean History API routes (`/today`, `/plan`, `/zones`, `/progress`, `/progress/settings`) with same-day iOS PWA state restore from `/`, keep-alive tabs, reload-proof `SessionTimer` with `Wake Lock` re-acquire, pre-JS dark app-shell HTML, `React.lazy` + `manualChunks` isolating `recharts`, and a single-hop parallel fast path in `api/bootstrap.ts`.
- **Đối chiếu Before & After / Full Visual Comparison (4 màn hình / 4 screens):** [docs/changelog/2026-12-06-instant-boot-url-routing.md](./docs/changelog/2026-12-06-instant-boot-url-routing.md)

## 2026-12-06 · PR #14 (`feat/design-system-email-templates`): Hệ Thống Thiết Kế & Mẫu Email Đăng Nhập WattFlow / WattFlow Design System & Branded Auth Emails

- **Tiếng Việt:** Chuẩn hoá toàn bộ token màu, kiểu chữ và biểu tượng `WattFlowMark` tại [tokens.json](./src/design/tokens.json) cho ứng dụng, PNG thẻ chia sẻ 9:16 và tài sản email; thiết kế trọn bộ 6 mẫu thư xác thực Supabase (`magic_link`, `confirmation`, `email_change`, `recovery`, `invite`, `reauthentication`) kèm nút Volt `#D4F34A`, khung mã OTP 6 số `{{ .Token }}` cho Màn hình chính iPhone và chuyển ngữ `VI | EN` theo `preferred_lang`; bổ sung chữ ký email tái dùng thích ứng nền sáng/tối ([signature.html](./emails/dist/signature.html)), trang xem trước tương tác [design-system-preview.html](./docs/design-system-preview.html), hướng dẫn cấu hình [SUPABASE-EMAIL-SETUP.md](./docs/SUPABASE-EMAIL-SETUP.md) và kiểm tra khớp token trong `npm run audit` / CI.
- **English:** Unified WattFlow design tokens, typography, and the canonical `WattFlowMark` across the web app, 9:16 Share Card canvas, and email PNG assets via [tokens.json](./src/design/tokens.json); built all 6 branded Supabase Auth templates (`magic_link`, `confirmation`, `email_change`, `recovery`, `invite`, `reauthentication`) featuring the `#D4F34A` Volt CTA, 6-digit `{{ .Token }}` OTP box for the iOS Home Screen flow, and nil-safe `VI | EN` switching; added adaptive light/dark reusable email signatures ([signature.html](./emails/dist/signature.html)), the interactive [design-system-preview.html](./docs/design-system-preview.html) workbench, [SUPABASE-EMAIL-SETUP.md](./docs/SUPABASE-EMAIL-SETUP.md), and automated token-parity/email audits in CI.
- **Đối chiếu Before & After / Full Visual Comparison (4 bộ ảnh / 4 composites):** [docs/changelog/2026-12-06-design-system-email-templates.md](./docs/changelog/2026-12-06-design-system-email-templates.md)

## 2026-12-06 · PR #13 (`feat/profile-plan-engine-v1`): Tinh gọn Hồ sơ, Phân vùng Đa mốc & Nâng cấp Engine Lịch tập / Profile Cleanup, Multi-Anchor Zones & Plan Engine Upgrade

- **Tiếng Việt:** Dọn sạch các trường trùng/thừa ở Cài đặt & Onboarding (`Ngôn ngữ`, `Max HR`, `App Indoor` khi chỉ đạp ngoài trời, ô `Tên xe`); gom cấu hình `LTHR / HR nghỉ / Max HR` và `Indoor FTP` sang `Vùng tập` theo thứ tự ưu tiên `%LTHR (Coggan) > %HRR (Karvonen) > Tanaka`; sửa 3 lỗi nặng ở `cycleGenerator` (mất bài chất lượng ngoài trời, xếp `Ramp Test` cho hồ sơ `HR`/`RPE`, nhánh tắt gom cụm trùng hệt bật gom cụm); nối thêm trần thời lượng ngày thường/cuối tuần, tải nền 4 tuần, nhịp xả tải `3:1 / 2:1`, `NEAT`, và chốt an toàn REDs (`<= 0.7% BW/tuần`).
- **English:** Cleaned duplicate/unused inputs across Settings and Onboarding (`Language`, `Max HR`, hidden `Indoor App` in outdoor-only mode, removed dead `bikeInfo`); consolidated `LTHR / Resting HR / Max HR` and optional `Indoor FTP` into `ZonesTab` (`%LTHR Coggan > %HRR Karvonen > Tanaka`); fixed three `cycleGenerator` bugs (dropped outdoor intensity workouts, power `Ramp Test` assigned to `HR`/`RPE` athletes, non-clustered hybrid days matching clustered output); wired weekday/weekend time caps, baseline volume, `3:1 / 2:1` deload cadence, `NEAT` nutrition scaling, and a `<= 0.7% BW/wk` REDs deficit cap.
- **Đối chiếu Before & After / Full Visual Comparison (4 màn hình / 4 screens):** [docs/changelog/2026-12-06-profile-plan-engine-v1.md](./docs/changelog/2026-12-06-profile-plan-engine-v1.md)

## 2026-12-06 · PR #11 (`fix/ios-pwa-auth-flow`): Sửa Lưu Phiên iOS Home Screen, Đăng Nhập OTP 6 Số & Đồng Bộ Strava / iOS Home Screen Auth, 6-Digit Email OTP & Strava Foreground Re-Sync

- **Tiếng Việt:** Thêm `isUntouchedDefaultState()` tự dọn cache rỗng tồn đọng trên iOS Home Screen (giữ nguyên dữ liệu Guest/onboard), chuyển đăng nhập email sang mã OTP 6 số ngay trong app (`verifyOtp` + `autoComplete="one-time-code"`) để không bị văng ra Safari, thêm hướng dẫn iPhone Safari ([platform.ts](./src/utils/platform.ts)), bổ sung tái đồng bộ ngầm khi quay lại app qua `visibilitychange`, và sửa kẹt nút Strava `stravaBusy` khi đóng `SFSafariViewController`.
- **English:** Added `isUntouchedDefaultState()` self-healing for previously polluted iOS Home Screen storage (preserving real guest and onboarded local users), upgraded email sign-in to an in-app 6-digit OTP verification flow (`verifyOtp` + `autoComplete="one-time-code"`), added iOS Safari Home Screen guidance ([platform.ts](./src/utils/platform.ts)), added silent `visibilitychange` foreground re-bootstrap, and fixed `stravaBusy` button freeze after closing `SFSafariViewController`.
- **Đối chiếu Before & After / Full Visual Comparison (3 màn hình / 3 screens):** [docs/changelog/2026-12-06-ios-pwa-auth-flow.md](./docs/changelog/2026-12-06-ios-pwa-auth-flow.md)

## 2026-12-06 · PR #10 (`fix/multi-cycle-clarity-and-dedupe`): Dọn Trùng Mùa 1 & Làm Rõ Lộ Trình Đa Chu Kỳ / Season 1 Dedupe & Multi-Cycle UX Clarity

- **Tiếng Việt:** Tự dọn an toàn các bản sao Mùa 1 rỗng trên máy chủ (`api/bootstrap.ts`), khoá quy tắc chỉ một chu kỳ `Đang chạy` khi tạo mùa mới kèm kiểm lỗi trước khi ghi, biến tên mùa ở tab Hôm nay thành nút mở Lộ trình giữ nguyên nút Chính không bị che, thêm dòng ngày tháng và mục tiêu cân nặng ở danh sách mùa, thêm khối hướng dẫn cuối tuần 16 / chế độ tự lặp 4 tuần, cảnh báo giữ dữ liệu và vá submit `maintenance_4w` trong modal tạo chu kỳ, cùng nhãn `Lặp 4 tuần` ở Onboarding.
- **English:** Added safe zero-data-loss deduplication for empty Season 1 auto-seed clones (`api/bootstrap.ts`), enforced the single-active-cycle invariant with pre-insert error checks in `createNewCycle()`, linked Today's season label to Plan without clipping the primary CTA, added season date/weight metadata, post-Week-16 / repeating-loop guidance, early-close history warnings and `maintenance_4w` submit hardening in `NewCycleModal`, and localized Onboarding Step 3 loop badges.
- **Đối chiếu Before & After / Full Visual Comparison (5 màn hình / 5 screens):** [docs/changelog/2026-12-06-multi-cycle-clarity-and-dedupe.md](./docs/changelog/2026-12-06-multi-cycle-clarity-and-dedupe.md)

## 2026-12-06 · PR #8 (`fix/css-border-audit`): Fix Viền T2 & Audit Toàn Bộ CSS / T2 Border Clipping Fix & Full CSS Audit

- **Tiếng Việt:** Sửa dứt điểm lỗi cắt viền trái nút `T2 7` (chuyển từ `ring-1` sang `border` 1px kèm đệm scrollport 4px) và khử vệt cong góc ở thẻ bài tập; bọc chuẩn `@layer base / utilities / components` cho Tailwind v4, nâng tương phản `--rule-ui` (`#6B7585`) và `--text-muted` (`#8C95A3`), chặn lem viền `divide-y` ở `PlanTab` / `NewCycleModal`, bỏ `100vw`, giữ hàng 7 ngày thẳng một dòng và bổ sung rào kiểm CSS trong `npm run audit`.
- **English:** Fixed left-edge border clipping on selected `T2 7` (`ring-1` replaced with inside `1px` `border` and `4px` scrollport clearance) and removed the curved `border-l-[3px]` corner artifact on workout cards; wrapped Tailwind v4 layers cleanly (`@layer base`), raised `--rule-ui` (`#6B7585`) and `--text-muted` (`#8C95A3`) contrast to pass WCAG 2.2 across all surfaces, isolated `divide-y` left borders in `PlanTab` / `NewCycleModal`, removed `100vw`, kept weekly-day strips single-row, and added CSS regression guards to `npm run audit`.
- **Đối chiếu Before & After / Full Visual Comparison (5 màn hình / 5 screens):** [docs/changelog/2026-12-06-css-border-audit.md](./docs/changelog/2026-12-06-css-border-audit.md)

## 2026-12-06 · PR #7 (`6a6a953`): Chặn lỗi Google Sign-In & Gia cố luồng OAuth / Google Sign-In Guard & OAuth Flow Hardening

- **Tiếng Việt:** Xác định lỗi gốc do Supabase `bafhczoitnzlvbqcfuju` chưa bật Google provider (`external.google: false`) và vá triệt để phía ứng dụng: thêm kiểm tra trước `/auth/v1/settings` (ẩn nút khi tắt, chặn chuyển trang lỗi `400`), bỏ kẹt `loading` khi bấm Back/đóng sheet iOS PWA (`pageshow`, `visibilitychange`, fallback `12s`), sửa nhãn email và thay icon đám mây bằng Google SVG kèm vạch `hoặc` (`13px`), đọc/xoá lỗi callback `?error=`/`#error=`, hợp nhất `bootstrapCloudUser` 1 luồng kèm dọn sạch `localStorage` khi đăng xuất, và chuẩn hoá `upsert` idempotent ở `api/bootstrap.ts`.
- **English:** Identified root cause as disabled Google OAuth (`external.google: false`) on Supabase project `bafhczoitnzlvbqcfuju` and hardened the client/API stack: added `/auth/v1/settings` preflight (auto-hides disabled provider, blocks HTTP `400` navigation), fixed `busyAction` freeze across Back/`SFSafariViewController` return (`pageshow`, gated `visibilitychange`, `12s` fallback), fixed orphaned leading label and added 4-color Google `G` SVG + `13px` `or` divider, surfaced/stripped URL auth callback errors, consolidated single-flight `/api/bootstrap` with clean `signOutCloud()` storage reset, and made `api/bootstrap.ts` upserts idempotent with full error checks.
- **Đối chiếu Before & After / Full Visual Comparison (3 màn hình / 3 screens):** [docs/changelog/2026-12-06-google-signin-auth-flow.md](./docs/changelog/2026-12-06-google-signin-auth-flow.md)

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
