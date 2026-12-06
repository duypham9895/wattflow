# 2026-12-06 (`feat/supabase-mcp-send-email-hook`): Send Email Auth Hook Qua `supabase_mcp` & Resend / Send Email Auth Hook via `supabase_mcp` & Resend

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu bản gốc **`167a3bf` (`origin/main`)** và nhánh **`feat/supabase-mcp-send-email-hook`**, bổ sung Edge Function [send-auth-email](../../supabase/functions/send-auth-email/index.ts) triển khai trực tiếp qua `supabase_mcp` để thay thế hệ thống gửi thư mặc định bằng Resend (gói miễn phí `3.000` thư/tháng, miền riêng `wattflow.duypham.me`). Đợt này không sửa mã nguồn giao diện React, CSS hay 6 tệp HTML Go template hiện tại nên mục chụp ảnh UI không áp dụng (`N/A`).

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhóm thay đổi

| Hạng mục | Trước (`167a3bf`) | Sau (`feat/supabase-mcp-send-email-hook`) | Tệp chính |
|---|---|---|---|
| Sinh mẫu thư cho Edge Function | [layout.mjs](../../emails/partials/layout.mjs) chỉ xuất Go template nhị ngữ cho `supabase/templates/*.html` | Bổ sung tham số `lang` (`'bilingual-go'`, `'vi'`, `'en'`) và xuất thêm mô-đun ESM [templates.generated.js](../../supabase/functions/send-auth-email/templates.generated.js) dùng chung nguồn token [tokens.json](../../src/design/tokens.json) | [layout.mjs](../../emails/partials/layout.mjs), [build-emails.mjs](../../scripts/build-emails.mjs) |
| Edge Function gửi thư xác thực | Dự án chưa có Supabase Edge Function (`list_edge_functions` trống) | Tạo [send-auth-email](../../supabase/functions/send-auth-email/index.ts) ([core.js](../../supabase/functions/send-auth-email/core.js), [deno.json](../../supabase/functions/send-auth-email/deno.json)) nhận HTTPS Send Email Auth Hook (`verify_jwt: false`), render HTML + plain-text theo `preferred_lang` (`vi` mặc định, `en` khi đặt `'en'`) và gửi qua Resend (`WattFlow <noreply@wattflow.duypham.me>`) | [index.ts](../../supabase/functions/send-auth-email/index.ts), [core.js](../../supabase/functions/send-auth-email/core.js) |
| Kiểm thử, audit & tự động triển khai | `ci.yml` chỉ kiểm tra sync Management API (`test:sync-emails`) | Thêm 12 nhóm kiểm thử máy chủ giả lập [test-send-auth-email.mjs](../../scripts/test-send-auth-email.mjs), mở rộng kiểm tra sạch thương hiệu trong [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs), gắn vào [ci.yml](../../.github/workflows/ci.yml) và thêm [deploy-send-auth-email.yml](../../.github/workflows/deploy-send-auth-email.yml) | [test-send-auth-email.mjs](../../scripts/test-send-auth-email.mjs), [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs), [deploy-send-auth-email.yml](../../.github/workflows/deploy-send-auth-email.yml) |
| Tài liệu cấu hình | [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) chỉ ghi Dashboard, CI Management API và Custom SMTP | Bổ sung Option C hướng dẫn nối Send Email Auth Hook với Resend và endpoint `https://bafhczoitnzlvbqcfuju.supabase.co/functions/v1/send-auth-email` | [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) |

### Phạm vi giao diện (Before vs. After)

- **Chụp ảnh UI (`N/A`):** Không có thay đổi nào ở `src/`, CSS hay đầu ra HTML trong `supabase/templates/*.html` và `emails/dist/`. Ảnh đối chiếu giao diện mẫu thư WattFlow giữ nguyên như trong [2026-12-06-design-system-email-templates.md](./2026-12-06-design-system-email-templates.md).
- **Lưu ý kích hoạt:** Để người dùng nhận thư trực tiếp từ Resend thay vì hộp thư mặc định của Supabase, cần xác thực DNS tên miền gửi trên Resend và bật Send Email Auth Hook trỏ về hàm đã triển khai trên Supabase Dashboard.

### Thay đổi nền (kiến trúc & bảo mật)

- **Xác thực chữ ký Standard Webhooks thuần Web Crypto:** [core.js](../../supabase/functions/send-auth-email/core.js) kiểm tra `webhook-id`, `webhook-timestamp` (cửa sổ `300` giây), chữ ký `v1` bằng HMAC-SHA256 kèm so sánh hằng thời gian, hỗ trợ nhiều chữ ký song song phân tách bởi `|`.
- **Xử lý chuẩn trường đảo ngược khi đổi email (`email_change`):** Khi bật xác nhận kép, email cũ (`user.email`) nhận `token` + `token_hash_new` và email mới (`user.new_email`) nhận `token_new` + `token_hash`, tách khóa chống trùng lặp `Idempotency-Key` riêng cho từng thư gửi tới Resend.
- **Khử mã độc & chống rò lỗi nhạy cảm:** Thoát ký tự HTML ở mọi biến người dùng (`{{ .Email }}`, `{{ .NewEmail }}`, `{{ .Token }}`, `{{ .ConfirmationURL }}`), mã hóa URL đúng chuẩn cho `redirect_to`, cắt gọn và che thông tin cấu hình khi máy chủ gửi mail trả lỗi.
- **Triển khai trực tiếp qua `supabase_mcp`:** Edge Function `send-auth-email` hoạt động không cần thư viện ngoài, tương thích cả Deno Edge Runtime lẫn Node test runner chuẩn Web API.

---

## English {#english}

Comparison between **`167a3bf` (`origin/main`)** and **`feat/supabase-mcp-send-email-hook`**, adding the zero-dependency [send-auth-email](../../supabase/functions/send-auth-email/index.ts) Supabase Edge Function deployable via `supabase_mcp` to deliver WattFlow authentication emails through Resend's free tier (`3,000` emails/month, custom domain `wattflow.duypham.me`). Because zero React UI, CSS, or existing `supabase/templates/*.html` outputs changed, UI Before/After screenshot capture is marked `N/A`.

### Summary of Changes

| Area | Before (`167a3bf`) | After (`feat/supabase-mcp-send-email-hook`) | Key Files |
|---|---|---|---|
| Single-source Edge Function templates | [layout.mjs](../../emails/partials/layout.mjs) emitted Go-conditional templates only | Added `lang` mode (`'bilingual-go'`, `'vi'`, `'en'`) and generated [templates.generated.js](../../supabase/functions/send-auth-email/templates.generated.js) from [tokens.json](../../src/design/tokens.json) | [layout.mjs](../../emails/partials/layout.mjs), [build-emails.mjs](../../scripts/build-emails.mjs) |
| Send Email Auth Hook Edge Function | Zero Edge Functions present on the Supabase project | Built [send-auth-email](../../supabase/functions/send-auth-email/index.ts) ([core.js](../../supabase/functions/send-auth-email/core.js), [deno.json](../../supabase/functions/send-auth-email/deno.json)) verifying HTTPS hooks (`verify_jwt: false`), resolving `preferred_lang` (`vi` default, `'en'` opt-in), and sending HTML + plain text via Resend | [index.ts](../../supabase/functions/send-auth-email/index.ts), [core.js](../../supabase/functions/send-auth-email/core.js) |
| Automated tests, audit & CI deploy | CI tested Management API sync only (`test:sync-emails`) | Added 12 mock-HTTP test suites in [test-send-auth-email.mjs](../../scripts/test-send-auth-email.mjs), audited generated Edge templates in [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs), wired into [ci.yml](../../.github/workflows/ci.yml), and added [deploy-send-auth-email.yml](../../.github/workflows/deploy-send-auth-email.yml) | [test-send-auth-email.mjs](../../scripts/test-send-auth-email.mjs), [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs), [deploy-send-auth-email.yml](../../.github/workflows/deploy-send-auth-email.yml) |
| Setup guide | [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) documented Dashboard paste, CI sync, and Custom SMTP | Added Option C covering `supabase_mcp` deployment and Send Email Auth Hook setup with Resend | [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) |

### Visual Scope (Before vs. After)

- **UI Screenshot Comparison (`N/A`):** Zero components, CSS rules, or `supabase/templates/*.html` files changed. Email rendering matches the visual captures verified in [2026-12-06-design-system-email-templates.md](./2026-12-06-design-system-email-templates.md).
- **Activation Note:** Live delivery through Resend activates once DNS records are verified on Resend and the Send Email Auth Hook in Supabase Dashboard points to the deployed endpoint URL.

### Under-the-Hood Notes

- **Web-Standard HMAC Verification:** [core.js](../../supabase/functions/send-auth-email/core.js) verifies Standard Webhooks (`webhook-id`, `webhook-timestamp` within `300s`, `v1` HMAC-SHA256 signatures) using constant-time byte comparison and supports pipe-delimited multi-entry verification during updates.
- **Reversed `email_change` Field Handling:** When Secure Email Change sends dual confirmations, the handler sends `token` + `token_hash_new` to `user.email` and `token_new` + `token_hash` to `user.new_email`, giving each Resend POST its own `Idempotency-Key` (`${webhookId}-0` and `${webhookId}-1`).
- **XSS Escaping & Error Redaction:** Escapes injected fields before HTML substitution, URL-encodes `redirect_to` parameters, and redacts sensitive runtime values from upstream HTTP error snippets.
- **Zero-Dependency Portability:** Runs cleanly on both Deno Edge Runtime and native Node test suites via `crypto.subtle` and Web `fetch`.
