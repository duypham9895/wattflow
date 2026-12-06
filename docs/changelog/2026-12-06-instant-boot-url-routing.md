# 2026-12-06 (PR #12): Instant-On SWR Cache, URL Routing, Persistent Timer & Code Splitting

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu bản nền **`6a6a953` (`origin/main` trước PR #8 CSS, PR #9 docs, PR #10 đa chu kỳ, PR #11 OTP iOS, PR #13 engine và PR #14 tokens)** với nhánh **`feat/instant-boot-url-routing`** đã hợp nhất **`a0d176b`** (PR #14). Toàn bộ ảnh chụp trên khung di động `390×844` (`@2x`) với cùng một bộ dữ liệu mẫu.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`6a6a953`) | Sau (`feat/instant-boot-url-routing`) | Tệp chính |
|---|---|---|---|
| Mở app & Đồng bộ nền (`SWR`) | Chờ `onAuthStateChange` gọi `/api/bootstrap` mới vẽ giao diện, bật spinner toàn màn hình; mất dấu `checklist` cục bộ khi tải lại từ cloud; nút Đăng xuất để sót khoá phụ | Hiển thị ngay từ cache cục bộ (`wattflow_cloud_meta_v1` + kiểm tra session Supabase cục bộ), đồng bộ ngầm bằng chấm `syncing` trên Header; giữ `checklist` cục bộ, chặn ghi đè khi user đang thao tác (`localMutationVersionRef`), tự đổi ngày qua nửa đêm và sync lại nếu quá 5 phút khi mở khoá máy | [storageMigration.ts](../../src/store/storageMigration.ts), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx), [Header.tsx](../../src/components/Header.tsx) |
| Path URL & Khôi phục iOS PWA | Không có path URL (`/` duy nhất), reload hoặc thoát ra màn hình chính làm mất tab, ngày đang xem, bộ lọc Lộ trình và sub-tab Cài đặt | Hỗ trợ đầy đủ `/today`, `/today?day=wX-dY`, `/plan`, `/zones`, `/progress`, `/progress/settings`, nút Back trình duyệt, và khôi phục đường dẫn khi iOS PWA mở từ `/` (TTL 6 giờ trong ngày); Strava callback chuyển thẳng tới `/progress/settings` | [router.ts](../../src/lib/router.ts), [App.tsx](../../src/App.tsx), [callback.ts](../../api/strava/callback.ts) |
| Đồng hồ tập & Giữ tab | Đổi tab hoặc tải lại trang làm mất đồng hồ đang đếm; khoá màn hình xong không tự xin lại `Screen Wake Lock` | Lưu mốc thời gian đồng hồ (`wattflow_session_timer_v1`), giữ các tab đã ghé sống bằng `hidden`, ưu tiên mở lại ngày có đồng hồ đang chạy khi vào `/`, tự xin lại `Wake Lock` và bắt kịp số giây khi mở lại màn hình | [timerStorage.ts](../../src/lib/timerStorage.ts), [SessionTimer.tsx](../../src/components/SessionTimer.tsx), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Tốc độ tải đầu & Pre-JS HTML | `index.html` có `<div id="root"></div>` trống; một gói JS đơn khối `1.076,30 kB` (`296,81 kB` gzip) gộp cả `recharts` vào màn hình `Hôm nay`; `sw.js` cache trùng lặp | Nhúng bộ khung tối tĩnh ngay trong `index.html`; tách `React.lazy` + `manualChunks` kéo gói khởi đầu `index-*.js` xuống `169,60 kB` (`49,93 kB` gzip) và đẩy `charts-vendor` (`407,18 kB` / `110,75 kB` gzip) sang tab Tiến độ; `sw.js` còn `23` mục không trùng; thêm `vite:preloadError` tự reload 1 lần | [index.html](../../index.html), [vite.config.ts](../../vite.config.ts), [main.tsx](../../src/main.tsx), [BottomNav.tsx](../../src/components/BottomNav.tsx) |
| API & Cache HTTP | `api/bootstrap.ts` đọc bảng `cycles` 2 lần và ghi bảng `profiles` theo chặng nối đuôi; `vercel.json` chưa cấu hình cache header | Gộp 6 truy vấn đọc song song trong 1 chặng duy nhất cho người dùng cũ kèm `Cache-Control: private, no-store`; thêm cache bất biến `1 năm` cho `/assets/*` và `no-cache` cho `sw.js` | [bootstrap.ts](../../api/bootstrap.ts), [vercel.json](../../vercel.json) |

### Đối chiếu từng màn hình (Before vs. After)

#### 1. Khung hiển thị tức thì trước khi JS chạy (`index.html` Cold Shell)

![Before vs After Pre-JS Cold Shell](./assets/2026-12-06-instant-boot/ba-01-cold-shell.png)

- **Bản trước (`6a6a953`)**: Khi tắt JS hoặc lúc máy vừa giải phóng bộ nhớ WebView đang chờ tải script, màn hình chỉ là một khung đen trống hoàn toàn.
- **Bản mới (`feat/instant-boot-url-routing`)**: Ngay ở lượt vẽ đầu tiên của `index.html`, người dùng thấy ngay thanh đầu trang có logo `WattFlow`, ba khối xám đậm mô phỏng vùng nội dung chính và đường viền thanh đáy, giúp giảm cảm giác chớp màn hình trắng hoặc đen.

#### 2. Đồng hồ tập qua thao tác tải lại trang (`SessionTimer` + `/today`)

![Before vs After SessionTimer After Reload](./assets/2026-12-06-instant-boot/ba-02-reload-timer.png)

- **Bản trước (`6a6a953`)**: Sau khi bấm `Bắt đầu` rồi tải lại trang ở `/`, đồng hồ bị thu gọn về trạng thái ban đầu (`Bấm giờ buổi tập · 40m`), mất toàn bộ số giây đã chạy.
- **Bản mới (`feat/instant-boot-url-routing`)**: Địa chỉ cập nhật thành `/today`, đồng hồ mở sẵn ở trạng thái đang chạy (`00:03`, nút `Tạm dừng` nằm dưới nếp cuộn, `Giữ màn hình luôn sáng` bật lại) và tiếp tục cộng dồn đúng thời gian trôi qua nhờ mốc thời gian trong `localStorage`.

#### 3. Giữ vị trí Lộ trình & bộ lọc `Indoor` (`/plan`)

![Before vs After Plan Tab Reload](./assets/2026-12-06-instant-boot/ba-03-plan-reload-restore.png)

- **Bản trước (`6a6a953`)**: Đang lọc `Indoor` trong tab `Lộ trình`, chỉ cần reload là bị đẩy về màn hình `Hôm nay` tại `/`, bộ lọc trở về `Tất cả`.
- **Bản mới (`feat/instant-boot-url-routing`)**: Tải lại trang vẫn ở nguyên `/plan`, thẻ `Lộ trình` sáng dưới thanh đáy, bộ lọc `Indoor` và danh sách tuần đang mở được khôi phục nguyên vẹn.

#### 4. Sub-tab Cài đặt có path riêng (`/progress/settings`)

![Before vs After Progress Settings Reload](./assets/2026-12-06-instant-boot/ba-04-progress-settings-reload.png)

- **Bản trước (`6a6a953`)**: Đang chỉnh `Cài đặt` hoặc vừa quay lại từ Strava đều bị ném về `/`, khiến người dùng phải bấm `Tiến độ` rồi bấm tiếp `Cài đặt`.
- **Bản mới (`feat/instant-boot-url-routing`)**: Đường dẫn chuyển thẳng sang `/progress/settings`; tải lại trang hay nhận callback từ Strava vẫn đứng đúng tại màn hình tài khoản, Strava và lịch đạp tuần.

### Chi tiết kỹ thuật ở tầng nền

- **Giữ nguyên các lớp bảo vệ đăng nhập của PR #7**: Bảo toàn đầy đủ `AuthErrorCode`, `readInitialAuthUrlState`, `stripAuthErrorParamsFromUrl`, `bootstrapReqIdRef` + `AbortController` (timeout 15 giây + huỷ khi unmount), và khối `try/finally` trong `signOutCloud()` kèm dọn thêm `wattflow_cloud_meta_v1`, `wattflow_ui_state_v1`, `wattflow_session_timer_v1`.
- **Bảo vệ biểu đồ Recharts khi giữ tab ẩn**: `ProgressTab` dùng điều kiện `isActive && view === 'analytics'` trước khi mount `<ResponsiveContainer>`, giữ nguyên khung chiều cao `h-[260px]` để tránh cảnh báo `width(-1)` khi tab nằm sau `hidden`.
- **Tải trước chunk khi chạm hoặc rê chuột**: `BottomNav` gọi `onPrefetchTab` trên `onMouseEnter`, `onFocus` và `onTouchStart`; `TodayTab` và `PlanTab` tách riêng `NewCycleModal` sang chunk động kèm mở tự động nếu chunk chưa tải xong lúc bấm nút.
- **Kiểm thử tự động đã chạy**: `npm run typecheck`, `tsc -p tsconfig.api.json --noEmit`, `npm run audit` (`32` tệp nguồn, `8` tệp email, khớp token & email build), `npm run build` và Playwright Browser QA trên cả `390×844` lẫn `1280×800` (`0` lỗi console/page, `0` tràn ngang, `0` đè chữ/phần tử).
- **Chưa xác minh ở cục bộ**: Độ trễ TTFB thực tế của `POST /api/bootstrap` trên mạng di động tại Việt Nam và ghép vùng máy chủ Vercel với Supabase (chưa ghi cứng `regions` trong `vercel.json`).

---

## English {#english}

### Summary Comparison

| Area | Before (`6a6a953`) | After (`feat/instant-boot-url-routing`) | Key Files |
|---|---|---|---|
| Boot & Background Sync (`SWR`) | Always blocked behind `cloudLoading` spinner waiting for `onAuthStateChange` + `/api/bootstrap`; wiped local `checklist` on cloud hydration; sign-out left ancillary keys behind | Paints cached local state at ms 0 via `wattflow_cloud_meta_v1` + Supabase storage hint, revalidates silently with a subtle `syncing` dot on Header, preserves local `checklist` and in-flight user edits (`localMutationVersionRef`), handles midnight rollover, and re-syncs on foreground wake only if stale `> 5 min` | [storageMigration.ts](../../src/store/storageMigration.ts), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx), [Header.tsx](../../src/components/Header.tsx) |
| Clean URL Routing & iOS PWA Restore | No path URLs (`/` only); reloads and cold launches dropped active tab, day selection, Plan filters, and Settings sub-view | History API routes (`/today`, `/today?day=wX-dY`, `/plan`, `/zones`, `/progress`, `/progress/settings`) with Back/Forward support, same-day 6h TTL restore from iOS PWA `start_url: "/"`, and Strava OAuth return directly to `/progress/settings` | [router.ts](../../src/lib/router.ts), [App.tsx](../../src/App.tsx), [callback.ts](../../api/strava/callback.ts) |
| Live Timer & Keep-Alive Tabs | Switching tabs or reloading unmounted `TodayTab` and reset the stopwatch; `Screen Wake Lock` was lost after screen lock | Timestamp-backed `wattflow_session_timer_v1` persists across tab switches and reloads, takes priority when launching `/`, keeps visited tabs alive via `hidden` with scroll memory, and re-acquires `Wake Lock` on `visibilitychange` | [timerStorage.ts](../../src/lib/timerStorage.ts), [SessionTimer.tsx](../../src/components/SessionTimer.tsx), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Cold Bundle Weight & Pre-JS Shell | Empty `<div id="root"></div>`; monolithic `1,076.30 kB` (`296.81 kB` gzip) JS bundle; duplicate precache entries in `sw.js` | Static dark app-shell skeleton in `index.html`; `React.lazy` + `manualChunks` shrinks entry `index-*.js` to `169.60 kB` (`49.93 kB` gzip) while isolating `charts-vendor` (`407.18 kB` / `110.75 kB` gzip) to Progress; `23` deduplicated precache entries in `sw.js`; single-reload `vite:preloadError` guard | [index.html](../../index.html), [vite.config.ts](../../vite.config.ts), [main.tsx](../../src/main.tsx), [BottomNav.tsx](../../src/components/BottomNav.tsx) |
| API & HTTP Caching | `api/bootstrap.ts` queried `cycles` twice and ran serial writes on every open; `vercel.json` had no cache headers | Single parallel 6-table read fast path for returning users with `Cache-Control: private, no-store`; immutable 1-year caching on `/assets/*` and `no-cache` on `sw.js` / `manifest.webmanifest` | [bootstrap.ts](../../api/bootstrap.ts), [vercel.json](../../vercel.json) |

### Screen-by-Screen Before vs. After

#### 1. Pre-JS Initial HTML Shell (`index.html`)

![Before vs After Pre-JS Cold Shell](./assets/2026-12-06-instant-boot/ba-01-cold-shell.png)

- **Before (`6a6a953`)**: With JavaScript disabled or before bundle execution begins after an OS WebView purge, the viewport stays completely blank.
- **After (`feat/instant-boot-url-routing`)**: First Paint immediately renders a calm dark shell containing the `WattFlow` brand header, three tonal content placeholders, and bottom navigation framing.

#### 2. Live Workout Stopwatch Across Full Reload (`SessionTimer` + `/today`)

![Before vs After SessionTimer After Reload](./assets/2026-12-06-instant-boot/ba-02-reload-timer.png)

- **Before (`6a6a953`)**: Starting the timer and reloading resets `/` back to the collapsed `Bấm giờ buổi tập · 40m` trigger, discarding elapsed time.
- **After (`feat/instant-boot-url-routing`)**: The route resolves to `/today`, restores the expanded timer (`00:03` elapsed, `Giữ màn hình luôn sáng` active, pause/reset controls just below the scroll fold), and counts elapsed time accurately from stored timestamps.

#### 3. Plan Tab & `Indoor` Filter Persistence (`/plan`)

![Before vs After Plan Tab Reload](./assets/2026-12-06-instant-boot/ba-03-plan-reload-restore.png)

- **Before (`6a6a953`)**: Reloading while browsing `Plan` drops the user back to `/` (`Today`) and clears the active `Indoor` filter.
- **After (`feat/instant-boot-url-routing`)**: Reloading stays on `/plan` with `Lộ trình` highlighted in the bottom bar and both the `Indoor` filter pill and open weeks intact.

#### 4. Direct Settings Route (`/progress/settings`)

![Before vs After Progress Settings Reload](./assets/2026-12-06-instant-boot/ba-04-progress-settings-reload.png)

- **Before (`6a6a953`)**: Reloading or returning from Strava OAuth landed on `/` (`Today`), requiring extra taps to reopen Settings.
- **After (`feat/instant-boot-url-routing`)**: Reloads and Strava redirects stay directly on `/progress/settings`, preserving the active `Cài đặt` sub-tab and profile controls.

### Under-the-Hood Notes

- **PR #7 Auth Guards Preserved**: Retained `AuthErrorCode`, `readInitialAuthUrlState`, `stripAuthErrorParamsFromUrl`, `bootstrapReqIdRef` + `AbortController` (15s timeout and unmount cancellation), and full Supabase query error checks across `api/bootstrap.ts`.
- **Recharts Keep-Alive Guard**: `ProgressTab` gates `<ResponsiveContainer>` behind `isActive && view === 'analytics'` inside a fixed `h-[260px]` box so keeping tabs mounted via `hidden` never emits `width(-1)` resize warnings.
- **Verification**: Passed `npm run typecheck`, `tsc -p tsconfig.api.json --noEmit`, `npm run audit` (`32` source files, `8` email files, token parity verified), `npm run build`, and Playwright Browser QA at `390×844` and `1280×800` (`0` console/page errors, `0` horizontal overflow, `0` sibling overlaps).
- **Unverified Locally**: Live mobile TTFB for `POST /api/bootstrap` and exact Vercel/Supabase region co-location (no hardcoded `regions` added to `vercel.json`).
