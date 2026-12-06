# 2026-12-06: D05 Bộ chọn Giao thức Đo FTP (Ramp Test / 20p Coggan / Kolie Moore Baseline) (PR #46)

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`2297e1c` (Trước cập nhật)** và nhánh **`feat/coach-d05-ftp-protocols` (Sau cập nhật, PR #46)** trên cấu trúc dữ liệu `UserProfile` / `TrainingPrefs`, bộ sinh buổi `cycleGenerator.ts` + `workoutBlocks.ts`, hồ sơ nghiên cứu [CR-2026-12-06-D05](../coaching-research/entries/2026-12-06-d05-ftp-testing-protocols.md), cùng **2 bộ ảnh đối chiếu** chụp trên khung di động `390px` (`@2x`, ẩn thanh điều hướng cố định khi chụp từng khối) với cùng bộ dữ liệu mẫu (`FTP = 220 W`, `Indoor FTP = 215 W`, `Cân nặng = 74 kg`, hồ sơ `power` + `hybrid`).

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm thay đổi

| Hạng mục | Trước (`2297e1c`) | Sau (`feat/coach-d05-ftp-protocols`) | Tệp chính |
|---|---|---|---|
| Mô hình & lưu trữ giao thức FTP | `UserProfile` chưa lưu lựa chọn bài test FTP; mặc định gán cứng `ramp_test` cho indoor và `outdoor_ftp_test` cho outdoor | Thêm `FtpTestProtocol` (`'ramp' \| 'coggan_20m' \| 'kolie_moore'`), archetype `kolie_moore_ftp_test`, đồng bộ qua `TrainingPrefs` (`training_prefs_json`, mặc định `'ramp'`) | [wattflow.ts](../../src/types/wattflow.ts), [storageMigration.ts](../../src/store/storageMigration.ts) |
| Khối bài tập & xuất `.ZWO`/`.ERG` | Chỉ có cấu trúc khối cho `ramp_test` (35p), `outdoor_ftp_test` (50p), `lthr_field_test`, `talk_test_benchmark` | Bổ sung 5 pha `kolie_moore_ftp_test` (`10m 50-65% + 10m 90-95% + 15m 98-102% + 10m 102-108% + 8m 45-55% = 53m`) kèm xuất `.ZWO`/`.ERG`; ngày test ngoài trời vẫn khoá an toàn về `20p Coggan` nếu đang chọn `Ramp` | [workoutBlocks.ts](../../src/utils/workoutBlocks.ts), [cycleGenerator.ts](../../src/data/cycleGenerator.ts) |
| Bộ chọn ở tab Vùng tập (`ZonesTab`) | Chỉ có ô nhập FTP, lịch sử đo và Indoor FTP | Bổ sung hàng nút chọn 3 giao thức (`Ramp Test 35p`, `20p Coggan 50p`, `Kolie Moore 53p`) kèm ghi chú công thức tính và nhóm người đạp phù hợp cho `sensorTier === 'power'` | [ZonesTab.tsx](../../src/components/ZonesTab.tsx) |
| Thẻ buổi test ở tab Hôm nay (`TodayTab`) | Không đổi trực tiếp được bài test ngay trên thẻ; ẩn `Cấu trúc buổi đạp` & `Dinh dưỡng trước giờ đạp` nếu buổi test diễn ra trong nhà | Thêm dải chuyển nhanh 3 giao thức ngay đầu thẻ test (tự khoá nút `Ramp Test` khi buổi diễn ra ngoài trời); hiển thị đầy đủ `Cấu trúc buổi đạp` và nhắc carb cho mọi buổi có `isFtpTest` | [TodayTab.tsx](../../src/components/TodayTab.tsx) |
| Câu chữ & đồng bộ hai ngôn ngữ | `outdoor_ftp_test` mới ghi ngữ cảnh ngoài trời | Cập nhật `outdoor_ftp_test` dùng chung cho indoor/outdoor (`Test FTP 20 phút (Coggan)`), thêm đầy đủ copy `kolie_moore_ftp_test` và mô tả giao thức `VI \| EN` đạt `npm run audit` | [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |

#### 1. Tab Vùng tập: Chọn Giao thức Đo FTP (`ZonesTab`)

![Before vs After Zones FTP Protocol](./assets/2026-12-06/ba-d05-01-zones-protocol.png)

- **Chủ động chọn cách đo khớp thể trạng & thế mạnh kỵ khí**: Ngay dưới khối hiển thị `220 W` (`2.97 W/kg`) và `Indoor FTP`, người dùng dùng Power Meter có thêm nhóm nút `Ramp Test 35p`, `20p Coggan 50p` và `Kolie Moore 53p` kích thước chạm `>= 44px` với trạng thái chọn nền Volt `#D4F34A`.
- **Công thức rõ ngay khi bấm**: Đường vạch trái Volt giải thích nhanh cách tính (`75% phút cuối`, `95% × 20p TT`, hoặc `TB 35-45p TTE`) cùng khuyến cáo an toàn khi chọn `Ramp Test` cho ngày test ngoài trời. *(Lưu ý nhỏ: với hồ sơ `hr` hoặc `rpe`, vùng chọn giao thức Power được ẩn gọn để giữ nguyên bài test `30m LTHR` và `Talk Test`.)*

#### 2. Tab Hôm nay: Đổi Giao thức Tức thì & Xem Đủ Pacing (`TodayTab`)

![Before vs After Today FTP Test](./assets/2026-12-06/ba-d05-02-today-kolie-moore.png)

- **Phổ khối công suất & tải dự kiến đổi theo bài test**: Bản trước gắn cố định `Ramp Test` (`35 min`, `~36 TSS · IF 0.85`). Ở bản mới khi chọn `Kolie Moore 53p`, thẻ buổi tập đổi ngay sang `Test FTP Kolie Moore (Baseline)` (`53 min`, `85-92 rpm`, `~73 TSS · IF 0.91`), vẽ 5 pha tỷ lệ (`10m 58%` → `10m 93%` → `15m 100%` → `10m 105%` → `8m 50%`), xuất trực tiếp tệp `.ZWO` / `.ERG`, và cập nhật dải mục tiêu `189-226 W` (`144-181 bpm`).
- **Mở khoá hướng dẫn pacing cho buổi test trong nhà**: Mục `Hướng dẫn thực hiện` nay hiện đầy đủ `Bài tập / Thư mục gợi ý (MyWhoosh)` (`Free Ride / Import .ZWO · 10m Z1-Z2 + 10m 90-95% + 15m 100% + 10m push + 8m Z1`), `Cấu trúc buổi đạp` từng đoạn và `Dinh dưỡng trước giờ đạp` cho mọi buổi có `isFtpTest` bất kể indoor hay outdoor.

### Cải tiến nền (Dữ liệu, Thư viện & Kiểm tra tự động)

- **Tương thích ngược không cần migration SQL mới ([storageMigration.ts](../../src/store/storageMigration.ts))**: Trường `ftpTestProtocol` được nối vào `TrainingPrefs`, lưu trong cột `public.profiles.training_prefs_json` hiện có trên Supabase; mọi hồ sơ cũ hay giá trị lạ đều mặc định an toàn về `'ramp'`.
- **Chốt an toàn giao thông ngoài trời ([cycleGenerator.ts](../../src/data/cycleGenerator.ts))**: Nếu người đạp chọn `'ramp'` nhưng ngày test rơi vào lịch ngoài trời (`dayType === 'outdoor'`), `buildThresholdTestTemplate()` tự giữ `outdoor_ftp_test` (`20p Coggan`), còn trên thẻ `TodayTab` nút `Ramp Test` tự chuyển trạng thái khoá kèm dòng chú thích ngắn. Khi bật `rainOverride: 'indoor_equiv'` trong ngày test ngoài trời, hệ thống giữ nguyên buổi test trong nhà thay vì thay bằng `indoor_tempo_equiv`.
- **Giữ nguyên thời lượng chuẩn & cảnh báo vượt trần ngày ([cycleGenerator.ts](../../src/data/cycleGenerator.ts), [storageMigration.ts](../../src/store/storageMigration.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx))**: Không cắt ngắn thời lượng bài test (`53m`/`50m`/`45m`/`34m`/`35m`) khi `weekdayCapMin < 53` để đồng nhất giữa biểu đồ khối, `SessionTimer` và file `.ZWO`/`.ERG`, đồng thời hiện dòng nhắc màu hổ phách khi bài test vượt trần phút trong ngày; khử trùng mảng `weeklyDays` trong `sanitizeV2Data()` và trung tính hoá nhãn mốc `Tuần 1 · Test FTP`.
- **Kiểm tra đa lớp**: Đạt `npm run test:engine`, `npm run typecheck`, `tsc -p tsconfig.api.json --noEmit`, `npm run build`, `npm run audit`, `npm run test:sync-emails`, `validate-research.mjs validate --strict-vi`, bộ test Node esbuild 18 assertions (`parseTrainingPrefs`, 3 giao thức Tuần 1, fallback ngoài trời, cách ly `HR`/`RPE`, nội dung `.ZWO`/`.ERG`), cùng Playwright kiểm tra 25 cấu hình (`320-1440px`, `VI | EN`, cộng `667×375`) cho `0` lỗi console, `0px` tràn ngang, `0` chồng lấn và mọi nút `>= 44px`.

---

## English {#english}

Visual and functional comparison between **`2297e1c` (Before)** and branch **`feat/coach-d05-ftp-protocols` (After, PR #46)** across the `UserProfile` / `TrainingPrefs` model, `cycleGenerator.ts` + `workoutBlocks.ts`, research entry [CR-2026-12-06-D05](../coaching-research/entries/2026-12-06-d05-ftp-testing-protocols.md), and **2 paired mobile composites** (`390px @ 2x`, fixed navigation chrome hidden per section capture) using identical seeded state (`FTP = 220 W`, `Indoor FTP = 215 W`, `Weight = 74 kg`, `power` + `hybrid` tier).

### Executive Summary

| Area | Before (`2297e1c`) | After (`feat/coach-d05-ftp-protocols`) | Key Files |
|---|---|---|---|
| Data Model & Prefs Persistence | `UserProfile` lacked protocol choice; indoor Week 1 forced `ramp_test` and outdoor forced `outdoor_ftp_test` | Added `FtpTestProtocol` (`'ramp' \| 'coggan_20m' \| 'kolie_moore'`), `kolie_moore_ftp_test` archetype, persisted via `TrainingPrefs` (`training_prefs_json`, defaulting safely to `'ramp'`) | [wattflow.ts](../../src/types/wattflow.ts), [storageMigration.ts](../../src/store/storageMigration.ts) |
| Workout Blocks & `.ZWO`/`.ERG` Export | Built blocks only for `ramp_test` (35m), `outdoor_ftp_test` (50m), `lthr_field_test`, and `talk_test_benchmark` | Added 5-block `kolie_moore_ftp_test` (`10m 50-65% + 10m 90-95% + 15m 98-102% + 10m 102-108% + 8m 45-55% = 53m`) with valid `.ZWO`/`.ERG` exports; outdoor test days safely fall back to `20m Coggan` when `ramp` is saved | [workoutBlocks.ts](../../src/utils/workoutBlocks.ts), [cycleGenerator.ts](../../src/data/cycleGenerator.ts) |
| Protocol Picker (`ZonesTab`) | Displayed FTP readout, history, and Indoor FTP only | Added 3-pill protocol switcher (`Ramp Test 35m`, `20m Coggan 50m`, `Kolie Moore 53m`) with Volt formula cue and rider guidance for `sensorTier === 'power'` | [ZonesTab.tsx](../../src/components/ZonesTab.tsx) |
| Test Day Controls (`TodayTab`) | No inline way to change FTP protocol on Week 1 test day; hid `Ride Structure` and `Pre-Ride Fueling` when test ran indoors | Added compact inline 3-protocol switcher in the guided card header (disabling `Ramp Test` on outdoor days); enabled `Ride Structure` and `Pre-Ride Fueling` whenever `selectedDay.isFtpTest` is true | [TodayTab.tsx](../../src/components/TodayTab.tsx) |
| Bilingual Copy (`VI \| EN`) | `outdoor_ftp_test` copy assumed outdoor-only roads | Unified `outdoor_ftp_test` for indoor/outdoor use (`20-Min Coggan FTP Test`) and added `kolie_moore_ftp_test` plus localized protocol formulas passing `npm run audit` | [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |

### Screen-by-Screen Changes

1. **Zones Tab: FTP Protocol Selector (`ZonesTab`)** ([ba-d05-01-zones-protocol.png](./assets/2026-12-06/ba-d05-01-zones-protocol.png)): Adds three `>= 44px` tactile pills directly beneath Indoor FTP for power riders (`Ramp Test 35m`, `20m Coggan 50m`, `Kolie Moore 53m`) with high-contrast `#D4F34A` / `#0C0D0F` active state and a flat Volt left-border callout stating the calculation formula (`75% best 1m`, `95% × 20m TT`, or `35-45m TTE avg`) and safety note. *(Hidden for `hr` and `rpe` sensor tiers so `30m LTHR` and `Talk Test` remain untouched.)*
2. **Today Tab: Instant Protocol Switcher, Power Blocks & Pacing Guide (`TodayTab`)** ([ba-d05-02-today-kolie-moore.png](./assets/2026-12-06/ba-d05-02-today-kolie-moore.png)): Switching from `Ramp Test` (`35 min`, `~36 TSS · IF 0.85`) to `Kolie Moore` (`53 min`, `~73 TSS · IF 0.91`) immediately updates the proportional 5-phase power bar (`10m 58%`, `10m 93%`, `15m 100%`, `10m 105%`, `8m 50%`), `.ZWO` / `.ERG` file export, zone targets (`189-226 W`, `144-181 bpm`), MyWhoosh/Zwift workout instructions, `Ride Structure`, and `Pre-Ride Fueling` inside `Step-by-Step Guide`. On outdoor test days, the `Ramp Test` pill stays visibly disabled with an explicit road-safety note while defaulting to `20m Coggan`.

### Under-the-Hood Improvements

- **Zero-downtime persistence ([storageMigration.ts](../../src/store/storageMigration.ts)):** `ftpTestProtocol` rides inside existing `TrainingPrefs` (`public.profiles.training_prefs_json` on Supabase), requiring no extra database migration and safely falling back to `'ramp'` for all legacy local caches and unknown values. Also deduplicates `weeklyDays` before minimum-count validation.
- **Full-duration test integrity & rain resilience ([cycleGenerator.ts](../../src/data/cycleGenerator.ts), [TodayTab.tsx](../../src/components/TodayTab.tsx)):** Fixed-structure threshold tests retain their full protocol duration (`53m`/`50m`/`45m`/`34m`/`35m`) even when `weekdayCapMin < 53` so card metrics, `SessionTimer`, power blocks, and `.ZWO`/`.ERG` exports never contradict, surfacing a non-blocking amber warning when a test exceeds the daily cap. Rain overrides set to `indoor_equiv` on an outdoor test day preserve the indoor threshold test rather than replacing it with `indoor_tempo_equiv`, and the Week 1 FTP milestone label is now protocol-neutral (`Week 1 · Baseline FTP`).
- **Automated & visual verification:** Passed `npm run test:engine`, `npm run typecheck`, `tsc -p tsconfig.api.json --noEmit`, `npm run build`, `npm run audit`, `npm run test:sync-emails`, `validate-research.mjs validate --strict-vi`, 18 Node esbuild unit assertions (`parseTrainingPrefs`, all 3 Week 1 test protocols, outdoor Ramp safety fallback, HR/RPE isolation, `.ZWO`/`.ERG` file output), and Playwright DOM checks across 25 viewport configurations (`320-1440px`, `VI | EN`, plus `667×375`) with zero console errors, zero horizontal overflow, zero sibling overlap, and all interactive targets `>= 44px`. *(Before/After PNG inspection performed by a fresh same-vendor Gemini subagent; interactive `:hover`/`:focus-visible` states verified in DOM checks rather than static screenshots.)*
