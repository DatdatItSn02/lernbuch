# Cổng mở bán (danh sách việc)

Viết 09/12/2026. G4 tuần 1, 2, 3 đã lên `main`; tuần 4 xong trên `work/g4-tuan4`, **chưa lên `main`**. Nhánh `work/cong-mo-ban` (tạo từ `work/g4-tuan4`, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm: quyết định đã chốt, thuật toán, chữ hai tiếng, test. Không dò lại, không tra web (phần SePay và pháp lý ở mục 0 đã kiểm ngày 09/12/2026). Chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng.

**Xong việc này thì:** web có đủ thứ cần trước khi nhận tiền thật và tắt công tắc "mở đủ chức năng": điều khoản mua bán và hoàn tiền, thông tin người bán, trang bảng giá công khai, báo trước cho người beta, quà cho người beta, đối soát với SePay, sao lưu ra ngoài alwaysdata, rà soát đường thanh toán, tự kiểm G4 và báo cáo G4.

**Ba đợt.** Đợt 1 là code, không cần gì từ người dùng. Đợt 2 đo trên web thật sau khi đợt 1 lên `main`. Đợt 3 là việc của người dùng (SePay thật, ngày tắt công tắc); Opus chỉ ghi kết quả vào báo cáo.

**Yêu cầu cứng:** sau deploy người học không thấy gì mới ngoài trang bảng giá (chưa có giá khi bán còn tắt) và bản điều khoản mới. Bán vẫn tắt, công tắc vẫn bật. **Opus không tắt công tắc, không bật bán, không gửi thư báo trước, không tặng gói trên web thật**; các việc đó là nút trong quản trị, người dùng tự bấm.

**Không làm:** hoá đơn điện tử; cổng thanh toán khác; tự gia hạn; gói B2B; mã giảm giá kiểu `days`; thư báo hoàn tiền; tên miền riêng; thông báo website với Bộ Công Thương (việc của người dùng). Không đổi luật khớp đơn, luật gói. Không đọc, ghi hay cầm khoá. Không tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- Người dùng chưa trả lời quyết định 1 (giá), 4 (ngày tắt công tắc, quà beta), 6 (hoàn tiền), 7 (thuế), 8 (repo công khai hay riêng tư), và chưa báo đã có tài khoản SePay. Không chặn đợt 1: mọi số là cài đặt hoặc hằng, Fable chọn mặc định ở mục 1.
- Có **một thay đổi luật cũ**: `MoDuChucNang::CHO_TAT` (hằng chặn tắt công tắc) được thay bằng điều kiện tính lúc chạy (mục 1.4). Test tuần 1 nào kiểm hằng này thì sửa theo luật mới.
- Không migration.
- **SePay API** (kiểm 09/12/2026, developer.sepay.vn): `GET https://userapi.sepay.vn/v2/transactions`, đầu `Authorization: Bearer <token>`. Tham số dùng: `transfer_type=in`, `transaction_date_from`, `transaction_date_to` (`YYYY-MM-DD HH:MM:SS`, giờ Việt Nam, gồm cả hai đầu), `page`, `per_page` (tối đa 100). Trả `{ status, data: [...], meta: { pagination: { total, per_page, current_page, last_page, has_more } } }`. Mỗi giao dịch: `id` (UUID), `transaction_date`, `account_number`, `va`, `transfer_type`, `amount_in`, `amount_out`, `accumulated`, `transaction_content`, `reference_number`, `code`, `bank_brand_name`, `webhook_success`. Tài liệu không ghi giới hạn tần suất và khuôn lỗi. **`id` này không phải `id` số nguyên của webhook**; tài liệu không nói `reference_number` có trùng `referenceCode` của webhook không. Vì vậy đối soát mặc định chỉ báo, không tự nhận (mục 1.6).
- **Pháp lý** (Claude không phải luật sư; ghi để người dùng hỏi người có chuyên môn, không viết thành cam kết trong điều khoản): website có chức năng đặt hàng trực tuyến phải thông báo với Bộ Công Thương qua online.gov.vn; Luật Thương mại điện tử 2025 có hiệu lực từ 01/07/2026; hộ và cá nhân kinh doanh bỏ thuế khoán từ 01/01/2026, ngưỡng doanh thu chịu thuế đã đổi nhiều lần trong năm 2026. Việc 51 của người dùng.
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Công tắc, trang quản trị của nó, xem trước người bị ảnh hưởng | `MoDuChucNang` (`bat`, `luu`, `choTat`, `xemTruoc`), `TrangMoDuChucNang` |
| Cài đặt bán, trang Thanh toán | `CaiDatThanhToan`, `TrangThanhToan` |
| Khớp đơn, việc tay, hoàn tiền | `KhopDon`, `KhopTay` (`LY_DO`), `HoanTien`, `SePay::xuLy` |
| Bảng so sánh gói, gói đang bán | `Goi::bangSoSanh`, `Goi::dangBan`, `Goi::cua` |
| Cấp gói | `CapGoi::cap` |
| Điều khoản, phiên bản, hỏi đồng ý lại | `config/phap_ly.php`, `PhapLyController`, `resources/views/phap-ly/{vi,en}`, `DongY`; mục 1.8 của `viec-cong-g5.md` là mẫu cách sửa và test |
| Trang công khai, sitemap | `routes/cong-khai.php`, `CongKhaiController` (`mucLuc`, `sitemapTrang`), `resources/views/cong-khai` |
| Dải ở đầu Hôm nay | dải đồng ý điều khoản trong `screens/HomNay.tsx` (khoá `legal`) |
| Thư hàng loạt qua hàng đợi | `HetHan::nguoiNhan` (luật ai nhận thư), thư `GoiSapHetHan` |
| Sao lưu, khôi phục | lệnh `app:sao-luu` (hằng ngày 19:47, giữ 7 bản ở `storage/app/sao-luu`), `tools/cong-beta/khoi_phuc.sh`, việc `khoi-phuc` của `cong-beta.yml` (mẫu nạp khoá SSH) |
| Đo web thật | `cong-beta.yml` (`kiem-ngoai`, `lighthouse`, `zap`), `tools/cong-beta/kiem_ngoai.py`, `lighthouse.mjs` |
| Tự kiểm và báo cáo của một giai đoạn | `tools/tu-kiem/tu_kiem_g5.py`, `test_tu_kiem_g5.py`, `docs/tu-kiem-g5.json`, `docs/bao-cao-g5.md` |
| Xoá tài khoản, tải dữ liệu | `XoaTaiKhoan` (`BANG_GIU` có `orders`, `subscriptions`), `XuatDuLieu`, `BangNguoiHocTest` |

## 1. Quyết định đã chốt

Fable chọn các số và luật dưới đây; người dùng chưa nói khác. Mỗi số là một hằng hoặc một ô cài đặt.

### 1.1 Thông tin người bán và hạn hoàn tiền

- `CaiDatThanhToan` thêm năm khoá (mặc định chuỗi rỗng): `seller_name` (tối đa 120), `seller_address` (tối đa 255), `seller_tax_id` (trống hoặc `^[0-9-]{10,14}$`), `seller_phone` (trống hoặc `^[0-9+ ]{8,20}$`), `bct_url` (trống hoặc bắt đầu bằng `https://online.gov.vn/`). `nguoiBan(): ?array` trả `{ name, address, tax_id, phone, bct_url }` khi có tên và địa chỉ, không thì null.
- Luật lưu thêm: `sales` = `on` cần `seller_name` và `seller_address`. Sửa helper `batBan` và test tuần 3, 4 cho đủ hai ô này.
- `TrangThanhToan`: nhóm ô "Người bán (hiện ở Điều khoản, trang Bảng giá và biên nhận)".
- `config/thanh-toan.php` thêm `hoan_ngay` = 7. Trang xem đơn của quản trị thêm dòng "Hạn hoàn theo điều khoản: tới <ngày>" hoặc "đã qua" (tính từ `paid_at`).
- `DonHang::choApi` thêm `seller` (`{ name, address, tax_id }` hoặc null). Biên nhận ở màn Đơn và thư `DonDaThanhToan` có dòng người bán khi có.

### 1.2 Điều khoản và Quyền riêng tư bản mới

`phap_ly.phien_ban` thành `2026-12-10` (mọi người được hỏi đồng ý lại một lần). Dòng "Bản nháp" ở lại. Sửa cả `vi` và `en`, cùng ý.

- **Điều khoản, mục mới "Mua gói Premium"**, các ý:
  - Người bán: tên, địa chỉ, mã số thuế, điện thoại lấy từ `nguoiBan()`; chưa điền thì không có đoạn này.
  - Giá bằng đồng Việt Nam, là số cuối cùng người mua trả. Quyền lợi từng gói ở trang Bảng giá.
  - Trả bằng chuyển khoản ngân hàng. Gói mở khi nhận đủ tiền với đúng nội dung chuyển khoản. Biên nhận gửi qua email; biên nhận chưa phải hoá đơn, cần hoá đơn thì liên hệ.
  - Thời hạn tính từ lúc thanh toán; mua thêm thì cộng nối tiếp. **Không tự gia hạn, không tự trừ tiền.** Hết hạn thì tài khoản về gói Free, tiến độ học giữ nguyên.
  - Dùng thử: mỗi tài khoản một lần, không cần thanh toán.
  - Mã giảm giá: theo điều kiện của từng mã, không đổi thành tiền.
  - Đổi giá không ảnh hưởng gói đã mua. Hạn mức của các chức năng AI có thể đổi; đổi theo hướng giảm thì báo trước.
- **Mục mới "Hoàn tiền"**: yêu cầu trong `hoan_ngay` ngày kể từ ngày thanh toán, qua trang Liên hệ, thì được hoàn đủ bằng chuyển khoản trong 7 ngày làm việc và gói bị thu hồi. Sau thời gian đó không hoàn, trừ khi Lernbuch ngừng cung cấp dịch vụ hoặc lỗi thuộc về Lernbuch. Chuyển thừa thì được trả lại phần thừa. Số ngày in từ config.
- **Quyền riêng tư, thêm:** khi mua gói chúng tôi lưu đơn hàng và nhận từ ngân hàng qua SePay: số tiền, giờ, nội dung chuyển khoản, mã tham chiếu, tên ngân hàng; không nhận và không lưu số thẻ hay mật khẩu ngân hàng. SePay (Việt Nam) vào danh sách "Ai xử lý giúp". Sổ sách đơn hàng được giữ lại sau khi xoá tài khoản.
- Test (theo mẫu 1.8 của cổng G5): hai trang, hai tiếng có các ý mới (so chuỗi khoá ngắn); số ngày hoàn đổi theo config; có và không có người bán; người đã đồng ý bản `2026-12-08` nhận `legal` rồi hết sau khi đồng ý.
- App, màn Gói: khi `can_buy`, dưới danh sách gói có câu `goi.dongYMua` kèm link `/dieu-khoan` (mở tab mới).

### 1.3 Trang bảng giá công khai

- Route `{tieng}/preise` trong `routes/cong-khai.php` (tên `cong-khai.gia`), `CongKhaiController::gia`, view `cong-khai/gia.blade.php` theo khung `ngu-phap.blade.php`. Luôn trả 200, không theo công tắc trang công khai. Có trong `sitemapTrang`, có `hreflang` hai tiếng, có trong `robots` như các trang công khai khác.
- `Goi::bangCongKhai(): array` (`compare`, `offers` như `bangSoSanh`, không cần người dùng; `offers` rỗng khi `sales` khác `on`).
- Nội dung: tiêu đề; bảng 12 hàng Free và Premium (cùng thứ tự và cách ghi số với màn Gói: "Không giới hạn", "n lượt mỗi ngày", "n chế độ"); các gói đang bán kèm giá và giá cũ gạch, hoặc câu "sắp mở bán"; nút tới `/app/goi`; ba câu ngắn về thanh toán (chuyển khoản, không tự gia hạn, hoàn trong `hoan_ngay` ngày) kèm link Điều khoản; chân trang có người bán và link `bct_url` (chữ `gia.daThongBao`) khi có.
- Link tới trang này: trang chủ (`welcome`), chân các trang công khai, thư báo trước (1.5).
- Chữ:

| Khoá | Việt | Anh |
| --- | --- | --- |
| `gia.tieuDe` | Bảng giá Lernbuch | Lernbuch pricing |
| `gia.moTa` | Học tiếng Đức miễn phí với gói Free. Gói Premium mở toàn bộ nội dung và các chức năng AI. | Learn German for free on the Free plan. Premium unlocks all content and the AI features. |
| `gia.sapBan` | Gói Premium sắp mở bán. Hiện mọi chức năng đang miễn phí. | Premium goes on sale soon. For now every feature is free. |
| `gia.vaoApp` | Vào app để mua | Open the app to buy |
| `gia.thanhToan` | Thanh toán bằng chuyển khoản ngân hàng. Gói không tự gia hạn. Hoàn tiền trong :n ngày. | Pay by bank transfer. Plans do not renew automatically. Refunds within :n days. |
| `gia.nguoiBan` | Người bán | Seller |
| `gia.daThongBao` | Đã thông báo Bộ Công Thương | Registered with the Ministry of Industry and Trade |

### 1.4 Ngày tắt công tắc và điều kiện tắt

- Hai cài đặt mới trong `settings`: `plans.close_at` (giây Unix hoặc null: 00:00 giờ Việt Nam của ngày dự định tắt) và `plans.notice_sent_at` (giây Unix hoặc null).
- `MoDuChucNang::datNgayTat(?string $ngay, User $nguoiSua)`: chỉ quản trị cao nhất; ngày `YYYY-MM-DD` phải cách hôm nay ít nhất `BAO_TRUOC_NGAY = 7` ngày; null là bỏ ngày. **Đổi hoặc bỏ ngày thì xoá `notice_sent_at`** (phải báo lại). Ghi `NhatKy`.
- `MoDuChucNang::dieuKienTat(): list<string>` trả các câu còn thiếu, rỗng là tắt được:
  1. "Chưa mở bán." (`billing.sales` khác `on`)
  2. "Chưa đặt ngày tắt." / "Chưa tới ngày tắt (<ngày>)."
  3. "Chưa gửi thư báo trước." / "Thư báo trước gửi chưa đủ 7 ngày."
- Bỏ hằng `CHO_TAT`. `choTat()` = `self::$choTat ?? (self::dieuKienTat() === [])`. `luu(false, …)` khi chưa đủ điều kiện ném lỗi kèm các câu trên. Bật lại thì luôn được.
- `TrangMoDuChucNang`: ô ngày dự định tắt; danh sách điều kiện có dấu đạt hay chưa; nút tắt chỉ hiện khi đủ; xem trước người bị ảnh hưởng giữ như cũ.
- `Goi::cua` thêm khoá `open_access_until` (giây của `close_at` khi công tắc đang bật và có ngày, không thì null). Test nào so đúng danh sách khoá của `plan` thì thêm khoá này.

### 1.5 Báo trước và quà cho người beta

`App\Support\Goi\BaoMoBan`:

- `nguoiNhan()`: người học `active`, đã xác minh email, không phải nhân viên, không phải khách xem thử.
- `gui(User $nguoiSua): int`: chỉ quản trị cao nhất; cần `close_at`; đã có `notice_sent_at` thì từ chối. Xếp thư `SapMoBan` vào hàng đợi cho từng người, đặt `notice_sent_at`, ghi `NhatKy` (`plans.notice`). Trả số người.
- `tangQua(int $soNgay, User $nguoiSua): int`: `soNgay` từ 1 tới 365. Người nhận: `nguoiNhan()` có tài khoản tạo trước lúc bấm, không có gói bậc 2 đang chạy, chưa có dòng gói nào mang ghi chú `QUA = 'Quà cảm ơn người beta'`. Mỗi người một `CapGoi::cap` với gói bậc 2 đầu tiên của `Goi::dangBan()` (không có thì `premium_1m`). Trả số người. Bấm lại không tặng lần hai.
- `demNhan()`, `demQua()`: số người sẽ nhận, để hiện trước khi bấm.

`TrangMoDuChucNang` thêm hai hành động có hộp xác nhận ghi rõ số người: "Gửi thư báo trước" và "Tặng gói cho người beta" (ô số ngày, mặc định 30).

Thư `SapMoBan` (khung `GoiSapHetHan`; ngày theo giờ Việt Nam). Nhóm `sap_mo_ban` trong `thu.php`:

| Khoá | Việt | Anh |
| --- | --- | --- |
| `tieu_de` | Lernbuch: thay đổi từ ngày :ngay | Lernbuch: changes from :ngay |
| `loi_dau` | Cảm ơn bạn đã dùng Lernbuch trong thời gian thử nghiệm. Từ ngày :ngay, một số bài và chức năng sẽ thuộc gói Premium. | Thank you for using Lernbuch during the beta. From :ngay, some lessons and features will be part of the Premium plan. |
| `giu` | Gói Free vẫn miễn phí. Thẻ bạn đã học vẫn ôn được, tiến độ giữ nguyên. | The Free plan stays free. You can still review the cards you have learned, and your progress is kept. |
| `nut` | Xem bảng giá | See pricing |
| `loi_cuoi` | Điều khoản có thêm phần mua gói và hoàn tiền; app sẽ mời bạn đọc và đồng ý. | The terms now cover buying a plan and refunds; the app will ask you to read and accept them. |

App: `Toi.plan` thêm `open_access_until?: number | null`. Dải `BaoMoBan` ở đầu Hôm nay (dưới dải đồng ý điều khoản) khi có số này: câu `goi.baoTruoc`, link `goi.xemGoi` tới `/goi`, nút đóng `goi.dong` (nhớ theo máy và theo ngày bằng `localStorage` trong `try/catch`). Màn Gói: câu beta thêm `goi.betaToi`.

| Khoá | Việt | Anh |
| --- | --- | --- |
| `goi.baoTruoc` | Từ ngày {ngay}, một số bài và chức năng sẽ thuộc gói Premium. Thẻ đã học vẫn ôn được. | From {ngay}, some lessons and features will be part of Premium. You can still review learned cards. |
| `goi.xemGoi` | Xem gói | See plans |
| `goi.dong` | Đóng | Dismiss |
| `goi.betaToi` | Miễn phí tới hết ngày {ngay}. | Free until the end of {ngay}. |
| `goi.dongYMua` | Bấm Mua là bạn đồng ý với Điều khoản, gồm phần mua gói và hoàn tiền. | By choosing Buy you agree to the Terms, including the purchase and refund sections. |

(`{ngay}` ở dải và câu beta là ngày **trước** `close_at` một ngày khi nói "tới hết ngày", là chính ngày `close_at` khi nói "từ ngày".)

### 1.6 Đối soát với SePay

- `config/thanh-toan.php` thêm `sepay.api_token` = `env('SEPAY_API_TOKEN')`; thêm vào `.env.example`, `.env.production.example`, `env-production.py`, bước deploy của `ci.yml` như hai khoá webhook.
- `CaiDatThanhToan` thêm `reconcile`: `off` (mặc định), `report`, `auto`; khác `off` cần có token.
- `App\Support\ThanhToan\DoiSoat`:
  - Hằng: `GIO = 48`, `CHO_PHUT = 40` (bỏ qua giao dịch mới hơn 40 phút: SePay còn đang gửi lại webhook), `TRANG_TOI_DA = 10`.
  - `chay(bool $thu = false): array{doc: int, da_co: int, thieu: int, nhan: int, loi: ?string}`. Gọi API bằng `Http::withToken()->timeout(20)`; lỗi mạng hoặc mã khác 200 thì `loi` có chữ ngắn (không có token, không có thân trả về), không ném.
  - Bỏ qua giao dịch có `account_number` và `va` đều khác `account_number` trong cài đặt (so như webhook).
  - `daCo(array $gd): bool`: có `payments` cổng `sepay` mà (a) `gateway_txn_id` = `api:` + `id`; hoặc (b) cùng số tiền và `payer_info.reference` = `reference_number` (khác rỗng); hoặc (c) cùng số tiền, `paid_at` = `transaction_date` (giờ Việt Nam) và `transfer_content` = `transaction_content`.
  - Thiếu: thêm dòng `payments` cổng `sepay`, `gateway_txn_id` `api:<id>`, `status` `unmatched`, lý do `thieu_webhook`, `payer_info.order_code` = mã đơn tìm được trong nội dung, `raw` = giao dịch. Dòng này hiện ở Giao dịch → Chưa khớp, nhân viên bấm "Khớp vào đơn" như thường. Thêm `'thieu_webhook' => 'SePay có, webhook chưa về'` vào `KhopTay::LY_DO`.
  - Chế độ `auto`: ngay sau khi thêm, nếu `KhopDon::lyDo` (luật thường, không bỏ qua hạn, không nhận thiếu) là null thì khớp luôn: `succeeded`, `ghiNhan`, `baoThu`.
  - Lưu kết quả lần chạy gần nhất vào `settings` (`billing.reconcile_last`) để trang Thanh toán hiện.
- `SePay::xuLy`, nhánh 4 (đã có giao dịch): thêm trường hợp đã có dòng `api:` cùng số tiền và cùng `reference` → sự kiện `processed`, không ghi thêm. Các nhánh khác giữ nguyên.
- Lệnh `app:doi-soat-sepay {--thu}`, lịch mỗi 30 phút, tự thôi khi `reconcile` là `off` hoặc không có token.
- `TrangThanhToan`: ô "Đối soát với SePay" (Tắt / Chỉ báo / Tự nhận), "Token API: đã đặt / chưa đặt" (không in giá trị), "Lần đối soát gần nhất: giờ, đọc n, đã có n, thiếu n, lỗi".

### 1.7 Sao lưu ra ngoài alwaysdata

- Workflow `.github/workflows/sao-luu-ngoai.yml`: chạy hằng ngày 20:30 UTC và gọi tay. **Không có secret `BACKUP_PASSPHRASE` thì thoát 0 với dòng "chưa bật"** (người dùng đặt secret là đồng ý bật).
- `tools/cong-beta/sao_luu_ngoai.sh` (luật như `khoi_phuc.sh`: không `set -x`, không in dữ liệu): lấy bản mới nhất trong `storage/app/sao-luu` qua SSH; `gzip -t`; mã hoá `gpg --batch --symmetric --cipher-algo AES256` với mật khẩu qua file tạm quyền 0600; giải mã thử và so sha256 với bản gốc; xoá bản chưa mã hoá. Workflow tải bản `.gpg` lên bằng `upload-artifact` (`retention-days: 30`, tên `sao-luu-YYYYMMDD`). Ghi `cong-beta/sao-luu-ngoai/ket-qua.json` vào `ci-results`: ngày, số byte, tuổi bản sao lưu (giờ), `dat`. Bản cũ hơn 26 giờ là không đạt.
- Chế độ `--tu-file <đường dẫn>` (không SSH) để test: `tools/cong-beta/test_sao_luu_ngoai.py` chạy mã hoá, giải mã, so băm; mật khẩu sai thì giải mã hỏng; file không phải gzip thì dừng.
- `docs/huong-dan-alwaysdata.md`: thêm mục "Lấy bản sao lưu ngoài" (tải artifact, `gpg -d`, nạp như bản thường).
- Repo đang công khai: ai đăng nhập GitHub cũng tải được artifact, nên chỉ đưa lên bản đã mã hoá; mật khẩu do người dùng tự đặt và tự giữ.

### 1.8 Rà soát đường thanh toán

Mỗi dòng là một test hoặc một phép đo; tìm ra lỗi thì sửa và ghi vào báo cáo.

- `ThanhToanRaSoatTest` (mới):
  - `POST don` bỏ qua ô lạ (`total`, `status`, `user_id`, `discount`); người A không lấy được QR hay đơn của người B (đã có, dẫn lại).
  - Thử mã giảm giá liên tục bị `throttle` chặn; `POST goi/dung-thu` cũng vậy.
  - Webhook: thân 1 MB có chữ ký sai trả 401 và không ghi gì; phương thức `GET` trả 405; không dòng log nào chứa khoá hay chữ ký (`Log::spy`).
  - Không trang quản trị nào in giá trị ba khoá (`khoa-live`, `khoa-test`, token).
  - Tải CSV, hoàn, khớp, ghi tay, gửi thư báo trước, tặng quà: gọi thẳng bằng vai không có quyền đều 403.
  - Tải dữ liệu của người học có đơn và gói của chính họ, không có giao dịch thô; xoá tài khoản giữ `orders`, `subscriptions` (sổ sách) và webhook trả tiền cho đơn của người đã xoá không lỗi (giao dịch thành `succeeded`, không gửi thư).
- `HieuNangG4Test` (khung `HieuNangG5Test`): với 10.000 đơn và 10.000 giao dịch, `GET goi`, `POST don`, một webhook khớp đơn, `DoanhThu::thang` đều dưới 200 ms và số truy vấn không tăng theo số đơn.
- `kiem_ngoai.py` thêm: `/vi/preise` và `/en/preise` trả 200; `POST /api/webhook/sepay` không chữ ký trả 401 hoặc 503 (không 200, không 500); `GET /api/v1/don/<ULID>` đòi đăng nhập. Có test trong `test_kiem_ngoai.py`.
- `lighthouse.mjs` thêm `/vi/preise`, `/app/goi`. `zap` thêm `/vi/preise` vào danh sách địa chỉ.
- Trình duyệt `tests/e2e/cong-mo-ban.spec.ts` (tài khoản 37; seeder dọn như 36): trang bảng giá hai tiếng có bảng 12 hàng, giá "99.000 đ", link vào app; đạt axe hai nền, không tràn ngang. Dải báo trước và câu beta kiểm bằng `page.route` (thêm `open_access_until` vào `GET toi`); đóng dải rồi tải lại trang vẫn đóng. Quản trị: trang Mở đủ chức năng có danh sách điều kiện, **không có nút tắt** (máy thử chưa đủ điều kiện).

### 1.9 Tự kiểm G4 và báo cáo G4

`tools/tu-kiem/tu_kiem_g4.py` theo khuôn `tu_kiem_g5.py` (có `test_tu_kiem_g4.py` kiểm mọi tên test dẫn ra là có thật), ghi `docs/tu-kiem-g4.json`. 18 mục:

| # | Mục | Bằng chứng |
| --- | --- | --- |
| 1 | Quyền lợi theo gói ở máy chủ và quản trị (tuần 1) | test tuần 1 |
| 2 | Quyền lợi trong app: dấu khoá, mời nâng cấp, màn Gói (tuần 2) | test và spec tuần 2 |
| 3 | Đơn, mã QR, webhook, mở gói, thư (tuần 3) | test và spec tuần 3 |
| 4 | Quản trị bán hàng, hoàn tiền, mã giảm giá, dùng thử, nhắc gia hạn (tuần 4) | test và spec tuần 4 |
| 5 | Bán tắt thì không ai tạo được đơn; công tắc bật thì không ai bị khoá | `DonApiTest`, `KiemGoiTest` |
| 6 | Tắt công tắc chỉ khi đủ ba điều kiện; tắt rồi người Free về đúng số | test 1.4, `QuyenLoiG5Test` |
| 7 | Điều khoản mua bán, hoàn tiền, quyền riêng tư bản mới; người bán | test 1.1, 1.2 |
| 8 | Trang bảng giá công khai | test 1.3, spec |
| 9 | Báo trước: dải, thư, quà beta | test 1.5, spec |
| 10 | Đối soát SePay ở ba chế độ | test 1.6 |
| 11 | Sao lưu ra ngoài, khôi phục được | `sao-luu-ngoai`, `khoi-phuc` trên `ci-results` |
| 12 | Bảo mật đường thanh toán | `ThanhToanRaSoatTest`, `kiem-ngoai`, `zap` |
| 13 | Dữ liệu người học: tải dữ liệu, xoá tài khoản | `ThanhToanRaSoatTest`, `BangNguoiHocTest` |
| 14 | Hiệu năng | `HieuNangG4Test`, `lighthouse` |
| 15 | Trợ năng và giao diện: axe hai nền hai cỡ, Impeccable 0 lỗi | Playwright, `impeccable-cong-mo-ban.json` |
| 16 | 5 loại database và Windows | `nightly`, `windows` |
| 17 | Chạy thử bằng Test mode của SePay (người dùng) | ghi tay ngày và kết quả, việc 43 |
| 18 | Một đơn thật, một lần hoàn thật, đối soát không báo thiếu (người dùng) | ghi tay, việc 48 |

Trạng thái: `dat`, `dat_mot_phan`, `chua_dat`, `chua_chay`. Mục 11, 12 (phần đo), 14 (phần `lighthouse`) là `chua_chay` tới đợt 2; mục 17, 18 là `chua_chay` tới khi người dùng báo.

`docs/bao-cao-g4.md` theo khuôn `bao-cao-g5.md`: tóm tắt; bảng 18 mục; số đo; "rà soát tìm ra và đã sửa"; "đã giao"; "chưa làm, cần bạn"; và mục **"Trước ngày tắt công tắc"** là danh sách đánh số việc 47 đến 52 kèm trạng thái.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: code, không cần gì từ người dùng

- [x] 1.1 người bán, hạn hoàn. 1.2 hai trang pháp lý, câu đồng ý ở màn Gói.
- [x] 1.3 trang bảng giá, sitemap, link.
- [x] 1.4 ngày tắt, điều kiện tắt, `open_access_until`. 1.5 `BaoMoBan`, thư, hai hành động, dải ở Hôm nay.
- [x] 1.6 đối soát. 1.7 sao lưu ngoài.
- [x] 1.8 các test rà soát, `kiem_ngoai.py`, `lighthouse.mjs`, spec; tài khoản 37 (`SO_TAI_KHOAN_HOC = 37`, `NguoiHocThuSeederTest` 74 thành 76, chú thích `phien.ts`).
- [x] Đủ ba lệnh kiểm, CI; lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính; `nightly`; `windows` (có sửa file mẫu `.env`).
- [x] 1.9 `tu_kiem_g4.py`, `tu-kiem-g4.json`, `bao-cao-g4.md` (bản đầu, các mục đo còn `chua_chay`).
- [x] Báo người dùng (mục 4), hỏi đưa `work/cong-mo-ban` lên `main` (**gồm cả tuần 4 chưa lên**; một migration của tuần 4, `dien-tap` đã đạt ở tuần 4).

### Đợt 2: đo trên web thật (sau khi đợt 1 lên web)

- [x] `kiem-ngoai`, `lighthouse`, `zap` của `cong-beta.yml`.
- [ ] `sao-luu-ngoai` (khi người dùng đã đặt `BACKUP_PASSPHRASE`; chưa thì ghi `chua_chay`), rồi `khoi-phuc`.
- [ ] Sửa cái chưa đạt; chạy lại phép đo đó. Cập nhật `tu-kiem-g4.json`, `bao-cao-g4.md`.

### Đợt 3: ghi kết quả việc của người dùng

- [ ] Khi người dùng báo xong việc 43, 48: ghi ngày và kết quả vào mục 17, 18. Đối soát báo `thieu_webhook` cho đơn đã có webhook thì đó là lỗi ghép trường ở `DoiSoat::daCo`: xin người dùng chép dòng "Dữ liệu gốc" của hai giao dịch (trang Giao dịch), sửa, thêm test.
- [x] Cập nhật `lo-trinh-g4.md`, `CLAUDE.md`, `huong-dan-lam-viec.md` (bảng "Có thêm từ cổng mở bán").

## 3. Tự kiểm của việc này và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Người bán: năm khoá hợp lệ và không hợp lệ; `on` thiếu người bán bị từ chối; `choApi` có `seller`; biên nhận và thư có dòng người bán, không có khi chưa điền | `CaiDatThanhToanTest`, `DonApiTest`, `DonThuTest`, `screens/Don.test.tsx` |
| 2 | Điều khoản và Quyền riêng tư: các ý của 1.2 ở hai tiếng; số ngày hoàn theo config; hỏi đồng ý lại | `PhapLyMuaBanTest` (mới) |
| 3 | Trang bảng giá: 200 ở hai tiếng; bảng 12 hàng khớp `Goi::bangSoSanh`; bán tắt thì không có giá mà có câu sắp bán; bán mở thì có giá và giá cũ; không cookie; có trong sitemap; tiếng lạ 404 | `BangGiaCongKhaiTest` (mới) |
| 4 | Ngày tắt: đặt ngày cách dưới 7 ngày bị từ chối; đổi ngày xoá `notice_sent_at`; ba điều kiện, từng cái thiếu thì `luu(false)` ném đúng câu; đủ thì tắt được; bật lại luôn được; nhân viên thường không đặt được; `open_access_until` đúng | `MoDuChucNangTest` |
| 5 | Báo trước: `gui` xếp đúng số thư, đúng người (không khách, nhân viên, chưa xác minh); gọi lần hai bị từ chối; chưa có ngày bị từ chối; thư đúng chữ hai tiếng. Quà: đúng người, đúng số ngày, bấm lại không tặng thêm, người đang có gói không nhận | `BaoMoBanTest` (mới) |
| 6 | Đối soát (`Http::fake`): `off` không gọi mạng; `report` thêm dòng `thieu_webhook` cho giao dịch thiếu và không đụng đơn; chạy lại không thêm lần hai; giao dịch đã có theo cả ba cách (a), (b), (c) được bỏ qua; mới hơn 40 phút bỏ qua; sai tài khoản bỏ qua; `auto` khớp và mở gói, thiếu tiền thì để chưa khớp; webhook về sau cho giao dịch đã nhận qua API không ghi thêm; API lỗi 500, 401, hết giờ: `loi` có chữ, không ném, không ghi; phân trang dừng ở 10 trang | `DoiSoatTest` (mới) |
| 7 | Sao lưu ngoài: mã hoá rồi giải mã ra đúng băm; mật khẩu sai hỏng; không phải gzip thì dừng; không secret thì workflow thoát 0 | `test_sao_luu_ngoai.py` |
| 8 | Rà soát: mọi dòng của 1.8 | `ThanhToanRaSoatTest`, `HieuNangG4Test`, `test_kiem_ngoai.py` |
| 9 | App: dải báo trước hiện, đóng, nhớ; câu beta có ngày; câu đồng ý mua có link; tiếng Anh | `screens/HomNay.test.tsx`, `screens/Goi.test.tsx` |
| 10 | Trình duyệt: mục 1.8 dòng cuối | `tests/e2e/cong-mo-ban.spec.ts`, `quan-tri.spec.ts` |
| 11 | Tự kiểm G4 chạy được, mọi tên test dẫn ra có thật | `test_tu_kiem_g4.py` |

## 4. Xong đợt 1 khi

1. Mọi ô của đợt 1 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `nightly`, `windows` đạt; Impeccable 0 lỗi chính.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/cong-mo-ban`. Không bấm nút nào của mục 1.4, 1.5 trên web thật.
4. Báo người dùng tối đa 8 dòng: mười một mục tự kiểm kèm số test; việc lệch ở mục 5; hỏi đưa lên `main` (gồm tuần 4); nói rõ sau deploy người học thấy gì (bản điều khoản mới cần đồng ý lại, trang bảng giá chưa có giá); nhắc việc 47 đến 52 theo thứ tự.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: đối soát mặc định tắt và có mức "chỉ báo" vì chưa có payload thật để biết trường nào của API trùng trường nào của webhook. Ở mức chỉ báo, ghép sai trường chỉ sinh dòng thừa trong Giao dịch chưa khớp, không mở gói hai lần và không tính doanh thu hai lần (đơn đã trả thì khoản thứ hai luôn là chưa khớp).
- Fable, lúc soạn: gửi thư báo trước và tặng quà là nút trong quản trị, không phải lệnh, để người dùng tự bấm và thấy số người trước khi bấm.
- Fable, lúc soạn: hạn hoàn 7 ngày, quà beta mặc định 30 ngày, báo trước 7 ngày là đề xuất; người dùng chưa chốt quyết định 4 và 6.
- Fable, lúc soạn: bản sao lưu ngoài nằm ở artifact của GitHub (repo công khai) nên bắt buộc mã hoá; workflow chỉ chạy khi người dùng tự đặt mật khẩu. Người dùng chọn repo riêng tư hoặc nơi lưu khác thì sửa bước tải lên.
- Fable, lúc soạn: điều khoản không nhắc gói trọn đời riêng; cam kết "trọn đời" nghĩa là gì khi dịch vụ dừng là câu hỏi cho người có chuyên môn (việc 51).
- Opus, đợt 1 (09/12): dải báo trước dùng khoá có sẵn `goi.xemGoi` ("Xem gói Premium") thay vì thêm khoá cùng tên "Xem gói"; `goi.dongYMua` có chỗ `{dieuKhoan}` để chữ "Điều khoản" là link (câu đọc ra giống hệt bảng 1.5). Trang bảng giá thêm vài khoá ngoài bảng 1.3 (`gia.cacGoi`, `gia.xemDieuKhoan`, nhãn 12 hàng) ở `lang/{vi,en}/gia.php`.
- Opus: test dải báo trước nằm trong `HomNay.test.tsx` nhưng dựng cả app (`renderAppCoTaiKhoan`) như test dải điều khoản ở `Tuan8.test.tsx`, vì dải đọc `toi` của tài khoản.
- Opus: quà beta theo đúng luật 1.5 "không có gói bậc 2 đang chạy lúc bấm": người có gói lúc bấm lần đầu, sau đó gói hết, thì lần bấm sau vẫn nhận (một lần). `BaoMoBanTest` ghi rõ điều này.
- Opus: `kiem_ngoai.py` chấp nhận `GET /api/v1/don/<mã>` trả 401, 403 hoặc 404 (không có đơn trong thân): web thật đang cho khách vào bằng tài khoản xem thử nên không phải lúc nào cũng là 401.
- Opus: ZAP không thêm địa chỉ riêng: `zap-baseline.py` chỉ nhận một `-t`; trang chủ đã có link tới `/vi/preise` nên spider đi tới đó.
- Opus: `HieuNangG4Test` dùng 20 người cho 10.000 đơn (số người không đổi truy vấn nào đang đo) và tắt giới hạn số lần gọi trong test.
- Opus: kết quả sao lưu ngoài ghi thêm `luc` (giờ ISO) để công cụ tự kiểm biết ngày đo.
- Opus, đợt 2 (09/12): người dùng đã đồng ý đưa lên `main` cùng lúc giao việc; lên `main` bản `fc5e04e`, migration tuần 4 chạy sau khi tự sao lưu, `/up` 200. Lighthouse 20/21 (`/vi/preise` P 100, `/app/goi` P 97; `/app/hom-nay` P 88 vì CLS 0,21, có từ cổng G5, không sửa trong việc này); ZAP đạt; `sao-luu-ngoai` chạy thử ra "chưa bật" (thoát 0) vì chưa có secret.
