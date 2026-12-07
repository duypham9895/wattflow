# 2026-12-07: Đồng Bộ Lịch Tập Từ MyWhoosh (Intervals.icu & Nhập .JSON / .ZWO / .ERG)

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`d8a1d50` (`origin/main`, Trước nâng cấp)** và **`feat/mywhoosh-calendar-sync` (Sau nâng cấp)** trên khung di động `390×844 @ 2x` (ẩn thanh điều hướng cố định khi chụp từng màn hình, 0 lỗi console/runtime) với cùng dữ liệu mẫu (`nam`, `175 cm`, `FTP 220 W`, `Indoor FTP 215 W`, chu kỳ `Xây Sức Bền 12 Tuần`, `planSource: mywhoosh_sync` kèm 2 buổi MyWhoosh gắn vào `2026-12-07` và `2026-12-10`). Đợt cập nhật này bổ sung tuỳ chọn **Đồng bộ lịch tập từ MyWhoosh** hoàn toàn sạch bản quyền, không scrape nội dung độc quyền và không tăng số hàm Vercel Serverless.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt các nhóm nâng cấp

| Hạng mục | Trước (`origin/main`) | Sau (`feat/mywhoosh-calendar-sync`) | Tệp chính |
|---|---|---|---|
| Mô hình & Lưu trữ | Chỉ hỗ trợ lịch tự sinh của WattFlow; `CycleAdaptiveState` chỉ lưu `swappedPairs` và `rainOverrides` | Thêm `PlanSource` (`wattflow` \| `mywhoosh_sync`), `ImportedWorkoutOverride` vào `customSwaps.importedWorkouts`, cập nhật `sanitizeImportedWorkouts()` và giữ lại dữ liệu khi dọn chu kỳ trùng trong `bootstrap.ts` | [wattflow.ts](../../src/types/wattflow.ts), [storageMigration.ts](../../src/store/storageMigration.ts), [bootstrap.ts](../../api/bootstrap.ts) |
| Bộ đọc tệp MyWhoosh / `.ZWO` / `.ERG` | Chỉ xuất `.ZWO`/`.ERG`/`.FIT` một chiều, chưa đọc ngược tệp từ MyWhoosh | Tạo [mywhooshImport.ts](../../src/utils/mywhooshImport.ts) phân tích tệp JSON bài tự tạo (`WorkoutStepsArray` / `{ workouts: [...] }`), JSON lịch `TaskStartedTimeEpoc`, `.ZWO` (kể cả `IntervalsT`), `.ERG`/`.MRC`, kèm tự gán ngày tập trống tuần tự | [mywhooshImport.ts](../../src/utils/mywhooshImport.ts), [workoutBlocks.ts](../../src/utils/workoutBlocks.ts) |
| Kéo lịch hai chiều `Intervals.icu` | `/api/intervals` chỉ đẩy lịch đi (`push-plan`) và kéo hoạt động đã đạp (`sync`) | Mở rộng quyền đọc `CALENDAR:READ` và thêm nhánh `action=pull-plan` kéo bài tập `WORKOUT` từ `-7d..+35d`, tự bỏ qua bản ghi `wattflow:*` chống lặp vòng và chuẩn hoá từng pha `workout_doc.steps` | [providerPayloads.ts](../../api/_lib/providerPayloads.ts), [intervals.ts](../../api/intervals.ts) |
| Động cơ chu kỳ, Lịch `.ics` & Store | `cycleGenerator.ts` luôn trả bài mẫu cố định; chưa có nút nhập hay khôi phục bài gốc | Gắn lớp phủ `importedWorkouts` trước `assignOffBikeSessions()` (tự tránh xung đột lịch tạ Rønnestad và tính lại dinh dưỡng D08 theo khối thực tế), xuất tên/mô tả đúng sang `.ics` và thêm 4 hàm store | [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [icsExport.ts](../../src/utils/icsExport.ts), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx) |
| Giao diện & Câu chữ (`VI \| EN`) | Chỉ chọn `MyWhoosh` ở mục App Indoor | Thêm chọn nguồn giáo án ở Onboarding & Cài đặt, khối **Đồng bộ lịch tập từ MyWhoosh** trong Cloud Sync, nút kéo/nhập + nhãn `MyWhoosh` ở Lộ trình, huy hiệu & nút khôi phục bài gốc ở Hôm nay | [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx), [ProgressTab.tsx](../../src/components/ProgressTab.tsx), [CloudSyncSettings.tsx](../../src/components/CloudSyncSettings.tsx), [PlanTab.tsx](../../src/components/PlanTab.tsx), [TodayTab.tsx](../../src/components/TodayTab.tsx) |

### Đối chiếu từng màn hình

#### 1. Tab Cài đặt: Khối Đồng bộ lịch tập từ MyWhoosh (`CloudSyncSettings`)

![Before vs After Settings MyWhoosh Calendar Sync](./assets/2026-12-07/ba-mw-01-settings-mywhoosh-sync.png)

- **Bổ sung khu vực điều khiển `Đồng bộ lịch tập từ MyWhoosh` ngay dưới `Intervals.icu Hai Chiều`:** Bản trước (`origin/main`) chuyển thẳng từ thẻ `Intervals.icu` sang `Garmin Connect & Wahoo Cloud`. Bản mới thêm bộ chuyển nhanh 2 chế độ (`Giáo án tự động WattFlow` / `Đồng bộ lịch tập từ MyWhoosh`), bộ đếm trạng thái `2 buổi đã đồng bộ`, lịch chọn ngày bắt đầu `07/12/2026` cho tệp chưa có ngày, nút `Nhập tệp MyWhoosh (.JSON / .ZWO / .ERG)` chạy ngay cả khi ngoại tuyến, và nút `Xoá lịch đã đồng bộ`.
- **Ghi chú khung chụp:** Ảnh minh hoạ chế độ dùng trên máy nên vùng hướng dẫn hiển thị lời nhắc nối `Intervals.icu` để kéo lịch tự động; khi đăng nhập tài khoản đồng bộ và đã nối `Intervals.icu`, nút `Kéo lịch tập từ Intervals.icu` sẽ hiện ngay thay cho dòng nhắc này.

#### 2. Tab Lộ trình: Nút nhập lịch & Hiển thị bài MyWhoosh theo tuần (`PlanTab`)

![Before vs After Plan MyWhoosh Calendar](./assets/2026-12-07/ba-mw-02-plan-mywhoosh-calendar.png)

- **Hiện rõ bài tập đã gắn và tổng tải tuần cập nhật ngay lập tức:** Bản trước chỉ có nút `Xuất tệp lịch (.ics)` và hiển thị Tuần 1 theo bài mặc định (`Ramp Test` `30m`, tổng `4h 40m · ~220 TSS`). Bản mới bổ sung nút `Nhập tệp MyWhoosh (.json/.zwo)`, thanh thông báo `Đang dùng chế độ đồng bộ lịch tập từ MyWhoosh (2 buổi đã gắn vào chu kỳ)`, gắn nhãn `MyWhoosh` ở Thứ 2 (`07/12`: `MyWhoosh: Arabian Sweet Spot 3x10m · 51m`) và Thứ 5 (`10/12`: `MyWhoosh: AlUla Over-Unders · 46m`), đồng thời tự cộng lại tổng tuần lên `4h 52m · ~258 TSS`.
- **Ghi chú nhỏ:** Nút ở Lộ trình viết gọn `(.json/.zwo)` cho vừa hàng ngang trên màn hình `390px` trong khi vẫn nhận đủ cả `.erg`/`.mrc`; dòng `· ~220 TSS` / `· ~258 TSS` xuống hàng theo bố cục sẵn có từ trước.

#### 3. Tab Hôm nay: Chi tiết từng pha & Xuất file từ bài MyWhoosh (`TodayTab`)

![Before vs After Today Synced MyWhoosh Workout](./assets/2026-12-07/ba-mw-03-today-mywhoosh-workout.png)

- **Thay thế bài tập gốc bằng cấu trúc khối công suất thực của MyWhoosh:** Bản trước mở ngày `w1-d1` là `Ramp Test (Đo ngưỡng FTP)` (`30 phút`, `~36 TSS · IF 0.85`, 14 nấc tăng dần). Bản mới hiển thị huy hiệu `Đồng bộ từ MyWhoosh`, khung giờ `19:00–19:51`, tiêu đề `MyWhoosh: Arabian Sweet Spot 3x10m`, guồng `85–90 rpm`, tải `~56 TSS · IF 0.81`, biểu đồ 7 phân đoạn tương ứng đúng khối Sweet Spot đã nhập, giữ nguyên bộ nút `Tải .ZWO` / `.ERG` / `.FIT` (nút `.FIT` nằm dưới mép gấp `844px` khi căn sát đỉnh thẻ) cùng nút `Khôi phục bài WattFlow` bên trong mục điều chỉnh linh hoạt.

### Cải tiến nền (Kiến trúc sạch bản quyền, Lưu trữ & Kiểm thử)

- **Không thêm bảng DB và không tăng số Serverless Function:** `planSource` lưu trong `profiles.training_prefs_json` còn `importedWorkouts` lưu trong `cycles.custom_swaps_json` (tận dụng cột JSONB sẵn có, 0 migration phá vỡ tương thích). Nhánh `action=pull-plan` nằm gọn trong [api/intervals.ts](../../api/intervals.ts), giữ tổng số hàm Vercel không đổi (`7/12` gói Hobby).
- **Khử lặp vòng, Bảo vệ dữ liệu & Khớp sinh lý tự động:** `normalizeIntervalsPlannedEvent()` loại bỏ mọi bản ghi có `external_id` bắt đầu bằng `wattflow:` để tránh kéo ngược bài do chính WattFlow đẩy lên; chiều đẩy cũng bỏ qua các buổi nguồn `intervals_calendar` và lần kéo mới tự dọn buổi đã xoá trong cửa sổ `[windowStart, windowEnd]`. Chuyển về `Chế độ tự động WattFlow` tạm tắt lớp phủ MyWhoosh mà không xoá dữ liệu đã lưu; các bước thời lượng `0`/rỗng được bỏ qua trước khi kẹp `15s`; các nút đổi ngày/tránh mưa không tương thích được ẩn trên buổi đã gắn lịch MyWhoosh. Mọi bài nhập vào đều đi qua `inferArchetypeAndZones()` và `computeBlockMetrics()` trước `assignOffBikeSessions()` nên lịch tạ Rønnestad, tính calo theo khối (D08) và bù nhiệt độ (M3) tự động khớp 100%.
- **Kiểm chứng đầy đủ:** `npm run audit`, `test:send-email-hook`, `test:sync-emails`, `test:engine` (thêm bộ kiểm thử parser JSON/ZWO/ERG, phân bổ ngày tập trống, cycle override và `sanitizeV2Data`), `test:scenarios`, `test:connectors` (thêm kiểm thử `normalizeIntervalsPlannedEvent`), `typecheck`, `tsc -p tsconfig.api.json --noEmit`, `build`, `test:e2e` (Playwright `E2E-1..E2E-7`) đều vượt qua, cùng kiểm tra pixel 3 bộ ảnh trên khung `390×844 @ 2x` bởi subagent cùng họ model *(same vendor, same priors, no external verifier ran)*.

---

## English {#english}

Visual and functional comparison between **`d8a1d50` (`origin/main`, Before)** and **`feat/mywhoosh-calendar-sync` (After)** on a `390×844 @ 2x` mobile viewport (fixed bottom nav hidden per capture, zero console or page errors) with identical seeded guest state (`male`, `175 cm`, `220 W FTP`, `215 W Indoor FTP`, `12-Week Endurance Build`, `planSource: mywhoosh_sync` with two synced MyWhoosh sessions mapped to `2026-12-07` and `2026-12-10`). This release introduces a ToS-clean **Sync Calendar from MyWhoosh** option without scraping proprietary workouts or adding any extra serverless function.

### Executive Summary

| Area | Before (`d8a1d50`) | After (`feat/mywhoosh-calendar-sync`) | Key Files |
|---|---|---|---|
| Domain & Storage | Generated schedules only; `CycleAdaptiveState` held only `swappedPairs` and `rainOverrides` | Added `PlanSource` (`wattflow` \| `mywhoosh_sync`), `ImportedWorkoutOverride` in `customSwaps.importedWorkouts`, `sanitizeImportedWorkouts()`, and `isEmptySwaps()` cleanup protection in `bootstrap.ts` | [wattflow.ts](../../src/types/wattflow.ts), [storageMigration.ts](../../src/store/storageMigration.ts), [bootstrap.ts](../../api/bootstrap.ts) |
| Client MyWhoosh / `.ZWO` / `.ERG` Importer | Outbound `.ZWO`/`.ERG`/`.FIT` export only; no inbound parser | Added zero-dependency [mywhooshImport.ts](../../src/utils/mywhooshImport.ts) parsing MyWhoosh custom JSON (`WorkoutStepsArray` / `{ workouts }`), calendar JSON (`TaskStartedTimeEpoc`), `.ZWO` (`IntervalsT` included), and `.ERG`/`.MRC` with collision-free riding-day scheduling | [mywhooshImport.ts](../../src/utils/mywhooshImport.ts), [workoutBlocks.ts](../../src/utils/workoutBlocks.ts) |
| Intervals.icu Calendar Pull | `/api/intervals` supported outbound `push-plan` and activity/wellness `sync` only | Added `CALENDAR:READ` OAuth scope and `POST /api/intervals?action=pull-plan`, filtering `wattflow:*` echo events and flattening `workout_doc.steps` into structured blocks | [providerPayloads.ts](../../api/_lib/providerPayloads.ts), [intervals.ts](../../api/intervals.ts) |
| Planner, `.ics` & Store Actions | `cycleGenerator.ts` ignored external calendars; no import/clear store actions | Applies `importedWorkouts` overrides prior to `assignOffBikeSessions()` (preserving Rønnestad strength spacing, D08 fueling, and M3 heat derating), exports custom titles/notes to `.ics`, and exposes 4 store actions | [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [icsExport.ts](../../src/utils/icsExport.ts), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx) |
| Bilingual UI (`VI \| EN`) | Only `MyWhoosh` folder label under Indoor App | Added plan-source selector in Onboarding & Settings, dedicated **Sync Calendar from MyWhoosh** section in Cloud Sync, Plan pull/import buttons + `MyWhoosh` row tag, and Today source label + revert action | [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx), [ProgressTab.tsx](../../src/components/ProgressTab.tsx), [CloudSyncSettings.tsx](../../src/components/CloudSyncSettings.tsx), [PlanTab.tsx](../../src/components/PlanTab.tsx), [TodayTab.tsx](../../src/components/TodayTab.tsx) |

### Screen-by-Screen Changes

1. **Settings MyWhoosh Calendar Sync Panel (`CloudSyncSettings`)** ([ba-mw-01-settings-mywhoosh-sync.png](./assets/2026-12-07/ba-mw-01-settings-mywhoosh-sync.png)): Directly below `Intervals.icu Two-Way Sync`, Settings now adds `Sync Calendar from MyWhoosh` with a live synced counter (`2 buổi đã đồng bộ`), a 2-option toggle (`WattFlow Auto Plan` vs. `Sync Calendar from MyWhoosh`), an undated-file start date picker (`07/12/2026`), a file importer supporting `.JSON`, `.ZWO`, `.ERG`, and `.MRC` offline or signed in, and a `Clear Synced Workouts` button. In the captured offline guest state, the hint directs riders to connect `Intervals.icu` for automatic pulls; signed-in linked accounts see the one-tap pull CTA in place of the hint.
2. **Plan Tab Sync Controls & Weekly Ledger (`PlanTab`)** ([ba-mw-02-plan-mywhoosh-calendar.png](./assets/2026-12-07/ba-mw-02-plan-mywhoosh-calendar.png)): Replaces the standalone `.ics` button row with `.ics` plus `Import MyWhoosh (.json/.zwo)` (compact label for `390px` width while still accepting `.erg`/`.mrc`), adds the active-mode sync banner (`2 buổi đã gắn vào chu kỳ`), labels Monday (`07/12`) and Thursday (`10/12`) with `MyWhoosh` source cues (`MyWhoosh: Arabian Sweet Spot 3x10m` and `MyWhoosh: AlUla Over-Unders`), and recalculates Week 1 volume (`4h 40m / ~220 TSS` → `4h 52m / ~258 TSS`). The leading dot wrap on `· ~258 TSS` reflects pre-existing week-summary formatting.
3. **Today Tab Synced Workout Detail (`TodayTab`)** ([ba-mw-03-today-mywhoosh-workout.png](./assets/2026-12-07/ba-mw-03-today-mywhoosh-workout.png)): On `w1-d1`, the baseline `Ramp Test` (`30 min`, `~36 TSS · IF 0.85`, 14 ramp steps) is replaced by `MyWhoosh: Arabian Sweet Spot 3x10m` (`51 min`, `85–90 rpm`, `~56 TSS · IF 0.81`) with the `Synced from MyWhoosh` header cue, 7-bar proportional Sweet Spot block spectrum, full `.ZWO`/`.ERG`/`.FIT` re-export controls (with `.FIT` below the `844px` bottom fold once the top card padding is preserved), and a `Revert to WattFlow Workout` button inside the schedule adjustments panel.

### Under-the-Hood Engineering & Reliability

- **Zero DB Migration & Fixed Function Count:** `planSource` persists inside `profiles.training_prefs_json` and `importedWorkouts` persists inside `cycles.custom_swaps_json`, while `action=pull-plan` shares [api/intervals.ts](../../api/intervals.ts) so the deployment stays at 7 of 12 Hobby Vercel functions.
- **Echo Prevention, Safe Mode Switching & Physiology Parity:** `normalizeIntervalsPlannedEvent()` skips `wattflow:*` external IDs to prevent pull-side echoes, outbound Intervals pushes skip `intervals_calendar` entries, and fresh pulls reconcile deleted events inside `[windowStart, windowEnd]`. Toggling back to `WattFlow Auto Plan` suspends imported overrides non-destructively while retaining stored imports; zero/missing step durations are dropped before `15s` clamping; high-IF summary blocks normalize `powerPctLow <= powerPctHigh`; incompatible swap and rain-equivalent buttons stay hidden on date-pinned imports. All imported sessions pass through `inferArchetypeAndZones()` and `computeBlockMetrics()` before `assignOffBikeSessions()`, keeping Rønnestad strength spacing, D08 periodized fueling, and M3 heat derating aligned.
- **Verification Coverage:** Passed `npm run audit`, `test:send-email-hook`, `test:sync-emails`, `test:engine` (with unit tests for MyWhoosh custom JSON, calendar epoch tasks, `.ZWO` `IntervalsT`, `.ERG`, batch riding-day scheduling, cycle overrides, and `sanitizeV2Data`), `test:scenarios`, `test:connectors` (with `normalizeIntervalsPlannedEvent` unit checks), `typecheck`, `tsc -p tsconfig.api.json --noEmit`, `build`, and `test:e2e` (`E2E-1..E2E-7`), plus pixel-level subagent inspection of all three composites *(same vendor, same priors, no external verifier ran)*.
