# 2026-12-06: Trang Chính Sách Bảo Mật, Điều Khoản & Bộ Mẫu Đăng Ký Garmin/Wahoo

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`2f6d7b0` (`origin/main`, Trước nâng cấp)** và **`feat/privacy-terms-portal-kit` (Sau nâng cấp)** trên khung di động `390×844 @ 2x`. Đợt bổ sung này đáp ứng điều kiện URL pháp lý công khai mà `Garmin Connect Developer Program (Starter)` và `Wahoo Developer Portal` yêu cầu (`https://wattflow.duypham.me/privacy` và `/terms`), gắn chân trang pháp lý ngay trên `AuthScreen`, đồng thời cung cấp bộ nội dung sao chép sẵn để nộp hồ sơ ngoài.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`origin/main`) | Sau (`feat/privacy-terms-portal-kit`) | Tệp chính |
|---|---|---|---|
| Trang pháp lý tĩnh (`/privacy`, `/terms`) | Chưa có trang Chính sách bảo mật và Điều khoản sử dụng công khai (`vercel.json` dồn mọi route về SPA) | Tạo 2 trang HTML tĩnh độc lập không CDN theo bảng màu Carbon Graphite, hỗ trợ kiểm duyệt viên Garmin/Wahoo và tóm tắt tiếng Việt | [privacy.html](../../public/privacy.html), [terms.html](../../public/terms.html) |
| Định tuyến Vercel & bỏ qua Workbox PWA | Mọi đường dẫn ngoài `/api/*` đi vào `index.html` và cache điều hướng Workbox | Định tuyến `/privacy` -> `/privacy.html`, `/terms` -> `/terms.html` và loại khỏi fallback điều hướng Workbox để crawler đọc thẳng HTTP `200` | [vercel.json](../../vercel.json), [vite.config.ts](../../vite.config.ts) |
| Chân trang pháp lý trên màn hình đăng nhập | `AuthScreen` kết thúc sau nút khách và ghi chú lưu cục bộ | Bổ sung hàng chân trang `Chính sách bảo mật` · `Điều khoản sử dụng` (`min-h-[44px]`) hỗ trợ `VI/EN` | [AuthScreen.tsx](../../src/components/AuthScreen.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| Bộ mẫu hồ sơ Garmin / Wahoo / Intervals | Chưa tập hợp mô tả tiếng Anh chuẩn và bảng URL đối chiếu cho cổng ngoài | Đóng gói đầy đủ URL Callback, Webhook, Scopes và đoạn mô tả phân lập dữ liệu chuẩn xác cho `#41` | [PORTAL-APPLICATION-KIT.md](../../docs/PORTAL-APPLICATION-KIT.md) |

### Đối chiếu từng màn hình

#### 1. Màn hình Đăng nhập: Chân trang `Chính sách bảo mật` & `Điều khoản sử dụng` (`AuthScreen`)

![Before vs After AuthScreen Legal Footer](./assets/2026-12-06-privacy-portal-kit/ba-01-auth-legal-footer.png)

- **Bổ sung liên kết pháp lý chuẩn Google/Garmin/Wahoo ngay màn hình vào app**: Bản trước kết thúc ngay dưới dòng *`Dữ liệu lưu ngay trên máy này và chạy mượt khi mất mạng.`*. Bản mới đặt một `<footer>` có vạch chia mỏng `1px` bên dưới khung chính với hai nút chạm tối thiểu `44px` là `Chính sách bảo mật` (`/privacy`) và `Điều khoản sử dụng` (`/terms`), căn giữa một hàng cân đối không đè lên ghi chú bên trên.

#### 2. Trang `/privacy`: Chính sách bảo mật chuẩn kiểm duyệt viên ngoài (`privacy.html`)

![After Privacy Policy Full Page](./assets/2026-12-06-privacy-portal-kit/after-02-privacy-page.png)

- **Đáp ứng đủ yêu cầu công khai cho Garmin Connect, Wahoo Cloud, Intervals.icu & Strava**: Đầu trang giữ gọn `WattFlow` cùng dải điều hướng một hàng (`Tiếng Việt`, `Terms`, `Open App`) không rớt dòng trên chiều rộng `390px`. Nội dung gồm 6 mục rõ ràng: phạm vi ứng dụng, dữ liệu thu thập theo từng nền tảng (`Activity/Health/Training API`, `Wahoo`, `Intervals.icu`, `Strava 7 ngày`), cam kết không bán hay huấn luyện AI ngoài (`Strict Non-Sharing Commitment`), bảo mật RLS + mã hoá máy chủ, hướng dẫn ngắt kết nối/xoá dữ liệu (`duypham9895@gmail.com`), và tóm tắt Tiếng Việt.

### Cải tiến nền (Định tuyến HTTP 200 cho bot & Bền vững PWA)

- **Chống SPA/Service Worker nuốt route pháp lý ([vercel.json](../../vercel.json), [vite.config.ts](../../vite.config.ts))**: Các cổng kiểm duyệt như Garmin Developer Portal hay Wahoo gửi crawler HTTP thuần tới `https://wattflow.duypham.me/privacy` thay vì chạy React. Tách `/privacy` và `/terms` thành tệp tĩnh trong `public/` kết hợp loại trừ hai đường dẫn này khỏi `navigateFallbackDenylist` và rewrite SPA bảo đảm cả crawler lẫn trình duyệt cài PWA đều nhận thẳng nội dung HTML chuẩn HTTP `200`.

---

## English {#english}

Visual and functional comparison between **`2f6d7b0` (`origin/main`, Before)** and **`feat/privacy-terms-portal-kit` (After)** captured on a `390×844 @ 2x` mobile viewport. This release unblocks the public Privacy Policy and Terms prerequisite required by `Garmin Connect Developer Program (Starter)` and `Wahoo Developer Portal`, exposes legal links on the public `AuthScreen` footer, and adds a copy-paste developer portal submission kit.

### Executive Summary

| Area | Before (`2f6d7b0`) | After (`feat/privacy-terms-portal-kit`) | Key Files |
|---|---|---|---|
| Public Legal Pages (`/privacy`, `/terms`) | No public Privacy Policy or Terms of Use pages (all non-API routes fell back to SPA `index.html`) | Added two dependency-free Carbon Graphite HTML pages with reviewer-ready English policy terms and a Vietnamese summary | [privacy.html](../../public/privacy.html), [terms.html](../../public/terms.html) |
| Vercel Routing & PWA Workbox Exclusion | Non-API requests routed to SPA `index.html` and matched Service Worker navigation fallback | Mapped `/privacy` and `/terms` directly to static HTML files and excluded both from Workbox fallback & precache | [vercel.json](../../vercel.json), [vite.config.ts](../../vite.config.ts) |
| Public Landing Footer (`AuthScreen`) | `AuthScreen` ended directly beneath the guest-mode note | Added a crisp single-row `Privacy Policy` · `Terms of Use` footer (`min-h-[44px]`) localized in `VI/EN` | [AuthScreen.tsx](../../src/components/AuthScreen.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| Developer Portal Submission Kit | Callback/webhook URLs and portal copy scattered across setup notes | Consolidated exact Garmin `Starter`, Wahoo Sandbox/Production, and Intervals.icu OAuth application copy | [PORTAL-APPLICATION-KIT.md](../../docs/PORTAL-APPLICATION-KIT.md) |

### Screen-by-Screen Changes

1. **`AuthScreen` Legal Footer** ([ba-01-auth-legal-footer.png](./assets/2026-12-06-privacy-portal-kit/ba-01-auth-legal-footer.png)): Appends a balanced `<footer>` divider and centered `Privacy Policy` (`/privacy`) + `Terms of Use` (`/terms`) links (`min-h-[44px]`) cleanly spaced beneath the guest-mode note without overlap.
2. **Standalone `/privacy` Page** ([after-02-privacy-page.png](./assets/2026-12-06-privacy-portal-kit/after-02-privacy-page.png)): Keeps the `WattFlow` header brand and `Tiếng Việt · Terms · Open App` navigation on a single row at `390px` width, presenting Sections 1–6 (Garmin/Wahoo/Intervals/Strava scopes, RLS isolation & `AES-256-GCM` server storage, non-sharing/non-AI-training card, instant Settings disconnect + 7-business-day email deletion at `duypham9895@gmail.com`, and Vietnamese summary).

### Under-the-Hood Engineering & Reliability

- **Bot-Friendly Static Serving & Service Worker Bypass ([vercel.json](../../vercel.json), [vite.config.ts](../../vite.config.ts))**: External reviewers and automated domain verifiers inspect `/privacy` and `/terms` without JavaScript execution; dedicated static rewrites and Workbox `navigateFallbackDenylist` entries prevent the PWA shell from intercepting legal routes on both fresh crawls and installed clients.
