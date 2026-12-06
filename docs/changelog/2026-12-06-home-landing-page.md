# 2026-12-06: Trang Giới Thiệu Công Khai (`/` & `/home`) & Tách Khởi Động MPA (`/app` · `/today`)

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`bc78b2e` (`origin/main`, Trước nâng cấp)** và **`feat/home-landing-page` (Sau nâng cấp)** trên khung di động `390×844 @ 2x` và màn hình máy tính `1440×900`. Đợt cập nhật này đưa trang giới thiệu song ngữ (`VI | EN`) đầy đủ công năng lên địa chỉ gốc `/` và `/home` để khách mới lẫn đội ngũ duyệt cổng Garmin Connect / Wahoo nắm rõ WattFlow dành cho ai, giải quyết điểm đau nào, hỗ trợ tính năng gì hôm nay và sắp ra mắt gì tiếp theo, trong khi người đang dùng vẫn vào thẳng `/today`.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`origin/main`) | Sau (`feat/home-landing-page`) | Tệp chính |
|---|---|---|---|
| Trang giới thiệu `/` & `/home` | Người chưa đăng nhập mở `/` gặp thẳng form `AuthScreen`, không có trang giới thiệu công năng | Dựng trang HTML tĩnh không CDN theo bảng màu Carbon Obsidian + Volt (`#D4F34A`), song ngữ `VI \| EN`, phản hồi từ `320px` đến `1440px` | [index.html](../../index.html) |
| Tách điểm vào ứng dụng & chuyển hướng | Mọi đường dẫn ứng dụng đi chung 1 tệp `index.html` | Tách vỏ React sang [app.html](../../app.html) tại `/app` và `/today`; script đồng bộ trong `<head>` chuyển người đã dùng sang `/today` và callback xác thực sang `/app` trước khi vẽ trang | [vite.config.ts](../../vite.config.ts), [vercel.json](../../vercel.json), [App.tsx](../../src/App.tsx), [router.ts](../../src/lib/router.ts) |
| Khu trải nghiệm tương tác | Khách mới chưa thể xem thử khối bài tập hay bảng vùng Watt trước khi đăng nhập | Bổ sung 3 tab xem trước trên Hero (Bài khối ERG, Đổi lịch mưa, Chẩn đoán 5 trục), bộ chọn 5 nhóm người đạp và máy tính 7 vùng Coggan + Sweet Spot khớp MyWhoosh / Zwift / TrainerRoad | [index.html](../../index.html) |
| Trình bày lộ trình & liên kết chéo | Lộ trình phát triển chỉ nằm trong tài liệu nội bộ `docs/`; màn hình đăng nhập và pháp lý trỏ về `/` | Bày rõ các tính năng đang có, phần chờ duyệt Garmin/Wahoo (`M6`) và hạng mục kế tiếp (`D08–D15`); thêm liên kết `Giới thiệu` (`/home`) trên [AuthScreen.tsx](../../src/components/AuthScreen.tsx) và cập nhật `/privacy`, `/terms` | [AuthScreen.tsx](../../src/components/AuthScreen.tsx), [privacy.html](../../public/privacy.html), [terms.html](../../public/terms.html) |
| Kiểm tra tự động bản chữ & HTML | Rà câu chữ trên `src/`, email và bản xem trước hệ thống màu | Bổ sung kiểm tra `index.html` và `app.html` tránh CDN font, dingbat, `100vw`, `transition: all`, dấu gạch ngang dài và từ sáo | [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) |

### Đối chiếu từng màn hình

#### 1. Trang gốc `/` trên di động (`390×844`): Từ form đăng nhập sang trang giới thiệu đầy đủ

![Before vs After Root Landing Page](./assets/2026-12-06-home-landing-page/ba-01-root-landing-vs-auth.png)

- **Chuyển thẳng mặt tiền `/` thành trang giới thiệu sản phẩm rõ ràng**: Bản trước ở trái chỉ hiện khẩu hiệu ngắn và khung đăng nhập trên `AuthScreen`. Bản mới ở phải giữ thanh đầu trang 1 dòng (`WattFlow`, nút chuyển `VI | EN`, nút `Mở app` >= `44px`), tiêu đề lớn dễ đọc, câu tóm tắt gọn dưới 25 từ, nút chính `Bắt đầu tập miễn phí` trỏ sang `/app` và khung xem trước 3 tab tương tác bên dưới.

#### 2. Máy tính 7 vùng Coggan + Sweet Spot trên di động (`390×844`)

![After Mobile Zone Lab Table](./assets/2026-12-06-home-landing-page/after-02-landing-mobile-zones.png)

- **Hiển thị trọn vẹn tên vùng, đường dẫn ứng dụng và dải Watt không tràn ngang**: Trên màn hình `< 640px`, bảng tự ẩn cột đường dẫn riêng và đưa đường dẫn thư mục MyWhoosh / Zwift / TrainerRoad xuống ngay dưới tên vùng (`14px`), đồng thời giữ nguyên cột `% FTP` một dòng và căn thẳng mép phải cột `Công suất` (`W`) cho cả 8 hàng từ `Z1` đến `Z7`.
- **Ghi chú khung chụp**: Để ôm trọn đủ 8 hàng từ `Z1` đến `Z7` trong một khung `390×844`, vị trí cuộn của ảnh này đặt hàng tiêu đề bảng nằm ngay sau thanh đầu trang mờ; toàn bộ dữ liệu vùng tập đều hiển thị đầy đủ và rõ nét.

#### 3. Khung máy tính bàn `1440×900`: Hero trung tâm & Cockpit 2 cột

![After Desktop Hero and Cockpit](./assets/2026-12-06-home-landing-page/after-03-landing-desktop-hero.png)

- **Bố cục không chia 50/50 và giữ thanh điều hướng 1 hàng**: Khung `1440×900` đặt tiêu đề lớn căn giữa phía trên sân khấu Cockpit rộng gồm biểu đồ khối công suất (`Sweet Spot Bậc 3`), bảng pha chi tiết và cột thông số tải (`TSS 74 · IF 0.86`, `MyWhoosh: Sweet Spot · .ZWO / .ERG / .FIT`) hiển thị duy nhất tab đang chọn.

#### 4. Chân trang màn hình đăng nhập (`/app`): Bổ sung liên kết `Giới thiệu` (`/home`)

![Before vs After AuthScreen Footer](./assets/2026-12-06-home-landing-page/ba-04-auth-footer-home-link.png)

- **Luôn có đường quay lại trang giới thiệu**: Dưới khung đăng nhập của `/app`, chân trang tăng từ 2 mục lên 3 mục cân đối (`Giới thiệu`, `Chính sách bảo mật`, `Điều khoản sử dụng`) với vùng chạm tối thiểu `44px`.

### Cải tiến nền (Định tuyến MPA, chống nháy khung hình & giữ phiên Màn hình chính)

- **Chuyển hướng đồng bộ trước khi vẽ (`index.html`)**: Khách đã bật chế độ dùng thử trên máy hoặc từng đăng nhập trên trình duyệt khi mở `/` được chuyển ngay sang `/today` trước khi trang giới thiệu kịp vẽ ra. Người mở từ biểu tượng Màn hình chính iPhone (`standalone`) đi thẳng vào `/today`; các callback xác thực (`?code=`, `#access_token=`, `?error=`) đi thẳng vào `/app`; riêng ai truy cập `/home` luôn ở lại trang giới thiệu để đọc hoặc chia sẻ.
- **Đồng bộ Service Worker & Rewrite (`vite.config.ts`, `vercel.json`, `AuthScreen.tsx`)**: Manifest cài đặt đổi `start_url` sang `/today`, Workbox dùng `navigateFallback: '/app.html'` và loại `/`, `/home`, `/privacy`, `/terms`, `/email/` khỏi fallback để trình duyệt và công cụ kiểm duyệt ngoài đọc đúng từng trang tĩnh HTTP `200`.

---

## English {#english}

Visual and functional comparison between **`bc78b2e` (`origin/main`, Before)** and **`feat/home-landing-page` (After)** captured across `390×844 @ 2x` mobile and `1440×900` desktop viewports. This release turns `/` and `/home` into a full bilingual (`VI | EN`) public product home page explaining what WattFlow does, who it serves, shipped capabilities, and upcoming roadmap milestones, while keeping returning riders flowing straight into `/today`.

### Executive Summary

| Area | Before (`origin/main`) | After (`feat/home-landing-page`) | Key Files |
|---|---|---|---|
| Public Landing (`/` & `/home`) | Unauthenticated visitors at `/` hit `AuthScreen` directly with no product overview | Built a standalone, CDN-free Carbon Obsidian + Volt (`#D4F34A`) HTML landing page (`VI \| EN`, responsive `320px–1440px`) | [index.html](../../index.html) |
| MPA App Split & Routing | Single `index.html` served both root and app shell | Split React shell to [app.html](../../app.html) at `/app` and `/today`; synchronous `<head>` forwarder routes returning riders to `/today` and auth callbacks to `/app` before paint | [vite.config.ts](../../vite.config.ts), [vercel.json](../../vercel.json), [App.tsx](../../src/App.tsx), [router.ts](../../src/lib/router.ts) |
| Interactive Product Previews | No hands-on preview of workout blocks or Coggan zones before sign-in | Added 3-tab Cockpit Preview (ERG blocks, Rainy Day switch, 5-Axis Coach), 5-persona rider selector, and live 7-Zone Coggan + Sweet Spot calculator with MyWhoosh / Zwift / TrainerRoad folders | [index.html](../../index.html) |
| Public Roadmap & Cross-Links | Roadmap lived only in internal docs; auth and legal headers linked to `/` | Published live vs. partner-review (`M6`) vs. upcoming (`D08–D15`) tracks; added `Overview` (`/home`) footer link in [AuthScreen.tsx](../../src/components/AuthScreen.tsx) and updated `/privacy` and `/terms` | [AuthScreen.tsx](../../src/components/AuthScreen.tsx), [privacy.html](../../public/privacy.html), [terms.html](../../public/terms.html) |
| Automated Copy & HTML Audits | Audited `src/`, emails, and design-system preview only | Extended audit rules to check `index.html` and `app.html` against external font CDNs, dingbats, `100vw`, `transition: all`, em-dashes, and AI clichés | [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) |

### Screen-by-Screen Changes

1. **Root `/` Mobile Entry (`390×844`)** ([ba-01-root-landing-vs-auth.png](./assets/2026-12-06-home-landing-page/ba-01-root-landing-vs-auth.png)): Replaces the bare login form at `/` with a single-row sticky header (`WattFlow`, `VI | EN` switch, `>= 44px` action pill), monumental headline, 21-word summary, single Volt CTA linking to `/app`, and the interactive 3-tab Cockpit stage.
2. **Mobile 7-Zone Calculator Table (`390×844`)** ([after-02-landing-mobile-zones.png](./assets/2026-12-06-home-landing-page/after-02-landing-mobile-zones.png)): Below `640px`, moves trainer app folder paths directly beneath each zone name at `14px` while keeping `% FTP` single-line and right-aligning `Watts` across all 8 rows (`Z1`–`Z7`) without horizontal slicing. *Frame note:* scrolled to capture all 8 zone rows inside `844px`, placing the sticky header over the table header row while every data row remains fully legible.
3. **Desktop Hero & 2-Column Cockpit (`1440×900`)** ([after-03-landing-desktop-hero.png](./assets/2026-12-06-home-landing-page/after-03-landing-desktop-hero.png)): Uses a full-width centered hero above the wide interactive Cockpit displaying only the active tab panel alongside planned load (`TSS 74 · IF 0.86`), trainer folder path, and progression notes.
4. **AuthScreen Footer Cross-Link (`/app`)** ([ba-04-auth-footer-home-link.png](./assets/2026-12-06-home-landing-page/ba-04-auth-footer-home-link.png)): Expands the `/app` footer cleanly to three `>= 44px` touch links (`Overview`, `Privacy Policy`, `Terms of Use`) so anyone in the sign-in gate can inspect the landing page at `/home`.

### Under-the-Hood Engineering & Reliability

- **Zero-Flicker Synchronous Forwarding (`index.html`)**: Returning riders (active offline guest mode, cached cloud session metadata, or stored auth token) and iOS/Android `standalone` Home Screen launches redirect before first paint to `/today`, while auth callbacks (`?code=`, `#access_token=`, `?error=`) forward to `/app` preserving query and hash parameters. Navigating explicitly to `/home` bypasses auto-forwarding so signed-in riders can still view or share the landing page.
- **PWA Manifest, Workbox & Vite Middleware (`vite.config.ts`, `vercel.json`)**: Updated `manifest.start_url` to `/today`, set Workbox `navigateFallback` to `/app.html`, excluded `/`, `/home`, `/privacy`, `/terms`, `/api/`, and `/email/` from fallback interception, and mirrored `vercel.json` rewrites inside Vite dev/preview middleware for identical local and production routing.
