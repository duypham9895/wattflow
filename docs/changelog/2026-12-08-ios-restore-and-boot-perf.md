# 2026-12-08: Khôi Phục Route iOS PWA, Tách Gói Ngôn Ngữ, Gọn Precache & Vá JWT Khi Mở Máy / iOS PWA Route Restore, Split i18n Boot Chunks, Trimmed Precache & Wake JWT Recovery

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`27b16a6` (`origin/main`, Trước nâng cấp)** và **`fix/instant-boot-ios-restore-perf` (Sau nâng cấp)** trên khung di động `390×844 @ 2x` (0 lỗi console/runtime) với cùng dữ liệu khách đã kích hoạt (`nam`, `175 cm`, `FTP 220 W`, `Indoor FTP 215 W`, chu kỳ `Xây Sức Bền 12 Tuần`). Đợt sửa này khắc phục 4 điểm nghẽn tồn đọng sau đợt tách trang chủ MPA và thêm các bài tính năng gần đây, không thay đổi schema DB hay thêm Serverless Function.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt các nhóm nâng cấp

| Hạng mục | Trước (`27b16a6`) | Sau (`fix/instant-boot-ios-restore-perf`) | Tệp chính |
|---|---|---|---|
| Khôi phục vị trí iOS PWA & `/` | `manifest.start_url` trỏ `/today` và `index.html` chuyển hướng người cũ sang `/today`, bỏ qua logic khôi phục trên `/app`; `router.ts` chỉ bắt `?strava=` | Đổi `manifest.start_url` và chuyển hướng trong `index.html` sang `/app` để `resolveInitialRoute` khôi phục màn đang xem (TTL 6 giờ cùng ngày) hoặc ngày có đồng hồ đang chạy; hỗ trợ cả `?strava=`, `?intervals=`, `?wahoo=`, `?garmin=` và giữ nguyên tham số khi `/app` chuẩn hoá URL | [vite.config.ts](../../vite.config.ts), [index.html](../../index.html), [router.ts](../../src/lib/router.ts), [App.tsx](../../src/App.tsx) |
| Tách từ điển `vi` / `en` khỏi gói đầu | `LanguageContext.tsx` và `useWattFlowStore.tsx` import tĩnh cả `vi.ts` và `en.ts`, đẩy gói khởi đầu `app-*.js` lên **`325,65 kB` (`100,21 kB` gzip)** | Chỉ tải động đúng một ngôn ngữ đang chọn trước khi mount React (`loadLocaleDictionary` có cache và chống race `reqIdRef`); gói `app-*.js` giảm xuống **`231,79 kB` (`66,75 kB` gzip)** (`-33,4%`), tách riêng `i18n-vi` (`52,01 kB` / `18,11 kB` gz) và `i18n-en` (`43,55 kB` / `16,56 kB` gz) | [LanguageContext.tsx](../../src/i18n/LanguageContext.tsx), [main.tsx](../../src/main.tsx), [App.tsx](../../src/App.tsx), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx), [vite.config.ts](../../vite.config.ts) |
| Gọn Workbox Precache | `sw.js` tải trước **`33` mục (`1.843,93 KiB`)**, lặp `favicon.ico` 2 lần và ép tải sẵn `charts-vendor` (`407,19 kB`), `fit-parser` (`296,46 kB`), `ProgressTab`, `WorkoutLibraryView` và `index.html` | Loại `ico` trùng lặp và các chunk nặng tải theo nhu cầu khỏi `precacheAndRoute`, giảm còn **`28` mục (`886,21 KiB`)** (`-51,9%`); bổ sung `runtimeCaching` (`CacheFirst`, `wattflow-lazy-assets`) lưu vĩnh viễn chunk JS/CSS ngay lần mở đầu | [vite.config.ts](../../vite.config.ts) |
| Làm mới JWT khi mở máy | `handleVisibilityChange` dùng thẳng `sessionRef.current.access_token` dù token đã quá hạn sau >1 giờ khoá máy, dễ vấp `401` âm thầm khi sync nền | Kiểm tra ngưỡng 60 giây trước `expires_at` để lấy phiên mới qua `getSession()`, kèm 1 lần tự thử lại ở `bootstrapCloudUser` khi máy chủ trả HTTP `401` | [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx) |

### Đối chiếu từng màn hình

#### 1. Mở lại ứng dụng từ `start_url` sau khi đang duyệt Thư viện (`/plan/library`)

![Before vs After iOS PWA Relaunch Restore](./assets/2026-12-08/ba-01-ios-pwa-relaunch-restore.png)

- **Bản trước (`27b16a6`, trái):** Do `start_url` là `/today`, khi người dùng vừa xem `/plan/library` rồi mở lại app từ Màn hình chính, app rơi thẳng về `/today` (`Tuần 1 / 12`, `Thứ 3 · 08/12/2026`, `Endurance Z2 Đều chân`), thanh đáy sáng `Hôm nay` và mất ngữ cảnh đang duyệt bài tập.
- **Bản mới (`fix/instant-boot-ios-restore-perf`, phải):** `start_url` trỏ `/app` đi qua `resolveInitialRoute`, khôi phục chính xác `/plan/library` (`Thư viện Bài tập WattFlow`, `72 bài tập phù hợp`, thẻ `Xoay chân xả mỏi 30p`, `Mượt vòng đạp 35p`) với thanh đáy giữ nguyên tab `Lộ trình`.
- **Ghi chú khung chụp:** Trên khung `390px`, dải nút lọc nhóm bài (`Tất cả nhóm`, `Hồi phục`, `Nền Z2`, `Tempo Z3`) cuộn ngang tự nhiên nên nút `Tempo Z3` chạm mép phải vùng cuộn; bên bản trước, hàng nút `Indoor kín (-5%)` / `Nóng ẩm (-8%)` chạm mép trên thanh đáy ở vị trí cuộn đầu trang.

#### 2. Người dùng cũ mở gốc `/` khi đồng hồ `SessionTimer` đang chạy ở ngày `w1-d1`

![Before vs After Returning Root Timer Restore](./assets/2026-12-08/ba-02-returning-root-timer-restore.png)

- **Bản trước (`27b16a6`, trái):** Người dùng cũ mở `/` bị `index.html` đẩy sang `/today`, hiển thị ngày hôm nay (`08/12`, `Endurance Z2 Đều chân`) cùng nút đồng hồ thu gọn **`Bấm giờ buổi tập · 50 phút`** ngay trên nút `Hoàn thành buổi tập`, mất buổi đang bấm giờ ở ngày `07/12`.
- **Bản mới (`fix/instant-boot-ios-restore-perf`, phải):** `index.html` chuyển hướng sang `/app` giúp `WattFlowActiveShell` ưu tiên đồng hồ đang chạy, mở đúng `/today?day=w1-d1` (`Ramp Test`) với toàn bộ khối **`Đã đạp`** mở sẵn (`00:13`, `Mục tiêu: 30:00`, thanh tiến trình, `Nhịp hiện tại (1/14): Khởi động kỹ`, `Còn lại: 09:47`, hai nút `Tạm dừng` / `Đặt lại` trên `Hoàn thành buổi tập`).
- **Ghi chú khung chụp:** Hai khung được cuộn độc lập để đặt khối `SessionTimer` (`Bấm giờ buổi tập` bên trái và `Đã đạp` bên phải) vào đúng vùng nhìn thấy phía trên thanh điều hướng dưới cùng; mép trên nút `Tải .ZWO` bên phải nằm sát dưới thanh tiêu đề dính khi cuộn.

### Cải tiến nền & Kiểm chứng

- **Không thêm độ trễ khi truy cập liên kết tường minh:** Mở thẳng `/today` vẫn giữ `isRootBare: false` nên các liên kết/bookmark tới `/today` không bị trạng thái lưu cũ kéo đi tab khác.
- **Mở rộng kiểm thử tự động:** Bổ sung kiểm tra `parseRouteFromUrl` (`/app`, `/today`, 4 provider callback `strava|intervals|wahoo|garmin`) và `resolveInitialRoute` trong [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs); thêm kịch bản `E2E-9` trên `390×844` và `1280×800` trong [test-e2e-playwright.py](../../scripts/test-e2e-playwright.py) kiểm tra khôi phục `/plan/library` từ `/app`, ưu tiên đồng hồ đang chạy khi vào `/app`, giữ `/today` khi mở tường minh và đổi ngôn ngữ động `VI <-> EN`.
- **Kết quả kiểm tra trước khi tạo PR:** Đạt toàn bộ `npm run audit` (`42` tệp nguồn, `8` tệp email), `test:send-email-hook` (`12` nhóm), `test:sync-emails` (`8` nhóm), `test:engine`, `test:scenarios` (`S1–S10`), `test:connectors`, `npm run typecheck`, `tsc -p tsconfig.api.json --noEmit`, `npm run build` và `npm run test:e2e` (`E2E-1..E2E-9`, 0 lỗi console/page, 0 tràn ngang, 0 nút dưới `44px`). Kiểm định ảnh Before/After do subagent cùng họ model thực hiện *(same vendor, same priors, no external verifier ran)*.
- **Chưa xác minh được trên hạ tầng live:** Ghép vùng (region) giữa Vercel Function và Supabase trên cloud chưa kiểm tra trực tiếp được do phiên xác thực MCP `vercel` và `supabase` trên máy hiện đã hết hạn token.

---

## English {#english}

Visual and functional comparison between **`27b16a6` (`origin/main`, Before)** and **`fix/instant-boot-ios-restore-perf` (After)** captured on a `390×844 @ 2x` mobile viewport with identical onboarded guest fixtures (`male`, `175 cm`, `220 W FTP`, `215 W Indoor FTP`, `12-Week Endurance Build`) and zero console or runtime errors. This update fixes four boot and session-restore bottlenecks without modifying database schemas or adding Serverless Functions.

### Summary Comparison

| Area | Before (`27b16a6`) | After (`fix/instant-boot-ios-restore-perf`) | Key Files |
|---|---|---|---|
| iOS PWA & `/` Route Restore | `manifest.start_url` and `index.html` returning-user redirects pointed to `/today`, bypassing `resolveInitialRoute` restore on `/app`; `router.ts` checked `?strava=` only | Updated `manifest.start_url` and `index.html` redirects to `/app` so `resolveInitialRoute` restores same-day UI routes (6h TTL) and running timers; extended callback parsing to `strava`, `intervals`, `wahoo`, and `garmin` while preserving query params before store consumption | [vite.config.ts](../../vite.config.ts), [index.html](../../index.html), [router.ts](../../src/lib/router.ts), [App.tsx](../../src/App.tsx) |
| Split Locale Dictionaries | `LanguageContext.tsx` and `useWattFlowStore.tsx` statically imported both `vi.ts` and `en.ts`, bloating entry `app-*.js` to **`325.65 kB` (`100.21 kB` gzip)** | Dynamically loads only the active locale before mounting React (`loadLocaleDictionary` with module cache and `reqIdRef` race guard); shrinks `app-*.js` to **`231.79 kB` (`66.75 kB` gzip)** (`-33.4%`) and splits `i18n-vi` (`52.01 kB` / `18.11 kB` gz) and `i18n-en` (`43.55 kB` / `16.56 kB` gz) | [LanguageContext.tsx](../../src/i18n/LanguageContext.tsx), [main.tsx](../../src/main.tsx), [App.tsx](../../src/App.tsx), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx), [vite.config.ts](../../vite.config.ts) |
| Trimmed Workbox Precache | `sw.js` precached **`33` entries (`1,843.93 KiB`)**, duplicated `favicon.ico`, and eagerly cached `charts-vendor` (`407.19 kB`), `fit-parser` (`296.46 kB`), `ProgressTab`, `WorkoutLibraryView`, and `index.html` | Deduplicated `favicon.ico` and excluded heavy on-demand chunks from `precacheAndRoute`, dropping precache to **`28` entries (`886.21 KiB`)** (`-51.9%`); added `CacheFirst` `runtimeCaching` (`wattflow-lazy-assets`) for `/assets/*.{js,css}` | [vite.config.ts](../../vite.config.ts) |
| Stale-JWT Wake Recovery | `handleVisibilityChange` sent `sessionRef.current.access_token` without expiry checks after >1h sleep, risking silent `401` background sync errors | Refreshes stale tokens via `getSession()` within 60s of `expires_at` and performs one guarded retry in `bootstrapCloudUser` if `/api/bootstrap` returns HTTP `401` | [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx) |

### Screen-by-Screen Changes

1. **PWA `start_url` Relaunch After Browsing `/plan/library` (`ba-01-ios-pwa-relaunch-restore.png`):** Before (`27b16a6`, left) points `start_url` to `/today`, dropping the rider back onto Today (`Tuần 1 / 12`, `Thứ 3 · 08/12/2026`, `Endurance Z2 Đều chân`) with `Hôm nay` active. After (`fix/instant-boot-ios-restore-perf`, right) routes `start_url` through `/app`, restoring `/plan/library` (`Thư viện Bài tập WattFlow`, `72 bài tập phù hợp`, `Xoay chân xả mỏi 30p`, `Mượt vòng đạp 35p`) with `Lộ trình` active in the bottom bar. *Frame note:* In the right pane, `Tempo Z3` reaches the right boundary of the horizontally scrollable category chip row while keeping `44px` height; in the left pane, the bottom climate row sits flush against the bottom nav bar at scroll top.
2. **Returning Rider Opening `/` With Active `SessionTimer` on `w1-d1` (`ba-02-returning-root-timer-restore.png`):** Before (`27b16a6`, left) forwards `/` to `/today`, losing day `w1-d1` (`07/12`) and showing today (`08/12`) with the collapsed **`Bấm giờ buổi tập · 50 phút`** trigger above `Hoàn thành buổi tập`. After (`fix/instant-boot-ios-restore-perf`, right) forwards `/` to `/app`, prioritizes the active timer, opens `/today?day=w1-d1` (`Ramp Test`), and displays the running stopwatch panel (**`Đã đạp`**, **`00:13`**, **`Mục tiêu: 30:00`**, progress bar, **`Nhịp hiện tại (1/14): Khởi động kỹ`**, **`Còn lại: 09:47`**, **`Tạm dừng`** / **`Đặt lại`**). *Frame note:* Each pane is scrolled independently to center its `SessionTimer` block cleanly above the bottom nav bar, placing the top edge of `Tải .ZWO` slightly under the sticky header on the right pane.

### Under-the-Hood Engineering & Verification

- **Explicit `/today` Links Preserved:** Direct navigation to `/today` continues to resolve with `isRootBare: false` so explicit links are never hijacked by saved UI state.
- **Expanded Tests:** Added unit assertions for `/app`, `/today`, all 4 provider callback query params (`strava`, `intervals`, `wahoo`, `garmin`), and `resolveInitialRoute` in [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs), plus Playwright `E2E-9` across `390×844` and `1280×800` in [test-e2e-playwright.py](../../scripts/test-e2e-playwright.py) covering `/app` library restore, active timer priority, explicit `/today`, and live `VI <-> EN` dictionary chunk switching.
- **Verification Results:** Passed `npm run audit` (`42` source files, `8` email files), `test:send-email-hook` (`12` suites), `test:sync-emails` (`8` suites), `test:engine`, `test:scenarios` (`S1–S10`), `test:connectors`, `npm run typecheck`, `tsc -p tsconfig.api.json --noEmit`, `npm run build`, and `npm run test:e2e` (`E2E-1..E2E-9`, 0 console/page errors, 0 horizontal overflow, 0 `< 44px` targets). Composite visual inspection ran via a same-family subagent *(same vendor, same priors, no external verifier ran)*.
- **Unverified Live Infrastructure:** Exact Vercel Function and Supabase Postgres region co-location remains unverified because local `vercel` and `supabase` MCP OAuth refresh tokens are expired.
