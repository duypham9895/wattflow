# 2026-12-07: Thư Viện 72 Bài Tập Cấu Trúc Gốc Trong WattFlow / WattFlow Original 72-Workout Library

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`6d2755d` (`origin/main`, Trước nâng cấp)** và **`feat/workout-library` (Sau nâng cấp)** trên khung di động `390×844 @ 2x` (ẩn thanh điều hướng dưới cùng khi chụp từng màn hình, 0 lỗi console/runtime) với cùng dữ liệu mẫu (`nam`, `175 cm`, `FTP 220 W`, `Indoor FTP 215 W`, chu kỳ `Xây Sức Bền 12 Tuần`, `planSource: wattflow`). Đợt nâng cấp này bổ sung kho **72 bài tập gốc chuẩn sinh lý** hoàn toàn sạch bản quyền, không phụ thuộc endpoint ngoài, không thêm migration DB hay Serverless Function.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt các nhóm nâng cấp

| Hạng mục | Trước (`origin/main`) | Sau (`feat/workout-library`) | Tệp chính |
|---|---|---|---|
| Mô hình & Định tuyến | `PlanTab` chỉ có màn hình Lộ trình; `ImportedWorkoutSource` chỉ chứa nguồn ngoài (`mywhoosh_*`, `intervals_calendar`, `erg_mrc`) | Thêm `'wattflow_library'`, `WorkoutLibraryCategory` (9 nhóm), `WorkoutDifficulty`, `LibraryWorkout`, sub-route `/plan/library` và rewrite `/plan/(.*)` | [wattflow.ts](../../src/types/wattflow.ts), [storageMigration.ts](../../src/store/storageMigration.ts), [router.ts](../../src/lib/router.ts), [vercel.json](../../vercel.json) |
| Kho 72 bài tập gốc | Chỉ sinh bài cố định theo ngày trong chu kỳ (`cycleGenerator.ts`), chưa có kho tự chọn đa dạng | Tạo [workoutLibrary.ts](../../src/data/workoutLibrary.ts) gồm **72 giáo án gốc** (9 nhóm × 8 bài: Hồi phục, Nền Z2, Tempo Z3, Sweet Spot, Trên-Dưới, Ngưỡng Z4, VO2max, Leo đèo, Kỵ khí & Test), tính chính xác `durationMin`/`IF`/`TSS` từ từng pha và lọc không dấu VI/EN | [workoutLibrary.ts](../../src/data/workoutLibrary.ts), [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) |
| Động cơ & Kho lưu | `cycleGenerator.ts` chỉ áp dụng `importedWorkouts` khi bật `mywhoosh_sync`; `clearAllImportedWorkouts` xoá toàn bộ | Áp dụng `source === 'wattflow_library'` ở cả hai chế độ `wattflow` và `mywhoosh_sync`; thêm `clearAllImportedWorkouts('external' \| 'all')` và `pushSingleWorkoutToIntervals()` (1 chạm sang Intervals.icu/MyWhoosh) | [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx) |
| Giao diện Thư viện & Luồng đổi bài | Không có trình duyệt thư viện bài tập; màn `Hôm nay` chưa có nút mở nhanh kho bài | Bổ sung [WorkoutLibraryView.tsx](../../src/components/WorkoutLibraryView.tsx) (tải tách chunk dưới `/plan/library`), sub-tab `Lộ trình \| Thư viện bài tập`, thanh tìm kiếm, dải 9 nhóm + bộ lọc thời lượng/cấp độ, quy đổi Watt + kJ theo FTP thực, nút `Đổi bài từ Thư viện` trên `TodayTab` và nhãn `Thư viện WattFlow` | [WorkoutLibraryView.tsx](../../src/components/WorkoutLibraryView.tsx), [PlanTab.tsx](../../src/components/PlanTab.tsx), [TodayTab.tsx](../../src/components/TodayTab.tsx), [CloudSyncSettings.tsx](../../src/components/CloudSyncSettings.tsx), [App.tsx](../../src/App.tsx) |

### Đối chiếu từng màn hình

#### 1. Tab Lộ trình -> Thư viện bài tập: Duyệt & lọc 72 giáo án (`/plan/library`)

![Before vs After Workout Library Browse](./assets/2026-12-07/ba-lib-01-plan-library-browse.png)

- **Bổ sung sub-tab `Thư viện bài tập` ngay cạnh `Lộ trình`:** Bản trước (`origin/main`) mở thẳng bảng lịch tuần của `Xây Sức Bền 12 Tuần` và không có màn hình duyệt kho bài tập. Bản mới thêm thanh chuyển hai mục `Lộ trình | Thư viện bài tập` ngay đầu trang, phần giới thiệu `Thư viện Bài tập WattFlow`, ô tìm kiếm (`Tìm bài tập, vùng (vd. Sweet Spot)`), dải nút 9 nhóm bài (`Tất cả nhóm`, `Hồi phục`, `Nền Z2`, `Tempo Z3`...), hai bộ lọc `Thời lượng` / `Cấp độ`, dòng đếm `72 bài tập phù hợp`, và danh sách thẻ kèm dải phổ màu từng pha (`Xoay chân xả mỏi 30p`: `30 phút · ~12 TSS · IF 0.49`; `Mượt vòng đạp 35p`: `35 phút · ~15 TSS · IF 0.50`).
- **Ghi chú hiển thị:** Dải nhóm bài cuộn ngang tự nhiên trên khung `390px` (nhãn `Tempo Z3` chạm mép phải vùng cuộn) để giữ toàn bộ nút đạt chiều cao tối thiểu `44px`.

#### 2. Chi tiết bài tập: Quy đổi Watt + kJ theo FTP, gắn vào lịch & xuất 1 chạm

![Before vs After Workout Detail and Export](./assets/2026-12-07/ba-lib-02-library-workout-detail.png)

- **Mở chi tiết từng pha thay cho danh sách tuần tĩnh:** Trong khi bản trước chỉ hiển thị tên tóm tắt từng buổi của `Tuần 1–Tuần 3`, bản mới cho mở trực tiếp `Sweet Spot chuẩn mực 3×10p` (`53 phút · ~57 TSS · IF 0.80`) kèm ghi chú HLV (`Ghi chú HLV · 85-90 rpm`), `Chi tiết các pha công suất` và tổng năng lượng `Ước tính ~513 kJ` quy đổi theo FTP trong nhà thực tế (`215 W`). Bảy pha đều hiện công suất `%FTP` lẫn Watt thật (`108–146 W`, `189–198 W`, `112–125 W`, `120→97 W`), ngay dưới là lịch chọn ngày `08/12/2026`, nút `Gắn vào lịch` và ba nút tải `.ZWO` / `.ERG` / `.FIT` (khi đăng nhập Cloud đã nối Intervals.icu có thêm nút đẩy 1 chạm).

#### 3. Tab Hôm nay: Gắn bài từ thư viện sang ngày tập (`w1-d2`)

![Before vs After Today Assigned Library Workout](./assets/2026-12-07/ba-lib-03-today-library-assigned.png)

- **Chuyển thẳng sang màn Hôm nay sau khi gắn lịch:** Ở ngày `w1-d2` (`08/12/2026`), bản trước hiển thị bài mặc định `Endurance Z2 Đều chân` (`50 phút`, `85–95 rpm`, `~36 TSS · IF 0.66`, 3 phân đoạn). Bản mới thay thế bằng `Sweet Spot chuẩn mực 3×10p` (`53 phút`, `85-90 rpm`, `~57 TSS · IF 0.80`, biểu đồ 7 phân đoạn Sweet Spot), gắn nhãn `Thư viện WattFlow` bên cạnh `TRONG NHÀ · ERG` (đẩy giờ `19:00–19:53` xuống dòng hai sạch trên `390px`), giữ trọn bộ chọn nhiệt độ 4 chế độ, nút `Tải .ZWO` ngay trên mép gấp (`Tải .ERG` chạm mép dưới `844px`, `Tải .FIT` và nút `Khôi phục bài mặc định` / `Đổi bài từ Thư viện` nằm dưới cuộn).

### Cải tiến nền (Sạch bản quyền, Bảo toàn dữ liệu & Kiểm thử)

- **Không migration DB và không tăng Serverless Function:** Mọi bài gắn từ thư viện dùng cột `cycles.custom_swaps_json` sẵn có (`source: 'wattflow_library'`), còn nút đẩy 1 chạm gọi lại `POST /api/intervals?action=push-plan` hiện hữu (`7/12` hàm Hobby).
- **Bảo toàn dữ liệu hai chiều:** Dọn lịch MyWhoosh bên ngoài (`clearAllImportedWorkouts('external')`) giữ nguyên các bài đã gắn từ thư viện WattFlow; mọi chuỗi tiếng Việt/Anh của 72 giáo án được đưa vào [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs).
- **Kiểm chứng đầy đủ:** Mở rộng mục 9 trong [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs) (kiểm tra đủ 72 bài, 9 nhóm, thời lượng khớp tiêu đề, loại khối `rest` / `cooldown` hợp lệ, `.ZWO`/`.ERG`, bộ lọc không dấu, round-trip `sanitizeV2Data` và `generateCycle` ở cả `wattflow` và `mywhoosh_sync`) cùng Playwright `E2E-8` trong [test-e2e-playwright.py](../../scripts/test-e2e-playwright.py); rà soát ảnh Before/After và code diff bởi subagent cùng họ model *(same vendor, same priors, no external verifier ran)*.

---

## English {#english}

Visual and functional comparison between **`6d2755d` (`origin/main`, Before)** and **`feat/workout-library` (After)** on a `390×844 @ 2x` mobile viewport (fixed bottom navigation hidden per capture, zero console or runtime errors) with identical seeded guest state (`male`, `175 cm`, `220 W FTP`, `215 W Indoor FTP`, `12-Week Endurance Build`, `planSource: wattflow`). This update adds an original, copyright-clean **72-workout structured library** with zero third-party API dependencies, zero database migrations, and zero extra Vercel functions.

### Executive Summary

| Area | Before (`6d2755d`) | After (`feat/workout-library`) | Key Files |
|---|---|---|---|
| Domain & Routing | Plan tab held schedule view only; `ImportedWorkoutSource` covered external imports only | Added `'wattflow_library'`, `WorkoutLibraryCategory` (9 categories), `WorkoutDifficulty`, `LibraryWorkout`, `/plan/library` sub-route, and `/plan/(.*)` rewrite | [wattflow.ts](../../src/types/wattflow.ts), [storageMigration.ts](../../src/store/storageMigration.ts), [router.ts](../../src/lib/router.ts), [vercel.json](../../vercel.json) |
| 72-Workout Catalog | Schedule generated fixed day templates only | Created [workoutLibrary.ts](../../src/data/workoutLibrary.ts) with **72 original workouts** (9 × 8 across Recovery, Endurance, Tempo, Sweet Spot, Over-Unders, Threshold, VO2max, Climbing, Anaerobic & Testing), exact `computeBlockMetrics()`, accent-insensitive filter, and copy audit registration | [workoutLibrary.ts](../../src/data/workoutLibrary.ts), [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) |
| Cycle Engine & Store | `cycleGenerator.ts` gated overrides on `mywhoosh_sync`; `clearAllImportedWorkouts` wiped everything | Enables `'wattflow_library'` under both `wattflow` and `mywhoosh_sync` modes; scopes `clearAllImportedWorkouts('external' \| 'all')`; adds `pushSingleWorkoutToIntervals()` | [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx) |
| Library Browser & Today Entry | No library browser or quick workout picker on Today | Added lazy-split [WorkoutLibraryView.tsx](../../src/components/WorkoutLibraryView.tsx), `Schedule \| Workout Library` sub-tabs, search + category/duration/level filters, live FTP Watt/kJ breakdown, date assign + `.ZWO`/`.ERG`/`.FIT` + 1-tap Intervals.icu push, `Pick from Workout Library` in `TodayTab`, and `WattFlow Library` badge | [WorkoutLibraryView.tsx](../../src/components/WorkoutLibraryView.tsx), [PlanTab.tsx](../../src/components/PlanTab.tsx), [TodayTab.tsx](../../src/components/TodayTab.tsx), [CloudSyncSettings.tsx](../../src/components/CloudSyncSettings.tsx), [App.tsx](../../src/App.tsx) |

### Screen-by-Screen Changes

1. **Plan Sub-Tabs & 72-Workout Library Browse (`ba-lib-01-plan-library-browse.png`):** Before (`origin/main`) opened straight into the season masthead and Week 1 list with no library view. After introduces the underline switcher (`Lộ trình | Thư viện bài tập`), search bar with unclipped `390px` placeholder, horizontally scrollable 9-category pills (`Tempo Z3` touches the right scroll boundary cleanly with `44px` height), Duration/Difficulty selects, live `72` count, and color-coded block previews (`30 phút · ~12 TSS · IF 0.49` and `35 phút · ~15 TSS · IF 0.50`).
2. **Expanded Workout Step & Watt Preview (`ba-lib-02-library-workout-detail.png`):** Expanding `Sweet Spot chuẩn mực 3×10p` (`53 phút · ~57 TSS · IF 0.80`) replaces the static weekly list with a coach note (`85-90 rpm`), `~513 kJ` energy estimate, all 7 steps scaled to the rider's `215 W` indoor FTP (`108–146 W`, `189–198 W`, `112–125 W`, `120→97 W`), date selector (`08/12/2026`), full-width volt `Gắn vào lịch` CTA, and `.ZWO`/`.ERG`/`.FIT` downloads (plus 1-tap Intervals.icu push when linked).
3. **Assigned Library Session on Today (`ba-lib-03-today-library-assigned.png`):** On `w1-d2` (`08/12/2026`), `Endurance Z2 Đều chân` (`50 phút`, `~36 TSS · IF 0.66`, 3 blocks) transitions to `Sweet Spot chuẩn mực 3×10p` (`53 phút`, `~57 TSS · IF 0.80`, 7 Sweet Spot blocks) with the `Thư viện WattFlow` header cue (`19:00–19:53` wrapping cleanly to line two on `390px`), full fueling/heat calibration, and 1-tap export (`.ERG` sits at the `844px` fold and `.FIT` plus `Pick from Workout Library` / `Revert to Default` sit below).

### Under-the-Hood Engineering & Reliability

- **Zero Schema Migration & Zero Extra Functions:** Library assignments persist in `cycles.custom_swaps_json` (`source: 'wattflow_library'`) and 1-tap cloud pushes reuse `POST /api/intervals?action=push-plan` (`7/12` Hobby functions).
- **Non-Destructive Separation:** Clearing external MyWhoosh/Intervals imports in Settings leaves library assignments untouched, and all 72 bilingual workouts pass [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs).
- **Verification Coverage:** Expanded [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs) §9 (all 72 IDs, 9 categories × 8, block duration/power invariants, recovery `kind: 'rest'`, `.ZWO`/`.ERG` export, filters, `sanitizeV2Data`, `wattflow` & `mywhoosh_sync` overrides) and added Playwright `E2E-8` across `390×844` / `1280×800` in [test-e2e-playwright.py](../../scripts/test-e2e-playwright.py); visual & code reviews conducted by same-family subagents *(same vendor, same priors, no external verifier ran)*.
