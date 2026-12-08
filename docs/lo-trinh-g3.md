# Lộ trình G3 (bản rút gọn trong repo)

Cập nhật 04/12/2026 (sau tuần 9). Bản đầy đủ cho người dùng đọc: tài liệu "Kế hoạch G3: Hoàn thiện để mở beta" (https://claude.ai/artifact/HRZbs7ouHtYkpi2z39f7yV). File này thay bảng ở mục 0 của `docs/viec-g3-tuan-1.md`. Opus chỉ cần file việc của tuần đang làm; file này để biết việc nào thuộc tuần nào.

| Tuần | Việc | Tình trạng | File việc |
| --- | --- | --- | --- |
| 1 | nền dữ liệu của gói 29/11, ngữ pháp và bài tập sắp xếp lại, Kiểm tra chất lượng | xong, trên web từ 29/11 | `viec-g3-tuan-1.md` |
| 2 | giao diện mặc định tiếng Anh, AI theo tiếng, giọng đọc của từ, nút bật tắt đăng nhập | xong, trên web từ 03/12 | `viec-g3-tuan-2.md`, `viec-giong-doc.md` |
| 3 | bản dịch máy tiếng Anh cho phần chỉ có tiếng Việt, trang duyệt bản dịch | xong, trên web từ 03/12; dịch máy đang chạy dần (hạn mức Gemini) | `viec-g3-tuan-3.md` |
| việc lẻ | diễn tập trên bản sao database (thay site staging) | xong, trên web từ 03/12 | `viec-dien-tap.md` |
| 4 | FSRS-6 thay 6 mức: công tắc, lệnh chuyển tiến độ, diễn tập trên bản sao | xong, trên web từ 03/12; FSRS bật từ 03/12 06:30 | `viec-g3-tuan-4.md` |
| 5 | Hôm nay và Cài đặt bổ sung (cấp muốn đạt, ngày học, giới hạn ôn, tương phản cao, giảm chuyển động), sổ tay câu sai, tạm ngưng thẻ | xong, trên web từ 03/12 | `viec-g3-tuan-5.md` |
| 6 | thẻ từ và tra từ mở rộng (dời từ tuần 3): dạng động từ ngay trên thẻ, sắc thái, lọc theo tiến độ, gợi ý khi gõ sai | xong, trên web từ 03/12 | `viec-g3-tuan-6.md` |
| 7 | mục tiêu ngày chỉnh được, chuỗi không gãy vì ngày nghỉ, đóng băng chuỗi mua bằng xu, 10 huy hiệu, trang Thành tích; nhắc học qua email và web push | xong, trên web từ 04/12 | `viec-g3-tuan-7.md` |
| 8 | đăng nhập Google, tải dữ liệu, xoá tài khoản, điều khoản và quyền riêng tư; duyệt theo cổng, sổ giấy phép, đo việc học | xong, trên web từ 04/12 | `viec-g3-tuan-8.md` |
| 9 | học offline đầy đủ (tự tải chủ đề đang học, ngữ pháp và bài tập theo chương, việc ghi nhỏ gửi sau), Sổ lỗi thay Sentry | xong, trên web từ 04/12 | `viec-g3-tuan-9.md` |
| việc lẻ | cổng beta: đo tải, khôi phục sao lưu ra máy mới, Lighthouse, quét ZAP, rà soát, tự kiểm G3, báo cáo G3, mở beta | đợt 1 đến 3 xong (09/12, `bao-cao-g3.md`: 20/22 đạt, hai mục chờ cập nhật gói passkey); đợt 4 (mở beta) chờ người dùng | `viec-cong-beta.md` |

Đổi so với bảng cũ (29/11): staging thành diễn tập (02/12, gói Free không thêm được địa chỉ web); tuần 3 tách đôi, phần thẻ từ và tra từ thành tuần 6, nên G3 có 9 tuần việc thay vì 8 (03/12). Tuần 4 không có migration: hai cột `stability`, `difficulty` có từ G0. Tuần 9 tách phần đo và rà soát thành việc lẻ "cổng beta" (04/12): các phép đo chạy trên web thật nên phải làm sau khi phần code của tuần 9 đã lên web; Sentry đổi thành Sổ lỗi trong trang quản trị (không cài được gói PHP từ môi trường của Claude, không gửi dữ liệu người học cho bên thứ ba).

Sau G3: `docs/lo-trinh-g4.md` (gói và thanh toán) hoặc `docs/lo-trinh-g5.md` (bốn kỹ năng, lộ trình học) nếu người dùng chốt làm G5 trước; bắt đầu khi cổng beta đạt và beta đã mở.
