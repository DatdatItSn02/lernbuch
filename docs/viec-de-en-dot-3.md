# Đức–Anh đợt 3: màn Khoá học theo chương

Viết 18/12/2026 cho Opus, theo lộ trình `docs/lo-trinh-de-en.md` (người dùng duyệt 17/12). Nhánh `work/du-lieu-de-en`, làm tiếp ngay trên đợt 2 (đợt 2 **chưa lên `main`**).

**Người dùng 18/12: code xong hết các đợt rồi mới đưa lên `main`.** Cuối đợt này không hỏi đưa lên `main`, chỉ đẩy nhánh và báo. Không chạy lệnh nhập trên web thật.

Sau đợt này người học có màn Khoá học: 72 chương theo cấp A1 đến C2, lọc theo 15 tuyến chủ đề, trang chương, trang từng phần (đọc nội dung, mở bài tập), đánh dấu xong từng khối, nút "Học tiếp", lối vào từ Hôm nay và Lộ trình.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc: file này; mục 1 và 2 của `docs/huong-dan-lam-viec.md`; bảng "Ai đang giữ gì" và mục "Yêu cầu" của `docs/phoi-hop.md` trên `origin/main`. **Không đọc lại lộ trình, file việc đợt 1 và đợt 2** (điều cần đã chép ở đây). **Không mở dữ liệu của người dùng và nhánh `work/raw-lernweb`**: con số cần ở mục 1 đã đếm trên dữ liệu thật 18/12.
2. Mỗi bước chỉ mở file ở cột "Sửa" và "Đọc làm mẫu", chỉ đoạn quanh số dòng đã ghi (số dòng theo nhánh ngày 18/12, commit `d6457763`; lệch thì `grep` tên hàm). `BaiTap.php` 860 dòng, `ChayBai.tsx` 999 dòng, `GoiKhoaHoc.php` 735 dòng: **không đọc cả file**, chỉ hàm được nêu tên. `ChayBai.tsx` và `GoiKhoaHoc.php` đợt này không sửa.
3. Đẩy ba lần (sau bước 3, 6, 8), chỉ đẩy nhánh. Trong lúc CI chạy thì làm bước kế. Đọc CI bằng `python3 tools/ci/xem_ci.py --cho`. PHP không chạy được ở máy Claude (chỉ `php -l`); Vitest, `tsc`, `eslint` chạy được tại chỗ: chạy đúng file vừa sửa, Vitest thêm `--maxWorkers=1` (chạy song song bị hết bộ nhớ).
4. Một migration duy nhất (bước 1). Sửa `schema.sql` cùng lúc; CI so migration với `schema.sql` (cả chú thích cột) và chạy `down`.
5. Mẫu test đã có sẵn ở `tests/fixtures/lernweb` (tự viết ở đợt 2, hình dạng ở mục 1.3): **không sửa mẫu, không chép câu nào từ dữ liệu thật** (repo công khai).
6. Thiếu chi tiết thì chọn cách giống code đang có và ghi một dòng vào "Ghi chú khi làm" cuối file. Không hỏi người dùng.
7. Không dùng agent phụ, không chạy prettier lên cả file. **Không sửa `Shell.tsx`, `HomNay.tsx`, `design/**`, `resources/css/**`, `welcome.blade.php`** (mục 1.1 điều 9).

### Bảng việc

| # | Việc | Sửa | Đọc làm mẫu | Test |
| --- | --- | --- | --- | --- |
| 0 ✅ | `git fetch -q origin && git rebase origin/main`. Sửa dòng của mình trong `docs/phoi-hop.md` (việc đợt 3, file giữ thêm ở mục 6); thêm `user_block_progress` vào dòng "Yêu cầu" 18/12 gửi phiên Xoá nội dung | `docs/phoi-hop.md` | | |
| 1 ✅ | A: migration, `schema.sql`, danh sách bảng người học | `database/migrations/2027_04_27_000001_tien_do_khoi.php` (mới), `database/sql/schema.sql` (cuối file), `tools/schema/test_compare_schema.py` (dòng 44: 118 → 119), `app/Support/TaiKhoan/XoaTaiKhoan.php` (dòng 28), `XuatDuLieu.php` (dòng 39, 174), `database/seeders/NguoiHocThuSeeder.php` (dòng 304) | `2027_04_13_000001_anh_moi_ngay.php` (tạo bảng); bảng `user_lesson_progress` trong `schema.sql` | CI: so schema, `BangNguoiHocTest` |
| 2 ✅ | B1, B2: lớp `KhoaHocChuong`, controller, route | `app/Support/KhoaHocChuong.php`, `app/Http/Controllers/Api/V1/KhoaHocController.php` (mới), `routes/api.php` (sau dòng 149) | `NguPhapController.php` (cả file, 70 dòng); `LoTrinh::coModule` (dòng 82) | `tests/Feature/KhoaHocApiTest.php` (mới) |
| 3 ✅ | B3, B4, B5: tự đánh dấu khi làm bài, tham số `tu`, Hôm nay, Lộ trình. **Đẩy lần 1** | `app/Support/LuyenTap/BaiTap.php` (`phien` 221, `ghiKetQua` 580: thêm sau lệnh `insertGetId` kết thúc ở dòng 636), `BaiTapController.php` (`phien` 65), `app/Support/Hoc/HomNay.php` (dòng 55, 93), `LoTrinhController.php` (`index` 20) | `LoTrinh::homNay` (dòng 443) | thêm ca vào `KhoaHocApiTest.php`; một ca `tu` ở `LuyenTapApiTest.php` |
| 4 ✅ | C1, C2, C3: `lib/khoaHoc.ts`, màn danh sách, màn chương, route app | `resources/js/app/lib/khoaHoc.ts`, `screens/khoaHoc/{KhoaHoc,ChuongKhoaHoc}.tsx` (mới), `App.tsx` (sau dòng 105), `lib/goi.ts` (dòng 60), `i18n/vi.ts`, `en.ts` | `screens/loTrinh/ModuleLoTrinh.tsx` (116 dòng: khung màn, `DongThuVien`, `LoiTai`); `LocChip` trong `components/ThuVienL.tsx` (dòng 8) | `screens/khoaHoc/KhoaHoc.test.tsx` (mới; khung chép từ `screens/loTrinh/ModuleLoTrinh.test.tsx`) |
| 5 ✅ | C4: màn một phần, đánh dấu xong, link làm bài | `screens/khoaHoc/PhanKhoaHoc.tsx` (mới), `screens/luyenTap/LamBai.tsx` (dòng 119 đến 129) | `VanBanMd` ở `ChayBai.tsx` dòng 374 đến 397 (chỉ đoạn này); `lib/doc.ts` dòng 61 (`api.sua`) | thêm ca vào `KhoaHoc.test.tsx` |
| 6 ✅ | C5: lối vào từ Hôm nay và Lộ trình. **Đẩy lần 2** | `components/HomNayChung.tsx` (`ThemHomNay` 196, thêm sau khối `d.path` dòng 223), `lib/hoc.ts` (dòng 92), `screens/loTrinh/LoTrinh.tsx` (dòng 22 đến 36), `lib/loTrinh.ts` nếu kiểu cần | | một ca ở `KhoaHoc.test.tsx` cho dòng Hôm nay (render `ThemHomNay`) |
| 7 ✅ | D: test trình duyệt | `tests/e2e/khoa-hoc.spec.ts` (mới), `.github/scripts/web-checks.sh` (dòng 26), `NguoiHocThuSeeder.php` (dòng 47, sau 112) | `tests/e2e/tu-nghe-doc.spec.ts` (175 dòng) | chính nó; `NguoiHocThuSeederTest.php` nếu CI báo số tài khoản |
| 8 ✅ | Kiểm chung, tài liệu (mục 6). **Đẩy lần 3**, báo người dùng (mục 7) | | | |

**Không làm đợt này:** sửa lệnh nhập và mẫu test; âm thanh bài nghe (đợt 7); tải khoá học về máy để học khi mất mạng; mục mới trên thanh điều hướng; trang công khai cho chương; tiếng Việt cho tiêu đề chương (`title_vi` đang null); màn quản trị mới; đổi `KhoaHoc::hienTai`; đưa lên `main`.

## 1. Quyết định và số liệu

### 1.1 Quyết định

1. Đường dẫn app: `/khoa-hoc` (danh sách), `/khoa-hoc/K01` (chương), `/khoa-hoc/K01/S01` (phần). Mã phần và mã khối trên đường dẫn là **phần cuối sau dấu chấm** của `code` (`K01.S01` → `S01`, `K01.S01.B04` → `B04`); máy chủ ghép lại `"{$chuong}.{$phan}"`. Không đặt dấu chấm trên đường dẫn.
2. Đơn vị tiến độ là **khối**. Một phần hiện cả các khối của nó trên một trang (nhiều nhất 6 khối, 18.900 ký tự), mỗi khối có nút bật tắt "Xong". Cuối trang có nút "Xong phần này": đánh dấu mọi khối **không có bộ bài tập** của phần rồi sang phần kế.
3. Khối có bộ bài tập tự được đánh dấu khi người học **nộp một lượt làm bộ đó** (bất kỳ điểm nào). Vẫn bật tắt tay được.
4. Thân khối (`body`, markdown) vẽ bằng `VanBanMd` có sẵn, `lang="de"`. Khối Grammatik vẽ `body` ngay trên trang và có link sang bài ngữ pháp; không gọi API bài ngữ pháp.
5. Khối Hörtext (`visibility = after_submit`): máy chủ vẫn trả `body`, kèm `hidden: true`; app đặt trong `<details>` đóng sẵn. Không khoá ở máy chủ (âm thanh chưa có tới đợt 7, người học cần đọc được lời thoại).
6. Khoá theo gói: chương có `access_tier` (đang 2) và `level`. Gói Free có quyền lợi `levels = [1]` nên **12 chương A1 mở cho người Free, từ A2 trở lên khoá**. Luật như `KhoaNoiDung::moTheoGoi`, **viết riêng trong `KhoaHocChuong::khoa`** (ba dòng). **Không thêm `chapter` vào `KhoaNoiDung::BANG`** (test `KhoaNoiDungTest` lặp qua mọi loại và `KiemGoi` lọc cột `lang` mà bảng chương không có) và không dùng middleware `goi:`.
7. "Học tiếp": lấy khối đánh dấu gần nhất (`done_at` lớn nhất, rồi `block_id` lớn nhất). Trong chương của khối đó, phần đầu tiên (theo `sort`) còn khối chưa xong. Chương đã xong hết thì phần đầu tiên có khối của chương kế (theo `level`, `sort`, `id`) mà người này mở được. Chưa đánh dấu gì, hoặc hết chương: `null`.
8. Hôm nay có dòng Khoá học khi có ít nhất một chương đã xuất bản (kể cả khi chưa học gì): đây là lối vào chính. Dòng nằm trong `ThemHomNay` của `components/HomNayChung.tsx`, **không sửa `HomNay.tsx`**.
9. Thanh điều hướng: không thêm mục, không sửa `Shell.tsx` (người dùng dặn báo trước khi sửa; mục "Hôm nay" sẽ không sáng khi đang ở `/khoa-hoc`, chấp nhận). Nếu người dùng đã ghi rõ đồng ý trong lời giao việc thì thêm `'/khoa-hoc'` vào mảng `cung` của mục `/hom-nay` (dòng 18), ngoài ra không đụng.
10. Một bộ có 73 câu, lớn hơn `BaiTap::N_TOI_DA` (60): thêm tham số bỏ qua `tu` cho phiên làm theo thứ tự (B4), trang phần hiện thêm link "Câu 61–73".
11. Giao diện chỉ còn một (L): không viết nhánh `laGiaoDienL()`. Dùng lại `Sheet`, `DongThuVien`, `LocChip`, `ThanhTienDo` (`screens/loTrinh/chung.tsx`), `NutLink` (`screens/luyenTap/chung.tsx`), `PenTick` (`components/Vo.tsx`), `DangTai`, `LoiTai`. Không viết CSS mới, không thêm token màu.

### 1.2 Số liệu thật (đếm 18/12, không cần đếm lại)

72 chương, mỗi cấp 12 chương (A1 đến C2). 577 phần, 1.791 khối (trung bình 3,1 khối mỗi phần, nhiều nhất 6). 720 bộ; bộ lớn nhất 73 câu, bảy bộ từ 55 đến 58 câu. 72 khối `after_submit` (đều là Hörtext). 15 tuyến `R01` đến `R15`, mỗi tuyến 6 chương; tuyến của chương nằm ở `course_chapters.meta.routes` = `[{"id": "R01", "theme": "Sprache und Verständigung"}]`.

### 1.3 Mẫu test có sẵn (`tests/fixtures/lernweb`, nhập bằng gói `khoa-hoc`)

Nhập trong test PHP (không cần gói `tu-vung`; khi đó `topic` của khối Wortschatz là `null`):

```php
beforeEach(function () {
    $this->seed();
    $this->artisan('app:nhap-lernweb', ['goi' => 'khoa-hoc', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0);
});
```

Kết quả: khoá `deutsch-a1-c2`, hai chương đã xuất bản, cấp 1, `access_tier = 2` (cấp 1 nên người Free vẫn mở được; ca test cần chương khoá thì `DB::table('course_chapters')->where('code', 'K03')->update(['level' => 2])`). Người Free: `nguoiFree()`; cấp gói Premium: `capGoi($u)` (`tests/Pest.php` dòng 499, 510).

- **K01** "Hallo!" / "Hello!", `sublevel` A1.1, 8 giờ, `meta.theme` "Erste Kontakte", tuyến R01 và R02. 16 khối, 9 bộ:
  - `K01.S00` overview: không khối (chỉ có `intro`).
  - `K01.S01` lesson K01A: `B00` goals, `B01` vocab, `B02` dialog, `B03` grammar (bài `lw-k01a-grammatik`), `B04` exercises (bộ `lw-k01-s01-b04`, 14 câu), `B05` text.
  - `K01.S02` lesson K01B: `B00` grammar, `B01` exercises (3 câu).
  - `K01.S03` pronunciation: `B00` exercises (1 câu). `K01.S04` culture: `B00` exercises (1 câu).
  - `K01.S05` skills: `B00` reading (1), `B01` listening (1), `B02` script (`after_submit`, không bộ), `B03` writing (1), `B04` speaking (1).
  - `K01.S06` selftest: `B00` exercises (1 câu).
- **K03** "Dinge um uns", tuyến R02. `K03.S00` overview không khối; `K03.S01` lesson K03A: `B00` grammar, `B01` exercises (1 câu); `K03.S02` pronunciation không khối.
- Tuyến: R01 "Erste Kontakte" (K01), R02 "Dinge" (K01, K03).

## 2. Phần A. Database (bước 1)

Bảng theo người học, giống `user_lesson_progress`: không cột audit, không khoá ngoại, thời gian INT. Thêm cuối `schema.sql`.

`user_block_progress` (chú thích bảng "Khối khoá học đã xong"):

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `user_id` | BIGINT UNSIGNED NOT NULL | |
| `block_id` | INT UNSIGNED NOT NULL | |
| `chapter_id` | SMALLINT UNSIGNED NOT NULL | chép từ khối, để đếm theo chương |
| `done_at` | INT UNSIGNED NOT NULL | |

`PRIMARY KEY (user_id, block_id)`, `KEY ix_ubp_block (block_id)`, `KEY ix_ubp_chapter (chapter_id)` (luật `test_schema.py`: mọi cột `*_id` có chỉ mục đứng đầu). `down` bỏ bảng.

Cùng bước (test `BangNguoiHocTest` hỏng nếu quên): thêm `'user_block_progress'` vào `XoaTaiKhoan::BANG_XOA`; vào `XuatDuLieu::BANG` (`=> []`) và `cotXep` (`'user_block_progress' => 'block_id'`); `NguoiHocThuSeeder` dòng 304 thêm lệnh xoá `user_block_progress` của tài khoản thử cạnh `user_lesson_progress`.

## 3. Phần B. Máy chủ

### B1. `app/Support/KhoaHocChuong.php` (final class, hàm tĩnh, dùng `DB::table`)

- `cacChuong(): Builder`: `course_chapters` nối `courses`; cả hai `status = published`, `deleted_at` null.
- `coChuong(): bool`.
- `khoa(?array $goi, object $c): bool`: `$goi !== null` và `max(1, access_tier) > max(1, $goi['tier'] ?? 1)` và `level` không nằm trong `$goi['entitlements']['levels']`. `$goi` lấy bằng `Goi::khiKhoa($user)` (null là mở hết).
- `danhSach(): array`: `chapters` xếp theo `level`, `sort`, `id`; `routes` là các tuyến khác nhau gom từ `meta.routes` của mọi chương, xếp theo `id`. Số khối mỗi chương: một truy vấn `group by chapter_id` trên `course_blocks` (`deleted_at` null).
- `tienDo(User $u): array`: mã chương → số khối đã xong (một truy vấn `group by chapter_id`, chỉ tính khối còn tồn tại).
- `chuong(string $ma): ?array`, `phan(string $ma, string $phan): ?array`: không thấy hoặc chưa xuất bản thì `null`. Phần và khối xếp theo `sort`, `id`; bỏ dòng đã xoá mềm.
- `daXong(User $u, int $chuongId): array`: `code` đầy đủ của các khối đã xong trong chương.
- `danhDau(User $u, object $chuong, object $phan, ?string $khoi, bool $xong): array`: có `$khoi` thì đúng khối đó (không thấy: 404); không có `$khoi` thì mọi khối của phần có `exercise_set_id` null, và chỉ nhận `xong = true`. Thêm bằng `insertOrIgnore` (đánh dấu lần hai giữ `done_at` cũ), bỏ bằng `delete`.
- `xongTheoBo(User $u, int $boId, int $luc): void`: các khối chưa xoá có `exercise_set_id = $boId` → `insertOrIgnore`. Khách xem thử thì thôi.
- `hocTiep(User $u, ?array $goi): ?array`: luật ở 1.1 điều 7; trả `['chapter' => 'K01', 'section' => 'S01', 'title_de' => …, 'title_en' => …]` (tiêu đề của phần).

Khách xem thử (`KhachXemThu::la($user)`): không ghi gì, `done` luôn rỗng, `next` null (như `NguPhapController::daDoc`).

### B2. API (`KhoaHocController`, thêm route sau dòng 149 của `routes/api.php`, cùng nhóm với `ngu-phap`)

```php
Route::get('khoa-hoc', [KhoaHocController::class, 'index']);
Route::get('khoa-hoc/{ma}', [KhoaHocController::class, 'show'])->where('ma', 'K[0-9]{2,3}');
Route::get('khoa-hoc/{ma}/{phan}', [KhoaHocController::class, 'phan'])->where(['ma' => 'K[0-9]{2,3}', 'phan' => 'S[0-9]{2}']);
Route::put('khoa-hoc/{ma}/{phan}/xong', [KhoaHocController::class, 'xong'])->where(['ma' => 'K[0-9]{2,3}', 'phan' => 'S[0-9]{2}'])->middleware('throttle:120,1,khoa-hoc');
```

Phần chung nằm ở `data`, phần riêng của người học ở `meta` (như `ngu-phap`). `level` là số 1 đến 6 (app đổi bằng `tenCap`).

`GET khoa-hoc`:

```json
{"data": {"chapters": [{"code": "K01", "level": 1, "sublevel": "A1.1", "title_de": "Hallo!", "title_en": "Hello!", "title_vi": null,
    "hours": 8, "theme": "Erste Kontakte", "routes": ["R01", "R02"], "blocks": 16, "locked": true}],
  "routes": [{"id": "R01", "theme": "Erste Kontakte"}]},
 "meta": {"done": {"K01": 3}, "next": {"chapter": "K01", "section": "S01", "title_de": "Guten Tag!", "title_en": "Greeting"}}}
```

`locked` chỉ có khi khoá. Không có chương: `chapters` và `routes` rỗng, vẫn 200.

`GET khoa-hoc/K01`: 404 khi không thấy; khoá thì `throw new TuChoiAi('can_goi', 403, ['kind' => 'chapter', 'need' => 'premium'])` (ba hàm `show`, `phan`, `xong` đều kiểm).

```json
{"data": {"code": "K01", "level": 1, "sublevel": "A1.1", "title_de": "…", "title_en": "…", "title_vi": null, "hours": 8, "theme": "…",
  "grammar": ["sein"], "prev": null, "next": "K03",
  "sections": [{"code": "K01.S01", "kind": "lesson", "lesson_code": "K01A", "title_de": "…", "title_en": "…",
    "blocks": [{"code": "K01.S01.B00", "kind": "goals", "title_de": "Lernziele", "title_en": "…"}]}]},
 "meta": {"done": ["K01.S01.B00"]}}
```

`grammar` lấy từ `meta.grammar` (mảng chuỗi; không phải mảng thì `[]`). `prev`, `next`: mã chương liền trước, liền sau đã xuất bản (theo `level`, `sort`, `id`).

`GET khoa-hoc/K01/S01`:

```json
{"data": {"chapter": {"code": "K01", "level": 1, "title_de": "…", "title_en": "…"},
  "code": "K01.S01", "kind": "lesson", "lesson_code": "K01A", "title_de": "…", "title_en": "…", "intro": "markdown hoặc null",
  "blocks": [{"code": "K01.S01.B04", "kind": "exercises", "title_de": "Übungen", "title_en": "…", "body": "markdown hoặc null",
    "hidden": true, "lesson": {"slug": "lw-k01a-grammatik", "title": "…"}, "set": {"slug": "lw-k01-s01-b04", "items": 14},
    "topic": {"slug": "lw-k01a", "name": "…"}}],
  "prev": {"section": "S00", "title_de": "Überblick"}, "next": {"section": "S02", "title_de": "…"}},
 "meta": {"done": ["K01.S01.B00"]}}
```

`hidden` chỉ có khi `visibility = after_submit`. `lesson`, `set`, `topic` chỉ có khi dòng nối tới **đang xuất bản và chưa xoá** (bài: `NguPhap::cacBai()`; bộ: `BaiTap::cacBo()`; chủ đề: `NoiDung::cacChuDe()`, tên lấy như `NoiDung::tenGon`); `set.items` là `item_count`. Ba truy vấn `whereIn` cho cả phần, không truy vấn theo từng khối. `prev`, `next` là phần liền kề trong chương, `null` ở hai đầu.

`PUT khoa-hoc/K01/S01/xong`, thân `{"done": true, "block": "B04"}` (`done` bắt buộc boolean; `block` tuỳ chọn, mẫu `B[0-9]{2}`; thiếu `block` mà `done = false` thì 422). Trả `{"data": {"done": ["K01.S01.B00", "…"]}}`: mọi khối đã xong của chương sau khi ghi (khách: mảng rỗng).

### B3. Tự đánh dấu khi nộp lượt làm bài

Trong `BaiTap::ghiKetQua`, ngay sau lệnh tạo `exercise_runs` (kết thúc dòng 636): `if ($boId !== null) { KhoaHocChuong::xongTheoBo($user, (int) $boId, $xong); }`. Lượt trùng (`duplicate`) không vào tới đây, đúng ý.

### B4. Tham số `tu`

- `BaiTapController::phien`: thêm `'tu' => ['sometimes', 'integer', 'min:0', 'max:1000']`, truyền xuống.
- `BaiTap::phien`: thêm tham số cuối `int $boQua = 0`; chỉ khi `$theoBo` thì `->offset($boQua)` trước `limit`. Mọi chỗ gọi khác giữ nguyên (tham số có mặc định).
- `LamBai.tsx`: đọc `params.get('tu')` (số nguyên không âm, sai thì 0), thêm `tu: tu || null` vào `truyVan` của `duongPhien` (dòng 129) khi `thuTu`. Chỉ hàm `LamBai` đầu tiên (dòng 115), không sửa hai hàm còn lại.

### B5. Hôm nay và Lộ trình

- `HomNay.php`: cạnh `$loTrinh` (dòng 55) thêm `$khoaHoc = KhachXemThu::la($user) || ! KhoaHocChuong::coChuong() ? null : ['next' => KhoaHocChuong::hocTiep($user, Goi::khiKhoa($user))];`, cuối mảng trả (dòng 93) thêm `...($khoaHoc !== null ? ['course' => $khoaHoc] : [])`. Database chưa có chương thì chỉ tốn một truy vấn `exists` và JSON không đổi (test cũ không hỏng).
- `LoTrinhController::index`: trả thêm `'meta' => ['chapters' => KhoaHocChuong::coChuong()]`.

### Test PHP (`tests/Feature/KhoaHocApiTest.php`)

Dựng như mục 1.3. Người học thường: `User::factory()->create()` rồi `actingAs` (như `tests/Feature/NguPhapDaDocTest.php` dòng 10 đến 15; khách xem thử: `grep -n KhachXemThu` trong file đó). Các ca, có cả ca lỗi:

1. Danh sách: 2 chương đúng thứ tự, `blocks` 16 và 2, `routes` hai tuyến, K01 có `routes` `["R01","R02"]`; đổi K03 sang cấp 2 thì người Free thấy K03 `locked` và K01 không, người Premium không thấy `locked` nào; chương nháp không hiện.
2. Chương: 7 phần đúng `kind`, khối đúng thứ tự; `prev` null, `next` K03; mã lạ `K99` 404; mã sai mẫu (`k01`, `K1`) 404; K03 ở cấp 2: Free bị 403 `can_goi` với `kind = chapter` ở cả ba hàm, Premium 200.
3. Phần `S01`: 6 khối, `B03` có `lesson`, `B04` có `set.items = 14`, `B01` không có `topic` (chưa nhập từ vựng); `S05` khối `B02` có `hidden`; `S00` có `intro` và `blocks` rỗng; `prev`, `next` đúng; `S09` 404.
4. Bộ của khối bị đưa về nháp thì khối không còn `set` (nội dung vẫn trả).
5. Đánh dấu một khối, đánh dấu lại giữ `done_at`; bỏ đánh dấu; "xong phần" `S01` đánh dấu 5 khối (không đánh `B04`); `done = false` thiếu `block` 422; `block` lạ 404; khách xem thử không ghi dòng nào.
6. Nộp lượt làm bộ `lw-k01-s01-b04` (xem cách gửi ở `tests/Feature/BaiTapCauMoTest.php`) thì `K01.S01.B04` thành xong; nộp bộ không thuộc khoá học không tạo dòng.
7. Học tiếp: chưa học thì `next` null; xong `K01.S01.B00` thì `next` là `S01`; xong hết `S01` thì `S02`; xong hết K01 (chèn thẳng vào bảng) thì `K03` / `S01`; K03 ở cấp 2 thì người Free nhận `next` null.
8. `GET hom-nay` có `course.next` khi có chương; `GET lo-trinh` có `meta.chapters = true`.
9. Xoá tài khoản xoá dòng tiến độ; file tải dữ liệu có `user_block_progress` (một ca ngắn, hoặc thêm vào test đang có nếu chỉ cần một dòng).

`LuyenTapApiTest.php`: một ca `tu=1` với `thu_tu=1` trên một bộ mẫu: câu đầu trả về là câu thứ hai của bộ; `tu=-1` 422.

## 4. Phần C. App

### C1. `lib/khoaHoc.ts`

Kiểu cho ba câu trả lời ở B2; `maCuoi = (code: string) => code.split('.').pop() ?? code`; `danhDauKhoi(chuong, phan, done, block?)` gọi `api.sua`; `duongLamBo(slug, items, ve, tu = 0)` = `/bai-tap/lam?bo=…&thu-tu=1&n=${Math.min(60, items - tu)}&ve=${encodeURIComponent(ve)}` thêm `&tu=…` khi `tu > 0`.

`lib/goi.ts` dòng 60: thêm `'chapter'` vào `LOAI_KHOA`; `i18n` thêm `goi.can.chapter` ("Chương này thuộc gói Premium." / "This chapter is part of Premium.").

### C2. `KhoaHoc.tsx` (`/khoa-hoc`)

- Tiêu đề `khoaHoc.tieuDe`, link về `/hom-nay` như đầu màn `LoTrinh.tsx`.
- Có `meta.next`: khối "Học tiếp" với `NutLink chinh` tới `/khoa-hoc/{chapter}/{section}`, ghi mã chương và tiêu đề phần.
- Lọc cấp: `LocChip` một lựa chọn (A1 đến C2, "Tất cả"), ghi vào `?cap=A1`. Lọc tuyến: `<select>` có nhãn (15 tuyến là quá nhiều cho chip), ghi vào `?tuyen=R01`; lựa chọn đầu "Mọi chủ đề".
- Chương gom theo cấp, mỗi cấp một `h2` (`tenCap`), bỏ cấp không còn chương sau khi lọc. Mỗi chương một `DongThuVien`: `to` `/khoa-hoc/K01`, `ten` `K01 · {title_de}` (`duc`), `phu` = tiêu đề phụ · `sublevel` · số giờ, `ketQua` `3/16`, `thanh` phần trăm, `khoa` khi `locked`. Tiêu đề phụ: `title_vi` khi giao diện tiếng Việt và có, không thì `title_en`.
- Số đã xong lấy `Math.min(done, blocks)`.
- Không có chương: một dòng `khoaHoc.chuaCo`. Lọc không còn chương: `khoaHoc.khongKhop`.

### C3. `ChuongKhoaHoc.tsx` (`/khoa-hoc/:chuong`)

Link về `/khoa-hoc`; `h1` `K01 · title_de` (`lang="de"`), dòng phụ (tiêu đề phụ · cấp · giờ · `theme`); `ThanhTienDo` của chương; `grammar` (nếu có) thành một dòng chữ. Mỗi phần một `DongThuVien` tới `/khoa-hoc/K01/S01`: `ten` = `lesson_code · title_de` (không có `lesson_code` thì chỉ `title_de`), `phu` = `title_en` · tên loại phần (`khoaHoc.loaiPhan.*`), `ketQua` `2/6` (phần không khối thì bỏ trống), `dat` khi xong hết. Cuối: link chương trước, chương sau. 404 → `KhongThay`; 403 → `LoiTai` tự hiện `CanGoi`.

### C4. `PhanKhoaHoc.tsx` (`/khoa-hoc/:chuong/:phan`)

- Link về trang chương; `h1` tiêu đề phần; `intro` bằng `VanBanMd`.
- Mỗi khối một `<section aria-labelledby>`: `h2` = `title_de` (`lang="de"`) kèm `title_en` chữ phụ; nút bật tắt `aria-pressed` có `PenTick`, nhãn `khoaHoc.xong` / `khoaHoc.chuaXong`; `body` bằng `VanBanMd lang="de"`. `hidden` thì `body` nằm trong `<details>` với `summary` `khoaHoc.loiThoai`.
- Hành động của khối: có `set` → `NutLink chinh` "Làm bài (14 câu)" tới `duongLamBo(…, ve = đường dẫn trang này)`; `set.items > 60` thêm link thứ hai "Câu 61–73" (`tu = 60`). Có `lesson` → link "Mở bài ngữ pháp" tới `/ngu-phap/{slug}`. Có `topic` → link "Học từ của bài" tới `/chu-de/{slug}`.
- Bấm nút khối: gọi `danhDauKhoi`, lấy `data.done` trả về làm trạng thái mới; lỗi thì giữ trạng thái cũ và hiện `LoiTai` nhỏ như các màn khác.
- Cuối trang: nút chính "Xong phần này" (gọi không có `block`, xong thì chuyển tới phần kế, hết phần thì về trang chương); link phần trước, phần sau. Phần không khối: nút chỉ là link sang phần kế.
- Quay về từ màn làm bài (`ve`): trang tải lại dữ liệu nên khối bài tập hiện đã xong.

### C5. Lối vào

- `lib/hoc.ts` dòng 92: thêm `course?: { next: { chapter: string; section: string; title_de: string; title_en: string | null } | null }`.
- `ThemHomNay` (sau khối `d.path`): có `d.course` thì thêm một dòng link: có `next` → `khoaHoc.hocTiep` ("Khoá học: học tiếp {ma} · {ten}") tới trang phần; không → `khoaHoc.batDau` ("Khoá học theo chương A1–C2") tới `/khoa-hoc`.
- `LoTrinh.tsx`: dưới đoạn mô tả (dòng 34), khi `duLieu?.meta?.chapters` thì một link "Khoá học theo chương" tới `/khoa-hoc`.
- `App.tsx` sau dòng 105: ba route `khoa-hoc`, `khoa-hoc/:chuong`, `khoa-hoc/:chuong/:phan`.

### C6. Chữ

Nhóm mới `khoaHoc` ở **cuối** `vi.ts` và `en.ts` (file dùng chung: chỉ thêm, không xếp lại). Cần: tiêu đề, mô tả, học tiếp, bắt đầu, lọc (nhãn cấp, nhãn tuyến, mọi chủ đề), chưa có, không khớp, số khối đã xong, giờ, 6 loại phần (`overview`, `lesson`, `pronunciation`, `culture`, `skills`, `selftest`), xong, chưa xong, xong phần này, làm bài (n câu), câu a–b, mở bài ngữ pháp, học từ của bài, lời thoại, phần trước, phần sau, chương trước, chương sau, về khoá học, về chương. Tên khối lấy từ dữ liệu (`title_de`), không dịch.

### Test app (`screens/khoaHoc/KhoaHoc.test.tsx`)

Dữ liệu giả tự viết theo hình dạng B2. Ca: danh sách gom theo cấp và có tiến độ; lọc cấp, lọc tuyến, lọc không khớp; chương khoá có dấu khoá; khối "Học tiếp" đúng link; trang chương liệt kê phần và 403 hiện mời nâng cấp; trang phần vẽ markdown, khối `hidden` nằm trong `details`, link làm bài đúng (`bo`, `thu-tu=1`, `n`, `ve`), bộ 73 câu có link `tu=60`; bấm "Xong" gọi PUT đúng thân và đổi trạng thái; PUT lỗi thì trạng thái giữ nguyên; "Xong phần này" gọi PUT không `block` rồi chuyển trang; `ThemHomNay` có dòng khoá học ở hai trạng thái.

## 5. Phần D. Test trình duyệt (bước 7)

- `.github/scripts/web-checks.sh` dòng 26: thêm vào cuối chuỗi lệnh `&& php artisan app:nhap-lernweb khoa-hoc tests/fixtures/lernweb --ghi -n --no-ansi`. **Không** thêm vào `NoiDungThuSeeder::run` (nhiều test PHP đếm đúng số bài, số câu của seeder).
- Tài khoản thử mới số 39: `SO_TAI_KHOAN_HOC = 39`, hằng `TAI_KHOAN_KHOA_HOC = [39]`. Không cần cấp gói (hai chương mẫu ở cấp A1, gói Free mở cấp A1); nếu máy thử vẫn trả 403 thì cấp bằng `goiPremium` (dòng 308) như tài khoản AI.
- `tests/e2e/khoa-hoc.spec.ts`, hai cỡ màn hình như `tu-nghe-doc.spec.ts`: vào `/khoa-hoc` thấy K01 và K03; lọc tuyến R01 còn K01; mở K01 → phần K01A; bấm "Xong" khối Lernziele, tải lại vẫn xong; mở Aussprache (`S03`), làm bộ 1 câu, về lại thấy khối đã xong; về Hôm nay thấy dòng "học tiếp"; axe (WCAG 2.2 AA) sáng và tối trên trang phần; không tràn ngang; không lỗi console.
- Sau khi nhập, thư viện Ngữ pháp của máy thử có thêm 3 bài `lw-…` và chương `A1-K01`, `A1-K03`. Test trình duyệt cũ hỏng vì thế thì sửa kỳ vọng của đúng test đó, ghi vào "Ghi chú khi làm".

## 6. Kiểm chung và tài liệu (bước 8)

- `php -l` mọi file PHP đã sửa; `npx tsc --noEmit`; `npx eslint` trên file đã sửa; Vitest các file test đã sửa (`--maxWorkers=1`). CI: php, web xanh (test chập chờn không liên quan thì chạy lại job).
- `docs/huong-dan-lam-viec.md`: một đoạn "Có thêm từ Đức–Anh đợt 3" ngay sau đoạn đợt 2 (dòng 540), trước "## 5. Bẫy đã gặp".
- `docs/lo-trinh-de-en.md` dòng 35: đợt 3 xong trên nhánh, chờ lên `main`. `CLAUDE.md`: đợt 3 xong trên nhánh; kế tiếp theo lộ trình.
- `docs/viec-cua-nguoi-dung.md`: việc 57 (sau khi các đợt lên `main` và xong việc 56: mở `/khoa-hoc` trên web thật xem một chương; người gói Free học được 12 chương A1; muốn mở thêm chương nào cho họ thì vào Quản trị → Chương khoá học, đổi "bậc truy cập" của chương đó).
- `docs/phoi-hop.md`: dòng của mình giữ thêm `app/Support/KhoaHocChuong.php`, `KhoaHocController.php`, `resources/js/app/screens/khoaHoc/**`, `lib/khoaHoc.ts`, `tests/e2e/khoa-hoc.spec.ts`; ghi rõ đợt 2 và 3 đều chưa lên `main`.
- Đánh dấu ✅ các bước trong bảng việc của file này.

## 7. Báo người dùng (ngắn, tiếng Việt)

Đợt 3 xong trên nhánh, CI xanh, **chưa lên `main`** theo ý người dùng. Kể: màn nào có, lối vào ở đâu, điều gì làm khác file này. Nhắc hai điều: mục "Hôm nay" trên thanh điều hướng không sáng khi ở màn Khoá học vì chưa sửa `Shell.tsx` (cần người dùng đồng ý); người gói Free học được 12 chương A1, từ A2 trở lên cần Premium (đổi được từng chương ở Quản trị). Đợt kế tiếp theo lộ trình, file việc chưa viết.

## Ghi chú khi làm

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Hôm nay của giao diện L là `screens/HomNayL.tsx` (không vẽ `ThemHomNay`; `ThemHomNay` chỉ còn ở trang Thành tích). Thêm một link "Khoá học: học tiếp …" / "Khoá học theo chương A1–C2" cạnh "Xem tiến độ" ở `HomNayL.tsx` (file đã được phiên Giao diện L nhả 17/12). Vẫn giữ dòng ở `ThemHomNay`. Không sửa `HomNay.tsx`, `Shell.tsx`.
- Ca tham số `tu` nằm ở `KhoaHocApiTest.php` (dùng bộ mẫu 14 câu), không ở `LuyenTapApiTest.php`.
- Xoá tài khoản và file tải dữ liệu: `BangNguoiHocTest` và `XuatDuLieuTest` đã phủ (lặp qua `BANG_XOA`, `XuatDuLieu::BANG`); `KhoaHocApiTest` thêm một ca xoá tài khoản.
- `LamBai.tsx`: khi có `tu` thì không dùng bản đã tải về máy (bản tải về luôn bắt đầu từ câu 1).
- `DuLieuNguoiKhacTest`: khai báo ba route `khoa-hoc` có tham số là nội dung chung. `NguoiHocThuSeederTest`: 78 → 80 tài khoản (thêm tài khoản 39 cho hai cỡ màn hình); tài khoản 39 không cần gói Premium (chương mẫu ở A1).
- Lỗi ghi khi bấm "Xong" hiện một dòng `role="alert"` ("Chưa lưu được…") thay cho `LoiTai`.
- Nhãn ngữ pháp của chương là `khoaHoc.nguPhap` ("Ngữ pháp:") rồi danh sách `lang="de"`.
