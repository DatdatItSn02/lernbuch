# Lộ trình học đợt 1b: quản trị chọn chương mở hay khoá với gói Free ✅

Viết 19/12/2026 cho Opus. Lộ trình: `docs/lo-trinh-hoc.md` (quyết định 3b, mục "Quyền truy cập"). Nhánh `work/lo-trinh-hoc`. Đợt 1, 1c đã xong trên nhánh; đợt này không phụ thuộc đợt 2 (làm trước hay sau đợt 2 đều được). Bản đồ lộ trình và trang chương chỉ đọc cờ `locked`, nên không phải sửa app.

Người dùng 19/12: "tôi muốn tuỳ chỉnh có thể mở hoặc khoá các chương của gói free".

Sau đợt này: ở Quản trị → Nội dung → Chương khoá học, mỗi chương có ô **Gói Free**: *Theo mặc định của gói*, *Mở*, *Khoá*; chọn nhiều chương rồi đổi một lần được. Chương mở thì người Free học được trọn chương (trang chương, các phần, bộ bài tập, bài nghe, bài ngữ pháp của chương); chương khoá thì không. Chưa chỉnh gì thì mọi thứ y như hôm nay. **Một migration** (thêm một cột, không đổi dữ liệu).

**Cuối đợt không đưa lên `main`**: đẩy nhánh, CI xanh, diễn tập, báo người dùng và hỏi.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và file ở cột "Đọc". `app/Support/Goi/KhoaNoiDung.php` (307 dòng) đọc trọn một lần: đây là luật bảo mật, sửa sai là lộ nội dung trả tiền hoặc khoá nhầm người đã trả.
2. Không sửa file phiên Giao diện L đang giữ (đọc `docs/phoi-hop.md` trên `origin/main`). Đợt này gần như không đụng app.
3. PHP chỉ kiểm bằng CI. Bẫy cũ: Pint, Larastan (không `is_int`, `=== null` thừa), `assertJsonPath` so kiểu chặt. Test có sẵn của gói: `KhoaNoiDungTest`, `GoiDanhSachTest`, `GoiPhienHocTest`, `GoiNoiDungQuanTriTest`, `KhoaHocApiTest`: **không sửa ca nào đang có** (trừ số đếm cột); ca cũ đỏ nghĩa là luật mặc định đã bị đổi.
4. Hàm test dùng chung: `nguoiFree()`, `capGoi($u)`, `datGoiMo()` ở `tests/Pest.php` dòng 504 đến 520.

### Bảng việc

| # | Việc | Sửa | Đọc | Test |
| --- | --- | --- | --- | --- |
| 0 | Rebase theo `main`, đọc `docs/phoi-hop.md`, sửa dòng của mình | `docs/phoi-hop.md` | | |
| 1 | Cột `free_access` | `database/migrations/2027_06_22_000001_chuong_mo_voi_goi_free.php` (mới; đổi ngày nếu `main` đã có file muộn hơn), `database/sql/schema.sql` (bảng `course_chapters`, sau `access_tier` dòng 2311), `app/Models/CourseChapter.php` | mục 2 | test migration sẵn có của kho (nếu có ca đếm cột) |
| 2 | Luật khoá chương | `app/Support/KhoaHocChuong.php` (`khoa` dòng 41 đến 48, `COT` dòng 489; số dòng sau lộ trình học đợt 3) | mục 3 | `tests/Feature/ChuongGoiFreeTest.php` (mới) |
| 3 | Nội dung của chương đi theo chương | `app/Support/Goi/KhoaNoiDung.php` (`biKhoa`, `loc`, `khoaTrong`, `chuDeKhoa`) | mục 4 | cùng file test; các test gói cũ phải xanh nguyên |
| 4 | **Đẩy lần 1**, CI php xanh | | | CI |
| 5 | Trang quản trị | `app/Filament/Resources/ChuongKhoaHocs/ChuongKhoaHocResource.php` (form dòng 66 đến 76, bảng dòng 88 đến 104) | mục 5 | `tests/Feature/QuanTriKhoaHocTest.php` (thêm ca) |
| 6 | Bộ nhập không đè lựa chọn | (không sửa code nếu đúng như mục 6) | mục 6 | thêm ca vào `NhapLernwebKhoaHocTest.php` |
| 7 | Tài liệu, **đẩy lần 2**, CI xanh, diễn tập, báo người dùng | mục 7 | | |

**Không làm đợt này:** đổi quyền lợi `levels` của gói; giá, gói mới; khoá theo thứ tự học; mở lẻ từng phần trong chương; giao diện app (cờ `locked` và màn khoá đã có); thẻ từ vựng lẻ ngoài chủ đề của chương.

## 1. Quyết định

1. Ba giá trị cho mỗi chương: `null` = theo mặc định của gói (luật cũ: bậc, rồi cấp trong quyền lợi `levels`); `1` = luôn mở với gói bậc dưới `access_tier`; `0` = luôn khoá với các gói đó. Gói đủ bậc (Premium) không bị ảnh hưởng: mở hết như cũ.
2. Cột riêng, không dùng `access_tier`: bộ nhập ghi `access_tier = 2` mỗi lần chạy và sẽ đè lựa chọn của quản trị.
3. **Nội dung của chương đi theo chương, cả hai chiều.** Một bộ bài tập, bài nghe, bài ngữ pháp hay chủ đề từ vựng "thuộc chương" khi có khối chưa xoá của một chương đã xuất bản (khoá đã xuất bản) trỏ tới nó (`course_blocks.exercise_set_id`, `clip_id`, `grammar_lesson_id`, `topic_id`). Nội dung thuộc chương: **mở khi và chỉ khi có ít nhất một chương chứa nó đang mở với gói này**; luật riêng của nó (bậc, cấp) không xét nữa. Nội dung không thuộc chương nào: luật cũ, không đổi.
4. Ngoại lệ sẵn có giữ nguyên và xét trước: gói bậc 2 mở hết (không truy vấn); bài nghe riêng của người học không bao giờ khoá; phần của đề luyện đang mở vẫn mở.
5. Chủ đề từ vựng (`topic`): làm như ba loại kia nếu `chuDeKhoa` và `moTheoGoi` là hai chỗ duy nhất quyết định khoá chủ đề. Nếu khoá chủ đề còn rải ở chỗ khác (thẻ, phiên học, tải về máy) và sửa an toàn vượt quá đợt này: để chủ đề theo luật cũ, ghi rõ ở "Ghi chú khi làm" và trong báo cáo (người Free ở chương được mở vẫn đọc bảng từ trong bài, chỉ link "Học từ của bài" có thể khoá).

## 2. Cột (bước 1)

`course_chapters.free_access TINYINT UNSIGNED NULL COMMENT 'gói dưới bậc access_tier: null theo quyền lợi levels của gói, 1 mở, 0 khoá'`, đặt sau `access_tier`. Migration chỉ thêm cột (`down` bỏ cột). `schema.sql` sửa đúng bảng đó. Model thêm vào `$fillable`/`casts` theo cách model đang khai.

## 3. Luật khoá chương (bước 2)

`KhoaHocChuong::khoa(?array $goi, object $c): bool`:

1. `$goi === null` hoặc `access_tier <= bậc gói`: không khoá (như cũ).
2. `free_access` khác null: khoá khi và chỉ khi `(int) free_access === 0`.
3. Còn lại: luật cũ theo `levels`.

Thêm `'course_chapters.free_access'` vào `COT` và vào mọi `get([...])` đang lấy chương để gọi `khoa` (`hocTiep` dòng 406 đang lấy `id, code, level, access_tier`; `timChuong`; `viTri` của đợt 1c không cần). Đối tượng thiếu thuộc tính thì coi như null (`$c->free_access ?? null`).

Thêm `KhoaHocChuong::chuongTheoGoi(array $goi): array{mo: list<int>, khoa: list<int>}`: id các chương đã xuất bản (của `cacChuong()`) chia theo `khoa($goi, $c)`. Nhớ kết quả trong một request theo mã gói (`static` mảng theo `tier` và `levels`; có hàm `quenBoNho()` để test và trang quản trị gọi sau khi sửa). Bảng nhỏ (72 dòng): một truy vấn.

## 4. Nội dung của chương đi theo chương (bước 3)

Trong `KhoaNoiDung`, hằng mới `COT_KHOI = ['exercise' => 'exercise_set_id', 'listen' => 'clip_id', 'grammar' => 'grammar_lesson_id', 'topic' => 'topic_id']` và hai hàm riêng:

- `khoiCuaChuong(string $kind, array $chuongIds): Builder`: `course_blocks` chưa xoá, `chapter_id` trong danh sách, cột của `$kind` khác null, `select` cột đó.
- `theoChuong(array $goi, string $kind, int $id): ?bool`: `null` khi `$kind` không có trong `COT_KHOI` hoặc nội dung không thuộc chương nào; `true` khi thuộc ít nhất một chương mở; `false` khi chỉ thuộc chương khoá.

Sửa ba chỗ, **giữ nguyên thứ tự các ngoại lệ ở quyết định 4**:

1. `biKhoa`: sau `moHet` và bài nghe riêng, nếu `theoChuong` khác null thì trả `! theoChuong` (rồi vẫn cho ngoại lệ "phần của đề luyện mở" với `listen`: bài nghe của chương khoá mà là phần của đề đang mở thì mở). Null thì chạy luật cũ.
2. `loc` (điều kiện "mở" trên truy vấn): với `$kind` trong `COT_KHOI`, điều kiện mới là
   `id IN (khối của chương mở)` **hoặc** (`id NOT IN (khối của mọi chương đã xuất bản)` **và** điều kiện cũ).
   Dùng `whereIn("{$bang}.id", khoiCuaChuong(...))` với truy vấn con, không kéo danh sách id về PHP. Không có chương nào (`mo` và `khoa` đều rỗng): giữ nguyên điều kiện cũ, không thêm gì. Bài nghe riêng (`owner_user_id`) vẫn `OR` ở ngoài cùng như cũ.
3. `khoaTrong` (danh sách id đang khoá để gắn cờ `locked`): tính như cũ rồi chỉnh: bỏ id thuộc chương mở; thêm id (trong `$thuVien`) chỉ thuộc chương khoá mà luật cũ cho là mở; rồi mới áp ngoại lệ đề luyện. Với gói mở hết: trả `[]` ngay như cũ.
4. `chuDeKhoa`: theo quyết định 5.

Kiểm bằng `grep -rn "KhoaNoiDung::" app` (17 file gọi): mọi chỗ kiểm khoá bộ bài tập, bài nghe, bài ngữ pháp đều đi qua bốn hàm trên (`biKhoa`, `chan`, `loc`, `khoaTrong`/`choDanhSach`); chỗ nào tự so `access_tier` hay `level` ngoài lớp này với ba loại đó thì đưa về gọi lớp này và ghi lại. Luyện nhanh, Ôn câu sai, tải chương về máy, phiên làm bài (`bai-tap/phien`), nộp kết quả: đều phải theo luật mới (đã theo nếu gọi `loc`/`chan`).

### Test `ChuongGoiFreeTest.php`

Dựng: seed, nhập gói `khoa-hoc` rồi `nghe` từ `tests/fixtures/lernweb` (K01, K03 đều cấp 1; đổi `level` K03 thành 2 khi cần), `nguoiFree()`; lấy bộ bài tập, bài nghe, bài ngữ pháp của từng chương qua `course_blocks`.

1. **Mặc định không đổi gì**: mọi `free_access` null. Với người Free, đếm số bộ bài tập, bài nghe, bài ngữ pháp bị khoá bằng `khoaTrong` và số dòng qua `loc`, rồi so với cùng phép đếm sau khi tạm xoá mềm mọi `course_blocks` (tức luật cũ thuần): hai kết quả bằng nhau, với K03 cấp 1 và với K03 cấp 2.
2. K03 cấp 2, `free_access` null: chương `locked`, `GET khoa-hoc/K03` 403 `can_goi`, bộ của K03 qua `bai-tap/phien?bo=` 403, bài nghe của K03 403.
3. K03 cấp 2, `free_access = 1`: chương không `locked`, ba đường `khoa-hoc/K03…` 200, đánh dấu khối được, phiên làm bộ của K03 200 và nộp kết quả được, bài nghe của K03 mở, bài ngữ pháp của K03 mở, danh sách bộ bài tập không gắn `locked` cho bộ đó; `hocTiep` của người Free chọn trình độ 2 (nếu đợt 1 đã có `PUT khoa-hoc/trinh-do`; chưa có thì đặt thẳng `placement_level`) trỏ vào K03.
4. K01 cấp 1, `free_access = 0`: chương `locked`, 403 ở ba đường, bộ, bài nghe, bài ngữ pháp của K01 khoá (403 và có trong `khoaTrong`, không có trong `loc`); Luyện nhanh của người Free không bốc câu của bộ thuộc K01; `hocTiep` bỏ qua K01.
5. Một bộ bài tập cấp 1 **không** thuộc chương nào (tạo bằng factory hoặc chèn tay): vẫn mở khi K01 bị khoá. Một bộ cấp 2 không thuộc chương: vẫn khoá khi K03 được mở.
6. Nội dung được hai chương cùng trỏ tới (chèn thêm một khối): mở khi một trong hai chương mở, khoá khi cả hai khoá.
7. Người Premium (`capGoi`): mọi chương, mọi nội dung mở dù `free_access = 0`; `KhoaNoiDung` không chạy truy vấn nào (ca sẵn có trong `KhoaNoiDungTest` làm mẫu đếm truy vấn).
8. Công tắc mở đủ chức năng (`datGoiMo(true)`): mở hết dù `free_access = 0`.
9. Bài nghe riêng của người học và bài nghe là phần của đề luyện đang mở: vẫn mở khi chương chứa nó khoá.
10. Chương nháp hoặc đã xoá mềm có `free_access = 1`: nội dung của nó **không** được mở theo (chỉ tính chương đã xuất bản).
11. Chủ đề từ vựng: theo quyết định 5 (có làm thì thêm ca mở và khoá; không làm thì một ca ghi lại hành vi hiện tại).

## 5. Trang quản trị (bước 5)

- Form: `Select::make('free_access')`, nhãn "Gói Free", ba lựa chọn "Theo mặc định của gói" (giá trị rỗng → null), "Mở", "Khoá"; dòng trợ giúp: "Mặc định: mở khi cấp của chương nằm trong quyền lợi của gói Free. Bộ bài tập, bài nghe, bài ngữ pháp của chương đi theo lựa chọn này. Gói Premium luôn mở."
- Bảng: cột "Gói Free" dạng nhãn hiện **kết quả thật**: "Mở", "Khoá", kèm "(mặc định)" khi `free_access` null (tính bằng `KhoaHocChuong::khoa` với gói Free: lấy gói bằng hàm sẵn có trả gói mặc định; không có thì dựng `['tier' => 1, 'entitlements' => quyền lợi của plan Free]`). Bộ lọc "Gói Free": Mở, Khoá, Theo mặc định.
- Thao tác hàng loạt (theo cách các resource khác trong kho khai `bulkActions`/`toolbarActions` của Filament 5; `grep -rn "BulkAction" app/Filament`): "Mở với gói Free", "Khoá với gói Free", "Theo mặc định của gói"; có hỏi lại trước khi chạy; ghi `updated_by`, `updated_at`; ghi nhật ký quản trị như thao tác sửa khác của resource (nếu resource đang ghi `audit_logs`).
- Sau khi lưu: gọi `KhoaHocChuong::quenBoNho()`.
- Quyền: như quyền sửa chương hiện có.
- Test thêm vào `QuanTriKhoaHocTest.php`: sửa một chương sang Mở, Khoá, về mặc định (null) lưu đúng; cột hiện đúng kết quả cho chương A1 mặc định (Mở) và chương cấp 2 mặc định (Khoá); thao tác hàng loạt đổi nhiều chương; người không có quyền bị chặn.

## 6. Bộ nhập (bước 6)

`GoiKhoaHoc` không đưa `free_access` vào dòng ghi, và `ghiBang` chỉ cập nhật các cột có trong dòng (`upsert` với danh sách cột của dòng): lựa chọn của quản trị được giữ. Kiểm bằng test: nhập, đặt `free_access = 1` cho K03 và `0` cho K01, nhập lại với `--ghi`: hai giá trị còn nguyên và báo cáo "Chương khoá học" là 0 tạo, 0 sửa (để `kiem-lai` của đợt 9 không báo lệch). Nếu sai thì sửa cho đúng như vậy.

## 7. Tài liệu, diễn tập, báo người dùng (bước 7)

- `docs/lo-trinh-hoc.md`: dòng đợt 1b ghi ngày xong. `docs/huong-dan-lam-viec.md`: thêm đoạn "Chương mở hay khoá với gói Free" (cột, luật, nội dung đi theo chương, chỗ bấm ở quản trị). `docs/viec-cua-nguoi-dung.md`: thêm **việc kế tiếp** ở cuối: cách mở thử chương cho Free ở trang quản trị (ba bước), và lời nhắc: chương mở thì cả bộ bài tập, bài nghe của chương mở theo. `CLAUDE.md`, `docs/phoi-hop.md`.
- Diễn tập (luật 13 của `docs/huong-dan-lam-viec.md`): `gh workflow run dien-tap.yml --ref work/lo-trinh-hoc` (không cần lệnh nhập; chỉ cần migration chạy trên bản sao database thật và `app:thu-trang`). Đọc kết quả bằng `gh run view <id> --log` (file `latest-dien-tap-dien-tap.txt` trên `ci-results` không được ghi, xem ghi chú đợt 9): migration chạy được, các trang trả 200, bảng người học không đổi.
- Đánh dấu ✅; ghi chỗ làm khác vào cuối file này.

**Báo người dùng (ngắn):** chỗ bấm ở quản trị và ba lựa chọn; chương mở thì người Free học được những gì; mặc định chưa đổi gì; chủ đề từ vựng có đi theo chương không (quyết định 5); kết quả CI và diễn tập; rồi hỏi ở đoạn cuối có đưa nhánh `work/lo-trinh-hoc` lên `main` không.

## Ghi chú khi làm

(Opus, 19/12)

- **Chủ đề từ vựng chỉ đi theo chương mà quản trị đã chọn** (`free_access` khác null), không theo mặc định: chủ đề không có cột cấp, chủ đề `lw-*` có `access_tier = 2`, nên nếu đi theo mặc định thì mọi chủ đề của chương A1 sẽ mở cho Free, trái với "mặc định không đổi gì". Bộ bài tập, bài nghe, bài ngữ pháp thì đi theo cả mặc định (mức của chúng bằng mức của chương nên kết quả mặc định như cũ, test ca 1 kiểm).
- Nhớ `chuongTheoGoi` theo đối tượng request (`WeakMap`), không theo mảng tĩnh: Pest chạy mọi test trong một tiến trình, mảng tĩnh sẽ giữ kết quả của test trước. `CourseChapter` tự `quenBoNho()` khi lưu.
- Cột "Gói Free" ở bảng tính bằng `Goi::goiFree()` (thêm vào `Goi.php`), gói Free dựng từ quyền lợi của plan `free`.
- Ba thao tác hàng loạt nằm trong `BulkActionGroup` như các resource khác; nhật ký `content.free_access`.
- Bộ nhập: không sửa code (`ghiBang` chỉ cập nhật cột có trong dòng); test ở `ChuongGoiFreeTest.php`, không ở `NhapLernwebKhoaHocTest.php`.
