# WattFlow Cycling Coaching Research Framework

Khung chuẩn dùng để tìm hiểu khoa học huấn luyện đạp xe và chuyển hoá thành nâng cấp hằng ngày cho `wattflow`.

## 1. Vai trò và Phạm vi (Option A đã chốt ngày 2026-12-06)

- **Vai trò nghiên cứu:** Chuyên gia Huấn luyện viên Đạp xe (Endurance Cycling Coach & Exercise Physiologist).
- **Nhóm người đạp trọng tâm:** Road và Gravel kết hợp `Indoor | Outdoor | Hybrid`, quỹ thời gian `3–8 giờ/tuần` (`3–6 ngày/tuần`, tối đa `10 giờ/tuần` ở tuần đỉnh Gran Fondo), bao gồm người dùng chung 1 xe cho Smart Trainer và đường trường.
- **Mục tiêu cốt lõi trong phạm vi:**
  1. Giảm cân an toàn mà giữ hoặc tăng FTP (`Weight Cut` tối ưu `W/kg`).
  2. Xây nền hiếu khí và duy trì phong độ (`Base`, `Maintenance`, `Time-Crunched 3–5h/tuần`).
  3. Gran Fondo và đường dài `50–160 km`, leo dốc (`Climbing`), đạp nhóm cuối tuần tốc độ cao (`Fast Group Ride`).
  4. Quay lại sau nghỉ dài hoặc sau ốm (`Return-to-Ride`), lịch phù hợp Masters `40+/50+` và nữ (`2:1` load:deload).
  5. Thích nghi điều kiện nóng ẩm (đạp sáng sớm ngoài trời và phòng indoor tại Việt Nam).
- **Ngoài phạm vi giai đoạn này:** MTB kỹ thuật địa hình, Triathlon đa môn (bơi/chạy), đua chuyên nghiệp `>15 giờ/tuần`, đua sân lòng chảo (Track).

## 2. Cấu trúc thư mục

- [README.md](./README.md): Quy ước vận hành, chuẩn nguồn và cổng kiểm định.
- [TEMPLATE.md](./TEMPLATE.md): Mẫu hồ sơ nghiên cứu bắt buộc 12 mục cho mỗi chuyên đề.
- [BACKLOG.md](./BACKLOG.md): Hiện trạng codebase, 8 trụ cột giáo án (`P1..P8`) và hàng đợi nâng cấp theo ngày (`D01..D16`).
- `entries/YYYY-MM-DD-<id>-<slug>.md`: Từng hồ sơ nghiên cứu hoàn chỉnh theo ngày.
- `evidence/`: Sổ cái bằng chứng tích luỹ (`sources.jsonl`, `research-lessons.jsonl`) phục vụ tự hoàn thiện 2 tầng.

## 3. Vòng lặp hằng ngày (Daily Research -> Enhance Loop)

Mỗi lượt chạy hằng ngày (`D05`, `D08..D15`) kích hoạt skill `vibe-research-enforcer` (tự động từ `10:00` đến `23:00` `Asia/Ho_Chi_Minh` qua cổng T0 catch-up 0-token) theo đúng 7 bước:

0. **Preflight Baseline Sync:** Chạy `git fetch origin main`, kiểm `gh pr list --state open`, và đọc trực tiếp diff cùng các file cốt lõi trên `origin/main` (`src/utils/physiology.ts`, `src/data/cycleGenerator.ts`, `src/utils/workoutBlocks.ts`, `src/utils/diagnostics.ts`, `src/utils/rideAnalytics.ts`) để chỉ triển khai phần chưa ship.
1. **Tạo worktree sạch từ `origin/main`:** Đặt nhánh `feat/coach-<id>-<slug>` trong `/tmp/`, tuyệt đối không sửa trực tiếp trên working tree chính.
2. **Chọn đúng 1 mục `todo` đầu tiên** trong [BACKLOG.md](./BACKLOG.md) và đọc trước `docs/coaching-research/evidence/` để kế thừa nguồn sạch cùng danh sách domain cần tránh.
3. **Nghiên cứu, phản biện và khoá cổng `T0`:** Thu thập số liệu từ nguồn `Tier A` và `Tier B` (có URL/DOI và trích dẫn nguyên văn `>= 12` ký tự), kèm phản biện `kill-argument` (`fix_if_any`), điền đủ 12 mục theo [TEMPLATE.md](./TEMPLATE.md), lưu tại `docs/coaching-research/entries/YYYY-MM-DD-<id>-<slug>.md`, rồi chạy kiểm định bắt buộc (thay `../scripts` bằng `/Users/edwardpham/Documents/Programming/Vibe/scripts` khi chạy trong worktree `/tmp/`):
   ```bash
   node ../scripts/validate-research.mjs validate --template docs/coaching-research/TEMPLATE.md --report <entry> --vault docs/coaching-research/evidence --strict-vi
   ```
4. **Cập nhật tự hoàn thiện 2 tầng sau khi `PASS`:**
   - Chạy `sync-vault` và `log-lesson` vào thư mục `docs/coaching-research/evidence/`.
   - Chạy `ratchet-check`; chỉ ghi nhận đề xuất vào báo cáo PR và mở PR riêng chỉnh `SKILL.md` / `validate-research.mjs` khi đạt ngưỡng `STATUS: RATCHET_READY` và chờ duyệt tay.
5. **Triển khai đúng 1 nâng cấp gọn & kiểm định:**
   - Sửa mã nguồn cho lát cắt có giá trị cao nhất trong Mục 11 của hồ sơ, giữ tương thích ngược dữ liệu `wattflow_data_v2` và `supabase/schema.sql`.
   - Chạy `npm run test:engine`, `npm run typecheck`, `npm run build`, `npm run audit`.
   - Kiểm tra trực quan mobile `390×844` và desktop nếu có thay đổi UI/copy.
   - Bổ sung bản ghi Before & After song ngữ theo [docs/CHANGELOG-RULE.md](../CHANGELOG-RULE.md) cho mọi PR sửa code, UI hoặc câu chữ.
   - Rà lại toàn bộ danh sách Coaching Sanity Check ở Mục 12 của [TEMPLATE.md](./TEMPLATE.md).
6. **Cập nhật trạng thái và mở PR:** Đánh dấu `done` cùng đường dẫn bài nghiên cứu và số PR trong [BACKLOG.md](./BACKLOG.md), push nhánh và mở PR vào `main`.

## 4. Chế độ giao hàng và Lịch tự động (Delivery Gate)

- **Lịch chạy tự động:** Quét đầu mỗi giờ từ `10:00` đến `23:00` (`Asia/Ho_Chi_Minh`) qua cổng T0 catch-up 0-token. Mỗi ngày tối đa 1 lượt chạy; nếu hôm đó đã có bài hoặc PR, đang có PR `feat/coach-*` mở chưa xử lý, đang có worktree `feat/coach-*` chạy dở, hoặc đã hết mục `todo` thì script thoát ngay mà không mở phiên AI.
- **Chế độ Auto-Merge (đã duyệt ngày 2026-12-06):** Các PR `feat/coach-*` tự bật `gh pr merge --auto --merge --delete-branch` sau khi vượt qua `validate-research.mjs` (`--strict-vi`), `test:engine`, `typecheck`, `build`, `audit`, changelog Before & After (khi đổi UI hoặc câu chữ), fresh-context review (`VERDICT OK`, 0 lỗi mở) và CI xanh; sau khi merge thì xác nhận nhanh bản live trên `https://wattflow.duypham.me/` nếu có thay đổi UI hoặc tính năng.
- **Ngoại lệ giữ duyệt tay:** Mọi PR nâng cấp Tầng 2 chạm tới `SKILL.md` hoặc `validate-research.mjs` vẫn mở chờ Duy duyệt tay trước khi merge.

## 5. Chuẩn nguồn khoa học (Anti-Bro-Science)

| Hạng | Nguồn được chấp nhận | Phạm vi sử dụng |
|---|---|---|
| `Tier A` | Bài báo bình duyệt (PubMed, Sports Medicine, IJSPP, JSCR; tác giả như Seiler, Rønnestad, Coggan, Laursen, Jeukendrup, Hawley, Mujika) | Cơ chế sinh lý, ngưỡng vùng tập, tỷ lệ tải/hồi phục, dinh dưỡng |
| `Tier B` | Giáo trình huấn luyện chuẩn ngành (Friel *Cyclist's Training Bible*, Allen & Coggan *Training and Racing with a Power Meter*, WKO5, Empirical Cycling, Fast Talk, TrainingPeaks, TrainerRoad) | Cấu trúc buổi tập, thang tiến triển, luật thích ứng thực tế |
| `Tier C` | Thư viện bài tập nền tảng (MyWhoosh, Zwift, Rouvy, Garmin, Wahoo) | Chỉ dùng để ánh xạ đường dẫn bài tập và định dạng xuất file, không làm bằng chứng sinh lý |

Mọi thông số chưa có nguồn `Tier A` hoặc `Tier B` xác thực đều phải tách riêng vào Mục 9 (*Chưa xác minh được*) của hồ sơ nghiên cứu.
