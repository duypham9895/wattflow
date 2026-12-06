# 2026-12-06: Sửa Lưu Phiên iOS Home Screen, Đăng Nhập OTP 6 Số & Đồng Bộ Strava (`fix/ios-pwa-auth-flow`)

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu **`3f172b6` (Trước, `origin/main`)** và nhánh **`fix/ios-pwa-auth-flow` (Sau)**, tổng cộng **7 tệp mã nguồn** (`+514 / -123` dòng) cùng tài liệu đối chiếu. Toàn bộ ảnh chụp trên khung iPhone Safari giả lập `390x844 @ 2x` với cùng bộ dữ liệu mẫu (khung trước chụp từ `dd07637`, giữ nguyên hoàn toàn giao diện `AuthScreen` và mục Tài khoản ở `3f172b6`).

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`dd07637`) | Sau (`fix/ios-pwa-auth-flow`) | Tệp chính |
|---|---|---|---|
| Tự dọn cache rỗng tồn đọng trên iOS | Chặn ghi `wattflow_data_v2` ở `auth_gate`, nhưng nếu container ngoài Màn hình chính đã dính sẵn dữ liệu mặc định rỗng (`onboarded: false`, không có email hay log) từ bản build cũ thì vẫn bỏ qua màn đăng nhập | Thêm `isUntouchedDefaultState()` tự gỡ `wattflow_data_v2` rỗng không có cờ `wattflow_guest_mode` để đưa về `AuthScreen`, trong khi giữ nguyên dữ liệu Guest thật hoặc người dùng đã onboard | [storageMigration.ts](../../src/store/storageMigration.ts) |
| Đăng nhập email OTP 6 số ngay trong app | Chỉ gửi liên kết đăng nhập qua email; trên iOS, bấm liên kết trong Mail mở sang Safari thay vì quay về ứng dụng ngoài Màn hình chính | Chuyển sang luồng 2 bước: gửi mã OTP (`signInWithOtp`) rồi nhập mã 6 số (`verifyOtp`, `type="text"`, `inputMode="numeric"`, `autoComplete="one-time-code"`) ngay trong app, kèm đếm ngược 30 giây gửi lại mã, nút đổi email và báo lỗi mã hết hạn | [AuthScreen.tsx](../../src/components/AuthScreen.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| Hướng dẫn cài ra Màn hình chính trên iOS Safari | Chưa cảnh báo người dùng iOS Safari rằng biểu tượng ngoài Màn hình chính chạy phiên riêng với Safari | Thêm [platform.ts](../../src/utils/platform.ts) nhận diện iOS Safari không ở chế độ `standalone`, hiển thị khối nhắc gọn ở `AuthScreen` và mục Tài khoản trong Cài đặt; tự ẩn trên desktop và khi mở từ Màn hình chính | [platform.ts](../../src/utils/platform.ts), [AuthScreen.tsx](../../src/components/AuthScreen.tsx), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Đồng bộ ngầm khi quay lại app & kẹt nút Strava | Chưa tự nạp lại dữ liệu khi người dùng đóng `SFSafariViewController` từ Strava quay lại app; nút kết nối Strava có thể kẹt trạng thái đang tải nếu quay lại mà không reload trang | Bổ sung `visibilitychange` tự gọi lại `bootstrapCloudUser(..., { silent: true, force: true })` giữ nguyên checklist và chu kỳ đang xem, bật toast khi Strava vừa kết nối, đồng thời reset `stravaBusy` ở `ProgressTab` qua `pageshow` / `visibilitychange` | [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |

### Đối chiếu từng màn hình

#### 1. Màn hình Đăng nhập trên iOS Safari (`AuthScreen`)

![Before vs After AuthScreen iOS Safari](./assets/2026-12-06/ba-ios-01-auth-safari.png)

- **Thêm khối hướng dẫn Màn hình chính iPhone**: Ngay dưới mô tả đầu trang trên iOS Safari (`isIOSSafariBrowser`), xuất hiện khối vạch xanh bên trái với icon Share và tiêu đề `Mở từ Màn hình chính iPhone`, giải thích biểu tượng ngoài Màn hình chính giữ phiên riêng với Safari nên cần thêm ra Màn hình chính rồi đăng nhập một lần trong đó. Khối này tự ẩn trên desktop và khi mở từ Màn hình chính.
- **Đổi câu chữ sang luồng mã xác nhận**: Nhãn ô email chuyển từ `"Đăng nhập bằng liên kết qua email"` thành `"Đăng nhập bằng mã qua email"`, nút chính đổi từ `[Gửi liên kết đăng nhập]` thành `[Gửi mã đăng nhập]`, vẫn giữ nguyên nút Google kèm logo đa sắc và vạch `hoặc`.

#### 2. Bước 2 đăng nhập Email: Nhập mã 6 số ngay trong app (`AuthScreen` Step 2)

![Before vs After AuthScreen OTP Step 2](./assets/2026-12-06/ba-ios-02-auth-otp-step.png)

- **Bản trước (`dd07637`)**: Sau khi bấm gửi, màn hình giữ nguyên form email cùng dòng thông báo `"Đã gửi liên kết qua email..."`. Khi mở từ Màn hình chính iPhone và bấm nút trong app Mail, iOS mở tab Safari mới thay vì đưa người dùng quay lại ứng dụng.
- **Bản mới (`fix/ios-pwa-auth-flow`)**: Màn hình chuyển thẳng sang bước xác nhận với thông báo xanh nêu rõ email nhận mã, ô nhập số căn giữa `#auth-otp-input` (`type="text"`, `inputMode="numeric"`, `autoComplete="one-time-code"` giúp bàn phím iOS tự gợi ý mã từ Mail và giữ nguyên số `0` ở đầu), nút chính `[Xác nhận và đăng nhập]`, cùng cặp nút phụ `[Gửi lại sau 30s]` và `[Đổi email]`. *(Lưu ý bố cục: trên màn hình `390x844`, khi hiện đủ khối nhắc iOS Safari và bước OTP thì nút `[Dùng thử không cần đăng nhập]` nằm ngay trên mép dưới 844px, phần chú thích offline bên dưới nằm dưới nếp cuộn.)*

#### 3. Tab Tiến độ: Mục Tài khoản trong Cài đặt (`ProgressTab` Settings)

![Before vs After Progress Settings iOS Tip](./assets/2026-12-06/ba-ios-03-settings-tip.png)

- **Bổ sung giải thích dưới mục Tài khoản & Đồng bộ**: Khi mở từ iOS Safari, bên dưới trạng thái `Lưu trên máy` và nút `[Đăng nhập để đồng bộ & nối Strava]` hiện thêm dòng nhắc vạch xanh giải thích rằng biểu tượng Màn hình chính chạy phiên riêng với Safari và chỉ cần đăng nhập một lần trong biểu tượng đó để tải toàn bộ dữ liệu đám mây. *(Các trường hồ sơ phía dưới nằm sau vùng cuộn bên dưới thanh điều hướng cố định giống bản trước.)*

### Cải tiến nền (Lưu trữ, Đồng bộ & Bảo vệ Race Condition)

- **Tự chữa lỗi container bị kẹt Onboarding ([storageMigration.ts](../../src/store/storageMigration.ts), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx))**: Vì WebKit cô lập `localStorage` giữa Safari và ứng dụng Màn hình chính, các container từng mở trước khi chặn ghi ở `auth_gate` đã lưu sẵn placeholder mặc định (`70 kg`, `onboarded: false`). `loadInitialLocalState()` nay kiểm tra `isUntouchedDefaultState()` để xoá sạch placeholder này nếu thiếu cờ `wattflow_guest_mode`, trả người dùng về `AuthScreen`. Trong `signOutCloud()`, cờ `signingOutRef`, `lastBootstrapAtRef`, `pendingStravaReturnRef` và `cloudLoading` đều được khoá/đặt lại cùng `bootstrapReqIdRef` + `AbortController` + fallback `{ scope: 'local' }` khi mất mạng để request `/api/bootstrap` hoặc `getSession()` đang chạy dở không thể ghi đè trạng thái sau khi đăng xuất.
- **Đồng bộ foreground & mở khoá nút Strava ([useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx), [ProgressTab.tsx](../../src/components/ProgressTab.tsx))**: Khi người dùng quay lại ứng dụng sau khi xác thực Strava (đặc biệt trên iOS standalone khi `SFSafariViewController` đóng lại), `visibilitychange` chạy `bootstrapCloudUser(activeSession, { silent: true, force: true })` để cập nhật ngay dữ liệu Strava mà không nháy màn hình loading, giữ nguyên checklist cục bộ và chu kỳ đang xem, đồng thời `ProgressTab` theo dõi `stravaConnectingRef` (kèm timer dự phòng 12 giây) để trả `stravaBusy` về `false` qua `pageshow` / `visibilitychange`.
- **Điều kiện cần trên Supabase Dashboard**: Để email chứa mã 6 số, cả hai mẫu email **Magic Link** và **Confirm signup** trên Supabase Dashboard cần hiển thị biến `{{ .Token }}`.

---

## English {#english}

Visual and architectural comparison between **`3f172b6` (Before, `origin/main`)** and **`fix/ios-pwa-auth-flow` (After)** across **7 modified source files** (`+514 / -123` lines), captured on an emulated `390x844 @ 2x` iPhone Safari viewport with identical fixture data and zero console/page errors (Baseline screenshots captured at `dd07637`, whose `AuthScreen` and Account settings UI are identical in `3f172b6`).

### Executive Summary

| Area | Before (`dd07637`) | After (`fix/ios-pwa-auth-flow`) | Key Files |
|---|---|---|---|
| Stale container self-healing | Blocked new `wattflow_data_v2` writes at `auth_gate`, yet any iOS Home Screen container previously polluted with an untouched default placeholder stayed trapped in empty onboarding | Added `isUntouchedDefaultState()` to purge stale placeholder `wattflow_data_v2` when `wattflow_guest_mode !== '1'` and return cleanly to `AuthScreen`, preserving real guest and onboarded local data | [storageMigration.ts](../../src/store/storageMigration.ts) |
| In-app 6-digit Email OTP flow | Sent email links only; tapping a link in Apple Mail opened Safari instead of returning to the Home Screen Web App | Switched to a 2-step flow: request OTP (`signInWithOtp`) then verify 6-digit code in-app (`verifyOtp`, `type="text"`, `inputMode="numeric"`, `autoComplete="one-time-code"`), with a 30s resend timer, email switch, and expired-code alert | [AuthScreen.tsx](../../src/components/AuthScreen.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| iOS Safari Home Screen guidance | No guidance explaining that iOS Home Screen icons use an isolated storage container separate from Safari | Added [platform.ts](../../src/utils/platform.ts) to detect non-standalone iOS Safari and render concise left-accent callouts on `AuthScreen` and Settings Account; hidden on desktop and standalone Web Apps | [platform.ts](../../src/utils/platform.ts), [AuthScreen.tsx](../../src/components/AuthScreen.tsx), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Foreground Strava re-sync & button recovery | Returning from `SFSafariViewController` did not trigger a silent re-bootstrap, and `stravaBusy` stayed disabled if the page remained mounted | Added `visibilitychange` silent forced re-bootstrap (`bootstrapCloudUser(..., { silent: true, force: true })`) preserving local checklists/active cycle and firing the Strava toast, plus `stravaConnectingRef` reset on `pageshow` / `visibilitychange` | [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx), [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |

### Screen-by-Screen Changes

1. **AuthScreen on iPhone Safari** ([ba-ios-01-auth-safari.png](./assets/2026-12-06/ba-ios-01-auth-safari.png)): Adds a blue left-accent callout (`Using WattFlow on iPhone`) with Share icon under the hero subtitle explaining that Home Screen icons keep a separate login from Safari and should be added first before signing in once inside the icon. Updates email copy from sign-in link wording to sign-in code wording while keeping the Google button and divider intact.
2. **Email Sign-In Step 2** ([ba-ios-02-auth-otp-step.png](./assets/2026-12-06/ba-ios-02-auth-otp-step.png)): Replaces the old link confirmation with an in-app 6-digit OTP verification step featuring a green status banner naming the target email, a centered numeric `#auth-otp-input` (`type="text"`, `inputMode="numeric"`, `autoComplete="one-time-code"` so iOS autofill and leading zeros work cleanly), the `[Verify and sign in]` CTA, a 30s disabled resend cooldown button, and `[Use another email]`. *(Note: when both the iOS callout and Step 2 controls appear on a `390x844` frame, the guest button sits flush near the 844px fold and its offline caption sits below the fold.)*
3. **Settings Account on iPhone Safari** ([ba-ios-03-settings-tip.png](./assets/2026-12-06/ba-ios-03-settings-tip.png)): Adds a concise left-accent callout inside Account & Cloud Sync explaining that Home Screen icons keep separate storage from Safari and only require signing in once inside that icon to hydrate cloud data. *(Scrollable profile fields sit beneath the fixed bottom tab bar just like the baseline capture.)*

### Under-the-Hood Notes

- **Container Self-Healing & Race Guards**: iOS WebKit partitions `localStorage` between Safari and standalone Home Screen Web Apps. `isUntouchedDefaultState()` repairs previously polluted Home Screen containers without losing flagged guest or onboarded local sessions, while `signOutCloud()` sets `signingOutRef`, increments `bootstrapReqIdRef`, aborts in-flight bootstrap requests, falls back to local sign-out (`{ scope: 'local' }`) when offline, and clears `lastBootstrapAtRef`, `pendingStravaReturnRef`, and `cloudLoading` so concurrent `getSession()` or `/api/bootstrap` resolutions never overwrite sign-out state.
- **Silent Foreground Re-Sync & Strava Return Recovery**: Returning to `visible` after `connectStrava()` (or after 15s idle) silently refreshes cloud state without flashing a full-screen spinner, preserves local log checklists and valid `activeCycleId`, triggers the Strava connected toast when newly connected, and resets `stravaBusy` cleanly on `pageshow` / `visibilitychange` (with a 12s fallback timer).
- **Supabase Dashboard Prerequisite**: Confirm both **Magic Link** and **Confirm signup** Email Templates on the Supabase Dashboard include `{{ .Token }}` so users receive the 6-digit code by email.
