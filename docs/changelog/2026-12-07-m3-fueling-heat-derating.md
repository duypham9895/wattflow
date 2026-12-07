# 2026-12-07: Chia Dinh Dưỡng Theo Ngày, Nạp Carb Trên Yên & Giảm Watt Theo Nhiệt Độ (`feat/m3-periodized-fueling-heat-derating`)

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`232ca7b` (`origin/main`, Trước nâng cấp)** và **`feat/m3-periodized-fueling-heat-derating` (Sau nâng cấp)** trên khung di động `390×844 @ 2x` cùng bộ kịch bản `S1–S2` và Playwright `E2E-2` với cùng bộ dữ liệu mẫu (`76.0 kg`, `FTP 250 W`, chu kỳ `base_cut_16w`, chế độ nhiệt `hot_humid`) và `0` lỗi console hay pageerror.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`232ca7b`) | Sau (`feat/m3-periodized-fueling-heat-derating`) | Tệp chính |
|---|---|---|---|
| Giảm công suất theo nhiệt & độ ẩm (`D09` / `#26`) | Không điều chỉnh Watt khi trời nóng ẩm hoặc đạp phòng kín; mọi ngày dùng chung một ngưỡng FTP | Thêm `ClimateMode` (`cool`, `warm_humid -3%`, `indoor_warm -5% chỉ ngày indoor`, `hot_humid -8%`), hàm `getHeatDeratingPct` và `getEffectiveFtp` chảy thẳng vào khối bài, `SessionTimer`, nút xuất `.ERG`/`.FIT` và vùng tập | [wattflow.ts](../../src/types/wattflow.ts), [physiology.ts](../../src/utils/physiology.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx), [ZonesTab.tsx](../../src/components/ZonesTab.tsx) |
| Chia calo & tinh bột theo ngày (`D08` / `#25`) | Chỉ tính một mức calo mục tiêu cố định cho cả tuần | Thêm `classifyDayFuelingTier`, `estimateDayRideKcal` và `calcDayFueling` theo nguyên tắc *Fuel for the Work Required*: dồn thâm hụt vào ngày Nghỉ / Z2 nhẹ, giữ cao tinh bột ở buổi nặng / đường dài và bảo vệ ngưỡng RED-S + chất béo nội tiết | [physiology.ts](../../src/utils/physiology.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx), [ZonesTab.tsx](../../src/components/ZonesTab.tsx) |
| Nạp tinh bột, nước & muối trên yên (`D09` / `#26`) | Chỉ ghi nhắc nhở ăn nhẹ cố định trước khi lên xe | Thêm `calcOnBikeFueling` tính động `0–90 g/h` tinh bột (bật gợi ý tỉ lệ đôi `glucose:fructose 1:0,8` khi `> 60 g/h`), `550–950 ml/h` nước (`số bình 500ml`) và `450–950 mg/h` natri theo thời lượng, vùng tập và môi trường | [physiology.ts](../../src/utils/physiology.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx) |
| Lưu trữ hồ sơ & kiểm thử tự động (`S1–S2`, `E2E-2`) | Chưa có tuỳ chọn khí hậu trong `TrainingPrefs` và kịch bản M3 | Nối `climateMode` vào `TrainingPrefs` (`training_prefs_json`), bổ sung kịch bản `S1`, `S2` và Playwright `E2E-2` hai ngôn ngữ `390px` & `1280px` | [storageMigration.ts](../../src/store/storageMigration.ts), [test-user-scenarios.mjs](../../scripts/test-user-scenarios.mjs), [test-e2e-playwright.py](../../scripts/test-e2e-playwright.py) |

### Đối chiếu từng màn hình (`390×844 @ 2x`)

#### 1. Tab Hôm nay (`TodayTab`): Chọn nhiệt độ & giảm `8%` công suất (`250 W → 230 W`)

![Before vs After TodayTab Heat Derating](./assets/2026-12-07/ba-01-m3-today-heat.png)

- **Dải chọn 4 môi trường đạp (`>= 44px`)**: Bên dưới thanh chỉ số nhanh xuất hiện hàng nút `Nhiệt độ & Môi trường` gồm `Mát (<26°C)`, `Ấm ẩm (-3%)`, `Indoor kín (-5%)` và `Nóng ẩm (-8%)`. Khi chọn `Nóng ẩm (-8%)`, nhãn hổ phách `Giảm 8% do nhiệt: 250 W → 230 W` hiện ngay góc phải để người đạp biết lý do công suất thay đổi.
- **Khung chụp sạch sẽ**: Cả hai ảnh Trước và Sau bắt đầu gọn ở phần đầu bài tập, không bị thanh đầu trang che khuất và giữ nút `.ERG` / `.FIT` kế thừa ngưỡng `230 W` bên dưới.

#### 2. Tab Hôm nay (`TodayTab`): Mục tiêu Vùng tập `(-8%)`, Nạp theo ngày & Bù nước trên yên

![Before vs After TodayTab Daily Fueling & Hydration](./assets/2026-12-07/ba-02-m3-today-fueling.png)

- **Vùng công suất hiển thị rõ mức giảm nhiệt**: Trong `Vùng tập cho bạn`, dòng `Công suất (Power)` gắn nhãn `(-8%)` màu hổ phách ngay trên dải `129–173 W` (giảm từ `140–188 W` ở bản Trước bên trái) trong khi vùng nhịp tim `119–143 bpm` giữ nguyên.
- **Hai khối dinh dưỡng viền mảnh bên dưới**: `Nạp năng lượng hôm nay` hiển thị bậc ngày (`Z2 Nhẹ · 2.469 kcal`), 3 cột `Tinh bột` (`350 g · 4.6 g/kg`), `Đạm` (`139 g`), `Béo` (`57 g`) kèm thanh hổ phách bảo vệ ngưỡng RED-S; ngay dưới là `Nạp trên yên & Bù nước` với `30 g/h` (`28 g`), `950 ml/h` (`1.7 bình 500ml`) và `950 mg/h` (`871 mg`).

#### 3. Tab Vùng tập (`ZonesTab`): Bảng chia 4 bậc ngày căn cột thẳng hàng

![Before vs After ZonesTab Periodized Fueling Tiers](./assets/2026-12-07/ba-03-m3-zones-periodized.png)

- **Chuyển từ 1 dòng chật sang 2 dòng gọn trên di động**: Phần `Chia calo & tinh bột theo loại ngày` đặt tên ngày bên trái và lượng kcal màu vôn (`1.977 kcal`, `2.565 kcal`, `2.817 kcal`, `3.509 kcal`) căn thẳng lề phải ở dòng trên; dòng dưới trình bày đầy đủ `C ... · P ... · F ...` với khoảng trống rộng rãi ngay cả ở màn hình hẹp `320–390 px`.

### Cải tiến nền (Khoá an toàn RED-S, nội tiết tố & tách nhánh cắt cân)

- **Hàm chung `isWeightCutCycleType` (`physiology.ts`)**: Thống nhất nhánh tính cắt cân / bình ổn năng lượng (`base_cut_16w`, `cut_8w`, `cut_12w`) để các chu kỳ sức bền và tốc độ ở M4 không bị áp thâm hụt nhầm.
- **Rào an toàn sinh lý (`calcDayFueling`)**: Bảo vệ lượng năng lượng khả dụng tối thiểu `>= 28 kcal/kg` cho nữ và `>= 26 kcal/kg` cho nam (không thấp hơn sàn `1.250 / 1.500 kcal`), đồng thời khoá sàn chất béo nội tiết (`>= 0,8 g/kg` nữ, `>= 0,75 g/kg` nam).
- **Chế độ `indoor_warm (-5%)` chỉ giảm đúng buổi trong nhà**: Buổi ngoài trời giữ `0%` để người đạp đường trường không bị trừ oan công suất khi đã có gió trời tự nhiên.

---

## English {#english}

Visual and behavioral comparison between **`232ca7b` (`origin/main`, Before)** and **`feat/m3-periodized-fueling-heat-derating` (After)** captured on a `390×844 @ 2x` mobile viewport alongside automated scenario (`S1–S2`) and Playwright (`E2E-2`) suites using identical fixture state (`76.0 kg`, `FTP 250 W`, `base_cut_16w`, `climateMode: "hot_humid"`) with zero console or page errors.

### Executive Summary

| Area | Before (`232ca7b`) | After (`feat/m3-periodized-fueling-heat-derating`) | Key Files |
|---|---|---|---|
| Heat & Humidity Watt Derating (`D09` / `#26`) | Static FTP regardless of ambient heat or fanless indoor room | Added `ClimateMode` (`cool`, `warm_humid -3%`, `indoor_warm -5% indoor-only`, `hot_humid -8%`), `getHeatDeratingPct`, and `getEffectiveFtp` flowing into workout blocks, `SessionTimer`, `.ERG`/`.FIT` exports, and `ZonesTab` | [wattflow.ts](../../src/types/wattflow.ts), [physiology.ts](../../src/utils/physiology.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx), [ZonesTab.tsx](../../src/components/ZonesTab.tsx) |
| Periodized Daily Fueling (`D08` / `#25`) | Single static daily calorie target across rest and long-ride days | Added `classifyDayFuelingTier`, `estimateDayRideKcal`, and `calcDayFueling` shifting deficits onto Rest / Easy Z2 while protecting Intensity / Long Ride carbs, RED-S floor, and hormonal fat floor | [physiology.ts](../../src/utils/physiology.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx), [ZonesTab.tsx](../../src/components/ZonesTab.tsx) |
| On-Bike Carbs, Fluid & Sodium (`D09` / `#26`) | Static pre-ride food reminder string only | Added `calcOnBikeFueling` computing `0–90 g/h` carbs (flagging `1:0.8` glucose:fructose above `60 g/h`), `550–950 ml/h` fluid (`500ml` bottle count), and `450–950 mg/h` sodium by duration, intensity, and heat | [physiology.ts](../../src/utils/physiology.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx) |
| Profile Persistence & Regression Coverage (`S1–S2`, `E2E-2`) | No climate preference in `TrainingPrefs` and no M3 test coverage | Persisted `climateMode` in `TrainingPrefs` (`training_prefs_json`), added Scenarios `S1–S2`, and added bilingual Playwright `E2E-2` at `390px` & `1280px` | [storageMigration.ts](../../src/store/storageMigration.ts), [test-user-scenarios.mjs](../../scripts/test-user-scenarios.mjs), [test-e2e-playwright.py](../../scripts/test-e2e-playwright.py) |

### Screen-by-Screen Changes (`390×844 @ 2x`)

1. **Today Tab (`TodayTab`) Climate Selector & `-8%` Heat Derating** ([ba-01-m3-today-heat.png](./assets/2026-12-07/ba-01-m3-today-heat.png)):
   - Added a `>= 44px` 4-mode selector (`Cool (<26°C)`, `Warm humid (-3%)`, `Warm indoor (-5%)`, `Hot humid (-8%)`) right under the quick metrics strip alongside an inline amber badge (`Heat derated -8%: 250 W → 230 W`).
   - All downstream targets, block spectra, `.ERG`/`.FIT` downloads, and `SessionTimer` watts reflect the heat-adjusted `230 W` anchor automatically.
2. **Today Tab (`TodayTab`) Inline `(-8%)` Target, Daily Fueling & On-Bike Hydration** ([ba-02-m3-today-fueling.png](./assets/2026-12-07/ba-02-m3-today-fueling.png)):
   - Inside Personalized Targets, the Power label displays an inline amber `(-8%)` cue beside the adjusted `129–173 W` zone range (down from `140–188 W` in Before) while Heart Rate (`119–143 bpm`) holds steady.
   - Directly below, `Daily Nutrition Target` (`Easy Z2 · 2,469 kcal`: `350 g / 4.6 g/kg` Carbs, `139 g` Protein, `57 g` Fat, RED-S protection notice) pairs with `On-Bike Fuel & Hydration` (`30 g/h / 28 g`, `950 ml/h / 1.7 × 500ml`, `950 mg/h / 871 mg`).
3. **Zones Tab (`ZonesTab`) Periodized Daily Tiers** ([ba-03-m3-zones-periodized.png](./assets/2026-12-07/ba-03-m3-zones-periodized.png)):
   - Displays all four fueling tiers (`Rest Day`, `Easy Z2`, `Intensity`, `Long Ride`) in a crisp 2-line layout with right-aligned `kcal` totals (`1,977` through `3,509 kcal`) above `C / P / F` macro breakdowns, eliminating narrow-screen cramping at `320–390px`.

### Under-the-Hood Engineering & Reliability

- **Shared `isWeightCutCycleType` Helper (`physiology.ts`)**: Consolidated cut-cycle classification ahead of M4 season additions so performance and specialty cycles stay eucaloric without accidental calorie deficits.
- **RED-S & Endocrine Safety Guardrails (`calcDayFueling`)**: Enforces `>= 28 kcal/kg` (female) and `>= 26 kcal/kg` (male) Energy Availability above `1,250 / 1,500 kcal` minimums plus `>= 0.8 / 0.75 g/kg` dietary fat floors on rest and cut days.
- **Indoor-Only `-5%` Isolation (`getHeatDeratingPct`)**: `indoor_warm` applies `-5%` exclusively on `indoor` days so outdoor road sessions stay at `0%` derating.
