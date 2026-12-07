# 2026-12-07: Mô Hình TID, 4 Giáo Án Đích Mới, Tự Gợi Ý 2:1 & Tạ Rønnestad (`feat/m4-m5-models-seasons-strength`)

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`ac04a85` (`origin/main`, Trước nâng cấp)** và **`feat/m4-m5-models-seasons-strength` (Sau nâng cấp)** trên khung di động `390×844 @ 2x` cùng bộ kịch bản `S3–S8` và Playwright `E2E-1`, `E2E-4`, `E2E-5`, `E2E-6` với cùng dữ liệu mẫu (`0` lỗi console hay pageerror).

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`ac04a85`) | Sau (`feat/m4-m5-models-seasons-strength`) | Tệp chính |
|---|---|---|---|
| Mô hình Phân bổ Cường độ `TID` (`D10` / `#27`) | Khóa cứng logic mặc định, chẩn đoán báo nhầm bẫy vùng xám khi người tập theo Sweet Spot Base | Thêm `TidModel` (`auto`, `polarized`, `pyramidal`, `sweet_spot`), ô chọn `#st-tid-model`, loại bỏ Tempo vùng xám ở `polarized` và nới ngưỡng chẩn đoán lên `45%` cho `sweet_spot` | [wattflow.ts](../../src/types/wattflow.ts), [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [diagnostics.ts](../../src/utils/diagnostics.ts), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Chu kỳ Quỹ giờ ít & Ngược mùa mưa (`D11` / `#28`) | Chưa có giáo án riêng cho người rảnh `3–5 giờ/tuần` và mùa mưa tập trainer trước | Thêm `time_crunched_8w` và tuỳ chọn `reversePeriodization` (`#st-reverse-periodization`): dồn bài cường độ trên máy ở nửa đầu, mở rộng nền hiếu khí ở nửa sau | [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx), [NewCycleModal.tsx](../../src/components/NewCycleModal.tsx), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Chu kỳ Gran Fondo 160 km & Leo dốc W/kg (`D12` / `#29`) | Trần cuối tuần dừng ở `180 phút`, thiếu bài tập guồng chậm chuyên leo đèo | Mở trần cuối tuần lên `240/300/360 phút` giúp `performance_12w` bung đường dài `240–300 phút`; thêm `climbing_8w` cùng bài `climbing_torque` (`55–65 rpm`, `86–94% FTP`) | [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [workoutBlocks.ts](../../src/utils/workoutBlocks.ts), [storageMigration.ts](../../src/store/storageMigration.ts) |
| Chu kỳ Đạp nhóm & Quay lại sau nghỉ (`D13` / `#30`) | Chưa có bài bứt tốc liên hồi hay nhịp vào guồng an toàn sau nghỉ dài/ốm | Thêm `group_ride_8w` (`30s Z6 125–135% + 90s Sweet Spot 88–92%`) và `return_to_ride_4w` giữ Z1–Z2 nhẹ ở tuần 1–2 rồi mới mở tải | [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [workoutBlocks.ts](../../src/utils/workoutBlocks.ts), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| Tự gợi ý xả tải `2:1` & Đạm Masters 50+ (`D14` / `#31`) | Phải tự đổi nhịp `2:1` thủ công trong Cài đặt, chưa tăng mức đạm cho người trên 50 tuổi | Thêm `deloadRecommendation` tự phân tích tuổi `>= 40/50`, `gender === 'female'`, mệt `>= 4/5`, bỏ buổi và `HRV/HR nghỉ`; bật banner 1 chạm đổi `2:1` (hoặc tạm ẩn `28 ngày`) và nâng đạm `>= 50` tuổi lên `1,9–2,2 g/kg` | [diagnostics.ts](../../src/utils/diagnostics.ts), [physiology.ts](../../src/utils/physiology.ts), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Tạ nặng Rønnestad & Giãn cơ ngày nghỉ (`D15` / `#32`) | Ngày nghỉ chưa có giáo án sức mạnh bổ trợ hoặc checklist phòng đau gối/lưng | Thêm `assignOffBikeSessions` xếp Tạ Rønnestad `2×/tuần` pha Nền và `1×/tuần` pha Duy trì (`>= 48 giờ` liên tuần, không đè bài nặng/đường dài) + `Mobility` 12 phút, interactive checklist tại `TodayTab`, nhãn `PlanTab` và `.ICS` | [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx), [PlanTab.tsx](../../src/components/PlanTab.tsx), [icsExport.ts](../../src/utils/icsExport.ts) |
| DB Migration & Kiểm thử tự động (`S3–S8`, `E2E-1/4/5/6`) | Ràng buộc `cycles_type_check` trên Postgres chỉ nhận 6 loại chu kỳ | Áp dụng migration [20261207_training_models_and_seasons.sql](../../supabase/migrations/20261207_training_models_and_seasons.sql) mở đủ `10` chu kỳ trên DB thật; thêm `S3–S8` và Playwright `E2E-1`, `E2E-4`, `E2E-5`, `E2E-6` | [schema.sql](../../supabase/schema.sql), [test-user-scenarios.mjs](../../scripts/test-user-scenarios.mjs), [test-e2e-playwright.py](../../scripts/test-e2e-playwright.py) |

### Đối chiếu từng màn hình (`390×844 @ 2x`)

#### 1. Tab Tiến độ → Cài đặt (`ProgressTab`): Chọn mô hình TID, Ngược mùa mưa & Tạ Rønnestad

![Before vs After Progress Settings TID & Reverse Periodization & Strength](./assets/2026-12-07/ba-01-m4-settings-models.png)

- **Ba tuỳ chọn huấn luyện mới ngay dưới `Nhịp xả tải`**: Bản Sau bên phải hiển thị đầy đủ danh sách thả xuống `Mô hình Phân bổ Cường độ (TID)` (`Phân cực 80/20 (Polarized)` kèm mô tả `80% Z1–Z2 thật nhẹ và 20% Z4–Z5 sắc nét; loại bỏ hoàn toàn Tempo vùng xám.`), hộp kiểm `Phân kỳ Ngược mùa mưa (Tập máy trước → Bền sau)` và hộp kiểm `Ghép Sức mạnh Nặng Rønnestad (25p)`.
- **Ghi chú khung chụp**: Ở `390px`, chữ cuối `sau)` của nhãn Ngược mùa mưa xuống dòng 2 gọn gàng; bên bản Trước phía trái chỉ còn mép dưới `~10px` của ô `MyWhoosh` ở đỉnh khung cuộn trong khi bản Sau căn lề đỉnh sạch hoàn toàn.

#### 2. Tab Tiến độ → Chẩn đoán (`ProgressTab`): Banner tự gợi ý nhịp xả tải `2:1`

![Before vs After Progress Diagnostics 2:1 Suggestion](./assets/2026-12-07/ba-02-m4-2to1-banner.png)

- **Cảnh báo thông minh dựa trên hồ sơ và tải tích luỹ**: Khi vận động viên Masters `52` tuổi ghi nhận ngày mệt mức `4–5/5`, khối `Gợi ý chuyển sang nhịp xả tải 2:1` nổi bật viền hổ phách ngay đầu mục Chẩn đoán với hai lý do sinh lý cụ thể.
- **Hai nút thao tác đủ chuẩn chạm `44px`**: `Chuyển ngay sang 2:1` (nền vôn chính) đặt cạnh `Để sau (28 ngày)` (viền tối phụ), cả hai nằm trọn trên một hàng cân đối, không cắt chữ hay che khuất thẻ chẩn đoán phía dưới.

#### 3. Tab Hôm nay (`TodayTab`): Thẻ Tạ nặng Rønnestad ngoài yên xe & checklist 4 bài

![Before vs After TodayTab Rønnestad Strength Off-Bike Checklist](./assets/2026-12-07/ba-03-m5-today-strength.png)

- **Lịch tập ngoài xe ngay trên ngày nghỉ**: Dưới `Checklist trước khi lên xe`, bản Sau hiển thị khối `Ngoài yên xe hôm nay` với nhãn `Rønnestad Sức mạnh`, thời lượng `25 phút`, tiêu đề `Sức mạnh Nặng Rønnestad (25p · Giai đoạn Nền)` và 4 bài tập kèm mức tạ/nhịp nghỉ (`Half Squat 90°` `3×5`, `Single-Leg RDL` `3×6 mỗi bên`, `Calf Raise` `3×6 hạ 3 giây`, `Dead-Bug / Plank nghiêng` `2×40 giây`).
- **Ghi chú khung chụp**: Tích chọn từng bài lưu trực tiếp vào `log.checklist['offbike_' + id]` giống checklist trước buổi đạp; bên bản Trước phía trái dòng đầu của ngày nghỉ bị cắt nửa dưới thanh đầu trang do khác chiều cao nội dung cuộn, còn bản Sau căn đầu khối sạch sẽ.

### Cải tiến nền (Phân tách an toàn, chuẩn hoá DB & lịch xuất `.ICS`)

- **Khoá khoảng cách an toàn qua ranh giới tuần (`assignOffBikeSessions`)**: Hệ thống theo dõi chỉ số ngày tuyệt đối (`weekIdx * 7 + dayOffset`) để không xếp 2 buổi `heavy_strength` cách nhau dưới `48 giờ` ngay cả khi vắt từ Chủ nhật sang Thứ hai, đồng thời tránh hoàn toàn ngày `key_intensity`, ngày đạp dài cuối tuần và ngày ngay trước buổi tập nặng.
- **Sắp thứ tự nhánh `workoutBlocks.ts` & Chuẩn hoá `storageMigration.ts`**: Đặt điều kiện `climbing_torque` / `group_ride_surge` trước nhánh rơi mặc định `talk_test_benchmark` để không bị trượt bài; mở rộng `VALID_CYCLE_TYPES` lên đủ 10 loại chu kỳ và nâng ngưỡng `weekendCapMin` lên `360 phút`.
- **Đồng bộ `isWeightCutCycleType` & Lịch `.ICS`**: Chuẩn hoá nhánh không ép cân trên `OnboardingWizard`, `NewCycleModal`, `PlanTab` và `ZonesTab`, đồng thời xuất thêm mục Tạ nặng Rønnestad vào tệp `.ICS`.

---

## English {#english}

Visual and behavioral comparison between **`ac04a85` (`origin/main`, Before)** and **`feat/m4-m5-models-seasons-strength` (After)** captured on a `390×844 @ 2x` mobile viewport alongside automated scenarios (`S3–S8`) and Playwright suites (`E2E-1`, `E2E-4`, `E2E-5`, `E2E-6`) with shared fixture state and zero console or page errors.

### Executive Summary

| Area | Before (`ac04a85`) | After (`feat/m4-m5-models-seasons-strength`) | Key Files |
|---|---|---|---|
| Intensity Distribution `TID` (`D10` / `#27`) | Single hardcoded mix; Diagnostics raised false grey-zone alerts for Sweet Spot athletes | Added `TidModel` (`auto`, `polarized`, `pyramidal`, `sweet_spot`), `#st-tid-model` picker, grey-zone Tempo stripping in `polarized`, and a `45%` Sweet Spot diagnostics threshold | [wattflow.ts](../../src/types/wattflow.ts), [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [diagnostics.ts](../../src/utils/diagnostics.ts), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Time-Crunched & Reverse Periodization (`D11` / `#28`) | No dedicated 3–5 h/wk schedule or wet-season indoor-first phase progression | Added `time_crunched_8w` (`3–5 h/wk`) and `reversePeriodization` (`#st-reverse-periodization`): front-loads indoor intensity before expanding late-cycle aerobic endurance | [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx), [NewCycleModal.tsx](../../src/components/NewCycleModal.tsx), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Gran Fondo 160 km & Climbing W/kg (`D12` / `#29`) | Weekend duration cap maxed out at `180m` with no low-cadence torque intervals | Raised `WEEKEND_CAPS` to `240/300/360m` unlocking `240–300m` Century progressions in `performance_12w`; added `climbing_8w` with `climbing_torque` (`55–65 rpm`, `86–94% FTP`) | [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [workoutBlocks.ts](../../src/utils/workoutBlocks.ts), [storageMigration.ts](../../src/store/storageMigration.ts) |
| Fast Group Ride & Return-to-Ride (`D13` / `#30`) | Missing surge-and-settle pack intervals and gentle post-illness comeback progression | Added `group_ride_8w` (`30s Z6 125–135% + 90s Sweet Spot 88–92%`) and `return_to_ride_4w` keeping W1–W2 strictly in easy Z1–Z2 before reintroducing load | [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [workoutBlocks.ts](../../src/utils/workoutBlocks.ts), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| Adaptive `2:1` Prompt & Masters `50+` Protein (`D14` / `#31`) | Athletes had to discover `2:1` manually in Settings; Masters `50+` used `40+` protein caps | Added `deloadRecommendation` evaluating age `>= 40/50`, `gender === 'female'`, `fatigue >= 4`, missed rides, and HRV/RHR alerts; added one-tap `2:1` switch banner (`28d` snooze) plus `1.9–2.2 g/kg` protein for age `>= 50` | [diagnostics.ts](../../src/utils/diagnostics.ts), [physiology.ts](../../src/utils/physiology.ts), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Rønnestad Strength & Knee/Back Mobility (`D15` / `#32`) | Rest days lacked off-bike strength structure or cycling mobility checklists | Added `assignOffBikeSessions` placing Rønnestad Heavy Strength `2×/wk` (Base) and `1×/wk` (Maintain) with `>= 48h` spacing across weeks and zero heavy-ride collisions, plus `12m` Mobility checklists on remaining rest days, `PlanTab` tag, and `.ICS` export | [cycleGenerator.ts](../../src/data/cycleGenerator.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx), [PlanTab.tsx](../../src/components/PlanTab.tsx), [icsExport.ts](../../src/utils/icsExport.ts) |
| DB Migration & Regression Coverage (`S3–S8`, `E2E-1/4/5/6`) | Postgres `cycles_type_check` allowed only 6 cycle types | Applied live migration [20261207_training_models_and_seasons.sql](../../supabase/migrations/20261207_training_models_and_seasons.sql) for all `10` cycle types; added Scenarios `S3–S8` and Playwright `E2E-1`, `E2E-4`, `E2E-5`, `E2E-6` | [schema.sql](../../supabase/schema.sql), [test-user-scenarios.mjs](../../scripts/test-user-scenarios.mjs), [test-e2e-playwright.py](../../scripts/test-e2e-playwright.py) |

### Screen-by-Screen Changes (`390×844 @ 2x`)

1. **Progress → Settings (`ProgressTab`) TID Picker, Reverse Periodization & Rønnestad Toggle** ([ba-01-m4-settings-models.png](./assets/2026-12-07/ba-01-m4-settings-models.png)):
   - Directly below `Deload Cadence`, After renders the `TID` select dropdown (`Polarized (80/20)` with explanatory subtitle), the `Reverse Periodization` checkbox (`#st-reverse-periodization`), and the `Heavy Strength` checkbox (`#st-include-strength`) with crisp dark-mode contrast.
   - Minor capture note: Before leaves a `~10px` edge of an upper select peek under the sticky header while After aligns cleanly; one trailing word wraps cleanly onto line 2 on the Vietnamese reverse-periodization label at `390px`.
2. **Progress → Diagnostics (`ProgressTab`) Adaptive `2:1` Recovery Auto-Suggestion** ([ba-02-m4-2to1-banner.png](./assets/2026-12-07/ba-02-m4-2to1-banner.png)):
   - Under identical top framing for a Masters `52`-year-old rider logging `4–5/5` fatigue, the amber `[data-testid="deload-2to1-banner"]` card surfaces physiological reasons above side-by-side `44px` controls (`Switch to 2:1` primary button + `Snooze (28d)` secondary outline).
3. **Today Tab (`TodayTab`) Off-Bike Rønnestad Heavy Strength Checklist** ([ba-03-m5-today-strength.png](./assets/2026-12-07/ba-03-m5-today-strength.png)):
   - Directly below the pre-ride checklist on non-riding strength days, After presents `[data-testid="today-offbike-section"]` (`Rønnestad Strength` / `25m`), phase rationale, and four `44px`-row interactive exercises (`Half Squat 90°`, `Single-Leg RDL`, `Slow Calf Raise`, `Dead-Bug / Side Plank`) persisted inside `log.checklist`.
   - Minor capture note: Before slices the top rest-day prose slightly under the sticky header due to scroll height delta while After frames the new section cleanly.

### Under-the-Hood Engineering & Reliability

- **Cross-Week `>= 48h` Spacing & Collision Guard (`assignOffBikeSessions`)**: Tracks absolute cycle day indices (`weekIdx * 7 + dayOffset`) so Sunday strength never collides with Monday strength or sits adjacent to `key_intensity` / weekend `long_outdoor` rides.
- **Migration & Schema Parity (`storageMigration.ts` & `workoutBlocks.ts`)**: Placed `climbing_torque` and `group_ride_surge` blocks ahead of the `talk_test_benchmark` fallback, expanded `VALID_CYCLE_TYPES` to all `10` cycle types, raised `weekendCapMin` validation to `360m`, and unified non-cut macro handling via `isWeightCutCycleType`.
