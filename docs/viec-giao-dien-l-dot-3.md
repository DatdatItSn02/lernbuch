# Giao diện L, đợt 3: Ảnh mỗi ngày (bảng, lịch, kho file, API, quản trị, trang chủ L)

Viết 11/12/2026, `main` ở `aa414ea` (đợt 1, 2 đã lên `main`, công tắc giao diện vẫn tắt). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 3. Không dò lại, không tra web, không bàn lại quyết định.

**Xong đợt này thì có gì:**

- Ba bảng mới và một kho file cho ảnh mỗi ngày; mỗi ngày một ảnh chung, bốc ngẫu nhiên trong các ảnh đang bật, tránh lặp, ghim được.
- Trang quản trị "Ảnh mỗi ngày" (danh sách, thêm, sửa, xem trước vị trí nhãn) và trang "Lịch ảnh" 15 ngày.
- API `GET /api/v1/anh-hom-nay` cho app (đợt 4 mới dùng).
- Lệnh `app:nap-anh-ngay` nạp ảnh kèm từ vựng từ một file JSON.
- Trang chủ L dùng ảnh của ngày làm ảnh nền, kèm các từ của ảnh.
- Giao diện cũ và app học không đổi gì.

**Không làm đợt này:** màn nào của app học (Hôm nay có ảnh, màn Ảnh hôm nay, lưu offline: đợt 4); kéo thả nhãn trên ảnh (đợt này nhập toạ độ bằng số, có xem trước); tìm 100 ảnh mẫu (việc riêng của Fable sau đợt này: chỉ cần lệnh nạp và dạng file ở mục 1.6); hiện nguồn, tác giả, giấy phép cho người học (người dùng đã chốt là không hiện).

## 0. Tình trạng lúc soạn

- Phiên kia không còn giữ file nào. Đầu lượt, sửa dòng của mình trong `docs/phoi-hop.md` (thêm các file ở mục 2), commit, đẩy.
- **Một migration, chỉ thêm bảng.** Không đổi bảng cũ. Chạy `dien-tap` trước khi hỏi đưa lên `main` (luật 13).
- Không có gói composer hay npm mới. Thu nhỏ ảnh bằng GD có sẵn của PHP; **máy chủ không có GD thì vẫn chạy** (mục 1.3).
- Dữ liệu thẻ trên web thật là dữ liệu mẫu, sẽ bị xoá và nạp lại: **từ trên ảnh lưu chữ của chính nó**, không lưu mã thẻ (mục 1.1).
- Fable đã để sẵn trong `tests/fixtures/anh-ngay/`: `rong-1920.jpg` (1920×1280), `rong-2400.jpg` (2400×1600), `hep-1200.jpg` (1200×800), `khong-phai-anh.jpg` (file chữ), `manifest-thu.json` (2 ảnh, đường dẫn file tại chỗ).
- Thư mục file dùng chung trên máy chủ hiện chỉ có `shared/audio` (nối vào `public/audio`) và `shared/storage`; không có `public/storage`. Đợt này thêm `shared/anh-ngay` (mục 1.3).
- File mẫu, đọc đúng các file này rồi chép khung:

| Việc | File mẫu |
| --- | --- |
| Migration tạo bảng (kiểu cột, cột audit, tên chỉ mục, chú thích bảng) | `database/migrations/2027_03_16_000001_lo_trinh.php`; thêm ba bảng vào **cuối** `database/sql/schema.sql` |
| Model (`$dateFormat = 'U'`, `GhiNhatKy`, `SoftDeletes`, xoá kèm file) | `app/Models/ListeningClip.php` |
| Resource có tải file, trần dung lượng, quyền, trạng thái | `app/Filament/Resources/BaiNghes/BaiNgheResource.php`, `Pages/LuuBaiNghe.php`, `App\Support\Nghe\BaiNghe` (`O`, trần), `App\Filament\QuyenNoiDung` |
| Repeater không qua quan hệ, tự nạp và tự lưu ở trang sửa | `app/Filament/Resources/Thes/Pages/EditThe.php` (`cau_vi_du`) |
| Trang quản trị riêng có nút và hộp hỏi lại | `app/Filament/Pages/TrangGiaoDien.php` |
| Đầu ngày theo múi giờ | `App\Support\Hoc\LapLich::dauNgay` |
| Tóm tắt thẻ cho API, chọn chữ theo tiếng | `App\Support\NoiDung` (`cacThe`, `tomTat`, `cotTomTat`, `tenTheoNgonNgu`) |
| Lệnh có `Http`, test bằng `Http::fake` | `tests/Feature/NhacHocLenhTest.php` |
| Ổ file công khai trong `public/`, thư mục dùng chung khi deploy | ổ `nghe` ở `config/filesystems.php`; `deploy/remote-deploy.sh` dòng 13 và 37; `deploy/test_remote.py` |

## 1. Quyết định đã chốt

### 1.1 Ba bảng (migration `2027_04_13_000001_anh_moi_ngay.php`)

`daily_photos` (chú thích: "Ảnh mỗi ngày: kho ảnh"):

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | bigIncrements | |
| `code` | string 40, ascii_bin, nullable, unique `uq_dphotos_code` | mã của ảnh nạp từ file; ảnh tải tay để NULL |
| `title_vi` | string 160 | |
| `title_en`, `place` | string 160, nullable | |
| `alt_vi`, `alt_en` | string 300, nullable | mô tả ảnh cho trình đọc màn hình |
| `file` | string 80, ascii_bin, nullable | tên gốc, không có đuôi cỡ và đuôi file; NULL = chưa có ảnh |
| `has_sizes` | boolean, default 0 | 1 = có đủ ba cỡ; 0 = chỉ một file gốc |
| `width`, `height` | unsignedSmallInteger, nullable | của file lớn nhất |
| `bytes` | unsignedInteger, default 0 | tổng các file |
| `focus_x`, `focus_y` | unsignedTinyInteger, default 50 | điểm giữ khi cắt, 0 đến 100 |
| `source_note` | string 500, nullable | ghi chú nguồn, chỉ quản trị thấy |
| `status` | string 10, ascii_bin, default `draft` | `draft`, `active`, `off` |
| sáu cột audit | như `path_modules` | chỉ mục `ix_dphotos_status` (`status`), `ix_dphotos_created_by`, `_updated_by`, `_deleted_by` |

`daily_photo_words` ("Ảnh mỗi ngày: từ vựng trên ảnh"): `id`; `photo_id` unsignedBigInteger; `sort` unsignedTinyInteger default 0; `front` string 120 (chữ tiếng Đức, có mạo từ); `meaning_vi` string 160; `meaning_en` string 160 nullable; `x`, `y` unsignedTinyInteger default 50 (vị trí nhãn, phần trăm của ảnh); `is_main` boolean default 0; `created_at`, `updated_at`; chỉ mục `ix_dpwords_photo` (`photo_id`, `sort`).

`daily_photo_days` ("Ảnh mỗi ngày: lịch và lịch sử"): `day` unsignedInteger **khoá chính** (số `YYYYMMDD`, nhãn lịch, không theo múi giờ); `photo_id` unsignedBigInteger; `pinned` boolean default 0; `created_at`, `updated_at`, `updated_by`; chỉ mục `ix_dpdays_photo` (`photo_id`, `day`).

Model: `DailyPhoto` (`GhiNhatKy`, `SoftDeletes`, quan hệ `tu()` hasMany `DailyPhotoWord` xếp theo `sort`), `DailyPhotoWord`. Bảng ngày dùng `DB::table`.

### 1.2 Cài đặt: `config/anh_ngay.php`

`tran_mb` 200 (tổng kho), `file_toi_da_kb` 3072, `rong_toi_thieu` 1600, `co` `[1920, 960, 480]`, `tu_toi_da` 3, `tranh_lap` 30, `xep_truoc` 14, `mui_gio_khach` `'Asia/Ho_Chi_Minh'`.

### 1.3 Kho file: `App\Support\AnhNgay\KhoAnhNgay`

- Ổ `anh-ngay` trong `config/filesystems.php`: `root` `public_path('anh-ngay')`, `url` `/anh-ngay`, công khai. `.gitignore` thêm `/public/anh-ngay/`.
- `deploy/remote-deploy.sh`: thêm `"$APP/shared/anh-ngay"` vào lệnh `mkdir -p` (dòng 13) và một dòng `ln -sfn "$APP/shared/anh-ngay" "$REL/public/anh-ngay"` ngay dưới dòng nối `public/audio`. Thêm kiểm tương ứng vào `deploy/test_remote.py` (cạnh chỗ kiểm `public/audio`). Không sửa gì khác trong script deploy.
- `nhan(DailyPhoto $anh, string $noiDung): void` (nội dung file dạng chuỗi byte):
  - `getimagesizefromstring` phải ra JPEG, không thì ném `InvalidArgumentException('Không phải ảnh JPEG.')`. Quá `file_toi_da_kb` hoặc vượt trần kho thì ném lỗi có câu tiếng Việt.
  - Tên gốc mới: `'p'.$anh->id.'-'.Str::lower(Str::random(8))`.
  - Có GD (`extension_loaded('gd')`): tạo ba file `<gốc>-1920.jpg`, `-960.jpg`, `-480.jpg` (rộng đúng cỡ, không phóng to: ảnh hẹp hơn một cỡ thì cỡ đó lấy bề rộng gốc; chất lượng 82), `has_sizes = 1`. Không có GD: ghi một file `<gốc>.jpg` nguyên bản, `has_sizes = 0`.
  - Ghi `file`, `width`, `height`, `bytes`; xoá các file của tên gốc cũ. Lỗi giữa chừng thì xoá file mới đã ghi, bản ghi không đổi.
- `url(DailyPhoto $anh, int $co): ?string` (`has_sizes` thì file theo cỡ, không thì file gốc; chưa có ảnh thì null), `xoaFile(DailyPhoto)`, `coGd(): bool`, `daDung(): int` (tổng `bytes`), `tranByte(): int`.
- Model xoá (xoá mềm) thì gọi `xoaFile`, đặt `file = null`, `status = 'off'`, và xoá các dòng lịch **từ hôm nay trở đi** của ảnh đó.
- `.github/workflows/ci.yml`: thêm `gd` vào `extensions` của job `php` và job `web` (dòng 41 và 108).

### 1.4 Lịch và gói dữ liệu: `App\Support\AnhNgay\AnhNgay`

- `ngayCua(int $luc, string $muiGio): int`: số `YYYYMMDD` của ngày chứa `$luc` theo múi giờ.
- `dungDuoc(): Builder`: ảnh `status = 'active'`, có `file`, chưa xoá.
- `cuaNgay(int $ngay): ?DailyPhoto`:
  1. Có dòng lịch và ảnh của nó còn dùng được: trả ảnh đó.
  2. Không thì bốc: trong các ảnh dùng được, bỏ những ảnh có dòng lịch ở `N` ngày trước và `N` ngày sau `$ngay`, với `N = min(tranh_lap, số ảnh dùng được − 1)`; còn lại bốc bằng `random_int`. Không có ảnh dùng được nào: trả null, không ghi dòng.
  3. Ghi bằng `upsert` theo `day` (`pinned = 0`), rồi **đọc lại dòng** và trả ảnh của dòng đó (hai yêu cầu cùng lúc ra cùng một ảnh).
- `xepTruoc(): int`: gọi `cuaNgay` cho mọi ngày từ hôm qua tới `xep_truoc` ngày sau (tính theo giờ UTC), trả số dòng mới.
- `ghim(int $ngay, int $photoId, User $nguoi)` (ảnh phải dùng được, không thì ném lỗi), `boGhim(int $ngay)` (chỉ đặt `pinned = 0`), `bocLai(int $ngay)` (chỉ ngày chưa ghim: xoá dòng rồi `cuaNgay`). Ba hàm này xoá bộ nhớ đệm.
- `goi(DailyPhoto $anh, string $tieng): array`:

```json
{ "title": "…", "place": "…|null", "alt": "…",
  "src": { "480": "/anh-ngay/….jpg", "960": "…", "1920": "…" },
  "width": 1920, "height": 1280, "focus": { "x": 62, "y": 40 },
  "words": [ { "front": "der Nebel", "meaning": "sương mù", "x": 15, "y": 70, "main": true } ] }
```

  Chữ theo tiếng: `vi` lấy cột `_vi`; tiếng khác lấy `_en`, thiếu thì `_vi`. `words` xếp theo `sort`; không từ nào `is_main` thì từ đầu là chính.
- `homNay(int $ngay, string $tieng): ?array`: `['day' => $ngay] + goi(...)`, nhớ đệm 10 phút theo khoá `anh-ngay:<ngày>:<tiếng>`. `xoaNho()`: quên các khoá của hôm qua tới 15 ngày sau, cả `vi` và `en`; gọi khi ảnh, từ hay lịch đổi (sự kiện `saved`, `deleted` của hai model, và ba hàm ở trên).
- Lệnh `app:xep-anh-ngay` (gọi `xepTruoc`, in số dòng mới); `routes/console.php`: `Schedule::command('app:xep-anh-ngay')->dailyAt('16:43')->name('xep-anh-ngay');` (thêm ở cuối).

### 1.5 API

`routes/api.php`, thêm ngay dưới dòng `hom-nay`: `Route::get('anh-hom-nay', [HocController::class, 'anhHomNay']);`

`anhHomNay`: `$ngay = AnhNgay::ngayCua(time(), múi giờ của người dùng)`; trả `{ "data": null }` khi không có ảnh, không thì `{ "data": homNay(...) }` và với mỗi từ thêm `card`: tóm tắt thẻ (như `NoiDung::tomTat`) của thẻ hệ thống mà người dùng xem được (`NoiDung::cacThe($user)`) có `front` **bằng đúng** `front` của từ, lấy thẻ `id` nhỏ nhất; không có thì `null`. Một truy vấn cho mọi từ. Tiếng: như các API khác chọn tên theo tiếng.

### 1.6 Lệnh nạp: `app:nap-anh-ngay {file=database/data/anh-ngay.json} {--bat} {--tai-lai} {--thu}`

File là mảng JSON; mỗi phần tử: `code` (bắt buộc, `[a-z0-9-]{3,40}`), `title_vi` (bắt buộc), `title_en`, `place`, `alt_vi`, `alt_en`, `url` (bắt buộc), `source_note`, `focus` `[x, y]`, `words` (tối đa `tu_toi_da`; mỗi từ `front`, `vi` bắt buộc; `en`, `x`, `y`, `main` tuỳ chọn). Mẫu: `tests/fixtures/anh-ngay/manifest-thu.json`. **Thêm từ 26/12/2026:** `status: "off"` (ảnh ngừng dùng: lệnh tắt ảnh đã có, không tạo mới, không tải), `label: [x, y]` của một từ (vật là nhân vật của ảnh, nhãn đứng cạnh nó: chỗ của mép nhãn gần vật; `x`, `y` vẫn là tâm vật), `keep: [y trên, y dưới]` (dải chứa phần chính của ảnh, chỉ test dùng); xem mục "bộ ảnh nghệ thuật" ở cuối `docs/huong-dan-lam-viec.md`.

- `url` bắt đầu bằng `http://` hoặc `https://`: tải bằng `Http::timeout(30)->retry(2, 500)`. Còn lại: đường dẫn file tính từ gốc dự án (cho test và CI).
- Theo `code`: chưa có thì tạo (`status` là `draft`, có `--bat` thì `active`); có rồi thì cập nhật chữ và **thay hết** các từ, **không** tải lại ảnh và **không** đổi `status`, trừ khi có `--tai-lai` (tải lại ảnh).
- Một ảnh hỏng (tải lỗi, không phải JPEG, thiếu trường, hẹp hơn `rong_toi_thieu`) thì bỏ qua ảnh đó, in một dòng lý do, làm tiếp; ảnh hẹp vẫn được tạo nhưng luôn là `draft`. Ảnh không có từ nào hoặc thiếu `alt_vi` cũng luôn là `draft`.
- `--thu`: chỉ kiểm file và in bảng, không ghi gì, không tải.
- Cuối cùng in: tạo mới, cập nhật, bỏ qua, dung lượng kho. Mã thoát 1 khi file không đọc được hoặc không phải mảng; ảnh lẻ hỏng thì vẫn 0.
- Tạo `database/data/anh-ngay.json` với nội dung `[]` (Fable điền sau).

### 1.7 Quản trị

`App\Filament\Resources\AnhNgays\AnhNgayResource` (model `DailyPhoto`, nhãn "ảnh mỗi ngày", nhóm `Nội dung`, `navigationSort` 11, biểu tượng `Heroicon::OutlinedPhoto`, `canAccess` là `QuyenNoiDung::sua()`).

- **Danh sách:** cột ảnh nhỏ (`KhoAnhNgay::url($r, 480)`), tiêu đề (kèm `place` ở dòng phụ), từ vựng (`front` nối bằng dấu phẩy), trạng thái (nhãn màu: Đang bật, Nháp, Đã tắt), "Hiện gần nhất" (ngày lớn nhất không sau hôm nay trong lịch, dạng `dd/mm`; chưa có thì "Chưa hiện"). Lọc theo trạng thái. Hàng loạt: "Bật" (chỉ bật ảnh đủ điều kiện, báo số ảnh bị bỏ qua), "Tắt". Dòng mô tả dưới tiêu đề trang: số ảnh đang bật, dung lượng đã dùng trên trần, và "Máy chủ không có GD: ảnh không được thu nhỏ" khi `! coGd()`. Nút đầu trang "Lịch ảnh" tới trang lịch.
- **Form:**
  - Ảnh: `FileUpload` một file JPEG, tối đa `file_toi_da_kb`; lưu xong thì đưa nội dung cho `KhoAnhNgay::nhan` và xoá file tạm (làm ở trang tạo và trang sửa như `LuuBaiNghe`). Bắt buộc khi tạo.
  - `title_vi` (bắt buộc), `title_en`, `place`, `alt_vi`, `alt_en`, `focus_x`, `focus_y` (số nguyên 0 đến 100), `source_note` (nhãn "Ghi chú nguồn (chỉ quản trị thấy)").
  - Từ vựng: Repeater `tu` theo kiểu `cau_vi_du`, tối đa `tu_toi_da`, kéo xếp được; mỗi dòng `front` (bắt buộc), `meaning_vi` (bắt buộc), `meaning_en`, `x`, `y` (0 đến 100, mặc định 50), `is_main` (công tắc). Lưu: thay hết các dòng theo thứ tự; nhiều dòng `is_main` thì giữ dòng đầu.
  - Xem trước (chỉ ở trang sửa, khi đã có ảnh): view `filament/anh-ngay/xem-truoc.blade.php` nhận trạng thái form đang gõ; ảnh hiện theo đúng tỉ lệ gốc, mỗi từ một chấm tròn có số thứ tự đặt tại `x`, `y`, một vòng tròn tại điểm giữ; `aria-hidden`. Các ô toạ độ `live(onBlur: true)` để xem trước cập nhật.
  - `status`: chọn Nháp, Đang bật, Đã tắt. **Đang bật đòi:** có ảnh rộng từ `rong_toi_thieu`, có `alt_vi`, có ít nhất một từ; thiếu thì báo lỗi ở ô trạng thái, nêu rõ thiếu gì.
- **Trang lịch** `LichAnhNgay` (trang của resource, đường `lich`): 15 dòng từ hôm nay (theo `mui_gio_khach`) tới 14 ngày sau, mỗi dòng: ngày (thứ, `dd/mm`), ảnh nhỏ, tiêu đề, nhãn "Ghim" nếu có. Mở trang thì gọi `xepTruoc()`. Mỗi dòng ba nút: "Đổi ảnh" (hộp chọn có tìm trong các ảnh dùng được; lưu là `ghim`), "Bỏ ghim" (chỉ dòng đang ghim), "Bốc lại" (chỉ dòng chưa ghim, có hỏi lại). Kho chưa có ảnh dùng được: một câu "Chưa có ảnh nào đang bật." thay cho bảng.

Chữ quản trị viết tiếng Việt thẳng trong PHP.

### 1.8 Trang chủ L

`resources/views/trang-chu-l.blade.php`, trong khối `@php`: `$anhNgay = AnhNgay::homNay(AnhNgay::ngayCua(time(), config('anh_ngay.mui_gio_khach')), app()->getLocale() === 'vi' ? 'vi' : 'en');`

- Có `$anhNgay`: ảnh nền là ảnh của ngày: `src` cỡ 1920, `srcset` ba cỡ (`480w`, `960w`, `1920w`), `sizes="100vw"`, `alt=""`, `style="object-position: X% Y%"` theo `focus`; lớp phủ như đang có. Không có: giữ nguyên cách cũ (`public/anh/trang-chu-l.jpg` nếu có, không thì nền trơn).
- Có `$anhNgay`: ngay **trên** `h1` thêm

```blade
<p class="text-label text-on-box">{{ __('Ảnh hôm nay') }}: {{ $anhNgay['title'] }}</p>
<ul data-tu-anh class="mt-3 mb-6 flex flex-wrap gap-2">
    @foreach ($anhNgay['words'] as $tu)
        <li class="rounded-pill bg-paper px-3 py-1.5 text-label text-ink"><b lang="de" class="font-semibold">{{ $tu['front'] }}</b> {{ $tu['meaning'] }}</li>
    @endforeach
</ul>
```

- Thêm vào `lang/en.json`: "Ảnh hôm nay" → "Today's photo".
- Nhãn từ **không** đặt theo toạ độ ở trang chủ (ảnh bị cắt khác nhau theo bề rộng màn hình); toạ độ dùng ở app học, đợt 4.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

Đầu lượt: `git fetch -q origin && git rebase origin/main`; sửa `docs/phoi-hop.md` (giữ: mọi file mới ở dưới, và `routes/api.php`, `routes/console.php`, `config/filesystems.php`, `database/sql/schema.sql`, `deploy/remote-deploy.sh`, `deploy/test_remote.py`, `.github/workflows/ci.yml`, `.github/scripts/web-checks.sh`, `HocController.php`, `trang-chu-l.blade.php`, `tests/e2e/quan-tri.spec.ts`); đẩy.

### Đợt đẩy 1: dữ liệu, kho file, lịch

- [x] 1. Migration, `schema.sql`, hai model, `config/anh_ngay.php`, ổ `anh-ngay`, `.gitignore`, `gd` trong `ci.yml`.
- [x] 2. `KhoAnhNgay`, `AnhNgay`, lệnh `app:xep-anh-ngay`, dòng lịch trong `routes/console.php`.
- [x] 3. `tests/Feature/AnhNgayKhoTest.php`, `AnhNgayLichTest.php` (mục 3). Đẩy, đọc CI.

### Đợt đẩy 2: lệnh nạp, API, trang chủ

- [x] 4. Lệnh `app:nap-anh-ngay`, `database/data/anh-ngay.json`.
- [x] 5. API `anh-hom-nay`.
- [x] 6. Trang chủ L (mục 1.8), `lang/en.json`.
- [x] 7. `AnhNgayNapTest.php`, `AnhNgayApiTest.php`, thêm vào `TrangChuLTest.php` (mục 3). Đẩy, đọc CI.

### Đợt đẩy 3: quản trị, deploy, tài liệu

- [x] 8. `AnhNgayResource` (ba trang: danh sách, tạo, sửa), view xem trước, trang `LichAnhNgay`.
- [x] 9. `deploy/remote-deploy.sh`, `deploy/test_remote.py`.
- [x] 10. `tests/Feature/AnhNgayQuanTriTest.php`; `.github/scripts/web-checks.sh`: sau bước tạo database thêm `php artisan app:nap-anh-ngay tests/fixtures/anh-ngay/manifest-thu.json --bat`; `tests/e2e/quan-tri.spec.ts`: thêm ba trang (`/admin/anh-ngays`, `/admin/anh-ngays/create`, `/admin/anh-ngays/lich`); `tests/e2e/giao-dien-l.spec.ts`: test trang chủ L có ảnh của ngày (mục 3).
- [x] 11. Tài liệu: bảng "**Có thêm từ đợt 3 của giao diện L**" trong `docs/huong-dan-lam-viec.md` (bốn dòng: bảng và model; `KhoAnhNgay` và thư mục dùng chung; `AnhNgay` và hai lệnh; quản trị), bảng đợt trong `docs/viec-giao-dien-l.md`, `docs/phoi-hop.md`, một dòng trong `docs/nhap-noi-dung.md` về `app:nap-anh-ngay`.
- [x] 12. Đẩy với `[anh]`; chạy `dien-tap` trên nhánh, đọc báo cáo.

## 3. Test

Mọi test có file dùng `Storage::fake('anh-ngay')`. Thiếu GD thì các test về ba cỡ `markTestSkipped`, test đường không có GD vẫn chạy (cho `KhoAnhNgay` một cách ép `coGd()` trả `false` trong test).

**`AnhNgayKhoTest`:** JPEG 2400 rộng ra ba file đúng bề rộng 1920, 960, 480, `has_sizes = 1`, `bytes` bằng tổng; ảnh 1200 rộng: cỡ 1920 giữ 1200; không GD: một file, `url` ba cỡ trả cùng một đường; file chữ: ném lỗi, không file nào được ghi, bản ghi không đổi; quá cỡ và vượt trần kho: ném lỗi; `nhan` lần hai xoá file cũ; xoá ảnh: file mất, `status = off`, dòng lịch từ hôm nay mất, dòng lịch hôm qua còn.

**`AnhNgayLichTest`:** `ngayCua` ở hai múi giờ quanh nửa đêm (cùng một `$luc` ra hai ngày khác nhau); kho rỗng: `cuaNgay` null, không dòng nào; một ảnh: ngày nào cũng ảnh đó; 5 ảnh, xếp 10 ngày liên tiếp: không ảnh nào lặp trong 4 ngày kề nhau; gọi `cuaNgay` hai lần cùng ngày ra cùng ảnh; ảnh của một ngày bị tắt hoặc xoá: bốc ảnh khác và dòng được thay; ghim: `cuaNgay` trả ảnh ghim, `xepTruoc` không đè; ghim ảnh nháp: ném lỗi; `boGhim` giữ ảnh; `bocLai` không đụng dòng đang ghim; `xepTruoc` chạy hai lần: lần hai trả 0; `homNay` sau khi sửa tiêu đề ảnh trả tiêu đề mới (bộ nhớ đệm đã xoá); `goi`: tiếng `en` thiếu `_en` thì lấy `_vi`, không từ nào chính thì từ đầu là chính.

**`AnhNgayNapTest`:** nạp `manifest-thu.json`: 2 ảnh `draft`, 3 và 1 từ, đúng `focus`, đúng từ chính; `--bat`: `active`; chạy lại: không tạo thêm, không tải lại (đếm bằng `Http::fake` với URL `https://`), chữ sửa trong file được cập nhật, `status` giữ nguyên; `--tai-lai`: tên file đổi; URL trả 404 hoặc file chữ: bỏ qua ảnh đó, ảnh kia vẫn vào, mã thoát 0; thiếu `code` hoặc `title_vi`, quá 3 từ: bỏ qua, có dòng lý do; ảnh hẹp hoặc không có từ với `--bat`: vẫn `draft`; file không tồn tại hoặc không phải mảng: mã thoát 1; `--thu`: không ghi gì.

**`AnhNgayApiTest`:** chưa đăng nhập: 401; kho rỗng: `data` null; có ảnh: đủ các khoá ở mục 1.4 và `day`; người dùng múi giờ `Pacific/Kiritimati` và `Pacific/Pago_Pago` ở cùng một lúc nhận `day` khác nhau; từ `das Brötchen` (có trong dữ liệu thử) có `card` khác null, từ không có thẻ thì `card` null; thẻ nháp trùng `front` không được nối; giao diện tiếng Anh nhận `meaning` tiếng Anh.

**`TrangChuLTest`, thêm:** có ảnh của ngày: một `<img` có `srcset` ba cỡ và `object-position`, có `data-tu-anh` với đủ các từ, chữ tiếng Đức mang `lang="de"`; `/en`: nghĩa tiếng Anh; không có ảnh của ngày: như cũ (test cũ không sửa); giao diện cũ: không có `data-tu-anh` dù kho có ảnh.

**`AnhNgayQuanTriTest`:** người có quyền sửa nội dung mở được ba trang, vai trò khác 403; tạo ảnh (file `rong-1920.jpg`, 2 từ) rồi bật: lưu được, file có trên ổ, 2 dòng từ; bật khi thiếu `alt_vi`, thiếu từ, hoặc ảnh `hep-1200.jpg`: lỗi ở ô trạng thái, ảnh giữ trạng thái cũ; tải file chữ: lỗi, không tạo bản ghi; sửa: đổi thứ tự từ và toạ độ được lưu, hai dòng cùng `is_main` thì giữ dòng đầu; hàng loạt "Bật" bỏ qua ảnh thiếu điều kiện và báo số; trang lịch: 15 dòng, "Đổi ảnh" ghim đúng ngày, "Bỏ ghim", "Bốc lại"; kho rỗng: có câu "Chưa có ảnh nào đang bật."; xoá ảnh: file mất.

**Trình duyệt:** ba trang quản trị qua `quan-tri.spec.ts` (axe sáng, tối). `giao-dien-l.spec.ts`: trang chủ L có ảnh nền đã tải xong (`naturalWidth > 0`), có danh sách `data-tu-anh`, axe, không tràn ngang ở 320px; ảnh `l-trang-chu-sang` chụp lại.

## 4. Xong đợt 3 khi

1. Mọi ô ở mục 2 đã tích.
2. CI: php và web đạt trên commit code cuối; `python3 deploy/test_remote.py` đạt; diễn tập đạt; không test cũ nào bị sửa.
3. Chỉ đẩy `work/giao-dien-l`.
4. Báo người dùng tối đa 8 dòng: xong gì, CI, diễn tập, số test mới, việc lệch ở mục 5. Nói rõ: lần deploy này **có một migration (ba bảng mới) và đổi script deploy (thêm thư mục ảnh dùng chung)**; kho ảnh còn rỗng cho tới khi Fable nạp bộ ảnh; hỏi đưa lên `main`.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: kế hoạch gốc ghi từ trên ảnh nối với mã thẻ. Đổi thành lưu chữ của chính nó, vì dữ liệu thẻ trên web thật là dữ liệu mẫu sẽ bị xoá và nạp lại, mã thẻ khi đó đổi hết. Nối với thẻ làm lúc đọc, theo đúng chữ `front`.
- Fable, lúc soạn: kế hoạch gốc ghi ngày là cột ngày tháng; dùng số `YYYYMMDD` để không phụ thuộc múi giờ của database.
- Fable, lúc soạn: mẫu vẽ có kéo thả nhãn trên ảnh; đợt này nhập toạ độ bằng số và xem trước ngay trong form. Kéo thả để sau, khi người dùng dùng thử thấy cần.
- Fable, lúc soạn: mẫu vẽ đặt nhãn từ trên ảnh nền trang chủ; trang chủ thật xếp các từ thành hàng phía trên tiêu đề, vì ảnh nền bị cắt khác nhau theo bề rộng màn hình nên toạ độ sẽ lệch.
- Fable, lúc soạn: chưa biết máy chủ alwaysdata có GD hay không; vì vậy có đường chạy không GD và dòng báo ở trang danh sách.
- Opus, lúc làm: `cuaNgay` ghi dòng mới bằng `insertOrIgnore` (không phải `upsert`), và thay dòng có ảnh hỏng bằng `update` có điều kiện ảnh cũ; như vậy hai yêu cầu cùng lúc thật sự đọc lại cùng một ảnh (với `upsert`, yêu cầu sau đè yêu cầu trước).
- Opus, lúc làm: kho ít ảnh mà lịch hai phía đã kín (vd 2 ảnh, ngày giữa hai ngày đã có) thì chỉ tránh hai ngày kề; vẫn không được thì bốc trong mọi ảnh.
- Opus, lúc làm: hàm dùng chung `taoAnhNgay()` thêm ở cuối `tests/Pest.php`; `gd` thêm cả vào job deploy của `ci.yml` (không ảnh hưởng gì).
- Opus, lúc làm: bề rộng của ảnh **mới tải** được kiểm lúc lưu (`LuuAnhNgay`, đọc file tạm trước khi ghi gì), không ở luật của ô trạng thái, vì luật của ô không đọc được file Livewire đang giữ; lỗi vẫn hiện ở ô trạng thái. Ảnh đã có thì luật của ô kiểm như file này ghi.
- Opus, lúc làm: `daily_photo_days.updated_by` thêm chỉ mục `ix_dpdays_updated_by` (quy ước của `test_schema.py`: mọi cột `*_by` có chỉ mục); số bảng trong `tools/schema/test_compare_schema.py` đổi 112 thành 115 (ba bảng mới), đây là test cũ duy nhất phải sửa.
- Opus, lúc làm: nút ở trang lịch với ngày ngoài 15 ngày thì không làm gì (không báo lỗi 422), để Livewire không vỡ trang.
