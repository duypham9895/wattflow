# [CR-2026-12-07-D08-P6-periodized-nutrition] Dinh dưỡng Chu kỳ hoá ("Fuel for the Work Required") & Giảm cân An toàn Tránh RED-S

## 1. Metadata & Phạm vi
- **Mã backlog:** `D08`
- **Trụ cột:** `P6` (Dinh dưỡng theo Buổi tập & Khí hậu Nóng Ẩm)
- **Hồ sơ người đạp mục tiêu:** 3–8 giờ/tuần, road/gravel/indoor hybrid ở cả 3 tầng cảm biến (`rpe`, `hr`, `power`), đặc biệt nhóm đi làm văn phòng đang giảm cân (`base_cut_16w`, `cut_8w`, `cut_12w`) muốn giữ hoặc tăng FTP mà không rơi vào thiếu hụt năng lượng tương đối (RED-S / LEA), cùng nhóm xây sức bền và hiệu năng (`endurance_build_12w`, `performance_12w`, `maintenance_4w`).
- **Trạng thái:** `Reviewed`
- **Ngày tạo:** `2026-12-07`
- **Reviewer / Quan hệ model:** Gemini (same vendor, same priors; no external verifier ran; chưa có HLV hay chuyên gia dinh dưỡng thể thao người thật kiểm định)

## 2. Cơ chế Sinh lý & Kết quả Kỳ vọng
- **Hệ năng lượng / Thích nghi đích:** Đồng bộ nguồn cung năng lượng và glycogen cơ với đòi hỏi trao đổi chất của từng buổi tập ("Fuel for the Work Required", Impey et al. 2018; Jeukendrup 2017) thay vì ăn phẳng một mức calo duy nhất suốt tuần. Buổi nặng (`Sweet Spot`, `Threshold`, `VO2max`, `FTP Test`) và buổi đường dài (`Long Ride >= 75–90 phút`) tiêu thụ glycogen cao nên cần nạp đủ tinh bột trước, trong và sau buổi để giữ chất lượng công suất, hạn chế dị hoá đạm cơ và tránh hố năng lượng cấp trong ngày (Within-Day Energy Deficiency, Torstveit et al. 2018). Ngược lại, ngày nghỉ và ngày Z2 ngắn chủ yếu dùng oxy hoá mỡ nên dồn phần lớn mức thâm hụt an toàn vào những ngày này, đồng thời khoá sàn Năng lượng Khả dụng (`Energy Availability >= 30 kcal/kg FFM/ngày`, Loucks et al. 2011; Mountjoy et al. 2023) và giữ tốc độ giảm cân `<= 0,7%` trọng lượng cơ thể mỗi tuần (Garthe et al. 2011).
- **Tín hiệu thành công đo được (sau 4–8 tuần):** Giảm mỡ ổn định `0,4–0,7%` cân nặng/tuần trong chu kỳ Cut mà vẫn giữ hoặc tăng FTP (`W/kg` tăng thực chất), hoàn thành đủ tổ ở các buổi `Sweet Spot` / `Threshold` với `RPE` ổn định (`6–8/10`), giảm rõ cảm giác đuối cuối buổi Long Ride, ngủ sâu và không xuất hiện chuỗi `fatigue >= 4` kéo dài do thiếu năng lượng tích luỹ.

## 3. Đối tượng Phù hợp & Chống chỉ định (An toàn Huấn luyện)
- **Nên áp dụng khi:**
  - Rider đang chạy chu kỳ giảm cân (`base_cut_16w`, `cut_8w`, `cut_12w`) cần bảo toàn công suất buổi nặng và tránh cảm giác đói kiệt sau Long Ride cuối tuần.
  - Rider ở chu kỳ `endurance_build_12w`, `performance_12w` hoặc `maintenance_4w` muốn chia lượng tinh bột thực tế theo từng ngày để buổi nặng đủ nhiên liệu mà ngày nghỉ không dư calo thừa.
  - Phù hợp cho cả 3 tầng cảm biến (`rpe`, `hr`, `power`) vì năng lượng buổi đạp tự ước tính từ khối bài tập + FTP khi có Power Meter, hoặc quy đổi theo cân nặng và nhóm cường độ (`MET`) khi tập theo HR/RPE.
- **KHÔNG áp dụng / Phải hạ bậc khi:**
  - Đang có dấu hiệu lâm sàng nghi ngờ RED-S (mệt kéo dài, rối loạn kinh nguyệt ở nữ, sụt ham muốn hoặc giảm testosterone sáng ở nam, gãy xương do mỏi, ốm vặt liên tục, sụt nhịp tim tối đa kèm mất ngủ): phải dừng ngay thâm hụt, chuyển về `maintenance_4w` hoặc `endurance_build_12w` (`EA >= 45 kcal/kg FFM/ngày`) và gặp bác sĩ thể thao hoặc chuyên gia dinh dưỡng (RDN/CSSD).
  - Người có tiền sử rối loạn ăn uống: không nên đếm chặt từng gram calo/macro; ưu tiên hướng dẫn đĩa ăn định tính theo nhóm buổi tập.
  - Đang sốt, chấn thương cấp hoặc vừa ốm dậy: tạm ngưng thâm hụt calo cho đến khi hồi phục hoàn toàn.

## 4. Đơn thuốc Huấn luyện Định lượng (Quantitative Prescription)

### 4.1 Cấp Chu kỳ (nếu là giáo án nhiều tuần)
- **Độ dài & tỷ lệ Load:Deload:** Áp dụng xuyên suốt mọi chu kỳ 4–16 tuần (`3:1` hoặc `2:1`). Tuần Deload có ít buổi nặng và thời lượng ngắn hơn nên động cơ tự hạ nhẹ lượng tinh bột và calo ngày đạp theo khối lượng thực tế mà không cần giảm trần đạm.
- **Phân bổ cường độ (TID) & điều phối thâm hụt theo 4 bậc nhiên liệu (`FuelingDayTier`):**
  - `rest` (Ngày nghỉ): giữ `115%` mức thâm hụt nền của chu kỳ Cut (trần `-600 kcal`, vẫn bị khoá bởi sàn `EA >= 30 kcal/kg FFM/ngày`); không cộng thặng dư ở chu kỳ Performance. Nếu ngày nghỉ phát sinh buổi đạp thực tế (`actualDayRideKcal > 0`), bậc nhiên liệu tự nâng theo mức tiêu hao thực (`easy_z2` / `key_intensity` / `long_ride`) để năng lượng bổ sung ưu tiên nạp tinh bột thay vì tràn sang chất béo.
  - `easy_z2` (Đạp nhẹ Z2 / Phục hồi / Deload): giữ `100%` mức thâm hụt nền ở chu kỳ Cut (`0 kcal` ở Performance, Maintenance và Endurance).
  - `key_intensity` (`Sweet Spot`, `Threshold`, `VO2max`, `Tempo`, `FTP/LTHR/Talk Test`): hạ thâm hụt xuống còn `35%` nền ở chu kỳ Cut (`+150 kcal` ở Performance) và bù năng lượng buổi đạp bằng tinh bột.
  - `long_ride` (Đường dài `>= 90 phút`, hoặc `>= 75 phút` với `outdoor_sat_long`/`gran_fondo_sat` ngoài tuần Deload): giữ `0%` thâm hụt ở chu kỳ Cut (`+150 kcal` ở Performance) để chặn đứng hố năng lượng cấp trong ngày; với buổi đốt rất lớn (`> 1.000 kcal`), trần tinh bột mở rộng linh hoạt lên tối đa `12 g/kg` theo ACSM 2016.
- **Tốc độ tăng tải / giảm cân khuyến nghị:** Tốc độ giảm cân tối đa `<= 0,7%` trọng lượng cơ thể/tuần (Garthe et al. 2011), sàn đạm `1,8–2,1 g/kg` trọng lượng tham chiếu khi Cut hoặc từ `40` tuổi trở lên (`1,6–1,9 g/kg` khi duy trì/hiệu năng), sàn chất béo bảo vệ tối thiểu `>= 20%` năng lượng nền (tới `0,75 g/kg` nam / `0,8 g/kg` nữ nhưng không vượt `32%` ngân sách calo ngày cắt sâu để không bóp tinh bột; Thomas et al. 2016).

### 4.2 Cấp Buổi tập (Structured Workout Blocks & Fueling Matrix)
Bảng ánh xạ 4 bậc nhiên liệu ngày (`FuelingDayTier`) áp dụng lên cấu trúc buổi tập mẫu của WattFlow (ví dụ rider nam `74 kg`, `173 cm`, `32 tuổi`, `NEAT vừa 1,32`, `FTP 220 W`, chu kỳ Cut `-550 kcal/ngày` nền so với Performance `+150 kcal`):

| # | Pha / Bậc ngày | Thời lượng | Power (`%FTP`) | HR (`%LTHR` / `%MaxHR`) | RPE (1–10) | Cadence (rpm) | Coaching Cue (ngắn, thực chiến) |
|---|---|---|---|---|---|---|---|
| 1 | `rest` (Ngày nghỉ) | 0p đạp (15p giãn cơ) | 0% | Nghỉ | 1–2 | 0 | Cut: `2,2–2,3 g/kg` carb (`161–169 g`), đạm `1,9 g/kg`, béo `>= 20%` nền; ăn đủ rau và ngủ sớm |
| 2 | `easy_z2` (Z2 / Phục hồi) | 45–60p | 56–75% | Z1–Z2 | 3–5 | 85–95 | Cut: `3,5–4,8 g/kg` carb; ăn nhẹ trước đạp nếu sáng sớm đói |
| 3 | `key_intensity` (SS / Z4 / Z5 / Test) | 45–60p | 88–120% | Z3–Z5 | 7–9 | 85–95 | Cut: `4,5–6,5 g/kg` carb; nạp 25–35g carb trước 30p và phục hồi ngay sau buổi |
| 4 | `long_ride` (Long Ride / Gran Fondo) | 90–180p | 56–85% | Z2–Z3 | 4–6 | 85–92 | Cut: `5,5–8,2 g/kg` carb (mở tới `12 g/kg` nếu đốt `> 1.000 kcal`); ăn sáng đủ tinh bột, không ép nhịn đói trên yên |

### 4.3 Thang Tiến triển Theo Tuần (Progression Ladder)
Tiến triển áp dụng dinh dưỡng chu kỳ hoá qua 3 mức từ tuần 1 đến tuần 12:

| Bậc | Cấu trúc bài | Tổng Time-in-Zone (TiZ) | TSS ước tính | Điều kiện lên bậc tiếp theo |
|---|---|---|---|---|
| L1 | Tách 2 cực đơn giản: ngày tập nặng/dài ăn thêm 1–2 bát cơm hoặc bánh mì so với ngày nghỉ | `3–4 giờ/tuần` | `150–220 TSS/tuần` | Hoàn thành 2 tuần không bỏ bữa sau buổi nặng, cân nặng giảm `<= 0,7%/tuần` |
| L2 | Áp dụng đủ 4 bậc (`rest` / `easy_z2` / `key_intensity` / `long_ride`) theo số gram carb và đạm trên `TodayTab` | `5–6 giờ/tuần` | `250–360 TSS/tuần` | Giữ ổn định `RPE` ở Sweet Spot / Threshold, không xuất hiện tụt sức cuối buổi |
| L3 | Kết hợp phân bổ ngày với nạp carb trên yên ở buổi `>= 90p` (nối sang `D09`) và điều chỉnh theo `fatigue` tuần | `6–8 giờ/tuần` | `360–480 TSS/tuần` | `EA >= 30 kcal/kg FFM/ngày` liên tục, cải thiện `W/kg` ở lần re-test FTP giữa chu kỳ |

### 4.4 Quy đổi đủ 3 tầng cảm biến WattFlow
- **Power:** Ưu tiên tính công cơ học trực tiếp từ `plannedBlocks` và `effectiveFtp` (`1 kJ ≈ 1 kcal` ở hiệu suất cơ học `~23,9%`), nhờ đó ngày Indoor có `indoorFtp` riêng vẫn ra đúng lượng calo đốt của trainer.
- **HR:** Khi chưa có FTP (`ftpWatts === null`), ước tính năng lượng tiêu hao theo công thức cân nặng theo vùng chính `weightKg × 0,105 × (ZONE_IF_MULT[zone] / 0,68) × phút` (`~0,100 kcal/kg/phút` cho `Z2`, `0,120` cho `Z3`, `0,133` cho `SS`, `0,142` cho `Z4`, `0,130` cho `Z5`), đồng bộ đủ 4 bậc nhiên liệu ngày.
- **RPE / Talk Test:** Dùng cùng mô hình quy đổi theo cân nặng và loại buổi (`archetype` + `durationMin`), nên rider không gắn bất kỳ cảm biến nào vẫn nhận đủ mục tiêu Calo, Tinh bột, Đạm, Chất béo và cảnh báo RED-S trên `TodayTab` và `ZonesTab`.

## 5. Luật Thích ứng Đời thực (Real-World Adaptation)
- **Trời mưa / Đổi Indoor ↔ Outdoor:** Khi bấm `Trời mưa → Đổi Indoor` (`indoor_long_equiv` 60p thay cho `outdoor_sat_long` 120p), hàm phân loại tự hạ ngày đó từ `long_ride` về `easy_z2` (do thời lượng còn 60p), giảm ngay calo và carb tương ứng để không nạp thừa 500 kcal cho buổi ngắn đi một nửa.
- **Bận đột xuất (bản rút gọn 30–40p):** Khi bấm `Rút gọn 30p` (`quick_30m_hiit`), buổi vẫn thuộc nhóm `key_intensity` nhưng lượng `dayRideKcal` tự thu nhỏ theo `30 phút`, giữ tỷ lệ carb tốt cho 2 tổ Sweet Spot mà không đội tổng calo.
- **Mệt / Bỏ buổi (`fatigue >= 4` hoặc nghỉ 2–5 ngày):** Nếu hoán đổi buổi nặng sang ngày nghỉ trong tuần (`Swap Day`), `TodayTab` tự đọc `selectedDay` mới nên ngày vừa chuyển sang nghỉ lập tức nhận định mức `rest`, còn ngày nhận buổi tập nhận định mức `key_intensity` hoặc `long_ride`. Nếu đang rơi vào `fatigue >= 4` nhiều ngày liền trong chu kỳ Cut, nên ăn về mức bảo toàn `TDEE` 2–3 ngày trước khi cắt tiếp.
- **Nóng ẩm (>30°C / ẩm >75% hoặc indoor quạt yếu):** Đạp trong nền nhiệt nóng ẩm làm tăng tỷ lệ tiêu thụ glycogen và dễ làm giảm cảm giác thèm ăn ngay sau buổi tập (Loucks et al. 2011). Ưu tiên tinh bột dạng lỏng hoặc mềm dễ nuốt trong 60 phút sau tập (sữa chua uống, sinh tố chuối, cháo, phở) để không rơi vào thiếu hụt năng lượng ngoài ý muốn.

## 6. Dinh dưỡng & Hồi phục Đi kèm
| Thời điểm | Chế độ Performance / Endurance | Chế độ Weight Cut (giữ FTP, tránh RED-S) |
|---|---|---|
| Trước buổi | `key_intensity` / `long_ride`: `1–2 g carb/kg` trước 1,5–3 giờ (hoặc `30–40 g` dễ tiêu trước 30p nếu đạp 5h sáng) | Bắt buộc giữ `20–35 g` carb dễ tiêu trước buổi nặng hoặc đường dài (`1 chuối + lát bánh mì`); chỉ để bụng nhẹ ở buổi Z2 ngắn `< 60p` nếu quen và không chóng mặt |
| Trong buổi | `easy_z2 < 60p`: nước lọc + điện giải; `long_ride >= 90p`: nạp `30–60 g carb/giờ` (chi tiết điện giải & tính bình nước sẽ tách sang `D09`) | Không nhịn đói trên buổi `>= 90p`; nạp tối thiểu `30–45 g carb/giờ` trên đường dài để tránh kiệt glycogen và ngăn ăn bù mất kiểm soát buổi chiều |
| Sau buổi | `1,0 g carb/kg` + `25–35 g protein` trong 60p sau buổi nặng/dài để nạp lại glycogen cho buổi hôm sau | Ưu tiên `30–40 g protein` kèm phần lớn lượng tinh bột còn lại của ngày ngay sau buổi tập, giữ bữa tối gọn và đủ rau, ngủ sớm `>= 7,5 giờ` |

## 7. Bằng chứng Khoa học & Nguồn Tham chiếu
- *Ghi chú tra cứu:* Đối chiếu `docs/coaching-research/evidence/sources.jsonl` trước khi tìm mới (chưa có nguồn dinh dưỡng `P6`); các nguồn `Tier A` và `Tier B` dưới đây đều lấy trực tiếp từ PubMed, DOI và trang chuyên môn gốc.

| Tier | Nguồn (Tác giả, Năm, Tên tài liệu) | URL / Định danh | Trích dẫn nguyên văn ngắn (Verbatim) | Áp dụng vào mục nào |
|---|---|---|---|---|
| `Tier A` | Impey, S. G., Hearris, M. A., Hammond, K. M., Bartlett, J. D., Louis, J., Close, G. L., & Morton, J. P. (2018), *Fuel for the Work Required: A Theoretical Framework for Carbohydrate Periodization and the Glycogen Threshold Hypothesis*, Sports Medicine 48(5):1031–1048 | https://pubmed.ncbi.nlm.nih.gov/29453741/ (DOI: 10.1007/s40279-018-0867-7) | "We also present the 'fuel for the work required' paradigm (representative of an amalgamation of train-low models) whereby CHO availability is adjusted in accordance with the demands of the upcoming training session(s)" | Mục 2, 4, 8, 11 |
| `Tier A` | Mountjoy, M., Ackerman, K. E., Bailey, D. M., Burke, L. M., Constantini, N., Hackney, A. C., et al. (2023), *2023 International Olympic Committee's (IOC) consensus statement on Relative Energy Deficiency in Sport (REDs)*, BJSM 57(17):1073–1097 | https://pubmed.ncbi.nlm.nih.gov/37752011/ (DOI: 10.1136/bjsports-2023-106994) | "Graded arrows illustrate a continuum from adaptable LEA to problematic LEA exposure, with the former representing benign physiological adaptations to energy fluctuations (ie, physiological plasticity), while the outer region of the hub notes the range of health and performance concerns which can be associated with the latter." | Mục 2, 3, 8, 9, 11 |
| `Tier A` | Thomas, D. T., Erdman, K. A., & Burke, L. M. (2016), *Position of the Academy of Nutrition and Dietetics, Dietitians of Canada, and the American College of Sports Medicine: Nutrition and Athletic Performance*, MSSE 48(3):543–568 | https://pubmed.ncbi.nlm.nih.gov/26891166/ (DOI: 10.1249/MSS.0000000000000852) | "It is the position of the Academy of Nutrition and Dietetics, Dietitians of Canada, and the American College of Sports Medicine that the performance of, and recovery from, sporting activities are enhanced by well-chosen nutrition strategies." | Mục 4, 6, 11 |
| `Tier A` | Loucks, A. B., Kiens, B., & Wright, H. H. (2011), *Energy availability in athletes*, Journal of Sports Sciences 29(Suppl 1):S7–S15 | https://pubmed.ncbi.nlm.nih.gov/21793767/ (DOI: 10.1080/02640414.2011.588958) | "It argues that the concept of energy availability is more useful than the concept of energy balance for managing the diets of athletes." | Mục 2, 5, 9, 11 |
| `Tier A` | Torstveit, M. K., Fahrenholtz, I., Stenqvist, T. B., Sylta, Ø., & Melin, A. (2018), *Within-Day Energy Deficiency and Metabolic Perturbation in Male Endurance Athletes*, IJSNEM 28(4):419–427 | https://pubmed.ncbi.nlm.nih.gov/29405793/ (DOI: 10.1123/ijsnem.2017-0337) | "Larger single-hour energy deficits were associated with higher cortisol levels (r = -.499, p = .004) and a lower testosterone:cortisol ratio (r = .431, p = .015)" | Mục 2, 4, 8 |
| `Tier A` | Garthe, I., Raastad, T., Refsnes, P. E., Koivisto, A., & Sundgot-Borgen, J. (2011), *Effect of two different weight-loss rates on body composition and strength and power-related performance in elite athletes*, IJSNEM 21(2):97–104 | https://pubmed.ncbi.nlm.nih.gov/21558571/ (DOI: 10.1123/ijsnem.21.2.97) | "In conclusion, data from this study suggest that athletes who want to gain LBM and increase 1RM strength during a WL period combined with strength training should aim for a weekly BW loss of 0.7%." | Mục 2, 4, 11 |
| `Tier A` | Gejl, K. D., & Nybo, L. (2021), *Performance effects of periodized carbohydrate restriction in endurance trained athletes: a systematic review and meta-analysis*, JISSN 18:37 | https://pubmed.ncbi.nlm.nih.gov/34001184/ (DOI: 10.1186/s12970-021-00435-3) | "Based on the available literature, we therefore conclude that periodized carbohydrate restriction does not per se enhance performance in endurance-trained athletes." | Mục 8, 9 |
| `Tier A` | Boer, P. (1984), *Estimated lean body mass as an index for normalization of body fluid volumes in humans*, Am J Physiol 247(4 Pt 2):F632–F636 | https://pubmed.ncbi.nlm.nih.gov/6496691/ (DOI: 10.1152/ajprenal.1984.247.4.F632) | "Estimated lean body mass as an index for normalization of body fluid volumes in humans" | Mục 9, 10, 11 |
| `Tier B` | Jeukendrup, A. E. (2017 & MySportScience), *Periodized Nutrition for Athletes*, Sports Medicine 47(Suppl 1):51–63 | https://pubmed.ncbi.nlm.nih.gov/28332115/ & https://www.mysportscience.com/post/periodized-nutrition-for-athletes (DOI: 10.1007/s40279-017-0694-2) | "The strategic combined use of exercise training and nutrition, or nutrition only, with the overall aim to obtain adaptations that support exercise performance." | Mục 2, 4, 8 |
| `Tier B` | Munson, T. (TrainingPeaks), *A Periodized Approach to Carbohydrate Intake During Training and Racing* | https://www.trainingpeaks.com/blog/a-periodized-approach-to-carbohydrate-intake-during-training-and-racing/ | "While a restricted-carbohydrate diet can have training adaptation benefits, a periodized approach to carbohydrate intake allows you to fuel for the work required, optimizing both fat metabolism during training and your race-day performance." | Mục 4, 6 |

> **Chuẩn nguồn cứng:** Mọi thông số về phân bổ tinh bột theo cường độ, sàn `EA >= 30 kcal/kg FFM/ngày`, tốc độ giảm cân `<= 0,7%/tuần`, hố năng lượng cấp trong ngày và phản chứng về giới hạn "train-low" đều dẫn trực tiếp từ `Tier A` (`Impey 2018`, `Mountjoy 2023`, `Thomas 2016`, `Loucks 2011`, `Torstveit 2018`, `Garthe 2011`, `Gejl & Nybo 2021`, `Boer 1984`) và `Tier B` (`Jeukendrup 2017`, `TrainingPeaks`).

## 8. Chống "Bro-Science" & Lỗi Phổ biến
- **Myth 1:** "Muốn giảm cân nhanh khi đạp xe thì cứ ăn phẳng một mức calo thấp cả tuần, kể cả ngày Long Ride 2–3 giờ và ngày VO2max." → **Thực tế sinh lý:** Ăn phẳng mức thấp khiến ngày Long Ride bị hụt năng lượng sâu dưới mức chuyển hoá cơ bản (`BMR`), đẩy `EA < 30 kcal/kg FFM/ngày`, tăng cortisol và giảm tỷ lệ testosterone:cortisol dù trung bình 24 giờ nhìn tưởng đủ (Torstveit et al. 2018; Loucks et al. 2011).
- **Myth 2:** "Đạp bụng đói và cắt sạch tinh bột ('train low / sleep low' liên tục) sẽ đốt mỡ nhanh hơn và tăng sức bền vượt trội." → **Thực tế sinh lý:** Mỡ bị oxy hoá trong buổi đạp bụng đói không đồng nghĩa giảm mỡ tổng thể nhanh hơn nếu tổng năng lượng như nhau; tệ hơn, đồng thuận IOC 2023 (Mountjoy et al. 2023) nhấn mạnh thiếu tinh bột làm trầm trọng thêm nguy cơ RED-S, suy miễn dịch và giảm công suất bài nặng.
- **Myth 3:** "Chỉ cần lo calo và đạm, chất béo càng thấp càng tốt để ăn thêm tinh bột." → **Thực tế sinh lý:** Giảm chất béo xuống dưới `20%` năng lượng nền kéo dài làm ảnh hưởng hấp thu vitamin tan trong dầu và trục nội tiết sinh dục (Thomas et al. 2016).
- **Phản biện cốt lõi (REFUTE / kill-argument):** Phân tích gộp của Gejl & Nybo (2021, PMID 34001184) trên 9 nghiên cứu đối chứng cho thấy cố tình hạn chế tinh bột theo chu kỳ (`train-low`) **không tự thân cải thiện thành tích sức bền** so với nạp đủ tinh bột (`SMD = 0,17`, `p = 0,29`). Nếu áp dụng máy móc "cắt carb để ép thích nghi ty thể" cho người đạp phong trào 3–8 giờ/tuần đang giảm cân, rủi ro sập bài nặng và rơi vào RED-S lớn hơn hẳn lợi ích lý thuyết (`fix_if_any`: WattFlow KHÔNG khuyên nhịn ăn hay cắt kiệt carb kiểu "sleep-low"; động cơ chỉ giảm dần carb có kiểm soát trên ngày nghỉ và Z2 ngắn, còn mọi buổi nặng và đường dài đều bù năng lượng buổi đạp bằng tinh bột kèm sàn `EA >= 30 kcal/kg FFM/ngày` và sàn chất béo `>= 0,7 g/kg`).
- **Rà soát WattFlow:** PR #57 (`ac04a85`) đã dựng nền M3 chia 4 bậc ngày (`FuelingDayTier`) và nạp trên yên, nhưng còn 4 lỗ hổng sinh lý rõ rệt trên `origin/main`: (1) sàn RED-S dùng hệ số thô theo tổng cân nặng (`weight × 26/28`) thay vì khối nạc `FFM` (`30 kcal/kg FFM/ngày`), đẩy người thừa cân `90 kg` nam hoặc `78 kg` nữ vào **thặng dư calo** ngay trong ngày nghỉ giảm cân, đồng thời bảo vệ thiếu người leo dốc gầy `58 kg`; (2) `estimateDayRideKcal()` bỏ qua `plannedBlocks` và nhân toàn bộ thời lượng buổi tập bằng hệ số đỉnh vùng (`Z4 = 0,92`, `SS = 0,86`), làm phồng calo đốt buổi nặng thêm `15–28%`, đồng thời `TodayTab` bỏ qua kJ thực tế trong ngày (`actualDayRideKcal`); (3) `classifyDayFuelingTier()` đặt ngưỡng Long Ride quá cao (`>= 110 phút`) khiến buổi Thứ 7 `90 phút` bị xếp nhầm sang `easy_z2` nhận đủ thâm hụt, chưa tách `isDeload` và bỏ sót `outdoor_thu_tempo`; (4) `ZonesTab` dùng cứng thời lượng tĩnh `60/65/150p` thay vì tuần tập thực của người dùng và chưa hiện năng lượng buổi đạp hay cảnh báo sàn RED-S.

## 9. Chưa Xác minh Được (Open Gaps)
- WattFlow chưa thu thập tỷ lệ mỡ cơ thể đo bằng DEXA hoặc kẹp mỡ nên ước lượng khối nạc (`FFM`) bằng phương trình nhân trắc học Boer (1984) theo chiều cao, cân nặng và giới tính; sai số cá nhân có thể `±3–6 kg` ở người có khối cơ đặc biệt cao hoặc thấp hơn trung bình.
- Đồng thuận IOC 2023 (Mountjoy et al. 2023) chuyển sang xem `LEA` là phổ liên tục từ thích nghi (`adaptable`) sang có hại (`problematic`) thay vì một ngưỡng số cứng duy nhất cho mọi cá nhân, đặc biệt ở nam giới có bằng chứng ngưỡng thấp hơn một chút so với mốc cổ điển `30 kcal/kg FFM/ngày` của nữ; WattFlow chọn giữ sàn bảo thủ `30 kcal/kg FFM/ngày` cho cả hai giới nhằm đặt an toàn sức khoẻ lên trước tốc độ giảm cân.
- Phương trình chuyển đổi `1 kJ ≈ 1 kcal` giả định hiệu suất cơ học đạp xe khoảng `23,9%`, trong khi hiệu suất thực tế của người mới tập có thể thấp hơn (`~20–22%`, đốt nhiều hơn `5–10%` ở cùng số Watt) và hệ số `MET` khi không có Power Meter có biên dao động `±10–15%`.

## 10. Đối chiếu Gap với Codebase WattFlow Hiện tại
- `src/utils/physiology.ts` (L463–L900 trên `ac04a85`, sau PR #57):
  - `calcDayFueling()` đang tính `redsAvailabilityFloor = weight * (female ? 28 : 26)` theo tổng cân nặng thay vì khối nạc (`Boer 1984`, `>= 30 kcal/kg FFM/ngày`), làm người `90 kg` nam / `78 kg` nữ cắt cân bị ép ăn thặng dư ngày nghỉ và chưa xuất `estimatedFfmKg`, `estimatedEaKcalPerKgFfm`, `eaStatus`; thiếu kẹp trần `-600 kcal` ở ngày nghỉ và thiếu hỗ trợ `actualDayRideKcal` (kèm kẹp nhiễu `6.000 kcal`) cho buổi đã hoàn thành hoặc buổi phát sinh trên ngày nghỉ.
  - `estimateDayRideKcal()` chưa nhận `plannedBlocks` nên nhân toàn bộ buổi tập theo đỉnh vùng (`SS 0,86`, `Z4 0,92`), làm phồng calo buổi nặng `15–28%`.
  - `classifyDayFuelingTier()` đặt ngưỡng `>= 110 phút` làm rơi buổi Thứ 7 `90 phút` về `easy_z2`, chưa chặn `isDeload` và chưa gộp `outdoor_thu_tempo` / `indoor_tempo_equiv` / `plannedIf >= 0,78`.
  - `calcNutrition()` gắn cứng thời lượng mẫu `60 / 65 / 150 phút` cho `dailyTiers` thay vì lấy theo tuần tập thực (loại trừ tuần Deload và bài test FTP ngắn).
- `src/components/TodayTab.tsx` (L231–L261, L1292–L1342): Chưa truyền `plannedBlocks`, `heightCm`, `actualDayRideKcal` (theo `selectedDay.date`) vào `estimateDayRideKcal` / `calcDayFueling`; khối `today-fueling-strip` chưa hiện năng lượng đốt buổi đạp (`rideKcal`), chưa định dạng thập phân `g/kg` theo ngôn ngữ (`vi-VN`/`en-US`) và chưa hiện nhắc vùng giảm cân thận trọng `EA < 35 kcal/kg nạc`.
- `src/components/ZonesTab.tsx` (L79–L113, L867–L896): Chưa truyền tuần tham chiếu không Deload / không test FTP vào `calcNutrition()`, chưa hiện năng lượng buổi đạp từng bậc và chưa hiện dòng báo khi sàn RED-S `>= 30 kcal/kg FFM` kích hoạt.
- `src/i18n/vi.ts` & `src/i18n/en.ts`: Câu `dailyFuelRedsNote` chưa nêu rõ ngưỡng `>= 30 kcal/kg FFM`, thiếu nhãn `dailyFuelRideBurn`, `dailyFuelRestTag` và `dailyFuelEaCautionNote`.

## 11. Đề xuất Nâng cấp Cụ thể cho WattFlow (1 PR Gọn / Ngày)
- **Phạm vi PR hôm nay (chọn đúng 1 lát cắt giá trị cao nhất):** Nâng cấp động cơ dinh dưỡng chu kỳ hoá D08 ngay trên nền M3 (PR #57): chuyển sàn chống RED-S sang khối nạc Boer (1984) `>= 30 kcal/kg FFM/ngày`, tính kJ thực tế theo `plannedBlocks` và `actualDayRideKcal` (kẹp trần `6.000 kcal`, bảo vệ cả buổi đạp phát sinh ngày nghỉ), sửa phân loại `90p Long Ride` / `Tempo` / `Deload`, neo ma trận `ZonesTab` theo tuần tập chuẩn không test FTP, và hiện rõ `rideKcal` + `EA` trên `TodayTab`/`ZonesTab`.
- **Thay đổi Data / Logic:**
  - Trong `src/utils/physiology.ts` (bảo toàn 100% chữ ký hiện có của `calcNutrition()`, `calcDayFueling()`, `estimateDayRideKcal()`, `classifyDayFuelingTier()`):
    - Bổ sung `estimateLeanBodyMassKg(weightKg, heightCm, gender)` (Boer 1984, chặn đầu vào không hữu hạn và kẹp `[42% nữ / 48% nam, 90%]` để không phồng FFM ở nhóm béo phì độ II–III) và kiểu `EnergyAvailabilityStatus = 'optimal' | 'caution' | 'protected'`.
    - Mở rộng `DayFuelingPlan` thêm `estimatedFfmKg`, `estimatedEaKcalPerKgFfm`, `eaStatus`; nâng cấp `calcDayFueling()` nhận thêm `heightCm?` và `actualDayRideKcal?` (kẹp `6.000 kcal`, tự nâng dải carb khi ngày nghỉ phát sinh buổi đạp thực tế và mở trần carb tới `12 g/kg` khi đốt `> 1.000 kcal`), dùng sàn `Math.max(sexFloor, Math.round(30 * ffm))`, kẹp trần thâm hụt ngày nghỉ `-600 kcal`, không ép `minCarbG` vượt ngân sách calo, và giữ sàn chất béo `>= 20%` năng lượng nền (tới `0,75/0,8 g/kg`, kẹp trần `<= 32%` ngân sách ngày cắt sâu).
    - Nâng cấp `estimateDayRideKcal()` ưu tiên tính `1 kJ ≈ 1 kcal` trực tiếp từ `plannedBlocks` + `ftpWatts` (vẫn giữ fallback cân nặng theo vùng cho `hr`/`rpe`).
    - Sửa `classifyDayFuelingTier()` tách `long_ride` từ `>= 90p` (hoặc `>= 75p` cho `outdoor_sat_long`/`gran_fondo_sat`, trừ tuần `isDeload`) và đưa `outdoor_thu_tempo`, `indoor_tempo_equiv`, `plannedIf >= 0,78` vào `key_intensity`.
    - Cho `calcNutrition()` nhận `referenceWeekDays?` tính kJ trực tiếp qua `plannedBlocks` từng ngày khớp bậc (tự loại bài `isFtpTest` và `quick_30m` khỏi `key_intensity`, đồng thời giữ thứ tự đơn điệu `easy_z2 < key_intensity < long_ride` ngay cả dưới trần thời lượng chặt).
- **Thay đổi UI / UX (Mobile-first):**
  - Trên `TodayTab.tsx` (giữ nguyên `data-testid="today-fueling-strip"` và khối nạp trên yên/nhiệt độ của PR #57): truyền `plannedBlocks`, `heightCm` và `actualDayRideKcal` (`windowDays: 1` theo `selectedDay.date`), hiện tiêu đề 2 dòng kèm calo đốt buổi đạp, chuẩn hoá dấu thập phân `g/kg` theo locale, hiện cảnh báo `EA` thận trọng (`< 35 kcal/kg nạc`) và sàn RED-S `>= 30 kcal/kg FFM`.
  - Trên `ZonesTab.tsx` (giữ nguyên `data-testid="zones-periodized-tiers"`): chọn tuần tham chiếu `!isDeload && !hasFtpTest`, hiện `rideKcal` từng bậc cùng thông báo sàn RED-S khi kích hoạt.
- **Copy song ngữ (`VI | EN`):** Tuân thủ chặt `anti-ai-writing` (`A1–A5`) và `scripts/audit-ui-copy.mjs`: không gạch ngang dài, không danh hoá tiếng Việt và không từ sáo AI.
- **Tương thích ngược & Migration:** Không đổi schema lưu trữ `wattflow_data_v2` và không cần migration SQL cho `supabase/schema.sql`; toàn bộ tham số mới đều tuỳ chọn nên không phá bất kỳ caller hay test M3 nào.

## 12. Tiêu chí Nghiệm thu & Coaching Sanity Check
- **Test case số học:**
  - Người thừa cân cắt cân (nam `90 kg / 175 cm` và nữ `78 kg / 162 cm`, `sedentary`, `cut_12w`): `rest.targetKcal < nonExerciseTdee` (hết lỗi ép thặng dư của PR #57) và `estimatedEaKcalPerKgFfm >= 30,0`.
  - Người leo dốc gầy (nam `58 kg / 174 cm`, `cut_8w`): sàn Boer FFM (`1.527 kcal`) bảo vệ đúng `>= 30 kcal/kg FFM` thay vì `1.508 kcal`.
  - Nữ `54 kg / 162 cm`, `sedentary`, `cut_8w`: `rest.redsFloorApplied === true` và mọi bậc ngày giữ `estimatedEaKcalPerKgFfm >= 30,0`.
  - `estimateDayRideKcal` dùng `plannedBlocks` cho `Sweet Spot` trả kJ chính xác nhỏ hơn ước tính đỉnh vùng `0,86`; buổi `outdoor_sat_long 90m` phân đúng `long_ride`, `outdoor_sat_deload 95m` giữ `easy_z2`, `outdoor_thu_tempo` phân đúng `key_intensity`.
  - Ngày nghỉ phát sinh buổi đạp thực tế `actualDayRideKcal = 900` vẫn bù năng lượng giữ `EA >= 30,0`; nhiễu cảm biến `25.000 kcal` kẹp cứng ở `6.000 kcal`; truyền tuần 1 có `Ramp Test` vào `referenceWeekDays` không làm đảo ngược `easy_z2 > key_intensity`.
  - Hồ sơ `rpe`/`hr` (`ftpWatts: null`) giữ nguyên thứ tự đơn điệu 4 bậc `rest < easy_z2 < key_intensity < long_ride`.
- **Cổng kỹ thuật:** `validate-research.mjs validate --strict-vi`, `npm run audit`, `npm run test:send-email-hook`, `npm run test:sync-emails`, `npm run test:engine`, `npm run test:scenarios`, `npm run test:connectors`, `npm run typecheck`, `npx tsc -p tsconfig.api.json --noEmit`, `npm run build`, cùng Playwright E2E và kiểm tra đa khung nhìn `320–1440px` (`VI | EN`) xanh 100%.
- **Changelog bắt buộc:** Hoàn thiện bản ghi Before & After song ngữ kèm ảnh chụp ghép đôi tại `docs/changelog/2026-12-07-coach-d08-periodized-nutrition.md` và cập nhật `CHANGELOG.md`.
- **Coaching QA (tự phản biện):**
  - [x] Không xếp 2 ngày intensity nặng liền nhau sai nguyên tắc hồi phục.
  - [x] Tổng tải và thâm hụt calo không đẩy người tập vào ngưỡng nguy hiểm (RED-S: khoá sàn khối nạc Boer `>= 30 kcal/kg FFM/ngày`, bảo vệ cả buổi đạp phát sinh ngày nghỉ, giảm cân `<= 0,7%/tuần`).
  - [x] Rider không có Power Meter (`rpe` / `hr`) vẫn thực hiện được trọn vẹn.
  - [x] Không có tuyên bố sinh lý thiếu nguồn gốc hoặc thuật ngữ lỗi thời.
