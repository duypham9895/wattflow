# 2026-12-11: Lịch Tập Chủ Yếu Indoor, Nâng Buổi Giữa Tuần & Ưu Tiên Giảm Cân (`feat/mostly-indoor-schedule`)

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`ff86a08` (`origin/main`, Trước nâng cấp)** và **`feat/mostly-indoor-schedule` (Sau nâng cấp)** trên khung di động `390×844 @ 2x` (`0` lỗi console hay runtime) với cùng dữ liệu khách đã kích hoạt (`nam`, `175 cm`, `FTP 220 W`, `Indoor FTP 215 W`, cân nặng `80 -> 74 kg`, chu kỳ `Nền tảng & Giảm cân 16 Tuần`, lịch rảnh `T2, T3, T5, T7, CN`, chế độ `Kết hợp Indoor + Outdoor`). Đợt nâng cấp này không thay đổi lược đồ cơ sở dữ liệu hay thêm Serverless Function.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt các nhóm nâng cấp

| Hạng mục | Trước (`ff86a08`) | Sau (`feat/mostly-indoor-schedule`) | Tệp chính |
|---|---|---|---|
| Tuỳ chọn ngày Outdoor trong Hybrid | Chế độ `Kết hợp Indoor + Outdoor` khoá cứng `2` buổi ngoài trời (`T5` và `T7` khi gom cụm, hoặc `T7` và `CN`) | Thêm `hybridOutdoorDays` (`null` mặc định `1` buổi cuối tuần = `4 Indoor + 1 Outdoor` / `80%` trong nhà, mảng `[]` giữ `0` buổi ngoài trời); thêm hàm `getDefaultMostlyIndoorOutdoorDays`, `getBalancedHybridOutdoorDays`, `resolveHybridOutdoorDays` và `computeHybridSplitSummary` | [wattflow.ts](../../src/types/wattflow.ts), [storageMigration.ts](../../src/store/storageMigration.ts), [cycleGenerator.ts](../../src/data/cycleGenerator.ts) |
| Nâng bài chất lượng Indoor giữa tuần | Nhánh `hybrid` tắt `secondaryQualityDay` (trừ chu kỳ ít giờ), khiến `T5` tụt về buổi đạp nhẹ nếu chuyển sang trong nhà | Khi số buổi ngoài trời ngoài đường dài bằng `0`, tự bật lại `secondaryQualityDay` trên máy giữa tuần (`Sweet Spot` hoặc `Threshold/VO2max` theo mô hình `TID`); giữ tách bạch ngày cường độ kế tiếp và ưu tiên buổi đường dài vào cuối tuần | [cycleGenerator.ts](../../src/data/cycleGenerator.ts) |
| Nhắc tháo lắp bánh sau thông minh | Logic chuyển đổi 1 xe chỉ xử lý hai trường hợp cứng; bật/tắt ngày tuỳ ý dễ mất nhắc lịch | Tính vòng tròn trên các ngày đạp thực tế (`outdoor -> indoor` gắn `mount`, `indoor -> outdoor` gắn `dismount` vào ngày liền trước), tự tắt khi toàn bộ buổi đều trong nhà | [cycleGenerator.ts](../../src/data/cycleGenerator.ts) |
| Giao diện chọn ngày & Ưu tiên giảm cân | Cài đặt và Onboarding chỉ có 1 hộp kiểm gom cụm chung chung; danh sách chu kỳ xếp `endurance_build_12w` lên đầu | Thêm khối chọn `Ngày đạp ngoài trời (Outdoor)` với tỷ lệ trực tiếp, hai nút chọn nhanh (`Chủ yếu Indoor (1 buổi ngoài)` / `Cân bằng (2 buổi ngoài)`) và dải nút từng ngày `In` / `Out` trong [ProgressTab.tsx](../../src/components/ProgressTab.tsx) + [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx); đưa `base_cut_16w` (`Nền tảng & Giảm cân 16 Tuần`) lên vị trí đầu tiên ở Onboarding và [NewCycleModal.tsx](../../src/components/NewCycleModal.tsx) | [ProgressTab.tsx](../../src/components/ProgressTab.tsx), [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx), [NewCycleModal.tsx](../../src/components/NewCycleModal.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |

### Đối chiếu từng màn hình (`390×844 @ 2x`)

#### 1. Cài đặt Lịch tập (`ProgressTab`): Khối chọn ngày Outdoor & tỷ lệ trong nhà

![Before vs After Progress Settings Mostly Indoor Picker](./assets/2026-12-11/ba-01-settings-mostly-indoor.png)

- **Bản trước (`ff86a08`, trái):** Bên dưới `Mô hình Phân bổ Cường độ (TID)`, chỉ có hai tuỳ chọn phân kỳ ngược và tạ nặng Rønnestad cùng hộp kiểm đơn `Gom cụm Indoor / Outdoor`; người dùng không thể giảm số buổi đạp ngoài trời xuống còn `1` hoặc `0` buổi trong chế độ kết hợp.
- **Bản mới (`feat/mostly-indoor-schedule`, phải):** Hiển thị khối `Ngày đạp ngoài trời (Outdoor)` kèm chỉ số `4 Indoor · 1 Outdoor (80% trong nhà)`, hai nút chọn nhanh `Chủ yếu Indoor (1 buổi ngoài)` (nền vôn đang chọn) / `Cân bằng (2 buổi ngoài)`, hàng nút từng ngày `T2 In`, `T3 In`, `T5 In`, `T7 Out` (viền xanh ngọc), `CN In`, ghi chú nâng bài chất lượng giữa tuần và hộp kiểm `Nhắc tháo lắp bánh sau (chung 1 xe)` ngay bên dưới.
- **Ghi chú khung chụp:** Để khung phải đặt trọn khối chọn mới phía trên thanh điều hướng dưới cùng, trang phải cuộn thấp hơn bản trái khoảng `140px` (dòng cuối mô tả `TID` nằm sát dưới thanh tiêu đề dính trên cùng).

#### 2. Tab Hôm nay (`TodayTab`): Thứ 5 Tuần 2 (`w2-d4`) nâng từ Outdoor Tempo lên Indoor Sweet Spot

![Before vs After Today Thursday Indoor Quality Upgrade](./assets/2026-12-11/ba-02-today-thu-indoor-quality.png)

- **Bản trước (`ff86a08`, trái):** Thẻ Thứ 5 (`17/12/2026`) mang viền xanh lá `NGOÀI TRỜI`, khung giờ `05:00–06:00`, bài `Sáng sớm: Z2 + 2×10p Tempo`, cự ly `25–28 km · 58 phút` và tải `~50 TSS · IF 0.72`.
- **Bản mới (`feat/mostly-indoor-schedule`, phải):** Thẻ Thứ 5 chuyển sang viền xanh dương `TRONG NHÀ · ERG`, khung giờ tối `19:00–19:50`, nâng lên bài chất lượng thứ 2 `Sweet Spot Intervals` (`48 phút`, `85–90 rpm`, `~49 TSS · IF 0.78`), giữ gọn hàng 4 nút nhiệt độ phía trên thanh điều hướng.
- **Ghi chú khung chụp:** Bản chụp đầu trang `scrollY = 0` tập trung vào phần đầu thẻ bài tập và bộ thông số mục tiêu; biểu đồ từng pha công suất và nút hoàn thành nằm tiếp bên dưới thanh đáy.

#### 3. Tab Lộ trình (`PlanTab`): Toàn cảnh Tuần 2 (`4 Indoor · 1 Outdoor`)

![Before vs After Plan Week 2 Mostly Indoor](./assets/2026-12-11/ba-03-plan-week2-mostly-indoor.png)

- **Bản trước (`ff86a08`, trái):** `Tuần 2` (`14/12 – 20/12 · 5h 10m (5 buổi) · ~231 TSS · Mục tiêu 79.3 kg`) xếp `3` chấm xanh dương (`T2, T3, CN`) và `2` chấm xanh lá (`T5 · 25–28 km Sáng sớm: Z2 + 2×10p Tempo`, `T7 · 38–43 km Long Ride Z2 Đốt mỡ Chủ lực`).
- **Bản mới (`feat/mostly-indoor-schedule`, phải):** `Tuần 2` (`14/12 – 20/12 · 5h (5 buổi) · ~230 TSS · Mục tiêu 79.3 kg`) chuyển thành `4` chấm xanh dương (`T2, T3, T5 Sweet Spot Intervals 48m, CN Phục hồi nhẹ trên Trainer`) và duy nhất `1` chấm xanh lá ở `T7` (`38–43 km Long Ride Z2 Đốt mỡ Chủ lực`).
- **Ghi chú khung chụp:** Hai khung căn thẳng đầu `Tuần 2` đến `Tuần 4` để đối chiếu đủ `7` ngày trong tuần; trên `Tuần 2` bản mới, do tổng thời lượng chẵn `5h`, dấu `·` trước `Mục tiêu 79.3 kg` rớt sang đầu dòng hai theo cách xuống dòng hiện có của `PlanTab`.

### Cải tiến nền & Kiểm chứng

- **Không thêm migration DB:** `hybridOutdoorDays` lưu trực tiếp bên trong cột `training_prefs_json` qua `parseTrainingPrefs` / `serializeTrainingPrefs` trong [storageMigration.ts](../../src/store/storageMigration.ts), tự động giữ tương thích ngược với dữ liệu Supabase và `localStorage` hiện có.
- **Gia cố logic từ vòng review độc lập:** Sau vòng rà soát code diff bởi subagent cùng họ model, đã bổ sung fallback đủ `2` ngày ngoài trời cho nút `Cân bằng (2 buổi ngoài)` khi lịch rảnh ít hơn `2` ngày thuộc cụm `T5–T7`, đưa `setHybridOutdoorDays` ra ngoài bộ cập nhật hàm trong `OnboardingWizard` (an toàn cho React StrictMode), truyền `null` ở nút `Chủ yếu Indoor` để tự bám theo ngày cuối tuần khi đổi lịch rảnh, giữ bài đường dài trên cuối tuần khi chọn `1` buổi ngoài trời giữa tuần và chặn xếp `tempo_outdoor` liền sau ngày cường độ `T2`.
- **Kiểm thử mở rộng:** Thêm mục `11` trong [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs), kịch bản `S11` trong [test-user-scenarios.mjs](../../scripts/test-user-scenarios.mjs) (kiểm tra cả nạp carb bảo vệ ngày tập nặng khi cắt calo) và kiểm thử trình duyệt `E2E-10` trên `390×844` (VI) + `1280×800` (EN) trong [test-e2e-playwright.py](../../scripts/test-e2e-playwright.py).
- **Ghi nhận minh bạch về kiểm chứng:** Đạt toàn bộ `npm run audit`, `npm run typecheck`, `npm run test:engine`, `npm run test:scenarios`, `npm run test:connectors`, `npm run build` và `npm run test:e2e`. Kiểm định ảnh Before/After và code diff do subagent cùng họ model thực hiện *(same vendor, same priors, no external verifier ran)*.

---

## English {#english}

Visual and scheduling comparison between **`ff86a08` (`origin/main`, Before)** and **`feat/mostly-indoor-schedule` (After)** captured on a `390×844 @ 2x` mobile viewport (`0` console or runtime errors) with identical seeded guest fixtures (`male`, `175 cm`, `220 W FTP`, `215 W Indoor FTP`, `80 -> 74 kg`, `16-Week Base & Weight Cut`, `[Mon, Tue, Thu, Sat, Sun]`, `hybrid` ride mode). This update requires zero database migrations and adds zero Serverless Functions.

### Executive Summary

| Area | Before (`ff86a08`) | After (`feat/mostly-indoor-schedule`) | Key Files |
|---|---|---|---|
| Customizable Hybrid Outdoor Days | `hybrid` mode locked riders to at least `2` outdoor days per week (`Thu + Sat` clustered, or `Sat + Sun` unclustered) | Added `hybridOutdoorDays` (`null` defaults to `1` weekend outdoor day = `4 Indoor + 1 Outdoor` / `80%` indoor; `[]` supports `0` outdoor rides while keeping `Indoor FTP`); added `getDefaultMostlyIndoorOutdoorDays`, `getBalancedHybridOutdoorDays`, `resolveHybridOutdoorDays`, and `computeHybridSplitSummary` | [wattflow.ts](../../src/types/wattflow.ts), [storageMigration.ts](../../src/store/storageMigration.ts), [cycleGenerator.ts](../../src/data/cycleGenerator.ts) |
| Midweek Indoor Quality Promotion | `hybrid` suppressed `secondaryQualityDay` outside `time_crunched_8w`, leaving midweek trainer swaps at Z2 endurance | When `outdoorNonLongCount === 0`, automatically enables `secondaryQualityDay` on a well-spaced midweek indoor ride (`Sweet Spot`, or `Threshold/VO2max` under Polarized); keeps weekend long rides anchored to weekends and avoids back-to-back moderate outdoor days | [cycleGenerator.ts](../../src/data/cycleGenerator.ts) |
| Circular 1-Bike Wheel-Swap Banners | Transition placement relied on rigid clustered day assumptions | Computes circular `mount` (`outdoor -> indoor`) and pre-ride `dismount` (`indoor -> outdoor`) reminders directly across active riding days, omitting banners automatically when `0` outdoor rides are selected | [cycleGenerator.ts](../../src/data/cycleGenerator.ts) |
| Settings UI, Onboarding & Cut Priority | Settings exposed only a single clustering checkbox; Onboarding & New Cycle lists placed `endurance_build_12w` first | Added `Outdoor Riding Days` picker with live `In/Out` percentage summary, `Mostly Indoor (1 Outdoor)` / `Balanced (2 Outdoor)` preset toggles, and per-day `In`/`Out` pills in [ProgressTab.tsx](../../src/components/ProgressTab.tsx) and [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx); prioritized `base_cut_16w` first in Onboarding and [NewCycleModal.tsx](../../src/components/NewCycleModal.tsx) | [ProgressTab.tsx](../../src/components/ProgressTab.tsx), [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx), [NewCycleModal.tsx](../../src/components/NewCycleModal.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |

### Screen-by-Screen Changes (`390×844 @ 2x`)

1. **Progress Settings (`ba-01-settings-mostly-indoor.png`):**
   - **Before (`ff86a08`, left):** Beneath `TID` and `Reverse Periodization` / `Heavy Strength`, only the `Cluster Indoor / Outdoor` checkbox appeared, offering no way to reduce weekly outdoor rides below `2`.
   - **After (`feat/mostly-indoor-schedule`, right):** Renders `Ngày đạp ngoài trời (Outdoor)` with live `4 Indoor · 1 Outdoor (80% trong nhà)` status, two 44px presets (`Chủ yếu Indoor (1 buổi ngoài)` active in lime vs. `Cân bằng (2 buổi ngoài)`), 5 per-day toggles (`T2 In`, `T3 In`, `T5 In`, `T7 Out` highlighted in emerald, `CN In`), explanatory hint copy, and the renamed `Nhắc tháo lắp bánh sau (chung 1 xe)` toggle directly underneath.
   - *Frame note:* The right pane is scrolled ~140px lower to center the new picker above the fixed bottom nav, leaving the trailing line of the TID helper text tucked under the sticky top header.
2. **Today Tab: Week 2 Thursday (`ba-02-today-thu-indoor-quality.png`):**
   - **Before (`ff86a08`, left):** `w2-d4` (`17/12/2026`) renders as a green `NGOÀI TRỜI` `05:00–06:00` session (`Sáng sớm: Z2 + 2×10p Tempo`, `25–28 km · 58 phút`, `~50 TSS · IF 0.72`).
   - **After (`feat/mostly-indoor-schedule`, right):** `w2-d4` transitions to a blue `TRONG NHÀ · ERG` `19:00–19:50` session (`Sweet Spot Intervals`, `48 phút`, `85–90 rpm`, `~49 TSS · IF 0.78`), keeping all 4 climate buttons visible above the bottom nav.
   - *Frame note:* Initial `scrollY = 0` framing highlights the workout card masthead and targets; the power block chart and completion action sit below the fold.
3. **Plan Tab: Week 2 Overview (`ba-03-plan-week2-mostly-indoor.png`):**
   - **Before (`ff86a08`, left):** `Tuần 2` (`14/12 – 20/12 · 5h 10m (5 buổi) · ~231 TSS`) mixes `3` blue indoor dots (`T2, T3, CN`) with `2` green outdoor dots (`T5 · 25–28 km` Tempo, `T7 · 38–43 km` Long Z2).
   - **After (`feat/mostly-indoor-schedule`, right):** `Tuần 2` (`14/12 – 20/12 · 5h (5 buổi) · ~230 TSS`) shifts to `4` blue indoor dots (`T2`, `T3`, `T5 · 48m Sweet Spot Intervals`, `CN`) and `1` green outdoor dot (`T7 · 38–43 km Long Ride Z2 Đốt mỡ Chủ lực`).
   - *Frame note:* Because `5h` omits `:00m`, line wrapping moves `· Mục tiêu 79.3 kg` onto line 2 with a leading middot per existing `PlanTab` typography.

### Under-the-Hood Engineering & Verification

- **Schema-Free Persistence:** Stores `hybridOutdoorDays` inside `training_prefs_json` via `parseTrainingPrefs` / `serializeTrainingPrefs` in [storageMigration.ts](../../src/store/storageMigration.ts), ensuring full backward compatibility with existing Supabase profiles and `localStorage` backups.
- **Hardened via Diff Review:** Addressed same-vendor code review findings by ensuring `getBalancedHybridOutdoorDays` always finds `2` distinct outdoor days on 3–6 day schedules, moving `setHybridOutdoorDays` outside `setWeeklyDays` state updaters for React StrictMode safety, storing `null` when clicking the `Mostly Indoor` preset so weekly-day edits auto-rebalance weekend outdoor selection, anchoring `longDay` to weekends even with weekday-only outdoor overrides, and guarding adjacent `tempo_outdoor` sessions against stacking back-to-back with `key_intensity`.
- **Verification Coverage:** Added unit section §11 in [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs), Scenario `S11` in [test-user-scenarios.mjs](../../scripts/test-user-scenarios.mjs) (verifying `base_cut_16w` periodized carb protection alongside 4 Indoor + 1 Outdoor rides), and Playwright `E2E-10` across `390×844` (VI) and `1280×800` (EN) in [test-e2e-playwright.py](../../scripts/test-e2e-playwright.py). Passed `npm run audit`, `npm run typecheck`, `npm run test:engine`, `npm run test:scenarios`, `npm run test:connectors`, `npm run build`, and `npm run test:e2e`. Visual and diff reviews ran via same-family subagents *(same vendor, same priors, no external verifier ran)*.
