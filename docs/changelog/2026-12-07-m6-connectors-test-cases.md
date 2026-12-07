# 2026-12-07: Gia Cố Garmin/Wahoo OAuth Retry, Webhook TSS & Ma Trận 30 Test Case (`feat/m6-connector-hardening-test-cases`)

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đợt cập nhật này chỉ thay đổi phần backend connector (`api/garmin.ts`, `api/wahoo.ts`), bộ kiểm thử giả lập HTTP (`scripts/test-cloud-connectors.mjs`) và tài liệu kỹ thuật/lộ trình (`UI N/A` nên không phát sinh ảnh chụp Before & After).

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp (`UI N/A`)

| Hạng mục | Trước (`36a4d99`) | Sau (`feat/m6-connector-hardening-test-cases`) | Tệp chính |
|---|---|---|---|
| Làm mới phiên OAuth Garmin & Retry `401` (`#41`) | `push-plan` chỉ đọc token hiện hành, không tự làm mới khi cận hạn `5 phút` hay thử lại khi gặp `401` | Thêm `ensureFreshGarminToken` (ngưỡng `<= 300 giây`) và `pushGarminWorkoutsWithRetry` tự làm mới + thử lại `1` lần khi gặp HTTP `401` | [garmin.ts](../../api/garmin.ts) |
| Webhook Garmin tính chuẩn `IF/TSS` theo FTP (`#41`) | Hoạt động power từ Garmin webhook lưu với `tss: null` và `intensity_factor: null` | Thêm `enrichGarminActivityRowWithFtp` kết nối `fetchLatestUserFtp` để tính `IF` và `TSS` cho buổi có đồng hồ công suất (`tss_source = 'power'`) | [garmin.ts](../../api/garmin.ts) |
| Wahoo đồng bộ 50 buổi & phục hồi `401` (`#41`) | `sync` dùng `per_page=30` và chưa thử lại khi token vừa hết hiệu lực | Nâng `per_page=50`, thêm `fetchWahooWorkoutsWithRetry` và `pushWahooPlansWithRetry` tự làm mới OAuth + thử lại khi gặp `401`; trả HTTP `400` chuẩn khi chưa nối | [wahoo.ts](../../api/wahoo.ts) |
| Kiểm thử tích hợp Mock-HTTP (`#8`–`#9`) | Chưa kiểm chứng luồng OAuth refresh cận hạn, HTTP `401` retry và tính `TSS` webhook trên `garmin.ts` / `wahoo.ts` | Thêm bộ mock-HTTP kiểm thử đầy đủ `ensureFreshGarminToken`, `pushGarminWorkoutsWithRetry`, `enrichGarminActivityRowWithFtp`, `ensureFreshWahooToken`, `fetchWahooWorkoutsWithRetry` và `pushWahooPlansWithRetry` | [test-cloud-connectors.mjs](../../scripts/test-cloud-connectors.mjs) |
| Tài liệu Ma trận Test & Đồng bộ Lộ trình | Các mục `D08–D15` và lộ trình M1–M5 chưa đồng bộ số PR đã đóng (`#56`, `#57`, `#58`) và thiếu ma trận điểm đau | Tạo mới [TEST-CASES.md](../TEST-CASES.md) (`TC-01..TC-30`), cập nhật `done` cho `D08–D15` ở [BACKLOG.md](../coaching-research/BACKLOG.md) và đóng M1–M5 trong [ROADMAP.md](../ROADMAP.md) (giữ mở `#41` chờ duyệt ngoài từ Garmin/Wahoo) | [TEST-CASES.md](../TEST-CASES.md), [ROADMAP.md](../ROADMAP.md), [BACKLOG.md](../coaching-research/BACKLOG.md) |

### Chi tiết kỹ thuật & phạm vi `#41`

- **Không thay đổi giao diện ứng dụng (`UI N/A`)**: Mọi nâng cấp nằm ở lớp API serverless và kiểm thử tự động phía sau; giao diện người dùng giữ nguyên trạng thái đã kiểm định ở PR `#58`.
- **Giữ mở `#41` và Milestone M6**: Hai connector Garmin Connect Starter và Wahoo Cloud API đã sẵn sàng về mặt mã nguồn lẫn kiểm thử giả lập, chỉ chờ phê duyệt ứng dụng từ cổng đối tác Garmin và Wahoo theo quy trình bên ngoài.

---

## English {#english}

Backend-only hardening (`api/garmin.ts`, `api/wahoo.ts`), mock-HTTP integration test coverage (`scripts/test-cloud-connectors.mjs`), and roadmap/test-matrix documentation sync (`UI N/A`; no visual UI deltas introduced).

### Executive Summary (`UI N/A`)

| Area | Before (`36a4d99`) | After (`feat/m6-connector-hardening-test-cases`) | Key Files |
|---|---|---|---|
| Garmin OAuth Refresh & `401` Retry (`#41`) | `push-plan` read static stored OAuth tokens without 5-minute expiry buffering or HTTP `401` recovery | Added `ensureFreshGarminToken` (`<= 300s` expiry threshold) and `pushGarminWorkoutsWithRetry` refreshing once on HTTP `401` | [garmin.ts](../../api/garmin.ts) |
| Garmin Webhook Power `IF/TSS` Enrichment (`#41`) | Garmin webhook rides persisted with `tss: null` and `intensity_factor: null` | Added `enrichGarminActivityRowWithFtp` wired to `fetchLatestUserFtp` to populate `IF`, `TSS`, and `tss_source = 'power'` on metered rides | [garmin.ts](../../api/garmin.ts) |
| Wahoo `per_page=50` & `401` Recovery (`#41`) | `sync` requested `per_page=30` without `401` retry handling | Raised default to `per_page=50`, added `fetchWahooWorkoutsWithRetry` and `pushWahooPlansWithRetry` with automatic `401` OAuth refresh retry, plus `400` response when disconnected | [wahoo.ts](../../api/wahoo.ts) |
| Mock-HTTP Connector Test Suites (`#8`–`#9`) | No runtime tests exercising Garmin/Wahoo OAuth token refresh, `401` retries, or webhook TSS calculation | Added deterministic mock-HTTP tests covering `ensureFreshGarminToken`, `pushGarminWorkoutsWithRetry`, `enrichGarminActivityRowWithFtp`, `ensureFreshWahooToken`, `fetchWahooWorkoutsWithRetry`, and `pushWahooPlansWithRetry` | [test-cloud-connectors.mjs](../../scripts/test-cloud-connectors.mjs) |
| Pain-Point Test Matrix & Docs Sync | Backlog (`D08–D15`) and Roadmap still listed shipped M1–M5 milestones as open without a unified test map | Created bilingual [TEST-CASES.md](../TEST-CASES.md) (`TC-01..TC-30`), marked `D08–D15` `done` in [BACKLOG.md](../coaching-research/BACKLOG.md), and synced [ROADMAP.md](../ROADMAP.md) (`M1–M5` closed, `#41` awaiting partner review) | [TEST-CASES.md](../TEST-CASES.md), [ROADMAP.md](../ROADMAP.md), [BACKLOG.md](../coaching-research/BACKLOG.md) |

### Scope & M6 Portal Status

- **UI N/A:** No CSS, React components, or copy strings changed in the web app UI.
- **`#41` Remains Open by Design:** Server connector logic, mock-HTTP recovery suites, and [PORTAL-APPLICATION-KIT.md](../PORTAL-APPLICATION-KIT.md) are ready; only external vendor portal approval for Garmin Connect Starter and Wahoo Cloud remains pending.
