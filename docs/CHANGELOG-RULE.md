# Quy chuẩn Before & After Changelog (Song ngữ VI | EN)

[Tiếng Việt](#quy-chuan-tieng-viet) | [English Standard](#english-standard) | [CHANGELOG Index](../CHANGELOG.md)

---

## Quy chuẩn tiếng Việt {#quy-chuan-tieng-viet}

Quy tắc bắt buộc đối với mọi lần nâng cấp tính năng, chỉnh UI/UX, đổi câu chữ hoặc refactor mã nguồn trong `wattflow` (Duy, 2026-12-06):

1. **Khi nào phải tạo:** Mọi PR sửa UI, UX, nội dung song ngữ, tính năng người dùng hoặc refactor kiến trúc/logic đều phải kèm bản ghi Before & After trước khi mở PR vào `main`.
2. **Vị trí lưu trữ:**
   - Tài liệu chi tiết từng đợt: `docs/changelog/YYYY-MM-DD-<slug>.md`
   - Ảnh đối chiếu Before & After: `docs/changelog/assets/YYYY-MM-DD/ba-<NN>-<man-hinh>.png`
   - Mục lục gốc toàn dự án: [CHANGELOG.md](../CHANGELOG.md)
3. **Chuẩn chụp ảnh Before vs. After (khi thay đổi UI/UX/Copy):**
   - Build bản trước (`origin/main`) và bản mới trên hai worktree tách biệt trong `/tmp` với **cùng một bộ dữ liệu mẫu** (trạng thái khách hàng, cân nặng, FTP, buổi tập khớp nhau hoàn toàn).
   - Chụp khung di động chuẩn iPhone (`390px` rộng, `@2x`), zero `console.error` / `pageerror`, và kiểm định trực quan toàn bộ ảnh trước khi commit để bảo đảm không có khung trống hay chữ bị cắt bất thường.
4. **Cấu trúc bắt buộc (đủ cả Tiếng Việt và English):**
   - Bảng tóm tắt nhanh theo từng nhóm thay đổi (hệ thống thị giác, câu chữ, tính năng, logic nền, số tệp và số dòng).
   - Đối chiếu từng màn hình kèm ảnh ghép `BEFORE` (trái) và `AFTER` (phải), mô tả cụ thể từng điểm đổi nhìn thấy được và ghi chú thẳng mọi giới hạn khung chụp (nếu có).
   - Mục thay đổi nền giải thích những cải tiến về lưu trữ, đồng bộ, hiệu năng CSS, kiểm tra tự động hoặc động cơ tính lịch không hiện trực tiếp trên 1 ảnh tĩnh.
5. **Vệ sinh câu chữ:** Áp dụng `anti-ai-writing` (`A1–A5`) cho cả hai ngôn ngữ, vượt qua `npm run audit`, không dùng dấu gạch ngang dài (`em-dash`) trong văn xuôi và không ghi thông tin nhạy cảm hay khoá bí mật.

---

## English Standard {#english-standard}

Mandatory standard for every feature update, UI/UX polish, copy revision, or code refactor in `wattflow` (Duy, 2026-12-06):

1. **Trigger:** Any PR modifying UI, UX, bilingual copy, user-facing features, or architecture/logic MUST include a complete bilingual (`VI | EN`) Before-and-After changelog before shipping to `main`.
2. **Required Paths:**
   - Detailed update record: `docs/changelog/YYYY-MM-DD-<slug>.md`
   - Visual comparison assets: `docs/changelog/assets/YYYY-MM-DD/ba-<NN>-<screen>.png`
   - Root project index: [CHANGELOG.md](../CHANGELOG.md)
3. **Before vs. After Capture Protocol (for UI/UX or copy updates):**
   - Build the pre-change baseline (`origin/main`) and post-change branch inside isolated `/tmp` worktrees seeded with **identical fixture data**.
   - Capture on a `390px` mobile iPhone viewport at `2x` pixel ratio with zero console/page errors, then visually inspect every composite image before committing.
4. **Required Bilingual Structure (`Tiếng Việt` + `English`):**
   - Summary table grouped by visual system, copywriting, new features, UX fixes, and under-the-hood reliability changes.
   - Screen-by-screen Before vs. After breakdown paired with composite images, factual pixel-visible deltas, and honest disclosure of any remaining scroll-fold or copy caveats.
   - Under-the-hood engineering notes covering state hydration, guards, CSS cascade/motion behavior, and automated audit checks.
5. **Copy & Safety Hygiene:** Write clean prose in both languages (no LLM clichés, no prose em-dashes), keep `npm run audit` green, and never reference secret keys or credentials.

Ví dụ đầu tiên / Reference example: [2026-12-06: Anti-AI UI/Writing & Cycling UX Polish](./changelog/2026-12-06-anti-ai-ui-writing-ux-polish.md).
