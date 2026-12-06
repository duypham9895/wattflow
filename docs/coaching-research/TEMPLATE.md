# Template Hồ sơ Nghiên cứu Giáo án Đạp xe (12 Mục Bắt buộc)

Sao chép toàn bộ khung dưới đây sang `docs/coaching-research/entries/YYYY-MM-DD-<id>-<slug>.md` cho mỗi chuyên đề. Không bỏ trống mục nào; mọi điểm còn tranh cãi hoặc thiếu dữ liệu phải ghi thẳng vào Mục 9.

````markdown
# [CR-YYYY-MM-DD-<ID>-<P#>-<slug>] <Tên giáo án hoặc chuyên đề>

## 1. Metadata & Phạm vi
- **Mã backlog:** `D01..D16`
- **Trụ cột:** `P1..P8`
- **Hồ sơ người đạp mục tiêu:** <Quỹ giờ/tuần · Trình độ W/kg hoặc mới tập · Hình thức Indoor/Outdoor/Hybrid · Mục tiêu>
- **Trạng thái:** `Draft | Reviewed | Implemented`
- **Ngày tạo:** `YYYY-MM-DD`
- **Reviewer / Quan hệ model:** <Ghi rõ: cùng họ model hay khác họ model, chưa có HLV người thật kiểm định>

## 2. Cơ chế Sinh lý & Kết quả Kỳ vọng
- **Hệ năng lượng / Thích nghi đích:** <LT1 / LT2-MLSS / VO2max / FRC-W' / Ty thể / Độ bền cơ học>
- **Tín hiệu thành công đo được (sau 4–8 tuần):** <Chỉ số cụ thể: tăng TTE tại FTP, giảm Pw:HR < 5%, tăng FTP +X%, giữ W/kg khi cắt cân...>

## 3. Đối tượng Phù hợp & Chống chỉ định (An toàn Huấn luyện)
- **Nên áp dụng khi:** <Điều kiện quỹ giờ, nền thể lực tối thiểu, giai đoạn trong chu kỳ>
- **KHÔNG áp dụng / Phải hạ bậc khi:** <Đang thâm hụt >500 kcal, fatigue >= 4 hai ngày liền, người mới <6 tuần nền Z2, vừa ốm dậy, tiền sử đau gối với low-cadence...>

## 4. Đơn thuốc Huấn luyện Định lượng (Quantitative Prescription)

### 4.1 Cấp Chu kỳ (nếu là giáo án nhiều tuần)
- **Độ dài & tỷ lệ Load:Deload:** <VD: 8 tuần · 3:1 hoặc 2:1 cho Masters>
- **Phân bổ cường độ (TID):** <% Z1–Z2 / % Z3–SS / % Z4+>
- **Tốc độ tăng tải khuyến nghị:** <VD: +3 đến +5 TSS/ngày trên CTL, hoặc +10% thời lượng/tuần>

### 4.2 Cấp Buổi tập (Structured Workout Blocks)
| # | Pha | Thời lượng | Power (`%FTP`) | HR (`%LTHR` / `%MaxHR`) | RPE (1–10) | Cadence (rpm) | Coaching Cue (ngắn, thực chiến) |
|---|---|---|---|---|---|---|---|
| 1 | Warm-up | 10m | 50–65% | Z1–Z2 | 2–3 | 85–95 | Quay nhẹ tăng dần nhịp tim, 2 cú xoay nhanh 10s ở phút 8 |
| 2 | Work (×N) | ... | ... | ... | ... | ... | ... |
| 3 | Rest (×N) | ... | ... | ... | ... | ... | ... |
| 4 | Cool-down | 8m | 45–55% | Z1 | 2 | 85–90 | Hạ guồng chậm dần để nhịp tim hồi về Z1 |

### 4.3 Thang Tiến triển Theo Tuần (Progression Ladder)
| Bậc | Cấu trúc bài | Tổng Time-in-Zone (TiZ) | TSS ước tính | Điều kiện lên bậc tiếp theo |
|---|---|---|---|---|
| L1 | ... | ... | ... | Hoàn thành đủ hiệp, RPE <= ..., fatigue hôm sau <= 3 |
| L2 | ... | ... | ... | ... |
| L3 | ... | ... | ... | ... |

### 4.4 Quy đổi đủ 3 tầng cảm biến WattFlow
- **Power:** <Khoảng %FTP và lưu ý ERG so với ngoài trời>
- **HR:** <Khoảng %LTHR / %MaxHR và lưu ý độ trễ nhịp tim 60–90s ở interval ngắn>
- **RPE / Talk Test:** <Mô tả nhịp thở và cảm giác chân cụ thể>

## 5. Luật Thích ứng Đời thực (Real-World Adaptation)
- **Trời mưa / Đổi Indoor ↔ Outdoor:** <Hệ số quy đổi thời lượng, lưu ý giữ lực đều trên trainer>
- **Bận đột xuất (bản rút gọn 30–40p):** <Giữ kích thích cốt lõi nào, cắt phần nào>
- **Mệt / Bỏ buổi (`fatigue >= 4` hoặc nghỉ 2–5 ngày):** <Luật lùi bậc, đổi Z2 hay nghỉ hẳn>
- **Nóng ẩm (>30°C / ẩm >75% hoặc indoor quạt yếu):** <Hạ bao nhiêu %FTP, tăng bù nước và điện giải ra sao>

## 6. Dinh dưỡng & Hồi phục Đi kèm
| Thời điểm | Chế độ Performance | Chế độ Weight Cut (giữ FTP) |
|---|---|---|
| Trước buổi | ... | ... |
| Trong buổi | ... | ... |
| Sau buổi | ... | ... |

## 7. Bằng chứng Khoa học & Nguồn Tham chiếu
- *Ghi chú tra cứu:* Kiểm trước `docs/coaching-research/evidence/sources.jsonl` để tái dùng nguồn đã xác minh; bảo đảm tối thiểu 2 URL/DOI `Tier A`/`Tier B` kèm trích dẫn nguyên văn tối thiểu 12 ký tự.

| Tier | Nguồn (Tác giả, Năm, Tên tài liệu) | URL / Định danh | Trích dẫn nguyên văn ngắn (Verbatim) | Áp dụng vào mục nào |
|---|---|---|---|---|
| `Tier A` | <PubMed / Peer-reviewed journal> | <URL / DOI> | "..." | Mục 2, 4 |
| `Tier B` | <Friel / Coggan / WKO5 / Empirical Cycling / TrainerRoad> | <URL / Sách> | "..." | Mục 4, 5 |
| `Tier C` | <MyWhoosh / Zwift / Rouvy library mapping> | <URL> | "..." | Mục 11 |

> **Chuẩn nguồn cứng:** Không lấy blog SEO không rõ tác giả hay bài tổng hợp AI làm căn cứ sinh lý. Mọi con số cường độ, thời lượng, dinh dưỡng đều phải truy ngược về `Tier A` hoặc `Tier B`.

## 8. Chống "Bro-Science" & Lỗi Phổ biến
- **Myth 1:** <Hiểu lầm phổ biến> → **Thực tế sinh lý:** <Giải thích gọn kèm nguồn>
- **Myth 2:** ...
- **Phản biện cốt lõi (REFUTE / kill-argument):** <Bẻ gãy ít nhất 1 giả định mạnh nhất của chuyên đề kèm đường sửa fix_if_any>
- **Rà soát WattFlow:** <App hiện có đang lặp lại lỗi nào trong danh sách này không?>

## 9. Chưa Xác minh Được (Open Gaps)
- Liệt kê thẳng các thông số còn tranh cãi trong giới khoa học thể thao, hoặc chưa đủ dữ liệu kiểm chứng cho nhóm người đạp phong trào trong khí hậu nóng ẩm.

## 10. Đối chiếu Gap với Codebase WattFlow Hiện tại
- Liệt kê chính xác đường dẫn file + hàm liên quan (`src/data/cycleGenerator.ts`, `src/utils/physiology.ts`, `src/types/wattflow.ts`, `src/utils/workoutBlocks.ts`, `src/utils/diagnostics.ts`, `src/utils/rideAnalytics.ts`, `src/components/...`, `src/i18n/{vi,en}.ts`).
- Mô tả ngắn: hiện tại đang làm gì so với thiếu hoặc sai gì ở Mục 4–6.

## 11. Đề xuất Nâng cấp Cụ thể cho WattFlow (1 PR Gọn / Ngày)
- **Phạm vi PR hôm nay (chọn đúng 1 lát cắt giá trị cao nhất):** <Mô tả 1–2 câu>
- **Thay đổi Data / Logic:** <Interface TypeScript hoặc công thức dự kiến>
- **Thay đổi UI / UX (Mobile-first):** <Vị trí hiển thị, giữ gọn mắt theo `anti-ai-ui` và `Laws of UX`>
- **Copy song ngữ (`VI | EN`):** <Bản nháp microcopy đạt `scripts/audit-ui-copy.mjs`: không em-dash, không danh hoá Tiếng Việt, không giọng AI>
- **Tương thích ngược & Migration:** <Có ảnh hưởng dữ liệu cũ trong `wattflow_data_v2` hay `supabase/schema.sql` không?>

## 12. Tiêu chí Nghiệm thu & Coaching Sanity Check
- **Test case số học:** <Đầu vào giả lập: cân nặng, FTP, ngày tập → đầu ra mong đợi>
- **Cổng kỹ thuật:** `npm run test:engine`, `npm run typecheck`, `npm run build`, `npm run audit` xanh; kiểm tra giao diện mobile `390×844` và desktop.
- **Cổng hồ sơ nghiên cứu (`T0` & tự hoàn thiện 2 tầng):** `validate-research.mjs validate --strict-vi` trả `PASS`, chạy `sync-vault`, `log-lesson`, và `ratchet-check`.
- **Changelog bắt buộc:** Nếu PR sửa code, UI hoặc câu chữ, hoàn thiện bản ghi Before & After song ngữ theo `docs/CHANGELOG-RULE.md`.
- **Coaching QA (tự phản biện):**
  - [ ] Không xếp 2 ngày intensity nặng liền nhau sai nguyên tắc hồi phục.
  - [ ] Tổng tải và thâm hụt calo không đẩy người tập vào ngưỡng nguy hiểm (RED-S).
  - [ ] Rider không có Power Meter (`rpe` / `hr`) vẫn thực hiện được trọn vẹn.
  - [ ] Không có tuyên bố sinh lý thiếu nguồn gốc hoặc thuật ngữ lỗi thời.
````
