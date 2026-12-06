# 2026-12-06: Chu Kỳ Sức Bền 12 Tuần, Nhập File .FIT/.TCX/.GPX & Chẩn Đoán Phong Độ

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`a05aab0` (`origin/main`, Trước nâng cấp)** và **`feat/endurance-diagnostics-fit-hub` (Sau nâng cấp)** trên khung di động `390×844 @ 2x` với cùng một bộ dữ liệu mẫu (16 buổi đạp trong 42 ngày, `FTP 212 W`, `LTHR 170 bpm`, chế độ `Hybrid` Indoor + Outdoor). Đợt nâng cấp biến WattFlow từ lịch tập kết hợp giảm cân thành công cụ huấn luyện sức bền, xuất bài tập `.zwo`/`.erg`, đọc file đa nền tảng trực tiếp trên trình duyệt và chẩn đoán điểm thiếu hụt theo thời gian thực.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`origin/main`) | Sau (`feat/endurance-diagnostics-fit-hub`) | Tệp chính |
|---|---|---|---|
| Lộ trình sức bền & Pha công suất | 5 chu kỳ giảm cân/duy trì; mô tả bài tập dạng chữ tĩnh chưa phân pha | Thêm `endurance_build_12w`, bộ sinh pha `WorkoutBlock[]` (`L1–L5`, Over-Under, 30/15s, 4×4m), `plannedTss` / `plannedIf` và nút tải `.zwo` / `.erg` | [workoutBlocks.ts](../../src/utils/workoutBlocks.ts), [workoutExport.ts](../../src/utils/workoutExport.ts), [cycleGenerator.ts](../../src/data/cycleGenerator.ts) |
| Phân vùng công suất (`Z1–Z7 + SS`) | Thanh phổ 7 vùng `0–150% FTP`, thiếu mức `94% FTP` và xếp `Sweet Spot` cuối bảng | Phủ đủ `SS (88–94%)` tới `Z7 (>151%)`, xếp `Sweet Spot` vào giữa `Z3–Z4` trên thanh phổ `0–175% FTP` và chỉnh `recovery_sun` không còn nêu thuyết axit lactic | [physiology.ts](../../src/utils/physiology.ts), [ZonesTab.tsx](../../src/components/ZonesTab.tsx), [vi.ts](../../src/i18n/vi.ts) |
| Nhập đa app & Tuân thủ Strava | Chỉ có Strava 14 ngày không lọc `device_watts`, thiếu NP/kJ/chuỗi giây | Bộ đọc trình duyệt `.FIT` (`fit-file-parser`, MIT), `.TCX`, `.GPX`, tự gộp trùng đa nguồn, kèm cửa sổ Strava 7 ngày giữ `device_watts === true` theo chính sách 06/2026 | [fitImporter.ts](../../src/utils/fitImporter.ts), [rideAnalytics.ts](../../src/utils/rideAnalytics.ts), [api/strava/sync.ts](../../api/strava/sync.ts) |
| Chẩn đoán & Biểu đồ thể lực | Tab Tiến độ chỉ theo dõi cân nặng và cột mốc FTP rời rạc | Động cơ chẩn đoán 5 trục ("Bạn đang thiếu gì & Cần gì?"), biểu đồ `CTL/ATL/TSB`, `TID` 3 vùng, `EF & Pw:HR` (kèm nhắc nhiệt `>28°C`), hồ sơ 4 đỉnh `5s/1p/5p/20p` | [diagnostics.ts](../../src/utils/diagnostics.ts), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Bền vững lưu trữ & Kiểm thử | Chưa có bảng `ride_activities`, chưa có kiểm thử tự động động cơ sinh lý | Thêm schema migration Supabase + khôi phục an toàn `cycleTypeOverride` và `npm run test:engine` chạy qua CI | [20261206_endurance_and_activities.sql](../../supabase/migrations/20261206_endurance_and_activities.sql), [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs) |

### Đối chiếu từng màn hình

#### 1. Tab Hôm nay: Cảnh báo độ sẵn sàng (`TodayTab`)

![Before vs After Today Readiness](./assets/2026-12-06-endurance-hub/ba-01-today.png)

- **Bổ sung khối chẩn đoán độ sẵn sàng ngay đầu thẻ bài tập**: Khi ngày tập gần nhất ghi mức mỏi `4–5/5`, bản mới hiển thị khối viền trái vàng cam *`Cơ thể đang mỏi nhẹ: Giữ chặt vùng dễ`* kèm hướng dẫn tránh đẩy quá sức trước giờ vào bài.
- **Giữ nguyên bố cục khung 7 ngày và nhắc chuẩn bị xe**: Thanh `T2 (30)` đến `CN (6)` và nhắc tháo/lắp bánh xe lên Smart Trainer vẫn nằm đúng vị trí phía trên. Phần đầu mục mới `Tải dự kiến` ló ra ngay mép thanh điều hướng đáy và mở tiếp ở khung cuộn dưới.

#### 2. Tab Hôm nay: Phân pha công suất & Xuất `.ZWO` / `.ERG` (`TodayTab`)

![Before vs After Today Workout Blocks and Export](./assets/2026-12-06-endurance-hub/ba-02-today-blocks.png)

- **Chuyển từ thẻ chữ tĩnh sang biểu đồ phân đoạn trực quan**: Với cùng buổi `Sweet Spot Intervals` ngày `T2 16/11`, bản cũ chỉ liệt kê tóm tắt văn bản và nút bấm giờ; bản mới hiển thị `Tải dự kiến` (`~49 TSS · IF 0.78`), nhãn tiến triển `Cấp bài L1`, thanh SVG 7 khối phân pha theo tỷ lệ thời gian-công suất và dải thông số `10m 58% · 8m 90% · 3m 53% · 8m 90%`.
- **Nút tải bài tập trực tiếp cho Smart Trainer và đồng hồ**: Thêm hai nút tải `Tải .ZWO (Zwift / MyWhoosh)` và `Tải .ERG (Trainer / Đồng hồ)` ngay trên cụm bấm giờ giúp người dùng iPhone PWA né được giới hạn chặn Bluetooth trình duyệt của iOS mà vẫn chạy được chế độ ERG.

#### 3. Tab Lộ trình: Tải `~TSS` mỗi tuần & Chi tiết tuần mở rộng (`PlanTab`)

![Before vs After PlanTab Expanded](./assets/2026-12-06-endurance-hub/ba-03-plan.png)

- **Hiển thị tải tập dự kiến ngay trên dòng tóm tắt tuần**: `Tuần 1` và `Tuần 2` bổ sung tổng tải tuần (`~243 TSS`, `~263 TSS`), bọc trong `whitespace-nowrap` để số và đơn vị luôn đi liền một cụm cạnh mục tiêu cân nặng (`74.2 kg`).
- **Tuần mở rộng giữ nguyên hàng buổi tập sắc nét**: Danh sách `T2 · 16/11` (`Sweet Spot Intervals`) tới `CN · 22/11` giữ độ thoáng đều và gạch ngang rõ ràng cho các buổi đã hoàn thành (`T4`, `T7`).

#### 4. Tab Vùng tập: Thanh phổ 8 dải `Z1–Z7 + Sweet Spot` (`ZonesTab`)

![Before vs After Zones Spectrum](./assets/2026-12-06-endurance-hub/ba-04-zones.png)

- **Đưa `Sweet Spot` vào đúng phổ công suất**: Tiêu đề đổi thành `7 Vùng Công Suất + Sweet Spot`, thang hiển thị mở rộng từ `0–150% FTP` lên `0–175% FTP · Z7 →`, chèn dải vàng `Sweet Spot (88–94% FTP)` nằm đúng giữa `Z3` (xanh ngọc) và `Z4` (cam), khép kín khoảng hở tại mốc `94% FTP`.

#### 5. Tab Vùng tập (cuộn xuống): Thứ tự `Z6–Z7` & Vùng nhịp tim (`ZonesTab`)

![Before vs After Zones Z6 Z7 HR](./assets/2026-12-06-endurance-hub/ba-04b-zones-z6z7-hr.png)

- **Chuẩn hoá `Z6`, `Z7` và thứ tự hiển thị**: `Z7 · Thần kinh cơ (Sprint)` cập nhật mốc khởi điểm `(> 151%) > 320 W`, còn khối `Sweet Spot` không còn bị đẩy xuống dưới `Z7` như bản cũ mà đã nằm đúng giữa `Z3–Z4`. Phần mô tả sâu của HR `Z4` và `Z5` tiếp tục bên dưới nếp cuộn đáy `844px`.

#### 6. Tab Tiến độ: Động cơ chẩn đoán *"Bạn đang thiếu gì & Cần gì?"* (`ProgressTab`)

![Before vs After Progress Diagnostics](./assets/2026-12-06-endurance-hub/ba-05-progress-diagnostics.png)

- **Thay lưới KPI cân nặng tĩnh bằng bảng chẩn đoán có thứ tự ưu tiên**: Dựa trên 11 buổi tập trong 28 ngày (`Đủ chuẩn phân tích (>= 28 ngày) · 11 buổi (28 ngày) · 3.7 giờ/tuần`), hệ thống tự chỉ ra hai vấn đề chính với trạng thái `Hơi mỏi · Cần lưu ý`:
  1. Thẻ cảnh báo đỏ `Kẹt "Vùng Xám": 33% thời lượng nằm ở Tempo / Sub-Threshold` (cho biết tỷ lệ `Z1-Z2` mới đạt `59%` so với ngưỡng `>=70–75%`, kèm hành động cụ thể và nút `Kiểm tra Vùng tập`).
  2. Thẻ cảnh báo vàng cam `Mệt mỏi tích luỹ đang nhích cao` dẫn tới nút `Xem bài Hôm nay` để hạ tải hoặc hoán đổi sang ngày nghỉ.

#### 7. Tab Tiến độ (cuộn giữa): Biểu đồ `PMC (CTL/ATL/TSB)` & `TID` 3 Vùng (`ProgressTab`)

![Before vs After Progress PMC TID](./assets/2026-12-06-endurance-hub/ba-06-progress-charts.png)

- **Biểu đồ Phong độ, Mệt mỏi & Độ tươi 42 ngày (`PMC`)**: Hiển thị `Thể lực (CTL) 24.2`, `Mệt mỏi (ATL) 44.8`, `Độ tươi (TSB) -20.6` và `Tốc độ tăng tuần: +5.5 TSS/d` cùng đồ thị SVG 3 đường vẽ mịn qua chuỗi 26/10 - 23/11.
- **Biểu đồ Phân bố Cường độ 3 Vùng 28 ngày (`TID`)**: Thanh tỷ lệ 3 phần cho thấy ngay tỷ trọng `Dễ (Z1-Z2): 59%`, `Vùng xám (Tempo-SS-Z4): 33%`, `Gắt (Z5+): 8%` kèm lời nhắc giữ nền 80/20.

#### 8. Tab Tiến độ (cuộn cuối): `EF & Pw:HR`, Nhắc nhiệt `>28°C` & Hồ sơ Công suất 4 Điểm (`ProgressTab`)

![Before vs After Progress Durability and Profile](./assets/2026-12-06-endurance-hub/ba-06b-progress-durability-profile.png)

- **Đo Độ bền Hiếu khí (`EF & Pw:HR`) và bảo vệ điều kiện nóng ẩm**: Bản mới tính `Độ trôi Pw:HR TB: 5.4%` và `Hiệu suất EF gần nhất: 1.19` trên các buổi Z2 dài từ 60 phút trở lên, kèm ghi chú *`Ở trời nóng ẩm (>28°C) hoặc phòng indoor ít gió, hãy kiểm tra quạt và nước trước khi kết luận yếu nền`* (giúp tránh chẩn đoán nhầm tụt sức do nhiệt tại Việt Nam).
- **Hồ sơ Công suất 4 Điểm (90 ngày) & Danh sách buổi đã nhập**: Lưới 4 ô số thực tế (`5 giây: 610 W / 8.27 W/kg`, `1 phút: 365 W / 4.95 W/kg`, `5 phút: 258 W / 3.50 W/kg`, `20 phút: 223 W / 3.02 W/kg`) xác định nhóm kiểu hình `Cân bằng Toàn diện (All-Rounder)` và đặt mục accordion `Các buổi đã nhập (16)` ngay bên dưới. Các ô KPI cân nặng nằm nối tiếp bên dưới nếp cuộn đáy.

#### 9. Tab Cài đặt: Trung tâm Nhập file `.FIT/.TCX/.GPX` & Chính sách Strava 7 ngày (`ProgressTab`)

![Before vs After Progress Settings FIT Hub](./assets/2026-12-06-endurance-hub/ba-07-progress-settings.png)

- **Mở khoá nhập dữ liệu đa app không phụ thuộc API bên thứ ba**: Thẻ mới đặt ngay đầu trang Cài đặt cung cấp nút `Chọn file .FIT / .TCX / .GPX` hỗ trợ chọn nhiều file cùng lúc, kèm hướng dẫn ngắn cho `Magene C606` (ứng dụng OnelapFit) và `Garmin, Wahoo, MyWhoosh, Zwift`, cùng ghi chú lộ trình mở rộng `Intervals.icu` hai chiều, `Garmin Connect` và `Wahoo Cloud`.
- **Cập nhật phạm vi đồng bộ Strava theo chính sách 06/2026**: Mục `Đồng bộ Strava` ghi rõ cửa sổ `7 ngày gần nhất` và tự động loại công suất ước tính thiếu Power Meter. Nút `Kết nối Strava` nằm tiếp ngay bên dưới nếp cuộn đáy.

### Cải tiến nền (Động cơ phân tích, Lưu trữ & Bảo vệ chất lượng)

- **Bộ đọc `.FIT` nhị phân tách chunk lười ([fitImporter.ts](../../src/utils/fitImporter.ts), [rideAnalytics.ts](../../src/utils/rideAnalytics.ts))**: Nạp `fit-file-parser` (giấy phép MIT) chỉ khi người dùng chọn nhập file (`fit-parser` tách thành chunk ~62 kB gzip), tính Normalized Power 30s (Coggan), 4-5 đỉnh công suất trượt, Banister TRIMP cho buổi chỉ có nhịp tim, Aerobic Decoupling (`Pw:HR`) chia hai nửa bài Z2 và khử trùng đa nguồn ưu tiên `.FIT > .TCX > .GPX > Strava summary`.
- **Tuân thủ Chính sách Strava 01/06/2026 ([api/strava/sync.ts](../../api/strava/sync.ts), [storageMigration.ts](../../src/store/storageMigration.ts))**: Thu hẹp cửa sổ đồng bộ Strava về 7 ngày, yêu cầu `device_watts === true` mới công nhận Power Meter và tự dọn bản ghi `strava` quá 7 ngày (`stravaTransientExpiresAt`) khi khởi động để không tạo chỉ mục lưu trữ dai dẳng từ Strava.
- **Lược đồ Supabase & tương thích ngược ([20261206_endurance_and_activities.sql](../../supabase/migrations/20261206_endurance_and_activities.sql), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx))**: Bổ sung bảng `ride_activities` (kèm RLS theo người dùng, chặn lưu dài hạn dữ liệu nguồn Strava) và nới check constraint `cycles_type_check` cho `endurance_build_12w`; trong khi cơ sở dữ liệu sản phẩm chờ chạy migration (`#39`), ứng dụng tự fallback an toàn qua `customSwaps.cycleTypeOverride` để mọi chu kỳ mới chạy bình thường không lỗi.
- **Bộ kiểm thử tự động [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs) & CI**: Kiểm tra đủ 8 phân vùng công suất, sinh `WorkoutBlock[]` `L1–L5`, định dạng `.zwo`/`.erg`, tính `NP`, `TRIMP`, `Pw:HR`, mã hoá và giải mã round-trip tệp `.FIT` nhị phân, chẩn đoán 5 trục và TTL Strava 7 ngày ngay trong mỗi lần chạy CI.

---

## English {#english}

Visual and functional comparison between **`a05aab0` (`origin/main`, Before)** and **`feat/endurance-diagnostics-fit-hub` (After)** captured on a `390×844 @ 2x` mobile viewport with an identical seeded hybrid-cycling fixture (16 logged rides across 42 days, `212 W FTP`, `170 bpm LTHR`, Indoor + Outdoor schedule). This release expands WattFlow from weight-cut cycle scheduling into a full endurance training, trainer-export, browser `.FIT/.TCX/.GPX` analytics, and rider-diagnostics hub.

### Executive Summary

| Area | Before (`a05aab0`) | After (`feat/endurance-diagnostics-fit-hub`) | Key Files |
|---|---|---|---|
| Endurance Plan & Structured Blocks | 5 weight-cut/maintenance cycles; static plain-text session copy | Added `endurance_build_12w`, `WorkoutBlock[]` generator (`L1–L5`, Over-Unders, 30/15s, 4×4m), `plannedTss` / `plannedIf`, and `.zwo` / `.erg` downloads | [workoutBlocks.ts](../../src/utils/workoutBlocks.ts), [workoutExport.ts](../../src/utils/workoutExport.ts), [cycleGenerator.ts](../../src/data/cycleGenerator.ts) |
| Power Zones (`Z1–Z7 + SS`) | 7-band `0–150% FTP` spectrum with an unmapped gap at `94% FTP` and `Sweet Spot` placed after `Z7` | Closed `94% FTP` inside `SS (88–94%)`, reordered `Sweet Spot` between `Z3–Z4` on a `0–175% FTP` bar, corrected `recovery_sun` lactate copy | [physiology.ts](../../src/utils/physiology.ts), [ZonesTab.tsx](../../src/components/ZonesTab.tsx), [en.ts](../../src/i18n/en.ts) |
| Multi-App Ingestion & Strava Policy | Strava 14-day summary pull without `device_watts` filtering, NP, or second-by-second data | In-browser `.FIT` (`fit-file-parser`, MIT), `.TCX`, and `.GPX` parsers with cross-app deduplication; updated Strava sync to 7-day transient window (`device_watts === true`) | [fitImporter.ts](../../src/utils/fitImporter.ts), [rideAnalytics.ts](../../src/utils/rideAnalytics.ts), [api/strava/sync.ts](../../api/strava/sync.ts) |
| Rider Diagnostics & Telemetry Charts | Progress tab limited to weight pace and isolated FTP history | 5-axis Diagnostic Coach ("What Am I Missing & What Do I Need?"), 42d `CTL/ATL/TSB` PMC chart, 28d 3-Zone `TID`, `EF & Pw:HR` durability (`>28°C` heat guardrail), 90d 4-Point Power Profile | [diagnostics.ts](../../src/utils/diagnostics.ts), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Schema Safety & Automated Verification | No `ride_activities` persistence or cycling physiology test suite | Added Supabase migration SQL + seamless `cycleTypeOverride` runtime fallback, and wired `npm run test:engine` into GitHub Actions CI | [20261206_endurance_and_activities.sql](../../supabase/migrations/20261206_endurance_and_activities.sql), [test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs) |

### Screen-by-Screen Changes

1. **Today Readiness Coach (`TodayTab`)** ([ba-01-today.png](./assets/2026-12-06-endurance-hub/ba-01-today.png)): Surfacing fatigue rating `4–5/5` from the prior ride inserts an amber-accented readiness warning above the session card advising an easy Z1–Z2 hold while keeping the 7-day strip and wheel-swap banner intact. The new `Planned Load` label begins right above the bottom navigation bar and continues below the fold.
2. **Today Structured Workout Blocks & Trainer Exports (`TodayTab`)** ([ba-02-today-blocks.png](./assets/2026-12-06-endurance-hub/ba-02-today-blocks.png)): On the identical `Sweet Spot Intervals` workout (`Mon 16/11`), the card now computes planned load (`~49 TSS · IF 0.78`), displays progression tier `L1`, renders a 7-segment SVG interval profile (`10m 58% · 8m 90% · 3m 53% · 8m 90%`), and adds `.ZWO (Zwift / MyWhoosh)` and `.ERG` download buttons so iOS PWA riders bypass WebKit's Bluetooth restriction cleanly.
3. **Training Plan Weekly TSS & Expanded View (`PlanTab`)** ([ba-03-plan.png](./assets/2026-12-06-endurance-hub/ba-03-plan.png)): Collapsed and expanded week summaries now display cumulative estimated load (`~243 TSS`, `~263 TSS`) wrapped with `whitespace-nowrap` so numbers stay coupled with their unit next to target weight, while expanded `Week 2` rows render clean completion strikethroughs and session tags.
4. **Zones Spectrum Bar (`ZonesTab`)** ([ba-04-zones.png](./assets/2026-12-06-endurance-hub/ba-04-zones.png)): Updated section title to `7 Power Zones + Sweet Spot`, extended spectrum bounds from `0–150% FTP` to `0–175% FTP · Z7 →`, and inserted the dedicated yellow/gold `Sweet Spot (88–94% FTP)` band cleanly between `Z3` and `Z4`.
5. **Zones Z6–Z7 Order & HR Zones (`ZonesTab`)** ([ba-04b-zones-z6z7-hr.png](./assets/2026-12-06-endurance-hub/ba-04b-zones-z6z7-hr.png)): Updated `Z7 Neuromuscular` floor to `> 151%` (`> 320 W`), removed the misplaced `Sweet Spot` card from beneath `Z7`, and aligned `5 Heart Rate Zones (%LTHR)` directly below. Lower HR `Z4` details and `Z5` continue past the bottom `844px` viewport fold.
6. **Progress Rider Diagnostics (`ProgressTab`)** ([ba-05-progress-diagnostics.png](./assets/2026-12-06-endurance-hub/ba-05-progress-diagnostics.png)): Replaced static weight KPIs at the top of Progress with a prioritized Diagnostic Coach showing data readiness (`>= 28 days · 11 rides · 3.7 h/wk`), Grey Zone overload detection (`33%` Tempo/Sub-Threshold vs. `59%` easy), recent fatigue caution, and one-tap navigation CTAs to `Zones` and `Today`.
7. **Progress PMC & 3-Zone Polarized TID (`ProgressTab`)** ([ba-06-progress-charts.png](./assets/2026-12-06-endurance-hub/ba-06-progress-charts.png)): Added the 42-day Performance Management Chart (`CTL 24.2`, `ATL 44.8`, `TSB -20.6`, weekly ramp `+5.5 TSS/d`) with three clean Recharts curves alongside the 28-day 3-Zone Intensity Distribution bar (`Easy Z1–Z2: 59%`, `Grey Zone: 33%`, `Hard Z5+: 8%`).
8. **Progress Aerobic Durability, Heat Guardrail & 4-Point Power Profile (`ProgressTab`)** ([ba-06b-progress-durability-profile.png](./assets/2026-12-06-endurance-hub/ba-06b-progress-durability-profile.png)): Added steady-state Z2 durability metrics (`Avg Pw:HR Decoupling 5.4%`, `Latest EF 1.19`) paired with a hot-weather guardrail (`>28°C` / poor indoor cooling check), followed by the 90-day 4-Point Power Profile grid (`5s: 610 W`, `1m: 365 W`, `5m: 258 W`, `20m: 223 W`, `All-Rounder` phenotype) and the collapsible `Imported Rides (16)` ledger. Weight KPI cards continue below the bottom fold.
9. **Settings Multi-App `.FIT` Hub & Strava 7-Day Policy (`ProgressTab` Settings)** ([ba-07-progress-settings.png](./assets/2026-12-06-endurance-hub/ba-07-progress-settings.png)): Placed a multi-file `.FIT / .TCX / .GPX` importer card at the top of Settings with Magene C606 (`OnelapFit`), Garmin, Wahoo, MyWhoosh, and Zwift instructions plus an upcoming direct-sync note (two-way `Intervals.icu`, `Garmin Connect`, `Wahoo Cloud`), and updated Strava disclosure copy to the 7-day compliance window and real Power Meter filter (`Connect Strava` button sits below the bottom fold).

### Under-the-Hood Engineering & Reliability

- **Lazy Client-Side Telemetry Parsing ([fitImporter.ts](../../src/utils/fitImporter.ts), [rideAnalytics.ts](../../src/utils/rideAnalytics.ts))**: Isolated MIT-licensed `fit-file-parser` into a dedicated lazy-loaded chunk (~62 kB gzip), added Coggan 30s Normalized Power, moving-window peaks (`5s/15s/1m/5m/20m`), Banister TRIMP fallback for HR-only rides, two-half Z2 `Pw:HR` decoupling, and priority deduplication (`.FIT > .TCX > .GPX > Strava summary`).
- **Strava API Policy Enforcement (Effective 2026-06-01) ([api/strava/sync.ts](../../api/strava/sync.ts), [storageMigration.ts](../../src/store/storageMigration.ts))**: Restricted Strava sync to a strict 7-day lookback, required `device_watts === true` before treating power as metered, and pruned cached Strava entries once `stravaTransientExpiresAt` expires so no persistent Strava activity index is built.
- **Database Schema & Zero-Downtime Fallback ([20261206_endurance_and_activities.sql](../../supabase/migrations/20261206_endurance_and_activities.sql), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx))**: Defined the `ride_activities` table with user-scoped RLS and extended `cycles_type_check` for `endurance_build_12w`, while keeping `customSwaps.cycleTypeOverride` fallback active so new endurance cycles operate seamlessly ahead of production DB migration rollout (`#39`).
- **Automated Engine Verification ([test-endurance-engine.mjs](../../scripts/test-endurance-engine.mjs), [ci.yml](../../.github/workflows/ci.yml))**: Added continuous unit + binary `.FIT` round-trip tests covering zones, `L1–L5` blocks, `.zwo`/`.erg` output, `NP`/`TRIMP`/`Pw:HR`, 5-axis diagnostics, and 7-day Strava TTL expiration.
