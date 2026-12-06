# WattFlow Coaching Research Backlog (Option A: Road/Gravel Hybrid & Time-Crunched 3–8h/tuần)

Tài liệu gốc theo dõi các khoảng trống huấn luyện và danh sách chuyên đề ưu tiên theo ngày. Mỗi lượt research đọc bảng Mục 3, chọn đúng 1 dòng `todo` đầu tiên chưa làm, hoàn thiện hồ sơ theo [TEMPLATE.md](./TEMPLATE.md) và cập nhật lại trạng thái ngay trong cùng PR.

---

## 1. Hiện trạng Huấn luyện trên Baseline `origin/main` (Sau PR #13, #36, #42)

Các nền móng đã hoàn thành: chuẩn hoá Coggan 7 vùng công suất (`Z1–Z7`) kèm dải Sweet Spot (`88–94% FTP`), phân vùng HR đa neo (`%LTHR`, `%HRR`, `%HRmax` Tanaka) và `Indoor FTP` ([PR #13](https://github.com/duypham9895/wattflow/pull/13), [PR #36](https://github.com/duypham9895/wattflow/pull/36)); schema `WorkoutBlock[]`, thang tiến triển `Sweet Spot` / `Threshold` / `VO2max`, tải `TSS/IF`, gợi ý hạ tải khi mệt mỏi, xuất `.ZWO`/`.ERG`, nhập `.FIT`/`.TCX`/`.GPX`, chẩn đoán 5 trục, chu kỳ `endurance_12w`, và tuỳ chọn `deloadCadence` (`3:1` hoặc `2:1`) ([PR #42](https://github.com/duypham9895/wattflow/pull/42)).

4 khoảng trống huấn luyện còn mở cho 9 mục `todo` kế tiếp:

| # | Khoảng trống còn lại trên `origin/main` | Vị trí liên quan trong codebase | Mục backlog xử lý |
|---|---|---|---|
| 1 | **Giao thức đo Power FTP còn đơn điệu** (`lthr_field_test` và `talk_test_benchmark` đã có, riêng mảng Power mới chỉ có `ramp_test`) | `src/data/cycleGenerator.ts`, `src/utils/workoutBlocks.ts`, `src/components/ZonesTab.tsx` | `D05` |
| 2 | **Dinh dưỡng theo buổi tập và điều chỉnh nóng ẩm** (`calcNutrition` mới tách nền theo `CycleType` + `neatLevel`, chưa tách carb/calo theo loại buổi Nghỉ/Z2/Nặng/Long Ride, chưa có On-Bike Fueling và derating nóng ẩm) | `src/utils/physiology.ts`, `src/components/TodayTab.tsx`, `src/components/ZonesTab.tsx` | `D08`, `D09` |
| 3 | **Phân bổ cường độ theo quỹ giờ và giáo án đích chuyên sâu** (chưa tách Polarized 80/20 so với Pyramidal so với Sweet Spot Base, thiếu Time-Crunched 3–5h/tuần, Climbing, Fast Group Ride, Return-to-Ride và gợi ý tự động `2:1` theo tuổi/giới tính) | `src/data/cycleGenerator.ts`, `src/components/OnboardingWizard.tsx`, `src/components/NewCycleModal.tsx` | `D10` đến `D14` |
| 4 | **Thể lực bổ trợ ngoài xe và giãn cơ phòng chấn thương** (chưa có khối Heavy Strength kiểu Rønnestad và checklist giãn cơ theo vùng dễ đau khi đạp xe) | `src/data/cycleGenerator.ts`, `src/i18n/{vi,en}.ts` | `D15` |

---

## 2. 8 Trụ cột Giáo án & Khoa học Đạp xe (Option A)

| Trụ cột | Các chuyên đề thuộc phạm vi Option A | Mục tiêu sinh lý cốt lõi | Điểm nối vào WattFlow |
|---|---|---|---|
| **P1. Phân bổ Cường độ & Chu kỳ hoá (TID & Periodization)** | Polarized 80/20 (Seiler); Pyramidal (Coggan/Friel); Sweet Spot Base (FasCat/TR); Time-Crunched Cycling (`3–5h/tuần`, CTS); Reverse Periodization (mùa mưa ưu tiên indoor) | Chia tỷ lệ dưới LT1 / giữa LT1–LT2 / trên LT2 khớp quỹ giờ `3–8h/tuần`. | `src/data/cycleGenerator.ts` |
| **P2. Thư viện Bài tập & Thang Tiến triển (Progression)** | Zone 2 / FatMax; Tempo & Low-Cadence Torque (`55–65 rpm`); Sweet Spot Progression (`3×10m → 2×25m`); Threshold & Over-Unders (`95%/105%`); VO2max (`4–5×4m`, Hard-Start, `30/15`, `40/20`); Anaerobic Micro-Bursts (`Z6/Z7`); Active Recovery & Pre-Event Opener | Tăng Time in Zone (TiZ), Time to Exhaustion (TTE), trần VO2max và sức chịu giật tốc. | `WorkoutBlock[]`, `ProgressionLevel`, `SessionTimer.tsx` |
| **P3. Giáo án theo Mục tiêu Đích (Option A)** | Weight Cut giữ FTP; Gran Fondo / Century (`50–160 km`); Climbing & W/kg; Fast Group Ride cuối tuần; Beginner 50 km & Return-to-Ride (sau nghỉ/ốm); Masters `40+/50+` & lịch nữ (`2:1`) | Tuỳ biến độ dài chu kỳ, cự ly cuối tuần và nhịp hồi phục theo đích thật. | `CycleType`, `OnboardingWizard.tsx`, `NewCycleModal.tsx` |
| **P4. Kiểm tra Ngưỡng & Hiệu chuẩn Vùng tập** | Ramp Test so với 20-Min Coggan so với Kolie Moore Empirical FTP (TTE); Critical Power (`CP`/`W'`); Coggan 7 Zones; `%LTHR` (Friel) & `%HRR` (Karvonen) so với `%MaxHR`; RPE / Talk Test (`VT1`/`VT2`) | Giảm sai số ngưỡng cá nhân, tránh Ramp Test phóng đại FTP ở người mạnh kỵ khí. | `src/utils/physiology.ts`, `ZonesTab.tsx` |
| **P5. Quản lý Tải, Hồi phục & Tự điều chỉnh** | TSS / NP / IF & quy đổi `hrTSS` / `sRPE`; `CTL / ATL / TSB` & Ramp Rate (`3–7 TSS/ngày`); Aerobic Decoupling (`Pw:HR`) & `EF`; Deload / Taper; Luật thích ứng theo `fatigue >= 4`, bỏ buổi, trời mưa | Ngăn quá tải tích luỹ và tự đề xuất điều chỉnh bài tập từ log thật. | `ProgressTab.tsx`, `TodayTab.tsx`, `api/strava/sync.ts` |
| **P6. Dinh dưỡng theo Buổi tập & Khí hậu Nóng Ẩm** | Periodized Nutrition ("Fuel for the Work Required"); On-Bike Fueling (`30–90g carb/h`) & Gut Training; Hydration, Sweat Sodium & Heat/Humidity Derating (`-3%` đến `-8%` Watt khi nóng ẩm); Weight Cut tránh RED-S | Giữ chất lượng bài nặng, chống bonk đường dài, giảm cân giữ cơ. | `calcNutrition` trong `physiology.ts`, `fuelReminder`, `ZonesTab.tsx` |
| **P7. Thể lực Ngoài xe & Kỹ thuật Đạp** | Heavy Strength bổ trợ đạp xe (Rønnestad: `2×/tuần` pha Base, `1×/tuần` duy trì); Mobility, Core & phòng đau gối/lưng dưới; Cadence, Torque & Pacing ngoài trời so với ERG | Tăng hiệu suất cơ học, giữ tư thế bền và giảm chấn thương. | `strength_mobility` archetype, checklist ngày nghỉ |
| **P8. Thực thi & Tích hợp Thiết bị** | Xuất file bài tập chuẩn `.zwo`, `.erg`, `.mrc`; ánh xạ chính xác thư mục bài trên MyWhoosh, Zwift, Rouvy, TrainerRoad; dẫn nhịp theo block trong đồng hồ bấm giờ | Đưa giáo án từ điện thoại sang Smart Trainer hoặc đồng hồ đạp xe trong 1 chạm. | `workoutExport.ts`, `SessionTimer.tsx`, `formatIndoorInstruction` |

---

## 3. Hàng đợi Nâng cấp 16 Mục (Từ Nền móng lên Giáo án Mới)

| ID | Trụ cột | Chuyên đề Research | Nâng cấp 1 PR cho WattFlow | Status | Report | PR |
|---|---|---|---|---|---|---|
| `D01` | P4 | Coggan 7 Power Zones, Friel `%LTHR` / Karvonen `%HRR` & rà soát lỗi copy sinh lý | Vá khoảng hở 94% FTP, thêm `Z6/Z7`, thêm tuỳ chọn `%LTHR` trong `physiology.ts` và sửa copy `recovery_sun`. | `done` | [CR-D01](./entries/2026-12-06-d01-power-hr-zones.md) | [#36](https://github.com/duypham9895/wattflow/pull/36) |
| `D02` | P2 | Cấu trúc khối bài tập (`WorkoutBlock[]`) & dẫn nhịp theo pha | Thêm schema khối công suất + thanh biểu đồ khối trên `TodayTab.tsx` và nối pha vào `SessionTimer.tsx`. | `done` | Shipped (`feat/endurance-diagnostics-fit-hub`) | [#42](https://github.com/duypham9895/wattflow/pull/42) |
| `D03` | P2 | Sweet Spot Progression (`L1..L5`: TiZ từ 30p lên 60p) | Thay chuỗi Sweet Spot tĩnh bằng thang tăng dần theo tuần trong `cycleGenerator.ts`. | `done` | Shipped (`feat/endurance-diagnostics-fit-hub`) | [#42](https://github.com/duypham9895/wattflow/pull/42) |
| `D04` | P2 | Threshold, Over-Unders (`95%/105%`) & VO2max (`4×4m`, `30/15`, Hard-Start) | Đa dạng hoá bài nặng pha Build và Peak kèm tiến triển theo tuần. | `done` | Shipped (`feat/endurance-diagnostics-fit-hub`) | [#42](https://github.com/duypham9895/wattflow/pull/42) |
| `D05` | P4 | Giao thức đo Power FTP: Ramp Test so với 20-Min Coggan so với Kolie Moore Empirical FTP (`lthr_field_test` & `talk_test_benchmark` đã có từ PR #13) | Cho chọn giao thức test Power FTP phù hợp và hiện hướng dẫn pacing chi tiết từng pha. | `done` | [CR-D05](./entries/2026-12-06-d05-ftp-testing-protocols.md) | Pending PR |
| `D06` | P5 | Ước lượng tải `TSS / IF` (kèm `hrTSS` và `sRPE`) & Ramp Rate tuần | Tính TSS dự kiến cho mỗi buổi/tuần và hiển thị tổng tải tuần trên `PlanTab` và `ProgressTab`. | `done` | Shipped (`feat/endurance-diagnostics-fit-hub`) | [#42](https://github.com/duypham9895/wattflow/pull/42) |
| `D07` | P5 | Luật tự điều chỉnh theo mệt mỏi (`fatigue 1–5`), bỏ buổi và chuỗi tập dồn | Gợi ý hạ tải hoặc chuyển sang Z2 ngay trên `TodayTab` khi rider báo mệt liên tiếp. | `done` | Shipped (`feat/endurance-diagnostics-fit-hub`) | [#42](https://github.com/duypham9895/wattflow/pull/42) |
| `D08` | P6 | Periodized Nutrition ("Fuel for the Work Required") & Weight Cut tránh RED-S | Tách calo và carb theo loại buổi tập (Nghỉ / Z2 / Nặng / Long Ride) trong `physiology.ts` và `TodayTab`. | `todo` | - | - |
| `D09` | P6 | On-Bike Fueling (`30–90g carb/h`), Điện giải & Heat/Humidity Derating | Thêm tính toán carb/nước theo thời lượng + tuỳ chọn hạ Watt khi trời nóng ẩm hoặc indoor bí gió. | `todo` | - | - |
| `D10` | P1 | Phân bổ cường độ: Polarized (80/20) so với Pyramidal so với Sweet Spot Base | Cho chọn mô hình phân bổ cường độ tương ứng với số ngày tập và quỹ giờ/tuần. | `todo` | - | - |
| `D11` | P1 | Time-Crunched Cycling (`3–5 giờ/tuần`) & Reverse Periodization mùa mưa | Thêm chu kỳ `time_crunched_8w` tối ưu cho người chỉ rảnh 3–4 buổi ngắn mỗi tuần. | `todo` | - | - |
| `D12` | P3 | Gran Fondo / Century (`100–160 km`) & Climbing (`W/kg` pacing theo dốc) | Nâng cấp `performance_12w` và thêm giáo án `climbing_8w` kết hợp Low-Cadence Torque. | `todo` | - | - |
| `D13` | P3 | Fast Group Ride cuối tuần (surge & recover) & Return-to-Ride (sau nghỉ/ốm) | Thêm giáo án phục hồi nhịp tập 4 tuần sau nghỉ dài và bài chịu giật tốc cho đạp nhóm. | `todo` | - | - |
| `D14` | P3 | Tự động gợi ý chu kỳ `2:1`, tải deload & protein cho Masters `40+/50+` & Nữ (`deloadCadence: '2:1'` đã có từ PR #13) | Tự động gợi ý chu kỳ `2:1` theo năm sinh/phản hồi hồi phục và điều chỉnh trần protein/hạ tải. | `todo` | - | - |
| `D15` | P7 | Heavy Strength bổ trợ đạp xe (Rønnestad) & Mobility phòng đau gối/lưng | Bổ sung tuỳ chọn buổi bổ trợ 20–30 phút không chạm lịch đạp nặng và checklist giãn cơ chuyên biệt. | `todo` | - | - |
| `D16` | P8 | Định dạng `.zwo` / `.erg` & ánh xạ chuẩn MyWhoosh/Zwift | Thêm nút 1 chạm xuất file bài tập `.zwo` trực tiếp từ bất kỳ buổi Indoor nào trên `TodayTab`. | `done` | Shipped (`feat/endurance-diagnostics-fit-hub`) | [#42](https://github.com/duypham9895/wattflow/pull/42) |
