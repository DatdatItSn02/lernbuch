# G4 tuần 4: Quản trị đơn, hoàn tiền, mã giảm giá, dùng thử, nhắc gia hạn (danh sách việc)

Viết 09/12/2026, sau khi tuần 3 đã lên `main` (`cfefacf`). Nhánh `work/g4-tuan4` (tạo từ `main`, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 4: quyết định đã chốt, API, thuật toán, chữ hai tiếng, test. Không dò lại, không tra web. Chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng.

**Xong tuần này thì có gì:**

- Quản trị có nhóm **Bán hàng**: Đơn hàng, Giao dịch (khớp tay tiền chưa khớp, ghi tay tiền không qua webhook), Mã giảm giá, Doanh thu (có tải CSV); ghi **hoàn tiền** và thu hồi gói.
- Người học nhập **mã giảm giá** khi mua, **dùng thử** Premium một lần, thấy **đơn của mình** ở màn Gói.
- Gói hết hạn thì dòng gói đổi trạng thái đúng giờ; thư **nhắc gia hạn** trước 7 ngày và 1 ngày, thư báo đã hết hạn.

**Bán vẫn tắt, dùng thử mặc định tắt**, nên sau deploy người học không thấy gì mới. Yêu cầu cứng: `SePayWebhookTest` của tuần 3 đạt mà **không sửa dòng nào**.

**Không làm tuần này** (cổng mở bán hoặc sau): đối soát bằng API SePay (xem mục 0); mã giảm giá kiểu `days`; đơn 0 đồng; thư báo hoàn tiền; tự chuyển tiền hoàn (nhân viên chuyển tay ở app ngân hàng, hệ thống chỉ ghi); hoá đơn điện tử; trang bảng giá công khai; điều khoản mua bán; tự gia hạn; gói B2B. Không đổi luật khớp của webhook. Không đọc, ghi hay cầm khoá. Không tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- **Có một migration** (mục 1.1): thêm một cột vào `subscriptions`. Chạy `dien-tap` trước khi hỏi đưa lên `main`.
- Quyết định 6 (chính sách hoàn tiền) chưa có trả lời. Không chặn code: hệ thống chỉ **ghi lại** khoản hoàn mà nhân viên đã chuyển tay, lúc nào cũng ghi được. Câu chữ chính sách thuộc điều khoản mua bán (cổng mở bán).
- **Đối soát bằng API SePay dời sang cổng mở bán.** Kiểm 09/12/2026 (developer.sepay.vn, `GET https://userapi.sepay.vn/v2/transactions`): `id` của API là UUID, còn `id` trong webhook là số nguyên; tài liệu không nói hai số ứng với nhau thế nào và không bảo đảm `reference_number` là duy nhất. Tự đối soát lúc này có thể ghi một khoản tiền hai lần. Cần payload thật của người dùng để đối chiếu. Tuần này thay bằng **ghi giao dịch tay** (mục 1.6); SePay cũng có nút gửi lại webhook đã mất.
- Quyền đã có trong `seed.sql`: `orders.view` (admin, support, accountant), `orders.refund` (admin, accountant), `plans.manage` (admin). Không thêm quyền.
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Đơn, mã đơn, dữ liệu cho màn Đơn | `DonHang` (`tao`, `choApi`, `dangCho`, `choMua`, `timMa`, `NHAN_TRE_NGAY`), `Order::conCho` |
| Webhook, mười nhánh khớp | `SePay::nhan`, `xuLy`; mở gói `KichHoat::tuDon`, `han`; thư `DonDaThanhToan` |
| Cài đặt bán, trang Thanh toán | `CaiDatThanhToan` (`MAC_DINH`, `hopLe`, `luu`, `choMua`), `TrangThanhToan` |
| Cấp và thu hồi gói | `CapGoi::cap`, `thuHoi`; `Subscription::DANG_CHAY`; `Goi::goiRieng`, `dangBan`; `QuyenLoi::moTam` |
| Trang quản trị có trang xem và hành động có form | `NguoiHocResource`, `ViewNguoiHoc` (hành động `cap-goi`), `HoTroResource` |
| Xuất CSV | `SoGiayPhep` (`csv`, `o`, `tenFile`), nút tải ở `ListNguons` |
| Lệnh theo lịch, gửi thư hàng loạt | `NhacHoc` (lệnh), `routes/console.php`; thư `TraLoiHoTro`, `lang/*/thu.php` |
| App | `screens/Goi.tsx` (`GoiDangBan`), `screens/Don.tsx` (`DongTt`, `DonHet`), `lib/don.ts`, `lib/goi.ts` |
| Test | Pest: `batBan`, `goiSePay`, `thanSePay`, `capGoi`, `nguoiFree`, `nhanVien`, `dongNhatKy`; Vitest: `test/goiGia.ts`, `test/donGia.ts`; trình duyệt: `g4-tuan3.spec.ts`, `quan-tri.spec.ts` |

## 1. Quyết định đã chốt

Fable chọn các số và luật dưới đây theo cách đơn giản nhất; người dùng chưa nói khác. Mỗi số là một hằng trong lớp ghi kèm.

### 1.1 Migration

`database/migrations/2027_03_30_000001_nhac_gia_han.php`: bảng `subscriptions` thêm `reminded_stage TINYINT UNSIGNED NOT NULL DEFAULT 0` sau `canceled_at`, chú thích `0 chưa nhắc, 1 đã nhắc trước 7 ngày, 2 đã nhắc trước 1 ngày`. Sửa `schema.sql` cùng lúc. `Subscription`: thêm vào `fillable`, `casts`.

### 1.2 Tách phần khớp đơn

`App\Support\ThanhToan\KhopDon` (mới), lấy từ `SePay::xuLy`, hành vi webhook **giữ nguyên**:

- `lyDo(?string $ma, ?Order $don, int $tien, int $bay, bool $boQuaHan = false, bool $nhanThieu = false): ?string`: các lý do `khong_ma`, `khong_thay_don`, `don_<status>`, `qua_han`, `thieu_tien` theo đúng thứ tự cũ; null là khớp. Hai cờ cuối chỉ dùng cho khớp tay.
- `ghiNhan(Order $don, Payment $p): void` (gọi trong giao dịch database): đơn thành `paid`, `paid_at`; trả thừa ghi `meta.overpaid`, trả thiếu (khớp tay) ghi `meta.underpaid`; `KichHoat::tuDon`; `MaGiamGia::ghiDung($don)`; `NhatKy::ghi('order.paid', …)`.
- `baoThu(Order $don): void`: gửi `DonDaThanhToan`, lỗi thì `report` (như cũ). Gọi sau giao dịch database.

`SePay::xuLy` gọi ba hàm này.

### 1.3 Mã giảm giá

Model `Coupon` (`SoftDeletes`, `GhiNhatKy`; `plan_ids` cast mảng). `App\Support\ThanhToan\MaGiamGia`:

- Hằng: `TOI_THIEU = 10000` (đơn sau giảm không dưới số này), `PHAN_TRAM_TOI_DA = 90`, `MAU = '/^[A-Z0-9]{3,40}$/'`.
- `tim(string $ma): ?Coupon`: bỏ dấu cách, viết hoa; sai `MAU`, không có, đã xoá, `is_active` 0, hoặc `kind` là `days` thì null.
- `kiem(Coupon $c, User $u, Plan $goi, int $bay): ?string`, trả mã lỗi đầu tiên gặp, theo thứ tự: ngoài khoảng `starts_at`…`ends_at` → `ma_het_han`; `plan_ids` có mà không chứa gói → `ma_khong_ap_goi`; `redeemed_count` ≥ `max_redemptions`, hoặc số dòng `coupon_redemptions` của người này ≥ `per_user_limit` → `ma_het_luot`; giá gói trừ `giam` nhỏ hơn `TOI_THIEU` → `ma_qua_lon`.
- `giam(Coupon $c, int $gia): int`: `percent` → `intdiv($gia * $value, 100)`; `fixed` → `min($value, $gia)`.
- `ghiDung(Order $d): void`: đơn có `coupon_id` và chưa có dòng `coupon_redemptions` của đơn thì thêm dòng, `redeemed_count` + 1. (Đếm lúc **đã trả**, không phải lúc tạo đơn.)

`POST don` nhận thêm `coupon` (chuỗi, tuỳ chọn, tối đa 40). `DonHang::tao(User $u, string $maGoi, ?string $maGiam = null)`: có mã thì `tim` (null → 422 `ma_khong_co`), `kiem` (lỗi → 422 với mã đó); đơn ghi `coupon_id`, `discount`, `total` = giá trừ giảm. Luật dùng lại đơn chờ: thêm điều kiện cùng `coupon_id` (cả hai null cũng là cùng). `choApi` thêm `subtotal`, `discount`, `coupon` (mã hoặc null).

Chữ lỗi (`lang/vi/api.php`, `lang/en/api.php`):

| `code` | Việt | Anh |
| --- | --- | --- |
| `ma_khong_co` | Mã giảm giá không đúng. | This discount code is not valid. |
| `ma_het_han` | Mã giảm giá đã hết hạn hoặc chưa tới ngày dùng. | This discount code is not active right now. |
| `ma_khong_ap_goi` | Mã giảm giá không áp dụng cho gói này. | This discount code does not apply to this plan. |
| `ma_het_luot` | Mã giảm giá đã hết lượt dùng. | This discount code has been used up. |
| `ma_qua_lon` | Mã này giảm quá giá của gói. Chọn gói khác. | This code exceeds the price of this plan. Choose another plan. |
| `da_dung_thu` | Tài khoản này đã dùng thử hoặc đã có gói Premium. | This account has already had a trial or a Premium plan. |

### 1.4 Dùng thử

`CaiDatThanhToan` thêm khoá `trial` (bool, mặc định false). `App\Support\ThanhToan\DungThu`:

- `goi(): ?stdClass`: gói đầu tiên của `Goi::dangBan()` có `trial_days` lớn hơn 0.
- `duoc(User $u): bool`: `trial` bật; `DonHang::choMua($u)`; công tắc mở đủ chức năng **tắt**; `goi()` khác null; người này **chưa từng** có dòng `subscriptions` nào của gói bậc 2 (mọi trạng thái, mọi nguồn).
- `batDau(User $u): Subscription`: trong giao dịch, khoá dòng `users`; kiểm lại `duoc` (false → `choMua` false thì 403 `chua_ban`, còn lại 409 `da_dung_thu`); dòng mới `status` `trialing`, `source` `trial`, `starts_at` bây giờ, `ends_at` = bây giờ + `trial_days` ngày, `reminded_stage` 1 (bỏ thư "còn 7 ngày").
- Route `POST goi/dung-thu` (`throttle:5,1`) → 201 `{ data: { ends_at } }`.

### 1.5 Thêm vào `GET goi`

Hai khoá mới, sau `pending_order`:

- `trial`: `{ days, plan_name }` khi `DungThu::duoc`, không thì null.
- `orders`: tối đa 20 đơn mới nhất của người này: `{ id, code, status, total, created_at, paid_at, plan_name }`; đơn `pending` đã quá `expires_at` trả `status` `expired`. Khách xem thử: mảng rỗng.

Test nào so đúng danh sách khoá của `GET goi` thì thêm hai khoá này.

### 1.6 Khớp tay, ghi tay, huỷ đơn

`App\Support\ThanhToan\KhopTay` (mọi hàm trong giao dịch database, khoá dòng đơn và dòng giao dịch, ghi `NhatKy`, lỗi là `ValidationException` theo tên ô):

- `khop(Payment $p, string $maDon, bool $nhanThieu, int $nhanVien): Order`: chỉ giao dịch `unmatched`. Tìm đơn theo mã (viết hoa); `KhopDon::lyDo(…, boQuaHan: true, nhanThieu: $nhanThieu)` khác null thì lỗi ở ô `ma_don` (vd "Đơn này đã thanh toán.", "Thiếu 1.000 đ so với đơn."). Khớp: giao dịch thành `succeeded`, `order_id`, `matched_by`, bỏ `reason` trong `payer_info`; `KhopDon::ghiNhan`; sau giao dịch `baoThu`. Nhật ký `payment.match`.
- `ghiTay(Order $d, int $soTien, string $maThamChieu, string $ghiChu, bool $nhanThieu, int $nhanVien): Payment`: cho tiền đã về tài khoản mà không có webhook. Đơn phải `pending` hoặc `expired`. `maThamChieu` bắt buộc, `^[A-Za-z0-9._-]{4,60}$`; dòng `payments` mới có `gateway` `manual`, `gateway_txn_id` = mã tham chiếu (trùng thì lỗi "Mã tham chiếu này đã ghi rồi."), `status` `succeeded`, `matched_by`, `paid_at` bây giờ, `transfer_content` = ghi chú. Thiếu tiền mà không `nhanThieu` thì lỗi, không ghi. Rồi `ghiNhan`, `baoThu`. Nhật ký `payment.manual`.
- `boQua(Payment $p, int $nhanVien): void`: giao dịch `unmatched` không phải tiền mua gói: ghi `payer_info.dismissed_at`, `dismissed_by` (trạng thái giữ `unmatched`). `boBoQua` làm ngược lại.
- `huyDon(Order $d, int $nhanVien): void`: chỉ đơn `pending` → `canceled`. Nhật ký `order.cancel`.

### 1.7 Hoàn tiền

`App\Support\ThanhToan\HoanTien`:

- `conLai(Order $d): int` = tổng `payments` của đơn (`succeeded`, `refunded`) trừ tổng `refunds` `done`.
- `ghi(Order $d, int $soTien, string $lyDo, bool $thuHoiGoi, int $nhanVien): void` (giao dịch database, khoá dòng đơn):
  - Đơn phải `paid` hoặc `partially_refunded`; `soTien` từ 1 tới `conLai`; `lyDo` bắt buộc, tối đa 500.
  - Thêm dòng `refunds`: `payment_id` = giao dịch `succeeded` mới nhất của đơn, `status` `done`, `processed_at` bây giờ, `created_by`.
  - `sau` = `conLai` trừ `soTien`. Trạng thái đơn: `sau` = 0 → `refunded` (và các giao dịch của đơn thành `refunded`); 0 < `sau` < `total` → `partially_refunded`; `sau` ≥ `total` → giữ `paid` (chỉ trả lại phần thừa).
  - `sau` = 0 mà `thuHoiGoi` false: lỗi ở ô `thu_hoi` ("Hoàn hết tiền thì phải thu hồi gói của đơn."). `thuHoiGoi` true và dòng gói của đơn đang chạy: `CapGoi::thuHoi($s, 'Hoàn tiền đơn '.$d->code, $nhanVien)`.
  - Nhật ký `order.refund`.
- Hạn của các đơn mua sau đó (đã cộng dồn) không tính lại.

### 1.8 Hết hạn và nhắc gia hạn

Lệnh `app:goi-het-han {--thu}` (`App\Support\ThanhToan\HetHan::chay(bool $thu): array`), chạy mỗi giờ phút 37:

1. **Hết hạn:** dòng gói `status` trong `DANG_CHAY`, `ends_at` không null và ≤ bây giờ → `expired`. Với mỗi người vừa có dòng hết hạn mà `Goi::goiRieng` giờ là null: gửi `GoiDaHetHan` (một thư mỗi người mỗi lần chạy).
2. **Nhắc:** với mỗi người có gói bậc 2 đang chạy và không có dòng nào trọn đời: lấy dòng có `ends_at` xa nhất. Còn ≤ 1 ngày và `reminded_stage` < 2 → gửi `GoiSapHetHan` (1 ngày), đặt 2. Không thì còn ≤ 7 ngày và `reminded_stage` < 1 → gửi (7 ngày), đặt 1.

Bỏ qua khách xem thử, nhân viên, tài khoản không `active`. `--thu` chỉ đếm. Quyền lợi vốn đã tắt đúng giây `ends_at` (`Goi::goiRieng` so giờ); bước 1 chỉ đổi trạng thái để quản trị đọc đúng.

Thư (khung `TraLoiHoTro`; nút tới `/app/goi`; ngày theo múi giờ người nhận). Nhóm `goi_sap_het`, `goi_het` trong `thu.php`:

| Khoá | Việt | Anh |
| --- | --- | --- |
| `goi_sap_het.tieu_de_7` | Gói :goi của bạn còn 7 ngày | Your :goi plan ends in 7 days |
| `goi_sap_het.tieu_de_1` | Gói :goi của bạn hết hạn ngày mai | Your :goi plan ends tomorrow |
| `goi_sap_het.loi_dau` | Gói dùng tới :han. Gia hạn trước lúc đó thì thời gian mới được cộng nối tiếp, không mất ngày nào. | Your plan is valid until :han. If you renew before then, the new period is added on top, so no days are lost. |
| `goi_sap_het.nut` | Xem gói | See plans |
| `goi_sap_het.loi_cuoi` | Không gia hạn thì tài khoản về gói Free; tiến độ học vẫn giữ nguyên. | If you do not renew, your account returns to the Free plan; your progress is kept. |
| `goi_het.tieu_de` | Gói :goi của bạn đã hết hạn | Your :goi plan has ended |
| `goi_het.loi_dau` | Tài khoản đã về gói Free. Tiến độ học vẫn giữ nguyên. | Your account is now on the Free plan. Your progress is kept. |
| `goi_het.nut` | Xem gói | See plans |

### 1.9 Quản trị: nhóm "Bán hàng"

Thêm nhóm `Bán hàng` vào `navigationGroups` của `AdminPanelProvider`, sau "Người dùng". Mọi trang tiếng Việt, tiền có dấu chấm ngăn nghìn, giờ Việt Nam.

- **`DonHangResource`** (`orders.view`; slug `don-hang`; không tạo, không sửa, không xoá). Bảng: mã đơn, email người mua, gói, tổng, trạng thái (nhãn màu), tạo lúc, trả lúc; lọc theo trạng thái và gói; tìm theo mã, email; mới nhất trước. Trang xem (`ViewDonHang`): thông tin đơn (giá, giảm, mã giảm giá, phần thừa hoặc thiếu trong `meta`), các giao dịch của đơn, các khoản hoàn, dòng gói mở từ đơn, "còn hoàn được". Hành động (cần `orders.refund`):
  - `hoan-tien` "Ghi hoàn tiền": số tiền (mặc định `meta.overpaid` nếu có, không thì `conLai`), lý do, công tắc "Thu hồi gói của đơn này" → `HoanTien::ghi`. Mô tả trong hộp: "Hệ thống chỉ ghi lại. Bạn tự chuyển tiền cho khách ở app ngân hàng."
  - `ghi-tay` "Ghi giao dịch tay" (đơn `pending`, `expired`): số tiền, mã tham chiếu ngân hàng, ghi chú, công tắc "Chấp nhận dù thiếu tiền" → `KhopTay::ghiTay`.
  - `huy` "Huỷ đơn" (đơn `pending`, có xác nhận) → `KhopTay::huyDon`.
- **`GiaoDichResource`** (`orders.view`; slug `giao-dich`; chỉ đọc). Bảng: nhận lúc, số tiền, nội dung chuyển khoản, cổng, trạng thái, lý do (đổi mã lý do ra chữ Việt), mã đơn. Thẻ lọc: "Chưa khớp" (mặc định: `unmatched`, chưa bỏ qua), "Đã khớp", "Đã bỏ qua", "Tất cả". Trang xem: các trường của `raw` dạng bảng khoá, giá trị. Hành động (cần `orders.refund`): `khop` "Khớp vào đơn" (mã đơn, công tắc "Chấp nhận dù thiếu tiền") → `KhopTay::khop`; `bo-qua` "Không phải tiền mua gói" / `bo-bo-qua`.
- **`MaGiamGiaResource`** (`plans.manage`; slug `ma-giam-gia`; tạo, sửa, xoá mềm). Ô: mã (tự viết hoa, theo `MaGiamGia::MAU`, duy nhất), kiểu (Phần trăm / Số tiền), giá trị (phần trăm 1 đến 90; số tiền từ 1.000), gói áp dụng (chọn nhiều gói bậc 2, trống là mọi gói), tổng lượt tối đa (trống là không giới hạn), lượt mỗi người (mặc định 1), ngày bắt đầu và ngày kết thúc (ô chữ `YYYY-MM-DD` theo giờ Việt Nam; lưu đầu ngày và cuối ngày dạng giây; trống là không giới hạn), đang dùng. Bảng có cột "Đã dùng" (`redeemed_count`).
- **`TrangDoanhThu`** (`orders.view`; slug `doanh-thu`). Chọn tháng (`YYYY-MM`, mặc định tháng này theo giờ Việt Nam). Lớp `App\Support\ThanhToan\DoanhThu`:
  - `thang(string $ym): array`: số đơn đã trả (`paid_at` trong tháng); tiền vào đã khớp đơn; tiền hoàn (`processed_at` trong tháng); thuần; bảng theo gói (tên, số đơn, tiền); số và tổng tiền giao dịch chưa khớp, chưa bỏ qua.
  - `csv(string $ym): string`: đơn đã trả trong tháng, cột `ma_don, ngay_tra, email, goi, gia_goi, giam, tong, tien_vao, da_hoan, ma_giam_gia, ma_tham_chieu`; có BOM như `SoGiayPhep`; ô bắt đầu bằng `=`, `+`, `-`, `@` thì thêm dấu `'` phía trước. Nút "Tải CSV" trên trang (`tenFile`: `doanh-thu-YYYY-MM.csv`).
- **`TrangThanhToan`**: thêm công tắc "Cho dùng thử Premium" (`trial`), ghi chú "Mỗi tài khoản một lần, số ngày lấy từ gói đang bán đầu tiên có ngày dùng thử".

### 1.10 App

`lib/goi.ts`: `BangGoi` thêm `trial?: { days: number; plan_name: string } | null`, `orders?: DonTomTat[]`. `lib/don.ts`: `Don` thêm `subtotal`, `discount`, `coupon`; `apiDon.tao(plan, coupon?)`; `apiDon.dungThu()`.

**Màn Gói:**

- `can_buy` true: dưới danh sách gói có ô chữ `goi.maGiamGia` (không bắt buộc; gửi kèm khi bấm Mua; lỗi mã hiện ở `role="alert"` sẵn có).
- `trial` có: phía trên danh sách gói, nút `goi.dungThu` và câu `goi.dungThuGiaiThich`. Bấm: `apiDon.dungThu()`, xong thì `taiLaiToi()`, tải lại `GET goi`, hiện `goi.dungThuXong` ở `role="status"`; lỗi hiện câu của máy chủ.
- `orders` không rỗng: phần `goi.donCuaToi` cuối màn, bảng bốn cột (mã đơn là link tới `/don/<id>`, gói, số tiền, trạng thái `goi.ttDon.<status>`), `<caption class="sr-only">`, không tràn ngang ở điện thoại.

**Màn Đơn:** `discount` lớn hơn 0 thì ở trạng thái chờ và biên nhận có thêm hai dòng `don.giaGoi`, `don.giam`. Đơn `refunded`, `partially_refunded`, `canceled`: thay câu chung bằng `don.daHoan`, `don.daHoanMotPhan`, `don.daHuy`.

### 1.11 Chữ giao diện

Nhóm `goi` thêm:

| Khoá | Việt | Anh |
| --- | --- | --- |
| `maGiamGia` | Mã giảm giá (nếu có) | Discount code (optional) |
| `dungThu` | Dùng thử Premium {n} ngày | Try Premium for {n} days |
| `dungThuGiaiThich` | Không cần thanh toán. Hết {n} ngày tài khoản tự về gói Free. | No payment needed. After {n} days your account returns to the Free plan. |
| `dungThuXong` | Đã bật dùng thử Premium. | Your Premium trial has started. |
| `donCuaToi` | Đơn của tôi | My orders |
| `cotMa` | Mã đơn | Order |
| `cotGoi` | Gói | Plan |
| `cotTien` | Số tiền | Amount |
| `cotTrangThai` | Trạng thái | Status |
| `ttDon.pending` | Chờ thanh toán | Waiting for payment |
| `ttDon.paid` | Đã thanh toán | Paid |
| `ttDon.expired` | Hết hạn | Expired |
| `ttDon.canceled` | Đã huỷ | Canceled |
| `ttDon.refunded` | Đã hoàn tiền | Refunded |
| `ttDon.partially_refunded` | Đã hoàn một phần | Partly refunded |

Nhóm `don` thêm: `giaGoi` (Giá gói / Plan price), `giam` (Giảm ({ma}) / Discount ({ma})), `daHoan` (Đơn này đã được hoàn tiền. / This order has been refunded.), `daHoanMotPhan` (Đơn này đã được hoàn một phần tiền. / This order has been partly refunded.), `daHuy` (Đơn này đã huỷ. / This order was canceled.).

### 1.12 Dữ liệu thử

- Tài khoản 36: `TAI_KHOAN_G4_TUAN_4 = [36]`, `SO_TAI_KHOAN_HOC = 36`; dọn như tài khoản 35 và xoá thêm `coupon_redemptions` của nó. `NguoiHocThuSeederTest`: 72 thành 74. Sửa chú thích ở `phien.ts`.
- Seeder nội dung mẫu: mã `THU10` (phần trăm 10, mọi gói, `per_user_limit` 100, không giới hạn lượt); cho người học thử chung một đơn `paid` có giao dịch, và một giao dịch `unmatched` lý do `khong_ma` (để trang xem của Đơn hàng, Giao dịch có dòng mở). Chạy lại seeder không nhân đôi.
- Pest: helper `taoMa(array $doi = []): Coupon` (mặc định `THU10`, phần trăm 10) và `donDaTraQuaWebhook(User $u, array $doi = []): Order` (tạo đơn rồi `goiSePay`).

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: máy chủ, phía người học

- [x] 1.1 migration, `schema.sql`, `Subscription`.
- [x] 1.2 `KhopDon`; `SePayWebhookTest` đạt không sửa.
- [x] 1.3 `Coupon`, `MaGiamGia`, `POST don` có `coupon`, `choApi`, chữ lỗi.
- [x] 1.4 `DungThu`, route, khoá `trial` của `CaiDatThanhToan`. 1.5 hai khoá của `GET goi`.
- [x] Test Pest dòng 1 đến 4 ở mục 3. `php -l`, sắp `use`, đẩy, đọc CI.

### Đợt 2: máy chủ, phía quản trị

- [x] 1.6 `KhopTay`. 1.7 `HoanTien`. 1.8 `HetHan`, lệnh, lịch, hai thư.
- [x] 1.9 nhóm Bán hàng: ba resource, `TrangDoanhThu`, `DoanhThu`, công tắc dùng thử ở `TrangThanhToan`.
- [x] Test Pest dòng 5 đến 9. Đẩy, đọc CI.

### Đợt 3: app

- [x] 1.10, 1.11.
- [x] Test Vitest dòng 10, 11. `eslint`, `tsc`, `vitest`, đẩy, đọc CI.

### Đợt 4: kiểm

- [x] 1.12 seeder; `tests/e2e/g4-tuan4.spec.ts` (dòng 12); thêm bốn trang quản trị mới vào `quan-tri.spec.ts` (Đơn hàng, Giao dịch có mở trang xem). Test trình duyệt cũ còn đạt.
- [x] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính; `nightly`; **`dien-tap`** trên nhánh (migration chạy xong, không bảng nào đổi số dòng, `/up` 200).
- [x] `huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 4 của G4"; bẫy mới nếu gặp), `lo-trinh-g4.md`, dòng "Việc đang làm" của `CLAUDE.md`, ghi chú mục 5. `viec-cua-nguoi-dung.md` đã có việc 45, 46; chỉ sửa nếu tên ô hay đường dẫn khác file này.

## 3. Tự kiểm tuần 4 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Mã giảm giá: `giam` đúng ở phần trăm (làm tròn xuống) và số tiền; `tim` nhận mã viết thường, có dấu cách; `kiem` ra đúng từng mã lỗi theo thứ tự (hết hạn, chưa tới ngày, sai gói, hết tổng lượt, hết lượt mỗi người, giảm quá lớn); mã `days`, mã tắt, mã đã xoá: `ma_khong_co` | `MaGiamGiaTest` (mới) |
| 2 | `POST don` có `coupon`: đơn đúng `coupon_id`, `discount`, `total`; `choApi` có ba khoá mới; gọi lại cùng mã trả đơn cũ, đổi mã hoặc bỏ mã ra đơn mới; năm ca lỗi của mã đúng HTTP và `code`, không tạo đơn. Trả đủ `total` qua webhook: đơn `paid`, có đúng một dòng `coupon_redemptions`, `redeemed_count` 1; gửi lại webhook không đếm thêm; **tạo đơn mà chưa trả thì không đếm** | `DonApiTest`, `MaGiamGiaTest` |
| 3 | Dùng thử: mặc định tắt (`trial` null, `POST` 403); bật: `GET goi` có `trial` đúng số ngày; `POST goi/dung-thu` tạo dòng `trialing`, `source` `trial`, hạn đúng, `reminded_stage` 1, `GET toi` ra bậc 2. Lỗi: gọi lần hai 409 `da_dung_thu`; người từng có gói (kể cả đã hết hạn, đã thu hồi) 409; khách, nhân viên, bán tắt 403; công tắc mở đủ chức năng bật thì `trial` null | `DungThuTest` (mới) |
| 4 | `GET goi`: `orders` mới nhất trước, tối đa 20, đơn chờ quá hạn ra `expired`, không lẫn đơn người khác; khách ra mảng rỗng. Migration: cột mới có mặc định 0 | `DonApiTest`, `GoiApiTest` |
| 5 | Khớp tay: giao dịch `khong_ma` khớp vào đơn chờ → đơn `paid`, gói mở, một thư, `matched_by`, nhật ký `payment.match`; đơn hết hạn 30 ngày vẫn khớp được. Lỗi: đơn đã trả, mã đơn không có, thiếu tiền khi không bật "chấp nhận" (bật thì khớp và có `meta.underpaid`), giao dịch đã khớp: đều từ chối, không đổi gì. Ghi tay: tạo giao dịch `manual`, mở gói; trùng mã tham chiếu, đơn đã trả, mã tham chiếu sai khuôn: từ chối. Bỏ qua và bỏ bỏ qua. Huỷ đơn chỉ khi `pending` | `KhopTayTest` (mới) |
| 6 | Hoàn tiền: hoàn hết → đơn `refunded`, giao dịch `refunded`, gói `revoked`, `GET toi` về bậc 1 (công tắc tắt); hoàn một phần → `partially_refunded`, gói còn; đơn trả thừa 1.000, hoàn 1.000 → vẫn `paid`; hai lần hoàn cộng dồn đúng `conLai`. Lỗi: quá `conLai`, số 0, thiếu lý do, hoàn hết mà không thu hồi, đơn chưa trả: từ chối, không ghi dòng nào. Nhật ký `order.refund` | `HoanTienTest` (mới) |
| 7 | Hết hạn: đúng giây `ends_at` thì `GET toi` về bậc 1 (chưa cần lệnh); lệnh đổi dòng sang `expired`, gửi một `GoiDaHetHan`; người còn dòng khác đang chạy thì không gửi. Nhắc: còn 8 ngày không gửi; 7 ngày gửi một lần (chạy lại không gửi nữa); 1 ngày gửi lần hai; mua thêm (dòng mới hạn xa hơn) thì nhắc theo dòng mới; trọn đời, khách, nhân viên không nhắc; dùng thử chỉ nhận thư 1 ngày. `--thu` không gửi, không ghi. Lệnh có trong lịch. Hai thư đúng chữ ở hai tiếng | `GoiHetHanLenhTest` (mới) |
| 8 | Quản trị, quyền: `support` xem được Đơn hàng, Giao dịch, Doanh thu nhưng không thấy hành động hoàn, khớp, ghi tay, huỷ (gọi thẳng bị 403); `accountant` làm được; `content_editor` không vào được; chỉ `plans.manage` vào Mã giảm giá. Hành động chạy qua Livewire: hoàn tiền, khớp, ghi tay, huỷ; lỗi hiện ở ô. Mã giảm giá: tạo, sửa, xoá mềm; mã trùng, phần trăm 91, số tiền 500, ngày sai khuôn: từ chối; ngày lưu đúng đầu ngày và cuối ngày giờ Việt Nam | `BanHangQuanTriTest`, `MaGiamGiaQuanTriTest` (mới) |
| 9 | Doanh thu: số của tháng đúng với dữ liệu dựng tay (hai đơn trả, một hoàn một phần, một giao dịch chưa khớp, một đơn tháng trước không tính); ranh giới tháng theo giờ Việt Nam; CSV có BOM, đúng cột, đúng số dòng, ô bắt đầu bằng `=` có dấu `'`; tháng sai khuôn dùng tháng này | `DoanhThuTest` (mới) |
| 10 | Màn Gói: ô mã giảm giá chỉ có khi `can_buy`; bấm Mua gửi `{ plan, coupon }` (ô trống thì không gửi `coupon`); lỗi mã hiện câu của máy chủ. `trial` có: nút và câu giải thích; bấm thì gọi `POST goi/dung-thu`, tải lại tài khoản và `GET goi`, hiện câu xong; lỗi 409 hiện câu. `orders`: bảng đúng dòng, link, chữ trạng thái; rỗng thì không có phần này; tiếng Anh | `screens/Goi.test.tsx` |
| 11 | Màn Đơn: có giảm giá thì thêm hai dòng ở cả trạng thái chờ và biên nhận, không giảm thì không có; ba câu mới cho `refunded`, `partially_refunded`, `canceled` | `screens/Don.test.tsx` |
| 12 | Trình duyệt (tài khoản 36, hai cỡ màn hình): màn Gói → nhập `thu10` → Mua → màn Đơn có "Giảm (THU10)" và số tiền "89.100 đ" → webhook tự ký 89.100 → "Đã thanh toán" → về màn Gói thấy "Đơn của tôi" có dòng "Đã thanh toán". Nhập mã sai thấy "Mã giảm giá không đúng.". Màn Gói có bảng đơn đạt axe WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console; `chupDu`. Quản trị: bốn trang mới và hai trang xem mở được, đạt axe | `tests/e2e/g4-tuan4.spec.ts` (mới), `quan-tri.spec.ts` |

## 4. Xong tuần 4 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `nightly` và `dien-tap` đạt; Impeccable 0 lỗi chính.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g4-tuan4`.
4. Báo người dùng tối đa 8 dòng: mười hai mục tự kiểm kèm số test; kết quả `dien-tap`; việc lệch ở mục 5; hỏi đưa lên `main` (có migration: một cột mới, không đổi dữ liệu); **sau deploy người học không thấy gì mới vì bán và dùng thử đang tắt**; nhắc việc 45, 46. Việc kế tiếp: cổng mở bán (Fable soạn `viec-cong-mo-ban.md`).

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: lượt dùng mã giảm giá đếm lúc đơn đã trả. Hai người cùng giữ đơn chờ với mã còn một lượt thì cả hai đều trả được; chấp nhận vượt vài lượt để không khoá mã vì đơn bỏ dở.
- Fable, lúc soạn: hoàn tiền không tính lại hạn của các đơn mua sau (đã cộng dồn trên đơn bị hoàn). Trường hợp hiếm; nhân viên chỉnh bằng "Thu hồi gói" và "Cấp gói" ở trang Người học.
- Fable, lúc soạn: bỏ qua một giao dịch ghi vào `payer_info` chứ không thêm trạng thái mới, để không phải sửa chú thích cột bằng migration.
- Fable, lúc soạn: thư nhắc gia hạn là thư về tài khoản, không theo công tắc nhắc học của người học. Khi công tắc mở đủ chức năng còn bật vẫn gửi (lúc đó gần như chưa ai có gói mua).
- Fable, lúc soạn: dùng thử cấp ngay, không qua đơn và không cần mã; chặn lặp lại bằng "chưa từng có gói bậc 2". Một người lập nhiều tài khoản để thử nhiều lần thì chưa chặn.
- Opus, lúc làm: lỗi của các hành động trong trang Đơn hàng, Giao dịch hiện bằng thông báo đỏ (kèm câu của ô sai) thay vì dưới từng ô của hộp thoại: lớp `KhopTay`, `HoanTien` ném `ValidationException`, trang bắt và báo. Test kiểm "không đổi gì" thay cho kiểm lỗi ở ô.
- Opus, lúc làm: thẻ lọc của trang Giao dịch là bộ lọc "Tình trạng" (Chưa khớp mặc định, Đã khớp, Đã bỏ qua, Tất cả), không dùng tab.
- Opus, lúc làm: `donDaTraQuaWebhook` gửi `transactionDate` theo đồng hồ của test, và `goiSePay` ký bằng `now()` (để dùng được với `travelTo`).
- Opus, lúc làm: diễn tập đạt (migration 2 giây, chỉ bảng migrations đổi số dòng, `/up` 200); nightly đạt; Impeccable 236 trang, 0 lỗi chính (`docs/impeccable-g4-tuan4.json`). `g5-tuan2.spec.ts` (trang ngữ pháp công khai, điện thoại) hỏng một lần vì target-size rồi đạt khi chạy lại; không đụng tới ở tuần này.
- Opus, lúc làm: `CaiDatThanhToanTest` (tuần 3) thêm `'trial' => false` vào kỳ vọng của `tatCa()`; `DonApiTest` thêm ba khoá mới của `choApi`; `GoiApiTest` thêm hai khoá của `GET goi`.

