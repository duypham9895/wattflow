# 2026-12-07: Đốt Năng Lượng kJ Thực Tế, Phân Trang Strava 7 Ngày & Bộ Kiểm Thử Kịch Bản / E2E (`feat/m1-kj-burn-strava-sync`)

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`3403294` (`origin/main`, Trước nâng cấp)** và **`feat/m1-kj-burn-strava-sync` (Sau nâng cấp)** trên khung di động `390×844 @ 2x` và kiểm thử đa kịch bản (`S9–S10`, `E2E-3`, `E2E-7`) với cùng bộ dữ liệu mẫu (`74.0 kg`, `FTP 220 W`, 5 buổi `.FIT` Power Meter `1.134 kJ/buổi`) và `0` lỗi console hay pageerror.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`3403294`) | Sau (`feat/m1-kj-burn-strava-sync`) | Tệp chính |
|---|---|---|---|
| Năng lượng đạp thực tế từ kJ (`calcNutrition`) | TDEE chỉ ước tính tĩnh theo số phút tuần và `68% FTP` | Bổ sung `computeRecentDailyRideBurnKcal` tổng hợp 14 ngày gần nhất từ kJ đo thật trên `.FIT`/Strava (loại bản ghi hết hạn 7 ngày và chống đếm trùng `logs`), kẹp biên `[0.5x, 2.2x]` lọc nhiễu cảm biến | [physiology.ts](../../src/utils/physiology.ts), [ZonesTab.tsx](../../src/components/ZonesTab.tsx) |
| Hiển thị nguồn năng lượng đo thật (`ZonesTab`) | Không phân biệt năng lượng ước tính tuần với kJ thực tế | Hiện chỉ báo viền xanh 1 dòng `Theo kJ thực tế {days} ngày gần đây` ngay dưới phụ đề dinh dưỡng và giữ cân xứng lưới `2×2` BMR/TDEE | [ZonesTab.tsx](../../src/components/ZonesTab.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| Đồng bộ Strava 7 ngày tuân thủ chính sách (`#17`) | Gọi 1 trang `per_page=50`, thiếu `Cache-Control: private, no-store` | Tách `fetchStravaCyclingActivitiesWindow` phân trang có chặn (`1..3` trang × `50`, dừng sớm), lọc `device_watts === true`, giữ `kilojoules`/`weighted_average_watts` và hạn 7 ngày | [sync.ts](../../api/strava/sync.ts) |
| Kiểm thử kịch bản người dùng & Playwright E2E (`M1 + M2`) | Chưa có bộ kiểm thử kịch bản hành vi người đạp và E2E trình duyệt chạy trong npm script | Thêm `test-user-scenarios.mjs` (`S9` D05 giao thức đo FTP + `S10` 45 ngày PMC & kJ burn), `test-e2e-playwright.py` (`E2E-3` + `E2E-7` ở `390px` & `1280px`) và mở rộng `test-cloud-connectors.mjs` | [test-user-scenarios.mjs](../../scripts/test-user-scenarios.mjs), [test-e2e-playwright.py](../../scripts/test-e2e-playwright.py), [test-cloud-connectors.mjs](../../scripts/test-cloud-connectors.mjs), [ci.yml](../../.github/workflows/ci.yml) |

### Đối chiếu từng màn hình (`390×844 @ 2x`)

#### 1. Tab Vùng tập (`ZonesTab`): TDEE cập nhật theo kJ thực tế 5 ngày (`2.386 → 2.426 kcal`)

![Before vs After ZonesTab Measured kJ TDEE](./assets/2026-12-07/ba-01-m1-zones-kj-burn.png)

- **TDEE và Calo mục tiêu nhảy đúng theo công suất đo thật**: Với cùng 5 buổi `.FIT` (`1.134 kJ/buổi` trong 14 ngày gần nhất), cột `TDEE (ước tính tuần)` tăng từ `2.386 kcal` (`Nền 2.021 + Đạp ~365 kcal`) ở bản trước bên trái lên `2.426 kcal` (`Nền 2.021 + Đạp ~405 kcal`) ở bản mới bên phải, kéo `Calo mục tiêu mỗi ngày` của chu kỳ Endurance từ `2.386 kcal/ngày` lên `2.426 kcal/ngày` trong khi `BMR` (`1.684 kcal`) và `Mục tiêu Đạm` (`118–141 g`) giữ nguyên chính xác.
- **Chỉ báo 1 dòng cân xứng trên lưới `2×2`**: Thanh viền xanh `Theo kJ thực tế 5 ngày gần đây` đặt trọn chiều ngang dưới phụ đề dinh dưỡng nên bốn ô `BMR`, `TDEE`, `Calo mục tiêu`, `Protein` giữ chiều cao cân đối, không rớt chữ xuống dòng ở cột hẹp.
- **Ghi chú khung chụp**: Vì bản mới thêm 1 dòng chỉ báo (`~38px`) phía trên bảng nên khi cuộn chạm đáy trang ở `390×844`, hàng tiêu đề `Z2 · Đốt mỡ nền tảng` ở mép trên trôi qua sau thanh đầu trang mờ trong khi dòng mô tả bên dưới vẫn rõ nét; toàn bộ khối `Dinh dưỡng & Calo theo Chu kỳ` và `BottomNav` hiển thị đầy đủ không cắt chữ.

### Cải tiến nền (Chống đếm trùng `activities × logs`, kẹp nhiễu cảm biến & phân trang Strava)

- **Chống đếm trùng khi cùng ngày vừa có file `.FIT` vừa có log thủ công/Strava (`physiology.ts`)**: `computeRecentDailyRideBurnKcal` ưu tiên tổng hợp `kilojoules` (hoặc `avgWatts × movingSec / 1000` khi có Power Meter thật) từ `activities` còn hạn trên từng ngày `workoutDate`, và chỉ rơi về `log.calories` với những ngày chưa có năng lượng từ `activities`, qua đó tránh cộng đúp tải năng lượng trong ngày.
- **Kẹp nhiễu cảm biến (`[0.5×, 2.2×]`)**: Nếu file ngoại vi ghi nhận công suất/calo bất thường vượt quá `2,2×` hoặc dưới `0,5×` mức ước tính kế hoạch, `calcNutrition` tự động giới hạn biên an toàn để tránh gợi ý ăn thiếu hoặc dư quá đà.
- **Xác minh tự động giao thức đo FTP D05 (`#23`) & đồng bộ 7 ngày (`#17`)**: Bộ kiểm thử mới chạy song song hai ngôn ngữ `VI | EN`, khóa an toàn Ramp Test ngoài trời (tự rơi về `20p Coggan`), giữ nguyên thời lượng `53p` của Kolie Moore kèm cảnh báo vượt trần ngày, và xác nhận Strava chỉ lấy tối đa 3 trang × 50 buổi trong cửa sổ 7 ngày.

---

## English {#english}

Visual and functional comparison between **`3403294` (`origin/main`, Before)** and **`feat/m1-kj-burn-strava-sync` (After)** captured on a `390×844 @ 2x` mobile viewport alongside automated user scenarios (`S9–S10`) and browser E2E flows (`E2E-3`, `E2E-7`) using identical fixture data (`74.0 kg`, `FTP 220 W`, five `1,134 kJ` power-meter `.FIT` rides) with zero console or page errors.

### Executive Summary

| Area | Before (`3403294`) | After (`feat/m1-kj-burn-strava-sync`) | Key Files |
|---|---|---|---|
| Measured kJ Ride Burn (`calcNutrition`) | TDEE estimated ride energy strictly from weekly minutes and `68% FTP` | Added `computeRecentDailyRideBurnKcal` over a trailing 14-day window using power-meter `kJ` (excluding expired 7d Strava cache & deduplicating overlapping logs), clamped within `[0.5x, 2.2x]` planned ride burn | [physiology.ts](../../src/utils/physiology.ts), [ZonesTab.tsx](../../src/components/ZonesTab.tsx) |
| Measured kJ Indicator (`ZonesTab`) | No distinction between static weekly estimate and measured kJ data | Added a full-width green-bordered indicator (`Based on {days}-day measured ride kJ`) above the symmetric 2×2 BMR/TDEE grid | [ZonesTab.tsx](../../src/components/ZonesTab.tsx), [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |
| Strava 7d Policy-Compliant Pagination (`#17`) | Single-page `per_page=50` fetch without `Cache-Control: private, no-store` | Extracted bounded pagination (`1..3` pages × `50`, early exit), enforced `device_watts === true`, extracted `kilojoules`/`weighted_average_watts`, and set 7d transient expiry | [sync.ts](../../api/strava/sync.ts) |
| User Scenarios & Playwright E2E Suite (`M1 + M2`) | No automated scenario suite or browser E2E script in npm scripts / CI | Added `test-user-scenarios.mjs` (`S9` D05 FTP safety + `S10` 45d PMC & kJ burn), `test-e2e-playwright.py` (`E2E-3` + `E2E-7` at `390px` & `1280px`), and expanded `test-cloud-connectors.mjs` | [test-user-scenarios.mjs](../../scripts/test-user-scenarios.mjs), [test-e2e-playwright.py](../../scripts/test-e2e-playwright.py), [test-cloud-connectors.mjs](../../scripts/test-cloud-connectors.mjs), [ci.yml](../../.github/workflows/ci.yml) |

### Screen-by-Screen Changes

1. **Zones Tab (`ZonesTab`) Measured kJ TDEE Delta (`390×844 @ 2x`)** ([ba-01-m1-zones-kj-burn.png](./assets/2026-12-07/ba-01-m1-zones-kj-burn.png)):
   - With five `1,134 kJ` rides seeded across the past 14 days, `TDEE (weekly ride est.)` updates dynamically from `2,386 kcal` (`Base 2,021 + Ride ~365 kcal`) on the Before baseline to `2,426 kcal` (`Base 2,021 + Ride ~405 kcal`) on the After build, raising the Endurance target from `2,386` to `2,426 kcal/day` while holding BMR (`1,684 kcal`) and Protein (`118–141 g`) steady.
   - Placing the measured-kJ badge full-width directly beneath the Nutrition subtitle preserves a balanced 2×2 grid without narrow-column line wrapping. *Frame note:* because the extra single-line badge adds ~38px height when scrolled to the bottom of `ZonesTab`, the `Z2` zone title above scrolls slightly behind the translucent header in the After panel while the entire Nutrition section and bottom bar render cleanly with zero overlaps or cutoffs.

### Under-the-Hood Engineering & Reliability

- **Date-Level Energy Deduplication & Sensor Spike Guard (`physiology.ts`)**: `computeRecentDailyRideBurnKcal` prioritizes `kilojoules` (or real power-meter `avgWatts × movingSec / 1000`) from non-expired `RideActivity` records per calendar date and falls back to `WorkoutLog.calories` only on dates with no activity energy entry, eliminating double-counting when rides appear in both collections. Corrupted telemetry outliers are bounded to `[0.5x, 2.2x]` of planned ride burn.
- **Automated M1 & M2 Regression Coverage (`S9–S10`, `E2E-3`, `E2E-7`)**: Verified outdoor road-safety fallback (`ramp` -> `outdoor_ftp_test`), full 53-minute Kolie Moore block integrity with `weekdayCapMin = 45` cap warnings across `TodayTab` and `SessionTimer`, Strava 7-day pagination/TTL enforcement, and 45-day `.FIT` PMC convergence (`CTL`/`ATL`/`TSB`).
