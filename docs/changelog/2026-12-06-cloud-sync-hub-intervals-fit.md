# 2026-12-06: Cloud Sync Hub, Intervals.icu Hai Chiều, Xuất .FIT & Hồi Phục HRV

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`2297e1c` (`origin/main`, Trước nâng cấp)** và **`feat/cloud-sync-hub-intervals-fit` (Sau nâng cấp)** trên khung di động `390×844 @ 2x` với cùng một bộ dữ liệu mẫu (`FTP 212 W`, `LTHR 170 bpm`, 16 buổi đạp trong 42 ngày kèm chuỗi hồi phục 14 ngày gần nhất). Đợt nâng cấp này hoàn thiện lược đồ cơ sở dữ liệu sản phẩm (`#39`), bổ sung đồng bộ hai chiều `Intervals.icu` (`#40`), mở nút tải tệp `.FIT` nhị phân cho đồng hồ và Smart Trainer kèm nền tảng kết nối `Garmin Connect` và `Wahoo Cloud` (`#41`), đồng thời đưa dữ liệu `HRV` / nhịp tim nghỉ / giấc ngủ trực tiếp vào chẩn đoán độ sẵn sàng.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`origin/main`) | Sau (`feat/cloud-sync-hub-intervals-fit`) | Tệp chính |
|---|---|---|---|
| Cơ sở dữ liệu sản phẩm (`#39`) | Chưa áp migration trên môi trường sống cho `endurance_build_12w` và `ride_activities` | Đã áp DDL trực tiếp trên Supabase: mở rộng `cycles_type_check`, `ride_activities_source_check`, unique index chuẩn cho upsert, bảng `wellness_logs` (RLS) và `provider_connections` | [20261206_cloud_sync_hub.sql](../../supabase/migrations/20261206_cloud_sync_hub.sql), [schema.sql](../../supabase/schema.sql) |
| Trung tâm Intervals.icu Hai Chiều (`#40`) | Chỉ đồng bộ một chiều Strava và nhập file thủ công | Thêm cầu nối `/api/intervals` kéo buổi đạp ngoài Strava + `HRV`/giấc ngủ, đẩy lịch 14 ngày định dạng `.zwo` sang `MyWhoosh`/`Zwift`/`Garmin`/`Wahoo` (hỗ trợ cả mã cá nhân lẫn OAuth 2.0) | [api/intervals.ts](../../api/intervals.ts), [CloudSyncSettings.tsx](../../src/components/CloudSyncSettings.tsx), [PlanTab.tsx](../../src/components/PlanTab.tsx) |
| Xuất `.FIT` nhị phân & Garmin/Wahoo (`#41`) | Chỉ xuất `.ZWO` và `.ERG`; chưa có connector cho Garmin và Wahoo | Sinh tệp nhị phân `.FIT` Workout trực tiếp trên trình duyệt cho Garmin Edge / Wahoo ELEMNT / Magene C606; bổ sung `/api/wahoo` và `/api/garmin` (PKCE + Webhook + kiểm tra sẵn sàng máy chủ) | [workoutExport.ts](../../src/utils/workoutExport.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx), [api/wahoo.ts](../../api/wahoo.ts), [api/garmin.ts](../../api/garmin.ts) |
| Chẩn đoán Hồi phục (`HRV`, RHR, Ngủ) | Đánh giá sẵn sàng chủ yếu dựa vào điểm mỏi tay và tải gần nhất | Tính nền 28 ngày cho `HRV` và nhịp tim nghỉ; tự cảnh báo vàng hoặc đỏ khi `HRV` tụt sâu (`<= -20%`) hoặc `HR nghỉ` tăng vọt (`>= +7 bpm`) kèm thẻ chỉ số trên Tiến độ | [diagnostics.ts](../../src/utils/diagnostics.ts), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Kiến trúc Serverless & Kiểm thử CI | 4 hàm API; chưa có kiểm thử bộ nối đa ứng dụng | Gom gọn 7 Vercel Function (dưới trần 12 hàm Hobby), tách module dùng chung trong `api/_lib/` và bổ sung `npm run test:connectors` cùng round-trip `.FIT` vào CI | [providerPayloads.ts](../../api/_lib/providerPayloads.ts), [test-cloud-connectors.mjs](../../scripts/test-cloud-connectors.mjs), [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs) |

### Đối chiếu từng màn hình

#### 1. Tab Hôm nay: Thêm nút xuất nhị phân `.FIT` cho đồng hồ & Smart Trainer (`TodayTab`)

![Before vs After Today FIT Workout Export](./assets/2026-12-06-cloud-sync-hub/ba-01-today-fit-export.png)

- **Bổ sung nút `Tải .FIT (Garmin / Wahoo / Magene)` ngay cạnh `.ZWO` và `.ERG`**: Trên cùng buổi `Sweet Spot Intervals` (`Cấp bài L1`, `~49 TSS · IF 0.78`), bản trước chỉ có hai nút `Tải .ZWO (Zwift / MyWhoosh)` và `Tải .ERG (Trainer / Đồng hồ)`. Bản mới giữ nguyên hàng `.ZWO`/`.ERG` phía trên và xếp nút full-width `Tải .FIT (Garmin / Wahoo / Magene)` ngay bên dưới để chép thẳng vào thư mục `NewFiles` trên đồng hồ hoặc nạp qua app điều khiển Smart Trainer.

#### 2. Tab Tiến độ: Thẻ Hồi phục hằng ngày (`HRV`, `HR nghỉ`, Giấc ngủ) & Cảnh báo sẵn sàng (`ProgressTab`)

![Before vs After Progress Wellness Diagnostics](./assets/2026-12-06-cloud-sync-hub/ba-02-progress-wellness-diag.png)

- **Hiển thị chuỗi hồi phục 28 ngày và tự nâng mức cảnh báo khi cơ thể tụt nền**: Bản trước hiển thị trạng thái xanh `Sẵn sàng tốt`. Bản mới bổ sung khối `Hồi phục hằng ngày (HRV & Giấc ngủ)` với mốc `06/12` (`HRV: 49 ms / -28% (nền 28d)`, `HR nghỉ: 59 bpm / +8 bpm (nền 28d)`, `Giấc ngủ: 6.2h`), đồng thời tự đẩy trạng thái lên `Hơi mỏi · Cần lưu ý` kèm thông báo nền vàng `HRV tụt -28% so với nền 28 ngày` để người tập giữ nhẹ buổi hôm nay.

#### 3. Tab Cài đặt: Trung tâm `Intervals.icu Hai Chiều` & `Garmin Connect / Wahoo Cloud` (`CloudSyncSettings`)

![Before vs After Settings Cloud Sync Hub](./assets/2026-12-06-cloud-sync-hub/ba-03-settings-intervals-hub.png)

- **Thay phần đồng bộ tĩnh bằng bảng điều khiển hai chiều ngay dưới Strava**:
  - **Thẻ `Intervals.icu Hai Chiều` (`Chưa kết nối`)**: Cho phép chọn chế độ `Mã kết nối cá nhân`, điền `Athlete ID (mặc định 0)` và bấm nút volt `Kết nối Intervals.icu` để dùng ngay, không phải chờ xét duyệt từ bên thứ ba.
  - **Thẻ `Garmin Connect & Wahoo Cloud Trực Tiếp`**: Hiển thị rõ trạng thái từng nền tảng (`Garmin Connect` và `Wahoo Cloud (ELEMNT)`): khi cổng nhà phát triển ngoài chưa kích hoạt OAuth trên máy chủ, giao diện khoá an toàn nút OAuth hỏng và báo thẳng *`Đang đồng bộ qua Intervals.icu hoặc tải tệp .FIT trực tiếp trên buổi tập`*.

#### 4. Tab Lộ trình: Đẩy lịch 14 ngày tới lên `Intervals.icu` bằng 1 chạm (`PlanTab`)

![Before vs After PlanTab Intervals Push](./assets/2026-12-06-cloud-sync-hub/ba-04-plan-intervals-push.png)

- **Thêm nút đẩy lịch trực tiếp khi đã kết nối `Intervals.icu`**: Bản trước chỉ hiển thị `Xuất tệp lịch (.ics)` phía trên danh sách tuần. Khi tài khoản đã nối `Intervals.icu`, bản mới xếp thêm nút volt nổi bật `Đẩy 14 ngày lên Intervals.icu` ngay dưới `Xuất tệp lịch (.ics)` để đồng bộ bài tập `.zwo` 2 tuần tới thẳng vào lịch luyện tập.

### Cải tiến nền (Database sống, Bảo mật & Kiểm thử)

- **Hoàn tất DDL trên Supabase (`bafhczoitnzlvbqcfuju`) và chặn truy cập client vào token thô**: Nới `cycles_type_check` cho `endurance_build_12w`, mở `ride_activities_source_check` gồm `fit_file`, `tcx_file`, `gpx_file`, `intervals`, `wahoo`, `garmin`, `manual` (tiếp tục loại trừ `strava`), thay thế unique index khuyết bằng `ride_activities_user_src_ext_uq` trên `(user_id, source, external_id)` để PostgREST `.upsert()` chạy chuẩn xác, đồng thời thêm bảng `wellness_logs` (RLS theo chủ sở hữu) và `provider_connections` (đã `REVOKE ALL` khỏi `anon` và `authenticated`).
- **Kiến trúc 7 hàm Vercel & Mã hoá `AES-256-GCM` ([cryptoBox.ts](../../api/_lib/cryptoBox.ts), [pkceState.ts](../../api/_lib/pkceState.ts), [bootstrap.ts](../../api/bootstrap.ts))**: Toàn bộ kết nối `Intervals`, `Wahoo`, `Garmin` chia làm 3 endpoint định tuyến theo `?action=` nhằm giữ tổng số Serverless Function ở mức 7/12 gói Hobby. Mọi `PKCE S256` state được ký xác thực HMAC, dữ liệu truy cập của bên ngoài được mã hoá `AES-256-GCM` trước khi ghi bảng máy chủ, và `/api/bootstrap` chỉ trả về cờ `oauthEnabled` cùng danh sách buổi đạp 180 ngày / hồi phục 60 ngày.
- **Thứ tự ưu tiên khử trùng đa app & Chính sách Strava ([rideAnalytics.ts](../../src/utils/rideAnalytics.ts), [providerPayloads.ts](../../api/_lib/providerPayloads.ts))**: Luồng kéo từ `Intervals.icu` tự lọc bỏ mọi bản ghi có nguồn `STRAVA` và yêu cầu `device_watts === true` mới nhận công suất thực; khi hai nguồn cùng ghi một buổi đạp, hệ thống giữ bản giàu dữ liệu hơn theo thứ tự `.FIT (50) > Garmin (42) > Wahoo (40) > Intervals (38) > .TCX (35) > .GPX (20) > Strava (10)`.
- **Đóng gói tách lười `fit-encoder` (`2.21 kB` gzip) & Kiểm thử tự động ([test-cloud-connectors.mjs](../../scripts/test-cloud-connectors.mjs), [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs))**: Chỉ nạp bộ sinh tệp `.FIT` nhị phân khi người dùng bấm nút tải để giữ nhẹ gói tải ban đầu; bổ sung kiểm tra mã hoá-giải mã `.FIT` Workout hai chiều (`workout` msg `26` + `workout_step` msg `27`), chuẩn hoá `Wahoo`/`Garmin` webhook, kiểm tra trạng thái OAuth PKCE và chạy toàn bộ qua `npm run test:connectors`.

---

## English {#english}

Visual and functional comparison between **`2297e1c` (`origin/main`, Before)** and **`feat/cloud-sync-hub-intervals-fit` (After)** captured on a `390×844 @ 2x` mobile viewport with identical seeded rider data (`212 W FTP`, `170 bpm LTHR`, 16 logged rides across 42 days plus 14 days of recovery wellness telemetry). This update ships the live production Supabase migration (`#39`), two-way `Intervals.icu` calendar & wellness sync (`#40`), browser-side binary `.FIT` Workout export plus production `Garmin Connect` and `Wahoo Cloud` serverless connectors (`#41`), and HRV/Resting HR readiness escalation.

### Executive Summary

| Area | Before (`2297e1c`) | After (`feat/cloud-sync-hub-intervals-fit`) | Key Files |
|---|---|---|---|
| Production Database (`#39`) | Pending live migration for `endurance_build_12w` and `ride_activities` | Applied non-destructive DDL on live Supabase: extended `cycles_type_check` & `ride_activities_source_check`, added non-partial `ride_activities_user_src_ext_uq`, created `wellness_logs` (RLS) and server-only `provider_connections` | [20261206_cloud_sync_hub.sql](../../supabase/migrations/20261206_cloud_sync_hub.sql), [schema.sql](../../supabase/schema.sql) |
| Intervals.icu Two-Way Hub (`#40`) | Strava 7-day read and manual file upload only | Added `/api/intervals` hub pulling non-Strava rides + HRV/RHR/sleep wellness and pushing 14-day `.zwo` plans to `MyWhoosh`/`Zwift`/`Garmin`/`Wahoo` (personal token today + OAuth 2.0 ready) | [api/intervals.ts](../../api/intervals.ts), [CloudSyncSettings.tsx](../../src/components/CloudSyncSettings.tsx), [PlanTab.tsx](../../src/components/PlanTab.tsx) |
| Binary `.FIT` Export & Garmin/Wahoo (`#41`) | `.ZWO` and `.ERG` export only; no cloud endpoints for Garmin/Wahoo | Added lazy binary `.FIT` Workout export for Garmin Edge / Wahoo ELEMNT / Magene C606 plus `/api/wahoo` & `/api/garmin` PKCE/Training API/Webhook endpoints with server capability preflight | [workoutExport.ts](../../src/utils/workoutExport.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx), [api/wahoo.ts](../../api/wahoo.ts), [api/garmin.ts](../../api/garmin.ts) |
| Daily Recovery Diagnostics (`HRV` / Sleep) | Readiness scored from manual fatigue logs and recent TSS | Computes 28-day baselines for `HRV` and Resting HR, flags `HRV <= -20%` or `RHR >= +7 bpm` dips directly on `Today`/`Progress`, and renders a 3-metric wellness strip | [diagnostics.ts](../../src/utils/diagnostics.ts), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Serverless Layout & CI Verification | 4 API endpoints; no cloud connector integration tests | Consolidated into 7 top-level Vercel functions (under the 12-function Hobby cap) sharing `api/_lib/`, plus `npm run test:connectors` and `.FIT` binary round-trip verification in CI | [providerPayloads.ts](../../api/_lib/providerPayloads.ts), [test-cloud-connectors.mjs](../../scripts/test-cloud-connectors.mjs), [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs) |

### Screen-by-Screen Changes

1. **Today Tab Binary `.FIT` Workout Export (`TodayTab`)** ([ba-01-today-fit-export.png](./assets/2026-12-06-cloud-sync-hub/ba-01-today-fit-export.png)): On the `Sweet Spot Intervals` session (`Level L1`, `~49 TSS · IF 0.78`), the export strip retains `.ZWO (Zwift / MyWhoosh)` and `.ERG` while adding a full-width `Tải .FIT (Garmin / Wahoo / Magene)` button directly below for USB `NewFiles` copy or direct trainer companion upload.
2. **Progress Daily Recovery & HRV Readiness Escalation (`ProgressTab`)** ([ba-02-progress-wellness-diag.png](./assets/2026-12-06-cloud-sync-hub/ba-02-progress-wellness-diag.png)): With 14 days of recovery metrics seeded (`06/12`: `HRV: 49 ms / -28% (28d baseline)`, `Resting HR: 59 bpm / +8 bpm (28d baseline)`, `Sleep: 6.2h`), Progress renders the new 3-column `Daily Recovery (HRV & Sleep)` card inside the Diagnostic Coach and elevates readiness from green `Ready` to amber `Caution` (`HRV dropped -28% vs 28d baseline`).
3. **Settings `Intervals.icu` Hub & Direct Garmin/Wahoo Panel (`CloudSyncSettings`)** ([ba-03-settings-intervals-hub.png](./assets/2026-12-06-cloud-sync-hub/ba-03-settings-intervals-hub.png)): Immediately beneath Strava sync, Settings adds `Intervals.icu Two-Way Sync` (defaulting to instant personal token mode with optional `Athlete ID (default 0)` and lime `Connect Intervals.icu` CTA) plus `Direct Garmin Connect & Wahoo Cloud`, where unconfigured external OAuth apps disable broken sign-in buttons cleanly and route riders to `Intervals.icu` or `.FIT` export.
4. **Plan Tab 1-Tap 14-Day Intervals Push (`PlanTab`)** ([ba-04-plan-intervals-push.png](./assets/2026-12-06-cloud-sync-hub/ba-04-plan-intervals-push.png)): When `Intervals.icu` is connected, `PlanTab` adds a full-width volt CTA (`Push 14 days to Intervals.icu`) cleanly stacked beneath `Export calendar (.ics)` so upcoming `.zwo` workouts sync straight into third-party training calendars.

### Under-the-Hood Engineering & Reliability

- **Live Supabase Production Schema & Isolation (`bafhczoitnzlvbqcfuju`)**: Executed additive DDL widening `cycles_type_check` (`endurance_build_12w`) and `ride_activities_source_check`, adding the standard non-partial unique index `ride_activities_user_src_ext_uq` required for PostgREST `.upsert()`, creating `wellness_logs` with owner-only RLS, and locking `provider_connections` (`REVOKE ALL` from `anon`/`authenticated`).
- **7-Function Vercel Budget & Encrypted Server Storage ([cryptoBox.ts](../../api/_lib/cryptoBox.ts), [pkceState.ts](../../api/_lib/pkceState.ts), [bootstrap.ts](../../api/bootstrap.ts))**: Action-routed `/api/intervals`, `/api/wahoo`, and `/api/garmin` handlers keep the deployment at 7 of 12 allowed Hobby functions; provider tokens are encrypted with `AES-256-GCM` server-side, PKCE `S256` states use authenticated verification, and `/api/bootstrap` exposes only safe summary metadata and `oauthEnabled` readiness flags.
- **Cross-App Deduplication Priority & Strava Policy Compliance ([rideAnalytics.ts](../../src/utils/rideAnalytics.ts), [providerPayloads.ts](../../api/_lib/providerPayloads.ts))**: Intervals sync strips upstream `STRAVA` activities and enforces `device_watts === true` before tagging metered power; overlapping rides resolve by data fidelity (`.FIT 50 > Garmin 42 > Wahoo 40 > Intervals 38 > .TCX 35 > .GPX 20 > Strava 10`).
- **Lazy Binary `.FIT` Chunk & Connector Test Suite ([test-cloud-connectors.mjs](../../scripts/test-cloud-connectors.mjs), [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs))**: Isolates binary `.FIT` Workout encoding into a `2.21 kB` gzip lazy chunk while verifying encode-to-decode round-trips (`workout` msg `26` + `workout_step` msg `27`), Wahoo workout normalization, Garmin Training API payloads & webhook parsing, and HRV readiness rules on every CI run.
