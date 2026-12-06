# 2026-12-06 (`fix/minimal-auth-email-templates`): Tinh Gọn 6 Mẫu Email Xác Thực WattFlow / Minimal Decluttered Auth Email Templates

[Tiếng Việt](#tieng-viet) | [English](#english) | [CHANGELOG](../../CHANGELOG.md) | [Changelog Rule](../CHANGELOG-RULE.md)

Đối chiếu bản gốc **`d90b53a` (`origin/main`)** và nhánh **`fix/minimal-auth-email-templates`**: cắt gọn toàn bộ 6 mẫu email xác thực của WattFlow (`magic_link`, `confirmation`, `email_change`, `recovery`, `invite`, `reauthentication`) cùng bản kết xuất trong Edge Function `send-auth-email`, bỏ dải sọc đầu thẻ, hộp cảnh báo viền xanh, hộp đường dẫn thô dài dòng, chữ ký lặp logo ở chân thẻ và lời văn giải thích dư thừa, giảm dung lượng từng mẫu xuống dưới `10 KB` (`8,128–9,743 B`), cắt chiều cao trên màn hình `390px` còn `380–462 px` và kiểm định qua 4 bộ ảnh đối chiếu (`390px @ 2x` và `1180px @ 2x`).

---

## Tiếng Việt {#tieng-viet}

### Tóm tắt nhanh các nhóm nâng cấp

| Hạng mục | Trước (`d90b53a`) | Sau (`fix/minimal-auth-email-templates`) | Tệp chính |
|---|---|---|---|
| Bố cục thẻ email (`layout.mjs`) | Thẻ rộng `540px` chồng 6 khối: dải sọc cyan/Volt `3px`, đầu thẻ kèm vạch chia và lặp tên miền bên phải, nút Volt gọn trái, hộp OTP kèm nhãn dài, hộp lưu ý viền trái cyan, hộp đường dẫn gốc dài 4–6 dòng, khối chữ ký lặp logo và dòng chân trang 2 dòng | Thẻ gọn `460px` một khối sạch mắt: đầu thẻ tối giản (`26px` logo PNG + chữ `WattFlow`), tiêu đề, 1 câu dẫn, ô mã 6 số căn giữa nền `#1E2126` (chữ `#F4F5F7`) đặt trước, nút Volt `#D4F34A` rộng 100%, một dòng ghi chú hết hạn và chân thẻ `WattFlow · wattflow.duypham.me` | [layout.mjs](../../emails/partials/layout.mjs) |
| Độ gọn từng mẫu & chiều cao `390px` | `magic_link` `16,308 B` (`148` từ, `951 px`), `confirmation` `16,165 B` (`109` từ, `910 px`), `email_change` `14,759 B` (`112` từ, `808 px`), `recovery` `14,656 B` (`90` từ, `756 px`), `invite` `14,514 B` (`106` từ, `759 px`), `reauthentication` `12,924 B` (`68` từ, `620 px`) | `magic_link` `9,658 B` (`44` từ, `462 px`), `confirmation` `9,743 B` (`42` từ, `462 px`), `email_change` `9,052 B` (`48` từ, `402 px`), `recovery` `8,868 B` (`39` từ, `380 px`), `invite` `8,841 B` (`48` từ, `402 px`), `reauthentication` `8,128 B` (`35` từ, `404 px`) | [build-emails.mjs](../../scripts/build-emails.mjs), `supabase/templates/*.html` |
| Tiêu đề & thứ tự thao tác | Tiêu đề dài (`Mã & liên kết đăng nhập WattFlow`), thân thư nhắc lặp lại tên miền và Màn hình chính iPhone; nút bấm đặt trên hộp mã | Tiêu đề ngắn (`Mã đăng nhập WattFlow`, `Xác nhận email WattFlow`, `Mã xác minh WattFlow`); đưa mã 6 số lên trước nút bấm trên `magic_link` và `confirmation` cho luồng nhập mã ngay trong ứng dụng | [build-emails.mjs](../../scripts/build-emails.mjs), [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) |
| Bản text thuần & rào kiểm định | Bản `plain text` trong `core.js` lặp lại mô tả sản phẩm và đường dẫn trước mã; `audit-ui-copy.mjs` đặt trần `25 KB` và chưa kiểm số lượng logo hoặc rò URL gốc | `core.js` xuất bản text gọn 1 dòng dẫn, đặt mã xác nhận trước liên kết và rút chân trang về `WattFlow · https://wattflow.duypham.me`; `audit-ui-copy.mjs` và `sync-supabase-emails.mjs` siết trần `< 12 KB`, bắt buộc đúng `1` logo và cấm in raw `{{ .ConfirmationURL }}` ngoài thuộc tính thẻ | [core.js](../../supabase/functions/send-auth-email/core.js), [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs), [sync-supabase-emails.mjs](../../scripts/sync-supabase-emails.mjs), [test-send-auth-email.mjs](../../scripts/test-send-auth-email.mjs) |

### Đối chiếu từng màn hình

#### 1. Thư đăng nhập qua email (`Magic Link · Tiếng Việt · 390px @ 2x`)

![Before vs After Magic Link VI](./assets/2026-12-06/ba-email-01-magic-link-vi.png)

- **Bản trước (`d90b53a`):** Thẻ kéo dài `951 px` với `148` từ hiển thị: thanh sọc 2 màu ở đỉnh, hàng đầu thẻ lặp `wattflow.duypham.me`, đoạn văn dài 6 dòng giải thích lại ứng dụng, nút `Đăng nhập WattFlow` nhỏ lệch trái rồi mới đến hộp mã vàng, hộp ghi chú viền xanh, đường dẫn `supabase.co/auth/v1/verify?...` bọc xuống nhiều dòng và khối chữ ký lặp lại logo ở cuối.
- **Bản mới:** Gói gọn còn `462 px` (`-51.4%` chiều cao) và `44` từ (`-70.3%`): logo `26px` đi cùng tên `WattFlow`, câu dẫn đúng 2 dòng nêu email nhận (`duy@example.com`), ô mã `4 8 2 9 1 0` căn giữa rõ nét trên nền `#1E2126`, nút Volt `#D4F34A` tràn đủ bề ngang và đúng một dòng ghi chú hết hạn `1 giờ`.

#### 2. Thư xác nhận tài khoản mới (`Confirm Signup · Tiếng Anh · 390px @ 2x`)

![Before vs After Confirmation EN](./assets/2026-12-06/ba-email-02-confirmation-en.png)

- **Bản trước (`d90b53a`):** Dài `910 px` (`109` từ), đặt nút bấm trước ô mã và phơi nguyên chuỗi tham số xác thực `supabase.co/auth/v1/verify` ở nửa dưới thẻ.
- **Bản mới:** Rút xuống `462 px` (`-49.2%`) và `42` từ (`-61.5%`), đưa ô mã `4 8 2 9 1 0` lên đầu ngay dưới câu hướng dẫn ngắn và đặt nút `Confirm email` trải rộng bên dưới.

#### 3. Nhóm mẫu phụ (`Đổi email VI` & `Xác minh bảo mật OTP EN · 390px @ 2x`)

![Before vs After Email Change and Reauthentication](./assets/2026-12-06/ba-email-03-secondary-templates.png)

- **Đổi email (`email_change` VI):** Giảm từ `808 px` (`112` từ) xuống `402 px` (`48` từ), bỏ hộp URL dự phòng và chữ ký lặp, giữ một nút `Xác nhận đổi email` rộng 100% cùng ghi chú giữ nguyên địa chỉ cũ tới khi xác nhận.
- **Xác minh bảo mật (`reauthentication` EN):** Giảm từ `620 px` (`68` từ) xuống `404 px` (`35` từ), chỉ hiển thị câu dẫn ngắn, ô mã `4 8 2 9 1 0` căn giữa và lời nhắc không chia sẻ mã.

#### 4. Trang kiểm thử Email Studio (`docs/design-system-preview.html#emails`)

![Before vs After Email Studio](./assets/2026-12-06/ba-email-04-email-studio.png)

- **Hiển thị rõ cả thư trong khung xem trước:** Rút chiều cao khung `#email-iframe` từ `760px` về `500px` và gọn lại đoạn mô tả để toàn bộ thẻ email mới từ đầu logo tới chân `WattFlow · wattflow.duypham.me` hiện trọn vẹn trong một khung nhìn.
- **Ghi chú khung chụp:** Do chiều cao thẻ mới nhỏ hơn trước trong cùng khung `500px` của Studio, phần nền tối bên dưới thẻ trong `iframe` là khoảng trống tự nhiên của hộp thư xem trước; ảnh chụp bám sát khung `#emails` nên lề ngang hai bên sát mép khối.

### Thay đổi nền (không hiện trên một ảnh tĩnh)

- **Sửa lỗi viền bảng bo góc & lồng thẻ (`emails/partials/layout.mjs`):** Qua kiểm định ảnh chụp đợt đầu, thuộc tính `border-collapse: collapse` kết hợp `border-radius` trên hai bảng (`card` ngoài `16px` và ô `OTP` `12px`) tạo rãnh gấp khúc ở góc dưới phải trong Chromium; chuyển sang `border-collapse: separate; border-spacing: 0;` giúp viền `1px` `#252930` liền mạch cả bốn cạnh. Đồng thời tách riêng liên kết `<a>` cho ảnh logo và chữ `WattFlow` thay vì bọc `<a>` quanh `<table>` để giữ chuẩn HTML email và tương thích Outlook.
- **Căn giữa thị giác dãy mã OTP:** Ghép `letter-spacing: 8px` với `padding-left: 8px` (`6px` trên màn hình `<= 520px`) trên thẻ `<span>` bên trong ô căn giữa để bù khoảng trắng thừa sau chữ số thứ 6.
- **Siết chuẩn kiểm tra & tài liệu (`scripts/audit-ui-copy.mjs`, `scripts/sync-supabase-emails.mjs`, `scripts/test-send-auth-email.mjs`, `docs/`):** Hạ trần kích thước 6 tệp `supabase/templates/*.html` xuống `< 12,000` byte, khóa kiểm tra đúng `1` ảnh logo `wattflow-mark-96.png`, cấm rò `{{ .ConfirmationURL }}` hoặc `supabase.co/auth/v1/verify` ở text hiển thị, thêm kiểm tra thứ tự mã OTP đứng trước nút CTA trong `test:send-email-hook`, chuẩn hoá fallback `'vi'` ngay trong `buildPlainTextEmail` và đồng bộ lại tiêu đề mẫu trong [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) và [DESIGN-SYSTEM.md](../DESIGN-SYSTEM.md). Giữ nguyên bộ chữ ký độc lập trong `emails/dist/` để dùng thủ công ở Gmail và Apple Mail.

---

## English {#english}

Visual and code summary comparing **`d90b53a` (`origin/main`)** against **`fix/minimal-auth-email-templates`**: stripped redundant visual chrome, callout boxes, raw verification URL dumps, embedded signatures, and filler prose across all 6 Supabase auth templates (`magic_link`, `confirmation`, `email_change`, `recovery`, `invite`, `reauthentication`) and the `send-auth-email` Edge Function bundle, bringing every template under `10 KB` (`8,128–9,743 B`) and `380–462 px` tall on `390px` mobile screens, verified across 4 Before/After composites (`390px @ 2x` and `1180px @ 2x`).

### Summary of Changes

| Area | Before (`d90b53a`) | After (`fix/minimal-auth-email-templates`) | Key Files |
|---|---|---|---|
| Card Layout (`layout.mjs`) | `540px` multi-box card with `3px` split accent bar, bordered header repeating domain on the right, left-aligned auto-width CTA, labeled OTP box, cyan left-border callout, wrapped raw verify URL box, duplicated signature block, and 2-line disclaimer | Single calm `460px` card: compact brand header (`26px` PNG mark + `WattFlow`), crisp heading, 1-sentence intro, centered `#1E2126` OTP box (`#F4F5F7` numerals) first, full-width Volt `#D4F34A` button, plain expiry footnote, and 1-line `WattFlow · wattflow.duypham.me` footer | [layout.mjs](../../emails/partials/layout.mjs) |
| Per-Template Footprint (`390px`) | `magic_link` `16,308 B` (`148` words, `951 px`), `confirmation` `16,165 B` (`109` words, `910 px`), `email_change` `14,759 B` (`112` words, `808 px`), `recovery` `14,656 B` (`90` words, `756 px`), `invite` `14,514 B` (`106` words, `759 px`), `reauthentication` `12,924 B` (`68` words, `620 px`) | `magic_link` `9,658 B` (`44` words, `462 px`), `confirmation` `9,743 B` (`42` words, `462 px`), `email_change` `9,052 B` (`48` words, `402 px`), `recovery` `8,868 B` (`39` words, `380 px`), `invite` `8,841 B` (`48` words, `402 px`), `reauthentication` `8,128 B` (`35` words, `404 px`) | [build-emails.mjs](../../scripts/build-emails.mjs), `supabase/templates/*.html` |
| Subjects & Action Order | Longer subjects (`Your WattFlow sign-in code & link`), multi-line product pitch inside body copy, CTA button placed above the OTP box | Concise subjects (`Your WattFlow sign-in code`, `Confirm your WattFlow email`, `Your WattFlow verification code`); OTP box placed first above the full-width Volt CTA on `magic_link` and `confirmation` | [build-emails.mjs](../../scripts/build-emails.mjs), [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) |
| Plain Text, Audits & Tests | `core.js` repeated domain/tagline copy and placed link boilerplate verbatim; `audit-ui-copy.mjs` allowed `< 25 KB` and did not check logo count or raw URL leakage | `core.js` emits 1-line intro, `Code:` before `Link:`, and `WattFlow · https://wattflow.duypham.me`; `audit-ui-copy.mjs` and `sync-supabase-emails.mjs` enforce `< 12 KB` auth templates, exact `1` PNG mark, and zero visible raw URLs; `test-send-auth-email.mjs` asserts OTP precedes CTA | [core.js](../../supabase/functions/send-auth-email/core.js), [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs), [sync-supabase-emails.mjs](../../scripts/sync-supabase-emails.mjs), [test-send-auth-email.mjs](../../scripts/test-send-auth-email.mjs) |

### Screen-by-Screen Breakdown

1. **Sign-In Email (`Magic Link · VI` · [ba-email-01-magic-link-vi.png](./assets/2026-12-06/ba-email-01-magic-link-vi.png)):** Shrinks mobile height from `951 px` to `462 px` (`-51.4%`) and visible copy from `148` words to `44` (`-70.3%`). Replaces the 6-line explanation, auto-width button, labeled Volt OTP box, cyan callout, raw `supabase.co/auth/v1/verify` URL box, and embedded signature with a `26px` brand lockup, 2-line recipient prompt (`duy@example.com`), centered `4 8 2 9 1 0` box on `#1E2126`, full-width Volt CTA, and 1-line expiry note.
2. **New-User Confirmation (`Confirm Signup · EN` · [ba-email-02-confirmation-en.png](./assets/2026-12-06/ba-email-02-confirmation-en.png)):** Shrinks from `910 px` (`109` words) to `462 px` (`42` words, `-49.2%` height) and moves the 6-digit code above the full-width `Confirm email` button while hiding the long verification URL behind the CTA.
3. **Secondary Templates (`Email Change VI + Reauthentication OTP EN` · [ba-email-03-secondary-templates.png](./assets/2026-12-06/ba-email-03-secondary-templates.png)):** `email_change` drops from `808 px` (`112` words) to `402 px` (`48` words) with a full-width button and quiet keep-unchanged note; `reauthentication` drops from `620 px` (`68` words) to `404 px` (`35` words) showing only the prompt, centered OTP box, and do-not-share notice.
4. **Design System Email Studio (`docs/design-system-preview.html#emails` · [ba-email-04-email-studio.png](./assets/2026-12-06/ba-email-04-email-studio.png)):** Lowers `#email-iframe` height from `760px` to `500px` and tightens the section description to two lines so the full minimal card and `WattFlow · wattflow.duypham.me` footer appear cleanly inside the studio viewport. *(Capture scope note: the compact card leaves ~100px of dark inbox backdrop inside the fixed `500px` preview frame, and tight `#emails` element bounds sit close to horizontal pane edges.)*

### Under-the-Hood Notes

- **Rounded Table Border & Nesting Fix ([layout.mjs](../../emails/partials/layout.mjs)):** First-pass visual inspection revealed stepped inner/outer corner seams caused by `border-collapse: collapse` combined with `border-radius` on the outer card (`16px`) and OTP box (`12px`). Switching both rounded tables to `border-collapse: separate; border-spacing: 0;` yields uniform `1px` `#252930` borders across all four sides, and splitting the header lockup link into cell-level `<a>` tags removes table-inside-anchor nesting for strict HTML/Outlook compatibility.
- **Optical OTP Centering:** Pairing `letter-spacing: 8px` with `padding-left: 8px` (`6px` under `<= 520px`) on the inline-block span offsets trailing letter-spacing after the sixth digit so `4 8 2 9 1 0` stays optically centered.
- **Standalone Signature Preservation & Regression Guards:** Kept [signature.mjs](../../emails/partials/signature.mjs) and standalone `emails/dist/signature*.html` untouched for manual Gmail/Apple Mail copy-paste while removing signature injection from transactional auth cards. Tightened [audit-ui-copy.mjs](../../scripts/audit-ui-copy.mjs) and [sync-supabase-emails.mjs](../../scripts/sync-supabase-emails.mjs) (`< 12,000` bytes, single `wattflow-mark-96.png`, zero raw `{{ .ConfirmationURL }}` in text nodes), added visible-URL and OTP-before-CTA assertions in [test-send-auth-email.mjs](../../scripts/test-send-auth-email.mjs), normalized `lang` directly in `buildPlainTextEmail`, and synced [SUPABASE-EMAIL-SETUP.md](../SUPABASE-EMAIL-SETUP.md) plus [DESIGN-SYSTEM.md](../DESIGN-SYSTEM.md).
