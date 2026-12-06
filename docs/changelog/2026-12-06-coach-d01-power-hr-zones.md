# 2026-12-06: D01 Chuẩn Hoá 7 Vùng Công Suất Coggan, Biên LTHR & Sửa Copy Phục Hồi (PR #TBD)

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`44e37fd` (Trước cập nhật)** và nhánh **`feat/coach-d01-power-hr-zones` (Sau cập nhật, PR #TBD)** trên **9 tệp mã nguồn & cấu hình** (`+131 / -71` dòng), hồ sơ nghiên cứu [CR-2026-12-06-D01](../coaching-research/entries/2026-12-06-d01-power-hr-zones.md), cùng **3 cặp ảnh đối chiếu** chụp trên khung di động `390px` (`@2x`, ẩn thanh điều hướng cố định khi chụp từng khối) với cùng bộ dữ liệu mẫu (`FTP = 220 W`, `LTHR = 170 bpm`, `HR nghỉ = 54 bpm`, `Max HR = 188 bpm`).

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm thay đổi

| Hạng mục | Trước (`44e37fd`) | Sau (`feat/coach-d01-power-hr-zones`) | Tệp chính |
|---|---|---|---|
| Bảng công suất Coggan | Gộp `SS` vào giữa `Z3 (76–87%)` và `Z4 (95–105%)` gây hổng đúng `94% FTP`; mới có tới `Z5` (`106%+`), thiếu `Z6/Z7` | Chuẩn hoá đủ 7 vùng Coggan (`0–55%`, `56–75%`, `76–90%`, `91–105%`, `106–120%`, `121–150%`, `>150%`) và tách `SWEET_SPOT_ZONE` (`88–94%`) qua `getPowerZoneDef()` | [wattflow.ts](../../src/types/wattflow.ts), [physiology.ts](../../src/utils/physiology.ts) |
| Giao diện phổ & bảng Power (`ZonesTab`) | Phổ màu hiển thị tới `120% · Z5 →`, 6 hàng trộn `SS` ngang hàng `Z3/Z4` | Tiêu đề `"7 Vùng Công Suất (Coggan)"`, phổ màu `0–150% FTP · Z7 →`, đủ 7 hàng chuẩn kèm 1 hàng tham chiếu `Sweet Spot · Giao Z3–Z4` dưới đường kẻ mảnh | [ZonesTab.tsx](../../src/components/ZonesTab.tsx) |
| Token màu & Kiểm định | Chỉ khai báo màu cho `Z1..Z5` và `SS` | Bổ sung `--zone-z6` (`#E11D48`) và `--zone-z7` (`#E879F9`) đồng bộ giữa JSON, CSS, trang xem trước và `npm run audit` | [tokens.json](../../src/design/tokens.json), [index.css](../../src/index.css), [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) |
| Biên LTHR Z5 | `LTHR_HR_ZONES` đặt `Z5` ở `minPct: 106` nên hổng khoảng `105–106%` | Sửa `Z5` thành `minPct: 105` (`> 105%`, `> 179 bpm` khi `LTHR = 170`) khớp khít `Z4 (95–105%)` | [physiology.ts](../../src/utils/physiology.ts) |
| Copy sinh lý & Thư mục app | `recovery_sun` viết *"xoay chân xả axit lactic"*; EN còn *"6 Power Zones"* / *"flush legs"*; thiếu map `Z6/Z7` trên MyWhoosh/Zwift | Đổi sang *"xoay chân tăng tuần hoàn và thả lỏng cơ, thở êm không dốc"* (EN: *"promote blood flow"*, *"7 Power Zones"*); nối `Anaerobic` (`Z6`) và `Sprint`/`Sprints` (`Z7`) | [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts), [physiology.ts](../../src/utils/physiology.ts) |

#### 1. Tab Vùng tập: Phổ màu & 7 Vùng Coggan + Sweet Spot (`ZonesTab`)

![Before vs After Power Zones](./assets/2026-12-06/ba-d01-01-zones-power.png)

- **Lấp kín khe hở `94% FTP` & Mở rộng đủ 7 vùng (`FTP = 220 W`)**: Ở bản trước, `Z3` dừng ở `76–87%` (`167–191 W`), `Sweet Spot` chen ở `88–93%` (`194–205 W`), bỏ trống `94%`, còn `Z4` bắt đầu ở `95–105%` (`209–231 W`). Ở bản mới, `Z3` mở rộng đúng chuẩn Coggan lên `76–90%` (`167–198 W`), `Z4` mở xuống `91–105%` (`200–231 W`), `Z5` khoá biên trên `106–120%` (`233–264 W`), đồng thời thêm `Z6 · Công suất kỵ khí (121–150%, 266–330 W → Workouts → Anaerobic)` và `Z7 · Thần kinh cơ (Sprint) (> 150%, > 330 W → Workouts → Sprint)`.
- **Tách riêng dải tham chiếu Sweet Spot**: Phổ màu đổi nhãn sang `0–150% FTP · Z7 →` với 7 đoạn màu liên tục, còn `Sweet Spot · Giao Z3–Z4` (`88–94%`, `194–207 W`) chuyển xuống ngay dưới đường kẻ phân cách đáy danh sách để không gây hiểu nhầm thành một bậc tuần tự tách biệt khỏi `Z3` và `Z4`. *(Ghi chú nhỏ: ở khung `390px`, phần trăm `(56–75%)` của hàng Z2 giữ kiểu xuống dòng sẵn có từ trước ở cả hai bản chụp nhưng không gây cắt chữ hay tràn khung.)*

#### 2. Tab Vùng tập: Khoá biên LTHR Z5 ở 105% (`ZonesTab`)

![Before vs After HR Zones](./assets/2026-12-06/ba-d01-02-zones-hr.png)

- **Khớp khít ngưỡng Z4–Z5 (`LTHR = 170 bpm`)**: Giữ nguyên bộ 3 ô nhập `LTHR`, `HR nghỉ`, `Max HR` và 4 hàng `Z1–Z4`, đồng thời chỉnh ngưỡng dưới của `Z5 · Tối đa` từ `> 106%` (`> 180 bpm`) xuống `> 105%` (`> 179 bpm`) để nối liền không còn kẽ hở với trần `95–105%` của `Z4` và khớp đúng với tỷ lệ phổ `LTHR_SPECTRUM_WIDTHS`.

#### 3. Tab Hôm nay: Sửa copy Phục hồi Chủ nhật (`TodayTab`)

![Before vs After Today Recovery](./assets/2026-12-06/ba-d01-03-today-recovery.png)

- **Loại bỏ khái niệm sai về axit lactic**: Khối `Cảm giác RPE` trong thẻ `Phục hồi nhẹ trên Trainer` (Chủ Nhật) chuyển từ *"Rất nhẹ (RPE 2-3/10): xoay chân xả axit lactic, không thở dốc."* sang *"Rất nhẹ (RPE 2-3/10): xoay chân tăng tuần hoàn và thả lỏng cơ, thở êm không dốc."*, khớp với sinh lý tuần hoàn lactate hiện đại. Các phần hướng dẫn, dải mục tiêu `Power (< 165 W)` / `HR (< 141 bpm)`, checklist và ghi chú giữ nguyên cấu trúc phẳng.

### Cải tiến nền (Dữ liệu, Thư viện & Kiểm tra tự động)

- **Tách `getPowerZoneDef()` & tương thích dữ liệu cũ ([physiology.ts](../../src/utils/physiology.ts))**: Cả `calcPowerRange` lẫn `formatTargetPowerRange` đều tra cứu qua `getPowerZoneDef()` nên các buổi tập đã gắn `['SS']` trong `cycleGenerator.ts` hoặc bộ nhớ `wattflow_data_v2` tiếp tục tính chính xác dải `88–94% FTP` mà không cần di chuyển schema.
- **Đồng bộ trang xem trước thiết kế ([docs/design-system-preview.html](../design-system-preview.html))**: Chạy `npm run build:emails` sau khi bổ sung `--zone-z6` và `--zone-z7` vào [tokens.json](../../src/design/tokens.json) để cập nhật tự động hai ô màu mới trên tài liệu xem trước thiết kế và vượt qua `build-emails --check`.
- **Hồ sơ nghiên cứu D01 ([CR-2026-12-06-D01](../coaching-research/entries/2026-12-06-d01-power-hr-zones.md)) & kho nguồn ([evidence/](../coaching-research/evidence/sources.jsonl))**: Hoàn thiện đủ 12 mục mẫu chuẩn kèm trích dẫn nguyên văn từ 6 bài peer-reviewed (`Brooks 2018`, `Tanaka 2001`, `Swain & Leutholtz 1997`, `Borszcz 2019`, `Inglis 2020`, `Mackey & Horner 2021`), nguồn Coggan/Friel và MyWhoosh.
- **Kiểm tra đa lớp**: Vượt qua `npm run typecheck`, `npx tsc -p tsconfig.api.json --noEmit`, `npm run build`, `npm run audit`, `validate-research.mjs validate --strict-vi`, bộ test số học kiểm chứng từng mốc nguyên `1–160% FTP` + `LTHR/HRR/HRmax` + `8 zones × 5 apps`, và Playwright trên 24 cấu hình (`320px–1440px`, `VI | EN`, `/zones` & `/today`) với `0` lỗi console, `0px` tràn ngang, `<= 0.5px` chồng lấn và mọi nút chạm `>= 44px`.

---

## English {#english}

Visual and functional comparison between **`44e37fd` (Before)** and **`feat/coach-d01-power-hr-zones` (After, PR #TBD)** across **9 source/config files** (`+131 / -71` lines), research entry [CR-2026-12-06-D01](../coaching-research/entries/2026-12-06-d01-power-hr-zones.md), and **3 paired composites** captured at `390px` (`@2x`, fixed chrome hidden per section) with identical seeded data (`FTP = 220 W`, `LTHR = 170 bpm`, `Resting HR = 54 bpm`, `Max HR = 188 bpm`).

### Executive Summary

| Area | Before (`44e37fd`) | After (`feat/coach-d01-power-hr-zones`) | Key Files |
|---|---|---|---|
| Coggan 7 Power Zones | Embedded `SS` inside `POWER_ZONES` between `Z3 (76–87%)` and `Z4 (95–105%)`, leaving `94% FTP` unassigned; capped list at `Z5 (106%+)` with no `Z6/Z7` | Implements contiguous Coggan `Z1–Z7` (`0–55%`, `56–75%`, `76–90%`, `91–105%`, `106–120%`, `121–150%`, `>150%`) and separates `SWEET_SPOT_ZONE` (`88–94%`) via `getPowerZoneDef()` | [wattflow.ts](../../src/types/wattflow.ts), [physiology.ts](../../src/utils/physiology.ts) |
| ZonesTab Power Spectrum & List | Spectrum stopped at `120% · Z5 →` with 6 inline rows including `SS` between `Z3` and `Z4` | Heading `"7 Power Zones (Coggan)"`, spectrum `0–150% FTP · Z7 →`, 7 canonical rows plus separated `Sweet Spot · Z3–Z4 Overlap` reference row below a hairline rule | [ZonesTab.tsx](../../src/components/ZonesTab.tsx) |
| Color Tokens & Audit Parity | Defined zone swatches for `Z1..Z5` and `SS` only | Added `--zone-z6` (`#E11D48`) and `--zone-z7` (`#E879F9`) synced across tokens, CSS, design preview, and `npm run audit` | [tokens.json](../../src/design/tokens.json), [index.css](../../src/index.css), [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) |
| LTHR Z5 Boundary | `LTHR_HR_ZONES` started `Z5` at `minPct: 106`, leaving `105–106%` unassigned | Corrected `Z5` to `minPct: 105` (`> 105%`, `> 179 bpm` at `LTHR = 170`), matching `Z4 (95–105%)` | [physiology.ts](../../src/utils/physiology.ts) |
| Physiology Copy & App Folders | VI `recovery_sun` said *"xả axit lactic"*; EN had *"6 Power Zones"* & *"flush legs"*; missing `Z6/Z7` folder paths | Updated to circulation/blood-flow copy (`"tăng tuần hoàn và thả lỏng cơ"` / `"promote blood flow"`), synced `"7 Power Zones"` in `sensorTiers.power.desc`, mapped `Anaerobic` (`Z6`) and `Sprint`/`Sprints` (`Z7`) | [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts), [physiology.ts](../../src/utils/physiology.ts) |

### Screen-by-Screen Changes

1. **Zones Tab: Power Spectrum & Coggan 7 Zones (`ZonesTab`)** ([ba-d01-01-zones-power.png](./assets/2026-12-06/ba-d01-01-zones-power.png)): Replaced the 6-zone list containing the `94% FTP` gap (`Z3 76–87%`, `SS 88–93%`, `Z4 95–105%`) with continuous Coggan `Z1–Z7` bands (`Z3 76–90%` -> `167–198 W`, `Z4 91–105%` -> `200–231 W`, `Z5 106–120%` -> `233–264 W`, `Z6 121–150%` -> `266–330 W`, `Z7 > 150%` -> `> 330 W`), extended the spectrum bar to `0–150% FTP · Z7 →`, and placed `Sweet Spot · Z3–Z4 Overlap (88–94%, 194–207 W)` underneath a clean hairline separator below `Z7`. *(Pre-existing line wrap on Z2 `(56–75%)` at `390px` width remains unchanged on both builds without clipping or overflow.)*
2. **Zones Tab: Closed LTHR Z5 Boundary (`ZonesTab`)** ([ba-d01-02-zones-hr.png](./assets/2026-12-06/ba-d01-02-zones-hr.png)): Closed the `105–106% LTHR` seam so `Z5 · Peak Effort` begins cleanly at `> 105%` (`> 179 bpm` vs. `> 180 bpm` at `LTHR = 170`) while preserving `LTHR / Resting HR / Max HR` controls and `Z1–Z4` bands.
3. **Today Tab: Recovery Ride Copy (`TodayTab`)** ([ba-d01-03-today-recovery.png](./assets/2026-12-06/ba-d01-03-today-recovery.png)): Updated the Sunday `recovery_sun` RPE guidance from `"xả axit lactic"` (and EN `"flush legs"` / `"flush leg fatigue"`) to circulation-accurate blood-flow recovery cues without changing card layout, targets, or checklist behavior.

### Under-the-Hood Engineering Notes

- **Zone lookup helper (`getPowerZoneDef`) & zero migration**: `calcPowerRange()` and `formatTargetPowerRange()` resolve both `Z1–Z7` and `SS` through `getPowerZoneDef()`, preserving full backward compatibility with stored `wattflow_data_v2` data, `supabase/schema.sql`, and existing `'SS'` workout slots in `cycleGenerator.ts`.
- **Design preview swatch sync (`docs/design-system-preview.html`)**: Re-ran `npm run build:emails` after extending `tokens.color.zones` with `Z6` and `Z7` so the visual token preview page stays deterministic and passes `build-emails --check`.
- **Deterministic checks & multi-viewport Playwright QA**: Verified `npm run typecheck`, `tsc -p tsconfig.api.json --noEmit`, `npm run build`, `npm run audit`, `validate-research.mjs validate --strict-vi`, boundary unit assertions (`1–160% FTP` gapless check + `LTHR/HRR/HRmax` + `8 zones × 5 apps`), and 24 Playwright viewports (`320–1440px`, `VI | EN`, `/zones` & `/today`) with zero errors, `0px` horizontal overflow, `0` sibling overlaps, and `>= 44px` interactive targets.
