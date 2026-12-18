# Đức–Anh đợt 5: Viết (97 đề, 16 bảng tiêu chí, 3.000 câu dịch Anh → Đức)

Viết 18/12/2026 cho Opus, theo lộ trình `docs/lo-trinh-de-en.md` (người dùng duyệt 17/12). Nhánh `work/du-lieu-de-en`, làm tiếp trên đợt 4 (đợt 2, 3, 4 **chưa lên `main`**).

**Người dùng 18/12: code xong hết các đợt rồi mới đưa lên `main`.** Cuối đợt không hỏi đưa lên `main`, chỉ đẩy nhánh và báo. Không chạy lệnh nhập trên web thật.

Sau đợt này người dùng nhập được 97 đề viết A1 đến C2 và 3.000 câu dịch. Người học có: đề viết tự do chấm theo bảng tiêu chí của từng chứng chỉ (có mức A đến E, nửa điểm, luật 0 điểm), đề điền biểu mẫu A1 chấm ngay không cần AI, đề viết lại câu C2 tự chấm theo mẫu, và 60 bộ dịch câu trong thư viện Luyện tập (giao diện tiếng Anh).

Đợt này không có âm thanh. Việc nghe thử giọng (người dùng yêu cầu 18/12) là file riêng `docs/viec-nghe-thu-giong.md`.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc: file này; mục 1 và 2 của `docs/huong-dan-lam-viec.md`; bảng "Ai đang giữ gì" và mục "Yêu cầu" của `docs/phoi-hop.md` trên `origin/main`. **Không đọc lại lộ trình và file việc các đợt trước. Không mở thư mục dữ liệu của người dùng**: hình dạng và con số ở mục 1.2 đã đếm trên dữ liệu thật 18/12. Ngoại lệ: bước 9 chạy script đếm (chỉ in số).
2. Mỗi bước chỉ mở file ở cột "Sửa" và "Đọc làm mẫu", chỉ đoạn quanh số dòng đã ghi (số dòng theo commit `2443db88`; lệch thì `grep` tên hàm). `BaiViet.tsx` 429 dòng: chỉ đọc `VietDe` (58 đến 266) và `KetQua` (271 đến 340). `GoiKhoaHoc.php`: chỉ đoạn ghi bộ và câu (dòng 500 đến 560).
3. Đẩy bốn lần (sau bước 3, 5, 7, 9), chỉ đẩy nhánh. Job web của CI mất khoảng 25 phút: không ngồi chờ, làm bước kế rồi xem bằng `python3 tools/ci/xem_ci.py`. PHP chỉ `php -l` tại chỗ; Vitest (`--maxWorkers=1`), `tsc`, `eslint` chạy trên đúng file vừa sửa.
4. Một migration (bước 1), sửa `schema.sql` cùng lúc (CI so cả thứ tự cột, chú thích; chạy `down`). Không đổi chú thích cột đang có.
5. Mẫu test tự viết, **không chép câu nào từ dữ liệu thật** (repo công khai).
6. **Không thêm loại AI mới.** Chấm theo bảng tiêu chí vẫn gọi loại `write` với khuôn trả lời đang có (mục 1.1 điều 3). Không sửa `KhuonAi`, `SoanLoiNhac`, `ai_prompts`.
7. Chạy Pint trong đầu trước khi đẩy: closure nhiều lệnh trong dataset phải xuống dòng, có dòng trống trước `return`. Larastan: không gọi `is_array` trên biến đã chắc là mảng; thêm `@property` cho cột mới của model.
8. Thêm tài khoản thử thì sửa ngay `tests/Feature/NguoiHocThuSeederTest.php` (dòng 34 đến 37: 82 → 84). Thư viện Viết của máy thử có thêm đề mẫu: `grep -n "toHaveCount" tests/e2e/*.ts` gần chữ `/app/viet` và sửa kỳ vọng nếu có. Đợt này không thêm route.
9. Thiếu chi tiết thì chọn cách giống code đang có và ghi vào "Ghi chú khi làm". Không hỏi người dùng. Không agent phụ, không prettier cả file. Không sửa `HomNay.tsx`, `design/**`, `resources/css/**`, `welcome.blade.php`.

### Bảng việc

| # | Việc | Sửa | Đọc làm mẫu | Test |
| --- | --- | --- | --- | --- |
| 0 ✅ | `git fetch -q origin && git rebase origin/main`. Sửa dòng của mình trong `docs/phoi-hop.md`; ghi một dòng "Yêu cầu" gửi phiên Xoá nội dung: bảng `rubrics` là khung (giữ khi xoá nội dung) | `docs/phoi-hop.md` | | |
| 1 ✅ | A: migration, `schema.sql`, model | `database/migrations/2027_05_11_000001_viet_lernweb.php` (mới), `database/sql/schema.sql`, `tools/schema/test_compare_schema.py` (dòng 44: 119 → 120), `app/Models/Rubric.php` (mới), `WritingTask.php` (dòng 33, 36) | `2027_05_04_000001_doc_lernweb.php` | CI so schema |
| 2 ✅ | B1: lớp thuần tính điểm theo bảng tiêu chí, chấm biểu mẫu, chấm viết lại | `app/Support/Viet/{BangTieuChi,ChamBieuMau}.php` (mới) | | `tests/Unit/BangTieuChiTest.php`, `tests/Unit/ChamBieuMauTest.php` (mới) |
| 3 ✅ | B2: nộp bài theo `kind`, API đề viết. **Đẩy lần 1** | `app/Support/Viet/ChamBaiViet.php` (`nop` 43, `baiNop` 119), `DeViet.php` (hằng 20 đến 44, `danhSach` 197, `chiTiet` 218), `BaiVietController.php` (`nop` 46) | | `tests/Feature/BaiVietLernwebTest.php` (mới; helper `taoDeViet` ở `tests/Pest.php`; cách bật AI giả ở `BaiVietNopTest.php`, chỉ mấy dòng đầu) |
| 4 ✅ | C1: gói `viet`: bảng tiêu chí và đề viết | `app/Support/NhapLernweb/{GoiViet,ChuyenDeViet}.php` (mới), `GhiBang.php` (`COT_NGAY` thêm `writing_tasks`), `NhapLernweb.php`, `NguonMacDinh.php`, `Commands/NhapLernweb.php` (tên mục), `tests/fixtures/lernweb/schreiben/Lernweb_Schreiben_A1-C2_v4.json` (mới) | `GoiDoc.php` (cả file, 181 dòng) | `tests/Unit/ChuyenDeVietLernwebTest.php`, `tests/Feature/NhapLernwebVietTest.php` (mới; helper như `NhapLernwebDocTest.php`) |
| 5 ✅ | C2: câu dịch thành bộ bài; workflow; tài liệu nhập. **Đẩy lần 2** | `GoiViet.php`, `.github/workflows/nhap-lernweb.yml`, `docs/nhap-noi-dung.md` | `GoiKhoaHoc.php` dòng 500 đến 560 (cột của `exercise_sets`, `exercises`) | thêm ca vào `NhapLernwebVietTest.php` |
| 6 ✅ | D1: app: kiểu dữ liệu, đề tự do có bảng tiêu chí | `resources/js/app/lib/viet.ts`, `screens/viet/BaiViet.tsx`, `DanhSachViet.tsx`, `i18n/vi.ts`, `en.ts` (cuối nhóm `baiViet`) | | thêm ca vào `screens/viet/BaiViet.test.tsx` |
| 7 ✅ | D2: màn điền biểu mẫu, màn viết lại câu. **Đẩy lần 3** | `screens/viet/{BieuMau,VietLai}.tsx` (mới), `BaiViet.tsx` (chọn màn theo `kind`) | `screens/doc/CauHoiMo.tsx` (ô nhập, khối mẫu) | `screens/viet/BaiVietLernweb.test.tsx` (mới) |
| 8 ✅ | E, F: quản trị; test trình duyệt | `app/Filament/Resources/DeViets/DeVietResource.php` (dòng 61 đến 95, 138 đến 146); `tests/e2e/viet-lernweb.spec.ts` (mới), `.github/scripts/web-checks.sh` (dòng 26), `NguoiHocThuSeeder.php` (dòng 47, 118, 221), `NguoiHocThuSeederTest.php` | `tests/e2e/doc-lernweb.spec.ts` | một ca ở `DeVietQuanTriTest.php` |
| 9 ✅ | Đếm trên dữ liệu thật (mục 7), kiểm chung, tài liệu (mục 8). **Đẩy lần 4**, báo người dùng (mục 9) | | | |

**Không làm đợt này:** 90 bộ đề ghép (`mock_sets`) và quy đổi điểm theo chứng chỉ (đợt 8); trang quản trị để tạo, sửa bảng tiêu chí (chỉ nhập bằng lệnh); AI kiểm nghĩa câu viết lại; AI chấm câu dịch; `source_registry` của gói; file nhập JSON `lernbuch-import` nhận `kind`, bảng tiêu chí (đợt 1b); âm thanh; đưa lên `main`.

## 1. Quyết định và số liệu

### 1.1 Quyết định

1. Ba kiểu đề (`writing_tasks.kind`): `free` (viết tự do, AI chấm; 85 đề), `form` (điền biểu mẫu, máy chủ chấm theo khoá; 6 đề A1), `rewrite` (viết lại câu với từ khoá, người học tự chấm theo mẫu; 6 đề C2). Đề cũ là `free`.
2. Bảng tiêu chí là bảng mới `rubrics` (16 dòng), đề trỏ tới bằng `rubric_id`. Đề không có `rubric_id` chấm y như trước.
3. **Chấm theo bảng tiêu chí mà không đổi AI.** Mỗi tiêu chí của bảng có các mức từ cao xuống thấp (vd A, B, C, D, E). Máy chủ gửi cho AI (loại `write`, tham số `criteria`) mỗi tiêu chí một dòng `mã | tên | tối đa N | N = mô tả mức cao nhất; …; 0 = mô tả mức thấp nhất`, với N = số mức − 1. AI trả `score` là số nguyên 0 đến N như đang làm: đó là **bậc của mức**. Máy chủ đổi bậc thành mức và điểm của mức (có nửa điểm), nhân hệ số, áp luật 0 điểm. AI giả của test (`BoNoiGia::chamViet`) trả N − 1 cho mỗi tiêu chí khi bài không có chữ "deshalb", đủ N khi có: dùng để tính kỳ vọng.
4. Không có cờ "lạc đề" từ AI. Quy ước: tiêu chí có mã `fulfillment` ở mức thấp nhất nghĩa là không đạt yêu cầu đề; các luật `off_topic` của bảng áp theo đó.
5. Điểm có nửa điểm: cột mới `writing_submissions.score_exact` DECIMAL(5,1). `score` vẫn ghi số nguyên đã làm tròn (nửa làm tròn lên) để mọi chỗ đang đọc không đổi. API trả điểm đúng (số có thể lẻ). Đề luyện nhận tỉ lệ `score_exact / max`.
6. Đề `form`, `rewrite` không gọi AI, không tốn lượt, không kiểm số từ. Vẫn chặn khách xem thử, vẫn ghi `writing_submissions` (`kind = exam_writing`, có `task_id`, `attempt`) để danh sách và đề luyện dùng như cũ.
7. Đề `rewrite`: một lần nộp duy nhất sau khi tự chấm. Người học viết 10 câu, bấm "Xem mẫu và tự chấm" (app hiện câu mẫu và hai ô tự kiểm của mỗi câu: đúng nghĩa, đúng cấu trúc), rồi "Lưu kết quả". Máy chủ chỉ tính ô tự kiểm của câu **có chứa từ khoá** (không kể hoa thường); câu thiếu từ khoá được 0. Câu mẫu nằm sẵn trong `GET` (bài tự học, không phải khoá chấm).
8. Bài viết dài nhất nhận 4.000 ký tự (`DeViet::BAI_TOI_DA`, `lib/viet.ts`: 2.500 → 4.000): đề C2 cần khoảng 350 từ.
9. Câu dịch dùng lại dạng `fill` có cờ tự chấm của đợt 2: khớp một trong các đáp án thì đúng; không khớp thì hiện đáp án, người học tự bấm. 60 bộ `needs_base_lang = en` (chỉ hiện ở giao diện tiếng Anh), `session_size = 10`.
10. Nguồn mặc định `lernweb-schreiben` (thêm vào `NguonMacDinh::DS`). Dữ liệu Viết tải thẳng lên máy chủ bằng `scp`, không qua nhánh công khai.
11. Bảng tiêu chí của gói diễn đạt lại thang điểm công khai của các kỳ thi; kết quả luôn là "ước lượng luyện tập, không phải điểm thi chính thức": hiện một dòng như vậy dưới điểm của đề có bảng tiêu chí.

### 1.2 Hình dạng file và số thật (đếm 18/12)

File `Lernweb_Schreiben_A1-C2_v4.json` (2,5 MB, một object). Dùng bốn khoá: `rubrics`, `tasks`, `model_answers`, `translation_tasks`. Bỏ: `mock_sets`, `source_registry`, `grading_contract`, `modes`, `counts`, `validation`.

**`rubrics`** (16): `{"id": "G-B1-P1", "certificate": "…", "part": 1, "source_url": "…", "max_points": 40, "score_multiplier": 1, "zero_rule": {…}|null, "eligibility_rules": {…}?, "level_thresholds": {…}?, "criteria": [{"id": "fulfillment", "name_de": "…", "bands": [{"band": "A", "points": 10, "descriptor_en": "…"}, …], "repeat_per_required_content": true?, "repeat_per_item": true?, "items": 3?}]}`.

- Mã: `G-A1-P1`, `G-A1-P2`, `G-A2-P1`, `G-A2-P2`, `G-B1-P1`, `G-B1-P2`, `G-B1-P3`, `G-B2-P1`, `G-B2-P2`, `G-C1-P1`, `G-C1-P2`, `G-C2-P1`, `G-C2-P2`, `TELC-B1`, `TELC-B2`, `DTZ-A2-B1`. Tổng 51 tiêu chí, 244 mức; `points` là số nguyên hoặc lẻ nửa (1,5; 3,5; 7,5; 10,5); mô tả mức dài nhất 111; tên tiêu chí dài nhất 24.
- Số mức mỗi tiêu chí: 5 (A đến E) ở các bảng Goethe A2 đến C2; 3 ở `G-A1-P2`; 4 ở telc; 6 (5 đến 0) ở DTZ; 2 ở `G-A1-P1`; 3 ở `G-C2-P1`.
- `score_multiplier`: 1, trừ `G-C2-P2` = 4 (5 tiêu chí × 4 điểm × 4 = 80) và hai bảng telc = 3 (3 tiêu chí × 5 × 3 = 45).
- `G-A1-P2`: tiêu chí `content_point` có `repeat_per_required_content` và `items = 3` (mỗi ý của đề chấm riêng: 3; 1,5; 0), cộng `communication` (1; 0,5; 0): tối đa 10.
- `G-A1-P1` (biểu mẫu) và `G-C2-P1` (viết lại) có `repeat_per_item`: không qua AI.
- `zero_rule` có bốn dạng: `{"criterion_id": "fulfillment", "band": "E", "task_points": 0}` (9 bảng Goethe A2 đến C1); `{"any_criterion_band": "E", "task_points": 0}` (`G-C2-P2`); `{"off_topic": true, "all_criteria_band": "D", "task_points": 0}` (telc); `{"off_topic": true, "all_criteria_points": 0, "task_points": 0}` (DTZ). Ba bảng không có.
- `eligibility_rules` (10 bảng): `{"off_topic": true, "word_count_below": 40, "set_criterion_id": "fulfillment", "set_band": "E"}`; `word_count_below` từ 10 đến 175.

**`tasks`** (97): `{"id": "GOETHE-B1-NEW-01", "level": "B1", "title": "…", "prompt_de": "…", "task_type": "Teil 1 Forum", "certificate": "…", "part": 1, "rubric_id": "G-B1-P1", "max_points": 40, "word_target": {"approx": 80}|{"min": 20, "max": 30}|{"min": 150}|null, "required_content_de": ["…"], "runtime_grading_mode": "ai_rubric"|"local_structured_key"|"self_review_with_reference_examples", "items": […]?}`.

- Theo cấp: A1 16, A2 16, B1 18, B2 17, C1 15, C2 15. Theo kiểu: `ai_rubric` 85, `local_structured_key` 6 (đều A1, bảng `G-A1-P1`), `self_review_with_reference_examples` 6 (đều C2, bảng `G-C2-P1`).
- `title` không trùng, dài nhất 39; `prompt_de` 92 đến 933 ký tự, có xuống dòng; `required_content_de` 0 đến 5 ý, mỗi ý tới 125 ký tự.
- `word_target` của 85 đề tự do: `approx` 66 đề (30 đến 350), `min` + `max` 16 đề, chỉ `min` 1 đề, `null` 2 đề (hai đề B1 của telc, DTZ).
- Đề biểu mẫu: `items` 5 ô `{"id": "1", "field_de": "Vorname", "answer_key_de": "…"}` (khoá dài nhất 22). Nhãn ô gặp trong dữ liệu có các chữ: Datum, Geburtsdatum, Telefonnummer, Anzahl, Uhrzeit, Wochentag, Frühstück (ja/nein), Zimmerart, Straße und Hausnummer, Postleitzahl, E-Mail-Adresse.
- Đề viết lại: `items` 10 câu `{"id": "1", "sentence_de": "…", "keyword_de": "…", "sample_de": "…", "grading_checks": [{"id": "meaning", "points": 1, "description_en": "…"}, {"id": "form", "points": 1, "description_en": "…"}]}`; từ khoá luôn một từ và luôn có trong câu mẫu.

**`model_answers`**: object theo mã đề, `{"model_answer_de": "…"}` (dài nhất 3.172 ký tự).

**`translation_tasks`** (3.000): `{"id": "TR-A1-001", "level": "A1", "topic": "…", "prompt_en": "…", "answer_de": "…", "accepted_answers_de": ["…", "…"], "grammar_focus": ["…"]}`. Mỗi cấp 500 câu, 10 chủ đề × 50 câu; `accepted_answers_de` 2 đến 5 mục, mục đầu luôn là `answer_de`; tổng 6.127 đáp án; `prompt_en` dài nhất 98, đáp án dài nhất 123; mã câu trong một chủ đề tăng dần.

## 2. Phần A. Database (bước 1)

**Bảng mới `rubrics`** (cuối `schema.sql`; đủ sáu cột audit và chỉ mục `*_by` như bảng khác; chú thích bảng "Bảng tiêu chí chấm theo chứng chỉ"):

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | SMALLINT UNSIGNED AI | |
| `code` | VARCHAR(24) ascii_bin NOT NULL | `G-B1-P1`; `UNIQUE KEY uq_rubrics_code` |
| `skill` | VARCHAR(10) ascii_bin NOT NULL DEFAULT 'write' | write, speak |
| `certificate` | VARCHAR(120) NOT NULL | |
| `part` | TINYINT UNSIGNED NULL | |
| `criteria` | JSON NOT NULL | `[{code, name, per_point?: true, levels: [{band, points, desc}]}]`, mức xếp từ cao xuống thấp |
| `max_points` | SMALLINT UNSIGNED NOT NULL | |
| `multiplier` | TINYINT UNSIGNED NOT NULL DEFAULT 1 | |
| `zero_rule` | JSON NULL | nguyên như dữ liệu |
| `rules` | JSON NULL | `{min_words?: 40, thresholds?: {…}}` |
| `source_url` | VARCHAR(500) NULL | |

**`writing_tasks`**, thêm sau `sample`: `code` VARCHAR(40) ascii_bin NULL (`UNIQUE KEY uq_wtasks_code`), `kind` VARCHAR(10) ascii_bin NOT NULL DEFAULT 'free' (free, form, rewrite), `items` JSON NULL, `max_words` SMALLINT UNSIGNED NULL, `rubric_id` SMALLINT UNSIGNED NULL (`KEY ix_wtasks_rubric`).

**`writing_submissions`**, thêm sau `score_max`: `score_exact` DECIMAL(5,1) NULL ("điểm có nửa điểm; NULL thì dùng score").

`items` theo kiểu: `form` `[{"id", "label", "key", "accept"?: ["…"]}]`; `rewrite` `[{"id", "sentence", "keyword", "sample", "checks": [{"id", "desc"}]}]`.

Model: `Rubric` (theo `CourseChapter`: `GhiNhatKy`, `SoftDeletes`, cast JSON). `WritingTask`: `fillable` thêm `kind`, `max_words`, `rubric_id`; cast `items` mảng; hằng `KIEU = ['free' => 'Viết tự do', 'form' => 'Điền biểu mẫu', 'rewrite' => 'Viết lại câu']`; `@property` cho cột mới.

## 3. Phần B. Máy chủ

### B1. Hai lớp thuần (bước 2; không dùng Laravel, để test đơn vị và chạy PHP trần)

`BangTieuChi`:

- `cacMuc(array $tieuChi, array $cacY): array`: mỗi tiêu chí thành một mục `{code, name, levels}`; tiêu chí `per_point` nhân ra theo số ý của đề (`content_point_1` … với `name` là chính ý đó, cắt còn 60 ký tự).
- `dongAi(array $muc): string`: các dòng gửi AI theo quyết định 3. Mã viết thường (`a-z`, `0-9`, `_`); tên và mô tả bỏ ký tự `|` và xuống dòng (AI giả đọc dòng bằng mẫu `^mã \| tên \| tối đa N`).
- `tinh(array $bang, array $muc, array $bacAi, int $soTu): array` với `$bang = {multiplier, max_points, zero_rule, rules}`, `$bacAi = [mã => bậc]`. Các bước: bậc ngoài khoảng thì kẹp về 0 đến N; thiếu mã thì ném `InvalidArgumentException`; `rules.min_words` và bài ngắn hơn thì đặt `fulfillment` về bậc 0; đổi bậc ra mức và điểm; tổng = tổng điểm × `multiplier`; luật 0 điểm (bốn dạng ở 1.2, cộng quy ước `off_topic` = `fulfillment` ở bậc 0) thì tổng 0; tổng không vượt `max_points`. Trả `{criteria: [{code, name, band, score, max}], total, max, zero}`; `score`, `max` của từng tiêu chí **đã nhân hệ số** (để cộng lại ra tổng khi không dính luật 0 điểm).

`ChamBieuMau`:

- `chuan(string $nhan, string $chu): string`: NFC, bỏ khoảng trắng thừa, chữ thường, rồi theo chữ có trong nhãn ô (không kể hoa thường): `datum` (ngày: nhận `5.3.2027`, `05.03.2027`, `5/3/2027`, `5. März 2027`, `2027-03-05`; ra `5/3/2027`, không có năm thì `5/3/`); `telefon` (bỏ khoảng trắng, ngoặc, gạch; `+49`, `0049` thành `0`); `anzahl` (bỏ số 0 đầu; `eins` … `zwölf` thành số); `uhrzeit` (`Montag, um 18.30 Uhr` thành `montag 18:30`; thiếu phút thì `:00`); `frühstück` (`ja, mit Frühstück`, `mit Frühstück` thành `ja`); `wochentag` (bỏ `am ` đầu và `s` cuối: `dienstags` thành `dienstag`); `straße` (`str.`, `strasse` thành `straße`, một khoảng trắng trước số nhà). Ô khác: chỉ chuẩn chung.
- `cham(array $items, array $giaTri): array`: mỗi ô đúng khi `chuan` của chữ người học bằng `chuan` của `key` hoặc của một mục `accept`. Trả `{fields: [{id, label, value, correct, key}], score, max}`.
- `chamVietLai(array $items, array $bai): array` (`$bai = [id => {answer, checks: [mã ô tự kiểm đã đánh dấu]}]`): câu có từ khoá (tìm `mb_stripos` trên chữ đã NFC) thì điểm = số ô tự kiểm hợp lệ đã đánh dấu, không thì 0. Trả `{items: [{id, answer, keyword_ok, score, max, sample}], score, max}`.

Test đơn vị: bảng 5 mức có nửa điểm; bảng có hệ số 4; luật 0 điểm bốn dạng; `min_words`; tiêu chí `per_point` với 3 ý; bậc ngoài khoảng; thiếu mã. Biểu mẫu: từng loại ô (đúng, sai), `accept`, ô bỏ trống. Viết lại: đủ, thiếu từ khoá, ô tự kiểm lạ.

### B2. Nộp bài và API (bước 3)

`DeViet`: `BAI_TOI_DA = 4000`. `bangCua(stdClass $de): ?stdClass` (dòng `rubrics` chưa xoá). `danhSach` thêm `kind`, `max_words`; `last.score` lấy `score_exact` khi có. `chiTiet` thêm `kind`, `max_words`, và:

- đề có bảng tiêu chí: `criteria` và `max` lấy từ bảng (mỗi mục `{code, name, max, desc: ''}`, `max` đã nhân hệ số), thêm `rubric: {code, certificate, part}`;
- `form`: `items: [{id, label}]` (**không** có `key`, `accept`);
- `rewrite`: `items: [{id, sentence, keyword, sample, checks: [{id, desc}]}]`.

`ChamBaiViet::nop(User $user, stdClass $de, array $vao)` chia theo `kind` (chữ ký đổi: controller truyền cả mảng đã kiểm):

- `free` không bảng: như cũ.
- `free` có bảng: các bước kiểm như cũ (khách, số từ, AI bật, bài chưa sửa, lượt), gọi AI với `criteria` = `BangTieuChi::dongAi`, rồi `BangTieuChi::tinh`. `result.criteria` mỗi mục thêm `band`; `result` thêm `zero`. Ghi `score` (làm tròn), `score_max`, `score_exact`. AI trả thiếu mã: `TuChoiAi('ai_tra_loi_hong', 502)` như cũ.
- `form`: body `{"fields": {"1": "…", …}}`; `ChamBieuMau::cham`; `content` = các dòng `nhãn: chữ`; `result = {fields}`; không AI, không lượt.
- `rewrite`: body `{"items": [{"id": "1", "answer": "…", "checks": ["meaning", "form"]}]}`; phải đủ mọi câu của đề (thiếu thì 422); `content` = các câu nối bằng xuống dòng; `result = {items}`.

`baiNop`: điểm là số (nguyên thì trả số nguyên, lẻ thì số lẻ; dùng `score_exact` khi có); mục tiêu chí thêm `band` khi có; thêm `fields`, `items`, `zero` khi có. `BaiVietController::nop`: kiểm theo `kind` (`text` như cũ; `fields` là object, mỗi giá trị chuỗi tới 200 ký tự; `items` tối đa 20 mục, `answer` tới 400 ký tự, `checks` là danh sách chuỗi), tỉ lệ cho `LamDe::ghiNeuCo` dùng điểm đúng.

Test `BaiVietLernwebTest.php` (tạo bảng tiêu chí và đề bằng `DB::table`, `taoDeViet` với cột mới): đề có bảng: bài không có "deshalb" → mỗi tiêu chí ở bậc N − 1, điểm lẻ đúng, `score` làm tròn, `score_exact` đúng; bài có "deshalb" → điểm tối đa; bài ngắn hơn `min_words` → 0 điểm và `zero`; bảng có hệ số; đề `per_point`. Đề `form`: đúng 5/5, sai một ô, không tốn lượt AI (đếm `ai_requests`), `GET` không lộ `key`; khách xem thử bị chặn. Đề `rewrite`: đủ điểm; thiếu từ khoá một câu; thiếu một câu → 422. Sai dạng body theo kiểu đề → 422. Đề cũ (không bảng) nộp như trước (chạy lại `BaiVietNopTest`, `BaiVietApiTest`, `LamDeTest` qua CI: không đổi kỳ vọng của chúng, trừ giới hạn 2.500 → 4.000 nếu có test nào ghi).

## 4. Phần C. Gói `viet` (bước 4, 5)

- `NhapLernweb::GOI` thêm `'viet' => GoiViet::class`. Tìm file: `Lernweb_Schreiben*.json` trong `<nguon>`, `<nguon>/schreiben`, `<nguon>/data` (lấy file đầu theo tên); không thấy thì mã 2.
- `ChuyenDeViet` (lớp thuần): `bang(array $r)`, `de(array $t, ?string $mau)`, `boDich(array $cacCau)`; mỗi hàm trả `{…, loi: []}`. `GoiViet` theo khung `GoiDoc`: lượt 1 chuyển, kiểm, đếm; có lỗi thì không ghi gì; lượt 2 ghi trong transaction theo thứ tự bảng tiêu chí → đề → bộ dịch → câu dịch.

**Bảng tiêu chí** (khớp theo `code`): `code = id`, `skill = write`, `certificate`, `part`, `max_points`, `multiplier = score_multiplier`, `zero_rule` nguyên, `rules = {min_words: eligibility_rules.word_count_below, thresholds: level_thresholds}` (bỏ khoá rỗng; không có gì thì null), `source_url`. `criteria`: mỗi tiêu chí `{code: id, name: name_de, per_point: true khi repeat_per_required_content, levels: [{band, points, desc: descriptor_en}]}`, mức xếp theo `points` giảm dần. Lỗi: mã trùng, không có tiêu chí, tiêu chí dưới 2 mức, `points` không phải số.

**Đề viết** (`writing_tasks`, khớp theo `code`):

| Cột | Giá trị |
| --- | --- |
| `code` | `schreiben-` + `id` viết thường |
| `title`, `prompt` | `title`, `prompt_de` |
| `prompt_note` | `certificate` + ` · ` + `task_type` |
| `kind` | `ai_rubric` → `free`; `local_structured_key` → `form`; `self_review_with_reference_examples` → `rewrite` |
| `points` | `required_content_de` với đề `free` (rỗng thì null); đề khác null |
| `min_words`, `max_words` | `approx` → (n, null); `min` + `max` → (min, max); chỉ `min` → (min, null); `null` → theo cấp (A1 30, A2 40, B1 80, B2 150, C1 230, C2 350), null. Đề `form`, `rewrite`: 10, null |
| `criteria` | từ bảng: `[{code, name, max, desc: ''}]` (cột bắt buộc; đề `form`, `rewrite` một mục `{code: 'points', name: 'Punkte', max: max_points}`) |
| `sample` | `model_answers[id].model_answer_de` với `free`, `form`; `rewrite` null |
| `items` | theo mục 2 (`form`: `key = answer_key_de`; `rewrite`: `desc = description_en`) |
| `rubric_id` | theo `rubric_id` (không thấy bảng: lỗi) |
| `level`, `access_tier`, `sort` | cấp 1 đến 6; 2; cấp × 1000 + vị trí trong file |

Lỗi: mã trùng, tiêu đề trống hoặc dài hơn 160, đề dài hơn 2.000, hơn 6 ý, kiểu lạ, đề `form` hay `rewrite` không có `items`, mẫu dài hơn 4.000.

**Câu dịch**: gom theo (`level`, `topic`) theo thứ tự xuất hiện. Bộ (`exercise_sets`, khớp theo `lang`, `base_lang`, `slug`): `slug = lw-tr-a1-01` (số thứ tự chủ đề trong cấp), `lang = de`, `base_lang = en`, `title = title_en = topic`, `section = level`, `level`, `group_name = "Übersetzen · A1"`, `group_name_en = "Translate into German · A1"`, `needs_base_lang = en`, `session_size = 10`, `item_count`, `access_tier = 2`, `sort = 200000 + cấp × 100 + số thứ tự`, `context`, `script` null. Câu (`exercises`, khớp theo `sig = lw:<id>`): `kind = fill`, `prompt = prompt_en`, `answers = accepted_answers_de`, `extra = {self: true, case_sensitive: true, instr: "Translate into German."}`, `sort` = vị trí trong bộ. Các cột còn lại theo đúng cách `GoiKhoaHoc` ghi (dòng 500 đến 560).

Đếm in ra: `bang_tieu_chi`, `de`, `de free`, `de form`, `de rewrite`, `cap A1` …, `bo_dich`, `cau_dich`, `dap_an_dich`. Chạy lại không nhân đôi; dòng `schreiben-…`, `lw-tr-…` không còn trong file thì chỉ báo.

Mẫu `tests/fixtures/lernweb/schreiben/Lernweb_Schreiben_A1-C2_v4.json` (tự viết): 4 bảng tiêu chí (một bảng 5 mức có nửa điểm, luật `criterion_id` và `min_words`; một bảng `per_point`; một bảng biểu mẫu; một bảng viết lại), 4 đề (hai `free` gồm một đề A1 dùng bảng `per_point` với 3 ý và một đề B1 `approx` 80; một `form` 5 ô gồm ô ngày và ô điện thoại; một `rewrite` 2 câu), `model_answers` cho cả 4, 6 câu dịch thuộc 2 chủ đề A1 (mỗi câu 2 đáp án).

Workflow `nhap-lernweb.yml`: `options` thêm `viet`; như `doc`: không chép `raw_v7`, kiểm `~/lernbuch/shared/lernweb/schreiben/` có file `Lernweb_Schreiben*.json` (thiếu thì in lệnh `scp`), chạy với thư mục đó. `docs/nhap-noi-dung.md`: một đoạn cho gói `viet` kèm số ở mục 7.

## 5. Phần D. App (bước 6, 7)

- `lib/viet.ts`: `BAI_TOI_DA = 4000`; `DeVietTomTat` thêm `kind`, `max_words`; `DeVietChiTiet` thêm `kind`, `max_words`, `items?`, `rubric?`; `BaiNop.criteria[]` thêm `band?`; `BaiNop` thêm `zero?`, `fields?`, `items?`; `apiViet.nopBieuMau(deId, fields, de)`, `apiViet.nopVietLai(deId, items, de)`.
- Số từ: hàm `chuSoTu(min, max)`: có `max` thì `baiViet.soTuKhoang` ("{a}–{b} từ"), không thì `baiViet.soTu` như cũ. Dùng ở `BaiViet.tsx` dòng 139 và `DanhSachViet.tsx` (dòng phụ thêm tên kiểu khi khác `free`).
- Đề `free` có bảng tiêu chí: dưới tiêu đề thêm dòng `rubric.certificate` và phần; bảng kết quả thêm mức (vd "B") cạnh điểm; điểm lẻ in bằng `so()`; `zero` thì một dòng giải thích (`baiViet.khongDiem`); dưới điểm một dòng `baiViet.uocLuong`.
- `BaiViet.tsx`: `kind = form` vẽ `BieuMau`, `rewrite` vẽ `VietLai`, còn lại như cũ. Hai màn mới dùng lại khung đầu trang, khối đề bài, dải đề luyện (`useThamSoDe`, `DaiDeLuyen`) của `VietDe`.
- `BieuMau.tsx`: đề bài; mỗi ô một `<label>` + `<input>` (nhãn tiếng Đức, `lang="de"`); nút Nộp khi mọi ô có chữ; kết quả: từng ô đúng hay sai kèm đáp án, tổng `x/5`; nút Làm lại. Không có đếm từ, không có lượt AI.
- `VietLai.tsx`: đề bài; mỗi câu: câu gốc, từ khoá in đậm, ô viết; nút "Xem mẫu và tự chấm" (khi mọi ô có chữ) hiện dưới mỗi câu: câu mẫu, hai ô tự kiểm, và dòng nhắc khi câu chưa có từ khoá; nút "Lưu kết quả" gửi; kết quả: điểm từng câu, tổng `x/20`.
- Chữ mới ở **cuối nhóm `baiViet`** của `vi.ts`, `en.ts`.

Test: `BaiViet.test.tsx` thêm ca đề có bảng (mức, điểm lẻ, dòng ước lượng, "20–30 từ"). `BaiVietLernweb.test.tsx`: biểu mẫu (nút khoá khi còn ô trống, gửi `fields`, kết quả từng ô, lỗi nộp); viết lại (hai bước, nhắc thiếu từ khoá, gửi `items` có `checks`, kết quả); đề cũ vẫn vẽ màn cũ.

## 6. Quản trị và test trình duyệt (bước 8)

**Quản trị** (`DeVietResource`): thêm ô `kind` (chọn `WritingTask::KIEU`; đề có `code` thì khoá), `max_words` (số, để trống được), `rubric_id` (chọn theo `code`, để trống được); `items` hiện chỉ đọc (JSON in đẹp) khi có; cột bảng thêm Kiểu. Đề `form`, `rewrite` không bắt ô Bảng tiêu chí dạng chữ (ô `criteria` chỉ bắt với `free` không có `rubric_id`). Cấp chọn tới C2 (`QuyenNoiDung::CAP`). Test: sửa trạng thái một đề `form` thì `items`, `kind`, `rubric_id` còn nguyên.

**Test trình duyệt**: `web-checks.sh` dòng 26 thêm `&& php artisan app:nhap-lernweb viet tests/fixtures/lernweb --ghi -n --no-ansi`. Tài khoản thử 41 (`SO_TAI_KHOAN_HOC = 41`, `TAI_KHOAN_VIET_LERNWEB = [41]`, xoá `writing_submissions` của tài khoản mỗi lần chạy; đề `form` mẫu ở A1 nên không cần Premium, đề `rewrite` mẫu để cấp A1 cho cùng lý do); `NguoiHocThuSeederTest` 82 → 84. `tests/e2e/viet-lernweb.spec.ts`, hai cỡ màn hình: mở đề biểu mẫu, điền (ngày viết kiểu `5.3.2027`), nộp, thấy `5/5`; mở đề viết lại, viết, xem mẫu, đánh dấu, lưu, thấy điểm; axe WCAG 2.2 AA hai nền, không tràn ngang, không lỗi console. Không thử đề AI ở trình duyệt.

## 7. Đếm trên dữ liệu thật (bước 9)

File đã nằm sẵn ở `/mnt/user-data/uploads/DU LIEU WEB/Schreiben_viết/data/Lernweb_Schreiben_A1-C2_v4.json` (không có thì bỏ bước này và ghi lại). Script PHP trần ở `/tmp` (không commit) `require` `ChuyenDeViet.php`, `BangTieuChi.php`, **chỉ in số**. Phải ra: 16 bảng tiêu chí, 51 tiêu chí, 244 mức; 97 đề (`free` 85, `form` 6, `rewrite` 6; cấp 1 đến 6 = 16, 16, 18, 17, 15, 15); 16 đề có `max_words`; 30 ô biểu mẫu; 60 câu viết lại; 60 bộ dịch, 3.000 câu, 6.127 đáp án; 0 lỗi. Thêm một phép kiểm: với mỗi bảng dùng cho đề `free`, `BangTieuChi::tinh` ở bậc cao nhất của mọi tiêu chí ra đúng `max_points` (đề `G-A1-P2` tính với 3 ý).

## 8. Kiểm chung và tài liệu (bước 9)

- `php -l`, `tsc`, `eslint`, Vitest trên file đã sửa. CI php, web xanh (test chập chờn cũ như `DeLuyen.test.tsx`, `tuan8.spec.ts` thì chạy lại job).
- `docs/huong-dan-lam-viec.md`: đoạn "Có thêm từ Đức–Anh đợt 5" sau đoạn đợt 4. `docs/lo-trinh-de-en.md` dòng đợt 5: xong trên nhánh. `CLAUDE.md`: đợt 5 xong; kế tiếp theo lộ trình.
- `docs/viec-cua-nguoi-dung.md`: việc 59 (sau khi các đợt lên `main`): tải file Viết lên `lernbuch/shared/lernweb/schreiben/` bằng `scp`, chạy workflow `nhap-lernweb` với `goi = viet`, `chay-thu` rồi `ghi`; so số; thử một đề mỗi kiểu; đề tự do cần AI bật.
- `docs/phoi-hop.md`: dòng của mình giữ thêm `app/Support/Viet/**`, `app/Models/{WritingTask,Rubric}.php`, `app/Filament/Resources/DeViets/**`, `screens/viet/**`, `lib/viet.ts`.
- Đánh dấu ✅ các bước trong bảng việc.

## 9. Báo người dùng (ngắn, tiếng Việt)

Đợt 5 xong trên nhánh, CI xanh, **chưa lên `main`**. Kể: ba kiểu đề người học thấy; số đếm trên dữ liệu thật có khớp không; chỗ làm khác file này. Nhắc: điểm đề tự do là ước lượng luyện tập, AI chỉ chọn mức, máy chủ tính điểm; quy ước "lạc đề" (quyết định 4); bộ dịch chỉ hiện ở giao diện tiếng Anh. Đợt kế tiếp có âm thanh: cần người dùng chọn giọng trước (`docs/viec-nghe-thu-giong.md`).

## Ghi chú khi làm

Xong 18/12 trên nhánh `work/du-lieu-de-en`, chưa lên `main`.

- Lượt 2 của gói `viet` ghi mọi thứ trong một transaction (bảng tiêu chí, đề, bộ dịch, câu dịch): lỗi giữa chừng thì không còn gì nửa vời.
- `writing_tasks.criteria` của đề `free` nhập vào giữ tiêu chí của bảng **chưa tách** theo ý (`per_point`), điểm tối đa là số nguyên (làm tròn lên); máy chủ chấm luôn theo `rubrics`. Đề `form`, `rewrite` giữ một tiêu chí `points` cho đủ cột.
- Khách (chưa đăng nhập) nộp đề biểu mẫu nhận 403 sau bước kiểm dữ liệu, như đề tự do.
- `ChamBaiViet::luot()` không đếm bài của đề `form`, `rewrite` vào lượt AI.
- Đề `rewrite` bắt buộc đủ câu trả lời không rỗng ngay ở bước kiểm (422 `items`), không chấm nửa bài.
- App: hai màn mới dùng chung khung `screens/viet/ChungDeLe.tsx` (về danh sách, đề bài, dòng "không dùng lượt AI"). Màn viết lại câu khoá ô trả lời khi đã mở câu mẫu; "Làm lại" xoá trắng.
- Quản trị: ô "Kiểu đề" chỉ xem (đề tạo tay luôn là `free`, mặc định của cột); ô tiêu chí chỉ bắt buộc khi đề `free` không có bảng tiêu chí; ô các câu, các ô biểu mẫu chỉ xem. Đề có bảng mà ô tiêu chí trống thì lưu `[]`.
- Tài khoản thử 41 được gói Premium cấp tay (đề nhập có `access_tier = 2`).
- Đếm trên dữ liệu thật khớp đủ các số ở mục 7, 0 lỗi; mọi bảng dùng cho đề `free` ở bậc cao nhất đúng `max_points`.
