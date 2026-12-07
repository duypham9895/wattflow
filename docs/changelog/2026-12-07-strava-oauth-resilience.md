# 2026-12-07: Khắc phục Nối Strava, Cổng Năng Lực Máy Chủ & Cảnh Báo Lỗi Đúng Ngữ Cảnh

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`ef06881` (`origin/main`, Trước nâng cấp)** và **`fix/strava-oauth-resilience` (Sau nâng cấp)** trên khung di động `390×844 @ 2x`. Đợt sửa lỗi này xử lý nguyên nhân người dùng bấm nối Strava bị chặn âm thầm, bổ sung cờ năng lực `stravaOAuthEnabled` từ máy chủ vào `/api/bootstrap`, chuẩn hoá phản hồi HTTP `503` khi cổng Strava chưa bật, sửa lệch màu cảnh báo lỗi trên tab Cài đặt và dẫn thẳng người dùng khách sang màn hình đăng nhập.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`ef06881`) | Sau (`fix/strava-oauth-resilience`) | Tệp chính |
|---|---|---|---|
| Nút nối Strava cho khách (`authMode !== 'cloud'`) | Hiện nút cam `Kết nối Strava` khiến bấm vào luôn báo lỗi đỏ giả dạng chữ xanh | Thay bằng nút `Đăng nhập để đồng bộ & nối Strava` gọi thẳng `openAuthGate` giống khối Intervals.icu | [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Câu chữ & màu cảnh báo lỗi Strava | Lỗi `?strava=error` hiển thị câu đăng nhập tài khoản; lỗi gọi `connect` / `sync` in khung viền xanh lá | Bổ sung 3 chuỗi riêng (`stravaConnectError`, `stravaNotConfigured`, `stravaSyncError`) kèm `role="alert"` và viền `--danger` khi lỗi | [ProgressTab.tsx](../../src/components/ProgressTab.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| Khai báo năng lực máy chủ (`stravaOAuthEnabled`) | `/api/bootstrap` không báo trạng thái bật cổng Strava; nút vẫn hiện dù máy chủ chưa cấu hình đủ | `/api/bootstrap` trả thêm `stravaOAuthEnabled`; UI ẩn nút bấm chết và giải thích lối đồng bộ qua tệp `.FIT` hoặc Intervals.icu | [bootstrap.ts](../../api/bootstrap.ts), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx), [wattflow.ts](../../src/types/wattflow.ts) |
| Dự phòng ký `state` & mã HTTP `/api/strava/connect` | `hmacState.ts` chỉ đọc đúng một biến riêng; `connect.ts` trả `500` kèm tên biến nội bộ | `hmacState.ts` dự phòng sang cấu hình tích hợp chung giống `pkceState.ts`; `connect.ts` trả `503` `strava_not_configured` kèm `Cache-Control: private, no-store` | [hmacState.ts](../../api/_lib/hmacState.ts), [connect.ts](../../api/strava/connect.ts) |
| Kiểm thử đơn vị cổng Strava | `test-cloud-connectors.mjs` chưa kiểm tra `hmacState.ts` | Bổ sung kiểm tra tạo/xác minh `state`, từ chối chữ ký bị sửa và nhánh dự phòng | [test-cloud-connectors.mjs](../../scripts/test-cloud-connectors.mjs) |

### Đối chiếu từng màn hình

#### 1. Mục `Đồng bộ Strava` trong Tiến độ -> Cài đặt (`390×844`)

![Before vs After Strava Settings](./assets/2026-12-07/ba-01-strava-settings.png)

- **Chuyển nút khách sang luồng đăng nhập rõ ràng**: Bản trước ở trái đặt nút cam `Kết nối Strava` ngay dưới dòng nhắc `Đăng nhập tài khoản để nối Strava.`. Bản mới ở phải đổi nút chính thành `Đăng nhập để đồng bộ & nối Strava` trên nền tối chữ Volt, mở thẳng khung đăng nhập thay vì gọi endpoint rồi thất bại.
- **Sửa thông báo lỗi `?strava=error` đúng ngữ cảnh Strava**: Bản trước hiển thị dòng `Chưa thể đăng nhập lúc này. Thử lại sau vài giây.` dễ gây hiểu nhầm sang lỗi tài khoản WattFlow. Bản mới đổi thành `Chưa thể nối Strava lúc này. Kiểm tra kết nối và thử lại.` với thanh chỉ thị `--danger` và `role="alert"`.
- **Ghi chú khung chụp**: Khung `390×844` cuộn xuống mục `Đồng bộ Strava` ngay dưới thanh đầu `WattFlow` (các mục phía trên nằm ngoài mép trên) và kết thúc ngay dưới ô chọn `App Indoor` sát thanh điều hướng đáy; toàn bộ chữ và nút bên trong mục Strava hiển thị đầy đủ không cắt mép.

### Cải tiến nền (Xử lý lỗi `connectStrava`, chuẩn hoá `hmacState` & giữ trạng thái cache)

- **Phân biệt nguyên nhân từ `/api/strava/connect` ([useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx), [connect.ts](../../api/strava/connect.ts))**: Thay vì gộp mọi mã HTTP khác `200` vào một lỗi chung, `connectStrava` nay đọc JSON phản hồi từ server để tách riêng `not_configured` (`503`) với `connect_failed`, giúp UI đưa ra hướng dẫn dùng tệp `.FIT` / Intervals.icu khi cổng Strava đang tạm đóng.
- **Đồng bộ cơ chế ký `state` giữa Strava và các cổng PKCE ([hmacState.ts](../../api/_lib/hmacState.ts), [storageMigration.ts](../../src/store/storageMigration.ts))**: Thống nhất nhánh fallback trong `getStateSecret`, hỗ trợ `overrideSecret` cho kiểm thử đơn vị và giữ cờ `stravaOAuthEnabled` qua bộ lọc `sanitizeV2Data` khi khôi phục cache cục bộ.

---

## English {#english}

Visual and functional comparison between **`ef06881` (`origin/main`, Before)** and **`fix/strava-oauth-resilience` (After)** captured on a `390×844 @ 2x` mobile viewport. This fix resolves silent Strava OAuth initialization failures, adds server capability reporting (`stravaOAuthEnabled`) to `/api/bootstrap`, returns a structured `503` when the Strava integration is disabled on the server, corrects error alert styling and copy in Settings, and routes guest users straight to sign-in.

### Executive Summary

| Area | Before (`ef06881`) | After (`fix/strava-oauth-resilience`) | Key Files |
|---|---|---|---|
| Guest Strava CTA (`authMode !== 'cloud'`) | Rendered an orange `Connect Strava` button that always failed and displayed a green-bordered notice | Replaced with `Sign in to sync & connect Strava` calling `openAuthGate` consistently with Intervals.icu | [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Error Copy & Alert Semantics | `?strava=error` showed the generic app login error; client connect/sync failures rendered with green `--outdoor` border | Added dedicated `stravaConnectError`, `stravaNotConfigured`, and `stravaSyncError` strings with `--danger` border and `role="alert"` | [ProgressTab.tsx](../../src/components/ProgressTab.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| Server Capability Flag (`stravaOAuthEnabled`) | `/api/bootstrap` omitted Strava availability, exposing a broken connect CTA when server config was incomplete | `/api/bootstrap` exposes `stravaOAuthEnabled`; UI hides the broken button and points riders to `.FIT` import or Intervals.icu | [bootstrap.ts](../../api/bootstrap.ts), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx), [wattflow.ts](../../src/types/wattflow.ts) |
| OAuth State Fallback & `503` Response | `hmacState.ts` checked a single variable; `/api/strava/connect` returned `500` with internal variable names | `hmacState.ts` falls back to shared integration configuration like `pkceState.ts`; `connect.ts` returns `503` `strava_not_configured` with `private, no-store` cache headers | [hmacState.ts](../../api/_lib/hmacState.ts), [connect.ts](../../api/strava/connect.ts) |
| Automated Connector Coverage | `test-cloud-connectors.mjs` did not test `hmacState.ts` | Added round-trip, tamper-rejection, and fallback unit assertions for Strava state signing | [test-cloud-connectors.mjs](../../scripts/test-cloud-connectors.mjs) |

### Screen-by-Screen Changes

1. **Strava Sync Section in Progress Settings (`390×844`)** ([ba-01-strava-settings.png](./assets/2026-12-07/ba-01-strava-settings.png)):
   - **Guest CTA:** Replaces the orange `Kết nối Strava` button (left) with the dark elevated `Đăng nhập để đồng bộ & nối Strava` button (right) that opens `AuthScreen` cleanly instead of failing on a missing session.
   - **Context-Specific Error Alert:** Replaces the misleading login message (`Chưa thể đăng nhập lúc này. Thử lại sau vài giây.`) with the Strava-specific alert (`Chưa thể nối Strava lúc này. Kiểm tra kết nối và thử lại.`).
   - *Frame note:* Scrolled to place `Đồng bộ Strava` right below the sticky header; upper Progress sections sit above the top edge and `App Indoor` rests just above the bottom nav bar with zero text or button clipping inside the Strava section.

### Under-the-Hood Engineering & Reliability

- **Structured Connect Error Parsing (`useWattFlowStore.tsx`, `api/strava/connect.ts`)**: `connectStrava()` now inspects JSON error payloads (`strava_not_configured` vs generic connect failures) so the UI surfaces `.FIT` and Intervals.icu alternatives whenever direct Strava OAuth is unavailable on the server.
- **State Signing Parity & Local Cache Retention (`hmacState.ts`, `storageMigration.ts`)**: Aligned `getStateSecret()` fallback handling with `pkceState.ts` (including empty-string guards and `overrideSecret` support for tests) and preserved `stravaOAuthEnabled` in `sanitizeV2Data()`.
