# 2026-12-07: D08 Chuẩn hoá Sàn RED-S theo Khối Nạc Boer, kJ theo Khối Bài & Phân loại Đường Dài 90p

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`ac04a85` (Trước cập nhật, sau PR #57)** và nhánh **`feat/coach-d08-periodized-nutrition` (Sau cập nhật)** trên động cơ sinh lý `physiology.ts`, giao diện `TodayTab.tsx` và `ZonesTab.tsx`, bộ từ điển `vi.ts`/`en.ts`, kiểm thử `test-endurance-engine.mjs` + `test-user-scenarios.mjs`, hồ sơ nghiên cứu [CR-2026-12-07-D08](../coaching-research/entries/2026-12-07-d08-periodized-nutrition.md), cùng **3 bộ ảnh đối chiếu** chụp trên khung di động `390px` (`@2x`, ẩn thanh điều hướng cố định khi chụp từng khối) với cùng bộ dữ liệu mẫu (nam `74 kg`, `173 cm`, `birthYear: 1994`, chu kỳ `cut_12w` `78 -> 72 kg`, `NEAT vừa`, `FTP = 220 W`, `Indoor FTP = 215 W`, hồ sơ `power` + `hybrid`).

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm thay đổi

| Hạng mục | Trước (`ac04a85`, PR #57) | Sau (`feat/coach-d08-periodized-nutrition`) | Tệp chính |
|---|---|---|---|
| Sàn an toàn chống RED-S theo khối nạc (FFM) | Dùng hệ số tổng cân nặng (`weight × 26/28`) cộng ép cứng `minCarbG` vượt ngân sách, khiến người thừa cân (`90 kg` nam / `78 kg` nữ) bị đẩy sang **thặng dư calo ngày nghỉ** và người leo dốc gầy (`58 kg`) bị bảo vệ thiếu | Bổ sung `estimateLeanBodyMassKg()` (Boer 1984, chặn `NaN`, kẹp `[42% nữ / 48% nam, 90%]`), khoá sàn lâm sàng `>= 30 kcal/kg FFM/ngày`, kẹp trần thâm hụt ngày nghỉ `-600 kcal`, không ép `minCarbG` vượt ngân sách calo và xuất `estimatedFfmKg`, `estimatedEaKcalPerKgFfm`, `eaStatus` | [physiology.ts](../../src/utils/physiology.ts) |
| Công cơ học theo khối bài & kJ thực tế trong ngày | `estimateDayRideKcal()` bỏ qua `plannedBlocks`, nhân toàn bộ buổi bằng hệ số đỉnh vùng (`SS = 0,86`, `Z4 = 0,92`) làm phồng calo buổi nặng `15–28%`; `TodayTab` không đọc kJ thực tế ngày tập | Ưu tiên tính `1 kJ ≈ 1 kcal` trực tiếp trên `plannedBlocks` + `effectiveFtp` cho cả `TodayTab` và `ZonesTab`; nối `actualDayRideKcal` (`windowDays: 1`, kẹp `6.000 kcal`), tự nâng dải carb khi ngày nghỉ phát sinh buổi đạp thực tế và mở trần carb ACSM `<= 12 g/kg` trên buổi đốt rất lớn | [physiology.ts](../../src/utils/physiology.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx) |
| Phân loại Đường dài (`>= 90p`), Tempo & Deload | Ngưỡng `>= 110 phút` làm rơi buổi `Long Ride 95p` sang `Z2 Nhẹ` (nhận đủ thâm hụt `-550 kcal`), chưa loại `isDeload` và bỏ sót `outdoor_thu_tempo` / `plannedIf >= 0,78` | Tách `long_ride` từ `>= 90p` (hoặc `>= 75p` cho `outdoor_sat_long` / `gran_fondo_sat`, trừ tuần `isDeload`); đưa `outdoor_thu_tempo`, `indoor_tempo_equiv`, `plannedIf >= 0,78` vào `key_intensity` | [physiology.ts](../../src/utils/physiology.ts) |
| Hiển thị `TodayTab` & Ma trận tuần thực `ZonesTab` | `TodayTab` chưa hiện calo đốt của buổi đạp và dấu thập phân chưa theo locale; `ZonesTab` tính cứng thời lượng `60/65/150p` thay vì tuần tập thực và chưa hiện dòng báo sàn RED-S | `TodayTab` xếp gọn tiêu đề 2 dòng (`Nạp năng lượng hôm nay` + `kcal` căn phải, `bậc ngày · Đạp ~kcal` căn trái), chuẩn hoá dấu thập phân `vi-VN`/`en-US`, thêm nhắc vùng `EA` thận trọng; `ZonesTab` neo theo tuần `!isDeload && !hasFtpTest` tính kJ từng khối (giữ đơn điệu 4 bậc dưới trần phút chặt), hiện calo đốt từng bậc và thông báo sàn `≥ 30 kcal/kg khối nạc` | [TodayTab.tsx](../../src/components/TodayTab.tsx), [ZonesTab.tsx](../../src/components/ZonesTab.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| Hồ sơ nghiên cứu & kiểm thử hồi quy | Chưa có hồ sơ khoa học D08 (`validate-research --strict-vi`) và chưa kiểm thử người thừa cân/béo phì cắt cân, bài `plannedBlocks`, buổi nghỉ phát sinh kJ | Bổ sung [CR-D08](../coaching-research/entries/2026-12-07-d08-periodized-nutrition.md) (`10` tài liệu tham chiếu / `20` mục URL/DOI trong evidence vault) cùng bộ test mở rộng tại `test-endurance-engine.mjs` và `test-user-scenarios.mjs` | [2026-12-07-d08-periodized-nutrition.md](../coaching-research/entries/2026-12-07-d08-periodized-nutrition.md), [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs), [test-user-scenarios.mjs](../../scripts/test-user-scenarios.mjs) |

#### 1. Tab Hôm nay: Buổi nặng trong nhà (`TodayTab · Sweet Spot 48p`)

![Before vs After Today Key Intensity](./assets/2026-12-07/ba-d08-01-today-intensity.png)

- **Chính xác hoá năng lượng buổi tập theo từng phân đoạn (`plannedBlocks`):** Bản trước nhân toàn bộ `48 phút` bằng hệ số `0,86` của đỉnh Sweet Spot nên đẩy mục tiêu lên `2.540 kcal` (`368 g` tinh bột). Bản mới tính công cơ học thật qua các pha khởi động, khối chính, nghỉ giữa tổ và thả lỏng (`Đạp ~445 kcal`), hiệu chỉnh mục tiêu chuẩn về `2.452 kcal`, `Tinh bột 346 g` (`4,7 g/kg`), giữ nguyên `Đạm 141 g` và `Béo 56 g`.
- **Tiêu đề 2 dòng gọn gàng và chuẩn locale:** Dòng 1 đặt `Nạp năng lượng hôm nay` căn trái với `2.452 kcal` căn phải thẳng mép bảng; dòng 2 đặt `Bài nặng · Đạp ~445 kcal` ngay dưới tiêu đề, hiển thị dấu phẩy thập phân `4,7 g/kg` đúng chuẩn tiếng Việt.

#### 2. Tab Hôm nay: Sửa lỗi phân loại Đường dài 95 phút (`TodayTab · Long Ride`)

![Before vs After Today Long Ride](./assets/2026-12-07/ba-d08-02-today-long-ride.png)

- **Không còn xếp nhầm buổi Đường dài Thứ 7 sang `Z2 Nhẹ`:** Trên bản trước (`ac04a85`), buổi Thứ 7 `95 phút` (nền `90p` + `+5p` tiến triển tuần 2) vẫn rơi dưới ngưỡng `110 phút` nên bị gán nhãn `Z2 Nhẹ`, chịu đủ thâm hụt cắt cân (`2.740 kcal`, chỉ `355 g` tinh bột = `4.8 g/kg`, đội `84 g` chất béo và bật cảnh báo hổ phách RED-S).
- **Bảo vệ trọn vẹn năng lượng và tinh bột cho đường dài:** Bản mới phân loại chính xác sang `Đường dài · Đạp ~823 kcal`, nâng mục tiêu lên `3.024 kcal`, `Tinh bột 489 g` (`6,6 g/kg`), `Đạm 141 g`, `Béo 56 g`, kèm dòng vạch xanh bảo vệ tinh bột cho đường dài.

#### 3. Tab Vùng tập: Sàn Boer FFM & Tuần tập thực (`ZonesTab`)

![Before vs After Zones Periodized Matrix](./assets/2026-12-07/ba-d08-03-zones-periodized.png)

- **Sửa phồng calo ngày nghỉ và khớp 1-1 công cơ học theo khối bài tuần thực:** Bản trước gán cứng ngày nghỉ `1.924 kcal` (do lấy `74 × 26`) và đường dài `150p` (`3.488 kcal`, `605 g` carb) dù buổi Thứ 7 thực tế của tuần 2 là `95p`. Bản mới áp dụng khối nạc Boer (`57,1 kg` → sàn `30 kcal/kg FFM = 1.713 kcal`) cùng công cơ học từng khối bài ở tuần tập chuẩn không test FTP:
  - `Ngày nghỉ`: `1.713 kcal` · `C 161g (2,2 g/kg) · P 141g · F 56g · Nghỉ đạp`
  - `Z2 Nhẹ`: `2.112 kcal` · `C 261g (3,5 g/kg) · P 141g · F 56g · Đạp ~399 kcal`
  - `Bài nặng`: `2.500 kcal` · `C 358g (4,8 g/kg) · P 141g · F 56g · Đạp ~492 kcal`
  - `Đường dài`: `3.024 kcal` · `C 489g (6,6 g/kg) · P 141g · F 56g · Đạp ~823 kcal` (khớp tuyệt đối với `TodayTab` ở Ảnh 2)
- **Minh bạch khi sàn chống RED-S kích hoạt:** Dòng vạch trái màu hổ phách ngay dưới bảng xác nhận sàn `≥ 30 kcal/kg khối nạc` đã tự nâng `Ngày nghỉ` từ mức thô `1.599 kcal` (`2.199 - 600`) lên `1.713 kcal` để bảo vệ hồi phục và nội tiết.

### Cải tiến nền (Dữ liệu, Tương thích 3 tầng cảm biến & Kiểm tra tự động)

- **Không đổi schema lưu trữ:** Bảo toàn 100% tương thích ngược với `wattflow_data_v2`, `supabase/schema.sql`, toàn bộ `data-testid` của M3 (`today-fueling-strip`, `on-bike-fueling-strip`, `zones-periodized-tiers`) và chữ ký cũ của `calcNutrition()` / `calcDayFueling()` / `estimateDayRideKcal()`.
- **An toàn kJ đo thật & chống nhiễu cảm biến:** `TodayTab` đọc `computeRecentDailyRideBurnKcal({ windowDays: 1, todayIso: selectedDay.date })` nên nếu người tập phát sinh một buổi đạp `900 kJ` vào ngày nghỉ theo lịch, hệ thống vẫn cộng năng lượng thực tế để tránh sập `EA < 15 kcal/kg FFM`, đồng thời kẹp trần chống nhiễu cảm biến ở `6.000 kcal`.
- **Kiểm chứng đa tầng:** Đạt `validate-research.mjs validate --strict-vi`, `npm run audit`, `npm run test:send-email-hook`, `npm run test:sync-emails`, `npm run test:engine`, `npm run test:scenarios`, `npm run test:connectors`, `npm run typecheck`, `npx tsc -p tsconfig.api.json --noEmit`, `npm run build`, cùng Playwright kiểm tra 42 cấu hình (`320–1440px`, `VI | EN`, gồm `rpe` và nữ cắt cân sâu) cho `0` lỗi console, `0px` tràn ngang, `0` chồng lấn và `0` chữ `< 13px`. *(Ảnh Before/After được subagent Gemini độc lập kiểm tra pixel; same vendor, same priors, no external verifier ran.)*

---

## English {#english}

Visual and functional comparison between **`ac04a85` (Before, post-PR #57)** and branch **`feat/coach-d08-periodized-nutrition` (After)** across `physiology.ts`, `TodayTab.tsx`, `ZonesTab.tsx`, `vi.ts`/`en.ts`, `test-endurance-engine.mjs` + `test-user-scenarios.mjs`, research report [CR-2026-12-07-D08](../coaching-research/entries/2026-12-07-d08-periodized-nutrition.md), and **3 paired mobile composites** (`390px @ 2x`, fixed navigation chrome hidden during section captures) using identical seeded state (`male`, `74 kg`, `173 cm`, `birthYear: 1994`, `cut_12w` `78 -> 72 kg`, `moderate NEAT`, `FTP = 220 W`, `Indoor FTP = 215 W`, `power` + `hybrid`).

### Executive Summary

| Area | Before (`ac04a85`, PR #57) | After (`feat/coach-d08-periodized-nutrition`) | Key Files |
|---|---|---|---|
| Boer FFM RED-S Floor & Energy Availability | Used total-bodyweight heuristic (`weight × 26/28`) and forced `minCarbG` above calorie budget, pushing overweight riders (`90 kg` male / `78 kg` female) into a **rest-day surplus** while under-protecting lean `58 kg` climbers | Added `estimateLeanBodyMassKg()` (Boer 1984, `NaN`-safe, `[42% female / 48% male, 90%]` bounds), clinical `>= 30 kcal/kg FFM/day` floor, `-600 kcal` rest-day deficit cap, budget-safe `minCarbG`, and exposed `estimatedFfmKg`, `estimatedEaKcalPerKgFfm`, `eaStatus` | [physiology.ts](../../src/utils/physiology.ts) |
| Block-Accurate Mechanical kJ & Single-Day Measured Burn | `estimateDayRideKcal()` ignored `plannedBlocks` and multiplied full duration by peak-zone `ZONE_IF_MULT` (`+15–28%` inflation on intervals); `TodayTab` ignored single-day measured kJ | Computes exact `1 kJ ≈ 1 kcal` work across `plannedBlocks` + `effectiveFtp` on both `TodayTab` and `ZonesTab`; wires single-day `actualDayRideKcal` (`windowDays: 1`, clamped at `6,000 kcal`), promotes carbs on unscheduled rest-day rides, and scales carb ceiling up to ACSM `12 g/kg` on extreme burns | [physiology.ts](../../src/utils/physiology.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx) |
| 90m+ Long Ride, Tempo & Deload Tier Fixes | `>= 110 min` threshold misclassified 95-minute Saturday Long Rides as `Easy Z2` (applying full `-550 kcal` deficit), ignored `isDeload`, and missed `outdoor_thu_tempo` / `plannedIf >= 0.78` | Classifies `!isDeload && (durationMin >= 90 \|\| (longArchetype && durationMin >= 75))` as `long_ride`, and includes `outdoor_thu_tempo`, `indoor_tempo_equiv`, and `plannedIf >= 0.78` in `key_intensity` | [physiology.ts](../../src/utils/physiology.ts) |
| `TodayTab` Header & Real-Week `ZonesTab` Matrix | `TodayTab` omitted ride burn and locale decimal formatting; `ZonesTab` hardcoded `60/65/150m` durations and lacked RED-S floor notice | Clean 2-line header on `TodayTab` (`Daily Nutrition Target` + flush-right `kcal`, `tier · Ride ~kcal` below), locale-formatted `g/kg`, cautious `EA` note; `ZonesTab` anchors tiers to block-accurate burns from a `!isDeload && !hasFtpTest` week (preserving 4-tier monotonicity under tight caps), displays ride burn per tier, and surfaces the `≥ 30 kcal/kg FFM` notice | [TodayTab.tsx](../../src/components/TodayTab.tsx), [ZonesTab.tsx](../../src/components/ZonesTab.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| Peer-Reviewed Research & Regression Suite | Lacked verified D08 research document and regression tests for overweight/obese cuts, `plannedBlocks` kJ, and unscheduled rest-day rides | Shipped [CR-D08](../coaching-research/entries/2026-12-07-d08-periodized-nutrition.md) (`10` unique references / `20` URL/DOI vault entries) plus expanded tests in `test-endurance-engine.mjs` and `test-user-scenarios.mjs` | [2026-12-07-d08-periodized-nutrition.md](../coaching-research/entries/2026-12-07-d08-periodized-nutrition.md), [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs), [test-user-scenarios.mjs](../../scripts/test-user-scenarios.mjs) |

### Screen-by-Screen Changes

1. **Today Tab: Indoor Key Intensity (`48m Sweet Spot`)** ([ba-d08-01-today-intensity.png](./assets/2026-12-07/ba-d08-01-today-intensity.png)): Replaces peak-zone `0.86` over-estimation across the 48-minute workout (`2,540 kcal`, `368 g` carbs) with exact block-by-block mechanical kJ (`Ride ~445 kcal`), calibrating the daily target to `2,452 kcal`, `346 g` carbs (`4,7 g/kg` in `vi-VN`), `141 g` protein, and `56 g` fat inside a clean 2-line header (`Nạp năng lượng hôm nay` + flush-right `2.452 kcal` above `Bài nặng · Đạp ~445 kcal`).
2. **Today Tab: 95-Minute Saturday Long Ride Fix** ([ba-d08-02-today-long-ride.png](./assets/2026-12-07/ba-d08-02-today-long-ride.png)): Fixes the misclassification where Week 2's 95-minute Saturday Long Ride (`90m` base + `+5m` progression) fell under `Easy Z2` (`2,740 kcal`, `355 g` carbs, `84 g` fat, amber RED-S alert) on `ac04a85`. The updated tier engine classifies it accurately as `Long Ride · Ride ~823 kcal`, lifting daily intake to `3,024 kcal` and `489 g` carbs (`6,6 g/kg`) with zero cut deficit and clean `56 g` fat.
3. **Zones Tab: Boer FFM & Block-Accurate Real Training Week Matrix** ([ba-d08-03-zones-periodized.png](./assets/2026-12-07/ba-d08-03-zones-periodized.png)): Moves from total-weight rest-day inflation (`1,924 kcal`) and static `150m` Long Ride (`3,488 kcal`) to Boer FFM (`57.1 kg` -> `1,713 kcal` rest floor, lifted safely from raw `1,599 kcal`) and block-accurate burns from the rider's actual non-FTP-test training week (`Rest 1,713 kcal`, `Easy Z2 2,112 kcal · Ride ~399 kcal`, `Intensity 2,500 kcal · Ride ~492 kcal`, `Long Ride 3,024 kcal · Ride ~823 kcal` matching Screen 2 exactly), accompanied by the amber `≥ 30 kcal/kg FFM` safety note.

### Under-the-Hood Improvements

- **Zero breaking changes:** Preserves 100% compatibility with `wattflow_data_v2`, `supabase/schema.sql`, all M3 `data-testid` selectors (`today-fueling-strip`, `on-bike-fueling-strip`, `zones-periodized-tiers`), and existing `calcNutrition` / `calcDayFueling` / `estimateDayRideKcal` signatures.
- **Measured single-day kJ & telemetry spike protection:** `TodayTab` passes single-day measured ride burn (`computeRecentDailyRideBurnKcal({ windowDays: 1, todayIso: selectedDay.date })`, clamped at `6,000 kcal`) into `calcDayFueling()` so unscheduled rides on planned rest days never trigger severe acute RED-S (`EA` dropping under `15 kcal/kg FFM`) while corrupt power spikes cannot prescribe impossible intake.
- **Verification:** Passed `validate-research.mjs validate --strict-vi`, `npm run audit`, `npm run test:send-email-hook`, `npm run test:sync-emails`, `npm run test:engine`, `npm run test:scenarios`, `npm run test:connectors`, `npm run typecheck`, `npx tsc -p tsconfig.api.json --noEmit`, `npm run build`, and 42 Playwright DOM checks (`320–1440px`, `VI | EN`, including `rpe` and steep female cut) with `0` console errors, `0px` horizontal overflow, `0` sibling overlap, and `0` text `< 13px`. *(All 3 composites pixel-verified by a dedicated Gemini subagent; same vendor, same priors, no external verifier ran.)*
