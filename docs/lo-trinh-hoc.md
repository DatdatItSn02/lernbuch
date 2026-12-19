# Lộ trình học là chức năng chủ đạo

Người dùng 19/12/2026: "web có chức năng chủ đạo là chức năng lộ trình học như artifact tôi gửi (chỉ tham khảo chức năng, không tham khảo thiết kế hay nội dung). Người dùng mới vào có thể chọn trình độ xong học theo lộ trình tương đương."

Mẫu tham khảo: artifact "Deutsch mit System A1 · Lernpfad" (khoá → chương → bài → từng bước: mục tiêu, từ vựng lật thẻ, hội thoại, ngữ pháp, bài tập từng câu; bài kế mở khi bài trước xong; Selbsttest đạt 85%; ôn câu sai). **Chỉ lấy luồng học.** Giao diện giữ mẫu L, nội dung là dữ liệu đã nhập.

## Đang có gì (19/12)

- Dữ liệu trên web thật: khoá `deutsch-a1-c2`, 72 chương (12 chương mỗi cấp A1 đến C2), 577 phần (mỗi chương: Überblick, ba bài A/B/C, Aussprache, Landeskunde, Vier Fertigkeiten, Selbsttest), 1.791 khối, 720 bộ bài tập (13.479 câu), 288 bài nghe giọng máy, 8.495 từ.
- Máy chủ: `KhoaHocChuong` (danh sách, chương, phần, đánh dấu khối `user_block_progress`, tự đánh dấu khi nộp bộ bài, `hocTiep`), API `khoa-hoc`. Trình độ tự chọn đã có cột: `user_courses.placement_level`.
- App: `/khoa-hoc` (danh sách chương, lọc cấp và tuyến), `/khoa-hoc/K01` (các phần), `/khoa-hoc/K01/S01` (đọc cả phần trên một trang, tick từng khối, bấm bài tập thì sang `/bai-tap/lam` rồi quay về).
- Chỗ yếu với người mới: khoá học không nằm trên thanh điều hướng (chỉ là một dòng link ở Hôm nay); không hỏi trình độ; "Học tiếp" chỉ có sau khi đã đánh dấu một khối; một phần là một trang dài phải tự tick.

## Quyết định

1. **Lộ trình học = khoá học theo chương**, không dựng hệ thống thứ hai. Tên trên giao diện: "Lộ trình" (`/khoa-hoc`, giữ đường dẫn).
2. **Người mới chọn trình độ** (A1 đến C2), lưu ở `user_courses.placement_level` của khoá có chương. Đổi lại được bất cứ lúc nào. Chưa có bài kiểm tra xếp lớp (đợt 4, nếu người dùng muốn).
3. **Khoá mềm** (tạm chọn, người dùng chưa trả lời; đổi được): lộ trình gợi ý thứ tự và luôn có một nút "Học tiếp", nhưng chương và bài nào trong gói cũng mở được, không bắt học bài trước. Khoá theo gói (Free chỉ A1) giữ nguyên luật cũ và là loại khoá duy nhất.
4. Chương dưới trình độ đã chọn vẫn xem và học được; không tính là "còn nợ".
5. Tiến độ ở máy chủ (`user_block_progress`), không ở máy người học.
6. Các module Chủ đề, Luyện tập, Nghe, Đọc, Viết, Nói giữ nguyên, thành chỗ "luyện thêm". Màn "Lộ trình" cũ của G5 (`/lo-trinh`, `path_modules`, chỉ hiện khi có module) **không đụng tới**; muốn bỏ thì hỏi người dùng trước.
7. Không tham khảo màu, phông, bố cục của mẫu.

## Các đợt

| Đợt | Nội dung | File việc | Trạng thái |
| --- | --- | --- | --- |
| 1 | **Chọn trình độ và bản đồ lộ trình**: API trình độ, "Học tiếp" theo trình độ, màn Lộ trình (chọn trình độ, tab cấp mặc định theo người học, trạng thái chương), trang chương có "Học tiếp" và bài đang học, mục "Lộ trình" trên thanh điều hướng, tài khoản mới vào thẳng Lộ trình | `docs/viec-lo-trinh-hoc-dot-1.md` | viết 19/12, chưa làm |
| 2 | **Trình học từng bước** (`/khoa-hoc/K01/S01/hoc`): mỗi khối một màn, thanh tiến độ, "Tiếp" tự đánh dấu khối; từ vựng lật thẻ và nghe; hội thoại nghe từng lượt; ngữ pháp chia trang theo mục đánh số; bài tập chạy bằng trình làm bài sẵn có rồi quay về bước kế; lưu chỗ đang học; màn "Xong bài" dẫn sang bài kế | chưa viết | |
| 3 | **Cổng cuối chương và ôn**: Selbsttest có điểm đạt, chương "xong" khi đạt; câu sai của chương gom lại để ôn; từ của bài vào hàng ôn thẻ; Hôm nay lấy "Học tiếp" làm thẻ chính (file của phiên Giao diện L, phải phối hợp) | chưa viết | |
| 4 | **Tuỳ người dùng**: bài kiểm tra xếp trình độ; mở thử chương đầu mỗi cấp cho Free; gộp hay bỏ màn Lộ trình cũ; trang công khai giới thiệu lộ trình | chưa viết | |

## Việc cần người dùng quyết (không chặn đợt 1)

1. Khoá mềm (quyết định 3) hay khoá cứng như mẫu?
2. Người Free chọn A2 trở lên sẽ thấy cả cấp bị khoá theo gói. Có mở thử chương đầu mỗi cấp không?
3. Phần giải thích của khoá là tiếng Anh. Có cần bản tiếng Việt cho người mới không (việc nội dung, không phải code)?
4. Màn Lộ trình cũ (`/lo-trinh`): giữ, gộp hay bỏ?
