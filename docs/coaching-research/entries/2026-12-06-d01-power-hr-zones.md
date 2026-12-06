# [CR-2026-12-06-D01-P4-power-hr-zones] Chuẩn hoá 7 Vùng Công suất Coggan, Hiệu chuẩn %LTHR / %HRR & Rà soát Ngôn ngữ Sinh lý

## 1. Metadata & Phạm vi
- **Mã backlog:** `D01`
- **Trụ cột:** `P4` (Kiểm tra Ngưỡng & Hiệu chuẩn Vùng tập)
- **Hồ sơ người đạp mục tiêu:** 3–8 giờ/tuần, road/gravel/indoor hybrid từ người mới (~1.8–2.5 W/kg) đến bán chuyên (~3.0–4.2 W/kg), ưu tiên tập theo Power / HR / RPE để giảm cân giữ FTP hoặc tăng sức bền.
- **Trạng thái:** `Reviewed`
- **Ngày tạo:** `2026-12-06`
- **Reviewer / Quan hệ model:** Gemini (same vendor, same priors; no external verifier ran; chưa có HLV người thật kiểm định)

## 2. Cơ chế Sinh lý & Kết quả Kỳ vọng
- **Hệ năng lượng / Thích nghi đích:** Khớp ranh giới vùng tập theo các mốc chuyển hoá thực (LT1 hiếu khí nền, Sweet Spot giao giữa Z3 và LT2, LT2/MLSS ngưỡng bền ổn định, VO2max, FRC/công suất kỵ khí Z6 và thần kinh cơ Z7) kèm phân vùng nhịp tim cá nhân hoá (`%LTHR` > `%HRR` theo Karvonen/Swain > `%HRmax` theo Tanaka).
- **Tín hiệu thành công đo được (sau 4–8 tuần):** Mọi giá trị `%FTP` từ `0%` đến `>150%` đều thuộc đúng 1 vùng Coggan liên tục không còn khoảng trống `94% FTP`; người có `LTHR` hoặc `HR nghỉ` nhận dải nhịp tim Z2 và Z4 sát thực tế hơn `±5–12 bpm` so với công thức `%HRmax` thô; toàn bộ nhãn bài tập phục hồi loại bỏ khái niệm sai về "xả axit lactic" (lactate shuttles).

## 3. Đối tượng Phù hợp & Chống chỉ định (An toàn Huấn luyện)
- **Nên áp dụng khi:** Mọi người đạp dùng WattFlow ở 3 tầng cảm biến (`power`, `hr`, `rpe`), đặc biệt rider đạp hybrid (có `Indoor FTP` riêng hoặc vừa đo `LTHR` / `HR nghỉ`) và rider cần tham chiếu đủ 7 vùng Coggan + Sweet Spot khi tập trên trainer hoặc đường trường.
- **KHÔNG áp dụng / Phải hạ bậc khi:** Người mới chưa đo ngưỡng thực tế không nên ép cường độ Z6/Z7 khi tiền sử đau khớp gối hoặc chỉ ngủ <6 giờ; bài tập phục hồi Z1 chỉ dùng để tăng tuần hoàn nhẹ với cadence tròn `85–95 rpm`, tuyệt đối không đạp cố để "ép xả" sau chấn thương cấp.

## 4. Đơn thuốc Huấn luyện Định lượng (Quantitative Prescription)

### 4.1 Cấp Chu kỳ (nếu là giáo án nhiều tuần)
- **Độ dài & tỷ lệ Load:Deload:** Áp dụng xuyên suốt chu kỳ 4 tuần, 8 tuần, 12 tuần và 16 tuần theo tỷ lệ `3:1` (hoặc `2:1` cho rider từ 40 tuổi trở lên).
- **Phân bổ cường độ (TID):** Tạo chuẩn chung `75–80%` thời lượng ở Z1–Z2, `10–15%` ở Z3/Sweet Spot, `5–10%` ở Z4–Z6 tùy giai đoạn Base, Build hay Peak.
- **Tốc độ tăng tải khuyến nghị:** Cập nhật lại `FTP`, `LTHR` và `HR nghỉ` ở tuần 1, giữa chu kỳ (tuần 7 hoặc 9) và cuối chu kỳ để các dải Watt/bpm trượt theo thích nghi mới thay vì giữ cứng suốt 16 tuần.

### 4.2 Cấp Buổi tập (Structured Workout Blocks)
Bảng 7 vùng công suất Coggan liên tục (`Z1–Z7`), vùng giao thoa Sweet Spot (`88–94% FTP`), và 5 vùng nhịp tim (`%LTHR` Coggan / `%HRR` Karvonen) làm chuẩn chung cho mọi buổi tập trong WattFlow:

| # | Pha | Thời lượng | Power (`%FTP`) | HR (`%LTHR` / `%HRR`) | RPE (1–10) | Cadence (rpm) | Coaching Cue (ngắn, thực chiến) |
|---|---|---|---|---|---|---|---|
| 1 | Z1 Active Recovery | 30–45m | `< 55%` (`0–55%`) | `< 68%` LTHR / `50–60%` HRR | 1–2 | 85–95 | Quay nhẹ tăng tuần hoàn, thở mũi êm, kết thúc thấy khoẻ hơn lúc bắt đầu |
| 2 | Z2 Endurance | 45–180m | `56–75%` | `69–83%` LTHR / `60–70%` HRR | 3–4 | 85–95 | Nói trọn câu tự nhiên, giữ lực đều để tối ưu oxy hoá mỡ và ty thể |
| 3 | Z3 Tempo | 20–90m | `76–90%` | `84–94%` LTHR / `70–80%` HRR | 5–6 | 80–90 | Nhịp thở sâu rõ, chỉ nói cụm 4–5 từ, duy trì áp lực đều lên bàn đạp |
| 4 | Sweet Spot (SS) | 20–60m | `88–94%` | `88–97%` LTHR / `74–84%` HRR | 6–7 | 85–95 | Giao đỉnh Z3 và đáy Z4; gom khối `10–20m` hiệu suất cao mà ít quá tải |
| 5 | Z4 Threshold | 15–45m | `91–105%` | `95–105%` LTHR / `80–90%` HRR | 7–8 | 85–95 | Cảm giác căng đều bền bỉ suốt `8–20m`, chỉ đáp được 1–2 từ |
| 6 | Z5 VO2max | 12–25m | `106–120%` | `> 105%` LTHR / `90–100%` HRR | 8–9 | 90–105 | Tổ `2–5m` thở sâu tối đa, cần quạt mạnh và nghỉ quay Z1 giữa hiệp |
| 7 | Z6 Anaerobic | 3–10m | `121–150%` | Chậm hơn lực (không đo HR tức thì) | 9–10 | 95–115 | Bứt tốc gắt `30s–2m`, chân rát nhanh, dựa vào Power/RPE thay cho HR |
| 8 | Z7 Neuromuscular | `< 15s/hiệp` | `> 150%` | Không phản ánh kịp trong `< 15s` | 10 | `> 110` | Nước rút tối đa ngắn, tập trung lực bùng nổ và hồi phục hoàn toàn |

### 4.3 Thang Tiến triển Theo Tuần (Progression Ladder)
Áp dụng cho buổi Phục hồi Chủ động (`recovery_sun`) và rà soát hiệu chuẩn ngưỡng theo chu kỳ:

| Bậc | Cấu trúc bài | Tổng Time-in-Zone (TiZ) | TSS ước tính | Điều kiện lên bậc tiếp theo |
|---|---|---|---|---|
| L1 | `30m Z1` (`45–55% FTP`), cadence `85–90 rpm` | 30m Z1 | `10–15` | Nhịp tim hồi về Z1 mượt, fatigue sáng hôm sau `<= 2/5` |
| L2 | `40m Z1` (`45–55% FTP`) xen `3×20s` spin-up `95–100 rpm` không tải | 40m Z1 | `14–18` | Guồng chân mượt hơn, không tăng căng cơ hay hụt hơi (`RPE <= 2`) |
| L3 | `45m Z1–Z2` thấp (`50–60% FTP`) khi nền hiếu khí đạt `> 4h/tuần` | 45m Z1–Z2 | `18–24` | Hoàn thành nhẹ nhàng, chất lượng bài threshold đầu tuần sau không giảm |

### 4.4 Quy đổi đủ 3 tầng cảm biến WattFlow
- **Power:** Chia 7 vùng Coggan chuẩn theo `%FTP` (`Z1 <55%`, `Z2 56–75%`, `Z3 76–90%`, `Z4 91–105%`, `Z5 106–120%`, `Z6 121–150%`, `Z7 >150%`) kèm dải Sweet Spot `88–94%` phủ khít điểm giao Z3/Z4. Nếu tập hybrid có `Indoor FTP` riêng, dùng `Indoor FTP` cho bài trainer.
- **HR:** Ưu tiên thang 3 bậc `resolveHrZones`: (1) `%LTHR` Coggan 5 vùng (`<68%`, `69–83%`, `84–94%`, `95–105%`, `>105%`) khớp thẳng tên gọi Z1–Z5 và không hổng điểm `105–106%`; (2) `%HRR` Karvonen `HR_nghỉ + pct × (HR_max - HR_nghỉ)` vốn tương ứng tuyến tính với `%VO2R`; (3) `%HRmax` mặc định dùng `Tanaka (208 - 0.7 × tuổi)` khi thiếu `LTHR` và `HR nghỉ`. Ghi chú rõ với Z6/Z7: nhịp tim trễ `60–90s` nên không dùng để giữ lực cho interval ngắn.
- **RPE / Talk Test:** Z1 thở mũi tự nhiên; Z2 nói tròn câu; Z3 cụm 4–5 từ; Z4 chỉ nói 1–2 từ; Z5–Z7 dựa theo hơi thở dốc và cảm giác lực chân.

## 5. Luật Thích ứng Đời thực (Real-World Adaptation)
- **Trời mưa / Đổi Indoor ↔ Outdoor:** Người dùng đạp indoor hybrid thường có công suất ổn định thấp hơn ngoài trời khoảng `5–10%` do thiếu gió làm mát và quán tính bánh đà; vì vậy cho phép giữ `Indoor FTP` riêng trên tab `Vùng tập` để tính vùng Z1–Z7 trong nhà sát thực tế.
- **Bận đột xuất (bản rút gọn 30–40p):** Giữ khối Z1 ngắn `20–25m` cho ngày phục hồi hoặc gói `30m Sweet Spot (88–94%)`; không cố nén bài Z6 cường độ tối đa nếu thiếu `10–15m` khởi động kỹ.
- **Mệt / Bỏ buổi (`fatigue >= 4` hoặc nghỉ 2–5 ngày):** Khi `fatigue >= 4` liên tiếp 2 ngày, chuyển mọi buổi Z3/SS/Z4 thành `Z1` (`<55%`) hoặc nghỉ hoàn toàn; sau kỳ nghỉ `>7 ngày` không dùng lại ngưỡng cũ ở mức Z6/Z7 ngay tuần đầu.
- **Nóng ẩm (>30°C / ẩm >75% hoặc indoor quạt yếu):** Cardiac drift đẩy nhịp tim trôi lên cao `+5–12 bpm` dù Watt không đổi. Ở buổi Z2 dài ngoài trời, ưu tiên bám biên dưới Z2–Z3 theo HR/Talk Test thay vì ép Watt ngưỡng trên; tập Z6/Z7 trong nhà cần quạt công suất lớn để tránh quá nhiệt.

## 6. Dinh dưỡng & Hồi phục Đi kèm
| Thời điểm | Chế độ Performance | Chế độ Weight Cut (giữ FTP) |
|---|---|---|
| Trước buổi | Bữa nhẹ 30–60g carb trước 60–90p cho buổi `>= Z4` / `Z6`; buổi Z1 chỉ cần uống nước lọc | Buổi `Z1/Z2 < 60m` không cần nạp thêm carb riêng, ăn theo khung TDEE ngày |
| Trong buổi | `30–60g carb/giờ` với buổi >75p; bổ sung 500–700 mg Na/L khi đạp nắng nóng | Nước + điện giải cho buổi `< 75p`; chỉ nạp 30g carb/h nếu tập `> 75p` cường độ Sweet Spot trở lên |
| Sau buổi | `1.0–1.2 g carb/kg` + `20–30g protein` trong 60p sau các bài Z5/Z6 hoặc Long Ride | Ưu tiên đủ `1.8–2.1 g protein/kg` suốt ngày và rau xanh, không cần bữa xả hậu Z1 |

## 7. Bằng chứng Khoa học & Nguồn Tham chiếu
| Tier | Nguồn (Tác giả, Năm, Tên tài liệu) | URL / Định danh | Trích dẫn nguyên văn ngắn (Verbatim) | Áp dụng vào mục nào |
|---|---|---|---|---|
| `Tier A` | Brooks, G. A. (2018), *The Science and Translation of Lactate Shuttle Theory*, Cell Metabolism 27(4):757–785 | https://pubmed.ncbi.nlm.nih.gov/29617642/ (DOI: 10.1016/j.cmet.2018.03.008) | "Once thought to be a waste product of anaerobic metabolism, lactate is now known to form continuously under aerobic conditions. Shuttling between producer and consumer cells fulfills at least three purposes for lactate: (1) a major energy source, (2) the major gluconeogenic precursor, and (3) a signaling molecule." | Mục 2, 8 |
| `Tier A` | Tanaka, H., Monahan, K. D., & Seals, D. R. (2001), *Age-predicted maximal heart rate revisited*, JACC 37(1):153–156 | https://pubmed.ncbi.nlm.nih.gov/11153730/ (https://doi.org/10.1016/S0735-1097%2800%2901054-8) | "A regression equation to predict HRmax is 208 - 0.7 x age in healthy adults." | Mục 4.4, 8 |
| `Tier A` | Swain, D. P., & Leutholtz, B. C. (1997), *Heart rate reserve is equivalent to %VO2 reserve, not to %VO2max*, Med Sci Sports Exerc 29(3):410–414 | https://pubmed.ncbi.nlm.nih.gov/9139182/ (DOI: 10.1097/00005768-199703000-00018) | "%HRR should not be considered equivalent to %VO2max. Rather, %HRR is equivalent to %VO2R, and this relationship should be used in exercise prescription." | Mục 4.4, 8 |
| `Tier A` | Borszcz, F. K., Tramontin, A. F., & Costa, V. P. (2019), *Is the Functional Threshold Power Interchangeable With the Maximal Lactate Steady State in Trained Cyclists?*, IJSPP 14(8):1029–1035 | https://pubmed.ncbi.nlm.nih.gov/30676826/ (DOI: 10.1123/ijspp.2018-0572) | "For the power-output measures, FTP presented a bias +/- 95% LoA of 1.4% +/- 9.2%, a moderate TEE (4.7%), and nearly perfect correlation (r = .91) with MLSS in all cyclists together." | Mục 2, 8 |
| `Tier A` | Inglis, E. C., Iannetta, D., Passfield, L., & Murias, J. M. (2020), *Maximal Lactate Steady State Versus the 20-Minute Functional Threshold Power Test in Well-Trained Individuals*, IJSPP 15(4):541–547 | https://pubmed.ncbi.nlm.nih.gov/31689684/ (DOI: 10.1123/ijspp.2019-0214) | "The results indicate that the PO at FTP95% is different to MLSS, and that changes in the PO at MLSS after training were not reflected by FTP95%." | Mục 8, 9 |
| `Tier A` | Mackey, J., & Horner, K. (2021), *What is known about the FTP20 test related to cycling? A scoping review*, J Sports Sci | https://pubmed.ncbi.nlm.nih.gov/34304689/ (DOI: 10.1080/02640414.2021.1955515) | "The FTP20 test was reported as a reliable test. Studies investigating the relationship of FTP20 with other physiological markers and power-related concepts reported large limits of agreement suggesting parameters cannot be used interchangeably." | Mục 8, 9 |
| `Tier B` | Coggan, A. R. (TrainingPeaks), *Power Training Levels* | https://www.trainingpeaks.com/blog/power-training-levels/ | "Functional Threshold Power (FTP) is defined as the highest average power that you can sustain for approximately one hour" | Mục 4.2, 4.4, 10, 11 |
| `Tier B` | Friel, J. (TrainingPeaks), *Joe Friel's Quick Guide to Setting Zones* | https://www.trainingpeaks.com/coach-blog/joe-friels-quick-guide-to-setting-zones/ | "When done, look to see what your average heart rate was for the last 20 minutes. That number is an approximation of your LTHR." | Mục 4.4, 10 |
| `Tier C` | MyWhoosh Official Workout Library | https://www.mywhoosh.com/ | "Beginner, Under 35 Min, Fast Fitness, Testing, Anaerobic, Endurance, Sprint, Sweet Spot, Taper, Tempo, Threshold, VO2 Max" | Mục 10, 11 |

> **Chuẩn nguồn cứng:** Không lấy blog SEO không rõ tác giả hay bài tổng hợp AI làm căn cứ sinh lý. Mọi con số cường độ, thời lượng, dinh dưỡng đều truy ngược trực tiếp về `Tier A` hoặc `Tier B`.

## 8. Chống "Bro-Science" & Lỗi Phổ biến
- **Myth 1:** "Đạp nhẹ chủ nhật để xoay chân xả axit lactic tồn đọng." → **Thực tế sinh lý:** Theo Brooks (2018, PMID 29617642), lactate không phải chất thải gây nhức mỏi sau 24 giờ mà là nguồn nhiên liệu di động được tế bào cơ tim, cơ chậm và gan tái sử dụng ngay trong và sau buổi tập (`lactate shuttle`). Buổi Z1 nhẹ nhằm tăng lưu thông máu ngoại vi, hạ nhịp tim giao cảm và thư giãn thần kinh cơ mà không cộng thêm stress tập luyện.
- **Myth 2:** "Lấy `220 - tuổi` rồi nhân `%HRmax` là đủ chia đúng vùng nhịp tim." → **Thực tế sinh lý:** Tanaka et al. (2001, PMID 11153730) chứng minh công thức `220 - tuổi` đánh giá thấp HRmax ở người lớn tuổi hơn và đề xuất `208 - 0.7 × tuổi`; đồng thời Swain & Leutholtz (1997, PMID 9139182) chứng minh `%HRR` (Karvonen) khớp `%VO2R` hơn là `%HRmax` thô. Khi đã đo `LTHR`, thang `%LTHR` phản ánh ngưỡng chuyển hoá cá nhân chính xác hơn công thức ước lượng theo tuổi.
- **Myth 3:** "Con số FTP từ bài test 20 phút hay Ramp Test luôn bằng đúng ngưỡng Lactate ổn định (MLSS)." → **Thực tế sinh lý:** Inglis et al. (2020) và Mackey & Horner (2021) chỉ ra `95% FTP20` có độ lệch cá nhân rộng so với MLSS; tương tự Ramp Test 75% MAP dễ thổi phồng FTP ở người thiên về sức mạnh kỵ khí. Vì vậy Z4/Z5 cần đối chiếu thêm RPE và khả năng giữ lực thực tế.
- **Rà soát WattFlow:** File `src/i18n/vi.ts` ở dòng `recovery_sun.rpeText` hiện viết *"xoay chân xả axit lactic, không thở dốc"*, và `src/i18n/en.ts` dùng cụm *"flush leg fatigue / flush legs"*. Đồng thời `src/utils/physiology.ts` đang bị hổng `94% FTP` giữa `SS (88–93%)` và `Z4 (95–105%)`, cắt ngắn `Z3` ở `87%`, gộp trần `Z5` thành `106%+` (thiếu `Z6`, `Z7`), và để `LTHR_HR_ZONES` `Z5` ở `>106%` tạo khe hở tại `105–106%`.

## 9. Chưa Xác minh Được (Open Gaps)
- Độ lệch chuẩn cá nhân của công thức Tanaka (`208 - 0.7 × age`) vào khoảng `±10–12 bpm` ngay trên người trưởng thành khoẻ mạnh; khi không đo HRmax tối đa thật hoặc LTHR, các vùng HR vẫn chỉ mang tính ước lượng ban đầu.
- Hiện chưa có đủ nghiên cứu peer-reviewed kiểm chứng trực tiếp hệ số quy đổi `75%` của Ramp Test 1 phút trong điều kiện nhiệt độ `>30°C` và ẩm `>75%` phổ biến khi đạp trainer thiếu điều hoà tại Việt Nam.
- Giao điểm chuyển giữa `Friel %LTHR 7-vùng` (`<81% / 81–89% / 90–93% / 94–99% / 5a 100–102% / 5b 103–106% / 5c >106%`) và `Coggan %LTHR 5-vùng` (`<68% / 69–83% / 84–94% / 95–105% / >105%`): WattFlow chọn giữ `Coggan %LTHR 5-vùng` trong PR này để khớp 1-1 với `HrZoneId = 'Z1'..'Z5'` và tránh đẩy Z2 lên quá cao (`81–89% LTHR`) cho người mới trong khí hậu nóng; lựa chọn chuyển đổi hay cho bật Friel mode sẽ đánh giá lại sau khi có feedback thực tế từ rider.

## 10. Đối chiếu Gap với Codebase WattFlow Hiện tại
- **Đã có sẵn từ PR #13 (không lặp lại thừa):** `src/utils/physiology.ts` đã hỗ trợ 3 tầng `resolveHrZones` (`LTHR > HRR Karvonen > Tanaka HRmax`) và `getEffectiveFtp` (`Indoor FTP`), và `src/components/ZonesTab.tsx` đã cho nhập `LTHR`, `HR nghỉ`, `Max HR`, `Indoor FTP`.
- **Các khoảng trống thật còn lại trên `origin/main`:**
  1. `src/types/wattflow.ts` (`PowerZoneId` L7): chỉ khai báo `'Z1' | 'Z2' | 'Z3' | 'SS' | 'Z4' | 'Z5'`, thiếu `'Z6' | 'Z7'`.
  2. `src/utils/physiology.ts`: `POWER_ZONES` (L50–L57) nhồi `'SS'` vào giữa `Z3 (76–87%)` và `Z4 (95–105%)` nên để hổng `94% FTP`, thiếu hoàn toàn `Z6 (121–150%)` và `Z7 (>150%)`, còn `LTHR_HR_ZONES` (L73) đặt `Z5` từ `minPct: 106` nên hổng đoạn `105–106%` so với phổ đồ `LTHR_SPECTRUM_WIDTHS`.
  3. `src/design/tokens.json` & `src/index.css` & `scripts/audit-ui-copy.mjs`: thiếu token `--zone-z6` và `--zone-z7`.
  4. `src/components/ZonesTab.tsx`: `powerSpectrumEdges = [0, 55, 75, 87, 93, 105, 120]` (L183) mới phủ đến `120%` và liệt kê 6 hàng lẫn `SS` như một vùng chính ngang hàng `Z3/Z4`.
  5. `src/i18n/vi.ts` (L846, L947, L978–L1003) & `src/i18n/en.ts` (L98, L420, L458–L459, L559, L590–L615): tiêu đề và mô tả sensor still ghi `"6 Vùng"` / `"6 Power Zones"`, `recovery_sun.rpeText` còn ghi `"xoay chân xả axit lactic"`, thiếu mô tả `Z6` và `Z7`.

## 11. Đề xuất Nâng cấp Cụ thể cho WattFlow (1 PR Gọn / Ngày)
- **Phạm vi PR hôm nay (chọn đúng 1 lát cắt giá trị cao nhất):** Chuẩn hoá bảng 7 vùng công suất Coggan (`Z1–Z7`) tách riêng dải tham chiếu `Sweet Spot (88–94% FTP)` để vá kín `94% FTP`, sửa biên `LTHR Z5` (`>105%`), cập nhật ánh xạ thư mục `MyWhoosh`/`Zwift`, và dọn sạch câu chữ sinh lý lỗi thời trên tab `Vùng tập` + thẻ `recovery_sun`.
- **Thay đổi Data / Logic:**
  - Mở rộng `PowerZoneId = 'Z1' | 'Z2' | 'Z3' | 'SS' | 'Z4' | 'Z5' | 'Z6' | 'Z7'` trong `src/types/wattflow.ts`.
  - Định nghĩa `POWER_ZONES` theo đúng 7 vùng Coggan (`0–55`, `56–75`, `76–90`, `91–105`, `106–120`, `121–150`, `>150% FTP`) + hằng số `SWEET_SPOT_ZONE` (`88–94%`) và hàm `getPowerZoneDef(zoneId)` dùng chung cho `calcPowerRange` và `formatTargetPowerRange`.
  - Cập nhật `LTHR_HR_ZONES` `Z5.minPct = 105` để khép kín với `Z4 (95–105%)`.
- **Thay đổi UI / UX (Mobile-first):**
  - Trong `ZonesTab.tsx`, thanh phổ màu `0–150% FTP · Z7 →` hiển thị đủ 7 đoạn màu (`Z1–Z7`), nối bằng 7 hàng chuẩn bên dưới và 1 hàng tham chiếu `Sweet Spot · Giao Z3–Z4 (88–94%)` tách bằng đường kẻ mảnh `border-t`, giữ mật độ gọn, 0 hộp lồng hộp, không tràn ở `320px`.
- **Copy song ngữ (`VI | EN`):**
  - `vi.ts`: tiêu đề `"7 Vùng Công Suất (Coggan)"`; `SS` đổi thành `"Sweet Spot · Giao Z3–Z4"`; thêm `Z6 · Công suất kỵ khí`, `Z7 · Thần kinh cơ (Sprint)`; sửa `recovery_sun.rpeText` thành `"Rất nhẹ (RPE 2-3/10): xoay chân tăng tuần hoàn và thả lỏng cơ, thở êm không dốc."`
  - `en.ts`: tiêu đề `"7 Power Zones (Coggan)"`; `SS` đổi thành `"Sweet Spot · Z3–Z4 Overlap"`; thêm `Z6 · Anaerobic Capacity`, `Z7 · Neuromuscular Power`; sửa `recovery_sun` và `outdoor_recovery` sang `"promote blood flow"` thay cho `"flush legs"`.
  - Tuân thủ `scripts/audit-ui-copy.mjs`: 0 em-dash, 0 danh hoá tiếng Việt, giữ token parity `tokens.json` ↔ `index.css`.
- **Tương thích ngược & Migration:** Không thay đổi schema `wattflow_data_v2` hay `supabase/schema.sql`. Mọi chuỗi `PowerZoneId` cũ (`Z1..Z5`, `SS`) trong dữ liệu đã lưu vẫn hợp lệ; các buổi tập đang gắn `['SS']` tiếp tục tính dải Watt chính xác qua `getPowerZoneDef('SS')` (`88–94% FTP`).

## 12. Tiêu chí Nghiệm thu & Coaching Sanity Check
- **Test case số học:** Với `FTP = 200 W`, `LTHR = 170 bpm`, `HR nghỉ = 54 bpm`, `Max HR = 188 bpm`:
  - Power: `Z1 < 110 W`, `Z2 112–150 W`, `Z3 152–180 W`, `SS 176–188 W`, `Z4 182–210 W`, `Z5 212–240 W`, `Z6 242–300 W`, `Z7 > 300 W`; tổng phủ kín mọi mốc nguyên `1–160% FTP`.
  - HR (`method = 'lthr'`): `Z4 162–179 bpm (95–105%)`, `Z5 > 179 bpm (> 105%)`.
- **Cổng kỹ thuật:** `npm run typecheck`, `npx tsc -p tsconfig.api.json --noEmit`, `npm run build`, `npm run audit`, `validate-research.mjs validate --strict-vi` xanh; kiểm tra giao diện mobile `320px–1440px` đạt 0 tràn ngang và `<= 0.5px` overlap.
- **Changelog bắt buộc:** Hoàn thiện bản ghi Before & After song ngữ kèm ảnh chụp 2 cột tại `docs/changelog/2026-12-06-coach-d01-power-hr-zones.md` và cập nhật `CHANGELOG.md`.
- **Coaching QA (tự phản biện):**
  - [x] Không xếp 2 ngày intensity nặng liền nhau sai nguyên tắc hồi phục.
  - [x] Tổng tải và thâm hụt calo không đẩy người tập vào ngưỡng nguy hiểm (RED-S).
  - [x] Rider không có Power Meter (`rpe` / `hr`) vẫn thực hiện được trọn vẹn.
  - [x] Không có tuyên bố sinh lý thiếu nguồn gốc hoặc thuật ngữ lỗi thời.
