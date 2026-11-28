# G2 tuần 4: nhập nội dung, Tổng quan, sao lưu (danh sách việc)

Viết 29/11/2026. Nhánh `work/g2-tuan4`, tách từ `main` (`93a4a51`; tuần 1 đến 3 đã lên `main` và đã deploy). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 4: không cần mở kế hoạch G2, không cần đọc cả `BoNhapLernbuch.php` (1.023 dòng), chỉ đọc những dòng được chỉ ở đây.

**Xong tuần này thì có gì:** biên tập viên tải một file `lernbuch-import` phiên bản 1 lên trang quản trị và đi hết sáu bước (kiểm tra, chạy thử, duyệt, nhập, audio, xuất bản), hoàn tác được cả lượt; thẻ mới có trong danh sách cần tạo audio; có trang Từ hay được tra bằng AI và trang Tổng quan kèm cảnh báo; mỗi lần deploy có migration mới thì database được sao lưu trước, giữ 7 bản.

**Không làm tuần này:** rà trợ năng và Impeccable cả G2, hiệu năng, dung lượng, đa ngôn ngữ (mục 19 đến 22), `tools/tu-kiem/tu_kiem_g2.py`, báo cáo G2, `docs/huong-dan-ai.md`, file zip, 5 lượt đọc thật trên điện thoại (để tuần 5, xem mục 5); nhập và xuất Excel, lịch sử phiên bản từng mục, định dạng của gói dữ liệu 29/11, giao diện tiếng Anh, FSRS, máy chủ staging (G3); `docs/viec-giong-doc.md` (đang hoãn); đưa lên `main`; deploy.

## 1. Quyết định đã chốt

### 1.1 File mới, file sửa

| File | Việc |
| --- | --- |
| `database/migrations/2026_12_01_000001_nhap_noi_dung.php`, `database/sql/schema.sql` | mới, sửa (1.2) |
| `app/Models/ContentImport.php`, `ContentImportItem.php` | mới; `$dateFormat = 'U'`, cast JSON thành mảng |
| `app/Support/NhapNoiDung/KhuonTep.php`, `KiemTep.php` | mới: trình kiểm tra (1.3) |
| `tests/chung/nhap-kiem-tra.json`, `import/test_validate_import.py` | mới, sửa: ca dùng chung PHP và Python (1.3) |
| `app/Support/NhapNoiDung/AnhXa.php`, `ChayThu.php` | mới: đổi mục trong file thành dòng của bảng, so với database (1.4) |
| `app/Support/NhapNoiDung/LuotNhap.php`, `GhiNhap.php`, `app/Jobs/ChayLuotNhap.php` | mới: sáu bước, ghi, hoàn tác (1.5, 1.6) |
| `app/Support/NhapLernbuch/BoNhapLernbuch.php` | sửa: không ẩn nội dung của lượt nhập mới; `cacDang`, `cacCachViet`, `DUOI_LOAI`, `SLUG_LOAI` thành `public` (1.7) |
| `app/Support/AmThanh.php`, `app/Console/Commands/AudioCanTao.php` | sửa: tính cả thẻ nháp của lượt nhập (1.7) |
| `app/Filament/Resources/LuotNhaps/` | mới: `LuotNhapResource`, `ListLuotNhaps`, `CreateLuotNhap`, `ViewLuotNhap` (1.8) |
| `app/Filament/Pages/TrangTuHayTra.php`, `resources/views/filament/pages/tu-hay-tra.blade.php`, `app/Support/QuanTri/TuHayTra.php` | mới (1.9) |
| `app/Filament/Widgets/TongQuanWidget.php`, `resources/views/filament/widgets/tong-quan.blade.php`, `app/Support/QuanTri/TongQuan.php` | mới (1.10) |
| `app/Support/Ai/HoiAi.php`, `app/Support/PhatAm/BoChamAzure.php` | sửa: ghi dấu lỗi cấu hình cho Tổng quan (1.10) |
| `app/Console/Commands/SaoLuu.php`, `deploy/remote-deploy.sh`, `deploy/test_remote.py`, `app/Console/Commands/DungLuong.php` | mới, sửa (1.11) |
| `tests/e2e/nhap.spec.ts`, `tests/e2e/quan-tri.spec.ts` | mới, sửa |
| `docs/nhap-noi-dung.md`, `import/huong-dan-claude.md`, `docs/huong-dan-alwaysdata.md`, `README.md` | mới, sửa |

Không thêm gói PHP, không thêm quyền, không thêm dòng vào `seed.sql`. Quyền dùng: `content.edit`, `content.review`, `content.publish` (đã có; `content_editor` chỉ có `content.edit`, `content_reviewer` có cả ba).

### 1.2 Migration (chỉ thêm)

File mẫu: `2026_11_27_000004_change_exercises_sig_to_utf8mb4_bin.php` (đổi cột có sẵn), `2026_11_27_000006_add_exercise_progress_columns.php` (thêm cột). Sửa `schema.sql` cùng lúc, CI so từng cột và từng chú thích.

`content_imports` thêm cột: `source_id` SMALLINT UNSIGNED NULL; `file_hash` CHAR(64) ascii NULL (sha256 của file); `meta` JSON NULL; `reviewed_by` BIGINT UNSIGNED NULL, `reviewed_at`; `imported_at`; `published_by`, `published_at`; `undone_by`, `undone_at`; `updated_at` (mọi cột `*_at` là INT UNSIGNED NULL). Thêm chỉ mục `ix_imports_source (source_id)`. Đổi chú thích hai cột: `kind` thêm `json_v1`; `status` thành `invalid, checked, approved, importing, imported, publishing, published, undoing, undone, failed; lượt cũ: queued, running, done`.

Bảng mới `content_import_items` (chú thích: "Từng mục của một lượt nhập: sẽ làm gì, khác gì, bản trước để hoàn tác"):

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED, khoá chính | |
| `import_id` | BIGINT UNSIGNED NOT NULL | |
| `kind` | VARCHAR(12) ascii NOT NULL | `topic`, `card`, `chapter`, `grammar`, `set`, `exercise`, `verb` |
| `item_key` | VARCHAR(160) utf8mb4_bin NOT NULL | khoá của mục (1.4) |
| `position` | INT UNSIGNED NOT NULL DEFAULT 0 | thứ tự trong file |
| `action` | VARCHAR(10) ascii NOT NULL | `create`, `update`, `same` |
| `selected` | TINYINT(1) NOT NULL DEFAULT 1 | người duyệt bỏ chọn thì 0 |
| `target_id` | BIGINT UNSIGNED NULL | dòng ở bảng đích |
| `data` | JSON NOT NULL | `{"goc": mục nguyên văn trong file, "dong": dòng sẽ ghi, "con": phần con}` |
| `diff` | JSON NULL | `[{"field", "old", "new"}]` khi `update` |
| `before` | JSON NULL | bản trước khi áp dụng, để hoàn tác |
| `state` | VARCHAR(10) ascii NOT NULL DEFAULT 'pending' | `pending`, `drafted`, `applied`, `reverted`, `skipped` |
| `created_at`, `updated_at` | INT UNSIGNED NULL | |

Khoá: `UNIQUE uq_import_items (import_id, kind, item_key)`, `KEY ix_import_items_target (kind, target_id)`.

`content_imports.stats` ghi `{"card": {"create": n, "update": n, "same": n}, …}` cho bảy loại; `errors` ghi danh sách `{code, path, message}`; `meta` ghi `{source, generated_by, course, warnings, thieu_audio}`; `dry_run` là 1 cho tới khi nhập xong.

### 1.3 Trình kiểm tra bằng PHP

Luật gốc là `import/validate_import.py` (153 dòng, đọc hết một lần). Bản PHP phải cho cùng tập cặp `(mã, đường dẫn)` ở lỗi và ở cảnh báo; câu chữ của lỗi `schema` được khác.

- `KhuonTep::kiem(mixed $giaTri, stdClass $khuon, stdClass $goc, string $duong = ''): list<array{path, message}>`: đọc `import/lernbuch-import.schema.json`, chỉ hỗ trợ đúng các từ khoá file đó dùng: `type`, `const`, `enum`, `pattern`, `minLength`, `maxLength`, `minimum`, `maximum`, `minItems`, `maxItems`, `required`, `properties`, `additionalProperties` (false hoặc một khuôn), `items`, `$ref` (`#/$defs/…`), `oneOf`. Gặp từ khoá lạ thì ném lỗi (để ai sửa schema biết phải sửa cả đây).
  - File giải mã bằng `json_decode($chu, false)`: object là `stdClass`, mảng là mảng, để phân biệt `{}` với `[]`.
  - Đường dẫn như `jsonschema`: thiếu trường bắt buộc và thừa trường thì báo ở object chứa nó (`cards/0`, gốc là `(gốc)`); sai giá trị thì báo ở chính giá trị (`cards/0/level`); `oneOf` không khớp thì một lỗi ở chính phần tử (`grammar/0/blocks/3`, `topics/0/parent`).
  - Độ dài tính bằng `mb_strlen`; `pattern` dùng `preg_match` cờ `u`; số nguyên nhận cả `1.0`.
- `KiemTep::doc(string $chu): array{data: ?stdClass, errors: list}`: quá `TOI_DA_BYTE` (2 MB) thì mã `too_big`; không phải JSON hoặc gốc không phải object thì mã `json`; đường dẫn của cả hai là `(gốc)`.
- `KiemTep::kiem(stdClass $data): array{errors: list, warnings: list}`: lỗi khuôn (mã `schema`) thì dừng như bản Python; rồi R1 `dup_key`, R2 `missing_ref`, R3 `gender`, R4 `license`, R5 `choice` và `gap`; cảnh báo `example_lemma`, `dup_front`, `big_file`. Mỗi mục `{kind, code, path, message}`, câu chữ tiếng Việt chép từ bản Python.
- `tests/chung/nhap-kiem-tra.json`: mảng ca `{ten, sua, loi, canh_bao}` hoặc `{ten, tho, loi}`. `sua` là danh sách thao tác trên file mẫu `import/vi-du-a1-essen.lernbuch.json`: `{"op": "dat", "duong": "cards/0/level", "gia_tri": "A3"}`, `{"op": "xoa", "duong": "source"}`, `{"op": "chep", "duong": "cards/0", "doi": {"key": "de-apfel-2"}}` (chép phần tử rồi thêm vào cuối danh sách của nó). `tho` là chữ thô của file (ca không phải JSON). `loi`, `canh_bao` là danh sách `[mã, đường dẫn]` đã xếp.
  - 19 ca đầu là 19 ca của `import/test_validate_import.py`, đúng thứ tự; ca 19 (`test_cli_exit_codes`) thành ca `tho` với `loi: [["json", "(gốc)"]]`. Thêm 5 ca cho bản PHP khỏi lệch: khối ngữ pháp thiếu `md`; `parent` là số; `version` là 2; `meanings.vi` rỗng; `forms` có giá trị dài 81 ký tự.
  - Cột `loi`, `canh_bao` lấy bằng cách chạy bản Python một lần ở máy này (có sẵn `jsonschema`), không gõ tay. Ví dụ đã đo: bỏ `source` → `[["schema", "(gốc)"]]`; thẻ trùng khoá → lỗi `[["dup_key", "cards/4/key"]]` và cảnh báo `[["dup_front", "cards/4/front"]]`; bỏ `ihr` → `[["schema", "verbs/0/conjugation/praesens"]]`.
  - `import/test_validate_import.py` thêm một test đọc file này và so đúng từng ca (ca `tho`: chạy CLI, mã thoát 1). Test PHP `NhapKiemTepTest` đọc cùng file.

### 1.4 Chạy thử: mục trong file thành dòng nào

`ChayThu::lap(stdClass $data): array{items: list, errors: list, stats: array}` chỉ đọc database. Lỗi ở bước này (mã ở bảng dưới) chặn lượt nhập như lỗi kiểm tra. `AnhXa` là các hàm thuần đổi một mục thành `dong` và `con`.

**Nguồn và khoá học.** `course` phải là `tieng-duc` (mã `course`). `source.code` đã có trong `content_sources` thì `commercial_use` phải bằng `source.license`, khác thì mã `source_license` ("Nguồn này đã có với quyền dùng khác; sửa ở Quản trị → Nguồn rồi tải lại"). Chưa có thì tạo ở bước Nhập: `name` = `title`, `commercial_use` = `license`, `license` = `license_note` (cắt 60), `attribution` = tác giả, nhà xuất bản, năm ghép bằng ", ".

**Chủ đề.** Web có 3 tầng, chủ đề nhỏ thuộc đúng một loại thẻ; file chỉ có `key` và `parent`.

- Chủ đề trong file tối đa 2 tầng: chủ đề con của một chủ đề con → mã `topic_depth`.
- Chủ đề gốc của file (`parent` rỗng) thành chủ đề vừa (`depth` 2) dưới nhóm mặc định: `code` `n-moi`, `slug` `noi-dung-moi`, `name_vi` "Nội dung mới", `depth` 1, tạo một lần. `parent` là `@mã` thì mã đó phải là nhóm (`depth` 1) đang có, không thì `missing_ref`.
- Mỗi cặp (chủ đề trong file, loại thẻ) có thẻ được chọn trỏ tới thành một chủ đề nhỏ (`depth` 3, `collection` = loại thẻ): thẻ trỏ vào chủ đề con thì chủ đề nhỏ nằm dưới chủ đề vừa của cha nó; thẻ trỏ thẳng vào chủ đề gốc thì chủ đề nhỏ cùng tên nằm dưới chính chủ đề vừa đó.
- Mã: chủ đề vừa `n` + 8 ký tự hex của `crc32(key)`; chủ đề nhỏ thêm `.` và chữ của loại thẻ (`BoNhapLernbuch::DUOI_LOAI`). `slug`: chủ đề vừa là `key`; chủ đề nhỏ là `key` + `-` + `SLUG_LOAI[loại]` (hai hằng này đổi thành `public`). `slug` đã thuộc chủ đề mang mã khác → mã `slug_taken`. `name_vi` = `title_vi`. Tìm lại bằng `code`.
- Thẻ có `topic` là `@mã`: mã phải là chủ đề nhỏ đang có và cùng `collection` với thẻ, không thì `missing_ref` hoặc `topic_collection`.
- Chủ đề không có thẻ nào được chọn thì không tạo. `title_de` và `level` của chủ đề chưa có cột: nằm trong `data.goc`.

**Thẻ.** Tìm theo (`lang` de, `collection`, `card_key` = `key`), chỉ thẻ hệ thống (`owner_user_id` rỗng).

| Trường trong file | Cột |
| --- | --- |
| `front` | `front`; chữ đầu là der, die, das thì `article` |
| `gender` | `gender` (`pl` → `p`) |
| `pos` | `pos`: `noun`, `verb`, `adj`, `adv`, `phrase` giữ nguyên; còn lại `other` |
| `plural`, `forms` | `forms`: danh từ lấy `plural`; có `forms` thì các giá trị ghép bằng " · " |
| `level` | `level` 1 đến 6; `level_min` = `level_max` = `level` khi tạo mới |
| `note_vi` | `note` |
| `lemma`, `tags`, `source_ref`, `origin` | `extra` (`lemma`, `tags`, `source_ref`, `origin`) |
| `meanings.vi`, `meanings.en` | `card_translations`: các nghĩa ghép bằng "; ", `is_verified` 0 |
| `examples` | `card_examples`: `sort` theo thứ tự, `sentence` = `de`, `translations` = `{"vi": …}`, `is_manual` 1 khi `origin` là `written` |

`search_text` bằng `NoiDung::chuTim`; `word_forms` bằng `BoNhapLernbuch::cacDang` cộng một dòng `lemma` khi file có `lemma`. Khi sửa thẻ cũ: chỉ đụng các cột ở bảng trên; nghĩa của thứ tiếng file không có (vd `zh`), hình, mẹo, cloze giữ nguyên.

**Ngữ pháp.** Bài tìm theo `slug` = `key` (`lang` de, `base_lang` vi); `title` = `title_vi`; `sort` = 90.000 + thứ tự trong file. Chương: tìm `grammar_chapters` có mã bắt đầu bằng `<cấp>-` và `name_vi` bằng `chapter` (không phân biệt hoa thường); không có thì tạo mã `<cấp>-<số>`, số = số lớn nhất của cấp đó (tối thiểu 9) cộng 1. Khối: `text` → tách theo dòng trống, mỗi đoạn một `{"t": "p", "x": …}`; `example` → `{"t": "ex", "x": de, "L": {"vi": vi}}`; `table` → `{"t": "tbl", "rows": …}` với mỗi ô là `[chữ, 1, 1]`. Trước khi viết, đọc `lib/nguPhap.ts` (hàm `rich`) và `KhoiNguPhap.tsx`: nếu chữ đậm `**…**` không được hiểu thì bỏ dấu `**` lúc đổi.

**Bài tập.** Câu tìm theo `sig` = `key`. Bộ tìm theo `slug` = `set`; bộ mới: `section` `level`, `level` = cấp thấp nhất của các câu, `grammar_lesson_id` khi mọi câu của bộ cùng trỏ một bài, `title` = tên bài đó hoặc `source.title`, `group_name` = `source.title`. Kiểu câu (dạng lưu xem `NoiDungThuSeeder` dòng 183 đến 193 và `BaiTap::mot`):

| `type` | `kind` | Đổi |
| --- | --- | --- |
| `choice` | `mc` | `choices` giữ nguyên; `___` trong đề thành `____` |
| `gap` | `fill` | `___` thành `____` |
| `order` | `order` | `prompt` rỗng; `answers` bỏ dấu cuối câu; `extra.tokens` = các từ của đáp án đầu, xếp theo bảng chữ cái |
| `translate` | `fill` | `extra.label` "Dịch sang tiếng Đức"; đọc `ChayBai.tsx` xem câu `fill` không có `____` có ô nhập không, không có thì thêm " ____" vào cuối đề |

`explain_vi` → `explanation`. Câu `grammar` là `@slug` thì bài phải có, không thì `missing_ref`.

**Động từ.** Tìm theo (`lang`, `infinitive`). `meanings` = `{"vi": các nghĩa ghép "; "}`; `form_du`, `form_er` từ `praesens`; `preterite`, `perfect`; `auxiliary` theo chữ đầu của `perfekt` (`hat` → haben, `ist` → sein); `conjugation` = `{"pres": [ich, du, er, wir, ihr, sie]}`; `card_id` tìm như `ghiDongTu` (dòng 914 đến 942). Kiểm `BangChia` trong `DongTu.tsx` hiện được khi chỉ có `pres`.

**Hành động của từng mục.** Chưa có dòng đích → `create`. Có và mọi trường file quản lý giống nhau → `same`. Khác → `update`, `diff` ghi từng trường (`meanings.vi`, `examples`, `blocks` so cả khối). Dòng đích đang `archived` → `update` kèm trường `status: archived → published`. Khoá của `item_key`: thẻ, bài, câu là `key`; chủ đề và chương là `code`; bộ là `set`; động từ là `infinitive`.

### 1.5 Sáu bước và trạng thái

| Bước | Ai | Việc | Trạng thái sau |
| --- | --- | --- | --- |
| 1, 2. Kiểm tra, Chạy thử | `content.edit`, lúc tải lên, chạy ngay trong yêu cầu | `KiemTep` rồi `ChayThu`; ghi lượt, các mục, `stats`, `errors`, `meta.warnings` | có lỗi: `invalid` (không ghi mục); đạt: `checked` |
| 3. Duyệt | `content.review` | bỏ chọn mục không nhận (chỉ `card`, `grammar`, `exercise`, `verb`; chủ đề, chương, bộ đi theo mục dùng chúng), rồi bấm Duyệt | `approved` |
| 4. Nhập | `content.review` | job `ChayLuotNhap('nhap')` | `importing` → `imported` |
| 5. Audio | | trang hiện số từ mới đã có và chưa có file; người dùng chạy workflow `audio` | |
| 6. Xuất bản | `content.publish` | job `ChayLuotNhap('xuat_ban')` | `publishing` → `published` |
| Hoàn tác | `content.publish` (trước khi xuất bản: `content.review` là đủ) | job `ChayLuotNhap('hoan_tac')` | `undoing` → `undone` |

- Tải lên bị từ chối (không tạo lượt) khi cùng `source.code` còn một lượt ở `checked`, `approved`, `importing`, `imported`, `publishing`: "Nguồn này còn lượt nhập #N chưa xong."
- Không còn mục nào được chọn có `create` hoặc `update` thì không Duyệt được.
- Job giữ `Cache::lock('nhap-noi-dung', 600)`, làm cả việc trong một `DB::transaction`. Ném lỗi thì trạng thái thành `failed`, `errors` ghi một dòng mã `job`; lượt `failed` được bấm lại đúng bước vừa hỏng, hoặc Hoàn tác.
- Mỗi bước ghi nhật ký `nhap.tai_len`, `nhap.duyet`, `nhap.nhap`, `nhap.xuat_ban`, `nhap.hoan_tac` (trước và sau chỉ ghi trạng thái và số mục).

### 1.6 Nhập, xuất bản, hoàn tác

- **Nhập:** tạo nguồn nếu chưa có; mục `create` được chọn vào bảng đích với `status = 'draft'` (chủ đề, thẻ, bài, bộ, câu, động từ; chương không có trạng thái), `source_id` của lượt, `created_by` là người bấm; ghi `target_id`, `state = 'drafted'`. Mục `update` chưa đụng tới bảng đích. Mục không chọn và mục `same`: `state = 'skipped'`. Thứ tự: nhóm, chủ đề vừa, chủ đề nhỏ, thẻ và phần con, chương, bài, bộ, câu, động từ.
- **Xuất bản:** mục `drafted` thành `published` kèm `published_at`. Mục `update`: chép bản đang có vào `before` (cả nghĩa, câu ví dụ, dạng từ của thẻ), ghi bản mới, `version` cộng 1, `updated_by`; `state = 'applied'`. Cuối cùng đếm lại `topics.card_count` (`Topic::demLaiThe`) và `exercise_sets.item_count` của các dòng bị đụng. Ghi `meta.thieu_audio`: danh sách chữ chưa có file kèm lý do "chưa chạy workflow audio".
- **Hoàn tác trước khi xuất bản:** xoá hẳn các dòng `drafted` còn ở `draft` (và phần con); dòng đã bị ai đó sửa trạng thái thì để lại và đếm riêng. Nguồn do lượt này tạo mà không còn dòng nào dùng thì xoá.
- **Hoàn tác sau khi xuất bản:** dòng do lượt tạo thành `archived` (không xoá: có thể đã có người học); dòng `applied` được ghi lại từ `before`; đếm lại hai cột đếm. `state = 'reverted'`.
- Kết quả hoàn tác trả ba số: đã xoá, đã ẩn, đã trả về bản trước; trang hiện đúng ba số đó.
- Tải lại đúng file sau khi đã xuất bản: mọi mục là `same`, lượt mới ở `checked` với 0 mục tạo, 0 mục sửa.

### 1.7 Bộ nhập cũ và audio

- `BoNhapLernbuch` đang ẩn mọi chủ đề (dòng 480) và mọi thẻ đã xuất bản (dòng 549 đến 557) không có trong Lernbuch cũ. Sửa: bỏ qua dòng có trong `content_import_items` (`kind` tương ứng, `target_id` là dòng đó) và nhóm `n-moi`. Test trong `NhapLernbuchTest`: xuất bản một lượt nhập, chạy lại bộ nhập cũ, thẻ và chủ đề mới vẫn `published`.
- `AmThanh::chuThieu(string $giong, bool $caNhap = true): Generator`: các chữ cần đọc chưa có file của giọng đó, từ thẻ hệ thống đã xuất bản và, khi `$caNhap`, thẻ `draft` đang là `target_id` của một mục `card` ở `state = 'drafted'`. `AudioCanTao` dùng hàm này (kết quả cũ không đổi khi chưa có lượt nhập). `LuotNhap::audio($luot): array{co: int, thieu: list<string>}` dùng cho trang xem và cho `meta.thieu_audio`.
- Thẻ thiếu file vẫn đọc bằng giọng trình duyệt: đã có từ G1, chỉ thêm test.

### 1.8 Trang quản trị Nhập nội dung

`LuotNhapResource`, slug `nhap-noi-dung`, nhóm "Nội dung", tên mục "Nhập nội dung", cần `content.edit` (thiếu thì 403). Không có sửa, xoá. File mẫu: `BaoLois/` (bảng có lọc, trang xem có nút và nhật ký), `Nguons/Pages/CreateNguon.php` (trang tạo), `NhanViens/NhanVienResource.php` (`CheckboxList`).

- **Bảng:** lúc tải, tên file, nguồn, trạng thái (nhãn tiếng Việt: Có lỗi, Chờ duyệt, Đã duyệt, Đang nhập, Đã nhập (nháp), Đang xuất bản, Đã xuất bản, Đang hoàn tác, Đã hoàn tác, Hỏng), số mục tạo và sửa, người tải. Cột lúc tải `->sortable()`. Mới trước. Chỉ hiện `kind = 'json_v1'`.
- **Tải lên** (`CreateLuotNhap`): một ô `FileUpload` (`->storeFiles(false)`, nhận `.json`, tối đa 2 MB), nút **Kiểm tra và chạy thử**. Ghi đè `handleRecordCreation` gọi `LuotNhap::taiLen($user, $tenFile, $chu)` rồi chuyển tới trang xem. Bị từ chối (còn lượt dở) thì báo lỗi ở ô file.
- **Trang xem:** trạng thái; nguồn và quyền dùng; bảng số liệu bảy loại × (tạo, sửa, giống); lỗi và cảnh báo (mã, đường dẫn, câu chữ); danh sách mục theo loại (HTML tự dựng như `HoTroResource::luongTin`, chữ qua `e()`; mỗi loại tối đa 200 dòng đầu kèm tổng số; mục `update` hiện từng trường cũ → mới; mục bỏ chọn ghi "không nhận"); dòng audio "Đã có file: x/y từ mới" và tối đa 20 chữ còn thiếu.
- **Nút** (ẩn khi sai trạng thái hoặc thiếu quyền): **Chọn mục** (`checked`; hộp thoại có `CheckboxList` các mục `create`, `update` của bốn loại chọn được, `->searchable()->bulkToggleable()`), **Duyệt** (`checked`), **Nhập** (`approved`, và `failed` hỏng ở bước nhập), **Xuất bản** (`imported`; hỏi lại, lời hỏi ghi số từ chưa có audio), **Hoàn tác** (`checked`, `approved`, `imported`, `published`, `failed`; hỏi lại, nói rõ sẽ xoá hay ẩn). Trạng thái `importing`, `publishing`, `undoing`: không nút, dòng "Đang chạy, tải lại trang sau một phút."
- `FileUpload` hỏng trong test hoặc trên CI quá 2 lượt đẩy thì đổi sang ô dán nội dung (`Textarea`, cùng giới hạn 2 MB) và ghi ở mục 5.

### 1.9 Từ hay được tra bằng AI

`TrangTuHayTra`, slug `tu-hay-tra`, nhóm "Nội dung", cần `content.edit`. File mẫu: `TrangThongKeAi` (trang Blade, bảng có `caption`, `th scope`, vùng cuộn có `tabindex="0"`).

- `TuHayTra::danhSach(int $toiDa = 100)`: đọc `ai_cache` có `kind = 'lookup'` chưa hết hạn, gộp theo `response.lemma` (phân biệt hoa thường), số lần tra = tổng (`hits` + 1), lần tra gần nhất = `last_hit_at` hoặc `created_at` lớn nhất; xếp giảm theo số lần. Mỗi dòng kèm `co_the`: chữ thường của `lemma` có trong `word_forms.form` (`lang` de). Bản dùng để tạo thẻ là bản có `hits` lớn nhất.
- Bảng: từ (kèm mạo từ theo `gender`), loại từ, nghĩa đầu, số lần tra, lần gần nhất, và "Đã có thẻ" hoặc nút **Tạo thẻ nháp** (`wire:click`, cần `content.edit`).
- `TuHayTra::taoThe(string $hash, User $nguoi): Card`: thẻ `draft`, `collection` `vocab`, `card_key` `ai-` + `Str::slug(lemma)` (trùng thì trả thẻ đang có, không tạo thêm), `topic_id` rỗng, `source_id` của nguồn `ai_reviewed`, `front` kèm mạo từ, `forms` = `plural`, nghĩa `vi` ghép "; ", tối đa 4 câu ví dụ, `level` theo `response.level` nếu là A1 đến C2. Ghi nhật ký `the.tao_tu_ai`. Xong thì chuyển tới trang sửa thẻ (`TheResource`).
- Thẻ không có chủ đề không được xuất bản: `TheResource` báo lỗi ở ô chủ đề khi lưu `status = 'published'` mà `topic_id` rỗng (thêm nếu chưa có). AI không tự đưa gì vào kho thẻ: chỉ có đường này, và thẻ luôn bắt đầu ở `draft`.

### 1.10 Tổng quan

`TongQuanWidget` (lớp `Filament\Widgets\Widget`, `protected string $view`, rộng cả trang), đăng ký ở `AdminPanelProvider` thay cho `FilamentInfoWidget`; giữ `AccountWidget`. Số liệu lấy từ `TongQuan::so(User $nguoi)`, cảnh báo từ `TongQuan::canhBao(User $nguoi)`; mỗi khối chỉ hiện với người có quyền của khối đó. CI báo API của widget sai thì đổi thành trang Blade như `TrangThongKeAi` và đặt làm trang đầu, ghi ở mục 5.

| Khối | Quyền | Số liệu |
| --- | --- | --- |
| Người học | `users.view` | người đăng ký mới hôm nay và 7 ngày; số người có học theo từng ngày trong 7 ngày (`user_daily_stats`, gom ngày trong PHP theo giờ Việt Nam) |
| AI | `ai.manage` | `ThongKeAi::homNay()`: lượt so với trần, chi phí so với trần, lượt chấm phát âm, phút Azure của tháng |
| Hỗ trợ | `reports.handle`, `tickets.handle` | báo lỗi đang mở và đã nhận; yêu cầu đang mở |
| Nội dung | `content.edit` | lượt nhập đang chờ (`checked`, `approved`, `imported`); số chữ thiếu audio của thẻ đã xuất bản (`AmThanh::chuThieu`, không tính thẻ nháp, nhớ 10 phút bằng `Cache::remember`) |

Cảnh báo (mỗi cái một dòng trong vùng `role="alert"`, có liên kết tới trang xử lý; không có cảnh báo thì không có vùng này):

1. **Lỗi cấu hình AI** (mục tự kiểm 1): `HoiAi` gặp `LoiBoNoi::CAU_HINH` thì `Cache::put('ai:loi_cau_hinh', ['luc' => …, 'nha' => …], 86400)`, lượt gọi nhà cung cấp thành công kế tiếp thì `Cache::forget`. `BoChamAzure` trả 401, 403 thì `Cache::put('pron:loi_cau_hinh', …)` tương tự. Câu chữ: "AI báo lỗi cấu hình lúc … (khoá sai, thiếu khoá hoặc sai tên model)." Không hiện khoá.
2. **AI đang bật mà thiếu khoá** của nhà cung cấp đang chọn (`ChonBoNoi::khoa`), trừ khi đang chạy AI giả.
3. **Chạm trần** (mục tự kiểm 5): hôm nay (giờ Thái Bình Dương) có lượt `blocked`, hoặc lượt hay chi phí đã từ 80% trần.
4. **Chấm phát âm đang dùng bản dự phòng** vì số giây của tháng đã tới ngưỡng.
5. **Có job lỗi** (`failed_jobs` khác 0) và **có lượt nhập hỏng** (`failed`).

### 1.11 Sao lưu trước migration

- `php artisan app:sao-luu {--neu-co-migration} {--ten=} {--giu=7}`: file `storage/app/sao-luu/<YmdHis>-<ten>.sql.gz` (thư mục `storage` dùng chung giữa các bản).
  - `--neu-co-migration`: không còn migration chờ (so file của `migrator` với bảng `migrations`) thì in "Không có migration mới, không sao lưu" và thoát 0. Database chưa có bảng `migrations` (lần đầu) cũng thoát 0.
  - Tìm `mariadb-dump`, không có thì `mysqldump`; thiếu cả hai thì thoát 1 với "✘ Máy chủ không có mariadb-dump hay mysqldump".
  - Mật khẩu không nằm trên dòng lệnh: ghi file tạm quyền 0600 dạng `[client]` (host, port, user, password), truyền `--defaults-extra-file`, xoá file tạm trong `finally`. Tham số: `--single-transaction --quick --no-tablespaces --skip-lock-tables --default-character-set=utf8mb4 --result-file=<tạm>.sql <tên database>`. Chạy bằng `Process` (test bằng `Process::fake()`).
  - Đạt khi mã thoát 0, file lớn hơn 1 KB và có dòng `-- Dump completed`. Rồi nén bằng `gzopen` từng khối 1 MB, xoá file `.sql`, xoá các bản cũ ngoài `--giu` bản mới nhất. In tên file, dung lượng, số bản đang giữ; không in host, user, mật khẩu, nội dung lỗi của công cụ (chỉ in mã thoát).
  - Không chạy với kết nối không phải mysql, mariadb: in "bỏ qua" và thoát 0.
- `deploy/remote-deploy.sh`: ngay trước `== Migration` thêm `echo "== Sao lưu database (khi có migration mới, giữ 7 bản)"` và `php artisan app:sao-luu --neu-co-migration --ten="$NAME" -n`. Sao lưu hỏng thì deploy dừng, bản đang chạy giữ nguyên (đã có `trap`). `deploy/test_remote.py` thêm: lệnh sao lưu đứng ngay trước migrate; sao lưu hỏng thì `current` không đổi và bản dở bị xoá.
- `app:dung-luong` in thêm một dòng "Sao lưu: N bản, X MB".
- `docs/huong-dan-alwaysdata.md` thêm mục khôi phục: liệt kê bản (`ls ~/lernbuch/shared/storage/app/sao-luu`), lệnh `gunzip -c <file> | mysql -h mysql-lernbuch.alwaysdata.net -u <user> -p <database>` do người dùng tự gõ mật khẩu; ghi rõ khôi phục là ghi đè dữ liệu hiện tại.
- Chưa kiểm được trên alwaysdata có `mariadb-dump` hay không (tài liệu của họ chỉ nhắc lệnh `mysql`). Lần deploy đầu có migration của tuần này sẽ cho biết; thiếu thì deploy dừng với câu báo ở trên và không đổi gì.

## 2. Việc cần làm

Làm theo thứ tự. Mỗi đợt một lần đẩy. Trong lúc CI chạy thì làm việc kế tiếp.

### Đợt 1: kiểm tra và chạy thử

- [x] **T1. Migration và model.** 1.2. Hai model mới.
  - Kiểm bằng CI: bước "Khớp với schema.sql" và "Quy ước LoWo" phải đạt.
- [x] **T2. Trình kiểm tra.** `KhuonTep`, `KiemTep`, `tests/chung/nhap-kiem-tra.json`, test Python đọc file chung (1.3).
  - `NhapKiemTepTest` (mục 16): 24 ca của file chung, mỗi ca so đúng tập `[mã, đường dẫn]` của lỗi và của cảnh báo; file mẫu đạt, 0 cảnh báo; file 2 MB + 1 byte → `too_big`; gốc là mảng → `json`; schema có từ khoá lạ thì `KhuonTep` ném lỗi; mọi câu chữ không rỗng.
  - Chạy `cd import && python3 -m unittest test_validate_import.py` ở máy này trước khi đẩy.
- [x] **T3. Chạy thử.** `AnhXa`, `ChayThu` (1.4).
  - `NhapChayThuTest` (mục 16): file mẫu trên database chỉ có `seed.sql`: 4 thẻ, 1 bài, 4 câu, 1 động từ, 1 bộ, 1 chương, 1 nhóm, 1 chủ đề vừa, 2 chủ đề nhỏ đều là `create`; chạy thử không đổi dòng nào ở mọi bảng nội dung (đếm trước và sau); đổi nghĩa một thẻ đã có → `update` với đúng một trường trong `diff`; thẻ giống hệt → `same`; `@mã` không có → `missing_ref`; `@mã` khác loại thẻ → `topic_collection`; ba tầng chủ đề → `topic_depth`; `course` lạ → `course`; nguồn đã có với quyền khác → `source_license`; `slug` bị chiếm → `slug_taken`; từng dòng của hai bảng ánh xạ thẻ và bài tập có một khẳng định (`pl` → `p`, `___` → `____`, `order` có `tokens`, `translate` thành `fill`).
- [x] **Đẩy đợt 1.**

### Đợt 2: nhập, xuất bản, hoàn tác

- [x] **T4. Sáu bước ở máy chủ.** `LuotNhap`, `GhiNhap`, `ChayLuotNhap` (1.5, 1.6). Test dùng hàng đợi `sync`.
  - `NhapGhiTest` (mục 16): tải file mẫu → `checked`, số mục đúng; file lỗi → `invalid`, 0 mục, 0 dòng nội dung mới; Duyệt rồi Nhập: mọi dòng mới là `draft`, `GET /chu-de`, `GET /the/{id}`, `GET /ngu-phap`, `GET /bai-tap`, `GET /dong-tu` của người học chưa thấy gì mới; Xuất bản: người học thấy chủ đề, 4 thẻ (đủ nghĩa, câu ví dụ, tra được bằng dạng số nhiều), bài, bộ 4 câu (làm được, chấm đúng cả bốn kiểu qua `POST bai-tap/ket-qua` hoặc hàm chấm đang có), động từ; `card_count`, `item_count` đúng; mục `update` chỉ áp dụng lúc Xuất bản, `version` tăng 1, `before` có bản cũ; bỏ chọn một thẻ thì thẻ đó không vào; chủ đề chỉ có thẻ bị bỏ chọn thì không tạo; tải lại đúng file sau khi xuất bản → 0 tạo, 0 sửa; tải khi còn lượt dở cùng nguồn → bị từ chối; không còn mục nào để nhận → không Duyệt được; sai quyền ở từng bước → 403 hoặc ném lỗi quyền; gọi bước sai trạng thái → từ chối, không đổi gì; job ném lỗi giữa chừng → `failed`, không dòng nào được ghi (transaction), bấm lại thì xong; file có `origin: source` với nguồn `unknown` → `invalid`, mã `license`.
  - `NhapHoanTacTest` (mục 16): hoàn tác trước khi xuất bản xoá đúng số dòng nháp và phần con, nguồn mới cũng mất, các bảng trở về đúng số đếm ban đầu; hoàn tác sau khi xuất bản: dòng mới thành `archived`, dòng sửa trở về đúng từng cột và từng dòng con như trước, người học không còn thấy; ba số trả về khớp; dòng nháp đã bị sửa trạng thái bằng tay thì được giữ; hoàn tác hai lần → lần hai bị từ chối; nhật ký có đủ năm việc và không chứa nội dung thẻ.
- [x] **T5. Bộ nhập cũ và audio.** 1.7.
  - `NhapLernbuchTest` thêm ca ở 1.7. `NhapAudioTest` (mục 18): sau bước Nhập, `app:audio-can-tao` in đủ mặt trước của 4 thẻ nháp, không in chữ đã có file; đăng ký file cho 3 chữ (`app:audio-dang-ky` với manifest giả) thì `LuotNhap::audio` trả `co = 3` và đúng 1 chữ thiếu; xuất bản khi còn thiếu: `meta.thieu_audio` có chữ đó kèm lý do; `GET /the/{id}` của thẻ thiếu file trả `audio = null`, thẻ có file trả địa chỉ; chưa có lượt nhập thì kết quả `app:audio-can-tao` y như trước (test cũ `AmThanhTest` không sửa mà vẫn đạt); thẻ nháp không thuộc lượt nhập nào không bị tính.
- [x] **Đẩy đợt 2.**

### Đợt 3: trang quản trị

- [x] **T6. Nhập nội dung trong quản trị.** `LuotNhaps/` (1.8).
  - `NhapQuanTriTest` (mục 16): thiếu `content.edit` → 403 ở danh sách, trang tải, trang xem; tải file mẫu bằng `UploadedFile::fake()->createWithContent` → sang trang xem, thấy số liệu; file không phải JSON, file quá 2 MB → lỗi ở ô file, không tạo lượt có mục; `content_editor` không thấy nút Duyệt, Nhập, Xuất bản (`assertActionHidden`); `content_reviewer` đi hết Chọn mục, Duyệt, Nhập, Xuất bản, Hoàn tác bằng `callAction`; nút ẩn đúng theo trạng thái; trang xem hiện khác biệt cũ → mới của mục `update` và đã thoát HTML (thẻ có `<b>` trong nghĩa hiện như chữ); lời hỏi của Xuất bản ghi số từ thiếu audio.
- [x] **T7. Từ hay được tra bằng AI.** 1.9.
  - `TuHayTraTest`: gộp hai bản cache cùng `lemma` khác trình độ, số lần = tổng; `Essen` và `essen` là hai dòng; bản hết hạn không tính; từ đã có trong `word_forms` ghi "Đã có thẻ", không có nút; Tạo thẻ nháp: thẻ `draft`, đúng mạo từ, nghĩa, câu ví dụ, nguồn `ai_reviewed`, có nhật ký; bấm lần hai không tạo thẻ thứ hai; người học không thấy thẻ; thiếu `content.edit` → 403; lưu thẻ `published` không có chủ đề → lỗi ở ô chủ đề; cache có `response` hỏng (thiếu `lemma`) bị bỏ qua, trang không lỗi.
- [x] **T8. Tổng quan.** 1.10.
  - `TongQuanTest` (mục 1, 5 phần Tổng quan, và việc 10 của cổng nghiệm thu): từng số ở bốn khối đúng với dữ liệu dựng sẵn (người mới sát nửa đêm giờ Việt Nam nằm đúng ngày); người chỉ có `tickets.handle` chỉ thấy khối Hỗ trợ; bộ nối trả lỗi cấu hình qua `HoiAi` → có cảnh báo 1, lượt thành công kế tiếp → hết; Azure 401 → có cảnh báo, lượt chấm được → hết; AI bật, thiếu khoá, không phải AI giả → cảnh báo 2; một lượt `blocked` hôm nay → cảnh báo 3, lượt `blocked` hôm qua (giờ Thái Bình Dương) → không; 80% trần lượt → có, 79% → không; số giây tới ngưỡng → cảnh báo 4; một job lỗi, một lượt nhập `failed` → cảnh báo 5; không cảnh báo nào thì trang không có vùng `alert`; HTML của trang không chứa khoá (đặt khoá giả rồi `assertDontSee`).
- [x] **Đẩy đợt 3.**

### Đợt 4: sao lưu, test trình duyệt, tài liệu

- [x] **T9. Sao lưu.** 1.11.
  - `SaoLuuLenhTest` (`Process::fake()`): không có migration chờ → không gọi công cụ, mã 0; có → gọi đúng một lần, dòng lệnh không chứa mật khẩu (đặt mật khẩu giả có ký tự đặc biệt), file tạm đã bị xoá kể cả khi công cụ hỏng; công cụ thoát mã khác 0 → mã 1, không để lại file `.sql` hay `.gz` dở; file ra thiếu dòng `-- Dump completed` → mã 1; thiếu cả hai công cụ → mã 1 và đúng câu báo; đang có 9 bản thì sau khi chạy còn 7 bản mới nhất; file `.gz` giải nén ra đúng nội dung; kết nối sqlite → bỏ qua, mã 0; đầu ra không có host, user, mật khẩu.
  - `python3 -m unittest deploy/test_remote.py` ở máy này trước khi đẩy.
- [x] **T10. Test trình duyệt và tài liệu.**
  - `tests/e2e/quan-tri.spec.ts`: thêm `['nhap-noi-dung', '/admin/nhap-noi-dung', null]`, `['nhap-tai-len', '/admin/nhap-noi-dung/create', null]`, `['tu-hay-tra', '/admin/tu-hay-tra', null]`. Trang `tong-quan` đã có trong danh sách: phải đạt axe ở sáng, tối, hai cỡ.
  - `tests/e2e/nhap.spec.ts` (mục 16; chỉ chạy ở dự án `may-tinh`, vì hai cỡ màn hình dùng chung database và chung khoá của file mẫu): nhân viên thử tải `import/vi-du-a1-essen.lernbuch.json`, thấy số liệu, Duyệt, Nhập, thấy "Đã nhập (nháp)" và dòng audio (chọn file bằng `setInputFiles` trên `input[type=file]` của ô tải); axe sáng và tối ở trang xem; `chupDu`; rồi Hoàn tác. Không bấm Xuất bản trong test trình duyệt: nội dung mới hiện ra sẽ làm lệch các test khác đang chạy song song; phần xuất bản đã có ở `NhapGhiTest`.
  - `docs/nhap-noi-dung.md` (mới, cho người dùng, tối đa 60 dòng): sáu bước trong trang quản trị, ai bấm được nút nào, chạy workflow `audio` ở bước 5, hoàn tác làm gì trước và sau khi xuất bản, Từ hay được tra bằng AI. `import/huong-dan-claude.md`: thêm một dòng "Chủ đề tối đa 2 tầng; `@mã` của chủ đề cha phải là một nhóm, `@mã` ở thẻ phải là chủ đề nhỏ cùng loại thẻ". README: mục Nhập nội dung và mục Sao lưu, mỗi mục 3 đến 5 dòng. `docs/huong-dan-lam-viec.md`: thêm bảng "Có thêm từ tuần 4" vào mục 4 và các bẫy mới vào mục 5.
- [x] **Đẩy đợt 4**, thông điệp commit có `[anh]`.

## 3. Mục tự kiểm và file test

| Mục | Nội dung | File |
| --- | --- | --- |
| 16 | Nhập JSON | `NhapKiemTepTest`, `import/test_validate_import.py`, `NhapChayThuTest`, `NhapGhiTest`, `NhapHoanTacTest`, `NhapQuanTriTest`, `tests/e2e/nhap.spec.ts` |
| 18 | Audio cho thẻ mới | `NhapAudioTest`; chạy workflow `audio` thật thuộc cổng nghiệm thu của người dùng |
| 1, 5 | Cảnh báo ở Tổng quan | `TongQuanTest` |
| | Từ hay được tra, sao lưu (không có số mục) | `TuHayTraTest`, `SaoLuuLenhTest`, `deploy/test_remote.py` |

Để tuần 5: mục 19 đến 22; 5 lượt đọc thật của mục 13; `tu_kiem_g2.py` và `docs/tu-kiem-g2.json`; `docs/bao-cao-g2.md`; `docs/huong-dan-ai.md`; ảnh và file zip; cổng nghiệm thu.

## 4. Xong tuần 4 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đều đạt trên commit cuối của `work/g2-tuan4`.
3. Không đụng `main`, không chạy deploy, không đọc hay ghi `.env`, không cầm giá trị khoá nào.
4. Báo người dùng tối đa 8 dòng: số test mới của mục 16, 18 và của Tổng quan; những gì đã đổi so với file này (mục 5); việc cần người dùng làm (soạn hoặc chọn file cho lượt nhập đầu, thử sáu bước với file mẫu sau khi deploy, xem lần deploy đầu có sao lưu được không); phần để tuần 5; hỏi có đưa tuần 4 lên `main` không, nói rõ lần deploy này có migration và sẽ chạy sao lưu lần đầu.

## 5. Ghi chú

Mỗi quyết định tự chọn ngoài file này ghi một dòng ở đây: ngày, việc, chọn gì, vì sao.

- 29/11 (Fable, lúc soạn file): kế hoạch G2 gộp phần nhập nội dung và phần hoàn thiện vào tuần 4. Phần nhập lớn bằng cả tuần 3, nên tách: tuần 4 là file này, tuần 5 là rà soát, tự kiểm 22 mục, báo cáo và nghiệm thu (G1 cũng có tuần 5).
- 29/11 (Fable): chủ đề, chương, bộ bài tập không chọn riêng ở bước Duyệt, chúng đi theo mục dùng chúng, để không có chủ đề rỗng. Chủ đề trong file tối đa 2 tầng; chủ đề gốc vào nhóm "Nội dung mới", biên tập viên chuyển nhóm sau trong trang Chủ đề.
- 29/11 (Fable): `title_de` của chủ đề, `origin` của câu ví dụ chưa có cột; giữ nguyên văn trong `content_import_items.data.goc`, không mất. Thêm cột khi G3 làm đa ngôn ngữ.
- 29/11 (Fable): kiểu `translate` lưu thành `fill` vì app chưa có kiểu câu dịch. Bảng chia của động từ nhập mới chỉ có Präsens đủ sáu ngôi, hai thì kia chỉ có một dạng.
- 29/11 (Fable): test trình duyệt không bấm Xuất bản (lý do ở T10). Sao lưu là bản dump nén trong `storage` dùng chung, tính vào 1 GB của gói Free; 7 bản ước khoảng 50 đến 70 MB, tuần 5 đo lại ở mục 21.
- 29/11 (Opus): `@mã` ở thẻ trỏ mã chủ đề gốc như hướng dẫn cho Claude (`@f0123`), còn trên web chủ đề nhỏ mang đuôi loại thẻ (`f0123.v`): chạy thử tìm `@mã` + đuôi của loại thẻ trước, rồi mới tới đúng `@mã`. Schema không cho dấu chấm trong `@mã` nên không viết thẳng được `@f0123.v`.
- 29/11 (Opus): sửa động từ đã có thì chỉ thay `pres` trong bảng chia và `vi` trong nghĩa, giữ các thì và thứ tiếng khác của bộ nhập cũ; thẻ sửa thì giữ nghĩa của thứ tiếng file không có.
- 29/11 (Opus): `BoNhapLernbuch` xoá dòng của nguồn không có quyền bán ở mọi bảng; nguồn của lượt nhập file mới được ghi "chưa rõ quyền" (chỉ dữ kiện, câu tự viết) nên chạy lại bộ nhập cũ sẽ xoá mất. Sửa: bộ nhập cũ chỉ xoá theo các nguồn của chính nó (mã trong `NGUON_THE`, `NGUON_BO_BAI_TAP`).
- 29/11 (Opus): nhật ký các bước ghi lúc nhân viên bấm (trong yêu cầu), không ghi trong job, vì job không có người đăng nhập.
- 29/11 (Opus): form thẻ chưa có ô chủ đề, nên thẻ nháp tạo từ Từ hay được tra không bao giờ xuất bản được. Thêm ô "Chủ đề nhỏ" (chỉ chủ đề tầng 3), bắt buộc khi trạng thái là đã xuất bản; lưu thì đếm lại cả chủ đề cũ và mới.
- 29/11 (Opus): thứ tự "xếp sau cùng" của chương mới là `30000 + n` (cột `grammar_chapters.sort` là SMALLINT, `90000` tràn); chủ đề, bài, bộ bài tập vẫn `90000 + n` (cột INT).
- 29/11 (Opus): khối Tổng quan vẽ cùng trang (không tải sau) để cảnh báo hiện ngay; nút xoá giá trị của ô chọn kiểu Filament được nới lên 24px trong theme admin (axe `target-size` ở trang sửa thẻ); nút xác nhận của Duyệt có nhãn riêng "Duyệt ngay".
- 29/11 (Opus): `app:sao-luu` đổi được thư mục bằng `config('sao_luu.thu_muc')` (chỉ test dùng); sao lưu hỏng thì không in lỗi của công cụ, chỉ mã thoát.
