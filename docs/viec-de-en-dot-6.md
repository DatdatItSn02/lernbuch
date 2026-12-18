# Đức–Anh đợt 6: Nói (7.000 câu đọc theo, 150 đề nói dài, 60 bộ đề nói)

Viết 18/12/2026 cho Opus, theo lộ trình `docs/lo-trinh-de-en.md` (người dùng duyệt 17/12). Nhánh `work/du-lieu-de-en`, làm tiếp trên đợt 5 (đợt 2 đến 5 **chưa lên `main`**).

**Người dùng 18/12: code xong hết các đợt rồi mới đưa lên `main`.** Cuối đợt không hỏi đưa lên `main`, chỉ đẩy nhánh và báo. Không chạy lệnh nhập trên web thật.

**Đợt này không tạo file âm thanh nào** (quyết định 8 của lộ trình: người dùng chưa chọn giọng). "Nghe mẫu" của câu đọc theo dùng giọng đọc của trình duyệt qua `lib/amThanh.ts` `nghe(chu, { url })` như thẻ chưa có audio; bảng câu có sẵn cột `audio_path` (để trống) cho việc tạo giọng sau này. Không viết workflow âm thanh, không gọi Piper, Azure TTS, Gemini TTS.

Sau đợt này người dùng nhập được gói Nói. Người học có ba thứ mới trong mục Bài nói:

1. **Đọc theo**: 7.000 câu ngắn theo cấp và chủ đề; nghe mẫu, đọc lại, máy chấm bằng cách chấm phát âm đang bật (Azure hoặc trình duyệt nhận giọng); **đạt khi hơn một nửa số từ khớp theo thứ tự**.
2. **Nói dài**: 150 đề (20 giây tới 8 phút). Không gửi âm thanh đi: trình duyệt chép lời, AI chấm bản chép theo bốn tiêu chí (100 điểm), có bài mẫu.
3. **Bộ đề nói**: 60 bộ theo dạng thi Goethe A1 đến C2, 150 phần. Tự luyện từng phần: đọc đề, nói, mở bài mẫu (bài nói, hội thoại, câu hỏi phụ), đánh dấu đã luyện. Không chấm.

Đợt này lớn hơn đợt 5 (bốn bảng mới, ba loại nội dung). Làm đúng thứ tự bảng việc; mỗi lần đẩy là một điểm dừng sạch.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc: file này; mục 1 và 2 của `docs/huong-dan-lam-viec.md`; bảng "Ai đang giữ gì" và mục "Yêu cầu" của `docs/phoi-hop.md` trên `origin/main`. **Không đọc lại lộ trình và file việc các đợt trước. Không mở thư mục dữ liệu của người dùng**: hình dạng và con số ở mục 1.2, 1.3 đã đếm trên dữ liệu thật 18/12. Ngoại lệ: bước 9 chạy script đếm (chỉ in số).
2. Mỗi bước chỉ mở file ở cột "Sửa" và "Đọc làm mẫu", chỉ đoạn quanh số dòng đã ghi (số dòng theo commit `d9156c50`; lệch thì `grep` tên hàm). `BaiNoi.tsx` 494 dòng: chỉ đọc `TaiDe` (39 đến 64) và phần ghi, nộp của `NoiDe` (66 đến 200). `GoiViet.php` (213 dòng) là mẫu cho gói mới: đọc `chay` (47 đến 130) và `ghi` (151 đến 192).
3. Đẩy bốn lần (sau bước 3, 5, 7, 9), chỉ đẩy nhánh. Job web của CI mất khoảng 25 phút: không ngồi chờ, làm bước kế rồi xem bằng `python3 tools/ci/xem_ci.py`. PHP chỉ `php -l` tại chỗ; Vitest (`--maxWorkers=1`), `tsc`, `eslint` chạy trên đúng file vừa sửa.
4. Một migration (bước 1), sửa `schema.sql` cùng lúc (CI so cả thứ tự cột, chú thích; chạy `down`). Không đổi kiểu, không đổi chú thích cột đang có. Mọi cột `*_id`, `*_by` phải có chỉ mục mà nó đứng đầu.
5. Mẫu test tự viết, **không chép câu nào từ dữ liệu thật** (repo công khai). Mô tả tiêu chí chấm cũng là dữ liệu: nằm trong bảng `rubrics` do lệnh nhập ghi, không chép vào code.
6. **Không thêm loại AI mới.** Chấm bài nói dài gọi loại `write` với khuôn trả lời đang có (mục 1.1 điều 4). Không sửa `KhuonAi`, `SoanLoiNhac`, `ai_prompts`, `BoNoiGia`.
7. Chạy Pint trong đầu trước khi đẩy: closure nhiều lệnh trong dataset phải xuống dòng, có dòng trống trước `return`. Larastan: không gọi `is_array` trên biến đã chắc là mảng; thêm `@property` cho cột mới của model `SpeakingTask`.
8. Màn mới chỉ viết cho giao diện L (không thêm nhánh `laGiaoDienL()`); dùng `Sheet`, `LocChip`, `DongThuVien` (`components/ThuVienL.tsx`), `DangTai`, `LoiTai` như `screens/khoaHoc/KhoaHoc.tsx`.
9. Thiếu chi tiết thì chọn cách giống code đang có và ghi vào "Ghi chú khi làm". Không hỏi người dùng. Không agent phụ, không prettier cả file đang có (file mới thì được). Không sửa `HomNay.tsx`, `design/**`, `resources/css/**`, `welcome.blade.php`.

### Bảng việc

| # | Việc | Sửa | Đọc làm mẫu | Test |
| --- | --- | --- | --- | --- |
| 0 ✅ | `git fetch -q origin && git rebase origin/main`. Sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 6; giữ thêm file ở mục 8) và ghi dòng "Yêu cầu" ở mục 2.5 | `docs/phoi-hop.md` | | |
| 1 ✅ | A: migration, `schema.sql`, model | `database/migrations/2027_05_18_000001_noi_lernweb.php` (mới), `database/sql/schema.sql`, `tools/schema/test_compare_schema.py` dòng 44 (120 → 124), `app/Models/SpeakingTask.php` | `2027_05_11_000001_viet_lernweb.php` | CI |
| 2 ✅ | B1: lớp thuần: so chữ theo thứ tự, luật đạt, quy điểm nói dài, chuyển dữ liệu gói Nói | `app/Support/PhatAm/SoChu.php` (thêm `soThuTu`), `app/Support/Noi/{DiemDocTheo,DiemNoiDai}.php` (mới), `app/Support/NhapLernweb/ChuyenDuLieuNoi.php` (mới) | `SoChu::so` (12 đến 40), `ChuyenDeViet.php` | `tests/Unit/{SoChuThuTu,DiemDocTheo,DiemNoiDai,ChuyenDuLieuNoiLernweb}Test.php` |
| 3 ✅ | B2: API đọc theo, chấm câu; nộp bài nói dài. **Đẩy lần 1** | `app/Support/PhatAm/ChamPhatAm.php` (`cauMau` 26, `cham` 43, `duPhong` 115), `AiPhatAmController.php` (16 đến 45), `app/Support/Noi/{DocTheo,ChamNoiDai}.php` (mới), `DeNoi.php` (`danhSach` 64, `chiTiet` 87), `ChamBaiNoi.php` (`nop` 79, `nopDuPhong` 130, `luotNoi` 219), `BaiNoiController.php`, `DocTheoController.php` (mới), `routes/api.php` (sau dòng 109), `lang/{vi,en}/api.php` | `ChamBaiViet::nopTuDo` (63 đến 105), `ChamBaiNoi::kiemTruoc` (49), `KhoaHocController` | `tests/Feature/{DocTheoApi,NoiDaiApi}Test.php` |
| 4 ✅ | C1: gói `noi`: câu, bảng tiêu chí, đề nói dài; mẫu test | `app/Support/NhapLernweb/GoiNoi.php` (mới), `NhapLernweb.php` dòng 14, `NguonMacDinh.php` dòng 17, `GhiBang.php` dòng 14, `Commands/NhapLernweb.php` (15, 31), `tests/fixtures/lernweb/sprechen/*.json` (mới) | `GoiViet.php` | `tests/Feature/NhapLernwebNoiTest.php` |
| 5 ✅ | C2: bộ đề và phần vào gói `noi`; API bộ đề; workflow; tài liệu nhập. **Đẩy lần 2** | `GoiNoi.php`, `app/Support/Noi/BoDeNoi.php` (mới), `BoDeNoiController.php` (mới), `routes/api.php`, `.github/workflows/nhap-lernweb.yml` (15, 54, 67, 87 đến 104), `docs/nhap-noi-dung.md` | `KhoaHocChuong.php` (`khoa` 39, `danhSach`), `KhoaHocController::xong` | `NhapLernwebNoiTest.php`, `tests/Feature/BoDeNoiApiTest.php` |
| 6 ✅ | D1: app Đọc theo | `lib/docTheo.ts` (mới), `lib/phatAm.ts` (21 đến 26), `components/ai/ChamPhatAm.tsx` (`NutPhatAm` 29), `screens/noi/{DocTheo,NhomDocTheo}.tsx` (mới), `DanhSachNoi.tsx`, `App.tsx` (sau dòng 131), `i18n/{vi,en}.ts` | `screens/khoaHoc/KhoaHoc.tsx`, `BaiViet.tsx` (chỗ dùng `CongAi`) | `screens/noi/DocTheo.test.tsx` |
| 7 ✅ | D2: app Nói dài, Bộ đề nói. **Đẩy lần 3** | `lib/nhanGiong.ts` (thêm `nhanGiongDai`), `lib/noi.ts`, `screens/noi/{NoiDai,BoDeNoi,BoDeNoiChiTiet,KhoiNoi}.tsx` (mới), `BaiNoi.tsx` (dòng 39 đến 64), `DanhSachNoi.tsx`, `App.tsx`, `i18n/{vi,en}.ts` | `screens/viet/{ChungDeLe,VietLai}.tsx`, fake nhận giọng trong `BaiNoi.test.tsx` | `screens/noi/{NoiDai,BoDeNoi}.test.tsx`, sửa `DanhSachNoi.test.tsx` |
| 8 ✅ | E, F: quản trị; xoá và xuất dữ liệu tài khoản; test trình duyệt | `app/Filament/Resources/DeNois/DeNoiResource.php` (62 đến 79, 123 đến 137), `DeVietResource.php` dòng 67, `app/Support/TaiKhoan/XoaTaiKhoan.php` (28), `XuatDuLieu.php` (40, 176), `database/seeders/NguoiHocThuSeeder.php` (47, 121, 228), `tests/Feature/NguoiHocThuSeederTest.php` (35 đến 37: 84 → 86), `.github/scripts/web-checks.sh` dòng 26, `tests/e2e/noi-lernweb.spec.ts` (mới) | `tests/e2e/viet-lernweb.spec.ts`, `g5-tuan7.spec.ts` | `DeNoiQuanTriTest.php`, `XoaTaiKhoanTest.php`, `XuatDuLieuTest.php` |
| 9 ✅ | Đếm trên dữ liệu thật (mục 7), kiểm chung, tài liệu (mục 8). **Đẩy lần 4**, báo người dùng (mục 9) | | | |

**Không làm đợt này:** tạo âm thanh mẫu (chờ quyết định 8); chấm phần của bộ đề bằng AI; sáu bảng điểm chính thức của kỳ thi nói (`speaking_exam_rubrics.json`) và quy đổi điểm theo chứng chỉ (đợt 8); danh sách 38 nguồn tham khảo (`speaking_sources.json`); trang quản trị cho câu đọc theo và bộ đề nói (chỉ nhập bằng lệnh); đổi `SoChu::so` của thẻ từ; lưu file ghi âm.

## 1. Quyết định và số liệu

### 1.1 Quyết định

1. **Luật đạt của câu đọc theo** (luật của gói): `khớp × 2 > tổng`, tổng là số từ của câu mẫu, khớp theo thứ tự, mỗi từ nói ra chỉ ghép một lần, nói thừa không trừ. Đúng một nửa là **chưa đạt**.
   - Chế độ trình duyệt: `SoChu::soThuTu` (dãy con chung dài nhất, mục 3.1). Không dùng `SoChu::so` (ghép tham lam, nhảy cóc khi câu có từ lặp như "die … die").
   - Chế độ Azure: tổng = số từ Azure trả có `error` khác `inserted`; khớp = số từ có `error = none`.
2. **Đọc theo đi qua đường chấm phát âm đang có** (`POST /ai/phat-am`, `/ai/phat-am/du-phong`) với tham số mới `sentence_id`: cùng cổng AI, cùng hạn mức, cùng nút `NutPhatAm`. Người chưa bật AI vẫn nghe mẫu và đọc được câu, chỉ không chấm.
3. **Bài nói dài không gửi âm thanh.** Trình duyệt chép lời (Web Speech API, tự nối lại khi máy tự ngắt); máy chủ chỉ nhận bản chép và số giây. Trình duyệt không chép được (hoặc AI chưa bật) thì người học nói theo đồng hồ rồi tự so với bài mẫu. Azure không dùng cho bài nói dài (REST chỉ nhận âm thanh ngắn), kể cả khi chế độ là `azure`. Chế độ `off` thì không chấm.
4. **AI chấm bài nói dài bằng loại `write`**: bốn tiêu chí của bảng (`task` 35, `vocabulary` 25, `grammar` 25, `coherence` 15), mỗi tiêu chí AI cho 0 đến 10, máy chủ quy ra điểm: `điểm = round(score × max / 10)`, tổng tối đa 100. Tham số gửi AI:
   - `task`: `"Mündliche Aufgabe. Der Text ist das automatisch erkannte Transkript einer gesprochenen Antwort: Rechtschreibung, Groß- und Kleinschreibung und Zeichensetzung nicht bewerten, Aussprache nicht bewerten. Thema: {title}. {prompt}"`;
   - `points`: các ý của đề nối bằng `; `; `criteria`: mỗi dòng `mã | tên | tối đa 10 | mô tả`; `text`: bản chép.
   - Thiếu mã tiêu chí nào trong trả lời thì 502 `ai_tra_loi_hong`. AI giả của test (`BoNoiGia::chamViet`) trả 9 cho mọi tiêu chí, bản chép có "deshalb" thì trả 10: **92** và **100** điểm.
5. **Bản chép cắt ở 3.000 ký tự** (tại khoảng trắng gần nhất; khuôn `write` chỉ nhận `corrected` tới 4.000 ký tự). Bị cắt thì lượt có `cut: true` và app báo "chỉ chấm phần đầu". Dưới `min_words` từ (đếm sau khi cắt, `BaiDoc::soTu`) thì 422 `noi_ngan`.
6. **Thời lượng chỉ là gợi ý**, không chặn nộp (gói ghi `coaching_target_only`). App tự dừng chép ở `long_seconds + 30` giây.
7. **Điểm bài nói dài luôn kèm dòng** "Ước lượng luyện tập trên bản chép lời; không chấm phát âm, ngữ điệu; không phải điểm thi chính thức."
8. **Bộ đề nói chỉ tự luyện**: không ghi âm, không chấm, không đồng hồ. Phần theo cặp: người học nói vai của mình rồi mở bài mẫu. Tiến độ là dấu "đã luyện" từng phần.
9. **Nội dung phần của bộ đề được máy chủ chuyển thành dãy khối chung** khi nhập (mục 1.4), app chỉ có một bộ vẽ khối, không viết riêng chín kiểu phần.
10. **Khoá theo gói**: đề nói dài đi qua `KhoaNoiDung` kind `speak` như đề nói cũ. Nhóm câu và bộ đề dùng luật của `KhoaHocChuong::khoa($goi, $dong)` (dòng có `access_tier`, `level`); bị khoá thì 403 `can_goi` (`kind` = `speak`). Lệnh nhập ghi `access_tier = 2`.
11. Mã: câu giữ mã gốc (`LW-REP-A1-001-01`); đề nói dài `sprechen-<id viết thường>`; bộ đề `<id viết thường>` (vd `lw-sp-goe-a1-01`); nhóm câu `<cấp viết thường>-<chủ đề viết thường, ký tự ngoài a-z0-9 thành "-">` (vd `a1-daily-life`). Nguồn mặc định `lernweb-sprechen` (thêm vào `NguonMacDinh::DS`, tên "Lernweb Sprechen A1–C2").

### 1.2 Hình dạng dữ liệu (sáu file JSON, mỗi file là `{…, "records": [...]}`)

| File | Một bản ghi |
| --- | --- |
| `speaking_sentences.json` (7.000) | `id`, `level` ("A1"), `topic_en`, `grammar_en_de`, `family_id`, `variant_index`, `text_de` (tới 194 ký tự, 3 đến 25 từ), `translation_en` (tới 202), và các trường bỏ qua: `lang`, `mode`, `ai_grading`, `threshold_exclusive`, `content_origin`, `review_status`, `practice_progress_key`, `revision` |
| `speaking_topics.json` (150 đề nói dài) | `id` (`LW-SP-GOE-A1-01-LONG-01`), `parent_exam_id` (id bộ đề), `level`, `title_de` (tới 56), `instructions_de` (tới 206), `cue_cards_de` (3 đến 5 chuỗi), `target_seconds` `[min, max]`, `min_transcript_words`, `rubric_id`; bỏ qua phần còn lại |
| `speaking_long_answers.json` (150) | `id` (trùng id đề), `model_answer_de` (tới 2.173 ký tự); bỏ `model_word_count`, `note_en` |
| `speaking_long_rubrics.json` (6) | `id` (`LW-LONG-TEXT-A1`), `level`, `max_score` (100), `criteria` `[{id, max, label_en, description}]` (4 tiêu chí), `level_expectation_en`, `scale`, `unassessed` (4 chuỗi) |
| `speaking_exams.json` (60 bộ) | `id` (`LW-SP-GOE-A1-01`), `certificate`, `level`, `title_de`, `rubric_id` (bỏ), `time` `{preparation_minutes, exam_minutes, mode}` (`pair`, `group`, `single_with_examiner`), `format_version`, `parts` (2 hoặc 3) |
| `speaking_model_answers.json` (60) | `id` (trùng id bộ), `parts` cùng số lượng, cùng thứ tự; mỗi phần lặp lại trường của đề và thêm trường bài mẫu |

Trường của một phần (bên đề): `part`, `type` (9 kiểu: `self_introduction`, `information_exchange`, `request_response`, `personal_questions`, `personal_monologue`, `joint_planning`, `presentation`, `feedback_and_questions`, `discussion`), `title_de` (tới 84), `instructions_de` (tới 232), `target_minutes?`, và tuỳ kiểu: `scenario_de` (chuỗi), `themes_de`, `cue_cards_de`, `additional_theme_cards`, `partner_cards_de`, `role_cards_de` (mảng chuỗi), `position_cards_de` `{pro, contra}`, `follow_up` `[{question_de, note?}]`, `options` và `partner_options` `[{title_de, cue_cards_de?, position_cards_de?, follow_up?}]`, `partner_option` (một object như phần tử của `options`), `visual_mode` (bỏ).

Trường thêm bên bài mẫu: `model_answer_de`, `model_dialogue` `[{speaker, text_de}]`, `model_dialogues`, `additional_theme_dialogues`, `partner_model_dialogues` `[{card_de, turns: [{speaker, text_de}]}]`, `follow_up` `[{question_de, model_answer_de}]`, `partner_feedback` (mảng hoặc một object `{question_de, model_answer_de}`), `model_length_note`, `assessment_note_de`; trong `options`, `partner_options`, `partner_option` mỗi phần tử có thêm `model_answer_de`, `model_dialogue`, `follow_up` có đáp án, `partner_feedback`. `speaker` là `A`, `B` hoặc `Prüfer/in`.

### 1.3 Số phải ra trên dữ liệu thật

- Câu: 7.000 (A1 1.000, A2 1.000, B1 1.500, B2 1.500, C1 1.000, C2 1.000); 60 nhóm (mỗi cấp 10; 40 nhóm 100 câu, 20 nhóm 150 câu); mã không trùng.
- Bảng tiêu chí nói dài: 6, mỗi bảng 4 tiêu chí, tổng `max` 100.
- Đề nói dài: 150 (A1 10, A2 20, B1 20, B2 40, C1 40, C2 20); đủ 150 bài mẫu; 150 đề đều trỏ tới một trong 60 bộ; giây gợi ý theo cấp: 20–45, 45–90, 120–180, 180–240, 240–300, 300–480; số từ tối thiểu 12, 20, 40, 60, 80, 100.
- Bộ đề: 60 (mỗi cấp 10), 150 phần (30 bộ 3 phần, 30 bộ 2 phần); 60 phần có `target_minutes`.
- Khối (mục 1.4, đếm cả khối lồng trong nhóm): **630 khối đề** (`list` 470 với 1.250 mục, `text` 10, `group` 150), **870 khối mẫu** (`text` 340, `dialogue` 190 với 680 lượt thoại, `qa` 190 với 210 cặp, `group` 150). 0 lỗi.

### 1.4 Chuyển một phần thành khối (`ChuyenDuLieuNoi::khoiDe`, `khoiMau`)

Khối: `{k, l, …}` với `k` là kiểu vẽ, `l` là nhãn (app dịch nhãn). Đi đúng thứ tự dưới đây; trường rỗng hoặc không có thì bỏ.

**Khối đề** (từ phần bên đề; `options` gọi đệ quy cùng hàm):

1. `scenario_de` → `{k: "text", l: "scenario", t}`
2. `themes_de` → `{k: "list", l: "themes", i: [...]}`; `cue_cards_de` → `l: "cards"`; `additional_theme_cards` → `l: "extra"`; `partner_cards_de` → `l: "partner_cards"`; `role_cards_de` → `l: "roles"` (đúng thứ tự này)
3. `position_cards_de` → `{k: "list", l: "positions", i: ["Pro: …", "Contra: …"]}`
4. `follow_up` → `{k: "list", l: "follow_up", i: [question_de, …]}` (bỏ `note`)
5. mỗi phần tử `options` → `{k: "group", l: "option", title, b: [khối đề của phần tử]}`
6. mỗi phần tử `partner_options`, hoặc `partner_option` → `{k: "group", l: "partner_option", title, b}`

**Khối mẫu** (từ phần bên bài mẫu):

1. `model_answer_de` → `{k: "text", l: "answer", t}`
2. `model_dialogue` → `{k: "dialogue", l: "dialogue", turns: [{s, t}]}`
3. mỗi phần tử `model_dialogues` → `{k: "dialogue", l: "dialogue", title: card_de, turns}`; `additional_theme_dialogues` → `l: "extra"`; `partner_model_dialogues` → `l: "partner_cards"`
4. `follow_up` → `{k: "qa", l: "follow_up", i: [{q, a}]}`
5. `partner_feedback` (object thì coi là mảng một phần tử) → `{k: "qa", l: "feedback", i}`
6. `options` → nhóm `l: "option"`; `partner_options` / `partner_option` → nhóm `l: "partner_option"` (`b` là khối mẫu của phần tử, **không** lấy `assessment_note_de` trong nhóm)
7. `model_length_note` → `{k: "text", l: "length_note", t}`
8. chỉ ở cấp phần: `assessment_note_de` → `{k: "text", l: "note", t}`

Lỗi (báo, không ghi gì): kiểu phần lạ; số phần bên đề và bên mẫu khác nhau hoặc `part`, `type` lệch; phần không ra khối đề nào; lượt thoại thiếu `speaker` hoặc `text_de`; cấp lạ; đề nói dài không có bảng tiêu chí hoặc không có bài mẫu; câu thiếu `text_de` hoặc `translation_en`, câu quá 300 ký tự; mã trùng.

## 2. Database (bước 1)

Một migration `2027_05_18_000001_noi_lernweb.php`; bốn bảng mới thêm ở cuối `schema.sql` (120 → 124 bảng).

**2.1 `speaking_sentences`** ("Câu đọc theo"): `id` INT UNSIGNED tự tăng; `code` VARCHAR(24) ascii NOT NULL; `lang` VARCHAR(8) ascii mặc định `de`; `level` TINYINT UNSIGNED NOT NULL; `group_key` VARCHAR(40) ascii NOT NULL; `topic` VARCHAR(60) NOT NULL (tên chủ đề, tiếng Anh); `grammar` VARCHAR(60) NULL; `family` VARCHAR(16) ascii NULL; `text` VARCHAR(300) NOT NULL; `meaning_en` VARCHAR(400) NOT NULL; `audio_path` VARCHAR(160) ascii NULL (chú thích: file giọng đọc, để trống tới khi người dùng chọn giọng); `access_tier` TINYINT UNSIGNED mặc định 2; `status` VARCHAR(20) ascii mặc định `draft`; `source_id` SMALLINT UNSIGNED NULL; `sort` INT mặc định 0; `published_at`; sáu cột audit và `deleted_at` như `writing_tasks`. Chỉ mục: `uq_ssent_code (code)`, `ix_ssent_group (status, group_key, sort)`, `ix_ssent_source`, `ix_ssent_*_by`.

**2.2 `speaking_sets`** ("Bộ đề nói"): `id` INT UNSIGNED; `code` VARCHAR(24) ascii NOT NULL; `lang`; `title` VARCHAR(160); `certificate` VARCHAR(120) NOT NULL; `level` TINYINT UNSIGNED NULL; `meta` JSON NULL (`{prep_minutes, exam_minutes, mode, format}`); `access_tier`, `status`, `source_id`, `sort`, `published_at`, audit như trên. Chỉ mục: `uq_ssets_code`, `ix_ssets_browse (status, level, sort)`, `ix_ssets_source`, `ix_ssets_*_by`.

**2.3 `speaking_parts`** ("Phần của bộ đề nói"): `id` INT UNSIGNED; `set_id` INT UNSIGNED NOT NULL; `part` TINYINT UNSIGNED NOT NULL; `type` VARCHAR(24) ascii NOT NULL; `title` VARCHAR(160) NOT NULL; `instructions` TEXT NOT NULL; `target_minutes` TINYINT UNSIGNED NULL; `content` JSON NOT NULL (khối đề); `sample` JSON NULL (khối mẫu); audit và `deleted_at` như `course_blocks`. Chỉ mục: `uq_sparts (set_id, part)`, `ix_sparts_*_by`.

**2.4 `user_speaking_progress`** ("Tiến độ đọc theo và bộ đề nói"): `user_id` BIGINT UNSIGNED; `kind` VARCHAR(8) ascii (`sentence`, `part`); `item_id` BIGINT UNSIGNED; `attempts` SMALLINT UNSIGNED mặc định 0; `best` TINYINT UNSIGNED NULL (câu: phần trăm từ khớp cao nhất); `done_at` INT UNSIGNED NULL (câu: lần đầu đạt; phần: lúc đánh dấu); `updated_at` INT UNSIGNED NOT NULL. Khoá chính `(user_id, kind, item_id)`; `ix_usp_item (item_id, kind)`.

**2.5 Cột thêm vào bảng đang có.**

- `speaking_tasks`, sau `max_seconds`: `code` VARCHAR(40) ascii NULL; `kind` VARCHAR(8) ascii NOT NULL mặc định `short` (`short`, `long`); `min_seconds` SMALLINT UNSIGNED NULL; `long_seconds` SMALLINT UNSIGNED NULL; `min_words` SMALLINT UNSIGNED NULL; `sample` TEXT NULL; `rubric_id` SMALLINT UNSIGNED NULL; `set_id` INT UNSIGNED NULL. Chỉ mục `uq_stasks_code (code)`, `ix_stasks_rubric`, `ix_stasks_set`. `max_seconds` (TINYINT, 10 đến 30) giữ nguyên; đề dài ghi 30 và không dùng.
- `pronunciation_attempts`, sau `example_id`: `sentence_id` BIGINT UNSIGNED NULL, `ix_pron_sentence`.
- Bảng `rubrics` dùng lại cho nói dài: `skill = speak`, `criteria` là `[{code, name, max, desc}]` (không có `levels`), `max_points` 100, `multiplier` 1, `certificate` lấy từ `scale`, `rules` = `{level_expectation, unassessed}`. Vì thế `DeVietResource` dòng 67 phải lọc `where('skill', 'write')` (bước 8).

Dòng "Yêu cầu" ghi vào `docs/phoi-hop.md` (bước 0), gửi phiên Xoá nội dung: đợt 6 thêm `speaking_sentences`, `speaking_sets`, `speaking_parts` (nội dung, xoá cùng nội dung) và `user_speaking_progress` (dữ liệu học, có `user_id`); `rubrics` có thêm dòng `skill = speak`, vẫn là khung.

## 3. Máy chủ (bước 2, 3, 5)

**3.1 Lớp thuần (bước 2).**

- `SoChu::soThuTu(string $cauMau, string $ngheDuoc): list<{word, heard}>`: cùng cách tách và chuẩn chữ như `so` (mỗi chữ của câu mẫu lấy từ đầu tiên sau khi làm sạch), nhưng ghép bằng dãy con chung dài nhất rồi lần ngược để biết từ nào khớp. Chỉ xét 200 từ đầu của lời nghe được. Test: câu có từ lặp mà người nói bỏ từ đầu; lời nói đảo thứ tự; nói thừa; rỗng; `ß`/`ss`.
- `DiemDocTheo::tu(list $tu, string $nha): array{matched, total, passed, percent}` theo quyết định 1 (`$nha` là `azure` hoặc `browser`). Test biên: 2/4 chưa đạt, 3/5 đạt, 0 từ chưa đạt, Azure có từ `inserted`, `mispronounced`, `omitted`.
- `DiemNoiDai::tinh(list $tieuChi, array $diemAi): array{criteria: [{code, name, max, score, comment}], total}` theo quyết định 4; thiếu mã thì ném `InvalidArgumentException`. `DiemNoiDai::cat(string $chep): array{0: string, 1: bool}` cắt 3.000 ký tự tại khoảng trắng.
- `ChuyenDuLieuNoi`: `cau`, `bang`, `deDai`, `boDe`, `khoiDe`, `khoiMau` trả `{dong, loi}` như `ChuyenDeViet`; `dem(array $khoi)` đếm khối, mục, lượt thoại, cặp hỏi đáp (cả trong nhóm) cho báo cáo. Test đơn vị dựng mảng tại chỗ cho **mọi** trường ở mục 1.4 (mẫu test ở bước 4 không cần phủ hết).

**3.2 Đọc theo (bước 3).**

- `GET /noi/doc-theo` → `{data: {groups: [{key, level: "A1", topic, total, passed, locked?: true}], total, passed}}`, xếp theo cấp rồi tên chủ đề. Chỉ câu `published`, chưa xoá. Khách xem thử: `passed` 0.
- `GET /noi/doc-theo/{key}` (`[a-z0-9-]{3,40}`) → `{data: {key, level, topic, sentences: [{id, text, en, grammar, passed, best, audio_url}]}}` xếp theo `sort`; nhóm không có câu thì 404; bị khoá thì 403.
- `ChamPhatAm::cauMau` nhận thêm `?int $cauId`: câu `published` của nhóm không bị khoá (`kieu` = `speaking_sentence`, có `sentence_id`). Hai hàm `cham`, `duPhong` ghi `pronunciation_attempts.sentence_id`. Với câu: chế độ trình duyệt dùng `soThuTu`; lượt có `status = ok` thì cập nhật `user_speaking_progress` (`attempts + 1`, `best` lớn nhất, `done_at` đặt một lần khi đạt) và trả thêm `data.pass = {matched, total, passed, first}` (`first`: lần đầu đạt). Lượt rỗng không tính.
- `AiPhatAmController`: đúng một trong ba `card_id`, `example_id`, `sentence_id`.

**3.3 Nói dài (bước 3).**

- `GET /noi`: mỗi đề thêm `kind`, `seconds` (`[min_seconds, long_seconds]` hoặc `null`). `GET /noi/{id}` của đề dài thêm `kind`, `min_seconds`, `long_seconds`, `min_words`, `sample`, `criteria` `[{code, name, max, desc}]` (từ `rubrics`), `set` `{code, title}` hoặc `null`.
- `POST /noi/{id}/nop/dai` (throttle và `goi:speak` như dòng 108): `{transcript: chuỗi tới 20.000 ký tự, seconds: số nguyên 1 đến 10800}` kèm `LamDe::LUAT`. `ChamNoiDai::nop`: chặn khách → cổng AI → chế độ `off` thì 503 → lượt bài nói trong ngày và lượt AI chung (như `kiemTruoc`, không đòi chế độ) → chuẩn chữ, cắt, kiểm `min_words` → AI → ghi `speaking_attempts` (`provider = browser`, `overall_score` = tổng, `vocab_score`, `grammar_score` = điểm AI × 10, `audio_ms` = giây × 1000, `result` = `{kind: "long", criteria, summary, errors, corrected, tips, cut, words}`), giữ `LAN_GIU` lượt như `chamAi`. Trả như `nop` (qua `traVe`, đề luyện vẫn ghi được).
- `ChamBaiNoi::luotNoi`: lượt dài trả thêm `kind: "long"`, `criteria`, `summary`, `seconds`, `word_count`, `cut`; các khoá cũ giữ nguyên (rỗng).
- Đề `long` gọi `nop`, `nop/du-phong` thì 404; đề `short` gọi `nop/dai` thì 404.

**3.4 Bộ đề (bước 5).**

- `GET /noi/bo-de` → `{data: [{code, title, certificate, level, parts, done, locked?: true}]}` xếp theo cấp, `sort`.
- `GET /noi/bo-de/{ma}` (`[a-z0-9-]{3,24}`) → `{data: {code, title, certificate, level, time: {prep, exam, mode}, parts: [{part, type, title, instructions, target_minutes, blocks, sample, done}], tasks: [{id, title, level}]}}` (`tasks`: đề nói dài `published` có `set_id` này).
- `PUT /noi/bo-de/{ma}/phan/{so}/xong` `{done: bool}` (throttle `120,1`): ghi hoặc xoá dòng `kind = part`; khách bị chặn; trả `{data: {done}}`.

Test bước 3 và 5 có trường hợp lỗi: khoá gói, khách, nhóm lạ, câu nháp, sai chế độ chấm (409), bản chép ngắn (422), hết lượt (429), đề sai kiểu (404), cắt 3.000 ký tự, điểm 92 và 100, lượt dài hiện trong `GET /noi/{id}`, đạt lần hai không đổi `done_at`.

## 4. Gói nhập `noi` (bước 4, 5)

- `php artisan app:nhap-lernweb noi <thư mục>`: tìm sáu file theo tên trong thư mục, rồi trong `sprechen/`, `content/`, `public/data/`, `server/` của nó. Thiếu file nào thì mã 2 và kể tên. JSON hỏng: mã 2. Có lỗi dữ liệu: mã 1, không ghi gì.
- Lượt 1 chuyển và đếm; lượt 2 ghi trong một transaction theo thứ tự: `rubrics` → `speaking_sets` → `speaking_parts` → `speaking_tasks` (có `rubric_id`, `set_id`) → `speaking_sentences` (từng đợt 500). Dùng `ghiBang`; thêm ba bảng có `status` vào `GhiBang::COT_NGAY` với `published_at`.
- Đề nói dài: `title` = `title_de`, `prompt` = `instructions_de`, `points` = `cue_cards_de`, `kind = long`, `max_seconds = 30`, `sort = cấp × 1000 + vị trí`. Bộ đề: `sort = cấp × 1000 + vị trí`. Câu: `sort` = vị trí trong file.
- Khoá đếm của báo cáo: `cau`, `cau A1` … `cau C2`, `nhom_cau`, `bang_tieu_chi`, `de_dai`, `de_dai A1` …, `bo_de`, `phan`, `khoi_de`, `muc_de`, `khoi_mau`, `luot_thoai`, `cap_hoi_dap`. Mục ghi: `bang_tieu_chi`, `bo_de_noi`, `phan_noi`, `de_noi_dai`, `cau_doc_theo` (thêm tên tiếng Việt vào `Commands/NhapLernweb.php` dòng 31).
- Dòng đã có mà không còn trong file: chỉ báo, không xoá. Chạy lại không tạo, không sửa. `--ban-nhap` ghi nháp; dòng đang xuất bản không bị kéo về nháp.
- **Mẫu test** `tests/fixtures/lernweb/sprechen/` (sáu file, tự viết): 8 câu trong 3 nhóm (`a1-food` 3, `a1-daily-life` 2, `b1-work` 3); 2 bảng tiêu chí (A1, B1; 35/25/25/15); 2 đề nói dài (A1: 20–45 giây, 12 từ, 4 ý; B1: 120–180 giây, 40 từ, 3 ý) kèm 2 bài mẫu; 2 bộ đề, mỗi bộ 3 phần:
  - A1: `self_introduction` (3 thẻ, 2 câu hỏi phụ, một câu có `note`), `information_exchange` (2 chủ đề, 2 thẻ, 1 thẻ thêm; mẫu 2 hội thoại + 1 hội thoại thêm, mỗi hội thoại 2 lượt), `request_response` (2 thẻ, `visual_mode`; mẫu 2 hội thoại 2 lượt);
  - B1: `joint_planning` (4 thẻ; mẫu một hội thoại 4 lượt), `presentation` (2 `options`, mỗi cái 2 thẻ và 1 câu hỏi phụ; mẫu mỗi cái có bài nói, đáp án câu hỏi phụ, `partner_feedback` dạng object), `feedback_and_questions` (1 câu hỏi phụ; mẫu có bài nói, đáp án, `partner_feedback` 2 phần tử).
  - Số phải ra: 8 câu, 3 nhóm, 2 bảng, 2 đề dài, 2 bộ, 6 phần, **14 khối đề, 25 khối mẫu, 14 lượt thoại, 9 cặp hỏi đáp**.
- Workflow `nhap-lernweb.yml`: thêm `noi` vào `options` và vào hai điều kiện `if` (như `viet`); bước kiểm sáu file ở `~/lernbuch/shared/lernweb/sprechen/`; `thu_muc` cho `noi`. `docs/nhap-noi-dung.md`: đoạn gói `noi` với số ở mục 1.3 và lệnh `scp` sáu file (để phẳng trong `sprechen/`).

## 5. App (bước 6, 7)

**5.1 Mục Bài nói (`DanhSachNoi.tsx`).** Dưới dòng mô tả thêm hai lối vào, chỉ hiện khi máy chủ báo có nội dung (`GET /noi` trả thêm `extra: {sentences, sets}` cạnh `data`): "Đọc theo" → `/noi/doc-theo`, "Bộ đề nói" → `/noi/bo-de`. **Không đặt hai lối vào này trong `li`** và không để đề dài đứng trước đề ngắn cùng cấp: `tests/e2e/giao-dien-l.spec.ts` (dòng 463 đến 495) bấm `main li a` đầu tiên và chờ nút "Bắt đầu nói". Dòng phụ của đề dài: "B2 · 3–4 phút" (dưới 60 giây: "20–45 giây").

**5.2 Đọc theo.** `DocTheo.tsx`: lọc cấp bằng `LocChip`, mỗi nhóm một `DongThuVien` (tên chủ đề, "12/100 câu đã đạt", khoá). `NhomDocTheo.tsx`: mỗi lần một câu, bắt đầu ở câu chưa đạt đầu tiên: câu tiếng Đức (`lang="de"`, chữ lớn), nghĩa tiếng Anh, nhãn ngữ pháp, `NutPhatAm` (thêm prop `sentenceId`, `onKetQua`; nút nghe mẫu có sẵn trong đó, truyền `url` = `audio_url`), dòng "Đạt: khớp 5/6 từ" hoặc "Chưa đạt: khớp 2/6 từ, cần hơn một nửa", nút "Câu trước", "Câu sau", ô "Chỉ câu chưa đạt", đếm "Câu 12/100 · đã đạt 5". `NutPhatAm` trả `null` khi AI chưa sẵn sàng hoặc chế độ `off` (dòng 134): khi đó màn tự hiện `AudioButton` để vẫn nghe được mẫu, kèm lời mời bật AI bằng `CongAi` như `BaiViet.tsx` (dòng 221). `lib/phatAm.ts`: `MucDoc` thêm `{ sentence_id }`, kết quả thêm `pass?`.

**5.3 Nói dài.** `BaiNoi.tsx` `TaiDe`: `de.kind === 'long'` thì trả `<NoiDai de={de} />`. `NoiDai.tsx`: đề, các ý, thời lượng gợi ý, bảng tiêu chí và bài mẫu trong `details` (như `BaiViet.tsx`); nút "Bắt đầu nói" → đồng hồ đếm, số từ đã chép cập nhật khi nói → "Dừng" → hiện bản chép (chỉ đọc, `lang="de"`), nút "Nộp cho AI chấm" (tắt khi chưa đủ `min_words`, có dòng giải thích) và "Nói lại". Kết quả: tổng điểm /100, dòng ở quyết định 7, bảng bốn tiêu chí (`BangDiemL`), nhận xét, lỗi (`DsLoi`), bản đã sửa, gợi ý, dòng "chỉ chấm phần đầu" khi `cut`; các lượt trước như `BaiNoi`. Không có `SpeechRecognition` hoặc AI không dùng được: dòng giải thích, đồng hồ bấm tay, bài mẫu. Mở từ đề luyện thì gửi kèm `thanDe(thamDe)`.

`lib/nhanGiong.ts` thêm `nhanGiongDai({ toiDaGiay, onChu })` → `{ ketQua: Promise<{ text, giay } | { loi }>, dung(), huy() }`: `continuous = true`; cộng dồn chữ qua các phiên; `onend` tới khi người dùng chưa bấm dừng và chưa hết giờ thì mở phiên mới (tối đa 200 lần); `not-allowed`, `service-not-allowed` dừng hẳn (`tu-choi`); `no-speech`, `aborted` thì nối tiếp; lỗi khác: có chữ thì trả chữ, không thì `loi`. Không sửa `nhanGiong` đang có.

**5.4 Bộ đề nói.** `BoDeNoi.tsx`: danh sách theo cấp (`LocChip`, `DongThuVien`: tên, "Goethe-Zertifikat B1 · 3 phần", "đã luyện 1/3"). `BoDeNoiChiTiet.tsx`: đầu trang (chứng chỉ, thời gian chuẩn bị và thi, hình thức `pair`/`group`/`single_with_examiner`), mỗi phần một `section`: "Teil 1 · tên", hướng dẫn (`lang="de"`), "Nên nói khoảng n phút" khi có, khối đề, `details` "Xem bài mẫu (nên nói xong rồi mới xem)" chứa khối mẫu, ô đánh dấu "Đã luyện phần này" (gọi `PUT`, lỗi thì trả ô về như cũ và báo); cuối trang liên kết tới các đề nói dài cùng chủ đề. `KhoiNoi.tsx` vẽ đệ quy: `text` (nhãn + đoạn), `list` (nhãn + `ul`), `qa` (`dl` hỏi, đáp), `dialogue` (tiêu đề thẻ + danh sách lượt, tên người nói đậm), `group` (tiêu đề + khối con, viền trái). Nội dung tiếng Đức có `lang="de"`. Nhãn dịch qua i18n theo `l`: `scenario`, `themes`, `cards`, `extra`, `partner_cards`, `roles`, `positions`, `follow_up`, `option`, `partner_option`, `answer`, `dialogue`, `feedback`, `length_note`, `note`; nhãn lạ thì không hiện nhãn.

**5.5 Chung.** Route trong `App.tsx`: `noi/doc-theo`, `noi/doc-theo/:nhom`, `noi/bo-de`, `noi/bo-de/:ma` (tải lười như `BaiNoi`). Chữ mới của nói dài thêm cuối nhóm `baiNoi` (dòng 158); hai nhóm mới `docTheo`, `boDeNoi` thêm sau nhóm `khoaHoc` (cuối file), cả `vi.ts` và `en.ts`. Test Vitest có: đạt và chưa đạt, AI chưa bật, lỗi 409 và 429 khi chấm câu, nhận giọng tự nối phiên, bản chép ngắn, kết quả 92 điểm, không có nhận giọng, đánh dấu phần lỗi mạng, khối lồng nhau.

## 6. Quản trị, tài khoản, test trình duyệt (bước 8)

- `DeNoiResource`: ô "Kiểu đề" chỉ xem (`short`, `long`); ô `sample`, `min_words`, `min_seconds`, `long_seconds` chỉ hiện với đề `long`; cột và bộ lọc "Kiểu"; cấp tới C2 (`QuyenNoiDung::CAP`). `DeVietResource` dòng 67: lọc `skill = write`. Test trong `DeNoiQuanTriTest` (sửa đề dài giữ nguyên `kind`, `code`, `rubric_id`).
- `XoaTaiKhoan` và `XuatDuLieu`: thêm `user_speaking_progress` (như `user_block_progress`); sửa test tương ứng.
- Tài khoản thử 42: `SO_TAI_KHOAN_HOC = 42`, `TAI_KHOAN_NOI_LERNWEB = [42]`: AI dùng được ngay và gói Premium như tài khoản 31 (`TAI_KHOAN_G5_TUAN_7`; cách đặt xem khối `TAI_KHOAN_G5_TUAN_4` dòng 192 đến 198), mỗi lần chạy xoá `speaking_attempts`, `pronunciation_attempts`, `user_speaking_progress` của tài khoản. `NguoiHocThuSeederTest`: 84 → 86.
- `web-checks.sh` dòng 26: thêm `&& php artisan app:nhap-lernweb noi tests/fixtures/lernweb --ghi -n --no-ansi`.
- `tests/e2e/noi-lernweb.spec.ts` (hai cỡ màn hình, WCAG hai nền, không tràn ngang, không lỗi console, như `viet-lernweb.spec.ts`):
  1. `/app/noi` có hai lối vào; Đọc theo → nhóm Food → ghi âm bằng micro giả của Chromium (máy thử chạy bộ chấm giả, mọi từ `none`) → thấy "Đạt" → "Câu sau"; quay lại danh sách nhóm thấy "1/3".
  2. Đề nói dài A1: `page.addInitScript` cài lớp `webkitSpeechRecognition` giả (gọi `start` thì phát một kết quả có ít nhất 12 từ và chữ "deshalb"; `stop` thì gọi `onend`) → Bắt đầu, Dừng, Nộp → tổng 100/100, có dòng ước lượng.
  3. Bộ đề B1: mở bài mẫu của phần 2, thấy hai nhóm lựa chọn; đánh dấu đã luyện phần 1; danh sách bộ đề hiện "1/3".
- `grep -n "toHaveCount\|main li a" tests/e2e/*.ts` gần `/app/noi` và sửa kỳ vọng nếu danh sách đề nói có thêm đề mẫu.

## 7. Đếm trên dữ liệu thật (bước 9)

Sáu file đã nằm sẵn ở `/mnt/user-data/uploads/DU LIEU WEB/Sprechen_nói/` (`content/speaking_sentences.json`, `public/data/speaking_topics.json`, `public/data/speaking_exams.json`, `server/speaking_long_answers.json`, `server/speaking_long_rubrics.json`, `server/speaking_model_answers.json`); không có thì bỏ bước này và ghi lại. Script PHP trần ở `/tmp` (không commit) `require` `ChuyenDuLieuNoi.php`, **chỉ in số**. Phải ra đúng mục 1.3. Thêm hai phép kiểm trên cả 7.000 câu: `SoChu::soThuTu(câu, câu)` khớp đủ mọi từ; với câu có số từ chẵn, lời nghe chỉ gồm nửa sau của câu thì `DiemDocTheo` cho **chưa đạt**, thêm một từ đứng ngay trước nửa đó thì **đạt**.

## 8. Kiểm chung và tài liệu (bước 9)

- `php -l`, `tsc`, `eslint`, Vitest trên file đã sửa. CI php, web xanh (test chập chờn cũ như `DeLuyen.test.tsx`, `tuan8.spec.ts` thì chạy lại job).
- `docs/huong-dan-lam-viec.md`: đoạn "Có thêm từ Đức–Anh đợt 6" sau đoạn đợt 5. `docs/lo-trinh-de-en.md` dòng đợt 6: xong trên nhánh. `CLAUDE.md`: đợt 6 xong; kế tiếp theo lộ trình.
- `docs/viec-cua-nguoi-dung.md`: việc 60 (sau khi các đợt lên `main`): tải sáu file lên `lernbuch/shared/lernweb/sprechen/` bằng `scp`, chạy workflow `nhap-lernweb` với `goi = noi`, `chay-thu` rồi `ghi`; so số; thử một câu đọc theo, một đề nói dài (Chrome hoặc Edge, cần AI bật), một bộ đề.
- `docs/phoi-hop.md`: dòng của mình giữ thêm `app/Support/Noi/**`, `app/Support/PhatAm/{SoChu,ChamPhatAm}.php`, `app/Models/SpeakingTask.php`, `app/Filament/Resources/DeNois/**`, `screens/noi/**`, `components/ai/ChamPhatAm.tsx`, `lib/{noi,docTheo,nhanGiong,phatAm}.ts`.
- Đánh dấu ✅ các bước trong bảng việc.

## 9. Báo người dùng (ngắn, tiếng Việt)

Đợt 6 xong trên nhánh, CI xanh, **chưa lên `main`**. Kể: ba thứ người học thấy; số đếm trên dữ liệu thật có khớp không; chỗ làm khác file này. Nhắc: chưa có file giọng mẫu, câu đọc theo đang dùng giọng của trình duyệt cho tới khi người dùng chọn giọng (`docs/viec-nghe-thu-giong.md`); bài nói dài chỉ chấm được trên trình duyệt chép được lời (Chrome, Edge) và điểm là ước lượng trên bản chép, không chấm phát âm; bộ đề nói là tự luyện, chưa chấm.

## Ghi chú khi làm

Xong 18/12 trên nhánh `work/du-lieu-de-en`, chưa lên `main`.

- Đếm trên dữ liệu thật khớp đủ mục 1.3, 0 lỗi; `soThuTu(câu, câu)` khớp đủ 7.000 câu; luật nửa số từ đúng trên 3.428 câu có số từ chẵn.
- Mẫu test ra 23 mục danh sách ở khối đề (file việc không ghi số này).
- `ChamBaiNoi::kiemTruoc` đổi thành `public`, nhận `null` (chế độ nào cũng được trừ tắt) để bài nói dài dùng chung.
- `GET /noi` trả thêm `extra` cạnh `data`; `GET /noi/{id}` của mọi đề có thêm `kind` (test cũ `BaiNoiApiTest` sửa theo).
- Lượt nói dài lưu `words_count` trong `result`; `pron_score`, `fluency_score` để trống; `vocab_score`, `grammar_score` là điểm AI × 10.
- Câu đọc theo: khoá theo bậc lớn nhất của nhóm (`MAX(access_tier)`); chấm câu bị khoá trả 403 `can_goi` trước bước hạn mức.
- Đánh dấu phần đã luyện: đánh hai lần giữ lúc cũ; khách 403 (`khach_khong_gui`).
- `NutPhatAm` nhận `sentenceId`, `onKetQua` và tự hiện dòng đạt, chưa đạt; màn câu đọc theo luôn có nút nghe riêng (AI chưa bật vẫn nghe được).
- Tên tiêu chí gửi AI bỏ ký tự `|` và gộp khoảng trắng.
- Không sửa `XoaNoiDung.php` (phiên Xoá nội dung giữ): đã ghi dòng "Yêu cầu" ở `docs/phoi-hop.md`.
