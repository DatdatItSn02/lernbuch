# G5 tuần 2: trang công khai cho tìm kiếm (danh sách việc)

Viết 04/12/2026. Nhánh `work/g5-tuan2`, tách từ `main` ở `6891bcb` (commit có file này nằm ngay sau). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 2: quyết định đã chốt, file và dòng cần sửa đã dò sẵn (mục 0, 1.1), luật từng phần, chữ giao diện hai tiếng (mục 1.10). Không dò lại, không tra web.

**Xong tuần này thì có gì:**

- **Trang từ** mở không cần đăng nhập, mỗi thẻ hệ thống một trang cho mỗi tiếng giao diện: từ, dạng khác, cấp, nghĩa, một câu ví dụ, vài từ cùng chủ đề, nút vào app.
- **Trang bài ngữ pháp** và **mục lục ngữ pháp** mở không cần đăng nhập. Bài được đánh dấu "hiện đủ" thì hiện cả bài; bài khác chỉ hiện phần mở đầu.
- **Sitemap, robots.txt** do máy chủ dựng; **trang chủ theo tiếng** (`/vi`, `/en`) để máy tìm kiếm thấy bản tiếng Việt.
- **Công tắc "Trang công khai"** trong quản trị, mặc định **tắt**. Tắt thì mọi trang trên trả 404 và robots không dẫn tới sitemap.
- Các trang này không mở phiên, không đặt cookie, có đầu nhớ đệm và trả 304; có giới hạn số lần gọi theo IP.

**Người dùng đã chốt 04/12 (quyết định 7 của G5):** mọi từ có trang riêng (từ, nghĩa, một câu ví dụ); bài ngữ pháp A1 hiện đủ, cấp khác chỉ hiện phần mở đầu; từng bài đổi được trong quản trị.

**Không làm tuần này:** migration (không cần, mục 0); nhớ đệm HTML ở máy chủ (lý do ở 1.2); trang chủ đề, mục lục từ điển; ghi chú, mẹo, câu ví dụ thứ hai, bảng chia động từ, hình, audio trên trang từ; tô đậm và tách câu như app (trang công khai chỉ xuống dòng theo `\n`); JSON-LD, `og:image`; đổi `access_tier` (việc của G4); tiếng giao diện thứ ba; đo tải, ZAP, Lighthouse trên web thật (để cổng G5); đăng ký Search Console (việc của người dùng); gói PHP hay npm mới (sitemap viết tay); JavaScript trên trang công khai; đọc, ghi hay cầm khoá; tự đưa lên `main`; tự bật công tắc trên web thật.

## 0. Tình trạng lúc soạn

- `main` ở `6891bcb` (G5 tuần 1 đã deploy). Cổng beta còn đợt 3 (báo cáo G3) ở `work/cong-beta`, không sửa chung file code nào.
- **Không có migration.** `grammar_lessons.is_public` (`TINYINT`, mặc định 0, chú thích "1 = hiện công khai cho SEO") đã có từ G0 và chưa chỗ nào đọc hay ghi. `access_tier` cũng chưa chỗ nào dùng: tuần này **không đụng**.
- Số liệu web thật: 11.882 thẻ (thẻ nào cũng đủ nghĩa vi, en, zh), 219 bài ngữ pháp, 620 chủ đề nhỏ. `CACHE_STORE=database`, `SESSION_DRIVER=database`, đĩa 1 GB, RAM 256 MB.
- Tiếng giao diện hiện chọn bằng cookie `ngon_ngu` (`NgonNgu::cuaRequest`), không có trong đường dẫn. Máy tìm kiếm không mang cookie nên chỉ thấy tiếng Anh. Trang công khai vì vậy có tiếng trong đường dẫn.
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Bài đã xuất bản `cacBai()` dòng 47; mục lục `danhSach()` dòng 89; một bài kèm bản dịch máy `bai($slug)` dòng 116 (theo `App::getLocale()`; khối có `mt: true` là bản chưa duyệt, `vi: true` là còn chữ Việt chưa dịch) | `app/Support/LuyenTap/NguPhap.php` |
| `matTruoc` dòng 267, `chuCap` dòng 173, `boThe` dòng 159, `cacChuDe` dòng 47, `tenTheoNgonNgu` dòng 153, `LANG`, `CAP` | `app/Support/NoiDung.php` |
| Vẽ khối ngữ pháp ở app (mẫu để viết bản Blade): cả file 271 dòng | `resources/js/app/components/KhoiNguPhap.tsx` |
| `tachTieng` dòng 62, `tieuDePhan` dòng 89, `tieuDeNho` dòng 97, `tachTenBai` dòng 110, `tenBai` dòng 119 | `resources/js/app/lib/nguPhap.ts` |
| Công tắc trong `settings`, chỉ quản trị cao nhất, có nhật ký: mẫu để chép | `app/Support/QuanTri/DangNhapWebsite.php`, `app/Filament/Pages/TrangDangNhapWebsite.php` (88 dòng), view `filament/pages/dang-nhap-website.blade.php`, test `DangNhapWebsiteTest.php` |
| Trang Blade công khai, bố cục trang vở có lề bút đỏ | `resources/views/welcome.blade.php`, `layouts/tai-khoan.blade.php` |
| Nút đổi tiếng (form POST có CSRF) | `resources/views/components/doi-ngon-ngu.blade.php` |
| Giới hạn `api` theo cấu hình: mẫu để thêm giới hạn mới | `AppServiceProvider.php` dòng 42, `config/app.php` dòng 103 |
| Đầu bảo mật cho mọi phản hồi (CSP có nonce) | `app/Http/Middleware/DauBaoMat.php` |
| Dữ liệu cỡ thật và bảng đo p95 | `tests/Feature/HieuNangHocTest.php` (`dungDuLieuLon`, `dungLuyenTapLon`, test ở dòng 174) |
| Nội dung thử: "das Brötchen" (2 câu ví dụ, có mẹo), "das Brot", "der Teig" (nháp), thẻ riêng "der Hefezopf", chủ đề đã ẩn; bài `g-A1-22` (8 khối, 2 tiêu đề h2, có bảng; bản dịch máy: 1 khối chưa duyệt, 1 đã duyệt, phần còn lại chưa dịch), 1 bài nháp | `database/seeders/NoiDungThuSeeder.php` |

## 1. Quyết định đã chốt

### 1.1 File mới, file sửa

| File | Việc |
| --- | --- |
| `app/Support/CongKhai/CongKhai.php`, `ChuNguPhap.php` | mới (1.3 đến 1.6) |
| `app/Http/Controllers/CongKhaiController.php`, `TrangChuController.php` | mới (1.2, 1.7, 1.8) |
| `routes/cong-khai.php`; `bootstrap/app.php` (`withRouting` dòng 17, nhóm middleware); `AppServiceProvider.php`; `config/app.php` | mới, sửa (1.2) |
| `routes/web.php` dòng 12; `resources/views/welcome.blade.php` (dòng 34, 36, 81); `components/doi-ngon-ngu.blade.php` | sửa (1.8) |
| `public/robots.txt` | **xoá** (thay bằng route, 1.7) |
| `resources/views/layouts/cong-khai.blade.php`, `cong-khai/tu.blade.php`, `bai.blade.php`, `ngu-phap.blade.php`, `_khoi.blade.php` | mới (1.9) |
| `lang/en.json` | chữ ở 1.10 |
| `app/Filament/Pages/TrangCongKhai.php`, `resources/views/filament/pages/cong-khai.blade.php` | mới (1.6) |
| `app/Filament/Resources/NguPhaps/NguPhapResource.php` (form dòng 73, bảng dòng 113), `app/Models/GrammarLesson.php` (dòng 34, 39) | sửa (1.6) |
| `tests/chung/ngu-phap-chu.json`, `resources/js/app/lib/nguPhap.chung.test.ts` | mới (1.5) |
| `database/seeders/NoiDungThuSeeder.php` (`run()` dòng 47), `tests/Pest.php` (`batCongKhai()`), test ở mục 3 | sửa, mới |
| `docs/huong-dan-lam-viec.md`, `docs/lo-trinh-g5.md` | sửa |

### 1.2 Nhóm route riêng, không phiên

- `bootstrap/app.php`: thêm `then:` vào `withRouting` để nạp `routes/cong-khai.php` với nhóm middleware `cong-khai`. Nhóm này **không** nằm trong `web`: không phiên, không cookie, không CSRF, không `DatNgonNgu`. Lý do: phiên lưu ở database, mỗi lượt của bot không cookie sẽ thêm một dòng `sessions`.
- Nhóm `cong-khai` gồm: `SubstituteBindings`, `throttle:cong-khai`, `cache.headers:public;max_age=3600;etag`. `DauBaoMat` là middleware chung nên vẫn chạy.
- `AppServiceProvider`: `RateLimiter::for('cong-khai', …)` theo `$request->ip()`, số lần mỗi phút lấy từ `config('app.cong_khai_moi_phut')` (thêm vào `config/app.php`, env `CONG_KHAI_MOI_PHUT`, mặc định 120).
- **Không nhớ đệm HTML ở máy chủ.** Kho nhớ đệm là database: một lượt trúng vẫn tốn một truy vấn, và 24.000 trang từ sẽ chiếm khoảng 200 MB trên đĩa 1 GB. Thay vào đó: không phiên, đầu `Cache-Control`, ETag và 304, giới hạn theo IP, và mức p95 ở mục 3 dòng 11.
- Để ETag ổn định, HTML của trang công khai không được chứa nonce, mã CSRF hay giờ hiện tại. Vì vậy layout **không dùng `@vite`**: viết `<link rel="stylesheet" href="{{ Vite::asset('resources/css/app.css') }}">`. Trang không có thẻ `<script>` nào. Trong Pest (`withoutVite()`) `Vite::asset` trả chuỗi rỗng: test không kiểm `href` này.
- Controller đặt tiếng bằng `App::setLocale($tieng)` ngay đầu mỗi hàm (trước khi gọi `NguPhap`, `NoiDung`, `__()`).
- Mọi hàm của `CongKhaiController` trừ `robots` mở đầu bằng `abort_unless(CongKhai::bat(), 404)`.

Route trong `routes/cong-khai.php` (`{tieng}` ràng bằng `whereIn('tieng', NgonNgu::giaoDien())`):

| Route | Hàm | Ràng buộc |
| --- | --- | --- |
| `GET robots.txt` | `robots` | |
| `GET sitemap.xml`, `GET sitemap-trang.xml` | `sitemap`, `sitemapTrang` | |
| `GET sitemap-wort-{tieng}-{so}.xml` | `sitemapTu` | `so`: `[1-9][0-9]{0,3}` |
| `GET {tieng}/wort/{khoa}` | `tu` | `khoa`: `[1-9][0-9]{0,17}(-[a-z0-9-]{1,80})?` |
| `GET {tieng}/grammatik` | `mucLuc` | |
| `GET {tieng}/grammatik/{slug}` | `bai` | `slug`: `[A-Za-z0-9-]{1,160}` |

Đoạn đường dẫn dùng chữ Đức (`wort`, `grammatik`) để một dạng dùng cho mọi tiếng giao diện.

### 1.3 Công tắc và thẻ được công khai (`CongKhai`)

- `TEN = 'he_thong.cong_khai'`. `bat()`: giá trị trong `settings`; chưa có dòng thì `false` (không đọc env). `luu(bool, User)`, `lanSuaCuoi()`: chép cách làm của `DangNhapWebsite` (chỉ `Role::CAO_NHAT`, nhật ký `setting.update`).
- `cacThe(): Builder`, thẻ được có trang công khai. Đủ cả năm điều kiện:
  1. `cards.lang = NoiDung::LANG`, `status = 'published'`, `deleted_at` NULL;
  2. `owner_user_id` NULL (thẻ tự viết không bao giờ công khai);
  3. `source_id` NULL, hoặc nguồn có `commercial_use` là `allowed` hay `licensed` (nối trái `content_sources as ns`);
  4. `topic_id` NULL, hoặc chủ đề đang xuất bản và chưa xoá (nối trái `topics as cd`);
  5. mọi loại thẻ (`collection`) đều được.
- `khoaThe(int $id, string $front): string`: `"<id>-<slug>"` với slug là `Str::slug($front, '-', 'de')` cắt còn 60 ký tự, bỏ gạch ở cuối; slug rỗng thì chỉ `"<id>"`. Ví dụ `12-das-broetchen`.
- `duongThe($tieng, $id, $front)`, `duongBai($tieng, $slug)`, `duongMucLuc($tieng)`, `duongChu($tieng)` (trang chủ theo tiếng): trả URL đầy đủ bằng `url()`.

### 1.4 Trang từ (`CongKhai::the(int $id, string $tieng): ?array`)

- Trả `null` (controller đổi thành 404) khi thẻ không thuộc `cacThe()`, hoặc thẻ **không có nghĩa ở tiếng của trang**.
- `{khoa}` khác `khoaThe(id, front)` thì 301 về đường đúng (cùng tiếng).
- Dữ liệu đưa ra, và chỉ chừng này:

| Khoá | Lấy từ |
| --- | --- |
| `front`, `article`, `word` | `NoiDung::matTruoc` |
| `forms` | `cards.forms`; rỗng hoặc `–` thì null |
| `level` | `NoiDung::chuCap` |
| `collection` | `NoiDung::boThe(...)['name']` |
| `topic` | tên chủ đề theo tiếng (`tenTheoNgonNgu`), hoặc null |
| `meanings` | mọi nghĩa của thẻ, nghĩa ở tiếng của trang đứng đầu, rồi theo thứ tự vi, en, zh |
| `example` | câu ví dụ có `sort` nhỏ nhất mà nguồn được phép (luật như điều kiện 3); `translation` là bản ở tiếng của trang, không có thì null |
| `neighbors` | tối đa 8 thẻ cùng chủ đề thuộc `cacThe()` **và có nghĩa ở tiếng của trang**: 4 thẻ có id nhỏ hơn gần nhất, 4 thẻ có id lớn hơn gần nhất; mỗi thẻ `front`, `url` |
| `alternates` | tiếng giao diện → URL, chỉ những tiếng thẻ có nghĩa |
| `updated_at` | `cards.updated_at` |

- **Không đưa ra** `note`, `tip`, `extra`, `cloze`, `lektion`, `source_topic`, `image`, câu ví dụ khác, bảng chia động từ. Không được lấy các cột đó rồi bỏ ở view: truy vấn chỉ chọn cột cần dùng.

### 1.5 Trang ngữ pháp (`CongKhai::bai`, `mucLuc`, `ChuNguPhap`)

- `CongKhai::cacBai(): Builder`: `NguPhap::cacBai()` thêm điều kiện nguồn được phép (luật như điều kiện 3 của 1.3). Trang bài, mục lục, sitemap và số liệu quản trị đều đi qua hàm này.
- `CongKhai::bai(string $slug, string $tieng): ?array`: bài không thuộc `cacBai()` thì null. Đọc `is_public`, `updated_at` bằng một truy vấn nhỏ, rồi gọi `NguPhap::bai($slug)`.
- `is_public = 1`: hiện đủ mọi khối. `is_public = 0`: chỉ hiện `moDau($khoi)`, và **cắt trước khi đưa cho view** (phần còn lại không được có trong HTML).
- `moDau(array $khoi): array{0: list, 1: int}`: các khối đứng trước tiêu đề `h2` thứ hai, nhiều nhất 10 khối. Bài không có `h2` thứ hai thì lấy nửa đầu (làm tròn xuống, ít nhất 1 khối), nhiều nhất 10 khối. Số thứ hai là số tiêu đề `h2` nằm trong phần bị cắt. Với `g-A1-22`: 5 khối, còn 1 phần.
- Nhãn "Bản dịch máy, chưa duyệt." hiện một lần ở đầu bài khi **một khối đang hiện** có `mt: true` (tính sau khi cắt). Khối có `vi: true` vẽ với `lang="vi"`.
- Chỗ dùng `prev`, `next`, `chapter`, `level`, tên bài: lấy từ kết quả `NguPhap::bai`. `sets`, `topics` không đưa ra.
- `CongKhai::mucLuc($tieng)`: từ `NguPhap::danhSach()`, chỉ giữ bài thuộc `cacBai()`; nhóm theo cấp rồi theo chương; bài không thuộc chương vào nhóm cuối "Chuyên đề và tra cứu". Mỗi bài: tên, cấp, URL. Không đưa `exercises`.
- `ChuNguPhap` (lớp `final`, hàm tĩnh) là bản PHP của bốn hàm ở `lib/nguPhap.ts`: `tachTieng`, `tieuDePhan`, `tieuDeNho`, `tenBai` (kèm `tachTenBai`). Cùng thứ tự phép tính, cùng biểu thức chính quy (PCRE cần cờ `u`).
- **Bảng ca dùng chung** `tests/chung/ngu-phap-chu.json`: `{"tachTieng": [{"vao", "ra"}], "tieuDePhan": […], "tieuDeNho": […], "tenBai": […]}`. Ít nhất các ca: chuỗi một tiếng; ba dòng EN, 中, VI; một dòng chữ Hán xen Latin; chuỗi rỗng; tiêu đề có "– S. 12"; tiêu đề có "(→ …)"; tiêu đề nhỏ có "(A1)" ở cuối và ở giữa; tên bài có `title_de`; chỉ có `title_local`; `title` dạng "Đức  ·  Việt"; `title` không có dấu chia. Giá trị `ra` lấy từ bản TypeScript (bản gốc). `nguPhap.chung.test.ts` chạy bảng với bản TS, `ChuNguPhapTest` chạy bảng với bản PHP.
- Chọn tiếng cho chuỗi nhiều tiếng (khối có `L`, hoặc `tachTieng` trả nhiều tiếng): tiếng của trang, không có thì en, rồi vi, rồi zh; phần tử mang `lang` đúng tiếng được chọn.

### 1.6 Quản trị

- `GrammarLesson`: thêm `is_public` vào `$fillable`, cast `boolean`.
- `NguPhapResource`: trong `Section 'Bài'` thêm `Toggle::make('is_public')` nhãn "Hiện đủ bài ở trang công khai", dòng giải thích "Tắt thì người chưa đăng nhập chỉ thấy phần mở đầu."; bảng thêm `IconColumn` "Công khai đủ" và `TernaryFilter`.
- `TrangCongKhai` (chép khung `TrangDangNhapWebsite`): slug `trang-cong-khai`, tên "Trang công khai", nhóm "Hệ thống", `navigationSort` 34, chỉ `Role::CAO_NHAT`. Hai nút, đều hỏi lại:
  - `doi`: bật hoặc tắt. Lời hỏi lúc bật: "Máy tìm kiếm sẽ thấy trang từ và trang ngữ pháp. Đã vào kết quả tìm kiếm thì gỡ ra mất nhiều tuần."
  - `moA1`: "Mở đủ các bài A1". Gọi `CongKhai::moA1(User): int`: đặt `is_public = 1`, `updated_at`, `updated_by` cho mọi bài `level = 1` đang `is_public = 0`; ghi một dòng `NhatKy::ghi('cong_khai.mo_a1', null, [], ['so_bai' => n])`; báo số bài đã mở.
- View của trang (bảng HTML có `caption`, `th scope` như `thong-ke-ai.blade.php`): đang bật hay tắt, lần đổi cuối; số trang từ theo từng tiếng; số bài hiện đủ trên tổng số bài; đường dẫn `sitemap.xml`; câu "Địa chỉ trong sitemap lấy theo tên miền đang dùng. Đổi tên miền thì cần chuyển hướng từ tên miền cũ." Số liệu từ `CongKhai::dem()`.

### 1.7 Sitemap và robots

- XML ghép chuỗi trong controller (không dùng view Blade), `Content-Type: application/xml; charset=UTF-8`, mọi URL qua `htmlspecialchars(…, ENT_XML1)`.
- `sitemap.xml` là chỉ mục: `sitemap-trang.xml` và các `sitemap-wort-<tiếng>-<số>.xml`. Số file của một tiếng = `ceil(số thẻ có nghĩa ở tiếng đó / 2000)`; 0 thẻ thì không có file nào.
- `sitemap-wort-{tieng}-{so}.xml`: `cacThe()` nối `card_translations` của tiếng đó, xếp theo `cards.id`, trang `so`, mỗi trang `CongKhai::SITEMAP_MOI_FILE = 2000` thẻ; chỉ lấy `id`, `front`, `updated_at`. `so` vượt số file thì 404. Mỗi mục: `<loc>` và `<lastmod>` (`Y-m-d` theo UTC).
- `sitemap-trang.xml`: trang chủ theo tiếng, mục lục ngữ pháp và mọi bài trong mục lục, cho từng tiếng giao diện.
- `robots`: luôn trả 200, `text/plain`. Nội dung như file cũ (`User-agent: *`, `Disallow: /admin`, `/api`, `/app`); khi công tắc bật thêm dòng `Sitemap: <url('/sitemap.xml')>`. **Xoá `public/robots.txt`** (máy chủ web phát file tĩnh trước PHP nên file còn thì route không chạy).

### 1.8 Trang chủ theo tiếng

- `routes/web.php` dòng 12: thay `Route::view` bằng `TrangChuController`: `GET /` (tên `home`, như cũ) và `GET /{tieng}` (tên `home.tieng`, `whereIn` như 1.2). Hai route ở trong nhóm `web` như hiện nay.
- `/{tieng}`: đặt `App::setLocale($tieng)` rồi vẽ `welcome`. Nếu người xem không phải người học đã đăng nhập thật (`KhachXemThu::la` hoặc chưa đăng nhập) thì gắn `NgonNgu::cookie($tieng)` vào phản hồi, để trang đăng ký và app mở đúng tiếng. Người đã đăng nhập thật: không đổi cookie, không đổi `ui_locale`.
- `welcome.blade.php`: `canonical` và `og:url` là URL đang mở (`/` hoặc `/{tieng}`); thêm `<link rel="alternate" hreflang>` cho từng tiếng (`/vi`, `/en`) và `x-default` trỏ `/`. Khi `CongKhai::bat()`: thêm một link "Xem ngữ pháp tiếng Đức" tới mục lục ở tiếng đang hiện, đặt trong thẻ `<p>` ngoài danh sách năm điểm (`trang-chu.spec.ts` đếm `main li` là 5).
- `<x-doi-ngon-ngu>` nhận thêm thuộc tính tuỳ chọn `duong` (mảng tiếng → URL). Có `duong` thì vẽ thẻ `<a>` (cùng lớp, `aria-current`, `lang`, `hreflang`) thay cho form POST. Trang `/{tieng}` và mọi trang công khai dùng dạng link; trang `/` và các trang tài khoản giữ form.

### 1.9 Giao diện (Blade, theo `DESIGN.md`)

- `layouts/cong-khai.blade.php`: `<html lang>` theo tiếng của trang; `title`, `meta description`, `canonical`, `hreflang` cho từng URL trong `alternates` và `x-default` (bản en nếu có, không thì bản đầu tiên), `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:locale`; link CSS như 1.2. Đầu trang: "Lernbuch" dẫn về `duongChu($tieng)`, link "Ngữ pháp tiếng Đức", nút "Học miễn phí với Lernbuch" dẫn về `duongChu($tieng)` (trang chủ đã lo đúng nút theo trạng thái đăng nhập và trần đăng ký). Cuối trang: `<x-doi-ngon-ngu :duong>`, link Điều khoản, Quyền riêng tư. Bố cục trang vở có lề bút đỏ như `welcome`; chỉ dùng lớp và token đang có.
- `tu.blade.php`: `h1 lang="de"` là `front`; dòng phụ "loại thẻ · cấp · chủ đề"; Dạng khác; Nghĩa (mỗi nghĩa một dòng có `lang`, chữ Hán thêm lớp `font-zh`); Câu ví dụ (`lang="de"`, bản dịch bên dưới); câu mời vào app và nút; Từ cùng chủ đề (danh sách link).
- `bai.blade.php`: đường dẫn ngược về mục lục; tên bài (dòng chính có `lang="de"` khi `duc`), dòng phụ, cấp, chương; nhãn bản dịch máy nếu có; các khối qua `_khoi.blade.php`; bài chỉ hiện phần mở đầu thì thêm câu "Đây là phần mở đầu…" và nút vào app; Bài trước, Bài sau, Mọi bài ngữ pháp.
- `_khoi.blade.php`: vẽ đủ 12 loại khối như `KhoiNguPhap.tsx` (gom `li` liền nhau thành một `ul`, `kv` thành một `dl`; bảng có `th scope`; hộp Mẹo, Nhắc lại, Lưu ý). Khác app ba điểm: không tô đậm, không tách câu (chỉ tách dòng theo `\n`), không có nút Hỏi AI. Tiêu đề `h2` qua `tieuDePhan`, `h3` qua `tieuDeNho`.
- **Mọi chữ từ database in bằng `{{ }}`. Không dùng `{!! !!}` ở bất kỳ view công khai nào.**
- `title` và `description` theo 1.10; `description` cắt còn 160 ký tự.

### 1.10 Chữ giao diện

Viết trong Blade bằng `__('<chữ Việt>')`, bản Anh thêm vào `lang/en.json`:

| Tiếng Việt (khoá) | English |
| --- | --- |
| `:tu: nghĩa tiếng Việt, câu ví dụ` | `:tu: meaning in English, example sentence` |
| `:tu nghĩa là “:nghia”. Xem câu ví dụ và học từ này bằng thẻ ôn theo lịch trên Lernbuch.` | `:tu means “:nghia”. See an example sentence and learn it with spaced-repetition flashcards on Lernbuch.` |
| `Nghĩa` | `Meaning` |
| `Dạng khác` | `Other forms` |
| `Câu ví dụ` | `Example sentence` |
| `Cấp :cap` | `Level :cap` |
| `Chủ đề: :ten` | `Topic: :ten` |
| `Từ cùng chủ đề` | `Words in the same topic` |
| `Học từ này trong app: nghe phát âm, lật thẻ, ôn theo lịch.` | `Learn this word in the app: hear it, flip the card, review on schedule.` |
| `Học miễn phí với Lernbuch` | `Learn free with Lernbuch` |
| `Ngữ pháp tiếng Đức` | `German grammar` |
| `Xem ngữ pháp tiếng Đức` | `Browse German grammar` |
| `:ten · Ngữ pháp tiếng Đức :cap` | `:ten · German grammar :cap` |
| `:ten · Ngữ pháp tiếng Đức` | `:ten · German grammar` |
| `Bài ngữ pháp tiếng Đức: :ten. Có ví dụ và bài tập trên Lernbuch.` | `German grammar lesson: :ten. With examples and exercises on Lernbuch.` |
| `Ngữ pháp tiếng Đức từ A1 đến B2, có ví dụ cho từng bài.` | `German grammar from A1 to B2, with examples for every lesson.` |
| `Chuyên đề và tra cứu` | `Special topics and reference` |
| `Bản dịch máy, chưa duyệt.` | `Machine translation, not yet reviewed.` |
| `Đây là phần mở đầu. Bài còn :n phần nữa trong app.` | `This is the opening part. The lesson has :n more sections in the app.` |
| `Đây là phần mở đầu của bài.` (khi `n` là 0) | `This is the opening part of the lesson.` |
| `Đọc cả bài và làm bài tập trong app` | `Read the full lesson and do the exercises in the app` |
| `Bài trước`, `Bài sau`, `Mọi bài ngữ pháp` | `Previous lesson`, `Next lesson`, `All grammar lessons` |
| `Mẹo`, `Nhắc lại`, `Lưu ý` | `Tip`, `Recap`, `Note` |

Chữ của trang quản trị chỉ có tiếng Việt, đã ghi ở 1.6.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: nền, trang từ, sitemap

- [x] 1.2: nhóm route, giới hạn `cong-khai`, `config/app.php`. 1.3: `CongKhai` (công tắc, `cacThe`, `khoaThe`, các hàm đường dẫn).
- [x] 1.4: `CongKhai::the`, `CongKhaiController::tu`, layout, `tu.blade.php`, chữ ở 1.10.
- [x] 1.7: sitemap, robots, xoá `public/robots.txt`, sửa test robots ở `TrangChuTest` dòng 92. 1.8: trang chủ theo tiếng, `<x-doi-ngon-ngu :duong>`.
- [x] `batCongKhai()` trong `tests/Pest.php`. Test Pest ở mục 3 (dòng 1 đến 5, 9, 10). `php -l`, đẩy, đọc CI.

### Đợt 2: ngữ pháp, quản trị

- [x] 1.5: `ChuNguPhap`, bảng ca dùng chung và hai test chạy bảng; `moDau`, `CongKhai::bai`, `mucLuc`; `bai.blade.php`, `ngu-phap.blade.php`, `_khoi.blade.php`.
- [x] 1.6: `GrammarLesson`, `NguPhapResource`, `TrangCongKhai`, `moA1`, `dem`.
- [x] Test ở mục 3 (dòng 6 đến 8). Đủ ba lệnh kiểm, đẩy, đọc CI.

### Đợt 3: kiểm

- [x] `NoiDungThuSeeder::run()`: bật công tắc (`settings`) và đặt `is_public = 1` cho `g-A1-22`, kể cả khi nội dung đã có từ lần chạy trước. Chỉ `run()` làm việc này, các hàm `tao*` không đổi.
- [x] Đo p95 (mục 3 dòng 11); `tests/e2e/g5-tuan2.spec.ts` (dòng 12); thêm `/vi/grammatik` và `/vi/grammatik/g-A1-22` vào danh sách ở `tests/e2e/bao-mat.spec.ts` dòng 48.
- [x] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính trên trang từ, trang bài, mục lục, hai cỡ màn hình; `nightly`. Không cần `dien-tap` (không migration, không lệnh dữ liệu).
- [x] `huong-dan-lam-viec.md` (bảng "Có thêm từ G5 tuần 2"; bẫy: trang công khai không `@vite`, không `{!! !!}`, không phiên), `lo-trinh-g5.md`, ghi chú mục 5.

## 3. Tự kiểm tuần 2 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Công tắc tắt (mặc định): trang từ, trang bài, mục lục, ba loại sitemap đều 404; robots vẫn 200, không có dòng `Sitemap`. Bật: đều 200, robots có dòng `Sitemap`, vẫn chặn `/admin`, `/api`, `/app` | `CongKhaiNenTest` (mới), `TrangChuTest` |
| 2 | Trang từ hai tiếng: có từ, dạng khác, cấp, nghĩa (tiếng của trang đứng đầu), câu ví dụ đầu và bản dịch, từ cùng chủ đề; `title`, `description`, `canonical`, `hreflang` đúng. Sai slug thì 301 về đường đúng; thẻ không có nghĩa ở tiếng đó thì 404 và không có trong `hreflang` của tiếng kia | `CongKhaiTuTest` (mới) |
| 3 | **Không lộ:** HTML trang "das Brötchen" không có mẹo ("Số nhiều giống số ít") và câu ví dụ thứ hai ("Die Brötchen sind frisch."). 404 và không có trong từ cùng chủ đề, sitemap: thẻ nháp, thẻ đã xoá, thẻ tự viết, thẻ thuộc chủ đề đã ẩn, thẻ có nguồn `unknown` hay `forbidden`. Câu ví dụ có nguồn không được phép thì không hiện | `CongKhaiTuTest` |
| 4 | Thẻ có `front` là `<script>alert(1)</script>` và nghĩa có `"><img>`: HTML chứa bản đã thoát, không có thẻ `<script>` hay `<img>` nào | `CongKhaiTuTest` |
| 5 | Không phiên: phản hồi trang từ, trang bài, sitemap không có đầu `Set-Cookie`; có `Cache-Control` `public`, `max-age=3600` và `ETag`; gửi lại `If-None-Match` thì 304; đủ đầu bảo mật, CSP không có `unsafe-inline` ở `script-src`; HTML không có thẻ `<script>`. Quá `app.cong_khai_moi_phut` (đặt 3 trong test) thì 429 | `CongKhaiNenTest` |
| 6 | `ChuNguPhap` khớp bản TS trên bảng ca dùng chung; `moDau`: bài có hai `h2`, bài không có `h2`, bài một khối, bài 30 khối trước `h2` thứ hai (cắt còn 10), số phần còn lại đúng | `ChuNguPhapTest` (mới), `lib/nguPhap.chung.test.ts` (mới) |
| 7 | Trang bài: `is_public = 1` hiện đủ, có bảng (`th scope`), hộp Nhắc lại. `is_public = 0`: HTML **không có** "Nominativ", "giống trung", câu nhắc lại, ở cả hai tiếng; có câu "còn 1 phần" và nút vào app. Bản en: có nhãn bản dịch máy khi khối đang hiện có `mt`, không có nhãn khi khối `mt` nằm trong phần bị cắt; khối chưa dịch có `lang="vi"`. Bài nháp, bài đã xoá, bài có nguồn không được phép: 404, không có trong mục lục và sitemap. Mục lục nhóm đúng theo cấp và chương | `CongKhaiNguPhapTest` (mới) |
| 8 | Quản trị: chỉ quản trị cao nhất thấy và bấm được trang "Trang công khai" (vai trò khác 403); bật, tắt ghi `settings` và nhật ký; "Mở đủ các bài A1" chỉ đổi bài `level = 1`, báo đúng số bài, bấm lần hai báo 0; `Toggle` ở form bài lưu được `is_public`; số liệu trên trang đúng | `CongKhaiQuanTriTest` (mới) |
| 9 | Sitemap: chỉ mục liệt kê đúng số file (test chèn thẳng 2.001 thẻ và nghĩa vào database bằng `insert` theo lô để có 2 file vi); file 1 có 2.000 URL, file 2 có phần còn lại; mỗi URL lấy mẫu trong sitemap mở ra 200; thẻ chỉ có nghĩa vi không có trong file en; `so` vượt số file thì 404; XML đọc được bằng `simplexml_load_string`; `front` có `&` được thoát | `CongKhaiSitemapTest` (mới) |
| 10 | Trang chủ theo tiếng: `/vi`, `/en` đúng tiếng dù cookie khác; người chưa đăng nhập nhận cookie `ngon_ngu` đúng tiếng, người học đã đăng nhập thì không đổi cookie và `ui_locale`; `canonical`, `hreflang`, `x-default` đúng ở `/`, `/vi`, `/en`; `/vi` vẽ link đổi tiếng thay cho form; `/xx` thì 404; link "Xem ngữ pháp" chỉ có khi công tắc bật | `TrangChuTest` |
| 11 | Dữ liệu cỡ thật (thêm vào test ở `HieuNangHocTest` dòng 174, đặt `app.cong_khai_moi_phut` 100.000): `GET /vi/wort/{khoa}`, `GET /vi/grammatik/{slug}`, `GET /vi/grammatik` p95 dưới 200 ms (vào chung bảng `$ketQua`); `GET /sitemap-wort-vi-1.xml` (2.000 thẻ) p95 dưới 400 ms (kiểm riêng, vẫn in vào bảng). Đường của thẻ lấy bằng `CongKhai::duongThe` (chỉ có id thì bị 301) | `HieuNangHocTest` |
| 12 | Trình duyệt (không đăng nhập, hai cỡ màn hình): đọc `/sitemap.xml`, tìm URL của "das Brot" trong file từ rồi mở; mở mục lục, vào `g-A1-22` (hiện đủ, có bảng) và một bài chỉ hiện phần mở đầu; đổi tiếng bằng link ở cuối trang; nút vào app dẫn tới `/vi`. Ba trang đạt axe WCAG 2.2 AA, không tràn ngang, không lỗi console, không vi phạm CSP, không cookie nào được đặt (`context.cookies()` rỗng, kiểm trước khi bấm nút vào app); `chupDu` ba trang; các spec đang có đạt | `tests/e2e/g5-tuan2.spec.ts` (mới), `bao-mat.spec.ts` |

## 4. Xong tuần 2 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `nightly` đạt; Impeccable 0 lỗi chính.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g5-tuan2`.
4. Báo người dùng tối đa 8 dòng: mười hai mục tự kiểm kèm số test và bảng p95; việc lệch ở mục 5; hỏi đưa lên `main` (không có migration); nhắc rằng sau khi deploy trang công khai vẫn **tắt**, và hai việc của người dùng trong quản trị → Trang công khai: bấm "Mở đủ các bài A1", rồi bấm bật khi đã sẵn sàng (nên chờ có tên miền chính thức); việc kế tiếp theo `docs/lo-trinh-g5.md`.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- `CongKhai::cacBai()` lọc nguồn bằng truy vấn con, không join: `NguPhap::cacBai()` lọc `deleted_at` không ghi tên bảng, join `content_sources` sẽ trùng tên cột.
- Thêm `ChuNguPhap::chonTieng`, `cacDong` (chọn một thứ tiếng, tách dòng) dùng ở `_khoi.blade.php`.
- `robots.txt` có một dòng trống trước dòng `Sitemap`.
- CI: `CONG_KHAI_MOI_PHUT: 5000` cho test trình duyệt (như `API_MOI_PHUT`).
- Bài trước, bài sau chỉ hiện khi bài đó cũng công khai được.
- Mục tự kiểm 5 (đầu bảo mật của trang công khai) nằm ở `CongKhaiNenTest` thay vì `DauBaoMatTest`.
- Kết quả: php, web đạt trên d936c3a (`[anh]`); nightly đạt cả 5 database; Impeccable 0 lỗi, 0 lưu ý trên trang từ, trang bài, mục lục, hai cỡ màn hình.
