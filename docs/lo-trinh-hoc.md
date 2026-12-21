# Lộ trình học là chức năng chủ đạo

Người dùng 19/12/2026: "web có chức năng chủ đạo là chức năng lộ trình học như artifact tôi gửi (chỉ tham khảo chức năng, không tham khảo thiết kế hay nội dung). Người dùng mới vào có thể chọn trình độ xong học theo lộ trình tương đương."

Mẫu tham khảo: artifact "Deutsch mit System A1 · Lernpfad" (khoá → chương → bài → từng bước: mục tiêu, từ vựng lật thẻ, hội thoại, ngữ pháp, bài tập từng câu; bài kế mở khi bài trước xong; Selbsttest đạt 85%; ôn câu sai). **Chỉ lấy luồng học.** Giao diện giữ mẫu L, nội dung là dữ liệu đã nhập.

## Đang có gì (19/12)

- Dữ liệu trên web thật: khoá `deutsch-a1-c2`, 72 chương (12 chương mỗi cấp A1 đến C2), 577 phần (mỗi chương: Überblick, ba bài A/B/C, Aussprache, Landeskunde, Vier Fertigkeiten, Selbsttest), 1.791 khối, 720 bộ bài tập (13.479 câu), 288 bài nghe giọng máy, 8.495 từ.
- Máy chủ: `KhoaHocChuong` (danh sách, chương, phần, đánh dấu khối `user_block_progress`, tự đánh dấu khi nộp bộ bài, `hocTiep`), API `khoa-hoc`. Trình độ tự chọn đã có cột: `user_courses.placement_level`.
- App: `/khoa-hoc` (danh sách chương, lọc cấp và tuyến), `/khoa-hoc/K01` (các phần), `/khoa-hoc/K01/S01` (đọc cả phần trên một trang, tick từng khối, bấm bài tập thì sang `/bai-tap/lam` rồi quay về).
- Chỗ yếu với người mới: khoá học không nằm trên thanh điều hướng (chỉ là một dòng link ở Hôm nay); không hỏi trình độ; "Học tiếp" chỉ có sau khi đã đánh dấu một khối; một phần là một trang dài phải tự tick.

Bản mẫu giao diện người dùng đã chốt 19/12 (9 màn, artifact riêng của người dùng): https://claude.ai/artifact/JtoephtuU1pxxrYbwQJqre . File việc tả lại đủ, không cần mở.

## Quyết định

1. **Lộ trình học = khoá học theo chương**, không dựng hệ thống thứ hai. Tên trên giao diện: "Lộ trình" (`/khoa-hoc`, giữ đường dẫn).
2. **Người mới chọn trình độ** (A1 đến C2), lưu ở `user_courses.placement_level` của khoá có chương. Đổi lại được bất cứ lúc nào. Chưa có bài kiểm tra xếp lớp (đợt 4, nếu người dùng muốn).
3. **Khoá mềm** (người dùng chốt 19/12, 12:56): lộ trình gợi ý thứ tự và luôn có một nút "Học tiếp", nhưng chương và bài nào đang mở với gói của người học cũng vào được, không bắt học bài trước. Loại khoá duy nhất là khoá theo gói.
3b. **Quản trị tự chọn chương nào mở, chương nào khoá với gói Free** (người dùng chốt 19/12, 12:56), từng chương một. Chưa chỉnh thì như cũ (Free mở cấp có trong quyền lợi `levels` của gói, hiện là A1). Bộ bài tập, bài nghe, bài ngữ pháp của một chương đi theo chương đó.
4. Chương dưới trình độ đã chọn vẫn xem và học được; không tính là "còn nợ".
5. Tiến độ ở máy chủ (`user_block_progress`), không ở máy người học.
6. Các module Chủ đề, Luyện tập, Nghe, Đọc, Viết, Nói giữ nguyên, thành chỗ "luyện thêm". Màn "Lộ trình" cũ của G5 (`/lo-trinh`, `path_modules`, chỉ hiện khi có module) **không đụng tới**; muốn bỏ thì hỏi người dùng trước.
7. Không tham khảo màu, phông, bố cục của mẫu.

## Mô hình một lộ trình học

**Khung nội dung (bốn tầng, đã có trong database):**

| Tầng | Là gì | Số lượng | Bảng |
| --- | --- | --- | --- |
| Khoá | Deutsch A1–C2, giải thích bằng tiếng Anh | 1 | `courses` |
| Cấp | A1, A2, B1, B2, C1, C2; mỗi cấp chia hai nửa (A1.1, A1.2) | 6 | `course_chapters.level`, `sublevel` |
| Chương | một chủ đề đời sống (K01 "Hallo!"), có số giờ, danh sách ngữ pháp, chủ đề, phần thi Goethe liên quan, tuyến chủ đề | 72 (12 mỗi cấp) | `course_chapters` |
| Phần (bài) | một buổi học | 577 (8 mỗi chương) | `course_sections` |
| Khối (bước) | một việc trong buổi học | 1.791 | `course_blocks` |

**Tám phần của một chương, theo thứ tự:**

1. **Überblick** (tổng quan): học xong làm được gì, ngữ pháp, thời lượng, mẫu câu chính. Chỉ để đọc.
2. **Bài A**, 3. **Bài B**, 4. **Bài C**: ba bài học chính.
5. **Aussprache**: quy tắc phát âm và bài tập.
6. **Landeskunde**: bài đọc văn hoá và câu đúng, sai.
7. **Vier Fertigkeiten**: mỗi kỹ năng một bài kiểu đề Goethe (Lesen, Hören kèm lời thoại ẩn, Schreiben, Sprechen).
8. **Selbsttest**: bài tự kiểm cuối chương (điền, trắc nghiệm, xếp câu, đúng sai).

**Năm khối của một bài học A, B, C:**

| Khối | Nội dung | Nối tới module sẵn có |
| --- | --- | --- |
| Lernziele | ba, bốn mục tiêu "tôi làm được…" | |
| Wortschatz | bảng từ của bài (từ, nghĩa, ghi chú) | chủ đề từ vựng để lật thẻ và ôn (`topic_id`) |
| Dialog | hội thoại có bản dịch | bài nghe giọng máy, chép chính tả (`clip_id`) |
| Grammatik | hai tới năm điểm ngữ pháp, có bảng và mẹo | bài ngữ pháp (`grammar_lesson_id`) |
| Übungen | bốn tới sáu bài tập | bộ bài tập (`exercise_set_id`): trắc nghiệm, điền, xếp câu, nối, viết lại, câu mở tự chấm |

**Phía người học:**

- **Điểm vào**: chọn trình độ (A1 đến C2); lộ trình bắt đầu ở chương đầu của cấp đó. Đổi được bất cứ lúc nào. Chương dưới trình độ vẫn mở để xem lại.
- **Học tiếp**: lúc nào cũng có đúng một việc kế tiếp (phần đầu tiên còn khối chưa xong, tính từ chương đang học).
- **Tiến độ**: khối xong khi người học bấm xong hoặc nộp bộ bài tập của khối; phần xong khi mọi khối xong; chương xong khi mọi phần xong (đợt 3: thêm điều kiện Selbsttest đạt); cấp xong khi 12 chương xong. Lưu ở máy chủ (`user_block_progress`), học trên máy nào cũng tiếp được.
- **Trạng thái hiển thị**: chưa học, đang học, đã xong; riêng chương ngoài gói có dấu khoá.
- **Thứ tự**: khoá mềm. Lộ trình chỉ gợi ý; người học nhảy tới chương, bài nào đang mở cũng được.
- **Ôn**: từ của bài vào hàng ôn thẻ (lặp lại ngắt quãng sẵn có); câu làm sai gom theo chương để làm lại (đợt 3).
- **Luyện thêm**: thư viện Chủ đề, Ngữ pháp, Bài tập, Nghe, Đọc, Viết, Nói, Đề luyện theo cùng cấp, không bắt buộc.

**Quyền truy cập:**

- Gói Premium mở mọi chương.
- Gói Free: mặc định mở các chương thuộc cấp ghi trong quyền lợi của gói (hiện là A1). Quản trị đổi được từng chương: mở, khoá, hoặc theo mặc định (đợt 1b). Bộ bài tập, bài nghe, bài ngữ pháp của chương đi theo chương.
- Chương khoá vẫn hiện trên bản đồ (tên, cấp) kèm dấu khoá và lối tới trang gói.

**Phía quản trị:** sửa tên chương, số giờ, trạng thái xuất bản; chọn chương mở hay khoá với Free; nội dung nhập bằng `app:nhap-lernweb` (nhập lại không đè lựa chọn của quản trị).

**Chưa có trong mô hình:** bản giải thích tiếng Việt; chứng nhận hoàn thành cấp; bài thi thử đầy đủ cuối cấp (dữ liệu `appendix` chưa có).

## Các đợt

| Đợt | Nội dung | File việc | Trạng thái |
| --- | --- | --- | --- |
| 1 | **Chọn trình độ và bản đồ lộ trình**: API trình độ, "Học tiếp" theo trình độ, màn Lộ trình (chọn trình độ, tab cấp mặc định theo người học, trạng thái chương), trang chương có "Học tiếp" và bài đang học, mục "Lộ trình" trên thanh điều hướng, tài khoản mới vào thẳng Lộ trình | `docs/viec-lo-trinh-hoc-dot-1.md` | xong trên nhánh 19/12, chưa lên `main` |
| 1c | **Bản đồ theo chặng và giai đoạn** (người dùng chốt bản mẫu 19/12): thanh 6 chặng A1 đến C2, mỗi chặng hai giai đoạn, chương nằm trên đường đi dọc có thẻ "Bạn đang ở đây", mốc cuối giai đoạn, ô về đích; trang chương chia bốn giai đoạn (khởi động, học bài mới, luyện thêm, về đích) | `docs/viec-lo-trinh-hoc-dot-1c.md` | xong trên nhánh 19/12, chưa lên `main` |
| 1b | **Chương mở hay khoá với gói Free do quản trị chọn**: cột `course_chapters.free_access`, luật khoá chương, nội dung của chương đi theo chương, trang quản trị (ô chọn, lọc, thao tác hàng loạt) | `docs/viec-lo-trinh-hoc-dot-1b.md` | ✅ lên `main` và web thật 20/12 |
| 2 | **Trình học từng bước** (`/khoa-hoc/K01/S01/hoc`): mỗi khối một màn, thanh tiến độ, "Tiếp" tự đánh dấu khối; từ vựng lật thẻ và nghe; hội thoại nghe từng lượt; ngữ pháp chia trang theo mục đánh số; bài tập chạy bằng trình làm bài sẵn có rồi quay về bước kế; lưu chỗ đang học; màn "Xong bài" dẫn sang bài kế | `docs/viec-lo-trinh-hoc-dot-2.md` | ✅ lên `main` và web thật 20/12 |
| 3 | **Kết quả bài tập, điểm đạt, ôn câu sai**: bước bài tập và màn Xong bài hiện số câu đúng; bài tự kiểm (Selbsttest) đạt từ 70%, chương "xong" khi đạt; nút ôn câu sai ở bước, ở Xong bài và ở trang chương; dòng khoá học ở Hôm nay mở trình học | `docs/viec-lo-trinh-hoc-dot-3.md` | ✅ lên `main` và web thật 20/12 |
| 3b | **Từ của bài vào hàng ôn thẻ**: bước Từ vựng dùng thẻ thật của bài; "Nhớ rồi", "Chưa nhớ" chấm thẻ chưa học, từ hiện ở Ôn hôm nay khi tới hạn | `docs/viec-lo-trinh-hoc-dot-3b.md` | ✅ lên `main` và web thật 20/12 |
| 4 | **Bài kiểm tra xếp trình độ**: câu trắc nghiệm của bài tự kiểm đi từ A1 lên dần, dừng ở cấp chưa vững, gợi ý cấp bắt đầu; lối vào ở chỗ chọn trình độ | `docs/viec-lo-trinh-hoc-dot-4.md` | ✅ lên `main` và web thật 20/12 |
| 5 | Bài tập làm ngay trong trình học (`ChayBai` nhúng); Hôm nay lấy "Học tiếp" của lộ trình làm thẻ chính (`HomNayL.tsx`); màn Xong bài dùng `MungXong`, `OSoLieu`; sửa test "Xong bài" hay hỏng | `docs/viec-lo-trinh-hoc-dot-5.md` | Làm 21/12, nhánh `work/lo-trinh-hoc-5` (người dùng đồng ý lên `main` khi CI xanh) |
| 6 | **Chờ người dùng quyết**: gộp hay bỏ màn Lộ trình cũ; bản giải thích tiếng Việt; trang công khai giới thiệu lộ trình | chưa viết | |

## Việc cần người dùng quyết (không chặn đợt 1, 1b)

1. Phần giải thích của khoá là tiếng Anh. Có cần bản tiếng Việt cho người mới không (việc nội dung, không phải code)?
2. Màn Lộ trình cũ (`/lo-trinh`): giữ, gộp hay bỏ?
3. Sau đợt 1b: những chương nào mở thử cho Free (người dùng tự bấm ở trang quản trị).
