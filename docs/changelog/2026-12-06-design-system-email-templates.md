# 2026-12-06 (`feat/design-system-email-templates`): Hệ Thống Thiết Kế & Mẫu Email Đăng Nhập WattFlow / WattFlow Design System & Branded Auth Emails

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu bản gốc **`e3d5301` (`origin/main`)** và nhánh **`feat/design-system-email-templates`** trên **40 tệp** (**+4,862 / -89 dòng**, tính cả tài sản SVG/PNG, mẫu email và bộ ảnh đối chiếu), hợp nhất toàn bộ màu sắc, biểu tượng và kiểu chữ vào một nguồn token duy nhất ([tokens.json](../../src/design/tokens.json)), thiết kế trọn bộ 6 mẫu email xác thực hỗ trợ cả nút bấm lẫn mã OTP 6 số, tạo chữ ký email tái dùng cho nền sáng/tối và kiểm định trực quan qua 4 ảnh đối chiếu (`390px @ 2x` và `1440×900 @ 2x`).

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`e3d5301`) | Sau (`feat/design-system-email-templates`) | Tệp chính |
|---|---|---|---|
| Nguồn token & Biểu tượng chuẩn (`WattFlowMark`) | Hex màu tản mát trong `index.css`, `physiology.ts`, `shareCard.ts`, `ProgressTab.tsx`; SVG logo ở `Header.tsx`, `favicon.svg` và Canvas thẻ chia sẻ lệch nét và thiếu vòng dưới | Tập trung tại [tokens.json](../../src/design/tokens.json) & [tokens.ts](../../src/design/tokens.ts); tách [WattFlowMark.tsx](../../src/design/WattFlowMark.tsx) và đồng bộ màu/hình khối cho `Header`, `favicon.svg`, `TodayTab`, `ProgressTab`, `physiology.ts` và Canvas `ShareCard` | [tokens.json](../../src/design/tokens.json), [WattFlowMark.tsx](../../src/design/WattFlowMark.tsx), [shareCard.ts](../../src/utils/shareCard.ts) |
| Asset raster & Trang tra cứu Design System | Chưa có tệp PNG chuẩn cho trình duyệt email và chưa có tài liệu Design System tương tác | Xuất biểu tượng PNG trong suốt `96×96` tại [wattflow-mark-96.png](../../public/email/wattflow-mark-96.png) (chặn Workbox precache thừa qua `globIgnores`), kèm [DESIGN-SYSTEM.md](../DESIGN-SYSTEM.md) và trang xem trước [design-system-preview.html](../design-system-preview.html) | [DESIGN-SYSTEM.md](../DESIGN-SYSTEM.md), [design-system-preview.html](../design-system-preview.html), [vite.config.ts](../../vite.config.ts) |
| 6 mẫu email xác thực Supabase (`OTP + Link`) | Thư mặc định hiện tên người gửi `Supabase Auth`, tiêu đề `Your sign-in link`, link tím đơn điệu và dòng chân trang `powered by Supabase` khiến người dùng không nhận ra WattFlow | Thiết kế 6 mẫu HTML tại `supabase/templates/` (`magic_link`, `confirmation`, `email_change`, `recovery`, `invite`, `reauthentication`) kèm [config.toml](../../supabase/config.toml): đầu thư gắn logo PNG + chữ `WattFlow`, nút Volt `#D4F34A`, khung mã 6 số `{{ .Token }}` cho Màn hình chính iPhone, khối lưu ý bảo mật và hỗ trợ chuyển đổi `VI | EN` theo `.Data.preferred_lang` | [layout.mjs](../../emails/partials/layout.mjs), [build-emails.mjs](../../scripts/build-emails.mjs), [magic_link.html](../../supabase/templates/magic_link.html), [confirmation.html](../../supabase/templates/confirmation.html) |
| Chữ ký email tái dùng (Sáng & Tối) | Chưa có chữ ký thương hiệu thống nhất để dán vào hộp thư hoặc nhúng vào thư hệ thống | Tạo module chung [signature.mjs](../../emails/partials/signature.mjs) dùng bảng HTML không SVG, thanh gạch dọc `#D4F34A` `3px`, xuất sẵn [signature.html](../../emails/dist/signature.html) & [signature-personal.html](../../emails/dist/signature-personal.html) (tự thích ứng tương phản nền trắng và nền tối) kèm nút sao chép rich HTML 1 lần bấm | [signature.mjs](../../emails/partials/signature.mjs), [signature.html](../../emails/dist/signature.html), [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) |
| Kiểm tra tự động & CI | `npm run audit` chỉ kiểm mã nguồn `src/` và bản dịch; CI chưa chạy `audit` | Mở rộng [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) đối chiếu 1:1 toàn bộ CSS variables trong `index.css` với `tokens.json`, kiểm tra tệp PNG, cân bằng Go template, kích thước `< 25 KB`, cấm lộ chữ `supabase`, và chạy `npm run audit` trong [ci.yml](../../.github/workflows/ci.yml) | [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs), [package.json](../../package.json), [ci.yml](../../.github/workflows/ci.yml) |

### Đối chiếu từng màn hình

#### 1. Thư đăng nhập qua email (`Magic Link · Tiếng Việt`)

![Before vs After Email Sign-In VI](./assets/2026-12-06/ba-ds-01-email-signin-vi.png)

- **Bản trước (ảnh tái dựng từ thư mặc định):** Hiện người gửi `Supabase Auth`, tiêu đề `Your sign-in link`, đoạn chữ tiếng Anh chung chung không nhắc `WattFlow`, liên kết chữ `Sign in` màu tím khó nhận diện trên nền tối và chân trang `powered by Supabase`.
- **Bản mới (`magic_link.html`):** Mở đầu bằng dải 2 màu `#38BDF8` + `#D4F34A`, logo squircle `WattFlow` + tên miền `wattflow.duypham.me`, tiêu đề `Đăng nhập vào WattFlow` nêu rõ email người nhận (`duy@example.com`), nút chính màu Volt `#D4F34A` (`Đăng nhập WattFlow`), khung mã 6 số `{{ .Token }}` nổi bật (`482910`) để nhập ngay trong ứng dụng trên iPhone, khối ghi chú hết hạn 1 giờ, đường dẫn dự phòng và chữ ký `WattFlow` cuối thư.
- **Lưu ý phạm vi:** Khung bên trái tái dựng lại bố cục thư mặc định của Supabase để đối chiếu trực tiếp; để gỡ bỏ tên người gửi `Supabase Auth` và dòng chân trang mặc định khi gửi thật, cần bật Custom SMTP theo hướng dẫn tại [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md).

#### 2. Thư xác nhận tài khoản mới & Chữ ký tái dùng nền sáng (`Confirm Signup EN + Signature`)

![Before vs After Confirm Signup and Light Signature](./assets/2026-12-06/ba-ds-02-email-confirm-signature.png)

- **Khắc phục bẫy người dùng mới (`confirmation.html`):** Khi người dùng mới đăng nhập email lần đầu, hệ thống gửi mẫu **Confirm signup** thay vì **Magic Link**. Cả hai mẫu đều mang cùng nhận diện `WattFlow`, nút `Confirm & open WattFlow` (`{{ .ConfirmationURL }}`) và khung mã 6 số `{{ .Token }}` để luồng OTP iOS mới (PR #11) chạy thông suốt cho cả người dùng mới lẫn người cũ.
- **Chữ ký độc lập trên nền sáng (`signature.html`):** Khi dán chữ ký vào Gmail hoặc Apple Mail nền trắng (`#FFFFFF`), chữ chuyển sang bộ mực tối tương phản cao (`#111317` `18.59:1`, `#4B5260` `7.85:1`, liên kết `#0369A1` `5.93:1`) trong khi giữ nguyên biểu tượng squircle nền tối và vạch dọc `#D4F34A` để tránh lỗi chữ vàng bị chìm trên nền trắng.

#### 3. Biểu tượng chuẩn & Thẻ thành tích 9:16 trong ứng dụng (`ShareCardModal · 390×844 @ 2x`)

![Before vs After App Share Card](./assets/2026-12-06/ba-ds-03-app-mark-sharecard.png)

- **Bản trước (`e3d5301`):** Canvas `shareCard.ts` dùng bộ màu xanh xám cũ (`#0B0E11`, `#14191F`, `#242D38`, `#8999AC`), biểu tượng đầu thẻ chỉ vẽ tia sét phẳng trên ô vuông thiếu vòng cadence, và chân thẻ ghi `Lộ trình Đạp xe & Giảm cân`.
- **Bản mới:** Toàn bộ nền, thẻ thống kê, viền và màu chỉ số lấy trực tiếp từ `TOKENS` (`#0C0D0F`, `#15171A`, `#252930`, `#8C95A3`), góc trên bên trái vẽ lại biểu tượng `WattFlow` hoàn chỉnh gồm vòng cadence `#38BDF8` + vòng nền `#262A31` + tia sét `#D4F34A`, khớp với `<WattFlowMark />` trên thanh đầu trang ứng dụng. *(Lưu ý khung chụp: khi hộp thoại `Thẻ thành tích 9:16` đang mở, lớp phủ tối che lên thanh `Header` phía sau; thanh `Header` và biểu tượng ứng dụng hiện rõ trực tiếp ở ảnh 4).*

#### 4. Trang kiểm thử Design System & Email Studio (`1440×900` & `390×844`)

![Design System Preview Desktop and Mobile](./assets/2026-12-06/ba-ds-04-design-system-preview.png)

- **Bố cục không tràn và tương tác đầy đủ:** Trên cả màn hình Desktop `1440×900` lẫn Mobile `390×844`, `scrollWidth <= innerWidth` và mức đè phần tử anh em bằng `0px`. Thanh điều hướng dính đầu trang giữ nguyên khoảng đệm (`scroll-margin-top: 96px`) giúp tiêu đề `Auth Email Templates Studio` cùng các nút chuyển 6 mẫu thư, `VI | EN`, `Desktop | Mobile`, `Dark | Light Inbox` và nút sao chép hiện đầy đủ bên dưới thanh trên.

### Thay đổi nền (không hiện trên một ảnh tĩnh)

- **Truyền ngôn ngữ người dùng sang Go template email ([AuthScreen.tsx](../../src/components/AuthScreen.tsx), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx)):** `sendOtpCode()` gửi kèm `data: { preferred_lang: lang }` khi yêu cầu mã OTP; khi người dùng đổi ngôn ngữ trong ứng dụng (`updateProfile`), store cập nhật thêm `preferred_lang` lên hồ sơ xác thực và bỏ qua re-bootstrap trùng lặp khi nhận tín hiệu `USER_UPDATED`.
- **Bảo vệ dịch vụ offline PWA ([vite.config.ts](../../vite.config.ts)):** Khai báo `globIgnores: ['email/**']` trong Workbox để vẫn xuất bản `dist/email/wattflow-mark-96.png` lên CDN cho hộp thư bên ngoài nhưng không tải dư ảnh email vào bộ nhớ đệm PWA trên điện thoại.
- **Kiểm định nguồn gốc (`npm run build:emails --check`):** Bắt buộc mọi tệp sinh ra (`supabase/templates/*.html`, `supabase/config.toml`, `emails/dist/signature*.html`, `docs/design-system-preview.html`) phải khớp từng byte với `tokens.json` trước khi CI cho phép gộp PR.

---

## English {#english}

Visual and architectural summary comparing **`e3d5301` (`origin/main`)** against **`feat/design-system-email-templates`** across **40 files** (**+4,862 / -89 lines** including brand assets, email templates, and visual captures), unifying WattFlow's design tokens, canonical squircle mark, 6 Supabase authentication email templates (supporting both 6-digit OTP codes and 1-tap browser links), and reusable light/dark email signatures, verified across 4 captures (`390px @ 2x` and `1440×900 @ 2x`).

### Summary of Changes

| Area | Before (`e3d5301`) | After (`feat/design-system-email-templates`) | Key Files |
|---|---|---|---|
| Single-source tokens & Canonical Mark | Palette hexes scattered across `index.css`, `physiology.ts`, `shareCard.ts`, and `ProgressTab.tsx`; Header SVG, favicon, and Share Card emblem differed in frame and cadence ring geometry | Centralized in [tokens.json](../../src/design/tokens.json) & [tokens.ts](../../src/design/tokens.ts); extracted [WattFlowMark.tsx](../../src/design/WattFlowMark.tsx) and aligned `Header`, `favicon.svg`, `TodayTab`, `ProgressTab`, `physiology.ts`, and Canvas `ShareCard` | [tokens.json](../../src/design/tokens.json), [WattFlowMark.tsx](../../src/design/WattFlowMark.tsx), [shareCard.ts](../../src/utils/shareCard.ts) |
| Email PNG Asset & Design System Docs | No email-safe PNG raster mark, formal design token reference, or interactive preview workbench | Exported transparent `96×96` RGBA [wattflow-mark-96.png](../../public/email/wattflow-mark-96.png) (excluded from Workbox precache via `globIgnores`), authored [DESIGN-SYSTEM.md](../DESIGN-SYSTEM.md), and built [design-system-preview.html](../design-system-preview.html) | [DESIGN-SYSTEM.md](../DESIGN-SYSTEM.md), [design-system-preview.html](../design-system-preview.html), [vite.config.ts](../../vite.config.ts) |
| 6 Branded Auth Email Templates (`OTP + Link`) | Default shared mailer showed `Supabase Auth`, generic `Your sign-in link`, bare purple text link, and `powered by Supabase` footer | Generated 6 table-based HTML templates (`magic_link`, `confirmation`, `email_change`, `recovery`, `invite`, `reauthentication`) + [config.toml](../../supabase/config.toml) with dual-tone telemetry bar, hosted PNG mark + HTML `WattFlow` wordmark, Volt `#D4F34A` button (`{{ .ConfirmationURL }}`), 6-digit code box (`{{ .Token }}`) for iOS PWA, and nil-safe `VI | EN` `.Data.preferred_lang` switching | [layout.mjs](../../emails/partials/layout.mjs), [build-emails.mjs](../../scripts/build-emails.mjs), [magic_link.html](../../supabase/templates/magic_link.html), [confirmation.html](../../supabase/templates/confirmation.html) |
| Reusable Adaptive Email Signature | No shared brand or personal signature block for email clients or auth footers | Built shared [signature.mjs](../../emails/partials/signature.mjs) (`role="presentation"`, zero SVG, `3px` Volt divider) exporting adaptive [signature.html](../../emails/dist/signature.html) and [signature-personal.html](../../emails/dist/signature-personal.html) with 1-click rich clipboard copy in the studio | [signature.mjs](../../emails/partials/signature.mjs), [signature.html](../../emails/dist/signature.html), [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) |
| Automated Parity Audits & CI | `npm run audit` checked `src/` and i18n only; CI skipped `audit` | Extended [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) to enforce 1:1 token parity between `tokens.json` and `index.css`, valid PNG header bytes, Go template block balance, `< 25 KB` email budgets, zero `"supabase"` leaks, and deterministic `build:emails --check` in [ci.yml](../../.github/workflows/ci.yml) | [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs), [package.json](../../package.json), [ci.yml](../../.github/workflows/ci.yml) |

### Screen-by-Screen Breakdown

1. **Email Sign-In (`Magic Link · VI` · [ba-ds-01-email-signin-vi.png](./assets/2026-12-06/ba-ds-01-email-signin-vi.png)):** Replaces the unbranded `Supabase Auth` / `powered by Supabase` boilerplate with a Carbon Obsidian WattFlow card featuring the `96×96` PNG squircle mark, recipient address (`duy@example.com`), Volt `#D4F34A` CTA (`Đăng nhập WattFlow`), prominent 6-digit verification code (`482910`) tailored for the iPhone Home Screen OTP flow, 1-hour expiry callout, fallback URL box, and embedded WattFlow signature. *(Scope note: the `BEFORE` side faithfully reconstructs the default shared mailer layout; removing the `Supabase Auth` sender and transport footer in production also requires enabling Custom SMTP per [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md)).*
2. **New User Confirmation & Adaptive Light Signature ([ba-ds-02-email-confirm-signature.png](./assets/2026-12-06/ba-ds-02-email-confirm-signature.png)):** Because first-time `signInWithOtp` triggers **Confirm signup** instead of **Magic Link**, `confirmation.html` carries matching WattFlow branding with both `Confirm & open WattFlow` (`{{ .ConfirmationURL }}`) and the 6-digit code (`{{ .Token }}`). Below it, the standalone signature uses crisp dark inks (`#111317` `18.59:1`, `#4B5260` `7.85:1`, `#0369A1` `5.93:1`) on `#FFFFFF` so nothing washes out in light inboxes while retaining dark-mode overrides for dark clients.
3. **App Header Mark & 9:16 Share Card Canvas ([ba-ds-03-app-mark-sharecard.png](./assets/2026-12-06/ba-ds-03-app-mark-sharecard.png)):** Migrates `shareCard.ts` off legacy slate hexes (`#0B0E11`, `#14191F`, `#242D38`, `#8999AC`) onto `TOKENS` Carbon Obsidian values and draws the full canonical squircle + cyan cadence arc + lower track arc + Volt bolt. *(Capture scope note: the open modal dims the underlying app `Header`; the live SVG `<WattFlowMark />` is visible in `ba-ds-04`.)*
4. **Interactive Design System & Email Studio ([ba-ds-04-design-system-preview.png](./assets/2026-12-06/ba-ds-04-design-system-preview.png)):** Verified across `1440×900` desktop and `390×844` mobile with `0px` horizontal overflow and `0px` sibling overlap, sticky masthead clearance (`scroll-margin-top: 96px`), live template/language/width/inbox toggles, and 1-click Go HTML and Rich Signature clipboard export.

### Under-the-Hood Notes

- **Auth Language Metadata Sync ([AuthScreen.tsx](../../src/components/AuthScreen.tsx), [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx)):** `sendOtpCode()` passes `data: { preferred_lang: lang }`, and `updateProfile()` updates auth user metadata when `preferredLang` changes while ignoring `USER_UPDATED` in `onAuthStateChange` so cloud hydration never flickers.
- **Asset & Precache Separation ([vite.config.ts](../../vite.config.ts)):** Adds `globIgnores: ['email/**']` to Workbox so Vercel publishes `/email/wattflow-mark-96.png` publicly for external mail clients without bloating the mobile PWA offline cache.
- **Deterministic Drift Guard ([scripts/build-emails.mjs](../../scripts/build-emails.mjs)):** `npm run audit` runs `build-emails.mjs --check`, failing CI immediately if `tokens.json`, `index.css`, email templates, signatures, or `design-system-preview.html` diverge.
