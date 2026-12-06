# 2026-12-06: Fix Viền T2 & Audit Toàn Bộ CSS (`fix/css-border-audit`)

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu bản gốc **`origin/main` (`6a6a953`, Trước sửa)** và nhánh **`fix/css-border-audit` (Sau sửa)** trên **12 tệp mã nguồn và kiểm thử CSS**. Toàn bộ ảnh chụp trên khung di động iPhone `390px` (`@2x`) với cùng bộ dữ liệu mẫu (`startDate: 2026-12-07`, không phát sinh lỗi console hay pageerror).

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`6a6a953`) | Sau (`fix/css-border-audit`) | Tệp chính |
|---|---|---|---|
| Hệ thống viền & thẻ bài tập | Thanh 7 ngày dùng `ring-1` vẽ bóng ngoài nên bị vùng `overflow-x-auto` cắt sát mép trái nút `T2 7` và mép phải nút `CN 13`; thẻ bài tập dùng `border-l-[3px]` trên `rounded-2xl` tạo vệt vuốt cong ở góc trên/dưới | Thay bằng `border` 1px nằm gọn trong border-box kèm đệm `-mx-1 px-1 py-1 scroll-px-1` đủ chỗ cho `:focus-visible`; thẻ bài tập dùng `border` 4 cạnh và thanh màu dọc `3px` căn thẳng bên trong (`inset-y-4`) | [TodayTab.tsx](../../src/components/TodayTab.tsx) |
| Kiến trúc CSS & Cascade (`Tailwind v4`) | Rule `html`, `body`, `input`, `select`, `textarea` và helper đứng ngoài `@layer`, đè lên `.sr-only` (viền thừa ở input ẩn), làm checkbox bo tròn `12px`, dùng `width: min(calc(100vw - 2rem), 26rem)` và `body { font-size: 15px }` cứng | Bọc chuẩn 3 tầng `@layer base`, `@layer utilities`, `@layer components`; loại bỏ `100vw`; đổi `body` sang `1rem` theo OS text-scale; tách `input[type="checkbox\|file\|radio\|range"]`; giữ `:focus-visible`, `@media (hover: hover)`, `forced-colors` và `prefers-reduced-motion` ở tầng ngoài cùng sau mọi layer | [index.css](../../src/index.css) |
| Tương phản màu & Token alpha (`WCAG 2.2`) | `--rule-ui` (`#5D6674`) đạt dưới `3.0:1` trên nền `--bg-elevated`/`--bg-hover` (`2.78:1` / `2.48:1`); `--text-muted` (`#868E9B`) đạt `4.36:1` trên `--bg-hover`; nhiều nút dùng opacity modifier `/40`, `/50`, `/60`, `/95` không fallback | Nâng `--rule-ui` lên `#6B7585` (`>= 3.09:1` trên cả 4 bề mặt) và `--text-muted` lên `#8C95A3` (`>= 4.76:1`); khai báo rõ token RGBA (`--bg-chrome`, `--bg-surface-subtle`, `--accent-volt-border`, `--danger-border`, `--dot-rest`) | [index.css](../../src/index.css), [Header.tsx](../../src/components/Header.tsx), [BottomNav.tsx](../../src/components/BottomNav.tsx) |
| Bố cục danh sách & form di động (`R1–R3`) | `PlanTab` gắn `border-[var(--accent-volt)]` cả 4 cạnh nên làm đường chia dưới của hàng `:not(:last-child)` được chọn (như Chu kỳ 1 hay Tuần 1) nhuốm xanh và lệch canh chữ; `NewCycleModal` lặp `border-b` 2px ở hàng cuối; ô chọn ngày 2 cột bị hẹp dưới `400px`; hàng chọn 7 ngày tập rớt `CN` xuống dòng 2 ở `320px–362px`; sub-tab `Tiến độ` xếp viền đôi `3px` | Khoá `border-l-2` chỉ tô cạnh trái và canh đều `px-3`; gỡ `border-b` trùng trên list `divide-y`; chuyển form ngày sang `grid-cols-1 min-[400px]:grid-cols-2`; giữ hàng 7 ngày thẳng một dòng cuộn mượt; thêm `-mb-px` cho sub-tab | [PlanTab.tsx](../../src/components/PlanTab.tsx), [NewCycleModal.tsx](../../src/components/NewCycleModal.tsx), [ProgressTab.tsx](../../src/components/ProgressTab.tsx), [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx) |
| Rào kiểm tra CSS tự động (`T0`) | `npm run audit` chỉ kiểm câu chữ, dingbat, `transition: all` và CDN font | Bổ sung check cấm `100vw`, cấm `ring-*` ngoài vùng cuộn và bắt buộc selector gốc trong `index.css` nằm trong `@layer base` | [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) |

### Đối chiếu từng màn hình (`390px @ 2x`)

#### 1. Tab Hôm nay (`TodayTab`): Viền `T2 7` và thẻ bài tập

![Before vs After TodayTab T2 border and card](./assets/2026-12-06/ba-10-today-t2-border.png)

- **Khắc phục đứt viền trái trên `T2 7`**: Ở bản trước, nút `T2 7` dùng `ring-1` (`box-shadow` nằm ngoài hộp 1px) đặt sát mép container `overflow-x-auto`, khiến mép trái viền xanh volt bị cắt mất (tương tự ở mép phải nút `CN 13`). Bản mới chuyển sang `border border-[var(--accent-volt)]` nằm trọn trong kích thước nút và thêm đệm `-mx-1 px-1 py-1 scroll-px-1`, giữ viền 4 cạnh sắc nét và đủ khoảng trống cho vòng `:focus-visible`.
- **Khử vệt cong ở góc thẻ `Ramp Test`**: Ở bản trước, `border-l-[3px]` đứng lẻ trên thẻ `rounded-2xl` bị bo góc kéo thành mũi nhọn vuốt cong ở đỉnh và đáy thẻ. Bản mới dùng viền mảnh 4 cạnh (`border-[var(--rule)]`) cùng thanh dọc màu indoor `3px` bo tròn đầu (`inset-y-4 rounded-r-full`), giữ nét đứng đều từ trên xuống dưới.
- **Header gọn và sắc nét hơn**: Giảm `pt-safe` từ `0.75rem` xuống `0.5rem` (tổng chiều cao Header ở `320×568` đạt `<= 68px`, dưới ngưỡng `12% dvh`) và thêm viền mảnh `--rule` quanh cụm nút `VI | EN`. *(Nhóm chọn độ mệt `1–5` nằm dưới nếp cuộn trong ảnh này cũng đã bỏ `overflow-hidden` và thêm `gap-1`.)*

#### 2. Tab Lộ trình (`PlanTab`): Chia hàng và vạch chọn chu kỳ

![Before vs After PlanTab ledger and cycle selection](./assets/2026-12-06/ba-11-plan-ledger.png)

- **Chặn lem viền dưới `divide-y` và canh thẳng lề trái**: Ở bản trước, gắn class `border-[var(--accent-volt)]` lên cả 4 cạnh làm đường kẻ dưới (`border-bottom`) của các hàng `:not(:last-child)` khi được chọn (như Chu kỳ 1, Tuần 1, hoặc hàng trong `NewCycleModal`) bị nhuốm xanh volt, đồng thời làm chữ Chu kỳ 2 bị thụt lề khác Chu kỳ 1 (`px-2` so với `pl-3`). Bản mới khoá chặt `border-l-2 px-3` với `border-l-[var(--accent-volt)]` hoặc `border-l-transparent`, giữ mọi đường chia ngang `--rule` đồng nhất và tăng `gap-1` cho cụm lọc.
- **Canh thẳng cột mọi tuần và giữ trọn tên buổi tập**: Áp dụng `border-l-2 pl-3 pr-1` đồng bộ cho mọi `<details>` (từ tuần đang tập tới các tuần sau) để tiêu đề và chevron thẳng hàng; bỏ `truncate` trên tên buổi tập để không cắt cụt bằng `...` trên màn hẹp `320px`, đồng thời thêm `px-1` (`4px`) cho danh sách bên trong để không cắt `:focus-visible`.

#### 3. Tab Vùng tập (`ZonesTab`): Thanh phổ màu & Nút điều khiển

![Before vs After ZonesTab spectrum bars and controls](./assets/2026-12-06/ba-12-zones-controls.png)

- **Đồng bộ bo góc cho thanh phổ và vạch màu vùng tập**: Thanh phổ 6 vùng Power (`0–120% FTP`) và 5 vùng nhịp tim (`50–100% HRmax`) thêm `overflow-hidden rounded-lg` thay vì 4 góc vuông gắt; các thanh màu dọc bên trái từng vùng `Z1–Z5` bo tròn hai đầu (`rounded-full`) và nút `Thu gọn form` / nút xoá thêm `rounded-lg` khớp ngôn ngữ nút toàn app.
- **Bảo vệ lưới chỉ số không tràn cột**: Thêm `min-w-0` cho các ô lưới FTP và lưới dinh dưỡng `2×2` (`BMR`, `TDEE`, `Mục tiêu`, `Đạm`).

#### 4. Tab Tiến độ (`ProgressTab` Analytics): Sub-tab & Bộ chọn phạm vi

![Before vs After ProgressTab Analytics](./assets/2026-12-06/ba-13-progress-analytics.png)

- **Sửa đường gạch dưới sub-tab `Thống kê | Cài đặt`**: Bổ sung `-mb-px` và khoá `border-b-*` để thanh `border-b-2` màu xanh volt đè khớp lên hairline `border-b` của thanh tab thay vì xếp chồng thành vạch kép `3px`.
- **Hoà hợp cụm chọn `Chu kỳ này | Toàn thời gian`**: Đổi hộp viền vuông cũ sang `rounded-xl border border-[var(--rule)] bg-[var(--bg-surface)] p-1` với hai nút `rounded-lg`, khớp đồng bộ với bộ lọc bên tab `Lộ trình` và bo góc Tooltip của Recharts lên `12px`. *(Form nhập cân nặng dưới biểu đồ đã chuyển sang 1 cột dưới `400px` để ô ngày không hẹp trên `320px`.)*

#### 5. Tab Tiến độ (`ProgressTab` Settings): Hàng chọn 7 ngày tập

![Before vs After ProgressTab Settings](./assets/2026-12-06/ba-14-progress-settings.png)

- **Giữ hàng chọn 7 ngày trong tuần thẳng một dòng**: Chuyển lưới `auto-fit` cũ (bị rớt chữ `CN` xuống hàng dưới ở `320px–362px`) sang một hàng ngang `-mx-1 flex gap-1.5 overflow-x-auto no-scrollbar px-1 py-1 scroll-px-1 snap-x` với mỗi nút tối thiểu `44×44px` và viền chuẩn `border`.
- **Chuẩn hoá nút xuất/nhập và đặt lại**: Ô file ẩn `.sr-only` không còn nhận nhầm viền `1px` từ selector gốc, và nút `Xoá toàn bộ dữ liệu` dùng token `--danger-border` rõ nét.

### Cải tiến nền (Cascade, Tương phản, Responsive & Kiểm tra tự động)

- **Phân tầng Cascade chuẩn Tailwind v4 ([index.css](../../src/index.css))**: Gom selector gốc (`html`, `body`, `input`, `select`, `textarea`) vào `@layer base`, utility tuỳ chỉnh vào `@layer utilities`, và component vào `@layer components`. Input checkbox, radio, range và `.sr-only` file input không còn bị gán nhầm `border: 1px` hay `border-radius: 0.75rem`; trạng thái `:focus-visible`, `@media (hover: hover)`, `forced-colors` và `prefers-reduced-motion` giữ nguyên ở tầng ngoài cùng sau mọi layer để không bị Utility đè.
- **Sửa tương phản nút và chữ phụ đạt chuẩn WCAG 2.2 AA / SC 1.4.11 ([index.css](../../src/index.css))**: Nâng `--rule-ui` lên `#6B7585` (đạt `4.17:1` app, `3.86:1` surface, `3.47:1` elevated, `3.09:1` hover) và `--text-muted` lên `#8C95A3` (đạt `>= 4.76:1` trên cả 4 nền tối).
- **Chống cắt input ngày và tràn dialog trên màn `320px` ([NewCycleModal.tsx](../../src/components/NewCycleModal.tsx), [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx), [SessionTimer.tsx](../../src/components/SessionTimer.tsx), [ShareCardModal.tsx](../../src/components/ShareCardModal.tsx))**: Thay `100vw` bằng `min(calc(100% - 2rem), 26rem)` kèm `overscroll-behavior: contain` trên `dialog:modal`; xoá viền đáy kép `2px` trên `NewCycleModal`; tách lưới ngày sang 1 cột dưới `400px`; chỉnh lại padding ngang ở `SessionTimer` và dùng token `var(--bg-app)` trong `ShareCardModal`.
- **Rào kiểm tra tự động ([audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs))**: `npm run audit` tự động chặn `100vw`, chặn class `ring-[0-9]`/`ring-inset` và kiểm tra `src/index.css` bắt buộc có `@layer base` (0 selector gốc nằm ngoài layer).

---

## English {#english}

Visual and CSS cascade comparison between **`origin/main` (`6a6a953`, Before)** and **`fix/css-border-audit` (After)** across **12 modified source and audit files**. Captured on a `390px` mobile iPhone viewport at `2x` DPR with identical guest fixture data (`startDate: 2026-12-07`) and zero console or page errors.

### Executive Summary

| Area | Before (`6a6a953`) | After (`fix/css-border-audit`) | Key Files |
|---|---|---|---|
| Border System & Ride Sheet | 7-day strip used outer `ring-1` (`box-shadow`), clipped on `T2 7` left and `CN 13` right by `overflow-x-auto`; `border-l-[3px]` alone on `rounded-2xl` pinched into curved corner claws | Switched day pills to inside `border` (`1px`) with `-mx-1 px-1 py-1 scroll-px-1` focus/border clearance; framed workout sheet with uniform `1px` `--rule` border and inner `3px` vertical accent bar | [TodayTab.tsx](../../src/components/TodayTab.tsx) |
| Tailwind v4 Cascade & Base Hygiene | Unlayered `html`, `body`, `input`, `select`, `textarea` overrode Tailwind utilities (polluting `.sr-only` file inputs and checkboxes); used banned `100vw` on dialogs and hardcoded `body { font-size: 15px }` | Wrapped resets in `@layer base`, helpers in `@layer utilities`, components in `@layer components`; switched `body` to `1rem`; removed `100vw`; kept `:focus-visible`, `@media (hover: hover)`, `forced-colors`, and `prefers-reduced-motion` unlayered last | [index.css](../../src/index.css) |
| Contrast & Token Fallbacks (`WCAG 2.2`) | `--rule-ui` (`#5D6674`) fell below `3.0:1` on elevated/hover (`2.78:1` / `2.48:1`); `--text-muted` (`#868E9B`) hit `4.36:1` on hover; relied on unfallbacked CSS-var alpha modifiers (`/40`, `/50`, `/60`, `/95`) | Bumped `--rule-ui` to `#6B7585` (`>= 3.09:1` across all 4 surfaces) and `--text-muted` to `#8C95A3` (`>= 4.76:1`); added explicit RGBA tokens (`--bg-chrome`, `--bg-surface-subtle`, `--accent-volt-border`, `--danger-border`, `--dot-rest`) | [index.css](../../src/index.css), [Header.tsx](../../src/components/Header.tsx), [BottomNav.tsx](../../src/components/BottomNav.tsx) |
| Lists, Modals & Mobile Grids (`R1–R3`) | `PlanTab` applied 4-sided volt border inside `divide-y`, coloring the bottom divider on selected `:not(:last-child)` rows and shifting left text alignment; `NewCycleModal` had a 2px doubled bottom border; 2-column date inputs squeezed `< 400px`; 7-day rows orphaned `Sun` at `320px–362px`; `ProgressTab` sub-tabs stacked a 3px double rule | Scoped selection strictly to `border-l-2 px-3`; removed redundant item `border-b`; stacked date grids under `400px`; converted weekly day selectors to 1-row snap strips; added `-mb-px` on sub-tabs | [PlanTab.tsx](../../src/components/PlanTab.tsx), [NewCycleModal.tsx](../../src/components/NewCycleModal.tsx), [ProgressTab.tsx](../../src/components/ProgressTab.tsx), [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx) |
| Automated CSS Guards (`T0`) | `npm run audit` checked copy, dingbats, `transition: all`, and font CDNs only | Added guards banning `100vw`, outer `ring-*` utilities, and unlayered element rules in `src/index.css` | [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) |

### Screen-by-Screen Changes (`390px @ 2x`)

1. **Today (`TodayTab`): `T2 7` Border & Ride Card** ([ba-10-today-t2-border.png](./assets/2026-12-06/ba-10-today-t2-border.png)): Replaced `ring-1` outer shadow with a `1px` inside `border` and `-mx-1 px-1 py-1 scroll-px-1` padding on the 7-day strip, eliminating left clipping on `T2 7` and right clipping on `CN 13` while leaving full clearance for `:focus-visible` outlines. Replaced the standalone `border-l-[3px]` on the `rounded-2xl` workout card (which pinched into curved corner claws) with a clean `1px` `--rule` frame and an inset `3px` vertical accent bar (`inset-y-4 rounded-r-full`). Tightened sticky Header `pt-safe` to `0.5rem` (`<= 68px` at `320×568`) and framed the `VI | EN` switch with `--rule`. *(The `1–5` fatigue control sits below the fold in this capture; `overflow-hidden` was removed and `gap-1` added.)*
2. **Training Plan (`PlanTab`): Clean Left Indicators & Aligned Weeks** ([ba-11-plan-ledger.png](./assets/2026-12-06/ba-11-plan-ledger.png)): Fixed 4-sided `border-[var(--accent-volt)]` bleed on selected `:not(:last-child)` `divide-y` rows (such as Cycle #1 when selected, active Week 1, and `NewCycleModal` items) plus the Cycle #1 vs. Cycle #2 left-edge text shift (`px-2` vs. `pl-3`) by locking selection to `border-l-2 px-3` (`border-l-[var(--accent-volt)]` vs. `border-l-transparent`), keeping every horizontal `--rule` hairline neutral and adding `gap-1` to the filter group. Removed `truncate` on ride titles so narrow viewports wrap cleanly without dead-end ellipses, and added `px-1` (`4px`) inside `<details>` lists so `:focus-visible` outlines are never clipped.
3. **Zones (`ZonesTab`): Rounded Spectrum Bars & Controls** ([ba-12-zones-controls.png](./assets/2026-12-06/ba-12-zones-controls.png)): Added `overflow-hidden rounded-lg` to the 6-zone Power and 5-zone HR spectrum bars, `rounded-full` to vertical zone indicators, `rounded-lg` to FTP form toggle/delete buttons, and `min-w-0` to FTP and Nutrition grid cells.
4. **Progress Analytics (`ProgressTab`): Sub-Tab Rail & Harmonized Scope Toggle** ([ba-13-progress-analytics.png](./assets/2026-12-06/ba-13-progress-analytics.png)): Added `-mb-px` and `border-b-*` scoping on `Analytics | Settings` sub-tabs so the `2px` volt indicator aligns flush with the bottom hairline without stacking into a `3px` double rule, and harmonized the `This Cycle | All Time` segmented toggle (`rounded-xl border` + `rounded-lg` pills) plus `12px` Recharts tooltip radius.
5. **Progress Settings (`ProgressTab`): Single-Row Weekly Days** ([ba-14-progress-settings.png](./assets/2026-12-06/ba-14-progress-settings.png)): Converted the `auto-fit` weekly-day grid (which wrapped Sunday onto an orphan second row at `320px–362px`) into a single horizontal snap strip (`-mx-1 flex gap-1.5 overflow-x-auto no-scrollbar px-1 py-1 scroll-px-1 snap-x`) with `44×44px` minimum targets and clean inside borders. *(The `< 400px` responsive weight/cycle date grids, `NewCycleModal` double-border removal, and `OnboardingWizard` sit outside these static frames and passed Playwright layout checks across all 8 viewports.)*

### Under-the-Hood Improvements

- **Tailwind v4 `@layer` Cascade Hygiene ([index.css](../../src/index.css))**: Moved `html`, `body`, and scoped form resets inside `@layer base`, custom helpers into `@layer utilities`, and component rules into `@layer components`, preventing base styles from overriding `.sr-only` or rounding checkboxes while keeping `:focus-visible`, `@media (hover: hover)`, `@media (forced-colors: active)`, and scoped `prefers-reduced-motion` unlayered at the bottom (`LUẬT 13b`).
- **Accessible Dark-Surface Contrast ([index.css](../../src/index.css))**: Raised `--rule-ui` to `#6B7585` (`4.17:1` app, `3.86:1` surface, `3.47:1` elevated, `3.09:1` hover) and `--text-muted` to `#8C95A3` (`>= 4.76:1` on all 4 dark surfaces).
- **Viewport, Dialog & Input Ergonomics ([index.css](../../src/index.css), [NewCycleModal.tsx](../../src/components/NewCycleModal.tsx), [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx), [SessionTimer.tsx](../../src/components/SessionTimer.tsx), [ShareCardModal.tsx](../../src/components/ShareCardModal.tsx))**: Replaced `100vw` modal width with `min(calc(100% - 2rem), 26rem)`, added `overscroll-behavior: contain` on `dialog:modal`, removed the `2px` doubled bottom border in `NewCycleModal`, stacked 2-column date forms below `400px`, balanced `SessionTimer` horizontal button padding, and switched `ShareCardModal` preview background to `var(--bg-app)`.
- **Deterministic CSS Regression Checks ([audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs))**: Extended `npm run audit` to fail on `100vw`, outer `ring-*` utilities, and unlayered element selectors in `src/index.css`.
