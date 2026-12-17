# Giao diện L, đợt 5g: thư (email) theo giao diện L và màu của manifest

Viết 17/12/2026, `main` ở `3ae6885` (đợt 1 đến 6 đã lên `main`, **giao diện L đang bật trên web thật**). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 5g. Không dò lại, không tra web, không bàn lại quyết định.

**Xong đợt này thì có gì:**

- Mọi thư của Lernbuch (xác minh email, đặt lại mật khẩu, biên nhận, nhắc học...) theo giao diện L khi giao diện chung là `l`: nền ngà, chữ xanh mực, nút xanh mực bo tròn. Giao diện chung là `cu` thì thư giữ mẫu mặc định của Laravel như hiện nay.
- `/manifest.webmanifest` theo giao diện chung: `theme_color` và `background_color` đổi theo công tắc (app đã cài lên màn hình chính có màu khởi động đúng giao diện).

**Người dùng đã đồng ý trong lời giao việc:** đưa lên `main` ngay khi CI xanh. Không hỏi lại.

**Không làm đợt này:** logo thật trong thư (chờ file của người dùng; đầu thư vẫn là chữ "Lernbuch"), bản tối của thư, đổi lời trong thư, biểu tượng app (`public/icons/`), 100 ảnh mẫu, gỡ giao diện cũ khỏi code, sửa `resources/sw/sw.js`.

## 0. Tình trạng lúc soạn (đã kiểm trong code và trong mã nguồn laravel/framework v13.46.0, không cần dò lại)

- Thư: 10 lớp trong `app/Notifications/` đều tạo thư bằng `(new MailMessage)` (mỗi file đúng một chỗ): `DatLaiMatKhau`, `DonDaThanhToan`, `GoiDaHetHan`, `GoiSapHetHan`, `LoiMoi`, `NhacHocHomNay`, `SapMoBan`, `TraLoiHoTro`, `XacMinhEmail`, `XoaTaiKhoanDaNhan`. Không có `Mailable` hay `Mail::` nào khác. Dự án chưa có thư mục `resources/views/vendor/` (đợt này mới thêm).
- Laravel chọn theme của thư theo từng thư: `MailChannel` lấy `$message->theme ?? config('mail.markdown.theme', 'default')`; `MailMessage::render()` cũng vậy. Theme tên `x` là file `themes/x.css` trong không gian view `mail`, tìm ở `resources/views/vendor/mail/html/` trước rồi tới thư mục của Laravel. Các mẫu khác (layout, nút, đầu, chân) vẫn lấy của Laravel: **không chép mẫu Blade nào về dự án**.
- **File theme đã có sẵn trên nhánh:** `resources/views/vendor/mail/html/themes/lernbuch-l.css` (Fable viết 17/12 từ `default.css` của v13.46.0, giữ đủ mọi lớp, đã dựng thử và xem ảnh ở máy tính và điện thoại). **Không viết lại, không định dạng lại.** Chỉ sửa khi test ở mục 2 chỉ ra lỗi.
- `config/mail.php` của dự án không có khoá `markdown`; Laravel tự gộp phần mặc định (`paths` = `resource_path('views/vendor/mail')`). Nếu test 2.1 báo không tìm thấy view `themes.lernbuch-l` thì thêm vào cuối `config/mail.php`: `'markdown' => ['theme' => env('MAIL_MARKDOWN_THEME', 'default'), 'paths' => [resource_path('views/vendor/mail')]],`. Chỉ thêm khi gặp lỗi đó.
- Manifest: hiện là file tĩnh `public/manifest.webmanifest` (`theme_color` `#2d2364`, `background_color` `#f8f9fe`, màu giao diện cũ). File có trong `public/` thì máy chủ web trả thẳng, không qua Laravel: muốn theo công tắc phải **dời file ra khỏi `public/`** và trả bằng route, như `/sw.js` (`ServiceWorkerController`, mẫu ở `resources/sw/sw.js`). Deploy giải nén bản mới vào thư mục riêng nên file cũ không sót lại trên máy chủ.
- Nơi đang đọc manifest: bốn trang Blade (`<link rel="manifest" href="/manifest.webmanifest">`, giữ nguyên), `resources/sw/sw.js` (`FILE_GOC`, giữ nguyên), `tests/e2e/pwa.spec.ts` (lấy qua HTTP, không phải sửa), `tests/Feature/PagesTest.php` dòng 40 (đọc thẳng file trong `public/`: **phải sửa**, mục 1.4).
- Service worker lưu manifest lúc cài và dùng bản lưu tới bản build kế tiếp. Vì vậy đổi công tắc mà không deploy thì app đã cài giữ màu cũ tới lần deploy sau. Chấp nhận, không sửa `sw.js`.
- `GiaoDien::mauThanh('l')` là `#161a25` (đã có, đợt 1). Màu L bản sáng đổi sang hex: paper `#faf6f1`, sheet `#fffdfb`, tim `#1d253d`.
- Phiên Xoá nội dung giữ: `app/Console/Commands/XoaNoiDung.php`, `app/Support/NhapNoiDung/XoaNoiDung.php`, `tests/Feature/XoaNoiDungLenhTest.php`, `.github/workflows/xoa-noi-dung.yml`, `docs/nhap-noi-dung.md`, `playwright.config.ts`. Không đụng.
- Đầu lượt: `git fetch -q origin && git rebase origin/main`, sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 5g; giữ thêm `app/Support/Thu.php`, `app/Http/Controllers/ManifestController.php`, `resources/sw/manifest.webmanifest`, `resources/views/vendor/mail/**`, `app/Notifications/*.php`, `tests/Feature/ThuGiaoDienTest.php`, `tests/Feature/ManifestTest.php`, `tests/Feature/PagesTest.php` (một test)), commit có `[skip ci]`, đẩy.
- Không migration, không gói mới, không chữ mới trong `i18n` hay `lang/`, không sửa file JS nào. Pint xếp `use` theo bảng chữ cái. Môi trường của Claude không chạy được PHP có vendor: kiểm cú pháp bằng `php -l`, còn lại nhờ CI.
- **CI chậm:** job web khoảng 24 phút, trần 40 phút. Gộp code, test, tài liệu vào **một lần đẩy**; chờ bằng `python3 tools/ci/xem_ci.py --cho --toi-da 570` (gọi lại tới khi có kết quả). Không đẩy commit nào có `[anh]`.
- Lỗi chập chờn trên CI đã biết, không phải do code: `tuan8.spec.ts:74` (`target-size`), `quan-tri.spec.ts` bản điện thoại nền tối, `DeLuyen.test.tsx`, `HieuNangG5Test.php` và `HieuNangAiTest.php` (đo p95), job không kéo được ảnh `mariadb`. Chỉ gặp các lỗi này thì `gh run rerun <id> --failed -R DatdatItSn02/lernbuch`.

## 1. Quyết định đã chốt

### 1.1 `app/Support/Thu.php` (mới): một chỗ tạo thư

```php
<?php

namespace App\Support;

use Illuminate\Notifications\Messages\MailMessage;

/**
 * Thư của mọi thông báo (giao diện L, đợt 5g): giao diện chung là L thì dùng theme lernbuch-l
 * (resources/views/vendor/mail/html/themes/lernbuch-l.css), không thì theme mặc định của Laravel.
 * Lớp trong app/Notifications không tự viết "new MailMessage" (tests/Feature/ThuGiaoDienTest.php canh).
 */
final class Thu
{
    public const THEME_L = 'lernbuch-l';

    public static function moi(): MailMessage
    {
        $thu = new MailMessage;

        return GiaoDien::chung() === GiaoDien::L ? $thu->theme(self::THEME_L) : $thu;
    }
}
```

Theo giao diện **chung** (không theo cookie xem thử: thư dựng trong hàng đợi, không có request).

### 1.2 Mười lớp trong `app/Notifications/`

Mỗi file: đổi đúng `(new MailMessage)` thành `Thu::moi()`, thêm `use App\Support\Thu;` đúng thứ tự chữ cái, **giữ** `use Illuminate\Notifications\Messages\MailMessage;` (kiểu trả về). Không đổi gì khác. Làm bằng một script thay chuỗi rồi `php -l` cả 10 file; không chạy prettier hay Pint tại chỗ.

### 1.3 Manifest theo công tắc

- `git mv public/manifest.webmanifest resources/sw/manifest.webmanifest` (nội dung giữ nguyên, hai màu trong file là màu giao diện cũ, làm giá trị gốc).
- `app/Support/GiaoDien.php`, thêm ngay dưới `mauThanh`:

```php
    /** Màu nền lúc app đã cài đang mở (background_color của manifest): màu giấy bản sáng. */
    public static function mauNen(string $ma): string
    {
        return $ma === self::L ? '#faf6f1' : '#f8f9fe';
    }
```

- `app/Http/Controllers/ManifestController.php` (mới; `namespace App\Http\Controllers`, `use App\Support\GiaoDien;`, `use Illuminate\Http\Response;`; trong `routes/web.php` thêm `use App\Http\Controllers\ManifestController;` đúng thứ tự chữ cái):

```php
/**
 * Manifest của app (PWA) ở /manifest.webmanifest, mẫu ở resources/sw/manifest.webmanifest (giao diện L, đợt 5g):
 * theme_color và background_color theo giao diện chung, không theo cookie xem thử. Không có file cùng tên trong public/,
 * nếu có thì máy chủ web trả thẳng file đó và bỏ qua lớp này.
 */
class ManifestController extends Controller
{
    public const MAU = 'sw/manifest.webmanifest';

    public function __invoke(): Response
    {
        /** @var array<string, mixed> $m */
        $m = json_decode((string) file_get_contents(resource_path(self::MAU)), true, 16, JSON_THROW_ON_ERROR);
        $giaoDien = GiaoDien::chung();
        $m['theme_color'] = GiaoDien::mauThanh($giaoDien);
        $m['background_color'] = GiaoDien::mauNen($giaoDien);

        return response((string) json_encode($m, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), 200, [
            'Content-Type' => 'application/manifest+json; charset=utf-8',
            // Hỏi lại máy chủ mỗi lần: đổi công tắc là manifest đổi theo
            'Cache-Control' => 'no-cache',
        ]);
    }
}
```

- `routes/web.php`, ngay dưới route `/sw.js` (file dùng chung: chỉ thêm, không xếp lại):

```php
// Manifest của app (PWA): màu theo giao diện chung (giao diện L, đợt 5g). Không cần đăng nhập.
Route::get('/manifest.webmanifest', ManifestController::class)->name('manifest');
```

### 1.4 Sửa một test cũ: `tests/Feature/PagesTest.php` dòng 40

Chỉ đổi dòng đọc file thành `$manifest = $this->get('/manifest.webmanifest')->assertOk()->json();`. Các dòng `expect` và vòng kiểm kích thước biểu tượng bằng `public_path` (dòng 53 đến 56) giữ nguyên.

### 1.5 Màu nút chính của thư: xanh mực, không phải màu mơ

Đã chốt trong file theme: nút nền `#1d253d`, chữ `#faf6f1` (14,9:1). Màu mơ `#f5ac69` trên giấy `#fffdfb` chỉ 1,9:1 và dễ bị app đọc thư đảo màu, nên chỉ dùng cho vạch trái của ô ghi chú (`.panel`). Không đổi.

## 2. Test (PHP, chạy trên CI)

Ghi dòng giao diện trong test bằng `DB::table('settings')->upsert([['name' => GiaoDien::TEN, 'value' => json_encode('l'), 'is_secret' => 0, 'updated_at' => now()->getTimestamp(), 'updated_by' => null]], ['name'], ['value', 'updated_at', 'updated_by'])` (viết thành hàm riêng trong từng file test, tên khác `datDongGiaoDien` đã có ở `GiaoDienTest.php`). `beforeEach`: `$this->seed()`.

### 2.1 `tests/Feature/ThuGiaoDienTest.php` (mới, 6 test)

Thư thử: `Thu::moi()->subject('Thử')->line('Một dòng')->action('Bấm', 'https://example.com')`; HTML là `(string) $thu->render()`.

1. Chưa có dòng giao diện: `Thu::moi()->theme` là `null`; HTML không chứa `#1d253d`.
2. Giao diện chung `l`: `theme` là `lernbuch-l`; HTML chứa `#1d253d`, `#faf6f1`, `border-radius: 12px` và chữ `Bấm`.
3. Giao diện chung `cu` (có dòng): `theme` là `null`.
4. Lỗi: dòng giao diện mang giá trị lạ (`'xanh'`): `theme` là `null`, HTML vẫn dựng được.
5. Thông báo thật: giao diện `l`, `(new XacMinhEmail)->toMail(User::factory()->unverified()->create())->theme` là `lernbuch-l` (cùng cách dựng với `TaiKhoanTest.php` dòng 178 đến 181).
6. Canh: không file nào trong `app/Notifications/*.php` chứa `new MailMessage`; đúng 10 file chứa `Thu::moi()` (`KenhPush.php` không gửi thư).

### 2.2 `tests/Feature/ManifestTest.php` (mới, 5 test)

1. Chưa có dòng: `GET /manifest.webmanifest` trả 200 không cần đăng nhập, `Content-Type` bắt đầu bằng `application/manifest+json`, `theme_color` `#2d2364`, `background_color` `#f8f9fe`, `name` `Lernbuch`, `start_url` `/app`, đủ 3 biểu tượng.
2. Giao diện chung `l`: `theme_color` `#161a25`, `background_color` `#faf6f1`.
3. Giao diện chung `cu`, cookie xem thử `l` (`$this->withUnencryptedCookie(GiaoDien::COOKIE, 'l')`): vẫn `#2d2364`.
4. Lỗi: dòng giao diện giá trị lạ: về màu giao diện cũ, vẫn 200.
5. Canh: `public_path('manifest.webmanifest')` không tồn tại; `resource_path('sw/manifest.webmanifest')` là JSON hợp lệ.

## 3. Tài liệu (cùng lần đẩy)

- File này: đánh dấu mục 4, ghi mục 5.
- `docs/viec-giao-dien-l.md`: dòng 5g thành "xong, lên `main` <ngày>", cột file trỏ về file này.
- `docs/phoi-hop.md`: dòng Giao diện L thêm đợt 5g và các file ở mục 0.
- `docs/huong-dan-lam-viec.md`: thêm đoạn "**Có thêm từ đợt 5g của giao diện L**" sau đoạn đợt 6 (thư mới tạo bằng `Thu::moi()`, theme ở `resources/views/vendor/mail/html/themes/lernbuch-l.css`, manifest là route, mẫu ở `resources/sw/`).
- `DESIGN.md`, cuối mục "Giao diện L": một gạch đầu dòng về thư (nền ngà, nút xanh mực, chỉ bản sáng, không nạp phông từ mạng).

## 4. Thứ tự làm

- [x] Đầu lượt: rebase, ghi `docs/phoi-hop.md`, đẩy (`[skip ci]`).
- [x] 1.1, 1.2 (thư); `php -l`.
- [x] 1.3, 1.4 (manifest); `php -l`; `python3 -c "import json;json.load(open('resources/sw/manifest.webmanifest'))"`.
- [x] Test 2.1, 2.2.
- [x] Tài liệu mục 3. Một commit, đẩy nhánh, chờ CI.
- [x] CI xanh: `git fetch -q origin && git merge-base --is-ancestor origin/main HEAD`, ghi "lên `main`" vào tài liệu trong cùng commit cuối (không `[skip ci]`), `git push origin HEAD:main`, chờ CI của `main` (php, web, deploy).
- [x] Sau deploy: lấy `https://lernbuch.alwaysdata.net/manifest.webmanifest` bằng WebFetch, hỏi giá trị `theme_color` và `background_color`; mong đợi `#161a25` và `#faf6f1` (web thật đang ở L). Không lấy được thì báo người dùng tự mở địa chỉ đó. Ghi kết quả vào mục 5, đẩy nhánh (`[skip ci]`).
- [x] Báo người dùng (tiếng Việt, ngắn): đã lên `main`; muốn xem thư mới thì bấm "Quên mật khẩu" trên web thật để nhận một thư; cách lùi giao diện vẫn như đợt 6 (thư và manifest lùi theo).

## 5. Ghi chú khi làm

- 17/12: `Thu::moi()` thay `(new MailMessage)` ở đủ 10 thông báo; `public/manifest.webmanifest` dời sang `resources/sw/`, trả bằng `ManifestController`. File theme `lernbuch-l.css` giữ nguyên như Fable viết. Không cần thêm khoá `markdown` vào `config/mail.php` trừ khi CI báo thiếu view.
- Test mới: `ThuGiaoDienTest.php` (6), `ManifestTest.php` (5); sửa một dòng ở `PagesTest.php` (lấy manifest qua HTTP). `setup/tests/thu-web.ps1` đã lấy manifest qua HTTP nên không phải sửa.
- CI lần đầu hỏng ở `composer audit`: lỗ hổng mới công bố 16/12 trong `symfony/serializer` 8.2.0 (cần ≥ 8.2.2), không do code đợt này. Nâng bằng workflow `deps` (nhánh `deps/symfony-serializer`, run 49967820586), chép `composer.lock` vào nhánh. Lần sau `composer audit` báo thêm cả đợt vá 16/12: nâng một lần `update symfony/* guzzlehttp/guzzle nette/php-generator --with-dependencies` (run 49969546253): Symfony 8.2.x → 8.2.2, guzzle 8.7.0 → 8.8.1, `composer.json` không đổi.
- Lên `main` 17/12 (`a875f62`): php, web, deploy xanh. Web thật: `/manifest.webmanifest` trả `theme_color` `#161a25`, `background_color` `#faf6f1`.
- Workflow `windows` trên `main` hỏng 3 test `AnhNgayNapTest` (chỉ trên Windows), giống hệt lần chạy 14/12: lỗi có từ trước, không do đợt này, chưa sửa.
