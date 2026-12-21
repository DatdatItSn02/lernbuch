# Giao diện L, đợt 17: làm lại các trang gói, thanh toán, biên nhận và thư

Viết 21/12/2026 (Fable), `main` ở `becf47e`, nhánh `work/giao-dien-l` (đợt 16 đang chờ người dùng đồng ý lên `main`). Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước. File này đủ để làm, không cần dò lại.

**Người dùng 21/12 (13:29):** "lên kế hoạch thiết kế lại toàn bộ trang liên quan tới xem gói, thanh toán, QR, mail biên lai, v.v cải thiện UXUI và thiết kế trang bắt mắt. biên lai không bao gồm tên người bán, số điện thoại và địa chỉ, hãy tham khảo các biên lai của các website nổi tiếng khác".

**Người dùng 21/12 (15:17), sau khi xem bản mẫu:** "Phần đơn giữ tới hay chỉnh thành thời gian đếm ngược và phần thanh toán có thêm logo ngân hàng trên qr". Bản mẫu và mục 4 đã sửa theo.

**Người dùng 21/12 (16:04):** "bạn hãy tự tìm logo ngân hàng bỏ vào sau đó viết kế hoạch cho opus làm cho đỡ tốn token". Logo của cả 12 ngân hàng đã nằm trong `public/anh/ngan-hang/` (mục 4b); mục 4b có sẵn code cho phần đếm ngược và logo.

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
3. **Thẻ mã QR** nền trắng cố định (kể cả bản tối), bo `rounded-lg`. Dòng đầu thẻ: **logo ngang của ngân hàng** (cao 28px) rồi một vạch dọc và tên chủ tài khoản. Mã 216px ở giữa, **biểu tượng tròn của ngân hàng nằm giữa mã** (người dùng 21/12): rộng 22% bề ngang mã, viền trắng 4px. Code và file ở mục 4b.
   - Ngân hàng không có file logo (BIN mới thêm sau này): dòng đầu thẻ là tên ngân hàng bằng chữ, giữa mã không có gì.
   - Ảnh tải về từ nút "Lưu ảnh mã QR" là mã không có biểu tượng (ảnh SVG của máy chủ), vẫn quét được.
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

## 4b. Đếm ngược và logo ngân hàng: phần đã chuẩn bị sẵn (làm trong 17b)

**Đã có trong kho, không cần tìm lại:**

- `public/anh/ngan-hang/<BIN>.png`: logo ngang, nền trong suốt, cao 96px (Shinhan 83px). `public/anh/ngan-hang/<BIN>-tron.png`: biểu tượng tròn 128×128. Đủ 12 BIN của `VietQr::NGAN_HANG`. `logo.json` ghi cỡ và nguồn từng file.
- Nguồn: danh bạ ngân hàng của VietQR (`api.vietqr.io/v2/banks`, trường `logo` và `roundLogo`), tải bằng workflow `tai-logo-ngan-hang` (`tools/ngan-hang/tai_logo.py`; chỉ cắt lề trống và thu nhỏ, không sửa hình). Thêm BIN mới vào `NGAN_HANG` thì đẩy một thay đổi của file script lên nhánh `work/**`, rồi chép từ `origin/ci-results:logo-ngan-hang/`.
- Logo là nhãn hiệu của từng ngân hàng: chỉ dùng để chỉ ngân hàng nhận tiền ở màn thanh toán, không đổi màu, không cắt, không đặt ở chỗ khác.
- Đã thử trên bản mẫu: mã mức H có biểu tượng tròn 22% và viền trắng 4px ở giữa, OpenCV đọc lại đúng chuỗi.

**Máy chủ** (`app/Support/ThanhToan/VietQr.php`, `DonHang.php`):

```php
use BaconQrCode\Common\ErrorCorrectionLevel;

public static function svg(string $noiDung): string
{
    // Mức H (chịu che khoảng 30%): biểu tượng ngân hàng đặt giữa mã vẫn quét được
    return (new Writer(new ImageRenderer(new RendererStyle(240, 2), new SvgImageBackEnd)))->writeString($noiDung, ecLevel: ErrorCorrectionLevel::H());
}

/** Logo ngân hàng nếu có file: logo ngang và biểu tượng tròn (đặt giữa mã QR).
 *  @return array{wide: string, round: string|null}|null */
public static function logo(string $bin): ?array
{
    if (preg_match('/^\d{6}$/', $bin) !== 1 || ! is_file(public_path("anh/ngan-hang/{$bin}.png"))) {
        return null;
    }

    return ['wide' => "/anh/ngan-hang/{$bin}.png", 'round' => is_file(public_path("anh/ngan-hang/{$bin}-tron.png")) ? "/anh/ngan-hang/{$bin}-tron.png" : null];
}
```

`DonHang::choApi`, trong mảng `pay`: thêm `'bank_logo' => VietQr::logo((string) $cd['bank_bin'])`. bacon-qr-code đang là v3.1.1; tham số có tên `ecLevel` đúng với cả v2.

**App** (`lib/don.ts`, `screens/Don.tsx`):

- `ThongTinChuyen` thêm `bank_logo?: { wide: string; round: string | null } | null` (bản máy chủ cũ không có khoá này).
- Mã QR: `<div className="relative mx-auto w-[216px]">` chứa `<img src={pay.qr} …>` và, khi có `bank_logo.round`, `<img src={round} alt="" className="absolute inset-[39%] size-[22%] rounded-full bg-white shadow-[0_0_0_4px_#fff]" />`. `alt` của ảnh mã giữ `don.qrAlt` (đã có tên ngân hàng).
- Dòng đầu thẻ: `<img src={wide} alt={pay.bank} className="h-7 w-auto" />` rồi tên chủ tài khoản; không có `bank_logo` thì `pay.bank` bằng chữ đậm.
- Đếm ngược, file mới `lib/demNguoc.ts`:

```ts
/** Số giây còn lại → chữ đồng hồ: từ một giờ trở lên "HH:MM:SS", dưới một giờ "MM:SS". */
export function chuConLai(giay: number): string {
    const s = Math.max(0, Math.floor(giay));
    const hai = (n: number) => String(n).padStart(2, '0');
    const g = Math.floor(s / 3600);
    return (g > 0 ? `${hai(g)}:` : '') + `${hai(Math.floor((s % 3600) / 60))}:${hai(s % 60)}`;
}

/** Giây còn lại tới mốc `het` (giây Unix), cập nhật mỗi giây; null khi không có mốc. */
export function useConLai(het: number | null): number | null {
    const tinh = useCallback(() => (het === null ? null : Math.max(0, het - Math.floor(Date.now() / 1000))), [het]);
    const [con, setCon] = useState(tinh);
    useEffect(() => {
        const hen = setInterval(() => setCon(tinh()), 1000);
        return () => clearInterval(hen);
    }, [tinh]);
    return con;
}
```

  Trong `DonCho`: `const con = useConLai(don.expires_at)`; `con === 0` thì gọi `hoiLai()` đúng một lần (dùng `useRef` làm cờ). Nhãn: `con !== null && <p role="timer" title={gio(don.expires_at, …)} className={con < 600 ? … : …}>`, số chạy `aria-hidden` với `tabular-nums`, câu `sr-only` tính từ `Math.ceil(con / 60)` nên chỉ đổi mỗi phút. `setCon` nằm trong hàm của `setInterval` nên không phạm `react-hooks/set-state-in-effect`. `don.expires_at` đổi (đơn mới) thì `tinh` đổi, lần đếm kế tiếp tự đúng.
- i18n nhóm `don` (cả `vi.ts`, `en.ts`): `conLai: 'Còn'`, `conLaiDoc: 'Còn {gio} giờ {phut} phút để thanh toán'`, `conLaiDocPhut: 'Còn {phut} phút để thanh toán'`; bỏ `giuToi` khi không còn chỗ dùng.

**Test của phần này** (ngoài các ca ở mục 6):

- `VietQrTest`: mã mức H có nhiều ô hơn mức mặc định (so bề rộng ma trận qua `Encoder::encode($chuoi, ErrorCorrectionLevel::H())->getMatrix()->getWidth()` với mức `L()`, hoặc so `viewBox`); `logo('970422')` trả hai đường dẫn tới file có thật; `logo('123456')`, `logo('../x')` trả `null`.
- Test mới `tests/Feature/LogoNganHangTest.php`: mỗi BIN của `NGAN_HANG` có `<BIN>.png` và `<BIN>-tron.png` là ảnh PNG đọc được (`getimagesize`); thư mục không có file PNG nào ngoài các BIN đó.
- `DonApiTest`: `pay.bank_logo.wide` là `/anh/ngan-hang/970422.png`.
- `lib/demNguoc.test.ts` với `vi.useFakeTimers()`: `chuConLai(85268)` là `23:41:08`, `chuConLai(3599)` là `59:59`, số âm là `00:00`; hook giảm theo giây, `null` khi không có mốc, dọn `setInterval` khi gỡ.
- `Don.test.tsx`: có nhãn đếm ngược, dưới 10 phút đổi kiểu, về 0 gọi hỏi lại một lần; có và không có `bank_logo`.
- Sau deploy: người dùng quét thử mã có biểu tượng bằng app ngân hàng (việc của người dùng, ghi vào `docs/viec-cua-nguoi-dung.md`).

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
- 17b: đếm ngược (đồng hồ giả: giảm từng giây, đổi dạng dưới một giờ, đổi màu dưới 10 phút, về 0 thì hỏi lại và sang Hết hạn, không có `expires_at` thì không hiện, câu `sr-only` chỉ đổi mỗi phút); logo ngân hàng và PHP theo mục 4b; chờ (ba bước, số tiền, mã QR có `alt`, Chép đổi dấu tích và đọc "Đã chép", clipboard lỗi thì báo), chuyển sang xong khi lần hỏi lại trả `paid` (có `data-mung`), biên nhận **không có chữ "Người bán"** dù API trả `seller`, có giảm giá thì đủ ba dòng tiền, hết hạn, đã hoàn; e2e: hai cỡ màn hình, 320px, axe, bản in (`page.emulateMedia({ media: 'print' })`: không thấy nút và ảnh).
- 17c: thư biên lai tiếng Việt và tiếng Anh: có mã, ngày theo múi giờ người nhận, tổng, hạn dùng, trọn đời, có và không có giảm giá; **không chứa tên, địa chỉ, mã số thuế người bán kể cả khi quản trị đã điền**; link đúng đơn; ba thư về gói đúng tiêu đề và nút.

## 7. Thứ tự

- [x] 17a (làm 21/12, Opus): Gói, `CanGoi`, trang giá công khai. CI xanh, hỏi lên `main`.
- [x] 17b (làm 21/12, Opus): Đơn ba trạng thái (đếm ngược, logo ngân hàng giữa mã), bản in. Logo đã có sẵn (mục 4b). Sau deploy: người dùng quét thử mã có biểu tượng bằng app ngân hàng. CI xanh, hỏi lên `main`.
- [x] 17c (làm 21/12, Opus): bốn thư. CI xanh, hỏi lên `main`. Sau deploy: nhờ người dùng tạo một đơn thử (Test mode SePay) và xem thư trên Gmail điện thoại.
- [ ] Tài liệu: `DESIGN.md` (mục Giao diện L: gói và thanh toán), `docs/viec-giao-dien-l.md`, `docs/phoi-hop.md`, `docs/huong-dan-lam-viec.md`; sửa việc 47 của `docs/viec-cua-nguoi-dung.md` (nhóm "Người bán" chỉ còn hiện ở trang giá và Điều khoản).

## 8. Ghi chú khi làm

- 17b (21/12, Opus): máy chủ `VietQr::svg` mức H, `VietQr::logo`, `pay.bank_logo`; app `lib/demNguoc.ts`, `screens/Don.tsx` viết lại (ba bước, số tiền, đếm ngược `role="timer"` đổi màu dưới 10 phút `data-gap`, thẻ QR nền trắng có logo, nút "Lưu ảnh mã QR" `a[download]`, dải chờ có vòng lan `lb-lan` trong `app.css`, nút Chép chỉ biểu tượng có `role="status"` và báo lỗi khi bị từ chối, chân trang luôn có "Kiểm tra lại"; màn xong dùng `MungXong` `lon` khi tiền về lúc đang xem, `thuong` khi mở lại; thẻ biên nhận không có người bán; bản in qua lớp `print:`). Khoá i18n cũ không còn dùng đã bỏ (`giuToi`, `nguoiBan`, `mst`, `dangCho`, `huongDan`, `dungNoiDung`, `xongCau`, `thanhToanLuc`, `maDon`, `giaGoi`, `giam`, `chep`).
- Lệch so với kế hoạch: nút "Học tiếp" luôn về `/hom-nay` (thẻ chính ở đó đã là Học tiếp của lộ trình), không gọi thêm API khoá học. Hết hạn và đã huỷ có nút chính "Tạo đơn mới"; đã hoàn không có (API không trả số tiền đã hoàn nên không ghi số).
- 17c (21/12, Opus): khung thư HTML chung `resources/views/thu/khung.blade.php` (bảng một cột 560px, kiểu viết thẳng trong thẻ, logo `icons/icon-192.png` có `alt="Lernbuch"`), `thu/bien-lai.blade.php` + `bien-lai-text`, `thu/goi.blade.php` + `goi-text` cho ba thư về gói. Bốn `Notifications` vẫn tạo thư qua `Thu::moi()` (giữ đủ các dòng `line`, `action` để dự phòng và để test đọc), rồi `->view(['html' => …, 'text' => …])`. Bỏ dòng người bán khỏi thư (`CaiDatThanhToan::nguoiBan()` không còn gọi), bỏ khoá `thu.don.nguoi_ban`, `mst`. Không sửa `lernbuch-l.css` (thư mới không dùng theme markdown).
- Test 17c: `DonThuTest.php` (viết lại: hai tiếng, múi giờ, giảm giá, không có người bán), `GoiHetHanLenhTest.php` (2 ca), `BaoMoBanTest.php` (khung mới).
- 17a (21/12, Opus): màn Gói mới ở file mới `screens/GoiL.tsx` (`Goi()` rẽ nhánh: giao diện L dùng `GoiManL`, giao diện cũ giữ nguyên tới đợt 9 lượt 2); hàm tính ở `lib/giaGoi.ts` (giá mỗi tháng làm tròn tới nghìn, tiết kiệm so với kỳ ngắn nhất, kỳ chọn sẵn, năm điều), bản PHP `app/Support/Goi/GiaGoi.php` cho trang giá; `giaTien` chuyển sang `lib/tien.ts` (`screens/Goi.tsx` xuất lại); `GET /goi` thêm `refund_days`; `CanGoi` có ảnh nhỏ, dòng "Từ n đ mỗi tháng" (gọi `GET /goi`, lỗi thì không có dòng), nút `nhan`. Thanh mua `sticky` trên thanh điều hướng dưới, từ `md` thành cột phải không dính; ô mã giảm giá chỉ có sau khi bấm "Có mã giảm giá?". `PhanMua` có `key` theo danh sách kỳ để chọn sẵn lại khi dữ liệu đổi.
- Lệch so với kế hoạch: dòng phụ dưới mỗi kỳ ("Đủ để xong một chặng" trong bản mẫu) là tên gói, vì API không có câu mô tả kỳ. Trang giá công khai: khách thấy "Tạo tài khoản" (khi còn chỗ) và "Đăng nhập", người đã vào hay web tắt đăng nhập thấy "Vào app để mua".
- Test 17a: `GoiL.test.tsx` (thêm 8 ca), `GoiKhoa.test.tsx` (2 ca giá), `lib/giaGoi.test.ts`, `tests/Unit/GiaGoiTest.php`, `BangGiaCongKhaiTest.php` (2 ca mới, sửa ca nút), `GoiApiTest.php` (`refund_days`); e2e `g4-tuan3`, `g4-tuan4` (chọn kỳ 1 tháng, mở ô mã), `giao-dien-l.spec.ts` (mở bảng gập).
- Test: `VietQrTest` (mức H, logo), `LogoNganHangTest` (mới), `DonApiTest` (`bank_logo`), `lib/demNguoc.test.ts` (mới), `Don.test.tsx` (thêm 7 ca), e2e `g4-tuan3.spec.ts` (đếm ngược, logo tải được), `g4-tuan4.spec.ts` (chữ mới).
