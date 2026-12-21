---
version: 1
slug: "resources-views-trang-chu-l-blade-php"
primary_target: "resources/views/trang-chu-l.blade.php"
related_targets: []
---

# Trang giới thiệu (trang chủ khi chưa đăng nhập)

Phạm vi: `resources/views/trang-chu-l.blade.php`, chế độ Persuade. Người xem: người Việt học tiếng Đức, đa số mở bằng điện thoại, chưa có tài khoản. Việc cần làm: bấm nút chính (xem thử, tạo tài khoản). Bằng chứng: ảnh của ngày và các từ của nó, 12 chương A1 có ảnh bìa, số thẻ, bài nghe, bài ngữ pháp, câu bài tập đếm từ database. Ràng buộc: giữ mọi nhánh nút, chân trang, dòng "Bản …", canonical, hreflang; chỉ bản sáng; không khẳng định giải thích bằng tiếng Việt (nội dung hiện là Đức–Anh). File việc: `docs/viec-giao-dien-l-dot-15.md`; bản mẫu: `design/mau/trang-gioi-thieu.html`.

Người dùng 21/12 (lượt 2): bỏ hai câu "Cài lên điện thoại như một app", "Tiếng Việt hoặc English"; menu nằm trên ảnh, cuộn mới nổi, thấp còn 56px; thêm hiệu ứng cuộn và rê chuột. Chưa chốt: bản mẫu thứ hai chờ duyệt.

## Direction contract

THESIS: trang trả lời câu hỏi của chính nó bằng tiếng Đức. Chữ lớn nhất trên trang là câu tiếng Đức người học sẽ nói được, không phải lời quảng cáo; từ chối danh sách gạch đầu dòng kèm ba con số.

OWN-WORLD: giao diện L sẵn có: nền ngà, khối xanh mực, một nút màu mơ, ảnh thật phủ kín có lớp phủ từ dưới, bo 20px, không hình tròn, không biểu tượng trang trí.

STORY: thấy mình nói được một câu ở Đức → lật thử ba từ ngay trên ảnh hôm nay và hiểu từ sẽ tự quay lại → thấy đường đi 72 chương có ảnh → thấy đủ nghe, đọc, viết, nói → bấm bắt đầu chương "Hallo!".

FIRST VIEWPORT: ảnh của ngày phủ kín, cao một màn hình; menu không nền nằm thẳng trên ảnh (cuộn xuống thành thanh nổi nền ngà); dưới cùng bên trái: câu hỏi cỡ nhỏ, câu trả lời tiếng Đức màu mơ cỡ lớn nhất tự gõ ra, nghĩa, một câu giới thiệu, nút chính màu mơ.

FORM: trang cuộn sáu khối xen kẽ sáng tối (ảnh, giấy, khối mực, giấy, dải chữ Đức trôi ngang, ảnh). Chuyển động riêng của trang: chữ tự gõ, ảnh trôi chậm, phần tử hiện dần theo lượt, đường sáu chặng vẽ ra, dải câu trôi ngược chiều. seed: none (pinned) "thiết kế lại nội dung trang giới thiệu … cho thật bắt mắt", "nhiều hình ảnh hơn là chữ rối mắt".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
