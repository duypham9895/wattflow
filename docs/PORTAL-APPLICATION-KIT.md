# Developer Portal Application Kit (Garmin, Wahoo, Intervals.icu)

Tài liệu sao chép nhanh để hoàn tất đăng ký ứng dụng ngoài cho `https://wattflow.duypham.me`.

---

## 1. Garmin Connect Developer Program (`Starter` Tier)

- **Portal URL:** `https://developer.garmin.com/gc-developer-program/overview/` -> chọn **Business / Starter** -> **Request Now**
- **Application / Product Name:** `WattFlow`
- **Website URL:** `https://wattflow.duypham.me`
- **Company Privacy Policy URL:** `https://wattflow.duypham.me/privacy`
- **Terms of Use URL:** `https://wattflow.duypham.me/terms`
- **Authorized Redirect URI:** `https://wattflow.duypham.me/api/garmin?action=callback`
- **Webhook / Push Endpoint URL:** `https://wattflow.duypham.me/api/garmin?action=webhook`
- **Requested APIs:** `Activity API`, `Health API`, `Training API` (`WORKOUT_IMPORT`)
- **Primary Contact Name & Email:** `Duy Pham` · `duypham9895@gmail.com`

### Copy-Paste Application Description (Garmin)

```text
WattFlow (https://wattflow.duypham.me) is a structured cycling training web application designed for amateur indoor smart-trainer and outdoor road cyclists. With explicit user consent, WattFlow integrates:
1. Training API: pushes athlete-requested structured cycling workouts directly to the user's Garmin Connect calendar for execution on Edge cycling computers and indoor trainers.
2. Activity API: imports completed cycling rides (duration, distance, average/normalized power, heart rate, cadence, training load) to compute 42-day PMC fitness/fatigue (CTL/ATL/TSB), 28-day Polarized Intensity Distribution, and Aerobic Decoupling (Pw:HR).
3. Health API: reads daily recovery metrics (HRV, resting heart rate, sleep duration) against each rider's 28-day baseline to flag readiness and advise intensity reductions when recovery dips.

All user data is strictly isolated per authenticated account with row-level database access controls, encrypted at rest server-side, never sold or shared with advertisers or third parties, never used to train external AI models, and users can disconnect or delete all data at any time via in-app Settings or duypham9895@gmail.com (https://wattflow.duypham.me/privacy).
```

---

## 2. Wahoo Developer Portal (Sandbox + Production)

- **Portal URL:** `https://developers.wahooligan.com`
- **Lưu ý môi trường:** Wahoo tách riêng ứng dụng **Sandbox** (chạy thử ngay sau khi tạo) và **Production** (chờ duyệt thủ công). Nên tạo trước bản Sandbox để kiểm tra luồng PKCE rồi nộp bản Production với cùng URL công khai.
- **Application Name (Sandbox):** `WattFlow Sandbox`
- **Application Name (Production):** `WattFlow`
- **Website URL:** `https://wattflow.duypham.me`
- **Privacy Policy URL:** `https://wattflow.duypham.me/privacy`
- **Redirect URI:** `https://wattflow.duypham.me/api/wahoo?action=callback`
- **Scopes:** `user_read`, `workouts_read`, `plans_write`, `offline_data`

### Copy-Paste Application Description (Wahoo)

```text
WattFlow (https://wattflow.duypham.me) is an endurance cycling training web app for smart-trainer and road cyclists. When authorized via OAuth 2.0 + PKCE, WattFlow reads completed workouts (workouts_read, user_read) to compute CTL/ATL/TSB load progression, Polarized intensity balance, and aerobic durability (Pw:HR), and writes athlete-approved structured interval plans and daily cycling workouts (plans_write, offline_data) to sync with Wahoo ELEMNT head units and KICKR trainers. Each user's telemetry is stored per-account with row-level isolation, never sold or transferred to third parties, and users can disconnect immediately in Settings or via https://wattflow.duypham.me/privacy.
```

---

## 3. Intervals.icu OAuth 2.0 App (Tùy chọn cho nhiều người dùng)

- Lưu ý: Kết nối cá nhân đã hoạt động ngay trên [wattflow.duypham.me/progress/settings](https://wattflow.duypham.me/progress/settings). Mục dưới dùng khi muốn mở nút OAuth 1 chạm cho mọi tài khoản khác.
- **Portal URL:** Intervals.icu (`Settings -> Developer Settings -> OAuth Applications`)
- **Application Name:** `WattFlow`
- **Website URL:** `https://wattflow.duypham.me`
- **Privacy Policy URL:** `https://wattflow.duypham.me/privacy`
- **Callback URL:** `https://wattflow.duypham.me/api/intervals?action=oauth-callback`
- **Scopes:** `CALENDAR:WRITE,ACTIVITY:READ,WELLNESS:READ`
