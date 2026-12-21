# Giao diện L, đợt 17: làm lại các trang gói, thanh toán, biên nhận và thư

Viết 21/12/2026 (Fable), `main` ở `becf47e`, nhánh `work/giao-dien-l` (đợt 16 đang chờ người dùng đồng ý lên `main`). Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước. File này đủ để làm, không cần dò lại.

**Người dùng 21/12 (13:29):** "lên kế hoạch thiết kế lại toàn bộ trang liên quan tới xem gói, thanh toán, QR, mail biên lai, v.v cải thiện UXUI và thiết kế trang bắt mắt. biên lai không bao gồm tên người bán, số điện thoại và địa chỉ, hãy tham khảo các biên lai của các website nổi tiếng khác".

**Người dùng 21/12 (15:17), sau khi xem bản mẫu:** "Phần đơn giữ tới hay chỉnh thành thời gian đếm ngược và phần thanh toán có thêm logo ngân hàng trên qr". Bản mẫu và mục 4 đã sửa theo.

**Bản mẫu:** `design/mau/goi-thanh-toan.html` (bốn màn cỡ điện thoại: Gói, Thanh toán, Đã thanh toán, thư biên lai). Bản mẫu là chuẩn về bố cục, thứ tự, cỡ chữ, màu. Số tiền, kỳ hạn, mã đơn trong bản mẫu là dữ liệu thử.

**Chưa làm:** đây là kế hoạch. Chỉ làm khi người dùng giao "Làm đợt 17a" (rồi 17b, 17c); mỗi đợt lên `main` khi họ đồng ý.

## 0. Tình trạng lúc soạn (đã kiểm)

- **Gói** (`screens/Goi.tsx`, `/app/goi`): tiêu đề, dòng "đang dùng gói…", bảng so sánh 12 hàng, rồi mới tới giá và nút Mua ở cuối trang; ô mã giảm giá luôn hiện; "Đơn của tôi" ở dưới cùng. Người học phải kéo qua cả bảng mới thấy giá.
- **Đơn** (`screens/Don.tsx`, `/app/don/:id`): ba trạng thái `DonCho` (mã QR 240px, sáu dòng thông tin có nút Chép, câu "Đang chờ tiền về…", tự hỏi lại mỗi 5 giây), `DonXong` (bảng sáu dòng, có dòng "Người bán: tên, địa chỉ, mã số thuế", nút In biên nhận), `DonHet`. Chuyển từ chờ sang xong không có gì báo ngoài chữ đổi.
- **Thư biên lai** (`app/Notifications/DonDaThanhToan.php`): thư chữ thường của Laravel (`Thu::moi()`), năm dòng, có dòng "Người bán: tên, địa chỉ · Mã số thuế", nút "Xem biên nhận". Chữ ở `lang/{vi,en}/thu.php` khoá `don`.
- **Thư khác về gói**: `GoiSapHetHan` (7 ngày, 1 ngày), `GoiDaHetHan`, `SapMoBan`: cùng kiểu chữ thường. Không có thư hoàn tiền.
- **Trang giá công khai** (`resources/views/cong-khai/gia.blade.php`): bảng so sánh, danh sách gói, dòng người bán.
- **Khối nội dung khoá** (`components/Goi.tsx`, `CanGoi`): hiện ở bài thuộc gói cao hơn.
- Dữ liệu sẵn có: `GET /goi` trả `plan`, `compare.free|premium.entitlements`, `offers[]` (`price`, `compare_at_price`, `period_unit`, `period_count`, `trial_days`), `pending_order`, `trial`, `orders[]`. `GET /don/{id}` trả `code`, `status`, `total`, `subtotal`, `discount`, `coupon`, `paid_at`, `expires_at`, `plan`, `pay` (`bank`, `account_number`, `account_name`, `amount`, `memo`, `qr`), `plan_ends_at`, `lifetime`, `seller`. Hoàn tiền: `config('thanh-toan.hoan_ngay')` = 7. Gói không tự gia hạn (trả bằng chuyển khoản từng lần).

## 1. Tham khảo biên lai của các trang lớn (xem 21/12)

| Nguồn | Điều lấy về |
| --- | --- |
| Spotify (biên lai Premium) | mã đơn, ngày, số tiền, hình thức thanh toán, tên tài khoản; kèm câu về kỳ kế tiếp và chỗ quản lý gói |
| Stripe | mỗi biên lai có số biên lai riêng và link mở bản xem trên web |
| Apple App Store | tiêu đề thư và tên người gửi rõ ràng |
| Postmark (hướng dẫn thư biên lai) | mời người nhận liên hệ khi cần giúp, không gửi từ địa chỉ no-reply |

Rút ra cho Lernbuch: số tiền là thứ lớn nhất; một bảng ngắn (mã biên nhận, ngày, tài khoản, hình thức, từng dòng tiền, tổng); một câu nói gói đã mở và dùng tới ngày nào; một nút xem biên nhận trên web; câu nói rõ không tự gia hạn; lối liên hệ. Tên thương hiệu "Lernbuch" và logo có mặt; **không có tên người bán, địa chỉ, số điện thoại** (người dùng yêu cầu).

## 2. Quyết định chung

1. **Biên nhận bỏ người bán ở cả ba nơi**: thư, màn Đã thanh toán trong app, bản in. Bỏ cả dòng mã số thuế đi kèm. API vẫn trả `seller` (không đổi máy chủ ngoài thư); trang giá công khai và Điều khoản **giữ** thông tin người bán (đó không phải biên nhận).
2. **Giá đứng trước, bảng so sánh đứng sau**: màn Gói mở bằng ảnh và các ô chọn kỳ hạn; bảng 12 hàng gập trong "Xem bảng so sánh đầy đủ".
3. **Một nút chính mỗi màn**, màu `nhan`: Mua (Gói), không nút chính ở màn chờ (việc chính là chuyển khoản), "Học tiếp" (Đã thanh toán).
4. **Lúc tiền về là lúc ăn mừng**: màn chờ tự chuyển sang màn xong với `MungXong` (đợt 12), không cần bấm gì.
5. Mọi con số lấy từ API; ô "Tiết kiệm n%" tính so với giá mỗi tháng của kỳ ngắn nhất, chỉ hiện khi từ 5% trở lên. Một gói đang bán thì một ô, không có ô chọn.
6. Chữ theo thang sẵn có; không hình tròn; bo `rounded-md`, `rounded-lg`; chuyển động tắt khi giảm chuyển động.
7. Không thêm chức năng thanh toán mới (không thẻ, không ví, không link mở thẳng app ngân hàng). Không thêm thư hoàn tiền (chưa có; làm khi người dùng muốn).

## 3. Đợt 17a: màn Gói, khối nội dung khoá, trang giá công khai

File: `screens/Goi.tsx`, `components/Goi.tsx` (`CanGoi`), `resources/views/cong-khai/gia.blade.php`, i18n nhóm `goi`, `lang/en.json` (khoá `gia.*`), test của chúng.

**Màn Gói (`/app/goi`)**, từ trên xuống:

1. **Đầu trang ảnh** (236px; ảnh `xong`, lớp phủ từ dưới): nhãn trạng thái nền ngà ở góc trên ("Bạn đang dùng gói Free" / "Premium tới 21/06/2027" / "Đang miễn phí trong thời gian beta"), `h1` "Đi hết lộ trình, tới C2" (lấy cấp cao nhất đang có), một câu phụ. Người đang có Premium: `h1` "Bạn đang dùng Premium", câu phụ ghi ngày hết hạn, kèm thanh ngang mảnh cho số ngày còn lại.
2. **Ô chọn kỳ hạn** (`fieldset`, mỗi gói một `label` bọc `radio` ẩn): tên kỳ, giá lớn bên phải, dòng "n đ mỗi tháng" khi kỳ dài hơn một tháng, nhãn "Tiết kiệm n%". Ô đang chọn nền `tim-tint`, viền `ink`. Mặc định chọn kỳ có giá mỗi tháng thấp thứ hai (kỳ giữa); chỉ hai kỳ thì chọn kỳ dài. Giá gạch (`compare_at_price`) giữ như cũ, đặt cạnh giá.
3. **Năm điều được thêm** (dấu tích màu `pen`): lấy từ `compare`: nội dung, số chế độ, tải về máy, ba hạn mức "không giới hạn" gộp một dòng, Hỏi AI mỗi ngày; dòng nào Free cũng có thì ghi "Free: …" bên dưới. Hai gói bằng nhau ở mục nào thì bỏ mục đó.
4. Link "Xem bảng so sánh đầy đủ": mở `details` chứa bảng hiện có (`BangSoSanhL`), giữ nguyên dữ liệu.
5. **Ô tin cậy** nền `sunken`: "Trả bằng chuyển khoản, quét mã QR. Gói mở tự động, thường trong một phút. Hoàn tiền trong :n ngày theo Điều khoản." (`:n` từ API; nếu API chưa trả số ngày thì thêm `refund_days` vào `GET /goi`).
6. Link "Có mã giảm giá?": bấm mới hiện ô nhập (ô cũ, lỗi và thông báo như cũ).
7. Dùng thử (`trial`), đơn đang chờ (`pending_order`: dải nền `tim-tint` "Bạn có đơn LB… đang chờ thanh toán" + link "Tiếp tục thanh toán" đặt ngay dưới đầu trang), câu đồng ý Điều khoản: giữ, đặt quanh nút Mua.
8. **Thanh mua dính đáy** (`sticky bottom-0`, trên thanh điều hướng dưới của điện thoại): tên kỳ đang chọn, giá, nút "Mua" có mũi tên. Từ `md`: thanh nằm trong cột phải, không dính.
9. **Đơn của tôi**: danh sách dòng (mã, gói, số tiền, nhãn trạng thái có chữ: Chờ thanh toán, Đã thanh toán, Hết hạn, Đã hoàn), không dùng bảng ở điện thoại.

**`CanGoi`** (khối khoá trong bài): ảnh nhỏ `xong` bên trên, tiêu đề "Bài này thuộc Premium", giá kỳ rẻ nhất theo tháng ("từ n đ mỗi tháng"), một nút `nhan` "Xem gói Premium" tới `/goi`. Giữ nguyên các nhánh hiện có (khách, đang beta).

**Trang giá công khai**: cùng thứ tự với màn Gói (đầu trang ảnh, các ô giá không chọn được, năm điều, bảng so sánh gập, ô tin cậy), nút "Tạo tài khoản" hoặc "Đăng nhập" theo trạng thái như trang chủ; dòng người bán và link Bộ Công Thương giữ ở chân trang.

## 4. Đợt 17b: màn Đơn (chờ thanh toán, đã thanh toán, hết hạn) và bản in

File: `screens/Don.tsx`, `lib/don.ts`, i18n nhóm `don`, test, e2e.

**Chờ thanh toán**, từ trên xuống:

1. **Ba bước** (`ol`, `aria-current="step"`): Chọn gói (xong, dấu tích), Chuyển khoản (đang làm, ô `nhan`), Xong.
2. **Số tiền** ở giữa, cỡ 2,75rem đậm 800; dòng nhỏ phía trên "tên gói · đơn LB…". Có giảm giá thì thêm dòng "Đã trừ n đ (mã …)".
   **Đếm ngược** ngay dưới số tiền (người dùng 21/12), thay câu "Đơn giữ tới …": nhãn nền `sunken` có biểu tượng đồng hồ, "Còn 23:41:08", chạy từng giây theo `expires_at`; còn dưới một giờ thì chỉ `MM:SS`; còn dưới 10 phút nhãn chuyển nền `tim-tint`, số màu `pen`. Số dùng `tabular-nums`, có bề rộng tối thiểu để không giật. Về 0: gọi hỏi lại ngay, máy chủ trả `expired` thì sang màn Hết hạn. `role="timer"`, số chạy `aria-hidden`; kèm câu `sr-only` "Còn n giờ m phút để thanh toán" chỉ đổi mỗi phút; giờ hết hạn đầy đủ nằm ở `title`. Đồng hồ máy khách lệch không sao: trạng thái thật do máy chủ quyết. Đơn không có `expires_at` thì không có nhãn.
3. **Thẻ mã QR** nền trắng cố định (kể cả bản tối), bo `rounded-lg`; dòng đầu thẻ "tên ngân hàng · chủ tài khoản"; mã 216px ở giữa, **logo ngân hàng nằm giữa mã** (người dùng 21/12): ô trắng bo 8px rộng 22% bề ngang mã, viền trắng 4px.
   - Máy chủ: `VietQr::svg()` tạo mã ở mức sửa lỗi H (`ErrorCorrectionLevel::H()`, hiện là mức mặc định L) để ô logo che giữa mã vẫn quét được; test giải mã lại ảnh có ô che (hoặc ít nhất khẳng định mức H trong SVG) và giữ test nội dung VietQR hiện có.
   - Logo là file chính thức của ngân hàng do người dùng đưa vào `public/anh/ngan-hang/<mã BIN>.svg` (hoặc `.png`), không tự vẽ lại. `GET /don/{id}` trả thêm `pay.bank_logo` (đường dẫn khi có file, `null` khi không). Không có file: không có ô giữa mã, chỉ có tên ngân hàng ở dòng đầu thẻ.
   - Ảnh tải về từ nút "Lưu ảnh mã QR" là mã không có logo (ảnh SVG của máy chủ), vẫn quét được.
   Dưới mã: câu "Mở app ngân hàng, chọn quét mã QR."; nút viền "Lưu ảnh mã QR" (tải ảnh `pay.qr` về máy bằng `a[download]`; không tải được thì mở ảnh ở tab mới): người trả ngay trên điện thoại cần ảnh để app ngân hàng đọc.
4. **Dải trạng thái** nền `tim-tint`, `role="status"`: ô vuông nhỏ màu `pen` có vòng lan (1,6 giây, tắt khi giảm chuyển động), "Đang chờ tiền về. Trang này tự cập nhật, bạn không cần tải lại."
5. **"Hoặc chuyển khoản thủ công"**: năm dòng (ngân hàng, số tài khoản, chủ tài khoản, số tiền, nội dung); nút Chép 44px chỉ có biểu tượng (`aria-label` "Chép số tài khoản"…), bấm xong đổi thành dấu tích 1,5 giây và đọc "Đã chép" qua `role="status"`. Dòng **nội dung chuyển khoản** nền `tim-tint` kèm câu "Ghi đúng nội dung này thì gói mới tự mở."
6. Chân: "Đã chuyển mà chưa thấy gì? Kiểm tra lại hoặc nhắn cho Lernbuch." (nút kiểm lại và link Liên hệ như cũ, luôn hiện thay vì chờ 60 giây).

**Tiền về** (lần hỏi lại thấy `paid`): chuyển thẳng sang màn Đã thanh toán, có ăn mừng; rung nhẹ như đợt 12.

**Đã thanh toán**:

1. `MungXong` (ảnh `xong`, kiểu `lon` lần đầu thấy, `thuong` khi mở lại): `h1` "Premium đã mở" (tên gói), câu phụ "Dùng tới …" hoặc "Trọn đời".
2. **Thẻ biên nhận** kéo lên đè mép ảnh 14px: số tiền lớn ở giữa, đường kẻ đứt, năm dòng: Mã biên nhận, Ngày, Gói, Hình thức ("Chuyển khoản ngân hàng"), Dùng tới. Có giảm giá: thêm Tạm tính, Mã giảm giá, Tổng đã trả. **Không có dòng Người bán.**
3. Nút chính "Học tiếp" (tới bài học tiếp của lộ trình nếu có, không thì `/hom-nay`); hai link "In biên nhận", "Về Gói của tôi"; câu nhỏ "Biên nhận cũng đã gửi tới email của bạn. Đây là biên nhận thanh toán, chưa phải hoá đơn."

**Bản in** (`@media print`): chỉ còn logo, tiêu đề "Biên nhận thanh toán", thẻ biên nhận, câu "chưa phải hoá đơn"; ẩn ảnh, giấy rơi, nút, thanh điều hướng; nền trắng, chữ đen.

**Hết hạn, đã huỷ, đã hoàn**: một câu nói rõ chuyện gì (kèm số tiền đã hoàn nếu có), nút chính "Tạo đơn mới" về `/goi`, link Liên hệ.

## 5. Đợt 17c: thư biên lai và ba thư về gói

File: `app/Notifications/{DonDaThanhToan,GoiSapHetHan,GoiDaHetHan,SapMoBan}.php`, view mới `resources/views/thu/bien-lai.blade.php` (và một view chung `thu/goi.blade.php`), `resources/views/vendor/mail/html/themes/lernbuch-l.css`, `lang/{vi,en}/thu.php`, test `tests/Feature/*Thu*Test.php`.

**Thư biên lai** (HTML dạng bảng, chữ hệ thống, một cột rộng tối đa 560px, không phông tải về, không ảnh nền; logo là ảnh PNG có `alt="Lernbuch"`):

- Tiêu đề thư: "Lernbuch đã nhận :tien đ: biên nhận :ma". Dòng xem trước: "Gói :goi đã mở, dùng tới :han."
- Thân: logo và chữ Lernbuch; `h1` "Đã nhận thanh toán"; số tiền lớn (36px, đậm); ô nền màu mơ nhạt "**:goi đã mở.** Bạn dùng được tới :han." (trọn đời: "dùng trọn đời").
- Bảng: Mã biên nhận, Ngày (giờ theo múi giờ người nhận), Tài khoản (email), Hình thức, rồi các dòng tiền: tên gói và giá gốc, "Mã giảm giá :ma" và số trừ (khi có), "Tổng đã trả" đậm có kẻ trên.
- Nút "Xem biên nhận" (nền xanh mực, chữ ngà) tới `/app/don/{public_id}`.
- Chân: "Đây là biên nhận thanh toán, chưa phải hoá đơn. Gói không tự gia hạn: hết hạn bạn về gói Free, bài đã học vẫn giữ. Cần giúp thì nhắn ở trang Liên hệ trong app. Xem hay đổi gói ở Gói của tôi."
- **Không có tên người bán, địa chỉ, số điện thoại, mã số thuế.** Bỏ lời gọi `CaiDatThanhToan::nguoiBan()` trong thư; khoá `thu.don.nguoi_ban`, `thu.don.mst` bỏ khỏi hai file tiếng.
- Bản chữ thường (text/plain) đi kèm có đủ các dòng trên.

**Ba thư về gói** dùng cùng khung (logo, một `h1`, một ô sự việc, một nút): sắp hết hạn ("Premium còn 7 ngày" / "hết hạn ngày mai", nút "Gia hạn" tới `/app/goi`), đã hết hạn (nút "Mua lại Premium"; nói rõ tiến độ và bài đã học vẫn giữ), sắp mở bán (giữ nội dung, đổi khung).

## 6. Test (mỗi đợt viết cùng lúc, có ca lỗi)

- 17a: một, hai, ba gói đang bán (ô chọn, mặc định, "Tiết kiệm n%" đúng và không hiện dưới 5%); đang Premium; đang beta; khách; có đơn chờ; mã giảm giá sai và đúng; bảng so sánh mở ra đủ 12 hàng; thanh mua đổi theo ô chọn; `CanGoi` ba nhánh; trang giá công khai hai tiếng vẫn có người bán.
- 17b: đếm ngược (đồng hồ giả: giảm từng giây, đổi dạng dưới một giờ, đổi màu dưới 10 phút, về 0 thì hỏi lại và sang Hết hạn, không có `expires_at` thì không hiện, câu `sr-only` chỉ đổi mỗi phút); logo ngân hàng (có `bank_logo` thì có ô giữa mã, không có thì không); PHP: mã QR ở mức H, `bank_logo` đúng theo file có hay không; chờ (ba bước, số tiền, mã QR có `alt`, Chép đổi dấu tích và đọc "Đã chép", clipboard lỗi thì báo), chuyển sang xong khi lần hỏi lại trả `paid` (có `data-mung`), biên nhận **không có chữ "Người bán"** dù API trả `seller`, có giảm giá thì đủ ba dòng tiền, hết hạn, đã hoàn; e2e: hai cỡ màn hình, 320px, axe, bản in (`page.emulateMedia({ media: 'print' })`: không thấy nút và ảnh).
- 17c: thư biên lai tiếng Việt và tiếng Anh: có mã, ngày theo múi giờ người nhận, tổng, hạn dùng, trọn đời, có và không có giảm giá; **không chứa tên, địa chỉ, mã số thuế người bán kể cả khi quản trị đã điền**; link đúng đơn; ba thư về gói đúng tiêu đề và nút.

## 7. Thứ tự

- [ ] 17a: Gói, `CanGoi`, trang giá công khai. CI xanh, hỏi lên `main`.
- [ ] 17b: Đơn ba trạng thái (đếm ngược, logo ngân hàng giữa mã), bản in. Việc của người dùng trước khi lên `main`: đưa file logo chính thức của ngân hàng đang nhận tiền; sau deploy quét thử mã có logo bằng app ngân hàng. CI xanh, hỏi lên `main`.
- [ ] 17c: bốn thư. CI xanh, hỏi lên `main`. Sau deploy: nhờ người dùng tạo một đơn thử (Test mode SePay) và xem thư trên Gmail điện thoại.
- [ ] Tài liệu: `DESIGN.md` (mục Giao diện L: gói và thanh toán), `docs/viec-giao-dien-l.md`, `docs/phoi-hop.md`, `docs/huong-dan-lam-viec.md`; sửa việc 47 của `docs/viec-cua-nguoi-dung.md` (nhóm "Người bán" chỉ còn hiện ở trang giá và Điều khoản).

## 8. Ghi chú khi làm

- (để trống cho lượt làm)
