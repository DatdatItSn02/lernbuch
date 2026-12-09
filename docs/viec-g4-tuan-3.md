# G4 tuần 3: Đơn hàng và thanh toán chuyển khoản (danh sách việc)

Viết 09/12/2026, sau khi tuần 1 và 2 đã lên `main` (`9c1fb96`). Nhánh `work/g4-tuan3` (tạo từ `main`, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 3: quyết định đã chốt, API, thuật toán, chữ hai tiếng, test. Không dò lại, không tra web (phần SePay ở mục 0 đã kiểm ngày 09/12/2026). Chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng.

**Xong tuần này thì có gì:**

- Người học bấm **Mua** ở màn Gói, có một **đơn** với mã chuyển khoản riêng, thấy **mã QR VietQR dựng ngay trên máy chủ** và thông tin chuyển khoản.
- SePay báo tiền về qua **webhook có chữ ký HMAC**; máy chủ chống trùng, khớp theo mã đơn và số tiền, **mở gói và cộng dồn hạn**, gửi **thư xác nhận**; màn đơn tự chuyển sang **biên nhận**.
- Quản trị có trang **Thanh toán**: tài khoản nhận tiền, trạng thái bán (tắt, chỉ người mua thử, mở), tình trạng webhook.

**Trạng thái bán mặc định là tắt**, nên sau deploy người học không thấy gì mới. Yêu cầu cứng: bán tắt thì không ai tạo được đơn, màn Gói giống hệt tuần 2.

**Không làm tuần này** (tuần 4 hoặc cổng mở bán): quản trị đơn và giao dịch, khớp tay, hoàn tiền, mã giảm giá, dùng thử 7 ngày (`trial_days` bỏ qua), nhắc gia hạn, lịch sử đơn, báo cáo doanh thu, đối soát bằng API SePay, hoá đơn điện tử (bảng `invoices` không đụng), trang bảng giá công khai ngoài app, điều khoản mua bán, chặn theo IP của SePay, gói B2B (`seat_12m`, `quantity` luôn 1). Không đổi luật gói của tuần 1, 2. Không migration. Không đọc, ghi hay cầm khoá. Không tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- Mười hai bảng thanh toán đã có từ G0; tuần này dùng `orders`, `payments`, `payment_events`, `subscriptions`. Xem cột bằng `grep -n "^CREATE TABLE orders " -A 36 database/sql/schema.sql` (tương tự cho ba bảng kia). **Không thêm cột.**
- Người dùng chưa chốt giá (quyết định 1) và chưa có tài khoản SePay (quyết định 5). Không chặn việc viết code: giá sửa ở trang Gói và quyền lợi, tài khoản nhận tiền nhập ở trang Thanh toán, khoá webhook là GitHub Secret. Test dùng giá 99.000 và khoá giả.
- Gói `bacon/bacon-qr-code` 3.1 đã cài sẵn (do `laravel/fortify` cần). Dùng thẳng, không thêm vào `composer.json` (thêm thì phải đẩy nhánh `deps/**`, cần người dùng đồng ý).
- `.env.production.example` và `.env.example` là file mẫu không có giá trị thật: sửa được. File `.env` thì không.
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Gói đang bán, bảng so sánh, `GET goi` | `Goi::bangSoSanh` (`offers`: bậc 2, `is_public`, `is_active`, giá lớn hơn 0), `GoiController::show` |
| Cấp gói, khoá dòng, cộng dồn hạn | `CapGoi::cap` (mẫu cho `KichHoat`), `Subscription::DANG_CHAY`, `Goi::goiRieng`, `Goi::gop` |
| Lỗi API có mã (403 `can_goi`) | `KhoaNoiDung::chan`; chữ ở `lang/vi`, `lang/en` |
| Cài đặt lưu trong bảng `settings` | `CaiDatAi` (`MAC_DINH`, `tatCa`, `hopLe`), trang `TrangCaiDatAi`; trang chỉ quản trị cao nhất: `TrangMoDuChucNang` (`canAccess`) |
| Nhật ký quản trị | `NhatKy::ghi` |
| Thư qua hàng đợi, chữ theo tiếng người nhận | `TraLoiHoTro`, `lang/vi/thu.php`, `lang/en/thu.php` |
| Khoá từ GitHub Secrets vào `.env` của web | `.github/scripts/env-production.py`, bước deploy trong `.github/workflows/ci.yml`, `config/nghe.php` (mẫu `SUPADATA_API_KEY`) |
| Lệnh chạy theo lịch | `routes/console.php`, mẫu `app:xoa-tai-khoan` |
| App: màn Gói, lỗi, tài khoản | `screens/Goi.tsx` (`giaTien`, `chuKy`), `LoiApi`, `LoiTai`, `useApi`, `useTaiKhoan` (`taiLaiToi`) |
| Test | Pest: `capGoi`, `nguoiFree`, `nhanVien`, `datGoiMo`; Vitest: `test/goiGia.ts`, `giaApi`, `renderAppCoTaiKhoan`; trình duyệt: `g4-tuan2.spec.ts`, `phien.ts` |

**SePay (kiểm 09/12/2026 tại developer.sepay.vn, mục Webhooks):**

- Webhook là `POST` JSON, 12 trường: `id` (số nguyên, **không đổi giữa các lần gửi lại**), `gateway`, `transactionDate` (`YYYY-MM-DD HH:mm:ss`, giờ Việt Nam), `accountNumber`, `subAccount` (tài khoản ảo, có thể rỗng), `code` (chuỗi hoặc `null`), `content` (nội dung chuyển khoản gốc), `transferType` (`in` hoặc `out`), `description`, `transferAmount` (số nguyên đồng, luôn dương), `accumulated`, `referenceCode`.
- Phải trả HTTP 200 hoặc 201 với thân đúng là `{"success": true}` trong 30 giây; khác đi là hỏng. Hỏng thì SePay gửi lại tối đa 7 lần sau 1, 1, 2, 3, 5, 8, 13 phút (mã ngoài 2xx chỉ gửi lại khi webhook bật "tự gửi lại khi máy chủ lỗi"). Thứ tự không bảo đảm. Nhân viên SePay và chủ tài khoản còn bấm gửi lại tay được, kể cả webhook đã thành công.
- Chữ ký HMAC-SHA256: đầu `X-SePay-Signature: sha256=<hex>` và `X-SePay-Timestamp: <giây Unix>`; chuỗi ký là `<timestamp>.<thân thô>` (thân thô, không phải JSON đã đọc rồi ghi lại); lệch quá 300 giây thì từ chối.
- Nút "Gửi thử" trong bảng điều khiển gửi mẫu có `id` thường là 0.
- Test mode của SePay tách hẳn với Live (tài khoản, webhook, khoá riêng), có "Mô phỏng giao dịch". Vì vậy máy chủ nhận **hai khoá**: Live và Test (mục 1.4).

## 1. Quyết định đã chốt

Fable chọn các số và luật dưới đây theo cách đơn giản nhất; người dùng chưa nói khác. Mỗi số là một hằng trong lớp ghi kèm.

### 1.1 Cài đặt thanh toán

`App\Support\ThanhToan\CaiDatThanhToan` (khung như `CaiDatAi`; tên trong `settings` là `billing.` + khoá):

| Khoá | Mặc định | Hợp lệ |
| --- | --- | --- |
| `sales` | `off` | `off`, `testers`, `on` |
| `tester_emails` | `[]` | tối đa 20 email, lưu chữ thường |
| `bank_bin` | `''` | một khoá của `VietQr::NGAN_HANG` |
| `account_number` | `''` | `^[A-Za-z0-9]{6,19}$` (số in trên QR; ngân hàng dùng tài khoản ảo thì là số tài khoản ảo) |
| `account_name` | `''` | `^[A-Z0-9 ]{2,50}$` (viết hoa, không dấu) |

- `tatCa(): array`, `luu(array, int $nhanVien)` (ghi `NhatKy` `billing.settings`), `coTaiKhoan(): bool` (ba ô ngân hàng đủ), `khoa(): array{live: ?string, test: ?string}` đọc `config('thanh-toan.sepay.secret')`, `config('thanh-toan.sepay.secret_test')` (chuỗi rỗng coi như null).
- `choMua(User $u): bool`: `sales` là `on`; hoặc `testers` và email của `$u` nằm trong `tester_emails`. Luôn false khi `coTaiKhoan()` false.
- Luật lưu: `testers` cần `coTaiKhoan()` và có ít nhất một khoá; `on` cần `coTaiKhoan()`, có khoá Live và `Goi::bangSoSanh` có ít nhất một gói đang bán. Sai thì lỗi ở ô `sales`, không lưu gì.
- `config/thanh-toan.php` (mới): `sepay.secret` = `env('SEPAY_WEBHOOK_SECRET')`, `sepay.secret_test` = `env('SEPAY_WEBHOOK_SECRET_TEST')`. Thêm hai dòng vào `.env.example` (để trống), `.env.production.example` (`__TÊN__`), `env-production.py` (vào bộ điền và bộ `BO` của diễn tập), bước deploy của `ci.yml` (`${{ secrets.… }}`). Job web của `ci.yml` đặt `SEPAY_WEBHOOK_SECRET: khoa-gia-cua-ci` (không phải bí mật).

### 1.2 Mã VietQR

`App\Support\ThanhToan\VietQr`:

- `NGAN_HANG` (BIN → tên): `970416` ACB, `970422` MBBank, `970403` Sacombank, `970415` VietinBank, `970423` TPBank, `970432` VPBank, `970418` BIDV, `970452` KienlongBank, `970426` MSB, `970448` OCB, `970436` Vietcombank, `970424` Shinhan Bank.
- `noiDung(string $bin, string $soTk, int $soTien, string $ghiChu): string`. Mỗi trường là mã 2 số + độ dài 2 số + giá trị, nối theo thứ tự: `00`=`01`; `01`=`12`; `38`= gồm `00`=`A000000727`, `01`= gồm (`00`=BIN, `01`=số tài khoản), `02`=`QRIBFTTA`; `53`=`704`; `54`=số tiền; `58`=`VN`; `62`= gồm `08`=ghi chú; cuối cùng `6304` + CRC. Chỉ nhận ASCII; số tiền lớn hơn 0; sai thì `InvalidArgumentException`.
- `crc(string): string`: CRC-16/CCITT-FALSE (khởi đầu `0xFFFF`, đa thức `0x1021`, không đảo bit), 4 chữ hex hoa, tính trên cả chuỗi kể cả `6304`.
- `svg(string $noiDung): string`: `(new Writer(new ImageRenderer(new RendererStyle(240, 2), new SvgImageBackEnd)))->writeString($noiDung)` (các lớp `BaconQrCode\Writer`, `BaconQrCode\Renderer\ImageRenderer`, `BaconQrCode\Renderer\RendererStyle\RendererStyle`, `BaconQrCode\Renderer\Image\SvgImageBackEnd`). Đen trên trắng, cả ở nền tối.

Mẫu để test (Fable đã tính; thuật toán CRC đã đối chiếu với hai chuỗi VietQR mẫu, dòng 2 là một trong hai):

| Vào | Ra |
| --- | --- |
| `crc('123456789')` | `29B1` |
| `crc` của `00020101021138570010A00000072701270006970403011200110123456780208QRIBFTTA53037045802VN6304` | `F4E5` |
| `970422`, `0123456789`, 99000, `LB2612090042` | `00020101021238540010A00000072701240006970422011001234567890208QRIBFTTA53037045405990005802VN62160812LB261209004263046899` |
| `970416`, `12345678`, 1188000, `LB2612310007` | `00020101021238520010A000000727012200069704160108123456780208QRIBFTTA5303704540711880005802VN62160812LB261231000763046DC5` |

### 1.3 Đơn hàng

Model `Order`, `Payment`, `PaymentEvent` (mới; `Order` có `GhiNhatKy` nếu các model có cột audit khác đang dùng, hai model kia không có cột audit).

`App\Support\ThanhToan\DonHang`:

- Hằng: `GIU_GIO = 24`, `NHAN_TRE_NGAY = 7`, `DON_MOI_NGAY = 10`, `MAU_MA = '/LB\d{10}/i'`.
- Mã đơn: `LB` + ngày tạo theo giờ Việt Nam `ymd` + 4 chữ số ngẫu nhiên (vd `LB2612090042`). Trùng `uq_orders_code` thì thử lại, tối đa 5 lần. `public_id` là ULID (`Str::ulid`).
- `tao(User $u, string $maGoi): array{0: Order, 1: bool}` (bool: vừa tạo mới). Kiểm theo thứ tự, lỗi theo khung của `KhoaNoiDung::chan`:

| Khi | HTTP | `code` | Chữ (vi / en) |
| --- | --- | --- | --- |
| khách xem thử | 403 | `khach_khong_mua` | Tạo tài khoản để mua gói. / Create an account to buy a plan. |
| nhân viên (`is_staff`) | 403 | `nhan_vien_khong_mua` | Tài khoản nhân viên không mua gói. / Staff accounts cannot buy plans. |
| `choMua` false | 403 | `chua_ban` | Gói Premium chưa mở bán. / Premium is not on sale yet. |
| gói không nằm trong `offers` | 422 | `goi_khong_ban` | Gói này hiện không bán. / This plan is not available. |
| đang có gói bậc 2 đang chạy, `ends_at` null | 409 | `da_tron_doi` | Bạn đã có gói trọn đời. / You already have the lifetime plan. |
| đã tạo từ 10 đơn trong 24 giờ qua | 429 | `qua_nhieu_don` | Bạn tạo quá nhiều đơn hôm nay. Thử lại vào ngày mai. / Too many orders today. Try again tomorrow. |

- Đã có đơn `pending` chưa quá `expires_at`, cùng gói, cùng `total` bằng giá hiện tại: trả lại đơn đó (không tạo mới).
- Đơn mới: `subtotal` = `total` = giá gói lúc tạo, `discount` 0, `quantity` 1, `status` `pending`, `payment_method` `bank_qr`, `expires_at` = bây giờ + 24 giờ, `created_by` = người mua. Giá gói đổi sau đó không đổi đơn.
- `choApi(Order $d): array`:

```
{ id (public_id), code, status, total, created_at, expires_at, paid_at,
  plan: { code, name, period_unit, period_count },
  pay: { bank, account_number, account_name, amount, memo, qr } | null,
  plan_ends_at: int | null, lifetime: bool }
```

  `pay` chỉ có khi `pending`, chưa quá hạn và `coTaiKhoan()`; `memo` là mã đơn, `qr` là `/api/v1/don/<id>/qr`. `plan_ends_at`, `lifetime` lấy từ dòng `subscriptions` có `order_id` của đơn (đơn chưa trả: null, false).
- `hetHan(): int`: đơn `pending` quá `expires_at` thành `expired`; trả số đơn. Lệnh `app:don-het-han` gọi nó, chạy mỗi giờ (`routes/console.php`).

**API** (trong nhóm `v1`, có đăng nhập):

| Route | Việc | Ghi chú |
| --- | --- | --- |
| `POST don` | thân `{ plan: <mã gói> }` → 201 đơn mới, 200 đơn cũ dùng lại | `throttle:10,1` |
| `GET don/{id}` | đơn của chính mình | người khác hoặc không có: 404; `id` đúng khuôn ULID |
| `GET don/{id}/qr` | ảnh `image/svg+xml` của `pay` | `Cache-Control: private, max-age=300`; đơn không còn `pay`: 404 |

`GET goi` thêm hai khoá: `can_buy` (bool: `choMua` và không phải khách, không phải nhân viên) và `pending_order` (`{ id, code, total, expires_at }` của đơn `pending` chưa quá hạn mới nhất, hoặc null). Test tuần 2 nào so đúng danh sách khoá của `GET goi` thì thêm hai khoá này vào kỳ vọng; không sửa kỳ vọng nào khác.

### 1.4 Webhook SePay

Route `POST /api/webhook/sepay` (trong `routes/api.php`, **ngoài** nhóm `v1`: không đăng nhập, không phiên; bỏ giới hạn `api` mặc định, đặt `throttle:300,1`). `WebhookSePayController` chỉ đọc yêu cầu và gọi `App\Support\ThanhToan\SePay`. Thân trả về viết thẳng chuỗi `{"success": true}` (có dấu cách), `Content-Type: application/json`.

**Bước 1, chữ ký** (`SePay::kyDung(string $thanTho, ?string $chuKy, ?string $thoiGian): ?string`, trả `live`, `test` hoặc null):

- Không có khoá nào: 503, thân `{"success": false}`, `Log::error` một dòng. Không xử lý gì.
- `X-SePay-Timestamp` không phải số nguyên, hoặc lệch bây giờ quá 300 giây: null.
- So `hash_equals('sha256='.hash_hmac('sha256', $thoiGian.'.'.$thanTho, $khoa), $chuKy)` với khoá Live trước, rồi khoá Test.
- null: 401, thân `{"success": false}`, `Log::warning` (không ghi thân). **Không lưu gì vào database.**

**Bước 2, ghi sự kiện** (ngoài giao dịch database của bước 3):

- Thân không phải JSON dạng đối tượng, hoặc thiếu `id` số nguyên không âm, `transferType` chuỗi, `transferAmount` số nguyên không âm: ghi `payment_events` với `event_key` = `sha256:` + sha256 của thân thô, `status` `failed`, `error` `sai_khuon`; trả 200 thành công (gửi lại cũng không khá hơn).
- `id` bằng 0 (nút "Gửi thử"): `event_key` như trên, `status` `ignored`, `error` `gui_thu`; trả 200.
- Còn lại `event_key` = `id` dạng chuỗi, `gateway` `sepay`, `signature_ok` 1, `payload` = thân, `status` `received`. Trùng khoá `uq_payment_events`: lấy dòng cũ; dòng cũ đã `processed` hoặc `ignored` thì trả 200 ngay; `received` hoặc `failed` thì xử lý lại.

**Bước 3, xử lý** (`SePay::xuLy(PaymentEvent $e, bool $laTest): void`, trong một `DB::transaction`, khoá dòng sự kiện `lockForUpdate`). Dừng ở dòng đầu tiên khớp:

| # | Khi | Sự kiện | Giao dịch (`payments`) |
| --- | --- | --- | --- |
| 1 | ký bằng khoá Test mà `sales` khác `testers` | `ignored`, `thu_ngoai_dien_tap` | không ghi |
| 2 | `transferType` khác `in` | `ignored`, `tien_ra` | không ghi |
| 3 | `coTaiKhoan()` và cả `accountNumber`, `subAccount` đều khác `account_number` (so sau khi bỏ dấu cách, không kể hoa thường) | `ignored`, `sai_tai_khoan` | không ghi |
| 4 | đã có `payments` cùng (`sepay`, `id`) | `processed` | không ghi thêm |
| 5 | không tìm thấy mã đơn (`MAU_MA` trên `content`, rồi trên `code`; viết hoa) | `processed` | `unmatched`, `order_id` null, lý do `khong_ma` |
| 6 | không có đơn mang mã đó | `processed` | `unmatched`, `khong_thay_don` |
| 7 | đơn không phải `pending` hay `expired` | `processed` | `unmatched`, `don_<status>` (vd `don_paid`) |
| 8 | đơn `expired` và `expires_at` đã qua hơn 7 ngày | `processed` | `unmatched`, `qua_han` |
| 9 | `transferAmount` nhỏ hơn `total` | `processed` | `unmatched`, `thieu_tien` |
| 10 | còn lại | `processed` | `succeeded`, `order_id` = đơn |

- Dòng `payments`: `gateway` `sepay`, `gateway_txn_id` = `id`, `amount`, `transfer_content` = `content` cắt 255, `raw` = thân, `paid_at` = `transactionDate` đọc theo `Asia/Ho_Chi_Minh` (đọc hỏng thì bây giờ), `payer_info` = `{ bank: gateway, reference: referenceCode, order_code?, reason?, test?: true }`.
- Dòng 10 còn làm: đơn thành `paid`, `paid_at` = `paid_at` của giao dịch; trả thừa thì ghi `meta.overpaid` = phần thừa; `KichHoat::tuDon`; `NhatKy::ghi('order.paid', …)`; sau khi giao dịch database xong thì gửi thư `DonDaThanhToan` (`DB::afterCommit` hoặc gửi sau `transaction`).
- Ngoại lệ trong bước 3: giao dịch database lùi lại; sự kiện thành `failed` kèm `error` (cắt 500); `report($e)`; trả **500** để SePay gửi lại.
- Mọi nhánh khác trả 200 thành công.

### 1.5 Mở gói và cộng dồn hạn

`App\Support\ThanhToan\KichHoat::tuDon(Order $d): Subscription` (gọi trong giao dịch của bước 3):

- Đã có `subscriptions.order_id` = đơn: trả dòng đó (không tạo thêm).
- Khoá các dòng gói bậc 2 đang chạy của người mua như `CapGoi::cap`. `tu` = số lớn hơn giữa bây giờ và hạn xa nhất còn sau bây giờ.
- Hạn: `lifetime` → null; `day` → `tu` + `period_count` ngày; `month` → `CarbonImmutable::createFromTimestampUTC($tu)->addMonthsNoOverflow($n)`; `year` → `addYearsNoOverflow($n)`.
- Dòng mới: `status` `active`, `source` `order`, `order_id`, `starts_at` = bây giờ, `ends_at` = hạn, `created_by` null. (Cùng cách với `CapGoi`: bắt đầu ngay, hạn cộng dồn; không có dòng nào bắt đầu trong tương lai, nên `Goi::goiRieng` không phải sửa.)
- Người đã có gói trọn đời mà tiền vẫn về (đơn tạo trước đó): vẫn tạo dòng theo luật trên.

### 1.6 Thư xác nhận

`App\Notifications\DonDaThanhToan` (khung `TraLoiHoTro`, qua hàng đợi, tiếng theo người nhận). Nhóm `don` trong `lang/vi/thu.php`, `lang/en/thu.php`:

| Khoá | Việt | Anh |
| --- | --- | --- |
| `tieu_de` | Lernbuch đã nhận thanh toán đơn :ma | Lernbuch received your payment for order :ma |
| `loi_dau` | Cảm ơn bạn. Gói :goi đã được mở. | Thank you. Your :goi plan is active. |
| `so_tien` | Số tiền: :tien đ | Amount: :tien VND |
| `luc` | Thanh toán lúc: :luc | Paid at: :luc |
| `han` | Dùng tới: :han | Valid until: :han |
| `tron_doi` | Thời hạn: trọn đời | Duration: lifetime |
| `nut` | Xem biên nhận | View receipt |
| `loi_cuoi` | Đây là biên nhận thanh toán, chưa phải hoá đơn. Cần giúp thì nhắn ở trang Liên hệ trong app. | This is a payment receipt, not a tax invoice. For help, use the Contact page in the app. |

Số tiền có dấu chấm ngăn nghìn; giờ theo múi giờ của người nhận; nút dẫn tới `/app/don/<public_id>`.

### 1.7 Quản trị: trang Thanh toán

`App\Filament\Pages\TrangThanhToan` (nhóm "Hệ thống", sau "Mở đủ chức năng"; quyền như `TrangMoDuChucNang`; khung form như `TrangCaiDatAi`):

- Ô: "Trạng thái bán" (Tắt / Chỉ người mua thử / Mở bán), "Email người mua thử" (mỗi dòng một email), "Ngân hàng", "Số tài khoản nhận tiền (in trên mã QR)", "Tên chủ tài khoản (viết hoa, không dấu)".
- Khối chỉ đọc: địa chỉ webhook (`url('/api/webhook/sepay')`); "Khoá webhook Live: đã đặt / chưa đặt", "Khoá Test: đã đặt / chưa đặt" (**không bao giờ in giá trị**); webhook gần nhất (giờ, trạng thái, `error`); số đơn đã thanh toán; số giao dịch chưa khớp (ghi "xử lý ở tuần 4").
- Lưu qua `CaiDatThanhToan::luu`; lỗi hiện ở ô.

### 1.8 App

`lib/don.ts`: kiểu `Don` theo `choApi`, `apiDon.tao(plan)`, `apiDon.xem(id)`. `BangGoi` thêm `can_buy?: boolean`, `pending_order?: {…} | null`.

**Màn Gói** (`screens/Goi.tsx`, phần gói đang bán):

- Mỗi gói: tên, giá (`goi.gia`), có `compare_at_price` thì giá cũ trong `<s>` kèm chữ `sr-only` `goi.giaCu`.
- `can_buy` true: mỗi gói có nút `goi.mua` (nhãn đọc màn hình `goi.muaGoi` kèm tên gói). Bấm: `apiDon.tao` rồi sang `/don/<id>`; đang gửi thì nút tắt; lỗi hiện `message` của máy chủ ở `role="alert"` ngay dưới danh sách. Bỏ dòng `goi.sapMua`.
- `can_buy` false: giữ như tuần 2.
- `pending_order` có: dòng `goi.donCho` và link `goi.xemDon` tới `/don/<id>`, đặt trên danh sách gói.

**Màn Đơn** (`screens/Don.tsx`, route `don/:id` trong `ShellLayout`; thêm `/don` vào `cung` của mục Cài đặt như `/goi`; `id` sai khuôn hoặc 404 thì `KhongThay`). Ba trạng thái:

1. `pending` có `pay`: tiêu đề `don.tieuDeCho`; tên gói và số tiền; câu `don.huongDan`; ảnh QR (`<img>` rộng 240, nền trắng có lề, `alt` = `don.qrAlt`); danh sách `<dl>` năm dòng (ngân hàng, số tài khoản, chủ tài khoản, số tiền, nội dung), ba dòng số tài khoản, số tiền, nội dung có nút `don.chep` (`navigator.clipboard.writeText`; chép xong đổi chữ `don.daChep` 2 giây; không có clipboard thì ẩn nút); câu `don.dungNoiDung`; dòng `role="status"` `don.dangCho` và `don.giuToi`.
   - **Hỏi lại** `GET don/{id}` mỗi 5 giây khi trang đang hiện (`document.visibilityState`), dừng khi đơn hết `pending`. Sau 30 phút thì thôi hỏi, hiện `don.chuaThay`, nút `don.kiemLai` (hỏi một lần và chạy tiếp 30 phút), link `don.lienHe` tới `/lien-he`.
   - `pending` mà `pay` null (quản trị xoá tài khoản nhận tiền): chỉ có tiêu đề, `don.chuaThay`, link liên hệ.
2. `paid`: gọi `taiLaiToi()` một lần; tiêu đề `don.tieuDeXong`; câu `don.xongCau`; `<dl>` mã đơn, gói, số tiền, thanh toán lúc, dùng tới (hoặc `don.tronDoi`); câu `don.bienNhan`; nút `don.in` (`window.print()`); link `don.veGoi`.
3. `expired` (hoặc `pending` đã quá `expires_at`): tiêu đề `don.tieuDeHet`, câu `don.hetCau`, link `don.taoMoi` tới `/goi`, link liên hệ.

Trạng thái khác (`canceled`, `refunded`…): tiêu đề `don.tieuDeHet`, link liên hệ. In: thêm `print:hidden` cho thanh trên, thanh dưới của `Shell` và các nút của màn này.

### 1.9 Chữ giao diện

Thêm vào nhóm `goi`: `mua` (Mua / Buy), `muaGoi` (Mua {ten} / Buy {ten}), `giaCu` (Giá cũ / Was), `donCho` (Bạn có một đơn đang chờ thanh toán. / You have an order waiting for payment.), `xemDon` (Xem đơn / View order).

Nhóm `don` mới:

| Khoá | Việt | Anh |
| --- | --- | --- |
| `tieuDeCho` | Thanh toán đơn {ma} | Pay for order {ma} |
| `tieuDeXong` | Đã thanh toán | Payment received |
| `tieuDeHet` | Đơn không còn chờ thanh toán | This order is no longer open |
| `huongDan` | Quét mã bằng app ngân hàng, hoặc chuyển khoản theo thông tin dưới đây. | Scan the code with your banking app, or transfer using the details below. |
| `dungNoiDung` | Chuyển đúng số tiền và đúng nội dung thì gói được mở tự động, thường trong một phút. | Send the exact amount with the exact note and your plan is activated automatically, usually within a minute. |
| `qrAlt` | Mã QR chuyển khoản {tien} tới {nganHang}, nội dung {ma} | Bank transfer QR code: {tien} to {nganHang}, note {ma} |
| `goi` | Gói | Plan |
| `maDon` | Mã đơn | Order code |
| `nganHang` | Ngân hàng | Bank |
| `soTaiKhoan` | Số tài khoản | Account number |
| `chuTaiKhoan` | Chủ tài khoản | Account name |
| `soTien` | Số tiền | Amount |
| `noiDung` | Nội dung chuyển khoản | Transfer note |
| `tien` | {so} đ | {so} VND |
| `chep` | Chép | Copy |
| `chepGi` | Chép {ten} | Copy {ten} |
| `daChep` | Đã chép | Copied |
| `dangCho` | Đang chờ tiền về… | Waiting for your payment… |
| `giuToi` | Đơn giữ tới {luc}. | This order is held until {luc}. |
| `chuaThay` | Đã chuyển mà chưa thấy? Tiền có thể về chậm vài phút. | Already paid but nothing here? Transfers can take a few minutes. |
| `kiemLai` | Kiểm tra lại | Check again |
| `lienHe` | Liên hệ hỗ trợ | Contact support |
| `xongCau` | Cảm ơn bạn. Gói {ten} đã được mở. | Thank you. Your {ten} plan is active. |
| `thanhToanLuc` | Thanh toán lúc | Paid at |
| `dungToi` | Dùng tới | Valid until |
| `tronDoi` | Trọn đời | Lifetime |
| `bienNhan` | Đây là biên nhận thanh toán, chưa phải hoá đơn. | This is a payment receipt, not a tax invoice. |
| `in` | In biên nhận | Print receipt |
| `veGoi` | Về Gói của tôi | Back to My plan |
| `hetCau` | Đơn này đã hết hạn giữ. Nếu bạn đã chuyển khoản, gói vẫn được mở khi tiền về. | This order is no longer held. If you have already paid, your plan will still be activated when the transfer arrives. |
| `taoMoi` | Tạo đơn mới | Create a new order |

### 1.10 Dữ liệu thử

- Tài khoản 35: `TAI_KHOAN_G4_TUAN_3 = [35]`, `SO_TAI_KHOAN_HOC = 35`; mỗi lần chạy seeder thì xoá đơn, giao dịch khớp đơn và dòng gói `source` `order` của nó. `NguoiHocThuSeederTest`: 70 thành 72. Sửa chú thích ở `phien.ts`.
- Database của test trình duyệt (seeder nội dung mẫu): `billing.sales` = `on`, ngân hàng `970422`, số `0123456789`, tên `LERNBUCH THU`; gói `premium_1m` giá 99.000, đang bán. Test Pest nào đếm theo seeder này mà lệch thì sửa số đếm, ghi ở mục 5.
- Pest: helper `batBan(string $trangThai = 'on', array $doi = [])` (đặt `billing.*` và giá `premium_1m` 99.000 đang bán; `config(['thanh-toan.sepay.secret' => 'khoa-live', 'thanh-toan.sepay.secret_test' => 'khoa-test'])`) và `goiSePay(array $than, string $khoa = 'khoa-live', ?int $luc = null): TestResponse` (tự ký, gửi thân thô bằng `call` với `content`).
- Vitest: `test/donGia.ts` có `donCho()`, `donXong()`, `donHet()`.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: máy chủ, phần lõi

- [x] 1.1: `config/thanh-toan.php`, `CaiDatThanhToan`, bốn file mẫu và script điền khoá.
- [x] 1.2: `VietQr`.
- [x] 1.3: ba model, `DonHang`, `DonController`, ba route, hai khoá mới của `GET goi`, lệnh `app:don-het-han` và lịch.
- [x] Test Pest dòng 1 đến 4 ở mục 3. `php -l`, sắp `use`, đẩy, đọc CI.

### Đợt 2: webhook, mở gói, thư, quản trị

- [x] 1.4: route, `WebhookSePayController`, `SePay`.
- [x] 1.5: `KichHoat`. 1.6: `DonDaThanhToan`, chữ thư.
- [x] 1.7: `TrangThanhToan`.
- [x] Test Pest dòng 5 đến 9. Đẩy, đọc CI.

### Đợt 3: app

- [x] 1.8, 1.9: `lib/don.ts`, màn Gói, màn Đơn, route, `print:hidden`, chữ.
- [x] Test Vitest dòng 10, 11. `eslint`, `tsc`, `vitest`, đẩy, đọc CI.

### Đợt 4: kiểm

- [x] 1.10: seeder; `tests/e2e/g4-tuan3.spec.ts` (dòng 12); thêm `/app/don/<ULID bất kỳ>` vào `tests/e2e/bao-mat.spec.ts`; thêm trang Thanh toán vào `quan-tri.spec.ts`. Test trình duyệt cũ còn đạt.
- [x] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính (màn Đơn ba trạng thái, màn Gói có nút Mua, trang Thanh toán); `nightly`. Không cần `dien-tap` (không migration).
- [x] `huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 3 của G4"; bẫy mới nếu gặp), `lo-trinh-g4.md`, dòng "Việc đang làm" của `CLAUDE.md`, ghi chú mục 5. `viec-cua-nguoi-dung.md` đã có việc 41 đến 44; chỉ sửa nếu tên ô hay đường dẫn khác file này.

## 3. Tự kiểm tuần 3 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | `VietQr`: bốn mẫu ở 1.2 đúng từng ký tự; `svg` trả chuỗi bắt đầu bằng `<?xml` hoặc `<svg`; lỗi: ghi chú có dấu, số tiền 0, BIN lạ đều ném ngoại lệ | `VietQrTest` (mới) |
| 2 | `CaiDatThanhToan`: mặc định `off`; `choMua` đúng ở `off`, `testers` (email trong và ngoài danh sách, không kể hoa thường), `on`; thiếu tài khoản thì luôn false. Lỗi: lưu `testers` khi không có khoá, lưu `on` khi không có khoá Live hoặc không có gói đang bán, số tài khoản sai khuôn, tên có dấu, quá 20 email: đều từ chối và không ghi gì | `CaiDatThanhToanTest` (mới) |
| 3 | `POST don`: tạo đơn đúng mọi cột (mã khớp `^LB\d{10}$`, `expires_at` sau 24 giờ); gọi lại trả đơn cũ với 200; đổi giá gói rồi gọi lại thì ra đơn mới, đơn cũ giữ `total` cũ. Sáu ca lỗi ở bảng 1.3 đúng HTTP và `code`. **Bán tắt: 403 `chua_ban`, bảng `orders` vẫn rỗng** | `DonApiTest` (mới) |
| 4 | `GET don/{id}`: đủ khoá của `choApi`; `pay` có khi `pending`, null khi `paid`, quá hạn, hoặc thiếu tài khoản; đơn của người khác 404; `id` sai khuôn 404. `GET don/{id}/qr`: `image/svg+xml`, đơn `paid` 404. `GET goi`: `can_buy` và `pending_order` đúng ở khách, nhân viên, người thường khi `off`, `testers`, `on`. `app:don-het-han` chỉ đổi đơn `pending` quá hạn | `DonApiTest`, `DonHetHanLenhTest` (mới) |
| 5 | Chữ ký: đúng khoá Live, đúng khoá Test (ở `testers`) đều 200 với thân đúng `{"success": true}`. Lỗi: sai chữ ký, thiếu đầu, thời gian lệch 301 giây, thời gian không phải số, ký trên thân đã đổi một ký tự: 401 và **cả ba bảng không thêm dòng nào**; không có khoá nào: 503 | `SePayWebhookTest` (mới) |
| 6 | Khớp đơn: mười dòng của bảng 1.4, mỗi dòng một test, kiểm `payment_events.status`, `error`, `payments.status`, `order_id`, lý do. Mã đơn viết thường trong `content` vẫn khớp; `content` không có mã mà `code` có thì khớp; trả thừa thì `paid` và có `meta.overpaid`; đơn `expired` 6 ngày thì `paid`, 8 ngày thì `qua_han`; `subAccount` đúng mà `accountNumber` khác vẫn nhận | `SePayWebhookTest` |
| 7 | Chống trùng: gửi cùng `id` hai lần thì một giao dịch, một dòng gói, một thư; hai `id` khác nhau cùng mã đơn thì cái thứ hai `unmatched` `don_paid`; sự kiện `failed` gửi lại thì xử lý được; thân sai khuôn và `id` 0 trả 200, không tạo giao dịch; ném ngoại lệ trong `KichHoat` (giả) thì 500, đơn vẫn `pending`, sự kiện `failed` | `SePayWebhookTest` |
| 8 | Mở gói: 1 tháng từ `2026-12-09 03:00:00 UTC` hết `2027-01-09 03:00:00 UTC`; mua tiếp thì `2027-02-09`; từ ngày 31/01 thêm 1 tháng là 28/02; 12 tháng; trọn đời `ends_at` null; đã có gói cấp tay còn 10 ngày thì hạn mới tính từ hạn đó; `source` `order`, `order_id` đúng; gọi `tuDon` hai lần một dòng. Sau khi trả, `GET toi` có `plan` bậc 2 (công tắc tắt) | `KichHoatTest` (mới) |
| 9 | Thư: gửi đúng một lần cho người mua khi đơn `paid` (`Notification::fake`), không gửi ở mọi nhánh `unmatched`; tiêu đề và dòng hạn đúng ở tiếng Việt, tiếng Anh, gói trọn đời. Trang Thanh toán: nhân viên thường không vào được; lưu đúng; lỗi hiện ở ô; trang không chứa chuỗi `khoa-live`, `khoa-test`; nhật ký có dòng `billing.settings` | `DonThuTest`, `ThanhToanQuanTriTest` (mới) |
| 10 | Màn Gói: `can_buy` false giống tuần 2 (không nút Mua, còn dòng "sắp có"); true: mỗi gói một nút, giá cũ gạch có chữ cho trình đọc màn hình, bấm thì gọi `POST don` đúng thân và sang `/don/<id>`; lỗi 409 hiện câu của máy chủ, nút bật lại; `pending_order` hiện dòng và link | `screens/Goi.test.tsx` |
| 11 | Màn Đơn: `pending` có ảnh QR đúng `src` và `alt`, năm dòng, ba nút chép (chép đúng chuỗi, đổi chữ rồi trở lại); hỏi lại mỗi 5 giây (đồng hồ giả, dùng `vi.waitFor`), trang ẩn thì không hỏi, `paid` thì dừng, gọi `taiLaiToi` và hiện biên nhận; sau 30 phút hiện "chưa thấy" và nút kiểm tra lại; `paid` trọn đời hiện "Trọn đời"; `expired`; `pay` null; 404 ra màn không thấy; nút in gọi `window.print`; tiếng Anh | `screens/Don.test.tsx` (mới) |
| 12 | Trình duyệt (tài khoản 35, hai cỡ màn hình): màn Gói → "Mua" gói 1 tháng → màn Đơn có ảnh QR đã tải (`naturalWidth` lớn hơn 0), số tiền "99.000 đ", nội dung khớp `LB\d{10}` → test tự ký bằng `khoa-gia-cua-ci` và gọi `POST /api/webhook/sepay` (`page.request`, `id` = `Date.now()`) → trong 15 giây màn tự đổi sang "Đã thanh toán", có dòng "Dùng tới" → gửi lại đúng webhook đó vẫn 200, màn không đổi. Hai trạng thái đạt axe WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console; `chupDu` cả hai. Quản trị: trang Thanh toán mở được, đạt axe | `tests/e2e/g4-tuan3.spec.ts` (mới), `quan-tri.spec.ts` |

## 4. Xong tuần 3 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `nightly` đạt; Impeccable 0 lỗi chính.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào (khoá trong test là chuỗi giả viết thẳng), chỉ đẩy `work/g4-tuan3`.
4. Báo người dùng tối đa 8 dòng: mười hai mục tự kiểm kèm số test; việc lệch ở mục 5; hỏi đưa lên `main` (không migration); **sau deploy người học không thấy gì mới vì bán đang tắt**; nhắc việc 41 đến 43 (`docs/huong-dan-sepay.md`) và việc 44. Việc kế tiếp: G4 tuần 4 (cần quyết định 6: chính sách hoàn tiền).

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: máy chủ tự tìm mã đơn trong `content` trước, rồi mới tới trường `code` của SePay. Trường `code` chỉ có khi người dùng đặt đúng "Cấu trúc mã thanh toán" trong SePay; tự tìm thì cấu hình đó sai cũng không mất đơn.
- Fable, lúc soạn: xử lý webhook ngay trong yêu cầu, không qua hàng đợi. Hàng đợi ở alwaysdata chạy mỗi phút một lần, người mua sẽ chờ lâu; phần xử lý chỉ vài truy vấn. Chỉ thư đi qua hàng đợi.
- Fable, lúc soạn: khoá Test chỉ có hiệu lực khi trạng thái bán là "Chỉ người mua thử". Mở bán rồi thì giao dịch mô phỏng của SePay không mở được gói cho ai.
- Fable, lúc soạn: trả thừa vẫn mở gói (ghi phần thừa vào `meta.overpaid`), trả thiếu thì để chờ khớp tay ở tuần 4. Tiền về cho đơn đã hết hạn giữ vẫn mở gói trong 7 ngày.
- Fable, lúc soạn: lời khuyên của SePay là chạy đối soát bằng API mỗi 15 đến 30 phút, phòng khi web sập lâu hơn thời gian SePay gửi lại (khoảng 33 phút). Việc này cần thêm một khoá API, để tuần 4 cùng phần khớp tay.
- Fable, lúc soạn: mã QR chưa được quét thử bằng app ngân hàng thật; thuật toán CRC khớp hai chuỗi VietQR mẫu. Việc 43 của người dùng có bước quét thử.
- Opus, lúc làm: route webhook giữ giới hạn tần suất `api` mặc định của nhóm (120 lần mỗi phút theo IP) thay cho `throttle:300,1`: `withoutMiddleware` theo lớp sẽ bỏ luôn giới hạn mới thêm. Route bỏ `EnsureFrontendRequestsAreStateful` (không phiên, không CSRF) và có trong `API_CONG_KHAI` của `RouteBaoVeTest`.
- Opus, lúc làm: truy vấn gói đang bán tách thành `Goi::dangBan()` (dùng ở `bangSoSanh`, `DonHang::tao`, `CaiDatThanhToan::luu`).
- Opus, lúc làm: `NhatKy::ghi('order.paid', …)` chỉ ghi khi có nhân viên đăng nhập (luật sẵn có của `NhatKy`), nên webhook không để lại dòng nhật ký; dấu vết nằm ở `payment_events` và `payments`.
- Opus, lúc làm: gửi thư lỗi sau khi tiền và gói đã lưu thì chỉ `report`, webhook vẫn trả thành công (tránh SePay gửi lại).
- Opus, lúc làm: màn Gói hiện giá cũ (`compare_at_price`) cả khi chưa bán; kỳ vọng dòng 12 tháng của `Goi.test.tsx` tuần 2 thêm "Giá cũ 1.188.000 đ".
- Opus, lúc làm: `DuLieuNguoiKhacTest` thêm hai route `don/{id}`, `don/{id}/qr`.
- Opus, lúc làm: Impeccable 221 trang, 0 lỗi chính (`docs/impeccable-g4-tuan3.json`). Nightly hỏng ở `AiTranTest` (có sẵn từ trước, không do tuần này): chạy lúc 00:0x giờ Thái Bình Dương thì dòng "10 phút trước" rơi vào hôm trước; test giờ đặt đồng hồ giữa trưa.

