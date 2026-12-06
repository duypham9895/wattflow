# [CR-2026-12-06-D05-P4-ftp-testing-protocols] Giao thức Đo ngưỡng FTP: Ramp Test so với 20-Min Coggan so với Kolie Moore Empirical FTP

## 1. Metadata & Phạm vi
- **Mã backlog:** `D05`
- **Trụ cột:** `P4` (Kiểm tra Ngưỡng & Hiệu chuẩn Vùng tập)
- **Hồ sơ người đạp mục tiêu:** 3–8 giờ/tuần, road/gravel/indoor hybrid có Power Meter hoặc Smart Trainer (`sensorTier === 'power'`), cần đo lại ngưỡng định kỳ (tuần 1, giữa chu kỳ và cuối chu kỳ) mà không bị thổi phồng FTP ảo gây quá tải khi vào bài Sweet Spot và Threshold.
- **Trạng thái:** `Reviewed`
- **Ngày tạo:** `2026-12-06`
- **Reviewer / Quan hệ model:** Gemini (same vendor, same priors; no external verifier ran; chưa có HLV người thật kiểm định)

## 2. Cơ chế Sinh lý & Kết quả Kỳ vọng
- **Hệ năng lượng / Thích nghi đích:** Ước lượng điểm cân bằng Lactate ổn định tối đa (MLSS / Quasi-Steady-State Power trong `35–60 phút`) đồng thời kiểm soát đóng góp của dung lượng kỵ khí (`W'` / FRC) trong bài test ngắn. Tách biệt 3 bài test cho 3 nhóm rider: (1) **Ramp Test** (`75%` phút cuối hoàn chỉnh 1-phút) nhanh, dễ thực hiện trên ERG cho người mới; (2) **20-Min Coggan** (`95%` công suất trung bình 20 phút sau đoạn xả kỵ khí 5 phút) tiêu chuẩn cổ điển; (3) **Kolie Moore Baseline TTE** (ổn định dần `90–95%` rồi `100%` và đẩy dần tới cạn lực `35–45 phút`) loại tối đa nhiễu kỵ khí và đo luôn sức bền tại ngưỡng (`Time to Exhaustion`).
- **Tín hiệu thành công đo được (sau 4–8 tuần):** Giảm tình trạng rider mạnh nước rút nhận FTP quá cao từ Ramp Test khiến các buổi `Sweet Spot 3×10m` hay `Threshold 3×8m` bị sập ở phút cuối; rider hoàn thành đúng tỷ lệ hiệp (`>= 90%`) với `RPE` ổn định (`6–7/10` cho SS, `7–8/10` cho Z4) và cải thiện cả FTP lẫn TTE.

## 3. Đối tượng Phù hợp & Chống chỉ định (An toàn Huấn luyện)
- **Nên áp dụng khi:**
  - `Ramp Test` (~35p): Người mới chưa quen phân phối lực dài, rider đạp trong nhà trên ERG mode tuần 1 cần một mốc khởi điểm an toàn và ít đau chân nhất.
  - `20-Min Coggan` (~50p): Rider đã từng chạy TT ngoài trời hoặc trong nhà ít nhất `>= 4 tuần`, quen giữ nhịp thở ổn định ở cường độ cao suốt 20 phút và thực hiện đầy đủ 5 phút xả kỵ khí (`blowout`) trước khi vào đoạn 20 phút chính.
  - `Kolie Moore Baseline` (~53p): Rider có nền `>= 8 tuần`, người có công suất kỵ khí (`W'` / Z6) vượt trội hay bị Ramp Test thổi phồng FTP, hoặc rider muốn đo chuẩn ngưỡng trước các khối Threshold / Gran Fondo.
- **KHÔNG áp dụng / Phải hạ bậc khi:** Đang sốt, ngủ `< 5 giờ`, `fatigue >= 4/5` hai ngày liền, vừa nghỉ bệnh mới quay lại `< 7 ngày`, hoặc đang thâm hụt sâu kèm đau khớp gối. Trong tuần ốm/mệt, dời bài test sang tuần kế hoặc đổi thành `30–40p Z2` nhẹ. Nếu chạy `Ramp Test` ngoài đường trường, tuyệt đối chuyển sang `20-Min` ngoài trời thay vì leo nấc mù ở giao lộ.

## 4. Đơn thuốc Huấn luyện Định lượng (Quantitative Prescription)

### 4.1 Cấp Chu kỳ (nếu là giáo án nhiều tuần)
- **Độ dài & tỷ lệ Load:Deload:** Áp dụng tại Tuần 1 (điểm chuẩn), giữa chu kỳ (tuần 7 hoặc 9 tùy chu kỳ 12/16 tuần) và tuần cuối chu kỳ nếu cần chốt phong độ.
- **Phân bổ cường độ (TID):** Tuần có bài test chỉ giữ 1 buổi test tối đa làm `key_intensity`, các buổi còn lại bám Z1–Z2 nhẹ trước ngày test `24–48 giờ` (không xếp buổi nặng ngay trước ngày test).
- **Tốc độ tăng tải khuyến nghị:** Chỉ cập nhật FTP lên vùng tập mới nếu số Watt đo được đủ giữ hết dải khối Sweet Spot; tránh nâng FTP vọt `> 8%` chỉ dựa vào 1 ngày chạy Ramp Test hưng phấn.

### 4.2 Cấp Buổi tập (Structured Workout Blocks)
Bảng cấu trúc pha cho **Kolie Moore Baseline Empirical FTP (`~53 phút`)** làm chuẩn định lượng bổ sung mới cạnh Ramp Test (`35p`) và 20-Min Coggan (`50p`):

| # | Pha | Thời lượng | Power (`%FTP`) | HR (`%LTHR` / `%MaxHR`) | RPE (1–10) | Cadence (rpm) | Coaching Cue (ngắn, thực chiến) |
|---|---|---|---|---|---|---|---|
| 1 | Warm-up | 10m | 50–65% | Z1–Z2 | 2–3 | 85–95 | Quay nhẹ làm ấm khớp, bật quạt tối đa, thêm 2 cú tăng tốc 15s không mỏi |
| 2 | Settle (90–95%) | 10m | 90–95% | Z3–Z4 thấp | 6–7 | 85–92 | Bắt đầu êm tay ở ngưỡng dưới dự kiến, không giật mạnh làm tích mệt sớm |
| 3 | Target FTP (100%) | 15m | 98–102% | Z4 (`95–102%` LTHR) | 7–8 | 85–92 | Khẳng định nhịp thở đều tại ngưỡng ước tính suốt 15 phút ổn định |
| 4 | Push to TTE | 10m | 102–108% | Z4–Z5 (`> 100%` LTHR) | 9–10 | 88–95 | Nếu còn dư lực sau phút 25, nhích dần +5–10 W mỗi 2–3 phút tới khi cạn lực |
| 5 | Cool-down | 8m | 45–55% | Z1 | 2 | 85 | Thả lỏng nhẹ 8 phút, lấy công suất trung bình toàn đoạn liên tục `35–45 phút` làm FTP |

Đối chiếu nhanh pha chính của 2 giao thức còn lại:
- **Ramp Test (`35p`, Indoor ERG):** `10m 50–65%` → tăng nấc `+8% FTP` (~`+20 W`) mỗi `1 phút` tới khi guồng tụt `< 65 rpm` → `8m 45–55%` (`FTP = 75%` phút cuối đầy đủ).
- **20-Min Coggan (`50p`, Indoor/Outdoor):** `10m 55–70%` → `5m 105–112%` (xả bớt đóng góp kỵ khí) → `5m 50–58%` → `20m 102–108%` hết sức đều → `10m 45–55%` (`FTP = 95% × 20m avg`).

### 4.3 Thang Tiến triển Theo Tuần (Progression Ladder)
Tiến triển độ tin cậy bài kiểm tra qua 3 mốc trong mùa tập (`Tuần 1 → Giữa mùa → Cuối mùa`):

| Bậc | Cấu trúc bài | Tổng Time-in-Zone (TiZ) | TSS ước tính | Điều kiện lên bậc tiếp theo |
|---|---|---|---|---|
| L1 | `Ramp Test` (`35m`, ERG) hoặc `20-Min` thử làm quen pacing | 10–20m Z4+ | `~36` (`IF 0.85` trên 12 nấc) | Ghi nhận FTP đầu mùa, hoàn thành 3 tuần Sweet Spot không sập ở hiệp cuối |
| L2 | `20-Min Coggan` chuẩn (đủ `5m blowout` + `20m` đều lực không tụt ga) | 25m Z4–Z5 | `60–70` | Sai lệch 5 phút đầu và 5 phút cuối `< 5%`, RPE `9/10`, hồi phục tốt sau 48h |
| L3 | `Kolie Moore Baseline` (`35–45m` steady TTE không hụt sức sớm) | 35m SS–Z4 | `68–80` | Giữ được `>= 35 phút` liên tục ở vùng ngưỡng (`IF ~0.92`), kết quả phản ánh đúng TTE thật |

### 4.4 Quy đổi đủ 3 tầng cảm biến WattFlow
- **Power:** Chọn giữa `Ramp Test` (`75%` best 1m), `20-Min Coggan` (`95%` 20m sau 5m blowout), hoặc `Kolie Moore` (`100%` công suất trung bình đoạn steady `35–45m`). Khi rider chạy `Ramp Test` nhưng chọn lịch đạp ngoài trời (`dayType === 'outdoor'`), tự quy đổi an toàn về bài test `20-Min` ngoài trời vì leo nấc 1 phút ngoài phố dễ gây mất an toàn giao thông.
- **HR:** Nhịp tim ở Ramp Test trễ pha mạnh (`60–90s` cuối mới chạm đỉnh), nên không dùng HR để giữ nhịp bài Ramp. Với `20-Min` và `Kolie Moore`, dùng nhịp tim `10–20 phút` cuối làm mốc tham chiếu dải LTHR đối chiếu song hành với công suất.
- **RPE / Talk Test:** Hồ sơ `rpe` tiếp tục chạy `Talk Test`, hồ sơ `hr` tiếp tục chạy `30m LTHR`, chỉ hồ sơ `power` mở tuỳ chọn đổi giữa 3 giao thức test FTP.

## 5. Luật Thích ứng Đời thực (Real-World Adaptation)
- **Trời mưa / Đổi Indoor ↔ Outdoor:** Nếu trời mưa đổi từ ngoài trời vào trainer ở tuần test, `20-Min Coggan` và `Kolie Moore` vẫn giữ nguyên đường cong công suất để chạy trực tiếp trong nhà hoặc xuất `.ZWO`/`.ERG`. Ngược lại, nếu rider chọn `Ramp Test` nhưng ngày test lại rơi vào lịch ngoài trời, engine tự chuyển sang `20-Min` đường trường an toàn.
- **Bận đột xuất (bản rút gọn 30–40p):** Chọn `Ramp Test` (`~30–35p`) khi chỉ có quỹ 35 phút; không cắt ngắn `Kolie Moore` xuống dưới 35 phút đoạn chính vì sẽ quay lại giống bài 20 phút bị nhiễu kỵ khí.
- **Mệt / Bỏ buổi (`fatigue >= 4` hoặc nghỉ 2–5 ngày):** Hoãn test sang buổi đầu tuần kế nếu cảm thấy nặng chân; một bài test thực hiện khi thiếu ngủ hoặc mỏi sâu thường hạ thấp sai FTP thật khiến các tuần tập sau quá nhẹ.
- **Nóng ẩm (>30°C / ẩm >75% hoặc indoor quạt yếu):** Tập test trong phòng nóng thiếu gió làm nhịp tim trôi cao sớm và sụt công suất `5–10%` ở nửa sau bài `Kolie Moore`/`20-Min`. Luôn bật 1–2 quạt thổi thẳng ngực, uống 500–750 ml nước có điện giải và trừ `3–5%` kỳ vọng khi đối chiếu ngoài trời trời mát.

## 6. Dinh dưỡng & Hồi phục Đi kèm
| Thời điểm | Chế độ Performance | Chế độ Weight Cut (giữ FTP) |
|---|---|---|
| Trước buổi | 1–1.5g carb/kg trước `90–120p` (`yến mạch/cơm + chuối`); caffeine `2–3 mg/kg` nếu quen dùng | Nhấn đủ 25–35g carb dễ tiêu trước `30–45p` (`1 chuối + lát bánh mì`) dù đang siết cân để không thiếu đường máu khi test |
| Trong buổi | Nước lọc + `500 mg` Na với bài `< 55p`; ngụm nhỏ giữa warm-up và rest | Nước lọc hoặc điện giải 0 calo đủ để hạ nhiệt, không cần nạp gel nặng bụng ở bài `< 60p` |
| Sau buổi | `1.0 g carb/kg` + `25g protein` trong 60p để bù glycogen cho khối Z2 hôm sau | Quay về mức calo mục tiêu và đủ `1.8–2.1g protein/kg/ngày`, ngủ sớm `>= 7.5h` |

## 7. Bằng chứng Khoa học & Nguồn Tham chiếu
| Tier | Nguồn (Tác giả, Năm, Tên tài liệu) | URL / Định danh | Trích dẫn nguyên văn ngắn (Verbatim) | Áp dụng vào mục nào |
|---|---|---|---|---|
| `Tier A` | Borszcz, F. K., Tramontin, A. F., Bossi, A. H., Carminatti, L. J., & Costa, V. P. (2018), *Functional Threshold Power in Cyclists: Validity of the Concept and Physiological Responses*, IJSM | https://pubmed.ncbi.nlm.nih.gov/29801189/ (DOI: 10.1055/s-0044-101546) | "Time to exhaustion at FTP20 was 50.9 ± 15.7 min. Conclusion: FTP20 and FTP60 should not be used interchangeably on an individual basis, and their validity against IAT should be interpreted with caution." | Mục 2, 8, 9 |
| `Tier A` | MacInnis, M. J., Thomas, A. C. Q., & Phillips, S. M. (2019), *The Reliability of 4-Minute and 20-Minute Time Trials and Their Relationships to Functional Threshold Power in Trained Cyclists*, IJSPP 14(1):38–45 | https://pubmed.ncbi.nlm.nih.gov/29809063/ (DOI: 10.1123/ijspp.2018-0100) | "The 4- and 20-min TTs appear useful for assessing performance in trained, if not elite, cyclists." | Mục 2, 3, 4.2 |
| `Tier A` | Inglis, E. C., Iannetta, D., Passfield, L., & Murias, J. M. (2020), *Maximal Lactate Steady State Versus the 20-Minute Functional Threshold Power Test in Well-Trained Individuals*, IJSPP 15(4):541–547 | https://pubmed.ncbi.nlm.nih.gov/31689684/ (DOI: 10.1123/ijspp.2019-0214) | "The results indicate that the PO at FTP95% is different to MLSS, and that changes in the PO at MLSS after training were not reflected by FTP95%." | Mục 2, 8, 9 |
| `Tier A` | Mackey, J., & Horner, K. (2021), *What is known about the FTP20 test related to cycling? A scoping review*, Journal of Sports Sciences | https://pubmed.ncbi.nlm.nih.gov/34304689/ (DOI: 10.1080/02640414.2021.1955515) | "The FTP20 test was reported as a reliable test. Studies investigating the relationship of FTP20 with other physiological markers and power-related concepts reported large limits of agreement suggesting parameters cannot be used interchangeably." | Mục 2, 3, 8 |
| `Tier B` | Moore, K. (Empirical Cycling / TrainingPeaks), *The Physiology of FTP and New Testing Protocols* | https://www.trainingpeaks.com/blog/the-ftp-test-physiology-and-new-protocols/ | "The Physiology of FTP and New Testing Protocols" | Mục 2, 3, 4.2, 11 |
| `Tier B` | Allen, H., & Coggan, A. R. (TrainingPeaks), *Power Training Levels* | https://www.trainingpeaks.com/blog/power-training-levels/ | "Functional Threshold Power (FTP) is defined as the highest average power that you can sustain for approximately one hour" | Mục 2, 4.2, 8 |

> **Chuẩn nguồn cứng:** Không lấy blog SEO không rõ tác giả làm căn cứ sinh lý. Các nhận định về sai số cá nhân của `FTP20`, độ tin cậy `20-Min TT` và giới hạn đổi trực tiếp sang `MLSS` đều truy ngược về `Tier A` (`Borszcz 2018`, `MacInnis 2019`, `Inglis 2020`, `Mackey & Horner 2021`).

## 8. Chống "Bro-Science" & Lỗi Phổ biến
- **Myth 1:** "Cứ chạy Ramp Test lấy 75% phút cuối là luôn ra đúng con số FTP đạp được 60 phút." → **Thực tế sinh lý:** Người mạnh sức kỵ khí (sprinter / W' cao) vượt nhiều nấc cuối bằng năng lượng yếm khí nên `75%` phút cuối dễ thổi phồng FTP thêm `5–12%`, khiến toàn bộ bài Sweet Spot và Threshold về sau biến thành VO2max quá tải. Kolie Moore protocol giải quyết bằng cách kéo dài nỗ lực ổn định sang `35–45 phút`.
- **Myth 2:** "Bài test 20 phút không cần đoạn xả 5 phút trước, cứ đạp hết sức 20 phút rồi nhân 0.95." → **Thực tế sinh lý:** Đoạn `5 phút` cường độ Threshold/VO2 (`blowout`) trong giao thức chuẩn Allen & Coggan giúp tiêu hao bớt phần công suất yếm khí dự trữ (`W'`); nếu bỏ qua đoạn này, 20 phút đơn thuần dễ ra con số cao giả tạo, đặc biệt khi hệ số thật ở người không chuyên đôi lúc dưới `95%` (Borszcz 2018; Inglis 2020).
- **Myth 3:** "Lúc nào FTP tăng lên là lúc nào cũng đạp 1 giờ được ở mức đó." → **Thực tế sinh lý:** Nghiên cứu Borszcz (2018, PMID 29801189) đo được Time to Exhaustion thực tế tại FTP ở người tập bài bản trung bình là `50.9 ± 15.7 phút`, dao động rất rộng giữa từng cá nhân (`~35–70 phút`). Vì vậy đo kết hợp TTE như bài Kolie Moore có ý nghĩa huấn luyện cao hơn chỉ nhìn 1 con số Watt đơn lẻ.
- **Phản biện cốt lõi (REFUTE / kill-argument):** Ngay cả bài `Kolie Moore Baseline` (`35–45 phút`) cũng sẽ ước lượng thiếu FTP nếu rider vào bài khi chưa quen giữ lực dài, thiếu gió trong phòng (`> 30°C`) hoặc khởi tốc quá tay ở đoạn ổn định `90–95%` (`fix_if_any`: giữ mặc định `Ramp Test` an toàn cho người mới và cho phép đổi tự do giữa 3 giao thức `Ramp` / `20p Coggan` / `Kolie Moore` tuỳ kinh nghiệm và môi trường).
- **Rà soát WattFlow:** Trước PR này, `cycleGenerator.ts` gán cứng `ramp_test` cho mọi hồ sơ `power` ở ngày indoor và `outdoor_ftp_test` cho ngày outdoor; rider mạnh kỵ khí không thể đổi sang bài 20 phút trong nhà hoặc Kolie Moore ngay trong lịch, và `TodayTab` đang ẩn trường `workoutCopy.structure` (hướng dẫn pacing từng đoạn) đối với mọi buổi test diễn ra trong nhà (`selectedDay.type === 'indoor'`).

## 9. Chưa Xác minh Được (Open Gaps)
- Thiếu thử nghiệm đối chứng peer-reviewed đo sai số hệ số `75%` của Ramp Test 1-phút và `95%` của `FTP20` riêng trong môi trường nóng ẩm đặc trưng Việt Nam (`>30°C`, độ ẩm `>75%`, đạp trainer thiếu quạt công nghiệp).
- Mốc tối thiểu về tuổi tập hoặc TTE để hệ thống tự gợi ý đổi từ `Ramp Test` sang `Kolie Moore Baseline` vẫn dựa trên kinh nghiệm huấn luyện thực địa (Empirical Cycling) thay vì thử nghiệm ngẫu nhiên quy mô lớn.
- Hệ số nhân `0.95` của `20-Min TT` có khoảng dao động cá nhân đáng kể (`~88–95%` so với MLSS theo Inglis et al. 2020), do đó WattFlow giữ lựa chọn giao thức chủ động cho người tập kết hợp đối chiếu cảm giác RPE ở các tuần Sweet Spot kế tiếp.

## 10. Đối chiếu Gap với Codebase WattFlow Hiện tại
- `src/types/wattflow.ts` (L52–L103): Mới có `ramp_test`, `outdoor_ftp_test`, `lthr_field_test`, `talk_test_benchmark`; chưa có kiểu `FtpTestProtocol`, chưa có archetype `'kolie_moore_ftp_test'`, và `UserProfile` chưa lưu lựa chọn bài test FTP.
- `src/store/storageMigration.ts` (L113–L191): `TrainingPrefs` đã đồng bộ sẵn qua `public.profiles.training_prefs_json` trên Supabase nhưng chưa có trường `ftpTestProtocol`.
- `src/utils/workoutBlocks.ts` (L458–L508): Đã dựng block cho `ramp_test` và `outdoor_ftp_test`, thiếu nhánh `kolie_moore_ftp_test` (gồm 5 pha khởi động, ổn định `90–95%`, giữ `100%`, đẩy TTE và thả lỏng) kèm xuất `.ZWO` / `.ERG`.
- `src/data/cycleGenerator.ts` (L128–L185, L459–L488): `buildThresholdTestTemplate` gán cứng indoor → `ramp_test` và outdoor → `outdoor_ftp_test` cho mọi rider `sensorTier === 'power'`, bỏ qua tuỳ chọn bài test phù hợp nền thể lực.
- `src/components/ZonesTab.tsx` (L456–L525) & `src/components/TodayTab.tsx` (L315–L345, L943–L950): `ZonesTab` chưa có bộ chọn giao thức test FTP cạnh ô nhập FTP, còn `TodayTab` đang chặn hiển thị `workoutCopy.structure` khi buổi test diễn ra trong nhà (`selectedDay.type === 'indoor'`).

## 11. Đề xuất Nâng cấp Cụ thể cho WattFlow (1 PR Gọn / Ngày)
- **Phạm vi PR hôm nay (chọn đúng 1 lát cắt giá trị cao nhất):** Cho phép rider chọn một trong 3 giao thức test FTP (`Ramp Test`, `20-Min Coggan`, `Kolie Moore Baseline`) ngay trong tab `Vùng tập` và trên thẻ buổi test của `Hôm nay`, đồng thời sinh đúng khối công suất `.ZWO`/`.ERG` và hiện đầy đủ hướng dẫn pacing từng đoạn cho cả buổi trong nhà lẫn ngoài trời.
- **Thay đổi Data / Logic:**
  - Thêm `FtpTestProtocol = 'ramp' | 'coggan_20m' | 'kolie_moore'`, archetype `'kolie_moore_ftp_test'`, và `ftpTestProtocol: FtpTestProtocol` trong `UserProfile` + `TrainingPrefs` (mặc định `'ramp'`).
  - Bổ sung `kolie_moore_ftp_test` trong `src/utils/workoutBlocks.ts` (5 khối `10m + 10m + 15m + 10m + 8m = 53m`) và hai khe hướng dẫn `'coggan_20m'`, `'kolie_moore'` trong `formatIndoorInstruction()` + `buildThresholdTestTemplate()` của `src/data/cycleGenerator.ts` (nếu chọn `'ramp'` ở ngày outdoor vẫn tự giữ `outdoor_ftp_test` an toàn).
- **Thay đổi UI / UX (Mobile-first):**
  - Trong `ZonesTab` (dưới tiêu đề `Ngưỡng công suất FTP` khi `sensorTier === 'power'`), đặt dải 3 nút chọn giao thức `min-h-[44px]` (`flex-wrap`, 0 khung lồng khung) cùng 1 ghi chú vạch trái nêu công thức tính FTP và đối tượng phù hợp.
  - Trong `TodayTab` khi `selectedDay.isFtpTest && sensorTier === 'power'`, đặt dải chuyển nhanh 3 giao thức ngay đầu thẻ buổi tập để rider thấy biểu đồ pha công suất, thời lượng, chỉ dẫn app và mục `Cấu trúc buổi đạp` đổi tức thì; mở điều kiện hiển thị `workoutCopy.structure` cho mọi buổi có `selectedDay.isFtpTest`.
- **Copy song ngữ (`VI | EN`):** Đạt `npm run audit` (`0` em-dash, `0` danh hoá tiếng Việt, đủ nút `Ramp Test`, `20p Coggan` / `20m Coggan`, `Kolie Moore` rõ nghĩa kèm công thức `75% phút cuối`, `95% × 20p`, `TB 35–45p TTE`).
- **Tương thích ngược & Migration:** Không cần chạy thêm migration SQL mới vì `ftpTestProtocol` nằm gọn trong `training_prefs_json` (đã tồn tại live trên `public.profiles`) với giá trị mặc định `'ramp'` an toàn cho toàn bộ hồ sơ `wattflow_data_v2` cũ.

## 12. Tiêu chí Nghiệm thu & Coaching Sanity Check
- **Test case số học:** Hồ sơ `power` + `hybrid`:
  - `ftpTestProtocol = 'ramp'` → Tuần 1 indoor dùng `ramp_test` (`35m`), outdoor vẫn an toàn dùng `outdoor_ftp_test` (`45–50m`).
  - `ftpTestProtocol = 'coggan_20m'` → Tuần 1 indoor/outdoor dùng `outdoor_ftp_test` (`10m Z2 + 5m blowout 105–112% + 5m Z1 + 20m TT + 10m Z1 = 50m`).
  - `ftpTestProtocol = 'kolie_moore'` → Tuần 1 indoor/outdoor dùng `kolie_moore_ftp_test` (`53m`: `10m 50–65% + 10m 90–95% + 15m 98–102% + 10m 102–108% + 8m 45–55%`, xuất `.ZWO`/`.ERG` hợp lệ).
  - `parseTrainingPrefs({})` mặc định `'ramp'`; giá trị lạ fallback về `'ramp'`.
- **Cổng kỹ thuật:** `npm run test:engine`, `npm run typecheck`, `tsc -p tsconfig.api.json --noEmit`, `npm run build`, `npm run audit`, `npm run test:sync-emails`, `validate-research.mjs validate --strict-vi` đều xanh; Playwright 25 cấu hình (`320–1440px`, `VI | EN`) đạt `0` lỗi console, `0px` tràn ngang, `0` chồng lấn, chạm `>= 44px`.
- **Changelog bắt buộc:** Hoàn thiện bản ghi Before & After song ngữ kèm ảnh chụp tại `docs/changelog/2026-12-06-coach-d05-ftp-protocols.md` và cập nhật `CHANGELOG.md`.
- **Coaching QA (tự phản biện):**
  - [x] Không xếp 2 ngày intensity nặng liền nhau quanh ngày test.
  - [x] Ramp Test không bao giờ bị gán cho buổi đạp ngoài trời.
  - [x] Rider dùng `rpe` / `hr` vẫn giữ nguyên `Talk Test` và `30m LTHR` không bị lẫn.
  - [x] Đều kèm hướng dẫn pacing cụ thể và cảnh báo thổi phồng ngưỡng kỵ khí.
