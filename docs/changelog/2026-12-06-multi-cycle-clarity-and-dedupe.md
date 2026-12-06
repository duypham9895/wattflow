# 2026-12-06: Gỡ Trùng Mùa 1 & Làm Rõ Lộ Trình Đa Chu Kỳ (`fix/multi-cycle-clarity-and-dedupe`)

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu hai bản build **`6b9f929` (Trước cập nhật)** và nhánh **`fix/multi-cycle-clarity-and-dedupe` (Sau cập nhật)** trên **9 tệp mã nguồn** (`+338 / -52` dòng) cùng **5 cặp ảnh đối chiếu** chụp trên khung iPhone `390×844` (`@2x`) với cùng bộ dữ liệu mẫu.

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm thay đổi

| Hạng mục | Trước (`6b9f929`) | Sau (`fix/multi-cycle-clarity-and-dedupe`) | Tệp chính |
|---|---|---|---|
| Dọn bản sao Mùa 1 | Chỉ phòng trùng khi tài khoản mới seed lần đầu; các bản sao cũ còn kẹt trên máy chủ chưa tự dọn | Tự kiểm `workout_logs` và `custom_swaps_json`, giữ 1 bản chính và xoá an toàn các bản Mùa 1 trùng rỗng cũ | [api/bootstrap.ts](../../api/bootstrap.ts) |
| Chuẩn hoá trạng thái `active` | Khi mở mùa mới từ lúc đang xem mùa cũ, chỉ đóng mùa đang xem và có thể để sót mùa đang chạy | Luôn đóng toàn bộ mùa đang `active` kèm kiểm tra lỗi trước khi chèn mùa mới | [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx) |
| Điều hướng & Bối cảnh Lộ trình | Tên mùa ở tab Hôm nay chỉ là chữ tĩnh; danh sách Lộ trình chỉ hiện tên mùa nên khó phân biệt | Biến tên mùa thành nút mở thẳng Lộ trình (giữ nút Chính không chạm mép dưới); thêm dòng ngày tháng và mục tiêu cân nặng dưới mỗi mùa | [TodayTab.tsx](../../src/components/TodayTab.tsx), [PlanTab.tsx](../../src/components/PlanTab.tsx), [App.tsx](../../src/App.tsx) |
| Gợi ý sau 16 tuần & Chế độ lặp | Cuối Lộ trình dừng đột ngột sau Tuần 16; Onboarding hiện nhãn `4w` thô cho chu kỳ lặp | Thêm khối giải thích cuối danh sách tuần (`Sau tuần 16` hoặc `Tự lặp lại mỗi 4 tuần`), mở nút nối tiếp khi gần cuối mùa; đổi nhãn Onboarding sang `Lặp 4 tuần` | [PlanTab.tsx](../../src/components/PlanTab.tsx), [NewCycleModal.tsx](../../src/components/NewCycleModal.tsx), [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx) |
| Ngữ điệu & Kiểm soát (`A1–A5`) | Chưa có copy giải thích chuyển mùa và giữ lịch sử | Bổ sung bản dịch `VI \| EN` đạt `npm run audit` (`0` lỗi) | [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |

#### 1. Tab Hôm nay: Liên kết Chu kỳ & Chiều cao Nút Chính (`TodayTab`)

![Before vs After TodayTab](./assets/2026-12-06/ba-01-today.png)

- **Chuyển tên mùa thành nút bấm tới Lộ trình**: Nút `"Nền tảng & Giảm cân 16 Tuần (Mùa 1) >"` đạt vùng chạm tối thiểu `44px` và mở thẳng sang tab `Lộ trình` khi bấm.
- **Giữ nút Chính trên nếp gấp**: Đưa badge `"0 tuần | Ngày Đo FTP"` lên ngang hàng `"Tuần 1 / 16"` và thu nhẹ khoảng cách đầu trang để bù chiều cao nút bấm mới, nhờ vậy nút `"✓ Hoàn thành buổi tập"` ở bản mới hiển thị trọn vẹn phía trên thanh điều hướng đáy.

#### 2. Tab Lộ trình: Chi tiết từng Mùa trong Danh sách (`PlanTab`)

![Before vs After Plan Selector](./assets/2026-12-06/ba-02-plan-top.png)

- **Thêm dòng thời gian và cân nặng mục tiêu**: Ngay dưới tên mùa hiển thị rõ `"07/12/2026 – 28/03/2027"` và `"· 83.0 → 75.0 kg"` (hoặc mốc bắt đầu và mức cân giữ nguyên với chu kỳ lặp 4 tuần), tách biệt từng mùa ngay cả khi cùng tên mẫu.
- **Chống rơi đơn vị `"kg"` lẻ dòng & An toàn màn nhỏ**: Nhóm từng phần sau dấu `·` bằng `whitespace-nowrap` để cụm `"· 83.0 → 75.0 kg"` đi liền nhau trên dòng thứ hai ở khung `390px`, đồng thời vẫn cho phép phần ngày tháng tự xuống dòng nếu gặp khung `320px` tiếng Anh. *(Lưu ý: danh sách các buổi tập phía dưới vẫn cuộn qua bên dưới thanh điều hướng đáy.)*

#### 3. Tab Lộ trình: Khối Nối tiếp Sau Tuần 16 (`PlanTab`)

![Before vs After Plan Week 16](./assets/2026-12-06/ba-03-plan-after-w16.png)

- **Hiển thị rõ hướng đi sau tuần cuối**: Ngay dưới Tuần 16 (dữ liệu mẫu lùi về tuần cuối để đối chiếu), bản mới bổ sung khối vạch volt `"Sau tuần 16 (từ 07/12/2026)"` giải thích lịch sử tập, cân nặng và FTP vẫn giữ nguyên để nối sang Duy trì 4 tuần lặp, Siết mỡ thêm hoặc Nâng FTP 12 tuần.
- **Nút hành động xuất hiện đúng lúc**: Nút `"Chọn chu kỳ tiếp theo"` chỉ mở ở khối này khi đã tới tuần cuối hoặc kết thúc mùa, tránh người dùng bấm kết thúc sớm ngoài ý muốn khi mới ở Tuần 1.

#### 4. Modal Tạo Chu kỳ Mới: Cảnh báo Đóng Mùa & Giữ Dữ liệu (`NewCycleModal`)

![Before vs After NewCycleModal](./assets/2026-12-06/ba-04-new-cycle-modal.png)

- **Cảnh báo trước khi bấm Tạo**: Ngay phía trên cặp nút `"Huỷ"` / `"Tạo & Kích hoạt"` (cuộn xuống đáy `<dialog>` trong khung chụp), bản mới hiện khung nhắc vạch vàng cam báo trước tên mùa đang chạy sẽ chuyển sang `"Hoàn tất"` nhưng toàn bộ buổi tập, cân nặng và FTP vẫn được bảo toàn.
- **Tự gợi ý ngày & Bỏ kẹt nhập liệu**: Chỉ tự điền ngày hôm sau ngày kết thúc khi chu kỳ đang chạy (`status === 'active'`) bước vào 7 ngày cuối; khi chọn `Duy trì Phong độ`, xác thực theo cân nặng hiện tại nên không bị kẹt nếu ô mục tiêu trước đó bị xoá trống.

#### 5. Onboarding Bước 3: Nhãn Chu kỳ Lặp 4 Tuần (`OnboardingWizard`)

![Before vs After Onboarding Step 3](./assets/2026-12-06/ba-05-onboarding-step3.png)

- **Thay nhãn cứng `"4w"` bằng nhãn bản địa hoá**: Các hàng mẫu ở Bước 3 chuyển sang dùng nhãn theo ngôn ngữ hiển thị (`"16 tuần"`, `"8 tuần"`, `"12 tuần"`, `"Lặp 4 tuần"` ở tiếng Việt; `"4w loop"` ở tiếng Anh), giúp người dùng mới nhận ra ngay chế độ lặp vô hạn ngay từ bước chọn chu kỳ đầu.

### Cải tiến nền (Dữ liệu, Trạng thái & Kiểm tra tự động)

- **Tự dọn bản sao Mùa 1 an toàn ([api/bootstrap.ts](../../api/bootstrap.ts))**: Giữ nguyên `upsert` idempotent khi khởi tạo lần đầu, đồng thời bổ sung bộ lọc bản sao Mùa 1 ở nhánh người dùng đã có nhiều chu kỳ: truy vấn `workout_logs` theo `cycle_id`, chấm thứ tự giữ bản chính (`có nhiều log nhất -> có đổi lịch/ngày mưa -> id trùng user.id -> tạo sớm nhất`), và chỉ xoá các bản sao trùng khớp hoàn toàn có `0` log và `custom_swaps_json` rỗng (`isEmptySwaps()`). Nếu truy vấn log lỗi (`dupLogsErr`) thì bỏ qua bước dọn sạch để không xoá nhầm dữ liệu thật, và kiểm tra lỗi sau lệnh xoá (`cleanupErr`).
- **Khoá quy tắc chỉ một chu kỳ `active` ([useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx))**: Trong `createNewCycle()`, tổng kết và đóng đúng chu kỳ đang chạy (`status === 'active'`) cộng với mọi dòng `active` khác ở cả state máy lẫn bảng `cycles` trên máy chủ, kiểm tra `{ error }` của hai lệnh `.update()` trước khi chạy `.insert()`, kể cả khi người dùng đang mở xem một mùa `Hoàn tất` cũ hơn.
- **Kiểm tra đa lớp**: Xác minh `npm run typecheck`, `tsc -p tsconfig.api.json --noEmit`, `npm run build`, `npm run audit` (`27` tệp nguồn, `0` lỗi), 4 kịch bản unit test cho `api/bootstrap.ts`, và Playwright trên 6 kích thước (`320px` đến `1440px`, `VI | EN`) với `0` lỗi console/trang và `<= 0.5px` chồng lấn phần tử.

---

## English {#english}

Visual and functional comparison between **`6b9f929` (Before)** and **`fix/multi-cycle-clarity-and-dedupe` (After)** across **9 source files** (`+338 / -52` lines) and **5 paired composites** captured on a `390×844` (`@2x`) mobile viewport with identical fixture data.

### Executive Summary

| Area | Before (`6b9f929`) | After (`fix/multi-cycle-clarity-and-dedupe`) | Key Files |
|---|---|---|---|
| Season 1 Deduplication | Prevented future seed races on empty accounts; existing duplicate rows in cloud storage remained | Verifies `workout_logs` and `custom_swaps_json`, preserves the canonical row, and safely deletes empty duplicate Season 1 rows | [api/bootstrap.ts](../../api/bootstrap.ts) |
| Single-Active-Cycle Invariant | Creating a season while previewing an older completed season could leave the running season `active` | Marks every active cycle `completed` locally and verifies remote updates succeed before inserting the new active season | [useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx) |
| Today-to-Plan Link & Metadata | Season label on Today was plain text; Plan selector rows showed identical titles without dates or targets | Converts season title into a `>= 44px` Plan shortcut without clipping the primary CTA; adds date range and weight goal sublines | [TodayTab.tsx](../../src/components/TodayTab.tsx), [PlanTab.tsx](../../src/components/PlanTab.tsx), [App.tsx](../../src/App.tsx) |
| Post-Week-16 Continuation | Plan list ended abruptly after Week 16; Onboarding Step 3 displayed raw `4w` for the repeating loop | Adds contextual `After Week 16` / `Repeats automatically every 4 weeks` section and localized `Lặp 4 tuần` / `4w loop` badge | [PlanTab.tsx](../../src/components/PlanTab.tsx), [NewCycleModal.tsx](../../src/components/NewCycleModal.tsx), [OnboardingWizard.tsx](../../src/components/OnboardingWizard.tsx) |
| Copy & Audit (`A1–A5`) | No transition guidance inside Plan or New Cycle dialog | Added bilingual `VI \| EN` copy passing `npm run audit` (`0` violations) | [vi.ts](../../src/i18n/vi.ts), [en.ts](../../src/i18n/en.ts) |

### Screen-by-Screen Changes

1. **Today Header & Primary CTA Clearance (`TodayTab`)** ([ba-01-today.png](./assets/2026-12-06/ba-01-today.png)): Turned the season subtitle below `"Tuần 1 / 16"` into a `44px`-tall button (`chevron-right`) opening the Plan tab, while moving `"0 tuần | Ngày Đo FTP"` inline onto the week heading row so the primary `"✓ Hoàn thành buổi tập"` CTA stays fully clear above the bottom nav bar.
2. **Plan Season Selector Metadata (`PlanTab`)** ([ba-02-plan-top.png](./assets/2026-12-06/ba-02-plan-top.png)): Added a tabular subline under each season title showing exact start/end dates and start/target weight (`"07/12/2026 – 28/03/2027 · 83.0 → 75.0 kg"`, or repeating hold target), keeping `"· 83.0 → 75.0 kg"` glued with `whitespace-nowrap` (`idx > 0`) while letting long English date strings wrap cleanly on narrow `320px` screens. *(Week 1 rows extend beneath the bottom nav bar as before.)*
3. **Post-Week-16 Guidance Block (`PlanTab`)** ([ba-03-plan-after-w16.png](./assets/2026-12-06/ba-03-plan-after-w16.png)): Added a volt-bordered section beneath Phase 4 explaining that workout logs, weigh-ins, and FTP stay intact after Week 16 (`"Sau tuần 16 (từ 07/12/2026)"`), surfacing the `"Chọn chu kỳ tiếp theo"` CTA only when near or past the final week (and showing `"Tự lặp lại mỗi 4 tuần"` on Maintenance loops).
4. **New Cycle Modal Warning & Submit Hardening (`NewCycleModal`)** ([ba-04-new-cycle-modal.png](./assets/2026-12-06/ba-04-new-cycle-modal.png)): Added an amber callout above the action bar (shown inside the scrolled `<dialog>` bottom) warning that starting early marks the running season as `Completed` while preserving all logged rides, weights, and FTP; auto-suggests `endDate + 1` only when an active non-repeating cycle is in its final week; and validates `effectiveTarget = currentWeightKg` for `maintenance_4w` so a cleared/stale target weight input cannot silently block submission.
5. **Onboarding Step 3 Loop Badge (`OnboardingWizard`)** ([ba-05-onboarding-step3.png](./assets/2026-12-06/ba-05-onboarding-step3.png)): Replaced hardcoded `{totalWeeks}w` badges with localized `copy.badge` strings so the 4-week maintenance loop displays `"Lặp 4 tuần"` (`"4w loop"` in English) right during initial setup.

### Under-the-Hood Improvements

- **Zero-Data-Loss Seed Deduplication ([api/bootstrap.ts](../../api/bootstrap.ts))**: Preserves `id: user.id` idempotent seed upserts and full database error checks while adding a guarded cleanup pass when multiple identical unedited Mùa 1 active rows exist: queries `workout_logs`, picks one keeper by `(log count -> non-empty custom_swaps_json -> id === user.id -> earliest created_at)`, skips cleanup safely if the log check errors (`dupLogsErr`), and deletes only matching duplicates that have `0` logs and empty `isEmptySwaps()` payloads (throwing on `cleanupErr`).
- **Single-Active-Cycle Guard ([useWattFlowStore.tsx](../../src/store/useWattFlowStore.tsx))**: Updated `createNewCycle()` to summarize and close the running `active` cycle plus any other `active` cycles in React state and check `{ error }` on both remote `.update()` calls before running `.insert()`, even when launched while inspecting an older completed cycle.
- **Automated Verification**: Verified green `npm run typecheck`, `tsc -p tsconfig.api.json --noEmit`, `npm run build`, `npm run audit` (`27` files, `0` violations), 4 compiled unit test scenarios for `api/bootstrap.ts`, and Playwright checks across `320px–1440px` (`VI | EN`) with zero console/page errors, zero horizontal overflow, and `<= 0.5px` sibling overlap.
