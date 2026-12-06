# 2026-12-06 (`feat/ci-sync-supabase-emails`): Tự động đồng bộ 6 mẫu email Supabase qua CI/CD / Automated Supabase Auth Email Template Sync in CI/CD

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu bản gốc **`44e37fd` (`origin/main`)** và nhánh **`feat/ci-sync-supabase-emails`** trên **8 tệp (4 sửa, 4 thêm mới)**, bổ sung kịch bản đồng bộ tất định [sync-supabase-emails.mjs](../../scripts/sync-supabase-emails.mjs), bộ kiểm thử máy chủ giả lập [test-sync-supabase-emails.mjs](../../scripts/test-sync-supabase-emails.mjs) và quy trình GitHub Actions [sync-supabase-emails.yml](../../.github/workflows/sync-supabase-emails.yml) để đẩy tự động 6 mẫu thư + 6 tiêu đề song ngữ lên Supabase mỗi khi gộp vào `main`. Đợt này không thay đổi mã nguồn giao diện web, CSS hay HTML nội dung thư nên phần chụp ảnh Before/After UI không áp dụng (`N/A`).

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm thay đổi

| Hạng mục | Trước (`44e37fd`) | Sau (`feat/ci-sync-supabase-emails`) | Tệp chính |
|---|---|---|---|
| Đồng bộ mẫu email lên Supabase | `ci.yml` chỉ chạy `audit`, `typecheck`, `build`; 6 mẫu thư trong `supabase/templates/` phải tự sao chép thủ công lên Supabase Dashboard | Thêm [sync-supabase-emails.yml](../../.github/workflows/sync-supabase-emails.yml) tự kích hoạt khi nhánh `main` cập nhật `supabase/templates/**`, `supabase/config.toml`, `scripts/build-emails.mjs`, `scripts/sync-supabase-emails.mjs` hoặc `emails/**`, kèm kích hoạt tay `workflow_dispatch` (`dry_run`) | [sync-supabase-emails.yml](../../.github/workflows/sync-supabase-emails.yml), [sync-supabase-emails.mjs](../../scripts/sync-supabase-emails.mjs) |
| An toàn trường Auth khi đồng bộ | [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) hướng dẫn `supabase config push` dù `supabase/config.toml` chỉ khai báo `site_url` và 6 mẫu thư | Đổi Option B sang luồng CI/CD + `PATCH /v1/projects/{ref}/config/auth` khoá cứng danh sách 12 trường email (`mailer_subjects_*`, `mailer_templates_*_content`), giữ nguyên toàn bộ OAuth và redirect URL đang chạy | [sync-supabase-emails.mjs](../../scripts/sync-supabase-emails.mjs), [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) |
| Lệnh npm & kiểm tra PR trong CI | Chưa có lệnh npm đồng bộ hay bộ test riêng cho tác vụ Management API | Thêm `sync:emails`, `sync:emails:dry`, `test:sync-emails` vào [package.json](../../package.json) và tích hợp `npm run test:sync-emails` vào [ci.yml](../../.github/workflows/ci.yml) | [package.json](../../package.json), [ci.yml](../../.github/workflows/ci.yml), [test-sync-supabase-emails.mjs](../../scripts/test-sync-supabase-emails.mjs) |

### Phạm vi giao diện (Before vs. After)

- **Chụp ảnh UI (`N/A`):** Không có thay đổi nào ở `src/`, CSS hay bố cục HTML trong `supabase/templates/*.html`, nên toàn bộ màn hình ứng dụng và giao diện mẫu thư WattFlow giữ nguyên như ảnh đối chiếu tại [2026-12-06-design-system-email-templates.md](./2026-12-06-design-system-email-templates.md).
- **Ghi chú vận hành:** Khi hộp thư hệ thống Supabase chạy ở chế độ mặc định chưa bật Custom SMTP, một số dự án Free mới có thể yêu cầu hoàn tất Custom SMTP trước khi cho phép lưu mẫu thư qua Management API (xem Step 2 tại [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md)).

### Thay đổi nền (kiến trúc & độ tin cậy)

- **Kiểm tra lệch cấu hình không dư thừa (`--check-live` & no-op):** [sync-supabase-emails.mjs](../../scripts/sync-supabase-emails.mjs) gọi `GET /v1/projects/{ref}/config/auth` đối chiếu đủ 12 trường trước khi ghi; nếu máy chủ đã khớp từng byte với repo, kịch bản dừng sạch với mã `0` mà không gửi `PATCH`.
- **Đối chiếu lại sau khi ghi (`Post-PATCH GET verification`):** Ngay sau khi `PATCH` trả về `2xx`, kịch bản đọc lại `GET` để xác nhận đủ 12 trường đã lưu nguyên vẹn trên máy chủ, chặn lỗi máy chủ bỏ qua ngầm một trường.
- **Rào an toàn tệp & nhật ký:** Kiểm tra đường dẫn đọc mẫu nằm gọn trong thư mục gốc repo, giới hạn dung lượng `< 25.000` byte, xác minh các biến Go template bắt buộc (`{{ .ConfirmationURL }}`, `{{ .Token }}`, `{{ .NewEmail }}`), cắt ngắn phản hồi lỗi và ẩn giá trị nhạy cảm trước khi xuất log.
- **Bộ kiểm thử giả lập (`test-sync-supabase-emails.mjs`):** Dùng `node:http` chạy 8 nhóm kiểm thử độc lập trên cổng nội bộ (đóng gói 12 trường từ `config.toml`, `--dry-run`, đồng bộ đầy đủ và giữ nguyên `site_url`/`uri_allow_list`/`external_google_enabled`, chế độ no-op, chế độ `--check-live`, chặn `PATCH 200` ghi thiếu, ẩn giá trị khi API trả lỗi `403` và từ chối chạy khi thiếu cấu hình).

---

## English {#english}

Summary comparing **`44e37fd` (`origin/main`)** against **`feat/ci-sync-supabase-emails`** across **8 files (4 modified, 4 added)**, adding the deterministic [sync-supabase-emails.mjs](../../scripts/sync-supabase-emails.mjs) CLI, mock HTTP test suite [test-sync-supabase-emails.mjs](../../scripts/test-sync-supabase-emails.mjs), and GitHub Actions workflow [sync-supabase-emails.yml](../../.github/workflows/sync-supabase-emails.yml) to publish all 6 bilingual Auth email templates and subjects to Supabase automatically on pushes to `main`. Because no web UI, CSS, or email template markup changed, UI Before/After screenshot capture is marked `N/A`.

### Summary of Changes

| Area | Before (`44e37fd`) | After (`feat/ci-sync-supabase-emails`) | Key Files |
|---|---|---|---|
| Supabase Email CI/CD Automation | `ci.yml` ran `audit`, `typecheck`, and `build` only; updating hosted Supabase email templates required copying HTML files manually | Added [sync-supabase-emails.yml](../../.github/workflows/sync-supabase-emails.yml) triggered on `main` pushes touching `supabase/templates/**`, `supabase/config.toml`, `scripts/build-emails.mjs`, `scripts/sync-supabase-emails.mjs`, or `emails/**`, plus manual `workflow_dispatch` with `dry_run` | [sync-supabase-emails.yml](../../.github/workflows/sync-supabase-emails.yml), [sync-supabase-emails.mjs](../../scripts/sync-supabase-emails.mjs) |
| Scoped Auth Update Guard | [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) pointed to `supabase config push` against a partial `supabase/config.toml` missing redirect URLs and OAuth flags | Replaced Option B with automated CI/CD `PATCH /v1/projects/{ref}/config/auth` strictly scoped to the 12 allowlisted email fields (`mailer_subjects_*`, `mailer_templates_*_content`), leaving redirect URLs and OAuth providers untouched | [sync-supabase-emails.mjs](../../scripts/sync-supabase-emails.mjs), [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) |
| NPM Scripts & PR Test Coverage | No npm scripts or test suite covered Management API email synchronization | Added `sync:emails`, `sync:emails:dry`, and `test:sync-emails` in [package.json](../../package.json) and wired `npm run test:sync-emails` into [ci.yml](../../.github/workflows/ci.yml) | [package.json](../../package.json), [ci.yml](../../.github/workflows/ci.yml), [test-sync-supabase-emails.mjs](../../scripts/test-sync-supabase-emails.mjs) |

### Visual Scope (Before vs. After)

- **UI Screenshot Comparison (`N/A`):** Zero React components, CSS rules, or generated `supabase/templates/*.html` outputs changed in this branch. Refer to [2026-12-06-design-system-email-templates.md](./2026-12-06-design-system-email-templates.md) for the email visual captures.
- **Hosted Project Caveat:** On newer Free-tier Supabase projects still using the built-in shared mailer, Supabase may require Custom SMTP before accepting email template updates via the Management API (covered in Step 2 of [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md)).

### Under-the-Hood Notes

- **Idempotent Diffing & Drift Detection (`--check-live`):** Fetches live `/v1/projects/{ref}/config/auth` settings via `GET` before writing; skips `PATCH` when all 12 fields match byte-for-byte, and provides `--check-live` to fail fast on drift without writing.
- **Post-Write Read-Back Verification:** Performs a second `GET` immediately after `PATCH` returns HTTP `2xx` to assert strict equality on all 12 fields, catching silent partial updates.
- **Strict Validation & Log Sanitization:** Enforces project-root containment on `content_path`, `< 25000` byte template caps, required Go variables (`{{ .ConfirmationURL }}`, `{{ .Token }}`, `{{ .NewEmail }}`), truncated HTTP error snippets, and log redaction.
- **Isolated Mock HTTP Test Suite ([test-sync-supabase-emails.mjs](../../scripts/test-sync-supabase-emails.mjs)):** Runs 8 deterministic checks against a local `node:http` server covering TOML payload validation, `--dry-run`, drift `PATCH` isolation (preserving `site_url`, `uri_allow_list`, and `external_google_enabled`), idempotent no-op, `--check-live` (pass/fail), silent `PATCH` ignore detection, `HTTP 403` error sanitization, and missing env rejection.
