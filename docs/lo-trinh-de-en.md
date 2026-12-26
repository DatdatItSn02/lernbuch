# Dữ liệu Đức–Anh: lộ trình bổ sung chức năng còn thiếu

Viết 17/12/2026, **người dùng duyệt 17/12/2026** (kèm quyết định 3 về nguồn). Nhánh `work/du-lieu-de-en`. Luật chung: `docs/huong-dan-lam-viec.md`; phối hợp với phiên khác: `docs/phoi-hop.md`. Mỗi đợt có một file việc riêng (`docs/viec-de-en-dot-N.md`); file việc viết khi tới đợt, vì phụ thuộc kết quả đợt trước. Đợt 1 đã viết sẵn.

## Vì sao có lộ trình này

Người dùng tự tổng hợp bốn gói dữ liệu (thư mục "DU LIEU WEB" trên máy người dùng; thư mục "Luyện thi" chưa xem, theo yêu cầu) và muốn nhập vào Lernbuch. Dữ liệu là Đức–Anh, không có tiếng Việt. Khoảng một nửa khớp bảng sẵn có sau khi chuyển đổi, nửa còn lại cần chức năng mới.

| Gói | Có gì | Nguồn đọc khi nhập |
| --- | --- | --- |
| Lộ trình học V15 | 72 chương A1–C2 (mỗi chương: Überblick, 3 bài A/B/C, Aussprache, Landeskunde, Vier Fertigkeiten, Selbsttest; 1.791 khối), 8.495 từ, 13.479 câu bài tập trong 2.959 nhóm (8 dạng), 72 kịch bản nghe và 216 hội thoại không có âm thanh, 15 tuyến chủ đề | `lo trinh hoc/raw_v7/` (34 MB). Không đọc file SQLite: cùng dữ liệu, nặng gấp ba |
| Đọc V3 | 100 bài A1–B2, 1.854 câu hỏi (6 dạng), 4.729 mục từ theo bài, 600 câu trắc nghiệm từ | `Lesen_đọc/data/lesen.json` |
| Viết 4.2 | 97 đề (85 viết tự do, 6 điền biểu mẫu A1, 6 viết lại câu C2), 16 bảng tiêu chí theo chứng chỉ, 3.000 câu dịch Anh → Đức, 90 bộ đề | `Schreiben_viết/data/Lernweb_Schreiben_A1-C2_v4.json` |
| Nói 5.2 | 7.000 câu đọc theo, 150 chủ đề nói dài, 60 bộ đề gồm 150 phần (9 kiểu phần) | `Sprechen_nói/content/`, `public/data/`, `server/` |

97 đề viết và 60 bộ nói có ở cả gói Lộ trình (`raw_v7/practice/`) lẫn gói Viết, Nói: **chỉ nhập từ gói Viết, Nói** (mới hơn).

## Quyết định đã chốt

1. **Nội dung gốc là Đức–Anh.** Nghĩa, lời giải thích, tên bài bằng tiếng Anh. Giao diện mặc định tiếng Anh và người học đổi tiếng ở Cài đặt: phần này **đã có từ G3 tuần 2** (`config/app.php`: `ngon_ngu_mac_dinh = en`, `ngon_ngu_giao_dien = [en, vi]`), không làm lại. Chỗ nào chưa có bản tiếng Việt thì giao diện tiếng Việt hiện bản tiếng Anh, không báo gì thêm. Trang quản trị vẫn tiếng Việt.
2. **Dữ liệu thô không vào nhánh code** (48 MB). Repo công khai lại từ 18/12: mẫu test tuyệt đối không chép dữ liệu thật. Gói Lộ trình đang nằm ở nhánh `work/raw-lernweb` (file `raw_v7.tar.gz`, workflow `nhap-lernweb` tự chép lên máy chủ); nhánh này cũng công khai, giữ hay xoá do người dùng quyết định. Mỗi gói một lệnh `php artisan app:nhap-lernweb <gói> <thư mục>`: mặc định chạy thử và in báo cáo, `--ghi` mới ghi; chạy lại không nhân đôi (khoá ổn định lấy từ mã trong dữ liệu). Người dùng tải thư mục lên máy chủ một lần (`~/lernbuch/shared/lernweb/`, khoảng 48 MB), rồi chạy bằng workflow `nhap-lernweb`. Test dùng mẫu nhỏ tự viết ở `tests/fixtures/lernweb/` (cùng hình dạng, không chép dữ liệu thật).
3. **Lệnh nhập tự tạo nguồn mặc định và xuất bản luôn** (người dùng quyết định 17/12: nội dung nhập xong phải hiện trên web). Mỗi gói có một nguồn mặc định `commercial_use = allowed`, tạo khi chưa có: `lernweb-kurs` (từ vựng, khoá học), `lernweb-lesen`, `lernweb-schreiben`, `lernweb-sprechen`; thêm `wiktionary-de` (CC BY-SA 4.0, có lời ghi công) cho IPA. Dòng nguồn đã có thì không ghi đè: người dùng sửa quyền dùng thành `forbidden` hay `unknown` ở trang Nguồn thì lần nhập sau ghi nháp và báo. Cờ `--ban-nhap` để ghi nháp; `--nguon-ma=<mã>` để dùng nguồn khác.
4. **Database chỉ thêm**: migration mới, thêm vào cuối `schema.sql`; không đổi, không xoá cột cũ. Cột `*_vi` bắt buộc (vd `topics.name_vi`) thì ghi bản tiếng Anh vào.
5. **Dùng lại cái đang có trước khi thêm mới**: bộ chạy bài tập, phiên học thẻ, chấm viết và nói bằng AI (Gemini, Azure), trang quản trị. Các máy chủ Node và trang HTML trong các gói (`site/`, `server/`, `public/`) chỉ để tham khảo luật chấm, không đưa vào Lernbuch. Không dùng OpenAI.
6. **Màn mới của app viết cho giao diện L** (từ 17/12 chỉ còn một giao diện, không viết nhánh `laGiaoDienL()` cho code mới): dùng token và lớp sẵn có, theo `docs/viec-giao-dien-l.md`. File phiên Giao diện L đang giữ thì không sửa khi chưa được nhả (mục "Yêu cầu" của `docs/phoi-hop.md`).
7. Mỗi đợt: làm trên nhánh, CI xanh, báo người dùng, **hỏi rồi mới đưa lên `main`**. Nhập thật trên web là việc người dùng bấm, làm được ngay sau mỗi đợt.
8. **Giọng đọc (người dùng yêu cầu 18/12): trước khi tạo bất kỳ âm thanh mới nào, người dùng nghe thử các loại giọng và tự chọn; mục tiêu là giọng tự nhiên nhất có thể.** Cách nghe thử: `docs/viec-nghe-thu-giong.md` (Piper, Azure Neural, Gemini TTS trên cùng ba mẫu chữ). Đợt 6, 7 không tạo âm thanh khi mục này chưa ghi giọng đã chọn. **Giọng đã chọn (người dùng 26/12, 12:27, cho cả web): Supertonic 3, nữ F4, nam M4; đã tạo file cho mọi nội dung, xem `docs/viec-giong-lernbuch.md`.** Trước đó, 18/12 (22:40): hiện tại ưu tiên giọng có sẵn, chưa cần tạo file giọng đọc. Nghĩa là: nội dung chưa có file âm thanh thì đọc bằng giọng tiếng Đức có sẵn của máy người học (giọng trình duyệt, `resources/js/app/lib/speech.ts`, đã là đường dự phòng của `lib/amThanh.ts::nghe`); chưa tạo file bằng Piper, Azure hay Gemini, chưa cần chạy việc nghe thử. Tạo file thì chờ người dùng bảo.

## Các đợt

| Đợt | Việc | Dữ liệu nhập được sau đợt | File việc | Tình trạng |
| --- | --- | --- | --- | --- |
| 1 | **Nền Đức–Anh và từ vựng**: nội dung gốc tiếng Anh hiện đúng ở mọi tiếng giao diện; thẻ có IPA, cụm từ, mẫu giới từ; lệnh nhập từ vựng và cây chủ đề (cấp → chương → bài); trang ghi nguồn | 8.495 từ | `docs/viec-de-en-dot-1.md` | xong: lên `main` và web thật 18/12; 8.495 thẻ và 8.466 file audio đã có trên web thật |
| 1b | File nhập JSON (`lernbuch-import`) nhận nội dung chỉ có tiếng Anh: `meanings`, câu ví dụ, tên chủ đề, bài ngữ pháp cần ít nhất một trong hai tiếng; thêm `base_lang` | (nội dung AI soạn thêm sau này) | `docs/viec-de-en-dot-1b.md` (viết 18/12) | **xong trên nhánh `work/du-lieu-de-en` 18/12, chưa lên `main`**. Chốt: `base_lang` ở gốc file (`vi` mặc định, `en`); tiếng gốc của file phải có, tiếng kia tuỳ; không có migration |
| 2 | **Khoá học theo chương, phần máy chủ**: bảng chương, phần, khối; ngữ pháp tiếng Anh tới C2; bài tập dạng mới (câu mở có bài mẫu, tự chấm khi máy không chấm chắc được, đoạn ngữ cảnh chung); lệnh nhập khoá học; quản trị | 72 chương, 216 bài ngữ pháp, 13.479 câu bài tập | `docs/viec-de-en-dot-2.md` (viết 18/12) | xong trên nhánh `work/du-lieu-de-en` 18/12, chờ lên `main` |
| 3 | **Khoá học theo chương, phần app**: màn Khoá học (chương theo cấp, trang chương, khối), đánh dấu xong, nút Học tiếp, lọc theo 15 tuyến chủ đề, lối vào từ Lộ trình và Hôm nay | (hiện dữ liệu đợt 2) | `docs/viec-de-en-dot-3.md` (viết 18/12) | xong trên nhánh `work/du-lieu-de-en` 18/12, chưa lên `main` |
| 4 | **Đọc**: dạng ghép, câu hỏi mở có bài mẫu, bảng từ theo bài và trắc nghiệm từ, tô sáng dẫn chứng, tới 8 câu ở dạng sắp xếp, tới 30 câu mỗi bài; lệnh nhập | 100 bài đọc | `docs/viec-de-en-dot-4.md` (viết 18/12) | xong trên nhánh `work/du-lieu-de-en` 18/12, chưa lên `main` |
| 5 | **Viết**: đề điền biểu mẫu, đề viết lại câu, bảng tiêu chí theo chứng chỉ (thang điểm có mức, điểm lẻ, luật 0 điểm), cấp C1–C2 ở form, khoảng số từ; bộ câu dịch Anh → Đức; lệnh nhập | 97 đề, 16 bảng tiêu chí, 3.000 câu dịch | `docs/viec-de-en-dot-5.md` (viết 18/12) | xong trên nhánh 18/12, chưa lên `main` |
| 6 | **Nói** (có âm thanh mẫu: cần quyết định 8 trước): kho câu đọc theo, bài nói dài chấm theo bản chép lời, bài mẫu cho đề nói, bộ đề nhiều phần có câu hỏi phụ; lệnh nhập | 7.000 câu, 150 chủ đề, 60 bộ đề | `docs/viec-de-en-dot-6.md` (viết 18/12) | xong trên nhánh 18/12, chưa lên `main`. Không tạo âm thanh: câu đọc theo dùng giọng của trình duyệt, cột `audio_path` để trống tới khi quyết định 8 có giọng |
| 7 | **Nghe từ kịch bản** (cần quyết định 8 trước): workflow tạo âm thanh nhiều giọng (Piper, như audio của thẻ) có sẵn mốc từng câu; câu hỏi nghe thêm các dạng của bài đọc; nối khối kịch bản của khoá học với bài nghe | 72 bài nghe, 216 hội thoại | `docs/viec-de-en-dot-7a.md` (viết 18/12) | **7a xong trên nhánh `work/du-lieu-de-en` 18/12, chưa lên `main`**. **7b xong trên nhánh 18/12, chưa lên `main`** (`docs/viec-de-en-dot-7b.md`): theo quyết định 8 mới, bài nghe kiểu `tts` đọc bằng giọng có sẵn của máy, xuất bản 288 bài, không tạo file. Tách hai phần: **7a** (không cần giọng: tách lời thoại thành câu có người nói, 288 bài nghe ở dạng nháp, nối khoá học, hai lệnh `app:nghe-can-tao` và `app:nghe-dang-ky`, trình phát trong app) làm được ngay; **7b** (script đọc bằng giọng đã chọn, workflow, âm thanh cho 7.000 câu đọc theo) chờ quyết định 8, file việc chưa viết. Câu hỏi nghe giữ trong bộ bài tập của đợt 2, không thêm dạng vào `listening_questions` |
| 8 | **Đề luyện theo chứng chỉ**: quy đổi điểm và ngưỡng đạt từng chứng chỉ (Goethe, telc, DTZ), bộ đề ghép từ đề viết và bộ nói; bài thi thử đầy đủ trong `appendix/03_*.md`; thư mục "Luyện thi" khi người dùng cho xem | 90 bộ đề viết, 60 bộ đề nói | `docs/viec-de-en-dot-8.md` (viết 18/12) | **phần Viết và Nói xong trên nhánh `work/du-lieu-de-en` 18/12, chưa lên `main`**: 90 đề luyện Viết có quy đổi điểm, tự chấm 60 bộ đề Nói theo 6 bảng điểm thi. Còn bài thi thử `appendix/03_*.md` (sau đợt 7, cần âm thanh) và thư mục "Luyện thi" (chờ người dùng cho xem) |
| 9 | **Cổng nhập thật**: lệnh nhập mọi gói kèm tự kiểm số lượng, diễn tập trên bản sao, đưa lên `main`, nhập đủ trên web thật, báo cáo (không tạo audio: quyết định 8) | | `docs/viec-de-en-dot-9.md`: phần 1 xong 19/12 (lệnh `app:nhap-lernweb-tat-ca`, diễn tập đạt với ba gói có file); 19/12 lên `main` và web thật, đã nhập khoá học và bài nghe; Đọc, Viết, Nói chờ file (việc 64) | |
| 10 | **Wortschatz V6** (người dùng gửi 20/12): cập nhật 8.495 từ của khoá học theo bản mới (số nhiều viết đủ, nhiều câu ví dụ, ghi chú dùng từ, IPA theo từ điển), gói mới `tu-chu-de` cho từ theo chủ đề | 8.495 từ cập nhật; 6.488 từ mới trong 24 chủ đề, 195 bộ | `docs/viec-de-en-dot-10.md` | ✅ Lên `main` và web thật 20/12 (bản `ec6aeed`), đã nhập |
| 11 | **Phrase**: gói mới `cum-tu` (câu giao tiếp, động từ, mẫu đi với giới từ), cột `verbs.extra` | 856 câu, 935 động từ, 225 mẫu | `docs/viec-de-en-dot-11.md` | ✅ Lên `main` và web thật 20/12 (bản `ec6aeed`), đã nhập |

Thứ tự 4 đến 7 đổi được theo ý người dùng; đợt 2, 3 phải sau đợt 1; đợt 8 sau 5, 6.

## Ghi chú thiết kế cho từng đợt (chốt lại trong file việc)

**Đợt 2, 3. Khoá học.**

(18/12: thiết kế đợt 2 đã chốt lại trong `docs/viec-de-en-dot-2.md` và có vài chỗ khác ghi chú dưới đây: thân khối giữ markdown và app tự vẽ; khối có thêm kiểu `reading`, `listening`, `writing`, `speaking`; `match` và `tf` thành `mc` có lựa chọn cố định; bộ `course` không hiện ở thư viện Luyện tập; bảng `user_block_progress` để đợt 3 tạo; tuyến chủ đề ghi trong `course_chapters.meta`.)

- Bảng mới: `course_chapters` (mã `K01`, cấp, `A1.1`, tên Đức, tên Anh, số giờ, `meta` JSON), `course_sections` (kiểu: `overview`, `lesson`, `pronunciation`, `culture`, `skills`, `selftest`), `course_blocks` (kiểu, tiêu đề, thân markdown, mã nội dung trỏ tới, hiện khi nào), `user_block_progress`. Dùng lại bảng `courses` (một dòng `deutsch-a1-c2`, `base_lang = en`).
- Kiểu khối: `goals` (Lernziele), `vocab` (trỏ chủ đề nhỏ của đợt 1, học bằng phiên học thẻ sẵn có), `dialog`, `grammar` (trỏ `grammar_lessons`), `exercises` (trỏ `exercise_sets`, làm bằng bộ chạy bài sẵn có), `text` (Text, Landeskunde, Lesen, phần mở đầu Aussprache), `script` (Hörtext: ẩn tới khi làm xong bài nghe; đợt 7 gắn âm thanh).
- Mỗi khối Grammatik thành một bài `grammar_lessons` (`base_lang = en`; cột `level` nhận tới 6). Mỗi khối có bài tập thành một `exercise_sets` (`section = course`).
- Chuyển 8 dạng: `mc` → `mc`; `tf` → `mc` hai lựa chọn; `match` → `mc` với danh sách lựa chọn chung của nhóm; `gap` → `fill`; `order` → `order`; `transform` và ô nhiều chỗ trống → `fill` có cờ tự chấm (không khớp đáp án mẫu thì hiện mẫu, người học tự bấm đúng hay sai); `write`, `say` → dạng mới `open` (ô viết, xong thì hiện bài mẫu, không tính điểm).
- Không nhập: `available_input_block_ids`, bài "transfer" và "review_pool" (dữ liệu tự ghi là nháp cần duyệt sư phạm), các trường `original`, `history`.

**Đợt 4. Đọc.** `reading_questions.type` thêm `match`, `open`; `kind` thêm `vocab`. `reading_texts` thêm `glossary` JSON, `objective`, `minutes`. Dẫn chứng tô sáng bằng cách tìm nguyên văn `evidence` trong bài (dữ liệu bảo đảm khớp đúng một chỗ), không lưu vị trí. Bài ghi "B1–B2" lấy cấp B1. Mọi bài vào kiểu `story`.

**Đợt 5. Viết.** Bảng mới `rubrics` (mã, kỹ năng, chứng chỉ, phần, tiêu chí kèm các mức điểm, luật 0 điểm, hệ số). `writing_tasks` thêm `kind` (`free`, `form`, `rewrite`), `items` JSON, `max_words`, `rubric_id`. Đề `free` có `rubric_id` thì AI chấm theo mức của bảng; đề `form` chấm tại máy chủ theo khoá (nhận nhiều cách ghi ngày, giờ, số điện thoại); đề `rewrite` kiểm từ khoá bắt buộc rồi cho người học tự so với mẫu. 3.000 câu dịch thành các bộ bài `needs_base_lang = en`, nhận 2 đến 5 đáp án mỗi câu.

**Đợt 6. Nói.** Bảng `speaking_sentences` (7.000 câu) và tiến độ; màn Đọc theo: nghe mẫu, ghi âm, đạt khi hơn một nửa số từ khớp theo thứ tự (luật của gói), dùng cách chấm đang bật ở Cài đặt phát âm. Bài nói dài (20 giây tới 8 phút): không tải âm thanh lên; trình duyệt chép lời, AI chấm bản chép lời theo 4 tiêu chí của gói; trình duyệt không chép được thì người học tự so với bài mẫu. `speaking_tasks` thêm `sample`, `min_seconds`, `mode` (`short` như cũ, `long`). Bảng `speaking_sets`, `speaking_parts` cho 60 bộ đề: luyện từng phần một mình, phần theo cặp thì người học nói phần của mình rồi xem bài mẫu.

**Đợt 7. Nghe.** Workflow đọc khối `dialog`, `script` đã nhập, tạo một file cho mỗi bài (mỗi nhân vật một giọng Piper, nghỉ 0,6 giây giữa lượt), ghi `listening_clips` kiểu `file` và `listening_segments` có mốc. `listening_questions` thêm `type`, `items` như bài đọc. Kiểm dung lượng đĩa trước (gói Free 1 GB dùng chung).

**Đợt 8. Đề luyện.** `exam_sets` thêm `certificate`, `scoring` JSON (điểm thô tối đa, hệ số, ngưỡng đạt từng phần); `exam_parts.skill` thêm kiểu trỏ bộ nói nhiều phần. Kết quả luôn ghi "luyện tập, không phải điểm thi chính thức".

## Không làm trong lộ trình này

- Dịch nội dung sang tiếng Việt (có thể làm sau bằng `dich-may` theo chiều Anh → Việt).
- Lịch học 20 tuần của gói Đọc, điểm thi chính thức, chấm phát âm cho bài nói dài.
- Xác minh quyền dùng và độ đúng của từng mục: các gói tự ghi "chờ duyệt độc lập", gói Lộ trình ghi `release_allowed: false`, gói Đọc ghi chưa có xác nhận quyền phát hành từng bài. Người dùng đã quyết định xuất bản (quyết định 3); muốn giữ lại gói nào thì đổi quyền dùng của nguồn gói đó trước khi nhập.

## Việc của người dùng

1. **Trước phần app của đợt 1:** báo phiên Giao diện L nhả các file ghi ở mục "Yêu cầu" của `docs/phoi-hop.md` (hoặc xác nhận phiên đó đã xong).
2. **Sau đợt 1:** tải dữ liệu lên máy chủ một lần (lệnh `scp` ghi ở `docs/nhap-noi-dung.md` khi đợt 1 xong), rồi chạy workflow `nhap-lernweb` (chạy thử, đọc báo cáo, rồi ghi) và workflow `audio`.
3. Khi sẵn sàng: cho xem thư mục "Luyện thi" (đợt 8).
