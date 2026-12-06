# 2026-12-06: Nâng cấp Anti-AI UI, Anti-AI Writing & UX Đạp Xe (PR #4)

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`9f3b3a9` (Trước nâng cấp)** và **`babae3a` (Sau nâng cấp, PR #4 trên `wattflow.duypham.me`)**, tổng cộng **22 tệp** thay đổi (`+1.996 / -995` dòng). Toàn bộ ảnh chụp trên khung iPhone `390px` với cùng một bộ dữ liệu mẫu.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`9f3b3a9`) | Sau (`babae3a`, bản live) | Tệp chính |
|---|---|---|---|
| Bảng màu & Bố cục (`H1–H7`) | Nền navy `#0B0E11`, nhiều hộp lồng viền (`border-rule`) và badge `[Máy này]` trên Header | Nền Carbon Graphite (`#0C0D0F` / `#15171A` / `#1E2126`), bỏ viền lồng ghép, dùng hairline divider + thanh màu dọc + font `SF Pro Rounded` cho tiêu đề và số đếm | [index.css](../../src/index.css), [Header.tsx](../../src/components/Header.tsx), [BottomNav.tsx](../../src/components/BottomNav.tsx) |
| Công cụ tập trực tiếp | Chưa có đồng hồ bấm giờ trên màn hình bài tập | Thêm [SessionTimer.tsx](../../src/components/SessionTimer.tsx) ngay trong thẻ bài tập (đếm giờ, giữ sáng màn hình `Screen Wake Lock`, mục tiêu Watt/HR/rpm) | [SessionTimer.tsx](../../src/components/SessionTimer.tsx), [TodayTab.tsx](../../src/components/TodayTab.tsx) |
| Lọc lịch & Phân bổ vùng tập | Lộ trình hiển thị danh sách dài không lọc; form FTP mở sẵn chiếm trọn phần trên màn hình | Thêm 4 nút lọc nhanh (`Tất cả`, `Chưa đạp`, `Indoor`, `Outdoor`) + tổng thời lượng mỗi tuần; thu gọn form FTP, thêm thanh phổ 6 vùng Watt, giữ thông số Watt `Z4` trên 1 dòng | [PlanTab.tsx](../../src/components/PlanTab.tsx), [ZonesTab.tsx](../../src/components/ZonesTab.tsx) |
| Tiến độ & Cài đặt | Cuộn chung 1 trang dài, chưa có tốc độ giảm cân hay ngày chạm đích | Tách 2 sub-tab `Tiến độ \| Cài đặt`, thêm nhịp cân 14 ngày (`kg/tuần`, `Đúng nhịp mục tiêu`, `Dự kiến chạm đích`), `Tăng FTP`, chống cắt chữ ở ô chọn và chống giật số khi đang gõ | [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Copywriting & Kiểm soát (`A1–A5`) | Câu chữ kiểu giới thiệu máy móc (`thông minh cho mọi cấp độ`, `bền vững`, `cá nhân hoá`) | Văn phong gọn, trực diện bằng tiếng Việt tự nhiên (`Lên lịch đạp xe, theo dõi cân nặng.`, `Vùng tập cho bạn`, `Biến động cân`, `xả tải lặp lại`) kèm script kiểm tra tự động `npm run audit` | [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts), [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) |

#### 1. Màn hình Đăng nhập (`AuthScreen`)

![Before vs After AuthScreen](./assets/2026-12-06/ba-01-auth.png)

- **Bố cục phẳng trên nền Carbon Graphite**: Bỏ khung viền bao quanh thẻ đăng nhập ở bản cũ để trang mở ra nhẹ và thoáng hơn.
- **Sắp xếp lại thứ tự thao tác**: Đưa luồng nhập email lên đầu với nút chính màu volt `[Gửi liên kết đăng nhập]`, còn `[Tiếp tục với Google]` chuyển thành nút viền phụ ngay bên dưới. Nút `[Dùng thử không cần đăng nhập]` chuyển sang dạng pill không viền (`tonal pill`), bỏ icon khiên trang trí và căn trái dòng chú thích offline.
- **Copy tự nhiên hơn**: Đổi tiêu đề từ *"Lộ trình đạp xe thông minh cho mọi cấp độ"* sang *"Lên lịch đạp xe, theo dõi cân nặng."*, mô tả ngắn gọn và đi thẳng vào chức năng.
- **Điểm nhỏ còn sót**: Nhãn phía trên ô email vẫn giữ chữ `"Hoặc nhận liên kết đăng nhập qua email"` dù khối Email đã đưa lên trước nút Google.

#### 2. Khởi tạo hồ sơ (`OnboardingWizard`)

![Before vs After OnboardingWizard](./assets/2026-12-06/ba-02-onboarding.png)

- **Loại bỏ badge thừa trên Header**: Bỏ nhãn `[Máy này]` bên cạnh logo `WattFlow`, giúp thanh trên cùng gọn hơn trên màn hình nhỏ `390px`.
- **Thay khung đóng hộp bằng đường phân cách mảnh**: Bỏ đường viền bao quanh khối form Bước 1/3, thay bằng một hairline divider bên dưới thanh tiến độ.
- **Viết lại dòng giải thích**: Đổi *"Dùng để tính chính xác BMR, TDEE, đạm và lộ trình cân nặng."* sang câu gần gũi hơn: *"Ước tính lượng calo, đạm mỗi ngày và mục tiêu cân nặng từng tuần."*

#### 3. Tab Hôm nay: Đầu trang & Thẻ bài tập (`TodayTab`)

![Before vs After TodayTab Top](./assets/2026-12-06/ba-03-today-top.png)

- **Mở rộng tầm nhìn phía trên nếp gấp**: Gỡ bỏ khối hộp `Điều chỉnh linh hoạt hôm nay` khỏi vị trí phía trên chỉ số buổi tập và tháo khung viền của thanh 7 ngày, nhờ vậy cả dòng mở `[⏱ Bấm giờ buổi tập | 40m]` lẫn nút chính `[✓ Hoàn thành buổi tập]` đều hiện đầy đủ ngay khi mở app.
- **Thay hộp viền bằng thanh màu dọc**: Cảnh báo tháo/lắp bánh xe và thẻ bài tập dùng vạch màu dọc bên trái (vàng cam cho cảnh báo bánh xe, xanh dương cho bài Indoor) thay cho khung viền khép kín 4 cạnh; badge chuỗi tuần (`2 tuần`) và `TRONG NHÀ · ERG` chuyển sang dạng không viền.
- **Nâng cấp chữ viết & BottomNav**: Đưa tiêu đề cảnh báo về dạng chữ thường (*"Nhắc chuẩn bị xe & bánh sau"*) thay cho chữ in hoa toàn bộ; thanh điều hướng đáy chuyển sang `<button aria-current="page">` thay cho `role="tab"` và tăng cỡ chữ nhãn lên `13px`.

#### 4. Tab Hôm nay: Đồng hồ bấm giờ & Khu vực ghi nhận (`SessionTimer`)

![Before vs After SessionTimer and Controls](./assets/2026-12-06/ba-04-today-controls.png)

- **Thêm [SessionTimer.tsx](../../src/components/SessionTimer.tsx) ngay trong buổi tập**: Hỗ trợ bấm giờ trực tiếp (`00:01` bằng `font-display tabular-nums`), thanh tiến độ theo thời lượng mục tiêu (`40:00`), dải thông số mục tiêu 1 dòng (`< 161 W · 96–134 bpm · 85–90 rpm`), nút `[▶ Tiếp tục]` / `[↺ Đặt lại]`, và hỗ trợ API giữ sáng màn hình (`Screen Wake Lock`) trên thiết bị tương thích.
- **Thu gọn điều chỉnh lịch**: Gom các nút `Đổi ngày`, `Trời mưa → Đổi Indoor`, `Rút gọn 30p` vào thanh bấm mở `[⇄ Điều chỉnh lịch / Thời tiết]` bên dưới nút Hoàn thành để màn hình gọn hơn.
- **Làm phẳng khối vùng tập**: Mục *Vùng tập cá nhân hoá* đổi tên thành *Vùng tập cho bạn*, bỏ khung viền lồng nhau và dùng vạch màu bên trái cho từng vùng công suất và nhịp tim. (Phần checklist chuẩn bị nằm phía dưới nếp cuộn trong ảnh.)

#### 5. Tab Lộ trình (`PlanTab`)

![Before vs After PlanTab](./assets/2026-12-06/ba-05-plan.png)

- **Bộ lọc nhanh 4 trạng thái**: Thêm dải pill ngay dưới thanh tiến độ chu kỳ (`Tất cả`, `Chưa đạp`, `Indoor`, `Outdoor`) giúp tìm nhanh buổi cần tập hoặc buổi ngoài trời mà không phải mở từng tuần.
- **Bổ sung tổng thời lượng mỗi tuần**: Thanh tiêu đề mỗi tuần hiện rõ tổng giờ và số buổi (`4h 50m (5 buổi)`, `5h 5m (5 buổi)`) ngay dưới ngày tháng.
- **Tối giản viền hộp và sửa câu chữ**: Bỏ tiêu đề phụ thừa `Chu kỳ đang theo dõi`, bỏ khung bao ngoài các tuần và từng buổi; nút `[Xuất tệp lịch (.ics)]` gọn hơn; câu mô tả ngày nghỉ T4 đổi từ *"Nghỉ hoàn toàn & Chuẩn bị xe"* sang *"Nghỉ đạp & Chuẩn bị xe"*.

#### 6. Tab Vùng tập & FTP (`ZonesTab`)

![Before vs After ZonesTab](./assets/2026-12-06/ba-06-zones.png)

- **Thu gọn form nhập FTP**: Biểu mẫu cập nhật Watt/ngày/mốc test được gấp gọn vào nút `[Cập nhật FTP]`, đẩy danh sách *Lịch sử các lần đo FTP* và *6 Vùng Công Suất (Power)* lên cao hơn hẳn trên màn hình điện thoại.
- **Thêm thanh phổ 6 vùng tập (`Phổ phân bổ vùng tập`)**: Hiển thị trực quan tỷ lệ 6 vùng từ `Z1` đến `Z5` (`0–120% FTP · Z5 →`) bằng một thanh màu liên tục.
- **Sửa lỗi rớt dòng ở hàng `Z4` (và `Z2`, `Sweet Spot`)**: Ở bản cũ, số `204–226 W` ở hàng `Z4 · Ngưỡng Lactate (Threshold)` bị rớt xuống dòng thứ hai dưới tiêu đề; bản mới giữ cố định chỉ số Watt bên phải trên cùng dòng đầu (`shrink-0 whitespace-nowrap`) và viết lại mô tả `Z4` gọn hơn (*"Nâng công suất giữ đều suốt 30-60 phút."*).

#### 7. Tab Tiến độ: Phân tích & Nhịp cân (`ProgressTab`)

![Before vs After Progress Analytics](./assets/2026-12-06/ba-07-progress-analytics.png)

- **Tách tab con `Tiến độ | Cài đặt`**: Chuyển toàn bộ phần Cài đặt tài khoản, Strava và Hồ sơ sang tab con riêng ở trên cùng, giúp màn hình phân tích tập trung vào số liệu.
- **Lưới KPI dạng đường chéo mảnh (`crosshair`)**: Bỏ 4 ô viền riêng biệt, dùng lưới chia chữ thập thanh mảnh, đổi nhãn `Đã giảm` thành `Biến động cân` và bổ sung `Tăng FTP: +10W` ngay dưới chỉ số `W/kg`.
- **Thêm chỉ số `Nhịp cân (14 ngày)` & Ngày chạm đích**: Ngay bên dưới biểu đồ cân nặng xuất hiện tốc độ giảm trung bình (`-0.6 kg/tuần`), trạng thái (`Đúng nhịp mục tiêu`) và ngày dự kiến đạt cân nặng đích (`19/02/2027`). Nút chia sẻ Story `9:16` được dời xuống gọn gàng hơn khỏi đầu trang.

#### 8. Tab Tiến độ: Sub-tab Cài đặt (`ProgressTab` Settings)

![Before vs After Progress Settings](./assets/2026-12-06/ba-08-progress-settings.png)

- **Tách riêng 3 nhóm rõ ràng**: Nhóm `Tài khoản & Đồng bộ`, nhóm `Đồng bộ Strava` (với nút `[Kết nối Strava]` nổi bật), và nhóm `Hồ sơ & Lịch tập` tách mạch lạc trên nền phẳng.
- **Sửa lỗi cắt chữ ở ô chọn (`select`)**: Ở bản cũ, hai ô `Hình thức tập` và `Cảm biến` chia cột đôi khiến chữ bị cắt ngang thành *"Kết hợp Indoor"* và *"Smart Trainer /"*; bản mới mở rộng ô này sang toàn chiều rộng (`col-span-2 sm:col-span-1`), hiển thị đầy đủ *"Kết hợp Indoor + Outdoor"*. (Phần nút sao lưu/khôi phục JSON nằm bên dưới nếp cuộn trong ảnh.)

#### 9. Modal Tạo chu kỳ mới (`NewCycleModal`)

![Before vs After NewCycleModal](./assets/2026-12-06/ba-09-new-cycle-modal.png)

- **Làm phẳng danh sách chu kỳ mẫu**: Chuyển 5 hộp có viền bao quanh thành 5 hàng phân cách bằng đường kẻ mảnh với vạch xanh volt bên trái hàng đang chọn.
- **Chuẩn hoá ngữ điệu tiếng Việt**: Sửa *"đốt mỡ bền"* thành *"đốt mỡ đều"* và *"Deload lặp vô hạn"* thành *"xả tải lặp lại"*. (Phần ô chọn ngày bắt đầu, cân nặng mục tiêu và cặp nút `Huỷ / Tạo chu kỳ` nằm bên dưới vùng cuộn nội bộ `max-height: min(85dvh, 36rem)` của `<dialog>`.)

### Cải tiến nền (Logic, Đồng bộ & Kiểm tra tự động)

- **Bảo vệ log khi đổi ngày ([useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx))**: Bổ sung `hasDayActivity()` chặn hoán đổi hoặc hoàn tác hoán đổi nếu buổi tập hoặc ngày nghỉ đối ứng đã có dữ liệu tick hoàn thành, checklist, RPE/mệt mỏi, ghi chú hoặc dữ liệu Strava; đồng thời dọn `rainOverrides` sạch khi huỷ đổi ngày.
- **Khôi phục độ mệt mỏi & đồng bộ Reset ([useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx))**: Cập nhật `mapBootstrapToV2()` để nạp lại trường `fatigue` (`1..5`) từ giá trị `rpe` khi tải dữ liệu từ đám mây, và đồng bộ `resetAllData()` lên đám mây thay vì chỉ xoá localStorage.
- **Chặn tổ hợp lịch vô lý ([cycleGenerator.ts](../../src/data/cycleGenerator.ts))**: Không kích hoạt `quick_30m` vào ngày xả tải hoặc ngày phục hồi `recovery_sun`, không áp dụng đổi sang Indoor ở chế độ `outdoor`, và giữ chi tiết nghỉ giữa hiệp (`6m Z1 rest`) cho bài `tempo_equiv`.
- **Tránh giật giá trị & thêm validation trực tiếp ([ProgressTab.tsx](../../src/components/ProgressTab.tsx), [ZonesTab.tsx](../../src/components/ZonesTab.tsx), [index.css](../../src/index.css))**: Dùng state nháp khi nhập số ở phần Cài đặt (chỉ chuẩn hoá khi `onBlur`) để người dùng không bị nhảy số giữa chừng; thay `required` mặc định bằng thông báo lỗi inline ở form FTP; đặt rule `@media (hover: hover)` và `:focus-visible` sau các rule layout, hỗ trợ `prefers-reduced-motion` cho `.wf-panel` / `.wf-dialog` / `.wf-progress-bar`.
- **Kiểm soát ngữ điệu tự động ([audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs), [package.json](../../package.json))**: Thêm `npm run audit` quét mã nguồn để chặn thuật ngữ hạ tầng lọt ra UI (`Supabase`, `SQL`, `PWA`, `magic link`), chặn từ sáo rỗng, dấu em-dash trong copy, nominalization tiếng Việt (boundary Unicode cho `'sự'`) và Unicode dingbat, đồng thời giữ nguyên đường dẫn gốc của `MyWhoosh`.

---

## English {#english}

Visual and functional comparison between **`9f3b3a9` (Before)** and **`babae3a` (After, PR #4 deployed live to `wattflow.duypham.me`)**, spanning **22 modified files** (`+1,996 / -995` lines) captured on a `390px` mobile iPhone viewport with identical fixture data.

### Executive Summary

| Area | Before (`9f3b3a9`) | After (`babae3a`, Live) | Key Files |
|---|---|---|---|
| Visual System & Hierarchy (`H1–H7`) | Navy `#0B0E11` canvas, heavy nested `border-rule` card cages, redundant `[Máy này]` header badge | Carbon Graphite (`#0C0D0F` / `#15171A` / `#1E2126`) canvas, borderless tonal pills, hairline dividers, left accent stripes, `SF Pro Rounded` display numerals | [index.css](../../src/index.css), [Header.tsx](../../src/components/Header.tsx), [BottomNav.tsx](../../src/components/BottomNav.tsx) |
| Live Ride Tooling | No built-in workout timer | Added [SessionTimer.tsx](../../src/components/SessionTimer.tsx) inside workout cards (stopwatch, `Screen Wake Lock`, inline Watt/HR/cadence targets) | [SessionTimer.tsx](../../src/components/SessionTimer.tsx), [TodayTab.tsx](../../src/components/TodayTab.tsx) |
| Plan Filtering & Zone Readout | Unfiltered long schedule list; always-open FTP form pushing zones off-screen | 4 quick-filter pills (`All / Remaining / Indoor / Outdoor`) + weekly duration totals; collapsible FTP drawer, 6-Zone Power Spectrum Bar, single-line `Z4` Watt alignment | [PlanTab.tsx](../../src/components/PlanTab.tsx), [ZonesTab.tsx](../../src/components/ZonesTab.tsx) |
| Progress & Settings Split | Monolithic scrolling tab without weight pace telemetry | Split `Progress \| Settings` sub-tabs, 14-day weight pace (`kg/week`, `On pace`, `Est. target date`), `+10W` FTP delta, full-width profile selects | [ProgressTab.tsx](../../src/components/ProgressTab.tsx) |
| Copywriting & Automated Audit (`A1–A5`) | Stiff machine phrasing (`smart cycling for every level`, nominalizations) | Crisp consumer `VI \| EN` copy enforced by deterministic `npm run audit` checks | [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts), [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) |

### Screen-by-Screen Changes

1. **Sign-In (`AuthScreen`)** ([ba-01-auth.png](./assets/2026-12-06/ba-01-auth.png)): Removed the outer bordered card cage, promoted Email sign-in to the primary volt CTA (`Send sign-in link`) above Google secondary button, converted Guest mode into a borderless tonal pill without decorative shield icon, tightened headline/subtitle copy, and left-aligned the offline notice. *(Minor leftover noted visually: the email helper text above the input still starts with `"Hoặc..."` in Vietnamese after reordering Email above Google.)*
2. **Onboarding (`OnboardingWizard`)** ([ba-02-onboarding.png](./assets/2026-12-06/ba-02-onboarding.png)): Removed the `[Local]` / `[Máy này]` badge from Header, dropped the bordered form box on Carbon Graphite in favor of a hairline rule below `STEP 1 / 3`, and shortened the step subtitle.
3. **Today Hero Card (`TodayTab`)** ([ba-03-today-top.png](./assets/2026-12-06/ba-03-today-top.png)): Removed the nested `Adaptive` box above ride metrics and flattened the 7-day strip so both `SessionTimer` trigger (`40m`) and the full-width `Complete ride` CTA fit cleanly above the fold. Replaced bordered alerts/cards with left vertical accent stripes and switched `BottomNav` from `role="tab"` to semantic `<button aria-current="page">` at `13px`.
4. **Live Cockpit & Controls (`SessionTimer` + `TodayTab`)** ([ba-04-today-controls.png](./assets/2026-12-06/ba-04-today-controls.png)): Added [SessionTimer.tsx](../../src/components/SessionTimer.tsx) with tabular `00:01` display, progress bar vs. `40:00` planned target, inline Watt/HR/cadence strip (`< 161 W · 96–134 bpm · 85–90 rpm`), `Start/Pause/Resume/Reset`, and `Screen Wake Lock` support; tucked Swap Day / Rain overrides behind a progressive toggle; flattened Zone guidance cards. *(Prep checklist sits below the viewport fold in this frame.)*
5. **Training Plan (`PlanTab`)** ([ba-05-plan.png](./assets/2026-12-06/ba-05-plan.png)): Added 4 quick-filter pills (`All`, `Remaining`, `Indoor`, `Outdoor`), per-week cumulative duration & ride count (`4h 50m (5 rides)`), compact `.ics` calendar export button, and flat week rows without nested borders.
6. **Power/HR Zones & Nutrition (`ZonesTab`)** ([ba-06-zones.png](./assets/2026-12-06/ba-06-zones.png)): Collapsed the FTP update form behind a toggle, lifting FTP history and all 6 Power Zones high above the fold; added the continuous 6-Zone Power Spectrum Bar (`0–120% FTP · Z5 →`); fixed line wrapping so Watt ranges (`204–226 W` on `Z4`) stay right-aligned on row 1 (`shrink-0 whitespace-nowrap`).
7. **Progress Analytics (`ProgressTab`)** ([ba-07-progress-analytics.png](./assets/2026-12-06/ba-07-progress-analytics.png)): Introduced top `Progress | Settings` sub-tabs, replaced boxed KPI cards with a hairline crosshair grid (`+10W` FTP gain badge added under `W/kg`), surfaced 14-day Weight Pace (`-0.6 kg/week`, `On target pace`), and projected goal date (`19/02/2027`) directly beneath the weight chart.
8. **Settings Sub-Tab (`ProgressTab` Settings)** ([ba-08-progress-settings.png](./assets/2026-12-06/ba-08-progress-settings.png)): Isolated Account Sync, Strava OAuth connect, and Profile/Schedule controls into their own view, and widened `Ride Mode` and `Sensor Tier` selects (`col-span-2 sm:col-span-1`) so labels render untruncated. *(JSON export/import buttons sit below the fold in this capture.)*
9. **New Cycle Modal (`NewCycleModal`)** ([ba-09-new-cycle-modal.png](./assets/2026-12-06/ba-09-new-cycle-modal.png)): Replaced 5 nested bordered preset boxes with hairline-separated rows and a left volt active indicator, and tightened Vietnamese/English preset descriptions. *(Date/weight inputs and bottom `Cancel / Create Cycle` bar sit inside the `<dialog>` internal scroll area `max-height: min(85dvh, 36rem)`.)*

### Under-the-Hood Improvements

- **Swap Protection & Rain Cleanup ([useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx))**: Added `hasDayActivity()` to block day swaps or swap undos whenever either day already has completion state, checklist ticks, RPE/fatigue, notes, or synced Strava telemetry, while clearing stale `rainOverrides` on swap reset.
- **Cloud `fatigue` Hydration & Reset Sync ([useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx))**: Updated `mapBootstrapToV2()` to restore `fatigue` (`1..5`) from stored cloud `rpe` values, and made `resetAllData()` sync deletions/resets to the authenticated backend.
- **Cycle Engine Edge Guards ([cycleGenerator.ts](../../src/data/cycleGenerator.ts))**: Prevented `quick_30m` from applying on deload or recovery Sunday slots, ignored `indoor_equiv` overrides in `outdoor` mode, and preserved `6m Z1 rest` interval detail on `tempo_equiv`.
- **Input Stability, Validation & Motion Hygiene ([ProgressTab.tsx](../../src/components/ProgressTab.tsx), [ZonesTab.tsx](../../src/components/ZonesTab.tsx), [index.css](../../src/index.css))**: Switched Settings numeric fields to local draft state normalized on `onBlur`, moved FTP errors to accessible inline validation, placed `@media (hover: hover)` and `:focus-visible` rules after layout rules, and honored `prefers-reduced-motion` across `.wf-panel`, `dialog.wf-dialog`, and `.wf-progress-bar`.
- **Deterministic Copy Audit ([audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs), [package.json](../../package.json))**: Added `npm run audit` checking all `src/**/*.{ts,tsx,css}` files for internal jargon leaks, prose em-dashes, AI clichés, Unicode-boundary Vietnamese nominalizations, dingbats, `transition: all`, and intact `MyWhoosh` folder paths.
