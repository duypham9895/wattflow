# 2026-12-06 (`fix/google-signin-auth-flow`): Guard Google Sign-In & Harden OAuth Flow

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản **`05a6a0e` (`origin/main`)** và **`fix/google-signin-auth-flow`**, cập nhật **8 tệp** mã nguồn và tài liệu cùng **3 ảnh đối chiếu** (`390px @ 2x`, dữ liệu khách mới chưa đăng nhập).

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`05a6a0e`) | Sau (`fix/google-signin-auth-flow`) | Tệp chính |
|---|---|---|---|
| Kiểm tra cấu hình Google OAuth (`preflight`) | Bấm `Tiếp tục với Google` gọi thẳng `signInWithOAuth()`, đẩy trình duyệt ra trang JSON lỗi `400` khi Google đang tắt trên Supabase | Gọi `GET /auth/v1/settings` với timeout `5s` (không cache khi rớt mạng), ẩn nút Google khi `external.google === false` và tự hiện lại ngay khi bật mà không cần deploy | [supabase.ts](../../src/lib/supabase.ts), [AuthScreen.tsx](../../src/components/AuthScreen.tsx) |
| Phục hồi trạng thái nút & `bfcache` | Khoá `loading = true` dùng chung cả form Email và Google, không reset khi bấm Back (`pageshow`) hoặc đóng sheet iOS PWA (`visibilitychange`) | Tách `busyAction` (`'email' \| 'google' \| null`), khoá toàn bộ thao tác phụ khi đang chạy, tự mở khoá qua `pageshow`, `visibilitychange` (sau khi redirect) và fallback `12s` | [AuthScreen.tsx](../../src/components/AuthScreen.tsx) |
| Câu chữ & Nhận diện nút Google | Nhãn email đầu trang còn sót chữ `"Hoặc nhận liên kết..."`; nút Google dùng icon đám mây (`<Cloud />`) và thiếu vạch phân tách | Sửa thành `"Đăng nhập bằng liên kết qua email"`, thêm vạch phân tách `"hoặc"` (`13px`), gắn SVG chữ `G` 4 màu của Google (`min-h-[48px]`) | [AuthScreen.tsx](../../src/components/AuthScreen.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| Xử lý lỗi callback & Single-flight Bootstrap | Bỏ qua `?error=` / `#error=` khi Google/Supabase trả về; gọi đôi `getSession()` + `onAuthStateChange`; `signOutCloud` không chặn ghi đè `wattflow_data_v2` và còn sót `GUEST_FLAG_KEY` | Đọc và xoá `?error=` / `#error=` trên URL; dùng `flowType: 'implicit'`; gom `bootstrapCloudUser` 1 luồng theo `user.id` + `reqId` + `AbortController` `15s`; không ghi `wattflow_data_v2` khi đang ở `auth_gate` và dọn sạch `localStorage` khi đăng xuất | [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx), [supabase.ts](../../src/lib/supabase.ts) |
| An toàn đồng thời phía API (`bootstrap`) | `insert` trùng dòng `cycles` / `profiles` nếu có request song song; chỉ kiểm tra `profileRes.error` | Chuyển sang `upsert(..., { ignoreDuplicates: true })` với `id: user.id` cho cycle khởi tạo và kiểm tra `.error` ở toàn bộ truy vấn đọc/ghi | [bootstrap.ts](../../api/bootstrap.ts) |

### Đối chiếu từng màn hình (`390px @ 2x`)

#### 1. Màn hình Đăng nhập khi Google OAuth đang tắt (`google: false`)

![Before vs After AuthScreen Google Disabled](./assets/2026-12-06/ba-google-01-auth-provider-disabled.png)

- **Chặn đường cụt lỗi HTTP 400:** Ở bản trước, nút `[Tiếp tục với Google]` vẫn hiện dù `external.google` là `false`, khiến người dùng bấm vào bị chuyển thẳng tới trang JSON lỗi. Bản mới tự ẩn cụm nút Google sau khi đọc `/auth/v1/settings` và chặn điều hướng nếu người dùng bấm kịp trước khi preflight trả về.
- **Sửa nhãn mở đầu khối Email:** Đổi `"Hoặc nhận liên kết đăng nhập qua email"` thành `"Đăng nhập bằng liên kết qua email"`, khớp với vị trí đứng đầu biểu mẫu.

#### 2. Màn hình Đăng nhập khi Google OAuth đã bật (`google: true`)

![Before vs After AuthScreen Google Enabled](./assets/2026-12-06/ba-google-02-auth-provider-enabled.png)

- **Biểu tượng Google chuẩn & phân tách rõ ràng:** Thay icon `<Cloud />` màu xanh bằng biểu tượng chữ `G` 4 màu nội tuyến (`GoogleMark`, `18×18`), giữ chiều cao nút `48px` và thêm dải phân tách `"hoặc"` (`13px`) giữa nút Email và nút Google.
- **Lưu ý phạm vi ảnh chụp:** Ảnh dùng phản hồi mô phỏng `external.google: true` cho `/auth/v1/settings`. Để luồng đăng nhập chuyển tới `accounts.google.com` hoạt động trên live, quản trị viên cần bật Google provider trên project Supabase `bafhczoitnzlvbqcfuju` kèm URI callback tương ứng (xem [README.md](../../README.md)).

#### 3. Phục hồi khi huỷ hoặc lỗi từ callback OAuth (`?error=access_denied`)

![Before vs After AuthScreen OAuth Error Recovery](./assets/2026-12-06/ba-google-03-auth-error-recovery.png)

- **Báo lỗi rõ ràng thay vì im lặng:** Bản trước bỏ qua `?error=access_denied` và giữ nguyên tham số lỗi trên thanh địa chỉ. Bản mới đọc cả query và hash (`error`, `error_code`, `error_description`), hiển thị thông báo `role="alert"` (*"Bạn đã huỷ đăng nhập Google. Chọn lại nếu muốn tiếp tục."*) rồi xoá sạch tham số lỗi khỏi URL mà vẫn giữ các tham số khác như `?strava=connected`.

### Thay đổi nền (không hiện trên một ảnh tĩnh)

- **Phòng lỗi `flowType: 'implicit'` cho iOS PWA và email link:** Khai báo tường minh `flowType: 'implicit'` ở [supabase.ts](../../src/lib/supabase.ts) giúp luồng xác thực trên iOS Safari / ứng dụng ghim màn hình chính không vướng lỗi mất `code_verifier` của PKCE khi mở sang ngữ cảnh trình duyệt khác.
- **Khử treo nút khi quay lại bằng Back hoặc đóng sheet (`bfcache`):** Lắng nghe `pageshow` (khi `oauthRedirectStarted` hoặc `event.persisted`), `visibilitychange` khi quay lại tab sau khi đã mở OAuth, cùng bộ đếm an toàn `12s` để đưa nút về trạng thái sẵn sàng nếu trình duyệt chặn điều hướng.
- **Khử race condition ở `bootstrapCloudUser` & `signOutCloud`:** Bỏ `client.auth.getSession()` chạy trùng với `onAuthStateChange`, gắn `reqId` tăng dần kèm `AbortController` `15s` tự huỷ khi đăng xuất hoặc đổi phiên, không tắt `cloudLoading` sớm khi request cùng `user.id` đang chạy, và bỏ qua ghi `wattflow_data_v2` khi `authMode === 'auth_gate'` để lần tải lại sau khi đăng xuất không bị bật nhầm sang chế độ khách.
- **Kiểm soát vệ sinh repo & tài liệu:** Thêm `supabase/.temp/` vào [.gitignore](../../.gitignore) và cập nhật danh sách Origin / Redirect URI cần khai báo ở Bước 2 trong [README.md](../../README.md).

---

## English {#english}

### Summary of Changes

| Area | Before (`05a6a0e`) | After (`fix/google-signin-auth-flow`) | Key Files |
|---|---|---|---|
| OAuth Provider Preflight | Clicking `Continue with Google` blindly called `signInWithOAuth()`, dumping users onto a raw HTTP `400` JSON error when Google is off | Queries `GET /auth/v1/settings` with a `5s` timeout (never caching network failures), hides Google when `external.google === false`, and reveals it automatically once enabled | [supabase.ts](../../src/lib/supabase.ts), [AuthScreen.tsx](../../src/components/AuthScreen.tsx) |
| Button Busy-State Recovery | Shared `loading = true` locked both Email and Google buttons forever after Back navigation (`pageshow`) or iOS `SFSafariViewController` dismissal | Tracks `busyAction` (`'email' \| 'google' \| null`), disables concurrent actions while active, and recovers via `pageshow`, gated `visibilitychange`, and a `12s` fallback | [AuthScreen.tsx](../../src/components/AuthScreen.tsx) |
| Auth Copy & Google Icon | Top email label still began with `"Or get a sign-in link..."`; Google button rendered a generic `<Cloud />` icon with no divider | Updated label to `"Sign in with an email link"`, added `13px` `"or"` hairline divider, and replaced `<Cloud />` with an inline 4-color Google `G` SVG (`48px` target) | [AuthScreen.tsx](../../src/components/AuthScreen.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| Callback Errors & Bootstrap | Ignored `?error=` / `#error=` callbacks; raced `getSession()` against `onAuthStateChange`; `signOutCloud` re-wrote `wattflow_data_v2` on render | Parses & strips URL auth errors while preserving unrelated params; locks `flowType: 'implicit'`; deduplicates `/api/bootstrap` by `user.id` + `reqId` + `15s` abort; guards persistence while in `auth_gate` | [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx), [supabase.ts](../../src/lib/supabase.ts) |
| API Concurrency & Error Checks | Parallel bootstrap calls could collide on `cycles`/`profiles` `insert`; ignored non-profile query errors | Switched seed & profile writes to idempotent `upsert(..., { ignoreDuplicates: true })` (`id: user.id`) and throws on any read/write `.error` | [bootstrap.ts](../../api/bootstrap.ts) |

### Screen-by-Screen Breakdown (`390px @ 2x`)

#### 1. Auth Screen with Google OAuth Disabled (`google: false`)

![Before vs After AuthScreen Google Disabled](./assets/2026-12-06/ba-google-01-auth-provider-disabled.png)

- **Eliminates dead-end HTTP 400 redirect:** Previously the Google button stayed clickable even when `external.google` returned `false`. The updated `AuthScreen` hides the unavailable Google button once `/auth/v1/settings` responds and blocks navigation with a localized message if clicked before preflight finishes.
- **Fixes orphaned leading word:** Updated the top email label from `"Or get a sign-in link by email"` to `"Sign in with an email link"`.

#### 2. Auth Screen with Google OAuth Enabled (`google: true`)

![Before vs After AuthScreen Google Enabled](./assets/2026-12-06/ba-google-02-auth-provider-enabled.png)

- **Official mark & visual separation:** Replaced the blue `<Cloud />` icon with a crisp inline 4-color `GoogleMark` (`18×18`), aligned the button at `48px` height, and inserted a `13px` `"or"` divider between the email CTA and Google button.
- **Capture scope note:** The `AFTER` frame uses a mocked `external.google: true` settings response. Live Google sign-in requires enabling the Google provider on Supabase project `bafhczoitnzlvbqcfuju` with the callback URL documented in [README.md](../../README.md).

#### 3. OAuth Callback Error Recovery (`?error=access_denied`)

![Before vs After AuthScreen OAuth Error Recovery](./assets/2026-12-06/ba-google-03-auth-error-recovery.png)

- **Clear inline alert & URL cleanup:** Previously OAuth callback error parameters were ignored and left in the URL. Now `WattFlowProvider` reads both query and hash error fields on boot, surfaces a localized `role="alert"` message (*"Google sign-in was cancelled. Try again whenever you are ready."*), and strips `error`/`error_code`/`error_description` via `history.replaceState` without dropping unrelated parameters such as `?strava=connected`.

### Under-the-Hood Engineering Notes

- **iOS PWA `flowType: 'implicit'`:** Setting `flowType: 'implicit'` in [supabase.ts](../../src/lib/supabase.ts) prevents PKCE `code_verifier` mismatches when returning from `SFSafariViewController` or opening email sign-in links across browser contexts.
- **Strict preflight sequence guard:** `fetchAuthProviderStatus` clears cached status on `forceRefresh` and tracks a monotonic sequence counter so an older slow response never overwrites a newer `forceRefresh` result or clears its in-flight reference.
- **Single-flight bootstrap & clean sign-out:** Removed the redundant `client.auth.getSession()` call, added `bootstrapReqIdRef` + `AbortController` (`15s` timeout, aborted on `SIGNED_OUT`/`signOutCloud`/unmount), ensured `signOutCloud()` runs inside `try/finally` while skipping `localStorage` writes whenever `authMode === 'auth_gate'` so refreshing after sign-out never bounces back to Guest mode.
- **Setup & repo hygiene:** Added `supabase/.temp/` to [.gitignore](../../.gitignore) and updated Step 2 in [README.md](../../README.md) with the required Google OAuth redirect URI and Supabase URL Configuration entries.
