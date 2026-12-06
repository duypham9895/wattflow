# 2026-12-06 (`fix/email-sender-logo-assets`): Tài sản Logo Người Gửi Email, Favicon Đa Độ Phân Giải & BIMI / Email Sender Logo Assets, Multi-Size Favicons & BIMI

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu bản gốc **`d90b53a` (`origin/main`)** và nhánh **`fix/email-sender-logo-assets`**, xử lý nguyên nhân tên miền phụ `wattflow.duypham.me` làm trình duyệt thư (Spark Mail) rơi về favicon xanh của `duypham.me` bằng cách bổ sung trọn bộ `favicon.ico` đa độ phân giải, PNG favicon `32/48/96`, biểu trưng BIMI `SVG Tiny 1.2 PS`, ảnh đại diện `512x512`, thẻ OpenGraph và chặn rewrite SPA lên tệp tĩnh. Đợt này không thay đổi thành phần React hay CSS giao diện nên mục chụp ảnh UI không áp dụng (`N/A`).

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhóm thay đổi

| Hạng mục | Trước (`d90b53a`) | Sau (`fix/email-sender-logo-assets`) | Tệp chính |
|---|---|---|---|
| Favicon & phản hồi `GET /favicon.ico` | Chưa có [favicon.ico](../../public/favicon.ico); yêu cầu tới `/favicon.ico` bị rewrite trả `HTTP 200 text/html` (`index.html`), Google/DuckDuckGo favicon trả `404` | Có [favicon.ico](../../public/favicon.ico) gộp 3 khung `16/32/48px` cùng `favicon-32x32.png`, `favicon-48x48.png`, `favicon-96x96.png` | [public/favicon.ico](../../public/favicon.ico), [index.html](../../index.html), [privacy.html](../../public/privacy.html), [terms.html](../../public/terms.html) |
| Logo BIMI & ảnh đại diện `512x512` | Chỉ có `wattflow-mark-96.png` dùng bên trong thân email | Bổ sung `wattflow-bimi.svg` chuẩn `SVG Tiny 1.2 PS` nền `#0C0D0F` và `wattflow-avatar-512.png` an toàn khi cắt tròn | [wattflow-bimi.svg](../../public/email/wattflow-bimi.svg), [wattflow-avatar-512.png](../../public/email/wattflow-avatar-512.png) |
| Cấu hình tĩnh Vercel & Workbox | Catch-all [vercel.json](../../vercel.json) chỉ trừ `/api/`, `/privacy`, `/terms`; [vite.config.ts](../../vite.config.ts) chỉ liệt kê `apple-touch-icon.png` | Trừ toàn bộ `/email/**`, `favicon*`, `pwa-*.png`, `manifest.webmanifest`, `sw.js` khỏi rewrite SPA; thêm header CORS + Cache cho `/email/**` và cập nhật `includeAssets` + `navigateFallbackDenylist` | [vercel.json](../../vercel.json), [vite.config.ts](../../vite.config.ts) |
| Kiểm tra tự động & hướng dẫn DNS/Gravatar | [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) mới kiểm tra `wattflow-mark-96.png`; [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) chưa có bước DMARC/BIMI/Gravatar | Kiểm tra thêm mã header `.ico`, các PNG favicon, quy chuẩn `SVG Tiny 1.2 PS` và thẻ `<head>` trong [index.html](../../index.html); bổ sung Bước 4 hướng dẫn DNS, Gravatar và cách xoá cache Spark | [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs), [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) |

### Phạm vi giao diện (Before vs. After)

- **Chụp ảnh UI (`N/A`):** Không sửa mã nguồn `src/` hay bố cục trang web.
- **Đối chiếu phản hồi máy chủ tĩnh:** Trước đây `GET https://wattflow.duypham.me/favicon.ico` trả về HTML của ứng dụng React (`index.html`) do luật catch-all trong [vercel.json](../../vercel.json). Sau khi cập nhật, toàn bộ `.ico`, `.png`, `wattflow-bimi.svg` và `wattflow-avatar-512.png` trả đúng `MIME` ảnh/SVG chuẩn kèm header `Access-Control-Allow-Origin: *` cho thư mục `/email/`.
- **Ghi chú bước DNS ngoài repo:** Hồ sơ TXT `_dmarc.wattflow.duypham.me` và `default._bimi.wattflow.duypham.me` cùng cấu hình Gravatar cho `noreply@wattflow.duypham.me` nằm trên tầng DNS Cloudflare và dịch vụ bên thứ ba (đã ghi rõ trong Bước 4 của [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md)).

### Thay đổi nền (tệp tĩnh, định tuyến & kiểm định)

- **Chuẩn hoá `SVG Tiny 1.2 PS` cho BIMI:** Tệp `wattflow-bimi.svg` giữ kích thước gọn nhẹ (`< 32 KB`), khai báo `version="1.2"`, `baseProfile="tiny-ps"`, `<title>WattFlow</title>`, nền liền `#0C0D0F` không bo góc để tương thích hoàn toàn khi hộp thư cắt khung tròn, loại bỏ hoàn toàn `<style>`, `<script>` và thuộc tính `x`/`y` trên thẻ `<svg>`.
- **Định tuyến tĩnh an toàn trước SPA:** Loại trừ các đường dẫn icon, manifest, Service Worker và `/email/**` khỏi luật rewrite `/index.html` trong [vercel.json](../../vercel.json) và `navigateFallbackDenylist` của [vite.config.ts](../../vite.config.ts).
- **Mở rộng cổng kiểm tra CI:** [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) xác thực trực tiếp magic bytes của `.ico` (`00 00 01 00`) và mọi PNG (`89 50 4E 47`), kiểm tra quy chuẩn BIMI và đối chiếu thẻ `og:image` trong [index.html](../../index.html).

---

## English {#english}

Comparison between **`d90b53a` (`origin/main`)** and **`fix/email-sender-logo-assets`**, resolving why mail clients such as Spark Mail fell back to the cobalt `duypham.me` favicon on `WattFlow <noreply@wattflow.duypham.me>` emails by shipping a multi-resolution `favicon.ico`, PNG favicons (`32/48/96`), a strict `SVG Tiny 1.2 PS` BIMI logo, a `512x512` sender avatar, OpenGraph tags, and SPA rewrite exclusions. Because zero React UI components or styles changed, UI screenshot capture is marked `N/A`.

### Summary of Changes

| Area | Before (`d90b53a`) | After (`fix/email-sender-logo-assets`) | Key Files |
|---|---|---|---|
| Favicons & `GET /favicon.ico` response | Missing [favicon.ico](../../public/favicon.ico); `/favicon.ico` hit the SPA catch-all (`200 text/html`), while Google/DuckDuckGo favicon lookups returned `404` | Added 3-frame `16/32/48px` [favicon.ico](../../public/favicon.ico) plus `32x32`, `48x48`, and `96x96` PNG links across app and legal pages | [public/favicon.ico](../../public/favicon.ico), [index.html](../../index.html), [privacy.html](../../public/privacy.html), [terms.html](../../public/terms.html) |
| BIMI vector & `512x512` avatar | Only `wattflow-mark-96.png` existed for email body headers | Added `SVG Tiny 1.2 PS` compliant `wattflow-bimi.svg` (solid `#0C0D0F`) and `wattflow-avatar-512.png` safe for circular crop | [wattflow-bimi.svg](../../public/email/wattflow-bimi.svg), [wattflow-avatar-512.png](../../public/email/wattflow-avatar-512.png) |
| Vercel & Workbox routing | Catch-all in [vercel.json](../../vercel.json) only excluded `/api/`, `/privacy`, `/terms`; [vite.config.ts](../../vite.config.ts) listed `apple-touch-icon.png` only | Excluded `/email/**`, `favicon*`, `pwa-*.png`, `manifest.webmanifest`, and `sw.js` from SPA rewrites; added `/email/` CORS + Cache headers and updated `includeAssets` + `navigateFallbackDenylist` | [vercel.json](../../vercel.json), [vite.config.ts](../../vite.config.ts) |
| Automated audits & DNS/Gravatar docs | [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) checked `wattflow-mark-96.png` only; [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) omitted BIMI/Gravatar steps | Added ICO/PNG magic-byte checks, `SVG Tiny 1.2 PS` assertions, and `index.html` head checks; added Step 4 covering DNS DMARC/BIMI, Gravatar, and Spark cache refresh | [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs), [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) |

### Visual Scope (Before vs. After)

- **UI Screenshot Comparison (`N/A`):** Zero components or CSS rules changed inside `src/`.
- **Static Asset & HTTP Response Delta:** Previously `GET https://wattflow.duypham.me/favicon.ico` fell into the catch-all rewrite in [vercel.json](../../vercel.json) and served `index.html`. With the updated exclusions and generated files, all `.ico`, `.png`, `wattflow-bimi.svg`, and `wattflow-avatar-512.png` URLs serve image/SVG MIME types directly, with `Access-Control-Allow-Origin: *` on `/email/*`.
- **External DNS Note:** Publishing `_dmarc.wattflow.duypham.me` and `default._bimi.wattflow.duypham.me` TXT records plus registering `noreply@wattflow.duypham.me` on Gravatar remain external DNS/provider actions documented in Step 4 of [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md).

### Under-the-Hood Notes

- **Strict `SVG Tiny 1.2 PS` BIMI Compliance:** `wattflow-bimi.svg` stays well under `32 KB`, declares `version="1.2"` and `baseProfile="tiny-ps"`, includes `<title>WattFlow</title>`, uses an unrounded solid `#0C0D0F` background for circular avatar crops, and omits `<style>`, `<script>`, and root `x`/`y` attributes.
- **Static Bypass Before SPA Fallback:** Explicit negative lookahead exclusions in [vercel.json](../../vercel.json) and `navigateFallbackDenylist` in [vite.config.ts](../../vite.config.ts) ensure icon and `/email/**` requests never resolve to `/index.html`.
- **CI Asset Guards:** [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) validates `.ico` (`00 00 01 00`) and PNG (`89 50 4E 47`) headers, enforces BIMI SVG rules, and verifies favicon/OG links in [index.html](../../index.html).
