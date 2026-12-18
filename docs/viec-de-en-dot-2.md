# Đức–Anh đợt 2: khoá học theo chương (máy chủ) và bài tập dạng mới

Viết 18/12/2026 cho Opus, theo lộ trình `docs/lo-trinh-de-en.md` (người dùng duyệt 17/12). Nhánh `work/du-lieu-de-en`. **Không đưa lên `main` khi người dùng chưa đồng ý.** Đợt 1 (`docs/viec-de-en-dot-1.md`) đã lên `main` và web thật 18/12; 8.495 từ đã nhập.

Sau đợt này người dùng nhập được 72 chương, 216 bài ngữ pháp tiếng Anh (A1 đến C2) và 13.479 câu bài tập. Người học thấy ngay: bài ngữ pháp mới ở thư viện Ngữ pháp, nút "Luyện tập bài này" chạy được mọi dạng câu. Màn Khoá học là đợt 3.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc: file này; mục 1 và 2 của `docs/huong-dan-lam-viec.md`; bảng "Ai đang giữ gì" và mục "Yêu cầu" của `docs/phoi-hop.md` trên `origin/main`. **Không đọc lại lộ trình, không đọc file việc đợt 1** (điều cần đã chép ở đây). **Không mở thư mục dữ liệu của người dùng và nhánh `work/raw-lernweb`**: hình dạng dữ liệu và mọi con số ghi ở mục C1; chúng đã được đếm trên dữ liệu thật ngày 18/12.
2. Mỗi bước chỉ mở file ở cột "Sửa" và "Đọc làm mẫu", chỉ đoạn quanh số dòng đã ghi (số dòng theo `main` ngày 18/12, commit `1aa75b8`; lệch thì `grep` tên hàm). `BaiTap.php` 819 dòng, `ChayBai.tsx` 884 dòng, `GoiTuVung.php` 545 dòng: chỉ đọc hàm được nêu tên.
3. Đẩy bốn lần (sau bước 2, 3, 5, 7). Trong lúc CI chạy thì làm bước kế. Đọc CI bằng `python3 tools/ci/xem_ci.py --cho`. PHP không chạy được ở máy Claude (chỉ `php -l`); Vitest, `tsc`, `eslint` chạy được tại chỗ: chạy đúng file vừa sửa, không chạy cả bộ.
4. Một migration duy nhất (bước 1). Sửa `schema.sql` cùng lúc; CI có bước so migration với `schema.sql`.
5. Mẫu test tự viết, **không chép câu nào từ dữ liệu thật** (repo công khai từ 18/12).
6. Thiếu chi tiết thì chọn cách giống code đang có và ghi một dòng vào mục "Ghi chú khi làm" cuối file. Không hỏi người dùng, trừ việc đưa lên `main`.
7. Không dùng agent phụ, không chạy prettier lên cả file. Xếp `use` bằng `/tmp/sapuse.py <file>` nếu còn; không còn thì xếp tay theo Pint.

### Bảng việc

| # | Việc | Sửa | Đọc làm mẫu | Test |
| --- | --- | --- | --- | --- |
| 0 ✅ | Sửa dòng của mình trong `docs/phoi-hop.md` (việc, file đang giữ thật). Ghi một dòng ở mục "Yêu cầu" gửi phiên Xoá nội dung (mục A4) | `docs/phoi-hop.md` | | |
| 1 ✅ | A: migration, `schema.sql`, ba model mới | `database/migrations/2027_04_20_000001_khoa_hoc_chuong.php` (mới), `database/sql/schema.sql`, `app/Models/{CourseChapter,CourseSection,CourseBlock}.php` (mới), `ExerciseSet.php` (dòng 26, 33), `Exercise.php` (dòng 27) | `2027_04_13_000001_anh_moi_ngay.php` (tạo bảng), `2027_04_06_000001_dang_cau_hoi_giai_thich.php` (thêm cột), `app/Models/GrammarChapter.php` | bước so schema của CI |
| 2 ✅ | B: câu mở, câu tự chấm, ngữ cảnh ở máy chủ. **Đẩy lần 1** | `app/Support/LuyenTap/BaiTap.php` (`danhSach` 142, `phien` 218, `COT_CAU` 258, `dungCau` 288, cột trong `cauSai` 349, `cauCham` 522, `ghiKetQua` 567, `chamCau` 667), `Api/V1/BaiTapController.php` (`ketQua` 112) | | `tests/Feature/BaiTapCauMoTest.php` (mới); sửa kỳ vọng ở `LuyenTapApiTest.php` nếu CI báo |
| 3 ✅ | C: gói `khoa-hoc` của `app:nhap-lernweb`, mẫu test, workflow, tài liệu nhập. **Đẩy lần 2** | `app/Support/NhapLernweb/{GoiKhoaHoc,ChuyenBaiTap,ChuyenVanBan}.php` (mới), `NhapLernweb.php` (dòng 14), `tests/fixtures/lernweb/raw_v7/chapters/{K01,K03}.json`, `.github/workflows/nhap-lernweb.yml` (dòng 13), `docs/nhap-noi-dung.md` | `GoiTuVung.php`: `chay` (53), `napChuong` (101), `ghiLo` (384), `giongCu` (468); `NguonMacDinh::bao` | `tests/Unit/ChuyenBaiTapLernwebTest.php`, `tests/Feature/NhapLernwebKhoaHocTest.php` (mới; helper ở `NhapLernwebTuVungTest.php` dòng 19 đến 46) |
| 4 ✅ | D1, D2: khối markdown và thư viện Ngữ pháp tới C2 | `resources/js/app/lib/md.ts`, `components/VanBanMd.tsx` (mới), `components/KhoiNguPhap.tsx` (switch dòng 262), `lib/baiTap.ts` (kiểu `Khoi` dòng 30), `screens/luyenTap/NguPhap.tsx` (dòng 27, 36), `BaiTap.tsx` (dòng 22), `app/Models/GrammarLesson.php` (dòng 27), `resources/views/cong-khai/_khoi.blade.php` | `Bang` trong `KhoiNguPhap.tsx` (dòng 102) để dùng lại lớp CSS | `lib/md.test.ts`, `components/VanBanMd.test.tsx` (mới); một ca ở `CongKhaiNguPhapTest.php` |
| 5 ✅ | D3: màn chạy bài nhận câu mở, tự chấm, ngữ cảnh. **Đẩy lần 3** | `screens/luyenTap/ChayBai.tsx` (`SauTraLoi` 90, `MotCau` 265, `ChayBai` 462), `LamBai.tsx` (`gui` 64, `tuCau` 87, `LamBai` 109), `lib/baiTap.ts` (`CauBaiTap` quanh dòng 93, `KetQuaGui`), `i18n/vi.ts`, `en.ts` (cuối nhóm `lamBai`) | | `screens/luyenTap/CauMo.test.tsx` (mới; khung chép từ `TiengAnh.test.tsx`) |
| 6 ✅ | E: quản trị | `app/Filament/Resources/ChuongKhoaHocs/**` (mới), `BoBaiTaps/BoBaiTapResource.php`, `NguPhaps/NguPhapResource.php` (không cần sửa nếu chỉ dựa `LOAI_KHOI`) | `Nguons/NguonResource.php`; ô chỉ đọc `mau_gioi_tu` trong `Thes/TheResource.php` | `tests/Feature/QuanTriKhoaHocTest.php` (mới, ngắn) |
| 7 ✅ | Kiểm chung, tài liệu (mục 7). **Đẩy lần 4**, báo người dùng (mục 8) | | | |

**Không làm đợt này:** API và màn Khoá học, bảng `user_block_progress`, đánh dấu xong, lọc theo tuyến (đợt 3); âm thanh bài nghe (đợt 7); thư mục `raw_v7/practice/`, bài "transfer", "review_pool" (dữ liệu tự ghi là nháp); file `lernbuch-import` nhận tiếng Anh (đợt 1b); đổi `courses.level_max` hay hằng `CAC_CAP` của app; dịch sang tiếng Việt; test trình duyệt mới (đợt 3 viết cùng màn Khoá học).

## 1. Quyết định của đợt này

1. Giao diện chỉ còn một (L) từ 17/12: không viết hai nhánh `laGiaoDienL()` cho code mới.
2. Thân bài của dữ liệu là markdown (bảng, chữ đậm, chữ nghiêng, danh sách, trích dẫn). **Giữ nguyên markdown trong database**, app vẽ bằng một bộ vẽ nhỏ tự viết (`VanBanMd`, mục D1). Không thêm gói npm.
3. Mỗi khối Grammatik thành một bài `grammar_lessons` (`base_lang = en`) gồm khối `h2` và khối kiểu mới `md`. Mỗi khối có bài tập thành một `exercise_sets` (`section = course`): 720 bộ.
4. Bộ `course` **không hiện ở thư viện Luyện tập và không vào Luyện nhanh** (720 bộ sẽ làm ngập thư viện). Người học tới bộ qua bài ngữ pháp (216 bộ của bài) và, từ đợt 3, qua màn Khoá học.
5. Câu mở (`write`, `say`) là dạng mới `open`: không chấm, không cộng xu. Câu máy không chấm chắc (`transform`, ô nhiều chỗ trống, đáp án mở) là `fill` có cờ `self`: khớp đáp án mẫu thì đúng; không khớp thì người học xem mẫu và tự bấm đúng hay sai. Tự bấm đúng được tính là đúng nhưng **không cộng xu**.
6. Dòng `courses` mới `deutsch-a1-c2` do lệnh nhập tạo (không nằm trong migration): `target_lang = de`, `base_lang = en`, `meaning_langs = ["en","vi","zh"]`, `title = Deutsch A1–C2`, `level_min = 1`, `level_max = 6`, `status = published`, `sort = 2`. `KhoaHoc::hienTai` vẫn trả khoá `tieng-duc` (sort 1) nên không màn nào đổi.
7. Bảng `user_block_progress` để đợt 3 tạo (cần chốt cùng API).

## 2. Phần A. Database (bước 1)

Mọi bảng mới theo lệ của kho: không khoá ngoại, thời gian INT Unix, đủ sáu cột audit (`created_at`, `created_by`, `updated_at`, `updated_by`, `deleted_at`, `deleted_by`) kèm chỉ mục như các bảng khác. Thêm ở cuối `schema.sql`. CI dựng database từ `schema.sql`, chạy migration rồi so (phải 0 khác biệt), sau đó chạy migration xuống hết: hàm `down` phải bỏ đủ ba bảng và hai cột.

### A1. `course_chapters`

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | SMALLINT UNSIGNED AI | |
| `course_id` | INT UNSIGNED NOT NULL | |
| `code` | VARCHAR(16) ascii_bin NOT NULL | `K01` |
| `level` | TINYINT UNSIGNED NOT NULL | 1 đến 6 |
| `sublevel` | VARCHAR(8) ascii NULL | `A1.1` |
| `title_de` | VARCHAR(200) NOT NULL | |
| `title_en`, `title_vi` | VARCHAR(200) NULL | |
| `hours` | TINYINT UNSIGNED NULL | |
| `topic_id` | INT UNSIGNED NULL | chủ đề `lw-k01` của đợt 1 |
| `grammar_chapter_id` | SMALLINT UNSIGNED NULL | |
| `meta` | JSON NULL | `goethe`, `grammar`, `topics`, `theme`, `routes` |
| `access_tier` | TINYINT UNSIGNED NOT NULL DEFAULT 2 | |
| `status` | VARCHAR(20) ascii NOT NULL DEFAULT 'draft' | |
| `source_id` | SMALLINT UNSIGNED NULL | |
| `sort` | INT NOT NULL DEFAULT 0 | |
| `published_at` | INT UNSIGNED NULL | |

Khoá: `UNIQUE uq_course_chapters (course_id, code)`, `KEY ix_cchapters_browse (course_id, status, level, sort)`.

### A2. `course_sections`

`id` INT UNSIGNED AI; `chapter_id` SMALLINT UNSIGNED NOT NULL; `code` VARCHAR(16) ascii_bin NOT NULL (`K01.S01`); `kind` VARCHAR(16) ascii NOT NULL (`overview`, `lesson`, `pronunciation`, `culture`, `skills`, `selftest`); `lesson_code` VARCHAR(8) ascii NULL (`K01A`); `title_de` VARCHAR(200) NOT NULL; `title_en` VARCHAR(200) NULL; `intro` TEXT NULL (markdown); `topic_id` INT UNSIGNED NULL (chủ đề `lw-k01a`); `sort` SMALLINT NOT NULL DEFAULT 0. Khoá: `UNIQUE uq_course_sections (chapter_id, code)`.

### A3. `course_blocks`

`id` INT UNSIGNED AI; `chapter_id` SMALLINT UNSIGNED NOT NULL; `section_id` INT UNSIGNED NOT NULL; `code` VARCHAR(24) ascii_bin NOT NULL (`K01.S01.B04`); `kind` VARCHAR(12) ascii NOT NULL (`goals`, `vocab`, `dialog`, `grammar`, `exercises`, `text`, `reading`, `listening`, `script`, `writing`, `speaking`); `title_de` VARCHAR(200) NOT NULL; `title_en` VARCHAR(200) NULL; `body` TEXT NULL (markdown, dài nhất 9.899 ký tự); `visibility` VARCHAR(16) ascii NOT NULL DEFAULT 'always' (`always`, `after_submit`); `grammar_lesson_id` INT UNSIGNED NULL; `exercise_set_id` INT UNSIGNED NULL; `topic_id` INT UNSIGNED NULL; `meta` JSON NULL; `sort` SMALLINT NOT NULL DEFAULT 0. Khoá: `UNIQUE uq_course_blocks (chapter_id, code)`, `KEY ix_cblocks_section (section_id, sort)`, `KEY ix_cblocks_set (exercise_set_id)`, `KEY ix_cblocks_lesson (grammar_lesson_id)`.

### A4. Cột thêm và hằng

- `exercise_sets` thêm hai cột cuối bảng: `context` TEXT NULL (đoạn ngữ cảnh chung, markdown, hiện trên mọi câu của bộ) và `script` TEXT NULL (lời thoại bài nghe, markdown; ẩn sau nút cho tới khi có âm thanh ở đợt 7).
- `exercises` không thêm cột; sửa chú thích cột `kind` trong `schema.sql` thành `fill, mc, order, fix, open`. Khoá mới trong `exercises.extra`: `self` (bool), `ctx` (markdown), `mode` (`write`, `say`), `example` (bool), `grp` (mã nhóm như `Ü1`).
- `ExerciseSet::PHAN` thêm `'course' => 'Khoá học'`; `Exercise::DANG` thêm `'open' => 'Câu mở (có bài mẫu)'`; `GrammarLesson::LOAI_KHOI` thêm `'md'` (bước 4).
- Bảng mới cần có trong danh sách xoá của `app/Support/NhapNoiDung/XoaNoiDung.php` (dòng 27), file do phiên Xoá nội dung giữ: **không tự sửa**, ghi một dòng ở mục "Yêu cầu" của `docs/phoi-hop.md` (ba bảng `course_chapters`, `course_sections`, `course_blocks`) và ghi lại ở mục "Ghi chú khi làm".

## 3. Phần B. Câu mở, câu tự chấm, ngữ cảnh ở máy chủ (bước 2)

`ChamBaiTap` và bảng ca thử chung `tests/chung/cham-bai-tap.json` **không đổi** (luật so chữ giữ nguyên). Mọi thay đổi nằm ở `BaiTap.php` và controller.

1. **API một câu** (`dungCau`) thêm: `self` (bool), `ctx` (string hoặc null), `mode` (`write`, `say` hoặc null), `example` (bool), `grp` (string hoặc null), đọc từ `extra`; trong `set` thêm `context` và `script` (string hoặc null). Thêm hai cột `exercise_sets.context as set_context`, `exercise_sets.script as set_script` vào `COT_CAU` **và** danh sách cột riêng trong `cauSai` (đợt 1 đã vấp chỗ hai danh sách này).
2. **Nhận kết quả** (`ketQua`): thêm `items.*.self` (`sometimes`, `boolean`) và truyền xuống.
3. **Chấm** (`chamCau`): câu `open` không gọi `ChamBaiTap`, ghi `score = 2` kèm cờ `open`. Câu khác: chấm như cũ; nếu điểm chưa phải 2, câu có `extra.self = true` và người học gửi `self = true` thì thành 2 kèm cờ `self`. Câu không có `extra.self` thì bỏ qua `self` gửi lên.
4. **Ghi lượt** (`ghiKetQua`): `total` và `correct` chỉ đếm câu không phải `open`; xu = (số đúng trừ số đúng do tự chấm) nhân `XU_CAU`; kiểm "quá nhanh" theo số câu không phải `open`. Lượt chỉ toàn câu `open` vẫn ghi được (`total = 0`, không lỗi `khong_co_cau`). `user_exercise_stats` ghi cho mọi câu, câu `open` ghi là đúng (để lần sau không bị coi là câu chưa làm).
5. **Thư viện** (`danhSach`): bỏ bộ `section = course` ở cả truy vấn bộ và truy vấn đếm. **Luyện nhanh** (`phien`, nhánh không nêu bộ và không phải ôn câu sai, dòng 240): thêm điều kiện `section != course`. Ôn câu sai, lấy theo slug, tải bộ (`taiBo`) không đổi.
6. `NguPhap::danhSach` và `NguPhap::bai` không sửa: chúng đếm và liệt kê bộ theo `grammar_lesson_id`, bộ `course` của bài tự hiện ở trang bài.

Test `BaiTapCauMoTest.php` (tự tạo bộ `course` bằng `DB::table`): phiên trả đủ trường mới; lượt có câu `open` + `fill` thường + `fill` tự chấm cho đúng `total`, `correct`, xu; `self = true` ở câu không có cờ thì vẫn sai; lượt toàn `open` ghi được, xu 0; gửi lại cùng `uid` không ghi lần hai; thư viện và Luyện nhanh không có bộ `course`; trang bài ngữ pháp có bộ; ôn câu sai có câu `self` làm sai; `taiBo` có `context`.

## 4. Phần C. Gói `khoa-hoc` của `app:nhap-lernweb` (bước 3)

Chữ ký lệnh, mã thoát, cờ `--ghi`, `--ban-nhap`, `--nguon-ma`, `--json`, cách xuất bản theo quyền dùng của nguồn: **như gói `tu-vung`** (xem `GoiTuVung::chay`). Nguồn mặc định `lernweb-kurs` (đã có trong `NguonMacDinh::DS`). Đăng ký ở `NhapLernweb::GOI`. Workflow: thêm `khoa-hoc` vào `options` của ô `goi`.

Ba lớp: `GoiKhoaHoc` (đọc, kiểm, ghi, báo cáo), `ChuyenBaiTap` (hàm tĩnh thuần: một nhóm bài tập thành các dòng `exercises`; test đơn vị), `ChuyenVanBan` (hàm tĩnh thuần: tách tiêu đề, làm sạch chữ, khối Grammatik thành khối bài ngữ pháp).

Chạy hai lượt để không giữ 13.479 câu trong bộ nhớ (máy chủ 256 MB): lượt 1 đọc từng file chương, chuyển, kiểm, đếm rồi bỏ; có lỗi hoặc không `--ghi` thì dừng ở đây. Lượt 2 đọc lại từng chương và ghi, **mỗi chương một transaction**.

### C1. Dữ liệu đọc: `raw_v7/chapters/K01.json` … `K72.json`

Mỗi file 95 đến 275 KB, `json_decode` cả file được. Tổng: 72 chương, 577 phần, 1.791 khối, 2.959 nhóm bài tập, 13.479 câu.

```json
{"meta": {"id": "K01", "title_de": "Hallo!", "title_en": "Hello!", "level": "A1.1", "hours": 8,
          "goethe": ["…"], "grammar": ["…"], "topics": ["…"]},
 "curriculum_links": {"theme": "Identität und Begrüßung"},
 "sections": [{"title": "K01A · Guten Tag! — Greeting and introducing yourself", "intro": ["dòng markdown"],
   "blocks": [{"block_id": "K01.S01.B04", "title": "Übungen · Exercises", "lines": ["dòng markdown"],
     "visibility": "after_submit",
     "exercises": [{"id": "Ü1", "group_id": "K01.S01.B04.Ü1", "type": "mc",
       "prompt": "Welche Begrüßung passt? — Which greeting fits?", "context_markdown": "", "block_context_markdown": "",
       "source_block_ids": [], "group_options": [{"id": "a", "text": "…"}],
       "items": [{"n": 1, "item_id": "K01.S01.B04.Ü1.01", "q": "…", "a": "a", "question_stem": "…",
                  "options": [{"id": "a", "text": "…"}], "answer_spec": {"mode": "option_id", "correct_option_id": "a"}}]}]}]}]}
```

Bỏ qua mọi khoá khác (`curriculum_links` ngoài `theme`, `review_status`, `asset_status`, `instruction` (luôn bằng `prompt`), `lines` của nhóm (luôn bằng `context_markdown`), `available_input_block_ids`, `source_visibility`, `group_option_parse_status`, trong `answer_spec`: `original`, `review_status`, `case_policy`, `normalization`, `do_not_auto_reject`, `not_an_exact_key`, `require_rubric`).

**Phần** (mỗi chương 8 phần theo thứ tự; riêng K18 có phần thứ 9). Mã phần `K01.S00` … theo vị trí (khớp với `block_id`). Kiểu theo tiêu đề:

| Tiêu đề bắt đầu bằng | `kind` | `title_de` / `title_en` |
| --- | --- | --- |
| `Überblick · ` | `overview` | tách ở ` · ` đầu tiên |
| `K01A · ` (mẫu `K\d\d[ABC] · `) | `lesson`, `lesson_code = K01A` | phần sau mã, tách ở ` — ` đầu tiên (216 tiêu đề đều có ` — `) |
| `Aussprache · ` | `pronunciation` | tách ở ` · ` |
| `Landeskunde · ` | `culture` | |
| `Vier Fertigkeiten · ` | `skills` | |
| `Selbsttest · `, `Mini-Test ` | `selftest` | `Selbsttest · Self-check — A2.1` cho `Selbsttest` / `Self-check — A2.1` |

`intro` là markdown (dài nhất 3.651 ký tự): nối các dòng bằng `\n`, cắt dòng trống đầu cuối; trống thì null. Tiêu đề lạ: lỗi.

**Khối**: tiêu đề chỉ có 11 loại, `kind` theo chữ trước ` · `: `Lernziele` → `goals` (216), `Wortschatz` → `vocab` (216), `Dialog` → `dialog` (216), `Grammatik` → `grammar` (216), `Übungen` → `exercises` (432), `Text` → `text` (135), `Lesen` → `reading` (72), `Hören` → `listening` (72), `Hörtext` → `script` (72), `Schreiben` → `writing` (72), `Sprechen` → `speaking` (72). Tiêu đề Hörtext có đuôi ` *(hide until after listening)*`: bỏ đuôi. Loại lạ: cảnh báo, ghi `text`. `visibility` chỉ có ở khối Hörtext (`after_submit`). Khối có bài tập: `exercises` 432, `reading` 72, `listening` 72, `writing` 72, `speaking` 72 (tổng 720).

**Markdown trong dữ liệu** chỉ gồm: bảng (dòng bắt đầu `|`, dòng thứ hai `|---|`), danh sách `- `, danh sách số `1. `, trích dẫn `> ` (kể cả dòng chỉ có `>`), `**đậm**`, `*nghiêng*`, `***đậm nghiêng***`. Không có tiêu đề `#`, link, HTML, ảnh, mã.

**Bài tập** theo dạng và cách chấm (`answer_spec.mode`):

| `type` | Câu | `mode` | Khoá dùng |
| --- | --- | --- | --- |
| `mc` | 3.337 | `option_id` | `question_stem`, `options[]` (2 đến 4), `correct_option_id`; 31 câu có `explanation_de` |
| `tf` | 1.836 | `boolean_label` | `q`, `correct_label` (`richtig`, `falsch`) |
| `match` | 1.198 | `group_option_id` | `q`, `correct_option_id`, `group_options` của nhóm |
| `gap` | 2.996 | `exact_candidates_with_manual_fallback` | `q` (một chỗ trống `___`), `candidates[]` (1 đến 5); 203 câu có `on_unlisted` |
| `gap` | 62 | `slot_tuple` | `q` (2 hoặc 3 chỗ trống), `accepted_tuples` (vd `[["fährt", "ab"]]`) |
| `transform` | 1.931 | `manual_review` | `q`, `model_variants[]` (1 đến 5) |
| `order` | 579 | `manual_review` | `q` các mảnh cách nhau ` / ` (574 câu) hoặc dấu phẩy (5 câu), `model_variants[]` |
| `order` | 52 | `group_option_id` | như `match` (xếp lượt lời hội thoại) |
| `write` | 371 | `open_response` | `q`, `model_answer` (dài nhất 2.819 ký tự); 28 câu `write`/`say` có `example_only` |
| `say` | 1.117 | `open_response` | `q`, `model_answer` |

- Nhóm có `group_options` (237 nhóm): `prompt` của nhóm luôn kết thúc bằng danh sách lựa chọn trong ngoặc, bắt đầu `(a: ` hoặc `(a) `. Cắt đuôi đó khỏi lời dặn.
- `context_markdown` có ở 359 nhóm (dài nhất 687 ký tự). `block_context_markdown` có ở 172 nhóm và **luôn bằng thân của khối chứa nó**: không lưu theo câu, lấy thân khối làm ngữ cảnh của bộ.
- 73 nhóm của khối Hören có `source_block_ids` trỏ khối Hörtext cùng phần.
- `item_id` và `group_id` không trùng trong toàn bộ dữ liệu. Một khối nhiều nhất 15 nhóm, 73 câu; một nhóm nhiều nhất 15 câu.

### C2. Chương, phần, khối

- Dòng `courses` theo quyết định 6 (tạo khi `--ghi` và chưa có; có rồi thì không sửa).
- `course_chapters` (khớp theo `course_id`, `code`): `level` từ hai chữ đầu của `meta.level` (`A1` → 1 … `C2` → 6), `sublevel = meta.level`, `title_vi` null, `hours`, `meta = {goethe, grammar, topics, theme, routes}`, `sort` = số chương, `status` và `published_at` như thẻ ở đợt 1, `source_id`. `routes`: đọc `raw_v7/pathways.json` (142 KB), khoá `routes[]` (15 tuyến: `id` như `R01`, `theme`, `steps[].chapter`); chương thuộc tuyến nào thì ghi `[{"id": "R01", "theme": "…"}]`. Thiếu file `pathways.json`: cảnh báo, `routes = []`.
- `topic_id` của chương = chủ đề `code = lw-k01`; của phần bài = `lw-k01a`; của khối `vocab` = chủ đề của phần. Chưa có chủ đề (chưa chạy gói `tu-vung`): để null và một cảnh báo chung "chạy gói tu-vung trước rồi chạy lại gói này".
- `course_sections`, `course_blocks` khớp theo `(chapter_id, code)`. `body` của khối = thân markdown (mọi loại khối, kể cả `vocab`, `dialog`, `script`); trống thì null. Khối `grammar` trỏ `grammar_lesson_id`; khối có bài tập trỏ `exercise_set_id`; khối `listening` ghi `meta = {"script": "<mã khối Hörtext>"}`.

### C3. Ngữ pháp

- `grammar_chapters` (khớp theo `lang`, `code`): một dòng mỗi chương, `code = A1-K01` (dạng `<cấp>-K<số>` để `NguPhap::cacChuong` đọc ra cấp; phần sau gạch không phải số nên `no = 0`), `name_en = name_vi = "K01 · Hallo! · Hello!"` (cột `name_vi` bắt buộc), `sort = 1000 + số chương`. Ghi id vào `course_chapters.grammar_chapter_id`.
- `grammar_lessons` (khớp theo `lang = de`, `base_lang = en`, `slug`): một bài mỗi khối Grammatik (216), `slug = lw-k01a-grammatik`, `chapter_id` = chương ngữ pháp trên, `level`, `role = core`, `is_public = 0`, `access_tier = 2`, `sort = số chương × 10 + (A = 1, B = 2, C = 3)`, `source_id`, `status`, `published_at`; đổi nội dung thì tăng `version`.
- Thân khối Grammatik gồm 3 đến 8 điểm đánh số, mỗi điểm mở bằng dòng `**1. Tên điểm.** chữ tiếp…` (mẫu `^\*\*(\d+)\. (.+?)\*\*\s*(.*)$`); 102 khối có vài dòng dẫn trước điểm 1. Chuyển thành `blocks`: phần dẫn (nếu có) là một khối `{"t": "md", "x": "…"}`; mỗi điểm là `{"t": "h2", "x": "Tên điểm"}` (bỏ dấu chấm cuối và mọi dấu `*`) rồi `{"t": "md", "x": "<chữ tiếp cùng dòng>\n<các dòng tới trước điểm kế>"}` (bỏ khối `md` rỗng). Khối không có điểm đánh số nào: một khối `md` duy nhất.
- Tên bài: `title = title_en = "K01A · " + các tên điểm nối bằng " · "`, quá 200 ký tự thì bỏ bớt điểm cuối và thêm ` …`. `title_de`, `title_vi` null. `summary = "Grammar of lesson K01A · <tiêu đề phần>"` (cắt 500).
- `grammar_lesson_links`: một dòng `kind = topic`, `target_topic_id` = chủ đề `lw-k01a` (khi có); không nhân đôi khi chạy lại.

### C4. Bộ bài và câu

**Bộ** (khớp theo `lang = de`, `base_lang = en`, `slug`): một bộ mỗi khối có bài tập.

| Cột | Giá trị |
| --- | --- |
| `slug` | mã khối viết thường, chấm thành gạch: `lw-k01-s01-b04` |
| `title`, `title_en` | khối của bài: `K01A · Übungen`; khối khác: `K01 · <title_de của phần> · <title_de của khối>` (vd `K01 · Vier Fertigkeiten · Lesen`) |
| `group_name` / `group_name_en` | `K01 · Hallo!` / `K01 · Hello!` |
| `section`, `level` | `course`; cấp của chương |
| `grammar_lesson_id` | bài ngữ pháp cùng phần, **chỉ** cho khối `exercises` của phần `lesson`; còn lại null |
| `context` | thân khối khi khác trống (thực tế: 72 Lesen, 60 Hören, 12 Schreiben, 8 Sprechen) |
| `script` | khối `listening`: thân của khối Hörtext mà `source_block_ids` trỏ tới (không có thì khối `script` cùng phần) |
| `item_count`, `sort` | số câu; `100000 + số chương × 1000 + thứ tự phần × 20 + thứ tự khối` |
| còn lại | `access_tier = 2`, `topic_id`, `needs_base_lang`, `session_size`, `description` null; `status`, `source_id` như thẻ |

**Làm sạch chữ của câu** (`ChuyenVanBan::chuCau`): `***x***` → `**x**`; `*x*` → `x` (bỏ nghiêng; app chỉ vẽ đậm trong đề); dãy hai gạch dưới trở lên → `____`. Với lựa chọn, đáp án, mảnh câu: bỏ hết dấu `*`. Ngữ cảnh (`ctx`, `context`, `script`) giữ nguyên markdown.

**Câu** (khớp theo `sig = "lw:" + item_id`, vd `lw:K01.S01.B04.Ü1.01`; `sort` = thứ tự trong khối; `status`, `source_id` như bộ). Mọi câu có `extra.instr` = lời dặn của nhóm (đã cắt đuôi lựa chọn, đã làm sạch), `extra.grp` = `id` của nhóm, `extra.ctx` = `context_markdown` khi có. Bỏ khoá rỗng khỏi `extra`.

| Dữ liệu | `kind` | `prompt` | `answers` | `choices` | `extra` thêm |
| --- | --- | --- | --- | --- | --- |
| `mc` | `mc` | `question_stem` | chữ của lựa chọn đúng | chữ các lựa chọn | `fixed: true`; `explanation` = `explanation_de` |
| `tf` | `mc` | `q` | `correct_label` | `["richtig", "falsch"]` | `fixed: true` |
| `match`, `order` kiểu `group_option_id` | `mc` | `q` | chữ của lựa chọn đúng trong `group_options` | chữ mọi `group_options` | `fixed: true` |
| `gap` một chỗ trống | `fill` | `q` | `candidates` | null | `case_sensitive: true`; có `on_unlisted` thì `self: true` |
| `gap` kiểu `slot_tuple` | `fill` | `q` | mỗi bộ nối bằng một dấu cách (`fährt ab`) | null | `case_sensitive: true`, `self: true`; `hint` = `Schreiben Sie die fehlenden Wörter der Reihe nach. — Type the missing words in order, separated by spaces.` |
| `transform` | `fill` | `q` | `model_variants` | null | `case_sensitive: true`, `self: true` |
| `order` có ` / ` | `order` | rỗng | `model_variants`, bỏ `.!?` cuối (như `AnhXa` dòng 145) | null | `tokens` = các mảnh; ngoặc đơn ở cuối `q` (vd `(Beginnen Sie mit …)`) cắt ra đưa vào `hint` |
| `order` không có ` / ` | `fill` | `q` | `model_variants` | null | `self: true` |
| `write`, `say` | `open` | `q` | `[model_answer]` | null | `mode: write` hoặc `say`; `example_only` thì `example: true` |

- Câu `order`: sau khi tách mảnh, nếu các từ của `ChamBaiTap::fold(ghép mảnh)` xếp theo thứ tự không bằng các từ của `fold` một đáp án nào thì đổi thành `fill` có `self: true`, `prompt = q` (đếm vào cảnh báo). Trên dữ liệu thật: 0 câu.
- Số câu mong đợi trên dữ liệu thật: `mc` 6.423, `fill` 4.994, `order` 574, `open` 1.488; có `self` 2.201.

### C5. Lỗi, chạy lại, báo cáo

- Lỗi (mã thoát 1, không ghi gì, báo mã chương, khối hoặc `item_id`): thiếu `meta.id`, `meta.level` lạ, tiêu đề phần lạ, `block_id` hoặc `item_id` trùng, `type` hoặc `mode` lạ, `mc` thiếu `options` hay `correct_option_id` không có trong lựa chọn, `group_option_id` mà nhóm không có `group_options`, câu thiếu `q` (trừ khi có `question_stem`), `gap` không có `candidates` lẫn `accepted_tuples`, `sig` quá 64 ký tự, tiêu đề quá 200, `hint` quá 500. File JSON hỏng hoặc không có file chương nào: mã 2.
- Chạy lại: so từng dòng với dòng đang có (như `giongCu`), đếm tạo, sửa, giữ nguyên cho từng bảng. Dòng `lw…` còn trong database mà không còn trong file: chỉ đếm và báo, không xoá. Nội dung đã xuất bản không bị kéo về nháp khi chạy lại với `--ban-nhap`.
- Báo cáo: số chương theo cấp; phần; khối theo `kind`; chương và bài ngữ pháp; bộ bài (có `context`, có `script`); câu theo `kind` và số câu `self`; tạo, sửa, giữ nguyên; nguồn; cảnh báo; lỗi. Một dòng nhật ký `noi_dung.nhap_lernweb` (gói `khoa-hoc`).

### C6. Mẫu để test

Mở rộng `tests/fixtures/lernweb/raw_v7/chapters/K01.json` và `K03.json` (đợt 1 chỉ đọc `meta` và `sections[].title` của hai file này: **giữ nguyên các tiêu đề đang có**, thêm phần còn thiếu cho đủ 8 phần ở K01; K03 để 4 phần cũng được). Nội dung tự viết, ngắn, đủ các ca: đủ 11 loại khối; khối Grammatik có dòng dẫn và 3 điểm, một điểm có bảng; đủ 8 `type` và 7 `mode`; `gap` có `on_unlisted`; `slot_tuple`; `order` có ngoặc ở cuối, `order` phẩy, `order` kiểu `group_option_id`; nhóm `match` có đuôi `(a: … | b: …)`; nhóm có `context_markdown`; khối Lesen có thân và `block_context_markdown`; khối Hören trỏ Hörtext; `example_only`; `explanation_de`; vài khoá thừa. Thêm `tests/fixtures/lernweb/raw_v7/pathways.json` hai tuyến.

Test `NhapLernwebKhoaHocTest.php` (viết helper riêng nhận tên gói, hoặc thêm tham số gói vào `nhapLernweb`): chạy thử không ghi dòng nào; `--ghi` tạo đúng dòng `courses`, chương, phần, khối theo `kind`, chương và bài ngữ pháp (khối `h2` + `md`, tên bài), bộ (`section`, `context`, `script`, `grammar_lesson_id`), câu của từng dạng theo bảng C4; đã chạy `tu-vung` trước thì có `topic_id` và `grammar_lesson_links`, chưa chạy thì null kèm cảnh báo; chạy lần hai 0 tạo, 0 sửa; sửa một câu trong file thì đúng một câu sửa; bỏ một câu thì được báo, không xoá; `--ban-nhap` ghi nháp; file hỏng mã 2; câu sai dạng mã 1 và không ghi gì; trang bài ngữ pháp (`/api/v1/ngu-phap/{slug}`) trả bài vừa nhập kèm bộ, phiên theo slug bộ trả câu có `instr`, `ctx`, `set.context`.

### C7. Tài liệu nhập

`docs/nhap-noi-dung.md`, trong mục "Nhập dữ liệu Lernweb (Đức–Anh)": thêm gói `khoa-hoc` (nhập gì, mã, chạy sau `tu-vung`, chạy lại an toàn, không cần chạy `audio`), các con số mong đợi ở C4 để người dùng so với báo cáo.

## 5. Phần D. App

### D1. Bộ vẽ markdown và khối `md` (bước 4)

- `lib/md.ts`: hàm thuần `tachMd(chu: string)` trả danh sách khối: `bang` (hàng đầu là tiêu đề khi dòng hai là `|---|`; hàng tiêu đề toàn ô trống thì bỏ), `ds` (không số, có số), `trich` (nội dung bên trong tách tiếp bằng chính hàm này), `doan` (các dòng liền nhau là một đoạn, mỗi dòng một dòng hiện). Hàm `manhMd(chu)` tách chữ trong dòng thành mảnh thường, đậm, nghiêng, đậm nghiêng. Chỉ nhận đúng tập ở mục C1; ký tự khác để nguyên. Không dùng `dangerouslySetInnerHTML`.
- `components/VanBanMd.tsx`: vẽ kết quả trên bằng thẻ `table`, `ul`, `ol`, `blockquote`, `p`, `strong`, `em`. Bảng nằm trong khung cuộn ngang (`overflow-x-auto`) và dùng lại lớp của `Bang` trong `KhoiNguPhap.tsx`. Prop `lang` tuỳ chọn.
- `KhoiNguPhap.tsx`: `case 'md'` vẽ `<VanBanMd chu={k.x} />`; kiểu `Khoi` thêm `{ t: 'md'; x: string }`. Khối `md` không qua `canNho`, `tachCau`.
- Máy chủ: `GrammarLesson::LOAI_KHOI` thêm `md`. `NguonDich::KHOI_CO_X` **không** thêm (khối `md` không dịch máy). `DoanNguPhap` không sửa (nhánh mặc định lấy `x`).
- `resources/views/cong-khai/_khoi.blade.php`: khối `md` vẽ bằng `Str::markdown($x, ['html_input' => 'escape', 'allow_unsafe_links' => false])` trong một `div` (bài nhập có `is_public = 0`, nhưng quản trị bật được).
- Test: `lib/md.test.ts` (bảng có và không có hàng tiêu đề, bảng có ô trống, hai loại danh sách, trích dẫn nhiều dòng có dòng `>` trống, đậm, nghiêng, đậm nghiêng, dấu `*` lẻ để nguyên, `___` để nguyên, chuỗi rỗng); `VanBanMd.test.tsx` (ra đúng thẻ, chữ có `<script>` hiện thành chữ); một ca ở `CongKhaiNguPhapTest.php` (bài công khai có khối `md` ra bảng, không lọt HTML).

### D2. Thư viện Ngữ pháp tới C2 (bước 4)

- `NguPhap.tsx` dòng 27: `TEN_CAP` lấy từ `CAC_CAP` nên chỉ có A1 đến B2. Đổi thành danh sách cấp **có trong dữ liệu** (theo thứ tự A1 đến C2), tính trong component; nút lọc cấp và tham số `?cap=` dùng danh sách này. Không đổi `CAC_CAP` (các bộ lọc khác giữ bốn cấp).
- `tenChuong` (`NguPhap.tsx` dòng 36 và `BaiTap.tsx` dòng 22): chương có `no === 0` hiện nguyên tên như `no === 9`.
- Test: thêm ca vào test thư viện ngữ pháp đang có (`LuyenTap.test.tsx`, nhóm "Ngữ pháp"): dữ liệu có bài C1 thì có nhóm C1; chương `C1-K49` hiện tên không có số.

### D3. Màn chạy bài (bước 5)

Kiểu `CauBaiTap` thêm `self`, `ctx`, `mode`, `example`, `grp` và `set.context`, `set.script`; `LoaiCau` thêm `open`; `tuCau` chuyển sang `CauChay`; `KetQuaGui` cho mỗi câu thêm `self?: boolean` (đi qua cả hàng chờ gửi lại).

1. **Ngữ cảnh.** Bộ có `context`: một khung ở đầu màn, hiện sẵn, vẽ bằng `VanBanMd`, giữ nguyên khi sang câu kế cùng bộ. Bộ có `script`: một `<details>` đóng sẵn, tóm tắt "Hörtext · Đọc lời thoại", kèm một dòng "Chưa có âm thanh cho bài nghe này". Câu có `ctx`: vẽ `VanBanMd` ngay trên đề.
2. **Câu `open`.** `mode = write`: ô `textarea` (4 dòng), không bắt buộc viết; `mode = say`: không có ô, một dòng "Hãy nói to câu trả lời". Nút "Xem bài mẫu" hiện `answers[0]` (`lang="de"`, nhãn "Bài mẫu", hoặc "Ví dụ" khi `example`), rồi nút "Tiếp". Không báo đúng sai, không hiện xu. Gửi `answer` là chữ đã viết (cắt 500 ký tự), trống thì `"-"`.
3. **Câu có `self`.** Trả lời xong, `chamCau` ra 2 thì như câu đúng thường. Dưới 2: không báo sai ngay; hiện "Máy không chấm chắc được câu này. So với đáp án mẫu:", liệt kê mọi `answers` (`lang="de"`), hai nút "Tôi làm đúng" và "Tôi làm sai". Bấm đúng: tính đúng, gửi `self: true`. Bấm sai: như câu sai thường (vào danh sách câu sai cuối lượt).
4. **Tổng kết lượt.** Điểm chỉ tính câu không phải `open`. Lượt toàn câu `open`: hiện "Đã xong" không có tỉ số.
5. **Chấm cả phiếu.** Lượt có câu `open` hoặc `self` luôn chạy kiểu từng câu (`LamBai`: `phieu = false`), `PhieuBai` không sửa.
6. Nhãn mặc định theo dạng (hàm ở `ChayBai.tsx` dòng 60): thêm `open` ("Viết tự do" / "Nói").
7. Chữ mới thêm ở **cuối** nhóm `lamBai` của `i18n/vi.ts` và `en.ts`.

Test `CauMo.test.tsx`: khung ngữ cảnh và `details` lời thoại; `ctx` trên đề; câu `write` xem mẫu rồi sang câu kế, kết quả gửi đi có câu đó; câu `say` không có ô nhập; câu `self` trả lời sai rồi bấm "Tôi làm đúng" gửi `self: true`, bấm "Tôi làm sai" thì vào danh sách câu sai; câu `self` trả lời khớp mẫu thì không hỏi; lượt toàn `open` không hiện tỉ số; có câu `self` thì `?cham=phieu` vẫn chạy từng câu; phím tắt đang có không hỏng (chạy lại `LuyenTap.test.tsx`).

## 6. Phần E. Quản trị (bước 6)

- Resource mới "Chương khoá học" (model `CourseChapter`), nhóm menu Nội dung, quyền như `NguPhapResource`: bảng (mã, cấp, tên Đức, tên Anh, số giờ, trạng thái; lọc theo cấp, trạng thái); form sửa `title_de`, `title_en`, `title_vi`, `hours`, `access_tier`, `status`; không có nút tạo, không xoá. Trang sửa có mục "Phần và khối" chỉ đọc (một `TextEntry`, state từ hàm tĩnh như `mauGioiTuChu` của `TheResource`): mỗi dòng `K01.S01.B04 · exercises · Übungen · bộ lw-k01-s01-b04 (44 câu)`.
- `BoBaiTapResource`: hai ô `context`, `script` chỉ đọc (ẩn khi null). Kiểm ô chọn dạng câu trong `RelationManagers/CauBaiTapRelationManager.php`: phải nhận `open` (thường đã có qua `Exercise::DANG`).
- Test `QuanTriKhoaHocTest.php`: nhân viên nội dung mở được danh sách và trang sửa, sửa tên lưu được; người không có quyền bị chặn.

## 7. Kiểm chung và tài liệu (bước 7)

- `php -l` mọi file PHP đã sửa; `npx tsc --noEmit -p .`; `eslint` các file app đã sửa; Vitest các file test đã thêm và `LuyenTap.test.tsx`, `TiengAnh.test.tsx`, `G3.test.tsx`.
- CI xanh cả `php` và `web`. Test web hay rớt ngẫu nhiên ở `DeLuyen.test.tsx`, `LuyenTap.test.tsx` (ca "trang bài"), `tuan8.spec.ts`: rớt ở chỗ không liên quan thì chạy lại job trước khi sửa.
- Tài liệu: `docs/huong-dan-lam-viec.md` thêm khối "Có thêm từ Đức–Anh đợt 2" ngay trước mục 5 (bảng mới, gói `khoa-hoc`, dạng `open`, cờ `self`, `VanBanMd`, khối `md`, bộ `course` ẩn khỏi thư viện); `docs/viec-cua-nguoi-dung.md` thêm việc 56 (sau khi lên web: workflow `nhap-lernweb`, gói `khoa-hoc`, `chay-thu` rồi `ghi`; so số với C4); bảng đợt của `docs/lo-trinh-de-en.md`; dòng của mình ở `docs/phoi-hop.md`; đoạn "việc kế tiếp" của `CLAUDE.md`; tick bảng việc của file này và ghi mục "Ghi chú khi làm".

## 8. Báo người dùng

Tối đa 7 dòng, tiếng Việt, không thuật ngữ: đã làm gì (người học thấy gì, quản trị thấy gì), chưa làm gì và vì sao, việc của người dùng sau khi lên web (việc 56), rồi **hỏi có đưa nhánh lên `main` không** (câu hỏi đứng riêng một đoạn cuối). Người dùng đã cho phép Claude tự chạy workflow nhập ở đợt 1; đợt này vẫn hỏi lại trước khi chạy `ghi` trên web thật.

## Ghi chú khi làm

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- `exercises.kind`: không đổi chú thích cột trong `schema.sql` (CI so cả chú thích cột; đổi thì phải thêm câu sửa cột vào migration). `Exercise::DANG` đã có `open`.
- `cauSai` không thêm cột `context`, `script`: sổ tay câu sai không hiện ngữ cảnh, không dùng tới.
- Lượt có câu mở: `user_daily_stats.exercises` đếm mọi câu đã làm (kể cả câu mở); `exercise_runs.total`, `correct` và xu không tính câu mở.
- Câu tự chấm không có nút "Kiểm đáp án" bằng AI (đã có đáp án mẫu và nút tự chấm).
- Lời dặn của nhóm chỉ hiện ở màn làm từng câu với câu có `grp` (câu khoá học), để màn của bộ cũ không đổi.
- Mẫu test K01 có 7 phần (giữ đúng tiêu đề đợt 1 dùng), K03 3 phần. Mẫu có 25 câu: `mc` 12, `fill` 7, `order` 2, `open` 4, tự chấm 4.
- Quản trị: ô Cấp của Ngữ pháp và Bộ bài tập dùng `QuyenNoiDung::CAP` (A1 đến C2) thay `NguPhapResource::CAP` (bài C1, C2 lưu được); các trang khác giữ bốn cấp.
- Trang công khai: khối `md` dùng `Str::markdown` (thoát HTML, chặn link không an toàn); bài nhập có `is_public = 0`.
- Không chạy `dien-tap`: migration chỉ thêm bảng và hai cột trống, không đổi dữ liệu người học; lệnh nhập lớn chạy thử trên web thật được (chế độ `chay-thu` không ghi).
- Yêu cầu gửi phiên Xoá nội dung (ba bảng mới vào lệnh xoá) ghi ở mục "Yêu cầu" của `docs/phoi-hop.md`; chưa sửa `XoaNoiDung.php`.
- `tools/schema/test_compare_schema.py`: số bảng 115 → 118 (ba bảng mới); thêm chỉ mục cho mọi cột `*_id` (luật `test_schema.py`).
- Đã chạy phần đọc và chuyển đổi của gói trên dữ liệu thật bằng PHP (không database): số khớp mục C4 và C7, 0 lỗi, 0 cảnh báo, 4 MB bộ nhớ.
- Workflow `windows` chạy trên nhánh `work/**` báo 4 test `AnhNgayNapTest` hỏng trên Windows (ảnh mỗi ngày, không thuộc đợt này).

