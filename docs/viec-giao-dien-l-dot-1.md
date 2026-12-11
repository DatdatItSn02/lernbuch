# Giao diện L, đợt 1: nền (công tắc giao diện, bảng màu, phông, bo góc, bóng)

Viết 11/12/2026, `main` ở `ce6451d`. Nhánh `work/giao-dien-l` (đã có trên GitHub, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 1: quyết định đã chốt, giá trị màu đã kiểm, khối phông đã sinh sẵn. Không dò lại, không tra web, không bàn lại màu.

**Xong đợt này thì có gì:**

- Thêm `data-skin="l"` vào thẻ `<html>` là cả app học, trang chủ, trang tài khoản, trang công khai đổi sang màu, phông, bo góc, bóng của mẫu L, ở cả bản sáng, tối và hai bản tương phản cao. **Bố cục chưa đổi** (đợt 2 trở đi).
- Quản trị cao nhất bật, tắt giao diện L cho cả web ở trang quản trị mới "Giao diện website". Ai cũng xem thử được trên trình duyệt của mình bằng `/giao-dien/l`.
- **Mặc định tắt**: sau deploy người học không thấy gì đổi. Test và ảnh chụp đang có chạy ở giao diện cũ và phải đạt **mà không sửa dòng nào**.

**Không làm đợt này:** đổi bố cục màn nào; logo (chờ file của người dùng); đổi nút chính sang màu mơ (`bg-nhan`, đợt 2 và 4); bỏ phần chọn mùa ở Cài đặt (đợt 5); sửa `Shell.tsx`, `HomNay.tsx`, `Hoc.tsx`; trang quản trị Filament (giữ nguyên màu); `manifest.webmanifest`; phần đầu (frontmatter) của `DESIGN.md` và `.impeccable/design-full.md` (đợt 6).

## 0. Tình trạng lúc soạn

- **Không có migration.** Trạng thái công tắc là một dòng trong bảng `settings`.
- Fable đã chuẩn bị hai file, chỉ việc chép vào đúng chỗ rồi xoá:
  - `design/giao-dien-l/khoi-mau-l.css`: bốn khối màu L (42 màu mỗi khối) và khối phông, bo góc, bóng. Đã kiểm bằng các hàm của `palette_check.py`: mọi cặp của `PAIRS` đạt (AA ở hai bảng thường, 7:1 và 4,5:1 ở hai bảng tương phản cao), không màu nào ngoài gamut sRGB. **Không sửa giá trị.**
  - `design/giao-dien-l/font-l.css`: 24 khối `@font-face` (Wix Madefor Text 400, 400 nghiêng, 600, 700, 800; Wix Madefor Display 600, 700, 800; ba bộ chữ vietnamese, latin-ext, latin).
- Đã kiểm 11/12: `@fontsource/wix-madefor-text` và `@fontsource/wix-madefor-display` bản 5.3.1, giấy phép OFL-1.1, có đủ chữ tiếng Việt và äöüÄÖÜßẞ; **không có** `→` và `✓` (hai ký tự này rơi về Be Vietnam Pro, đúng ý).
- Cách màu cũ được dùng trong mã (đã đếm): `text-tim` 85 chỗ, `bg-tim` 33, `tim-tint` 38, `ink-2` 513. Vì `tim` vừa là màu chữ vừa là nền nút, ở giao diện L sáng `tim` là **xanh mực** (nút chính nền xanh mực, chữ ngà), `tim-tint` là **màu mơ nhạt** (mục đang chọn). Màu mơ đậm là token mới `nhan`, đợt này chỉ khai, chưa dùng.
- Tiêu đề không dùng lớp `font-display` (0 chỗ): phông tiêu đề của L gắn bằng một luật CSS cho `h1` đến `h3` (mục 1.3).
- File mẫu, đọc đúng các file này rồi chép khung:

| Việc | File mẫu |
| --- | --- |
| Lớp đọc, ghi một lựa chọn trong `settings`, chỉ quản trị cao nhất, có nhật ký | `app/Support/QuanTri/DangNhapWebsite.php` |
| Trang quản trị có một nút đổi trạng thái, có hỏi lại | `app/Filament/Pages/TrangDangNhapWebsite.php`, view `filament/pages/dang-nhap-website.blade.php`, test `tests/Feature/DangNhapWebsiteTest.php` |
| Cookie không mã hoá, đọc ở máy chủ | `app/Support/NgonNgu.php` (`COOKIE`, `cookie()`, `cuaRequest`), `DoiNgonNguController`, `bootstrap/app.php` dòng `encryptCookies(except: …)`, test `NgonNguTest.php` |
| Test trình duyệt có axe, sáng và tối, `chupDu` | `tests/e2e/noi-dung.spec.ts` |
| Test phông bằng trình duyệt | `tests/e2e/chu.spec.ts` (`renderedFonts`, `isFamily`), trang `/kiem-chu` |

## 1. Quyết định đã chốt

### 1.1 Công tắc giao diện

`App\Support\GiaoDien` (mới, `final`, hàm tĩnh):

- Hằng: `TEN = 'he_thong.giao_dien'`, `COOKIE = 'giao_dien'`, `CU = 'cu'`, `L = 'l'`, `DS = [self::CU, self::L]`.
- `chung(): string`: giá trị dòng `settings` (JSON chuỗi); chưa có dòng hoặc giá trị lạ thì `CU`. Không nhớ tĩnh.
- `cuaRequest(Request $r): string`: cookie `giao_dien` thuộc `DS` thì lấy cookie, không thì `chung()`.
- `mauThanh(string $ma): string`: `L` trả `#161a25`, còn lại `#2d2364` (cho thẻ `theme-color`).
- `luu(string $ma, User $nguoiSua): void`, `lanSuaCuoi(): ?array`: chép `DangNhapWebsite` (chỉ `Role::CAO_NHAT`, cùng giá trị thì không ghi, `NhatKy::ghi('giao_dien.doi', …)` có trước và sau). `$ma` ngoài `DS` thì ném `InvalidArgumentException`.

`App\Http\Controllers\XemThuGiaoDienController` (mới, `__invoke`), route trong `routes/web.php`, thêm ngay dưới dòng `/ngon-ngu`:

`Route::get('/giao-dien/{ma}', XemThuGiaoDienController::class)->whereIn('ma', ['cu', 'l', 'chung'])->middleware('throttle:30,1,giao-dien')->name('giao-dien');`

- `cu`, `l`: đặt cookie `giao_dien` một năm, cùng thuộc tính như cookie `ngon_ngu`. `chung`: xoá cookie.
- Chuyển về trang trước nếu `referer` cùng máy chủ, không thì `route('home')`.
- `bootstrap/app.php`: thêm `'giao_dien'` vào `encryptCookies(except: […])`.

### 1.2 Năm trang Blade

Trong thẻ `<html …>` thêm `@if ($giaoDien === 'l') data-skin="l" @endif` và đổi dòng `theme-color` thành `content="{{ \App\Support\GiaoDien::mauThanh($giaoDien) }}"`, với `$giaoDien` lấy bằng `@php` ở đầu file:

| File | `$giaoDien` |
| --- | --- |
| `app.blade.php`, `welcome.blade.php`, `layouts/tai-khoan.blade.php`, `kiem-chu.blade.php` (không có `theme-color`) | `GiaoDien::cuaRequest(request())` |
| `layouts/cong-khai.blade.php` | `GiaoDien::chung()` (trang công khai không đọc cookie, để ETag chỉ phụ thuộc cài đặt chung) |

Không sửa gì khác trong các file này. `layouts/tai-khoan.blade.php`: riêng thẻ `<span … bg-pen opacity-45>` (lề đỏ) thêm lớp `lb-le`.

### 1.3 Màu, phông, bo góc, bóng

`design/tokens.css`:

1. Thêm ba token `nhan`, `nhan-strong`, `on-nhan` ngay dưới `on-tim` (hoặc `tim-tint` nếu khối không có `on-tim`), giá trị **bằng** `tim`, `tim-strong`, `on-tim` của chính khối đó, ở: `@theme` (`oklch(40% 0.17 285)`, `oklch(33.5% 0.15 285)`, `oklch(99.5% 0.002 285)`), `[data-theme="dark"]` (`oklch(76% 0.12 285)`, `oklch(83% 0.085 285)`, `oklch(18% 0.04 285)`), `[data-contrast="high"]` (chỉ `nhan` `oklch(33% 0.17 285)`, `nhan-strong` `oklch(26% 0.14 285)`), `[data-theme="dark"][data-contrast="high"]` (`oklch(86% 0.07 285)`, `oklch(91% 0.045 285)`, `oklch(13% 0.03 285)`). Chú thích trong `@theme`: "Màu nhấn của nút chính; ở giao diện cũ bằng mực tím".
2. Chép nguyên `design/giao-dien-l/khoi-mau-l.css` vào **ngay trước dòng `[data-season="spring"]`** (sau khối tương phản cao tối). Giữ thứ tự sáu khối. Rồi `git rm` file đó.
3. Dòng chú thích đầu file: thêm `data-skin="l"` vào câu "Dùng: <html …>".

Vì sao mỗi khối L khai đủ 42 màu: `[data-skin="l"]` đứng sau và cùng độ ưu tiên với `[data-theme="dark"]`, `[data-contrast="high"]` nên thắng chúng; khối L nào thiếu một màu thì màu đó rơi về khối L sáng. `palette_check` sẽ bắt (mục 1.4).

`resources/css/fonts.css`: chép nguyên `design/giao-dien-l/font-l.css` vào cuối file, sửa câu chú thích đầu file cho đủ bốn phông, rồi `git rm` file đó. Cài gói: `npm install --save-dev @fontsource/wix-madefor-text@^5.3.1 @fontsource/wix-madefor-display@^5.3.1` (cùng chỗ với `@fontsource/be-vietnam-pro`).

`resources/css/app.css`, thêm vào cuối:

```css
/* Giao diện L: tiêu đề và từ đang học dùng phông tiêu đề; bỏ lề đỏ của trang vở */
[data-skin="l"] :is(h1, h2, h3, .text-study-word) {
    font-family: var(--font-display);
}

[data-skin="l"] .lb-le {
    display: none;
}
```

`resources/js/app/components/Vo.tsx`, hàm `Margin`: thêm lớp `lb-le` vào thẻ `span` lề đỏ. Không sửa gì khác.

### 1.4 `design/palette_check.py`

- `PAIRS` thêm `("on-nhan", "nhan", 4.5)`, `("on-nhan", "nhan-strong", 4.5)`.
- Thêm `SKIN_L`: bốn bảng `l-light` (`[data-skin="l"]`), `l-dark` (`[data-skin="l"][data-theme="dark"]`), `l-light-hc` (`[data-skin="l"][data-contrast="high"]`), `l-dark-hc` (`[data-skin="l"][data-theme="dark"][data-contrast="high"]`); hai bảng `-hc` kiểm ở mức `need_high`. File không có `[data-skin="l"]` thì bỏ qua cả bốn (như `parse_high_contrast`).
- Bảng màu của mỗi bảng L là **riêng màu khai trong khối đó** (lấy bằng `block()`, không trộn bảng gốc). Khối thiếu một màu so với `@theme` thì thêm lỗi `"<bảng>: khối thiếu màu ['x', …]"`; phần kiểm cặp và gamut như các bảng khác.
- `main()`: in thêm dòng `Giao diện L: x/y cặp đạt (4 bảng)`; mã thoát tính cả lỗi của bảng L. Tên hai bước CI ở `web-checks.sh` giữ nguyên (công cụ tự kiểm đọc tên bước).
- `design/test_palette_check.py`, thêm bốn test: file thật có đủ bốn bảng L, mỗi bảng `len(PAIRS)` cặp, không lỗi; làm nhạt `--color-ink-2` trong khối L sáng (chuỗi `--color-ink-2: oklch(42% 0.02 265);`) thì lỗi bắt đầu bằng `l-light: ink-2 trên`; xoá dòng `--color-pen: oklch(76% 0.13 50);` (khối L tối) thì có lỗi `l-dark: khối thiếu màu`; cắt phần từ `/* ===== Giao diện L` tới trước `[data-season="spring"]` thì báo cáo không có khoá `l-light` và không lỗi.

### 1.5 Trang quản trị "Giao diện website"

`App\Filament\Pages\TrangGiaoDien` (chép `TrangDangNhapWebsite`): slug `giao-dien-website`, nhóm `Hệ thống`, `navigationSort` 33, biểu tượng `Heroicon::OutlinedPaintBrush` (enum không có thì `OutlinedAdjustmentsHorizontal`, đã dùng trong kho), `canAccess()` chỉ `Role::CAO_NHAT`. View `filament/pages/giao-dien-website.blade.php`:

- Dòng trạng thái: "Người học đang thấy: giao diện cũ (Vở ô li)" hoặc "… giao diện L"; người và giờ đổi cuối nếu có.
- Hai link thường: "Xem thử giao diện L trên trình duyệt này" (`/giao-dien/l`), "Thôi xem thử" (`/giao-dien/chung`).
- Nút đầu trang `doi`: nhãn "Bật giao diện L cho mọi người" hoặc "Về giao diện cũ"; có hỏi lại; mô tả hộp thoại: "Mọi người học và khách sẽ thấy giao diện L ngay ở lần tải trang kế tiếp. Bố cục các màn chưa đổi; chỉ màu, phông và bo góc đổi." hoặc "Mọi người sẽ thấy lại giao diện cũ ngay ở lần tải trang kế tiếp."; `modalSubmitActionLabel` "Bật" hoặc "Về giao diện cũ".

Chữ quản trị viết tiếng Việt thẳng trong PHP. Đợt này không có chữ mới cho người học (không thêm khoá vào `vi.ts`, `en.ts`, `lang/en.json`).

### 1.6 `DESIGN.md`

Thêm một mục cuối file "Giao diện L (sau công tắc `data-skin="l"`, đang làm)", tối đa 20 dòng: `tim` là xanh mực, `tim-tint` là mơ nhạt, `nhan` là mơ đậm cho một nút chính mỗi màn (chưa dùng), `pen` là cam cháy, sáu mức thuộc đi từ ngà tới nâu; phông Wix Madefor; bo góc 6, 12, 20px; nguồn giá trị là `design/tokens.css`. Không sửa phần đầu file.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

Đầu lượt: `git fetch -q origin && git rebase origin/main`, đọc `docs/phoi-hop.md` trên `origin/main`.

### Đợt đẩy 1: màu và phông

- [x] 1. `tokens.css` (mục 1.3, ba bước), `fonts.css`, cài hai gói phông, `app.css`, `Vo.tsx`.
- [x] 2. `palette_check.py` và bốn test (mục 1.4). Chạy `python3 design/palette_check.py && python3 -m unittest design/test_palette_check.py`: phải in ba dòng đạt, 0 lỗi.
- [x] 3. `npm run typecheck && npm run lint && npm test && npm run build`. Đẩy.

### Đợt đẩy 2: công tắc

- [x] 4. `GiaoDien`, `XemThuGiaoDienController`, route, `bootstrap/app.php`, năm trang Blade (mục 1.1, 1.2).
- [x] 5. `TrangGiaoDien` và view (mục 1.5).
- [x] 6. `tests/Feature/GiaoDienTest.php` (mục 3). `php -l` các file PHP. Đẩy, đọc CI.

### Đợt đẩy 3: test trình duyệt, tài liệu

- [x] 7. `tests/e2e/giao-dien-l.spec.ts` (mục 3).
- [x] 8. `DESIGN.md` (mục 1.6); thêm vào `docs/huong-dan-lam-viec.md` một bảng "**Có thêm từ đợt 1 của giao diện L**" (ba dòng: `GiaoDien`, khối L trong `tokens.css` kèm luật "mỗi khối đủ màu", `giao-dien-l.spec.ts`); sửa dòng của mình trong `docs/phoi-hop.md`.
- [x] 9. Đẩy lần cuối với `[anh]` trong thông điệp commit. Chạy bộ dò Impeccable trên các trang `l-*` đã lưu (lệnh ở mục 3 của `huong-dan-lam-viec.md`); ghi số lỗi vào mục 5.

## 3. Test

**`tests/Feature/GiaoDienTest.php`** (Pest, `beforeEach(fn () => $this->seed())`):

1. Chưa có dòng `settings`: `chung()` là `cu`; `/`, `/dang-nhap`, `/kiem-chu`, một trang công khai (lấy đường từ `CongKhaiTuTest`) **không** có `data-skin`; `theme-color` là `#2d2364`.
2. `GiaoDien::luu('l', quản trị cao nhất)`: bốn trang trên có `data-skin="l"` (so bằng regex `<html[^>]*\sdata-skin="l"`), `theme-color` là `#161a25`; trang app (`/app/hom-nay`, đăng nhập bằng người học thử) cũng có.
3. Cài đặt chung `cu`, cookie `giao_dien=l` (`withUnencryptedCookie`): `/`, `/dang-nhap`, `/kiem-chu` có `data-skin="l"`; trang công khai **không** có.
4. Cài đặt chung `l`, cookie `giao_dien=cu`: `/` không có `data-skin`; trang công khai vẫn có.
5. Cookie giá trị lạ (`x`, chuỗi rỗng, `L` hoa): theo cài đặt chung. Dòng `settings` giá trị lạ (`"xanh"`, `true`, `null`): `chung()` là `cu`.
6. `GET /giao-dien/l`: chuyển trang, đặt cookie `giao_dien=l`; `/giao-dien/chung`: cookie bị xoá; `/giao-dien/x`: 404; `referer` máy chủ khác thì về trang chủ.
7. `luu` bằng admin thường hoặc người học: ném `AuthorizationException`, không ghi dòng nào; `luu` cùng giá trị: không ghi nhật ký; `luu('xanh', …)`: ném `InvalidArgumentException`.
8. Trang quản trị: quản trị cao nhất mở được và thấy mục trong thanh điều hướng; vai trò khác 403; bấm `doi` đổi trạng thái, nhật ký `giao_dien.doi` có trước và sau; bấm lần nữa đổi lại.
9. Giao diện L bật: trang đăng nhập quản trị (`/admin/login`) không có `data-skin`.

**`tests/e2e/giao-dien-l.spec.ts`** (không ghi dữ liệu, dùng phiên người học có sẵn; mỗi test mở `/giao-dien/l` trước để có cookie):

1. `/kiem-chu`: `html` có `data-skin="l"`; một mẫu chữ tiếng Việt và một mẫu tiếng Đức được vẽ bằng phông có tên bắt đầu `Wix Madefor` (`renderedFonts`); mẫu có `→` rơi về `Be Vietnam Pro`.
2. Sáng và tối, hai cỡ màn hình: Hôm nay, Chủ đề, một thẻ từ, Cài đặt, trang chủ `/`, và `/dang-nhap` (mở bằng ngữ cảnh chưa đăng nhập, `browser.newContext()`, vì người đã đăng nhập bị chuyển khỏi trang này): không tràn ngang, axe WCAG 2.2 AA không lỗi (tắt `transition` và cuộn về đầu trang trước khi đo, như bẫy đã ghi), `chupDu(page, info, 'l-<màn>-<sáng|tối>')`.
3. Màu nền `body` đã tính ở bản sáng khác `rgb(248, 249, 254)` của giao diện cũ (bắt trường hợp thuộc tính có mà CSS không áp).
4. `/giao-dien/chung` rồi mở lại Hôm nay: `html` không còn `data-skin`.

Vitest: không cần test mới (chỉ thêm một lớp CSS ở `Vo.tsx`); bộ đang có phải đạt nguyên.

## 4. Xong đợt 1 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; **không test cũ nào bị sửa**; Impeccable không có lỗi chính mới trên các trang `l-*`.
3. Chỉ đẩy `work/giao-dien-l`; không sửa file ngoài danh sách của file này.
4. Báo người dùng tối đa 8 dòng: xong gì, CI, số test mới, việc lệch ở mục 5, link ảnh chụp các màn `l-*`; nói rõ sau deploy người học không thấy gì đổi và người dùng xem thử ở `https://lernbuch.alwaysdata.net/giao-dien/l`; hỏi đưa lên `main` (không có migration).

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: `tim` ở L sáng là xanh mực chứ không phải màu mơ, vì `text-tim` dùng làm màu chữ ở 85 chỗ và màu mơ trên nền ngà chỉ khoảng 1,7:1. Nút chính màu mơ làm bằng token `nhan` ở các đợt sau, mỗi màn một nút.
- Fable, lúc soạn: ở L tối `tim` là màu mơ (chữ và nút đều đạt trên nền tối), nên nút chính bản tối đã có màu mơ từ đợt này.
- Fable, lúc soạn: vòng tiêu điểm giữ màu xanh dương của giao diện cũ, để không lẫn với nền mơ nhạt của mục đang chọn.
- Fable, lúc soạn: phần đệm trái của `Margin` (chỗ lề vở) còn nguyên khi lề đỏ ẩn; bố cục sửa ở đợt 4, 5.
- Fable, lúc soạn: cành theo mùa và phông viết tay còn hiện ở giao diện L (phông viết tay đổi thành Wix Madefor Display qua `--font-hand`); gỡ hẳn ở đợt 5.
- Fable, lúc soạn: trang công khai không theo cookie xem thử. Muốn xem trang công khai ở giao diện L trước ngày bật thì xem trên bản chạy ở máy, không xem trên web thật.
- Opus, lúc làm: `design/test_palette_check.py` sửa một số trong test cũ `test_doc_du_mau_sang_toi_va_mua` (39 màu thành 42), vì mục 1.3 thêm ba token `nhan` vào `@theme`. Không sửa test cũ nào khác.
- Opus, lúc làm: máy của Claude không build được theme quản trị (thiếu `vendor/filament`); đã build riêng `app.css` và `main.tsx` để kiểm: CSS có đủ sáu khối `[data-skin=l]` và 24 phông Wix Madefor. Build đủ chạy ở CI.
- Opus, lúc làm: nhật ký đổi giao diện ghi việc `setting.update` (như mọi công tắc trong `settings`, trang Nhật ký thao tác đã có nhãn "Sửa cài đặt") thay vì `giao_dien.doi` (chưa có nhãn, phải sửa `NhatKyResource`).
- Opus, lúc làm: thuộc tính viết liền dấu nháy (`lang="vi"@if (…) data-skin="l"@endif>`) để khi tắt, thẻ `<html>` ra đúng như cũ (`<html lang="vi">`): sáu test cũ so nguyên chuỗi này.
- Opus, lúc làm: thêm trang `giao-dien-website` vào danh sách màn của `tests/e2e/quan-tri.spec.ts` (chỉ mở xem, axe sáng và tối), theo luật "mọi màn mới có test axe".
- Opus, lúc làm: lề đỏ ở trang chủ (`welcome.blade.php`) và trang công khai (`layouts/cong-khai.blade.php`) còn hiện ở giao diện L: file này chỉ cho sửa thẻ `<html>` và `theme-color` ở hai file đó; gỡ ở đợt 2 cùng bố cục trang chủ.
- Opus, lúc làm: mục 0 và mục 3 ghi `→` rơi về Be Vietnam Pro; sai: bộ chữ Be Vietnam Pro đã khai không có U+2192, nên `→` hiện bằng phông của máy (giao diện cũ cũng vậy). Test kiểm `→` hiện bằng một phông khác Wix, còn lại vẫn Wix; sửa chú thích ở `fonts.css`, `DESIGN.md`.
- Opus, lúc làm: CI trên `3e33f7a` (lần đẩy `[anh]`): web đạt hết (Vitest 1012 test, Playwright có `giao-dien-l.spec.ts` và trang `giao-dien-website` trong `quan-tri.spec.ts`, tương phản: 4 bảng L 196/196 cặp); php 20/21 bước, chỉ hỏng `composer audit` vì lỗ hổng mới công bố 09/12 của `laravel/framework` (<13.46.0) và `nesbot/carbon`, `main` cũng hỏng bước này; cần nhánh `deps/**` riêng, chờ người dùng. Ảnh `anh/l-*.png` có trên `ci-results`. **Chưa chạy bộ dò Impeccable** trên các trang `l-*`: lần chạy này không đẩy kết quả và DOM lên `ci-results`, và khoá `gh` ở máy Claude hỏng nên không tải được bản DOM; chạy ở đợt 2 hoặc ở cổng đợt 6.
