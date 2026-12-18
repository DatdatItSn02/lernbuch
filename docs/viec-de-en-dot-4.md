# Đức–Anh đợt 4: Đọc (100 bài, dạng câu hỏi mới, bảng từ theo bài)

Viết 18/12/2026 cho Opus, theo lộ trình `docs/lo-trinh-de-en.md` (người dùng duyệt 17/12). Nhánh `work/du-lieu-de-en`, làm tiếp ngay trên đợt 3 (đợt 2 và 3 **chưa lên `main`**).

**Người dùng 18/12: code xong hết các đợt rồi mới đưa lên `main`.** Cuối đợt không hỏi đưa lên `main`, chỉ đẩy nhánh và báo. Không chạy lệnh nhập trên web thật.

Sau đợt này người dùng nhập được 100 bài đọc A1 đến B2 (2.454 câu hỏi, 4.729 mục từ). Người học thấy ở màn Bài đọc: mục tiêu và thời lượng của bài, bảng từ của bài, câu hỏi dạng ghép, câu hỏi mở có bài mẫu, trắc nghiệm từ, và nút "Xem trong bài" tô sáng câu chứng minh sau khi chấm.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc: file này; mục 1 và 2 của `docs/huong-dan-lam-viec.md`; bảng "Ai đang giữ gì" và mục "Yêu cầu" của `docs/phoi-hop.md` trên `origin/main`. **Không đọc lại lộ trình và file việc các đợt trước.** **Không mở thư mục dữ liệu của người dùng**: hình dạng và mọi con số ở mục 1.2 đã đếm trên dữ liệu thật 18/12. Ngoại lệ duy nhất: bước 8 chạy một script đếm trên `lesen.json` (chỉ in số, không in nội dung).
2. Mỗi bước chỉ mở file ở cột "Sửa" và "Đọc làm mẫu", chỉ đoạn quanh số dòng đã ghi (số dòng theo nhánh ngày 18/12, commit `a5ef7aa2`; lệch thì `grep` tên hàm). `GoiKhoaHoc.php` 735 dòng: chỉ đọc `chay` (48 đến 140) và `ghiBang` (577 đến 660).
3. Đẩy bốn lần (sau bước 2, 3, 5, 8), chỉ đẩy nhánh. Trong lúc CI chạy thì làm bước kế. Đọc CI bằng `python3 tools/ci/xem_ci.py --cho` (job web mất khoảng 25 phút: không ngồi chờ, làm tiếp). PHP không chạy được ở máy Claude (chỉ `php -l`); Vitest (`--maxWorkers=1`), `tsc`, `eslint` chạy tại chỗ trên đúng file vừa sửa.
4. Một migration duy nhất (bước 1). Sửa `schema.sql` cùng lúc; CI so migration với `schema.sql` (cả thứ tự cột và chú thích cột) và chạy `down`. **Không đổi chú thích của cột đang có** (đổi thì CI báo lệch).
5. Mẫu test tự viết, **không chép câu nào từ dữ liệu thật** (repo công khai).
6. Thiếu chi tiết thì chọn cách giống code đang có và ghi một dòng vào "Ghi chú khi làm". Không hỏi người dùng.
7. Không dùng agent phụ, không chạy prettier lên cả file. Không sửa `Shell.tsx`, `HomNay.tsx`, `design/**`, `resources/css/**`, `welcome.blade.php`. Không thêm token màu, không viết CSS mới.
8. Ba chỗ đã làm tốn một vòng CI ở đợt 3, lần này làm ngay: thêm tài khoản thử thì sửa số ở `tests/Feature/NguoiHocThuSeederTest.php` (dòng 34 đến 37: 80 → 82); thêm route có tham số thì khai ở `tests/Feature/DuLieuNguoiKhacTest.php` (đợt này không thêm route); Hôm nay của giao diện L là `HomNayL.tsx` (đợt này không đụng).

### Bảng việc

| # | Việc | Sửa | Đọc làm mẫu | Test |
| --- | --- | --- | --- | --- |
| 0 ✅ | `git fetch -q origin && git rebase origin/main`. Sửa dòng của mình trong `docs/phoi-hop.md` (việc đợt 4, file giữ thêm ở mục 7) | `docs/phoi-hop.md` | | |
| 1 ✅ | A: migration, `schema.sql`, hai model | `database/migrations/2027_05_04_000001_doc_lernweb.php` (mới), `database/sql/schema.sql` (hai bảng `reading_texts`, `reading_questions`), `app/Models/ReadingText.php` (dòng 34, 37), `ReadingQuestion.php` (hằng ở dòng 33 đến 50, `loiDang` 68, hook lưu 137 đến 158) | `2027_04_20_000001_khoa_hoc_chuong.php` (thêm cột có `after`) | CI so schema; sửa hai ca ở `BaiDocDangCauHoiTest.php` (dòng 43, 49) và thêm ca `match`, `open` |
| 2 ✅ | B: máy chủ nhận dạng `match`, `open`, câu từ vựng; chấm; API. **Đẩy lần 1** | `app/Support/Doc/BaiDoc.php` (`luaChonDang` 97, `chuanGap` 120, `cauHoi` 162, `danhSach` 169, `chiTiet` 190, `cham` 237, `chamCauHoi` 266, `docTraLoi` 328), `BaiDocController.php` (dòng 44) | | `tests/Feature/BaiDocLernwebTest.php` (mới; helper `taoBaiDoc`, `taoCauHoiDoc` ở `tests/Pest.php` 372, 385) |
| 3 ✅ | C: gói `doc` của `app:nhap-lernweb`, mẫu test, workflow, tài liệu nhập. **Đẩy lần 2** | `app/Support/NhapLernweb/{GoiDoc,ChuyenBaiDoc,GhiBang}.php` (mới), `GoiKhoaHoc.php` (cắt `ghiBang` sang trait), `NhapLernweb.php` (dòng 13, 14), `NguonMacDinh.php` (dòng 17), `app/Console/Commands/NhapLernweb.php` (dòng 24), `tests/fixtures/lernweb/lesen/lesen.json` (mới), `.github/workflows/nhap-lernweb.yml`, `docs/nhap-noi-dung.md` | `GoiKhoaHoc::chay` | `tests/Unit/ChuyenBaiDocLernwebTest.php`, `tests/Feature/NhapLernwebDocTest.php` (mới; helper `nhapGoiLw` ở `NhapLernwebKhoaHocTest.php` dòng 18) |
| 4 ✅ | D1: kiểu dữ liệu và component câu hỏi | `resources/js/app/lib/doc.ts`, `components/CauHoiTracNghiem.tsx` (214 dòng, đọc cả file), `i18n/vi.ts`, `en.ts` (cuối nhóm `doc`) | | thêm ca vào `screens/doc/BaiDoc.test.tsx` |
| 5 ✅ | D2: màn bài đọc. **Đẩy lần 3** | `screens/doc/BaiDoc.tsx` (`DocBai` 63 đến 140), `screens/doc/CauHoiMo.tsx` (mới), `components/CauBamDuoc.tsx` (thêm một prop, dòng 30 đến 73) | | `BaiDoc.test.tsx`; chạy lại `screens/nghe` (dùng chung component) |
| 6 ✅ | E: quản trị | `app/Filament/Resources/BaiDocs/BaiDocResource.php` (dòng 78 đến 95), `RelationManagers/CauHoiRelationManager.php` (dòng 39 đến 74, `veCot` 86, `tuCot` 120) | | một ca ở `BaiDocQuanTriTest.php` |
| 7 ✅ | F: test trình duyệt | `tests/e2e/doc-lernweb.spec.ts` (mới), `.github/scripts/web-checks.sh` (dòng 26), `NguoiHocThuSeeder.php` (dòng 47, 115, 218), `NguoiHocThuSeederTest.php` | `tests/e2e/khoa-hoc.spec.ts` (83 dòng) | chính nó |
| 8 ✅ | Đếm trên dữ liệu thật (mục 6), kiểm chung, tài liệu (mục 7). **Đẩy lần 4**, báo người dùng (mục 8) | | | |

**Không làm đợt này:** lịch học 20 tuần và `review_ids`; lưu câu trả lời mở lên máy chủ; AI chấm câu mở; nối bảng từ của bài với thẻ từ vựng; file nhập JSON `lernbuch-import` nhận dạng `match`, `open` (đợt 1b); trang công khai cho bài đọc; câu hỏi nghe dạng mới (đợt 7); tạo `match`, `open` bằng tay ở quản trị; đưa lên `main`.

## 1. Quyết định và số liệu

### 1.1 Quyết định

1. **Không thêm route, không thêm bảng.** Mọi thứ đi qua `GET /doc/{id}` và `POST /doc/{id}/tra-loi` đang có.
2. Khoá ổn định để nhập lại không nhân đôi: cột mới `code` ở cả hai bảng (bài: `lesen-a1-01`; câu: mã trong dữ liệu, vd `a1-01.r03`, `a1-01.v01`).
3. Dạng câu: `tf3` → `tfn` (R, F, N → `richtig`, `falsch`, `nicht`); `mc` → `choice`; `cloze` → `gap`; `order` → `order`; `match` → dạng mới `match`; `think` → dạng mới `open`; 600 câu từ vựng → `choice` với `kind = vocab`. Dữ liệu riêng của dạng mới nằm ở cột JSON mới `extra`.
4. **Vẫn phải trả lời đủ mọi câu đóng mới nộp được** (luật đang có, dùng chung với nghe hiểu và đề luyện: không đổi). Bài nhiều nhất 32 câu đóng, nên app thêm dòng "Còn n câu chưa trả lời" cạnh nút Nộp. Câu `open` không bắt buộc, không gửi lên máy chủ, không tính điểm, không tính vào `total`.
5. `match`: đúng khi mọi cặp đúng (một điểm cho cả câu, như quy tắc chấm của gói). Mỗi vế phải dùng đúng một lần: thiếu hay trùng thì chưa nộp được.
6. Giới hạn nới: câu sắp xếp 3 đến **8** câu (`ORDER_NHIEU`), điền từ nhận tới **5** đáp án khác (`GAP_KHAC_TOI_DA`). Số câu trả lời một lần nộp của bài đọc tới **40** (hằng mới `BaiDoc::TRA_LOI_TOI_DA`, chỉ dùng ở `BaiDocController`); `CAU_HOI_TOI_DA = 20` giữ nguyên cho quản trị, AI soạn câu hỏi, nghe hiểu, bộ nhập JSON.
7. **Nới cột `reading_questions.evidence` từ 300 lên 700 ký tự** (22 câu chứng minh dài hơn 300, dài nhất 633). Đây là chỗ duy nhất sửa một cột đang có; không mất dữ liệu. Lý do: tô sáng cần nguyên văn, cắt ngắn thì không tìm được trong bài.
8. Tô sáng: không lưu vị trí. App tìm nguyên văn câu chứng minh trong các đoạn (dữ liệu bảo đảm khớp đúng một chỗ, nằm trọn trong một đoạn); lệnh nhập kiểm điều này và báo lỗi nếu không khớp.
9. Đoạn bắt đầu bằng `## ` là tiêu đề phụ (41 đoạn ở 5 bài): giữ nguyên trong `body`, app vẽ thành tiêu đề. Khi tìm câu chứng minh thì bỏ ba ký tự `## ` ở đầu đoạn.
10. Bài ghi cấp "B1–B2" lấy B1. Mọi bài `kind = story`, `access_tier = 2` (gói Free vẫn mở cấp A1 theo quyền lợi `levels`).
11. Dữ liệu Đọc **không đưa lên nhánh công khai**: người dùng tải `lesen.json` thẳng lên máy chủ bằng `scp` (việc 58). Gói tự ghi chưa có xác nhận quyền phát hành từng bài.
12. So chữ điền (`chuanGap`) thêm: chuẩn Unicode NFC (có lớp `Normalizer` thì dùng), bỏ ngoặc kép bao ngoài (`"`, `„`, `“`, `”`, `‚`, `‘`, `’`, `«`, `»`) và dấu kết câu ở cuối (`. , ! ? ; :`). Chỉ nới, câu đang đúng vẫn đúng.

### 1.2 Hình dạng `lesen.json` và số thật (đếm 18/12)

File là một mảng 100 bài (2,2 MB; `json_decode` cả file được). Một bài:

```json
{"id": "a1-01", "group": "A1", "n": 1, "title": "…", "level": "A1", "words": 143, "minutes": 35, "objective_en": "…",
 "paragraphs": ["…", "## Tiêu đề phụ", "…"],
 "glossary": [{"de": "…", "en": "…", "def": "định nghĩa tiếng Đức, có ở một số mục"}],
 "focus_vocab": [0, 4, 9, 12, 20, 31],
 "review_ids": ["a1-01"],
 "exercises": [
  {"id": "a1-01.r01", "type": "tf3", "q": "…", "a": "R", "ev": "nguyên văn trong bài", "evidence_location": {}, "context_de": "…", "points": 1},
  {"id": "a1-01.r02", "type": "tf3", "q": "…", "a": "N", "ev": null, "reason_en": "…", "points": 1},
  {"id": "a1-01.r06", "type": "mc", "q": "…", "options": ["…", "…", "…"], "a": 1, "ev": "…", "points": 1},
  {"id": "a1-01.r08", "type": "order", "prompt": "…", "items": [{"t": "…", "ev": "…", "context_de": "…"}], "points": 1},
  {"id": "a1-01.r09", "type": "match", "prompt": "…", "pairs": [{"l": "…", "r": "…", "ev": "…", "context_de": "…"}], "points": 1},
  {"id": "a1-01.r10", "type": "cloze", "s": "Jeden Tag ___ …", "a": "…", "accepted": ["…", "…"], "ev": "…", "points": 1},
  {"id": "a1-01.r14", "type": "think", "q": "…", "model_de": "…", "model_en": "…", "criteria_de": ["…", "…", "…"], "grading": "self_review", "points": 0}],
 "vocab": [{"id": "a1-01.v01", "type": "vocab", "de": "…", "options": ["…", "…", "…", "…"], "a": 2, "glossary_index": 0, "points": 1}]}
```

- `id` khớp `^[ab][12]-\d\d$`. `level`: A1 20 bài, A2 34, B1 30, "B1–B2" 9, B2 7 → sau khi nhập: cấp 1 có 20 bài, cấp 2 có 34, cấp 3 có 39, cấp 4 có 7.
- Thân bài (nối các đoạn bằng một dòng trống): 892 đến 7.024 ký tự; 1 đến 64 đoạn; tiêu đề dài nhất 36; `objective_en` dài nhất 93; `minutes` 30 đến 50.
- `glossary`: 4.729 mục (6 đến 178 mỗi bài), 591 mục có `def`; `de` dài nhất 42, `en` 62, `def` 66. `focus_vocab`: đúng 6 chỉ số mỗi bài (từ 0), trùng với `glossary_index` của 6 câu `vocab`.
- `exercises`: 1.854 câu (13 đến 27 mỗi bài): `tf3` 973 (R 593, F 280, N 100; câu N có `ev = null` và `reason_en`, dài nhất 128), `cloze` 416, `mc` 201 (luôn 3 lựa chọn), `order` 100 (4 đến 8 mục), `think` 100 (mỗi bài đúng một câu, luôn đứng cuối), `match` 64 (3 đến 6 cặp; 37 bài không có). `vocab`: 600 câu (6 mỗi bài, luôn 4 lựa chọn; `type` là `vocab` 336 câu chọn nghĩa tiếng Anh, `def` 264 câu chọn định nghĩa tiếng Đức).
- `cloze`: `s` có đúng một `___`; `a` là một từ, luôn nằm trong `accepted` (1 đến 6 mục, tức nhiều nhất 5 đáp án khác).
- Câu chứng minh: 2.322 chuỗi `ev` (kể cả của từng mục `order`, từng cặp `match`), mỗi chuỗi khớp đúng một chỗ trong bài; 22 chuỗi dài hơn 300, dài nhất 633.
- Độ dài khác: câu hỏi dài nhất 117; lựa chọn `mc` 80; lựa chọn `vocab` 66; vế trái `match` 33, vế phải 52; mục `order` 71; `model_de` 184, `model_en` 169; một tiêu chí 47.
- Câu đóng nhiều nhất một bài: 32 (26 câu hỏi + 6 câu từ).
- Không dùng: `group`, `n` (chỉ để xếp), `review_ids`, `evidence_location`, `context_de`, `points`, `grading`.

## 2. Phần A. Database (bước 1)

Migration `2027_05_04_000001_doc_lernweb.php`; `down` bỏ các cột mới, bỏ hai chỉ mục và đưa `evidence` về 300.

`reading_texts`, thêm sau `source_url` theo thứ tự này:

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `code` | VARCHAR(40) ascii_bin NULL | khoá nhập, vd `lesen-a1-01`; `UNIQUE KEY uq_rtexts_code (code)` |
| `objective` | VARCHAR(200) NULL | mục tiêu của bài, tiếng Anh |
| `minutes` | TINYINT UNSIGNED NULL | thời lượng gợi ý |
| `glossary` | JSON NULL | `[{"de", "en", "def"?, "focus"?: true}]` |

`reading_questions`, thêm sau `evidence`: `code` VARCHAR(40) ascii_bin NULL (`UNIQUE KEY uq_rquestions_code (text_id, code)`), `extra` JSON NULL. Sửa `evidence` thành VARCHAR(700) NULL, **giữ nguyên chú thích** (`->change()`).

`extra` theo dạng (không có gì thì NULL):

| Dạng | `extra` |
| --- | --- |
| `tfn` đáp án `nicht` | `{"note": "<reason_en>"}` |
| `order` | `{"ev": ["…", …]}` cùng thứ tự với `items` |
| `match` | `{"pairs": [["trái", "phải"], …], "ev": ["…", …]}` |
| `open` | `{"sample_de": "…", "sample_en": "…", "criteria": ["…", …]}` |
| `choice` của câu từ chọn nghĩa Anh | `{"opt_lang": "en"}` |

Model: `ReadingText` thêm `objective`, `minutes` vào `fillable`, cast `glossary` mảng, `minutes` số. `ReadingQuestion`: `LOAI` thêm `'match' => 'Ghép'`, `'open' => 'Câu hỏi mở'`; `DANG` thêm `'vocab' => 'Từ vựng'`; `ORDER_NHIEU = 8`, `GAP_KHAC_TOI_DA = 5` (sửa chữ báo "3 đến 8", "Tối đa 5"); `fillable` thêm `extra`, cast mảng. `loiDang` nhận thêm `extra`: `match` cần 2 đến 6 cặp, mỗi vế 1 đến 200 ký tự, vế trái không trùng nhau, vế phải không trùng nhau (lỗi ghi ở ô `extra`); `open` cần `sample_de` 1 đến 600 ký tự, `criteria` nhiều nhất 5 mục, mỗi mục tới 200 ký tự. Hook lưu: `match`, `open` có `answer = ''`, `items = null`, `distractors = []`, **giữ `extra`**.

## 3. Phần B. Máy chủ (bước 2)

`BaiDoc.php` (code đọc `$q->extra ?? null`: câu nghe hiểu không có cột này và vẫn đi qua `chamCauHoi`):

- `extra(object $q): array` (hàm mới): giải mã cột `extra`.
- `luaChonDang`: `match` trả các vế phải xáo theo `md5(id|chữ)`, trùng thứ tự đúng thì đưa mục đầu xuống cuối (như `order`); `open` trả `[]`.
- `cauHoi($baiId)` giữ nguyên (mọi câu). Thêm `cauDong($baiId)` = `cauHoi` bỏ `type = open`. `danhSach` đếm `questions` không tính `open`.
- `chiTiet`: thêm `objective`, `minutes`, `glossary` **chỉ khi khác null** (bài cũ không đổi JSON). Mỗi câu thêm: `left` (vế trái theo thứ tự) với `match`; `sample: {de, en}` và `criteria` với `open`; `opt_lang` khi có. `kind` có thể là `vocab`. Lấy thêm cột `extra`.
- `cham`: dùng `cauDong`, lấy thêm `extra`. Bài chỉ có câu `open` thì như bài không có câu hỏi (422).
- `docTraLoi`: `match` nhận `{"question_id", "pairs": ["phải của trái 1", …]}`: danh sách chuỗi, là một hoán vị của các vế phải; có khoá `choice` hay `order` thì sai dạng.
- `chamCauHoi`: `match` đúng khi `pairs` gửi lên trùng thứ tự đúng. Kết quả mỗi câu thêm: `note` khi `extra.note` có; `evidences` (danh sách, mục không có là null) với `order` và `match` khi `extra.ev` có; `pairs` (các cặp đúng) với `match`.
- `chuanGap`: theo quyết định 12.
- `BaiDocController::traLoi` dòng 44: `max:` dùng `BaiDoc::TRA_LOI_TOI_DA` (40).

Test `BaiDocLernwebTest.php` (tạo bài và câu bằng `taoBaiDoc`, `taoCauHoiDoc`, cột mới truyền thẳng): GET của `match` có `left` và `options` là hoán vị, không lộ cặp đúng; `open` có `sample`, `criteria`; câu từ có `kind = vocab`, `opt_lang`; bài cũ không có khoá `glossary`. Chấm: `match` đúng, sai một cặp, gửi thiếu vế (422), gửi vế lạ (422), gửi `choice` cho câu `match` (422); bài có câu `open` nộp không cần câu đó và `total` không tính nó; gửi trả lời cho câu `open` (422); `order` 8 mục; `gap` nhận đáp án khác thứ năm, nhận chữ có ngoặc kép bao ngoài và dấu chấm cuối; kết quả có `note`, `evidences`, `pairs`; 33 câu trả lời một lần nộp được, 41 thì 422. Danh sách: `questions` không đếm `open`. Chạy lại `NgheHieuTest`, `LamDeTest`, `BaiDocTraLoiTest` qua CI: không được đổi kỳ vọng của chúng (trừ hai ca giới hạn ở `BaiDocDangCauHoiTest`).

## 4. Phần C. Gói `doc` (bước 3)

- `NhapLernweb::GOI` thêm `'doc' => GoiDoc::class`. Tìm file: `<nguon>/lesen.json`, `<nguon>/lesen/lesen.json`, `<nguon>/data/lesen.json`; không thấy thì `RuntimeException` (mã 2).
- `NguonMacDinh::DS` thêm `lernweb-lesen` (`name` "Lernweb Lesen A1–B2", còn lại như `lernweb-kurs`). Cờ, mã thoát, cách xuất bản theo quyền dùng của nguồn: như `GoiKhoaHoc::chay`.
- `GhiBang.php`: trait chứa nguyên hàm `ghiBang` cắt từ `GoiKhoaHoc` (cần `$this->bc`, `$this->bay`); thêm `reading_texts` vào danh sách bảng có `published_at`; `GoiKhoaHoc` dùng trait, **không đổi hành vi** (`NhapLernwebKhoaHocTest` phải xanh nguyên).
- `ChuyenBaiDoc.php`: lớp thuần, hàm tĩnh, **không dùng gì của Laravel** (để test đơn vị và để bước 8 chạy bằng PHP trần). `bai(array $b): array{bai: array|null, cau: list<array>, loi: list<string>, canh: list<string>}`.

Chuyển một bài (`reading_texts`, khớp theo `code`):

| Cột | Giá trị |
| --- | --- |
| `code` | `lesen-` + `id` |
| `lang`, `kind` | `de`, `story` |
| `title`, `intro` | `title`, null |
| `body` | các đoạn nối bằng `\n\n` (giữ `## `) |
| `word_count` | `words` |
| `level` | hai ký tự đầu của `level`: A1 → 1, A2 → 2, B1 → 3, B2 → 4 |
| `objective`, `minutes` | `objective_en`, `minutes` |
| `glossary` | từng mục `{de, en}`, thêm `def` khi có, thêm `focus: true` khi chỉ số nằm trong `focus_vocab` |
| `access_tier`, `source_id`, `source_url` | 2, nguồn, null |
| `sort` | thứ tự nhóm (A1 = 1 … B2 = 4) × 100 + `n` |
| `status`, `published_at` | qua `ghiBang` (`trangThai`) |

Chuyển câu (`reading_questions`, khớp theo `text_id`, `code`; `origin = manual`; `status` như bài, câu xuất bản thì `reviewed_at` = lúc nhập, dòng đang có giữ `reviewed_at` cũ):

| Nguồn | `kind`, `type` | `question` | `answer` | `distractors` | `items` | `evidence` | `extra` | `sort` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `tf3` | `detail`, `tfn` | `q` | theo `a` | `[]` | null | `ev` | `note` khi `a = N` | vị trí trong `exercises` |
| `mc` | `detail`, `choice` | `q` | `options[a]` | các lựa chọn còn lại | null | `ev` | null | như trên |
| `cloze` | `detail`, `gap` | `s` | `a` | `[]` | `accepted` bỏ `a` (bỏ mục trùng sau `chuanGap`); rỗng thì null | `ev` | null | như trên |
| `order` | `detail`, `order` | `prompt` | `''` | `[]` | các `t` | null | `ev` | như trên |
| `match` | `detail`, `match` | `prompt` | `''` | `[]` | null | null | `pairs`, `ev` | như trên |
| `think` | `detail`, `open` | `q` | `''` | `[]` | null | null | `sample_de`, `sample_en`, `criteria` | như trên |
| `vocab` | `vocab`, `choice` | `de` | `options[a]` | còn lại | null | null | `opt_lang = en` khi `type = vocab` | 100 + vị trí |

Kiểm (lỗi thì **cả bài đó không ghi**, các bài khác vẫn ghi; như chương ở gói `khoa-hoc`): `id` sai mẫu hoặc trùng; `title` trống hoặc dài hơn 160; `level` lạ; thân ngoài 200 đến 20.000 ký tự; mục `glossary` thiếu `de` hay `en`; `focus_vocab`, `glossary_index`, `a` ngoài khoảng; dạng câu lạ; mã câu trống hoặc trùng trong bài; `cloze` không có đúng một `___`; mỗi câu qua `ReadingQuestion::loiDang` (gọi ở `GoiDoc`, không ở lớp thuần); mỗi `ev` khác null phải khớp **đúng một** chỗ trong các đoạn (sau khi bỏ `## ` đầu đoạn), dài không quá 700. Cảnh báo (vẫn ghi): bài có hơn 40 câu đóng.

Ghi: lượt 1 đọc, chuyển, kiểm, đếm (chạy thử dừng ở đây); lượt 2 mỗi bài một giao dịch. Đếm in ra: `bai`, `cap A1` …, `cau tfn`, `cau choice`, `cau gap`, `cau order`, `cau match`, `cau open`, `cau_tu_vung`, `muc_tu`, `muc_tu_co_dinh_nghia`. Chạy lại: so từng dòng, đếm tạo, sửa, giữ; câu `lesen…` còn trong database mà không còn trong file thì chỉ báo, không xoá; nội dung đã xuất bản không bị kéo về nháp khi chạy lại với `--ban-nhap`. Tên mục cho báo cáo thêm ở `Commands/NhapLernweb.php` dòng 24 (`bai_doc`, `cau_hoi_doc`).

Mẫu `tests/fixtures/lernweb/lesen/lesen.json` (tự viết, tiếng Đức đơn giản, hai bài):

- `a1-01`: 5 đoạn trong đó một đoạn `## …`, thân hơn 200 ký tự; `glossary` 6 mục (một mục có `def`), `focus_vocab` 2 chỉ số; `exercises`: `tf3` ba câu (R, F, N có `reason_en`), `mc` một, `order` một (4 mục), `match` một (3 cặp), `cloze` hai (một câu `accepted` có dạng số), `think` một; `vocab` hai câu (một `vocab`, một `def`).
- `b2-01`: `level` "B1–B2", `tf3` một câu, `order` một câu 8 mục, `think` một câu, không `vocab`.

Test `ChuyenBaiDocLernwebTest.php` (đơn vị): từng dạng ra đúng cột; "B1–B2" → 3; `accepted` bỏ `a`; `focus`; `ev` không khớp, khớp hai chỗ, dạng lạ, `a` ngoài khoảng → lỗi đúng bài. `NhapLernwebDocTest.php`: chạy thử không ghi dòng nào và số đếm đúng; ghi rồi `GET /doc/{id}` của bài mẫu trả đủ dạng và nộp đúng hết được điểm tối đa; chạy lại không tạo thêm (mọi dòng "giữ"); sửa một câu trong file thì đúng một dòng "sửa"; bỏ một câu khỏi file thì có dòng báo, không xoá; một bài hỏng thì bài kia vẫn ghi và mã thoát như gói `khoa-hoc`; không có file thì mã 2; nguồn `forbidden` thì ghi nháp.

Workflow `nhap-lernweb.yml`: `options` thêm `doc`. Bước chép `raw_v7` và bước kiểm `raw_v7` chỉ chạy khi `GOI` khác `doc`. Với `doc`: kiểm `~/lernbuch/shared/lernweb/lesen/lesen.json`, thiếu thì in lệnh `scp` (như mẫu đang có cho `raw_v7`) và dừng; lệnh chạy với thư mục `~/lernbuch/shared/lernweb/lesen`. `docs/nhap-noi-dung.md`: một đoạn cho gói `doc` kèm các số ở mục 6.

## 5. Phần D. App (bước 4, 5)

### D1. `lib/doc.ts` và `CauHoiTracNghiem.tsx`

- Kiểu: `LoaiCauHoi` thêm `'match' | 'open'`; `CauHoiDoc` thêm `kind: 'vocab'`, `left?`, `sample?`, `criteria?`, `opt_lang?`; `TraLoiDoc` thêm `{ question_id, pairs: string[] }`; `KetQuaCauDoc` thêm `note?`, `evidences?`, `pairs?`; `BaiDocChiTiet` thêm `objective?`, `minutes?`, `glossary?`.
- Component chỉ nhận câu đóng (nơi gọi lọc `open` ra). Thêm:
  - `match`: mỗi vế trái một dòng có `<select>` (nhãn là vế trái, lựa chọn đầu trống) chọn vế phải. Đủ khi mọi ô đã chọn và không trùng; trùng thì hiện một dòng nhắc.
  - Trước câu `kind = vocab` đầu tiên: tiêu đề nhỏ `doc.tuVungTieuDe` và một dòng hướng dẫn. Lựa chọn có `lang` theo `opt_lang` (mặc định `de`).
  - Cạnh nút Nộp: `doc.conLai` ("Còn {n} câu chưa trả lời") khi chưa đủ.
  - Kết quả: hiện `note` nếu có; `match` hiện các cặp đúng; nếu có prop mới `khiXemDanChung?: (cau: string) => void` thì cạnh mỗi câu chứng minh (kể cả từng mục `evidences`) có nút `doc.xemTrongBai`. `NgheHieu` không truyền prop này nên không đổi.

### D2. `BaiDoc.tsx`, `CauHoiMo.tsx`, `CauBamDuoc.tsx`

- Đầu bài: dưới dòng phụ thêm `objective` (`lang="en"`) và `doc.soPhut` khi có.
- Đoạn bắt đầu bằng `## `: vẽ `<h2>` (bỏ tiền tố, `lang="de"`), không qua `CauBamDuoc`.
- Tô sáng: `DocBai` giữ `sang: string | null`. Bấm "Xem trong bài" thì tìm đoạn chứa chuỗi đó (đoạn thường: `indexOf`; không thấy thì thôi), cuộn tới (`scrollIntoView({ block: 'center' })`, tôn trọng `prefers-reduced-motion`) và truyền cho `CauBamDuoc` prop mới `sang?: [đầu, cuối]` (vị trí ký tự trong `cau`): mảnh nằm trong khoảng có thêm lớp `bg-tim-tint`. Bấm "Làm lại" thì bỏ tô sáng. Không dùng màu mới.
- Bảng từ: sau thân bài, `<details>` với `summary` `doc.tuCuaBai` ("Từ của bài ({n})"); bên trong là danh sách ba cột `de` (`lang="de"`, mục `focus` in đậm), `en` (`lang="en"`), `def` (`lang="de"`, có thì hiện). Không có `glossary` thì không vẽ.
- `CauHoiMo.tsx`: mỗi câu `open` một khối sau phần câu hỏi đóng: đề bài, `<textarea>` có nhãn (chỉ giữ trong trạng thái của trang), nút `doc.xemBaiMau`; bấm thì hiện bài mẫu tiếng Đức, bản tiếng Anh và các tiêu chí dạng ô đánh dấu tự kiểm (không gửi đi đâu). Ghi rõ một dòng: câu này không tính điểm.
- Chữ mới thêm ở **cuối nhóm `doc`** của `vi.ts`, `en.ts`: `tuVungTieuDe`, `tuVungHuongDan`, `conLai`, `xemTrongBai`, `ghepTrung`, `ghepChon`, `capDung`, `ghiChu`, `soPhut`, `tuCuaBai`, `cauHoiMo`, `khongTinhDiem`, `cauTraLoiCuaBan`, `xemBaiMau`, `baiMau`, `tuKiem`.

Test `BaiDoc.test.tsx` (dữ liệu giả tự viết): `match` chưa chọn đủ hay chọn trùng thì nút Nộp khoá, chọn đủ thì gửi `pairs` đúng thứ tự vế trái; dòng "Còn n câu"; tiêu đề nhóm từ vựng và `lang="en"` của lựa chọn; kết quả có `note`, cặp đúng; bấm "Xem trong bài" thì đúng các mảnh của câu đó có lớp tô sáng; đoạn `## ` thành `h2`; bảng từ trong `details` có mục `focus` đậm; câu mở: bài mẫu chỉ hiện sau khi bấm, không có trong thân gửi đi; bài cũ (không `glossary`, không `objective`) vẽ như trước. Chạy lại test của `screens/nghe`.

## 6. Quản trị, test trình duyệt, đếm trên dữ liệu thật

**Quản trị (bước 6).** `BaiDocResource`: thêm ô `objective` (200), `minutes` (số, 1 đến 240), `code` chỉ đọc; `glossary` không sửa ở đây (một dòng ghi số mục, nhập bằng lệnh). `CauHoiRelationManager`: `kind` có thêm Từ vựng; ô Loại khi **tạo mới** chỉ có bốn loại cũ; sửa một dòng `match` hay `open` thì ô Loại khoá, sửa được câu hỏi, dạng, trạng thái, thứ tự, `extra` hiện chỉ đọc (JSON in đẹp), `veCot` không được xoá `extra`; ô `evidence` nhận 700 ký tự; nhãn "3 đến 8 câu", "tối đa 5". Test: sửa trạng thái một câu `match` thì `extra` còn nguyên.

**Test trình duyệt (bước 7).** `web-checks.sh` dòng 26: thêm vào cuối chuỗi `&& php artisan app:nhap-lernweb doc tests/fixtures/lernweb --ghi -n --no-ansi`. Tài khoản thử 40 (`SO_TAI_KHOAN_HOC = 40`, `TAI_KHOAN_DOC_LERNWEB = [40]`, xoá `reading_progress` mỗi lần chạy; bài mẫu cấp A1 nên không cần Premium); `NguoiHocThuSeederTest` 80 → 82. `tests/e2e/doc-lernweb.spec.ts`, hai cỡ màn hình: mở bài mẫu `a1-01` từ `/app/doc`; thấy mục tiêu, tiêu đề phụ, mở bảng từ; trả lời đủ (radio, ghép bằng `select`, điền từ), nộp, thấy điểm; bấm "Xem trong bài" thấy mảnh được tô; câu mở bấm "Xem bài mẫu"; axe WCAG 2.2 AA hai nền, không tràn ngang, không lỗi console. Thư viện Bài đọc của máy thử có thêm hai bài: test trình duyệt cũ hỏng vì thế thì sửa kỳ vọng của đúng test đó và ghi vào "Ghi chú khi làm".

**Đếm trên dữ liệu thật (bước 8).** File đã nằm sẵn ở `/mnt/user-data/uploads/DU LIEU WEB/Lesen_đọc/data/lesen.json` (không có thì bỏ bước này và ghi lại). Viết script PHP trần ở `/tmp` (không commit) `require` `ChuyenBaiDoc.php`, chạy qua 100 bài, **chỉ in số**. Phải ra: 100 bài, 0 lỗi; cấp 1, 2, 3, 4 = 20, 34, 39, 7; câu `tfn` 973, `choice` 801 (201 + 600), `gap` 416, `order` 100, `match` 64, `open` 100, tổng 2.454; câu từ vựng 600; mục từ 4.729, có định nghĩa 591; `note` 100; câu đóng nhiều nhất một bài 32. Lệch số nào thì tìm nguyên nhân trước khi báo.

## 7. Kiểm chung và tài liệu (bước 8)

- `php -l` mọi file PHP đã sửa; `npx tsc --noEmit`; `npx eslint` trên file đã sửa; Vitest các file test đã sửa. CI: php, web xanh (test chập chờn không liên quan, vd `tuan8.spec.ts` target-size, thì chạy lại job).
- `docs/huong-dan-lam-viec.md`: một đoạn "Có thêm từ Đức–Anh đợt 4" ngay sau đoạn đợt 3, trước "## 5. Bẫy đã gặp".
- `docs/lo-trinh-de-en.md` dòng đợt 4: xong trên nhánh, chưa lên `main`. `CLAUDE.md`: đợt 4 xong trên nhánh; kế tiếp theo lộ trình (file việc chưa viết).
- `docs/viec-cua-nguoi-dung.md`: việc 58 (sau khi các đợt lên `main`): tải `Lesen_đọc\data\lesen.json` lên `lernbuch/shared/lernweb/lesen/lesen.json` bằng `scp` (lệnh mẫu như việc 55), chạy workflow `nhap-lernweb` với `goi = doc`, `chay-thu` rồi `ghi`; so số với `docs/nhap-noi-dung.md`; mở một bài ở `/app/doc`.
- `docs/phoi-hop.md`: dòng của mình giữ thêm `app/Support/Doc/BaiDoc.php`, `app/Models/{ReadingText,ReadingQuestion}.php`, `app/Filament/Resources/BaiDocs/**`, `resources/js/app/screens/doc/**`, `components/{CauHoiTracNghiem,CauBamDuoc}.tsx`, `lib/doc.ts`, `tests/e2e/doc-lernweb.spec.ts`; ghi rõ đợt 2, 3, 4 đều chưa lên `main`.
- Đánh dấu ✅ các bước trong bảng việc của file này.

## 8. Báo người dùng (ngắn, tiếng Việt)

Đợt 4 xong trên nhánh, CI xanh, **chưa lên `main`**. Kể: người học thấy gì mới ở màn Bài đọc; số đếm trên dữ liệu thật có khớp không; điều gì làm khác file này. Nhắc: cột `evidence` đã nới lên 700 ký tự; dữ liệu Đọc tải thẳng lên máy chủ, không qua nhánh công khai (việc 58). Đợt kế tiếp theo lộ trình, file việc chưa viết.

## Ghi chú khi làm

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Gói `doc`: có một lỗi ở bất kỳ bài nào thì **không ghi gì** (như gói `khoa-hoc` thật sự làm), thay vì "bỏ bài lỗi, ghi bài khác".
- `match` dùng `BaiDoc::capGhep` (tên `cap` đã có cho cấp độ).
- `ghiBang` cắt sang trait `GhiBang` với bảng `COT_NGAY`: `reading_questions` ghi `reviewed_at` khi xuất bản (như cột `published_at` của bài).
- `ReadingQuestion::LOAI_TAY`, `DANG_TAY`: file nhập JSON (`BoNhapBaiDoc`) và ô Loại khi tạo câu ở quản trị chỉ nhận bốn loại, hai dạng cũ.
- `chuanGap` bỏ dấu kết câu và ngoặc kép hai lượt (dấu chấm có thể nằm trong ngoặc: `"Haus."`).
- `CauHoiTracNghiem`: thêm prop `khiLamLai` để bỏ tô sáng khi Làm lại.
- Bảng từ vẽ thành bảng ba cột trong `<details>` (cột tiêu đề Từ, Nghĩa, Định nghĩa).
- Đếm trên dữ liệu thật (PHP trần, `ChuyenBaiDoc`): 100 bài, 0 lỗi, 0 cảnh báo; cấp 1 đến 4 = 20, 34, 39, 7; `tfn` 973, `choice` 801, `gap` 416, `order` 100, `match` 64, `open` 100 (tổng 2.454); câu từ 600; mục từ 4.729 (591 có định nghĩa); `note` 100; nhiều nhất 32 câu đóng một bài; câu chứng minh dài nhất 633. Khớp mục 1.2.
- `tests/e2e/giao-dien-l.spec.ts` dòng 421: thư viện Bài đọc của máy thử 3 → 5 bài (thêm 2 bài mẫu nhập ở CI).
- Thanh điều hướng: người dùng đồng ý 18/12, mục Hôm nay sáng ở `/khoa-hoc` (`Shell.tsx`, `ShellL.tsx`).
