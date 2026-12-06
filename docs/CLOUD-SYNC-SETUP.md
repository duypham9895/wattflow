# Hướng dẫn Đồng bộ Đa Ứng dụng & Tập Luyện (Cloud Sync Setup Guide)

Tài liệu cấu hình kết nối cho **Intervals.icu Hai chiều**, **Wahoo Cloud (PKCE)** và **Garmin Connect (Starter Tier)** trên `wattflow.duypham.me`.

---

## 1. Intervals.icu Hai chiều (Dùng được ngay hôm nay)

### Cách 1: Kết nối cá nhân ngay trong WattFlow
1. Đăng nhập tài khoản **Intervals.icu** -> mở **Settings** -> **Developer Settings**.
2. Sao chép chuỗi kết nối cá nhân và **Athlete ID** (hoặc giữ mặc định `0`).
3. Trong WattFlow (`Tiến độ -> Cài đặt -> Intervals.icu Hai Chiều`), dán mã và bấm **Kết nối Intervals.icu**.
4. Sau khi nối:
   - Bấm **Đẩy 14 ngày tới lên lịch** (tại `Lộ trình` hoặc `Cài đặt`) để gửi thẳng các file `.zwo` từ WattFlow vào lịch Intervals.icu. Intervals.icu tự đẩy tiếp sang **MyWhoosh v5.2+**, **Zwift**, **Garmin** và **Wahoo**.
   - Bấm **Kéo buổi đạp & HRV** để lấy các buổi đạp (ngoài Strava theo quy định phân phối dữ liệu 12/2024) cùng **HRV RMSSD**, **HR nghỉ** và **giấc ngủ**.

### Cách 2: Đăng ký Intervals.icu OAuth 2.0 cho nhiều người dùng
- Endpoint xử lý: `/api/intervals` (`?action=oauth-start` và `?action=oauth-callback`)
- Callback URL đăng ký trên Intervals.icu:
  `https://wattflow.duypham.me/api/intervals?action=oauth-callback`
- Quyền đề nghị: `CALENDAR:WRITE,ACTIVITY:READ,WELLNESS:READ`

---

## 2. Wahoo Cloud API (OAuth 2.0 + PKCE `S256`)

- Endpoint xử lý: `/api/wahoo` (`?action=auth`, `?action=callback`, `?action=sync`, `?action=push-plan`)
- Redirect URI đăng ký trên Wahoo Developer Portal:
  `https://wattflow.duypham.me/api/wahoo?action=callback`
- Scopes cần bật: `user_read workouts_read plans_write offline_data`
- Giao thức: Authorization Code + PKCE (`S256`), tự động làm mới phiên đăng nhập khi hết hạn sau 2 giờ.
- Giao diện WattFlow chỉ mở nút kết nối Wahoo OAuth khi cấu hình máy chủ của ứng dụng Wahoo đã được kích hoạt; trước lúc đó người dùng đồng bộ trực tiếp qua tệp `.FIT` hoặc cầu Intervals.icu.

---

## 3. Garmin Connect Developer Program (`Starter` Business Tier)

- Endpoint xử lý: `/api/garmin` (`?action=auth`, `?action=callback`, `?action=push-plan`, `?action=webhook`)
- Redirect URI đăng ký trên Garmin Developer Portal:
  `https://wattflow.duypham.me/api/garmin?action=callback`
- Webhook Push URL (Activities, ActivityDetails, Dailies, HRV, Sleeps):
  `https://wattflow.duypham.me/api/garmin?action=webhook`
- Quyền cần xin khi nộp hồ sơ `Starter` (đã mở lại cho developer cá nhân và startup từ `2026-10-21`):
  - **Training API** (`WORKOUT_IMPORT`, `POST /training-api/workout`)
  - **Activity API & Health API** (nhận đẩy Push JSON buổi đạp + HRV/Sleep/Resting HR hằng ngày)
- Trong thời gian chờ Garmin duyệt hồ sơ developer, mọi buổi đạp vẫn tải trực tiếp dưới dạng tệp **`.FIT` Workout** ngay trên tab **Hôm nay** (`Tải .FIT (Garmin / Wahoo / Magene)`) hoặc đồng bộ hai chiều qua **Intervals.icu**.

---

## 4. Chính sách & Nguyên tắc Dữ liệu

- **Tách biệt Strava theo API Policy hiệu lực `2026-06-01`:** Hệ thống luôn lọc bỏ bản ghi nguồn `STRAVA` khi đồng bộ từ Intervals.icu (`§5.5` & hạn chế 12/2024), đồng thời chỉ giữ dữ liệu Strava trong bộ nhớ tạm 7 ngày và chỉ nhận công suất thật khi `device_watts === true`.
- **Mã hoá khi lưu:** Toàn bộ token truy cập của nhà cung cấp ngoài được mã hoá bằng `AES-256-GCM` trên serverless API trước khi lưu bảng server-only `public.provider_connections` (đã chặn quyền đọc từ client).
