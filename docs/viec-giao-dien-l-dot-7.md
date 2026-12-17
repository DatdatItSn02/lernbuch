# Giao diện L, đợt 7: dọn dấu vết giao diện cũ (icon app, favicon, trang lỗi, trang chờ mạng)

Viết 17/12/2026, `main` ở `d470c82` (đợt 1 đến 6 và 5g đã lên `main`, **giao diện L đang bật trên web thật**). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 7. Không dò lại, không tra web, không bàn lại quyết định.

**Xong đợt này thì có gì:**

- Icon app (màn hình chính, thông báo đẩy) và favicon theo giao diện L: nền xanh mực, chữ L màu ngà, chấm màu mơ. Trước đợt này icon còn màu tím có lề đỏ của giao diện cũ, `public/favicon.ico` là file rỗng (thẻ trình duyệt không có biểu tượng).
- Trang lỗi của web (404, 403, 419, 429, 500, 503...) có khung Lernbuch, hai tiếng, theo công tắc giao diện. Trước đợt này là trang mặc định tiếng Anh của Laravel.
- Trang "Chưa mở được Lernbuch" của service worker (mở app lần đầu khi mất mạng) theo màu giao diện L.

**Người dùng đã đồng ý trong lời giao việc:** đưa lên `main` ngay khi CI xanh. Không hỏi lại.

**Không làm đợt này:** logo thật (chờ file của người dùng; icon đợt này là bản tạm), 100 ảnh mẫu (việc 3b, Fable làm), gỡ giao diện cũ khỏi code (phải hỏi người dùng trước), trang quản trị Filament (vẫn màu tím, chỉ nhân viên thấy), sửa 3 test `AnhNgayNapTest` trên Windows.

## 0. Tình trạng lúc soạn (đã kiểm, không cần dò lại)

**Fable đã làm sẵn trên nhánh (commit "file việc đợt 7"), đã chạy và xem ảnh. Không viết lại, không định dạng lại; chỉ sửa khi test chỉ ra lỗi:**

| File | Nội dung | Đã kiểm |
| --- | --- | --- |
| `design/icons.py`, `design/test_icons.py` | Vẽ icon L mới bằng phông Wix Madefor Display 800 (đã có trong `node_modules`), sinh thêm `public/favicon.ico` (16, 32, 48) | `python3 -m unittest design/test_icons.py`: 6 test đạt (CI chạy ở job web) |
| `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `public/favicon.ico` | File do script sinh | đã xem ảnh |
| `resources/views/errors/khung.blade.php` và 10 file `401`, `402`, `403`, `404`, `419`, `429`, `500`, `503`, `4xx`, `5xx` (mỗi file một dòng `@include('errors.khung')`) | Trang lỗi dùng khung `layouts.tai-khoan` | đã dựng thử HTML với CSS thật ở hai giao diện, **chưa chạy qua PHP** |
| `resources/views/layouts/tai-khoan.blade.php` | Có section `an-doi-ngon-ngu` thì ẩn form đổi tiếng, chỉ giữ đường kẻ | như trên |
| `lang/en.json` | 17 khoá mới ở cuối file | JSON hợp lệ |
| `resources/sw/sw.js` | Hàm `trangCanMang`: màu L (`#faf6f1`, `#161a25`, nút `#1d253d` chữ `#faf6f1`, bo `.75rem`) | `tests/js/swTrangChoMang.test.ts` (3 test) đạt, ESLint và `tsc` sạch |

Điều cần biết khi viết test:

- Laravel v13.46.0 tìm view `errors::<mã>` trước rồi mới tới `errors::4xx`, `5xx`, và tự có sẵn view cho 401, 402, 403, 404, 419, 429, 500, 503: vì vậy phải có đủ 8 file theo mã. View lỗi ném ngoại lệ thì `Handler::renderHttpException` bắt lại và trả trang mặc định của Symfony (khi `app.debug` là false).
- Đường dẫn không khớp route nào: nhóm middleware `web` không chạy, nên `khung.blade.php` tự gọi `app()->setLocale(NgonNgu::cuaRequest(request()))`. Cookie `ngon_ngu` và `giao_dien` không mã hoá (`bootstrap/app.php` dòng 47) nên vẫn đọc được.
- Khung `layouts.tai-khoan` đọc giao diện bằng `GiaoDien::cuaRequest` (cookie xem thử rồi tới giao diện chung).
- 419 và 429: nút chính là "Quay lại trang trước" (`url()->previous()`), "Về trang chủ" là link phụ. Mã khác: nút chính "Về trang chủ" (`route('home')`).
- Lỗi của `api/*` không đổi (`LoiApi::tuNgoaiLe`).
- Icon và trang chờ mạng là file tĩnh: **không theo công tắc**. Lùi về giao diện cũ thì hai thứ này vẫn màu L. Đã chốt, không làm route cho icon.
- Phiên Giao diện L đã nhả mọi file màn hình 17/12 (xem `docs/phoi-hop.md`); đợt này chỉ đụng file ở bảng trên và file test, tài liệu ở mục 2, 3. Không đụng file của phiên Xoá nội dung và phiên Nội dung và luyện tập (`work/du-lieu-de-en`).
- Đầu lượt: `git fetch -q origin && git rebase origin/main` (xung đột nếu có chỉ ở `docs/phoi-hop.md`, `lang/en.json`: giữ cả hai bên), sửa dòng của mình trong `docs/phoi-hop.md` thành "đang làm đợt 7", commit có `[skip ci]`, đẩy.
- Không migration, không gói mới, không chữ mới trong `i18n/`. Pint xếp `use` theo bảng chữ cái. Môi trường của Claude không chạy được PHP có vendor: `php -l` rồi nhờ CI.
- **CI chậm:** job web khoảng 24 phút, trần 40 phút. Gộp test và tài liệu vào **một lần đẩy**; chờ bằng `python3 tools/ci/xem_ci.py --cho --toi-da 570` (gọi lại tới khi có kết quả). Không đẩy commit nào có `[anh]`.
- Lỗi chập chờn trên CI đã biết, không phải do code: `tuan8.spec.ts:74` (`target-size`), `quan-tri.spec.ts` bản điện thoại nền tối, `DeLuyen.test.tsx`, `HieuNangG5Test.php` và `HieuNangAiTest.php` (đo p95), job không kéo được ảnh `mariadb`. Chỉ gặp các lỗi này thì `gh run rerun <id> --failed -R DatdatItSn02/lernbuch`. Workflow `windows` hỏng 3 test `AnhNgayNapTest` từ 14/12: lỗi cũ, bỏ qua. `composer audit` báo lỗ hổng mới thì nâng gói bằng workflow `deps` như ghi ở mục 5 của `docs/viec-giao-dien-l-dot-5g.md`.

## 1. Việc còn lại: test

### 1.1 `tests/Feature/TrangLoiTest.php` (mới, 9 test)

`beforeEach`: `$this->seed()`; đăng ký hai route thử trong `beforeEach`:

```php
Route::middleware('web')->get('/_thu-loi/{ma}', fn (int $ma) => abort($ma));
Route::middleware('web')->get('/_thu-loi-no', fn () => throw new RuntimeException('bí mật nội bộ'));
```

Ghi dòng giao diện bằng một hàm riêng (tên khác `datDongGiaoDien`, `ghiGiaoDienThu`, `ghiGiaoDienManifest` đã có), cùng thân với `ghiGiaoDienManifest` trong `tests/Feature/ManifestTest.php`.

1. Đường dẫn không có (`/khong-co-trang-nay`): 404; thấy `Không tìm thấy trang`, `Mã lỗi: 404`, `Về trang chủ`, `href="`.route('home')`"` (không escape), `lang="vi"`; không thấy `Not Found`; không thấy `name="_token"` (form đổi tiếng đã ẩn).
2. Tiếng Anh: `withUnencryptedCookie(NgonNgu::COOKIE, 'en')` → `Page not found`, `Back to home`, `lang="en"`.
3. Giao diện: chưa có dòng thì không thấy `data-skin="l"`; giao diện chung `l` thì thấy. (Hai request trong một test được, vì giao diện đọc lại từ database mỗi lần; nếu không ổn định thì tách hai test.)
4. Bảng mã (dataset): `/_thu-loi/{ma}` với 401, 403 → `Bạn không có quyền mở trang này`; 402, 405 → `Không mở được trang`; 429 → `Quá nhiều lần thử`; 503 → `Lernbuch đang bảo trì`; 500 → `Có lỗi ở phía Lernbuch`. Mỗi cái đúng mã trạng thái và có `Mã lỗi: <mã>`.
5. 419: `$this->from('/dang-nhap')->get('/_thu-loi/419')` → 419, thấy `Trang đã hết hạn`, `Quay lại trang trước`, một `href` kết thúc bằng `/dang-nhap"`, và link `Về trang chủ`.
6. Lỗi (ngoại lệ thường): `config(['app.debug' => false])`, `/_thu-loi-no` → 500, thấy `Có lỗi ở phía Lernbuch`, không thấy `bí mật nội bộ` hay `RuntimeException`.
7. Lỗi (khung hỏng): `config(['app.debug' => false])`, `View::composer('layouts.tai-khoan', fn () => throw new RuntimeException('khung hỏng'))`, `/khong-co-trang-nay` → vẫn 404 (không thành 500), không thấy `Về trang chủ`. Nếu Laravel xử lý khác (vd trả 500), ghi lại hành vi thật vào mục 5 và sửa kỳ vọng theo hành vi đó; không sửa code để ép.
8. API không đổi: `getJson('/api/v1/khong-co')` → 404, `code` là `khong_thay`.
9. Trang tài khoản thường vẫn có form đổi tiếng: `get('/dang-nhap')` → 200, thấy `action="`.route('ngon-ngu')`"`.

Test bản dịch có sẵn (`BanDichMayChuTest.php`) tự quét `resources/views/errors/*.blade.php`: nếu nó báo thiếu khoá thì thêm vào cuối `lang/en.json`.

### 1.2 Test trình duyệt: thêm một test vào `tests/e2e/giao-dien-l.spec.ts`

Trong `describe('trang công khai ở giao diện L')`, sau test có sẵn:

```ts
    // Đợt 7 (docs/viec-giao-dien-l-dot-7.md): trang lỗi của web dùng khung trang tài khoản
    test('trang lỗi 404 ở giao diện L: sáng và tối, đạt WCAG, không tràn ở 320px', async ({ page }) => {
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await page.setViewportSize({ width: 320, height: 720 });
            const tra = await page.goto('/trang-khong-co-that');
            expect(tra?.status()).toBe(404);
            await page.evaluate(() => (document.documentElement.dataset.skin = 'l'));
            await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
            await expect(page.getByRole('link', { name: /Về trang chủ|Back to home/ })).toBeVisible();
            await kiemMan(page, `loi-404-${colorScheme}`);
        }
    });
```

`kiemMan` báo lỗi thì sửa lớp CSS trong `errors/khung.blade.php` (không sửa bảng màu).

## 2. Tài liệu (cùng lần đẩy)

- File này: đánh dấu mục 3, ghi mục 4.
- `docs/viec-giao-dien-l.md`: dòng đợt 7 thành "xong, lên `main` <ngày>".
- `docs/phoi-hop.md`: dòng Giao diện L ghi đợt 7 đã lên `main`.
- `docs/huong-dan-lam-viec.md`: thêm đoạn "**Có thêm từ đợt 7 của giao diện L**" sau đoạn đợt 5g: trang lỗi ở `resources/views/errors/` (thêm mã mới thì thêm nhánh trong `khung.blade.php`, chữ vào `lang/en.json`); đổi icon thì sửa `design/icons.py` rồi chạy `python3 design/icons.py` (sinh cả `public/favicon.ico`); icon và trang chờ mạng không theo công tắc.
- `DESIGN.md`, cuối mục "Giao diện L" (sau gạch đầu dòng về thư): một gạch đầu dòng về icon (nền xanh mực `#161a25`, chữ L ngà, chấm mơ; bản tạm tới khi có logo) và trang lỗi (khung trang tài khoản, một nút chính).

## 3. Thứ tự làm

- [x] Đầu lượt: rebase, ghi `docs/phoi-hop.md`, đẩy (`[skip ci]`).
- [x] Kiểm phần làm sẵn còn nguyên sau rebase: `python3 -c "import json;json.load(open('lang/en.json'))"`, `python3 -m unittest design/test_icons.py`, `npx vitest run tests/js/swTrangChoMang.test.ts`.
- [x] Test 1.1 (`php -l`), 1.2.
- [x] Tài liệu mục 2. Một commit, đẩy nhánh, chờ CI.
- [x] CI xanh: `git fetch -q origin && git rebase origin/main` nếu `main` đã đi trước (rồi đẩy nhánh, chờ CI lại), `git merge-base --is-ancestor origin/main HEAD`, ghi "lên `main`" vào tài liệu trong cùng commit cuối (không `[skip ci]`), `git push origin HEAD:main`, chờ CI của `main` (php, web, deploy).
- [ ] Sau deploy: máy của Claude không đọc được trang 404 và file ảnh của web thật bằng WebFetch. Nếu có công cụ `mcp__remote-devices__Claude_Browser__*` thì thử **một lần**: mở `https://lernbuch.alwaysdata.net/trang-khong-co-that`, đọc chữ trên trang (mong đợi "Không tìm thấy trang"). Không được thì thôi, ghi "chưa kiểm trên web thật" vào mục 4. Đẩy nhánh (`[skip ci]`).
- [ ] Báo người dùng (tiếng Việt, ngắn): đã lên `main`; cách tự xem (mở một đường dẫn sai trên web thật; nhìn biểu tượng trên thẻ trình duyệt; app đã cài nhận icon mới sau khi cài lại hoặc sau một thời gian); việc còn lại của giao diện L (100 ảnh, logo, quyết định gỡ giao diện cũ).

## 4. Ghi chú khi làm

- 17/12: `TrangLoiTest.php` 9 test (một test có 7 mã), thêm một test trình duyệt trang 404 ở `giao-dien-l.spec.ts`. Phần Fable làm sẵn giữ nguyên.
