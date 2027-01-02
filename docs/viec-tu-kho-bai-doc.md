# Từ khó trong bài đọc: chỉ tô từ quan trọng, bỏ bấm mọi chữ

Người dùng 02/01/2027 17:04: trong bài đọc chữ nào cũng bấm được nhưng nhiều chữ không có nghĩa vì không có trong từ điển; muốn bài chỉ tô từ hoặc cụm từ quan trọng, dễ gây khó hiểu, thay vì tất cả; xin vài phương án.

**Trạng thái (02/01/2027):** người dùng 17:17 chọn **phương án 1**, phần giao diện giao cho phiên Giao diện (`docs/viec-giao-dien-tu-kho.md`). Dữ liệu và máy chủ đã lên `main` và web thật (bản `02e7235`). Ba gói **đã ghi vào database web thật 02/01/2027** (người dùng đồng ý 18:54): 192 bản dịch mới, 100 và 13 bài sửa bảng từ, 0 lỗi. Còn lại là phần giao diện. Bản mẫu bảy khung: https://claude.ai/artifact/QQLFeAZMNxce8W9amJRbsG (chữ của bài mẫu tự viết, không lấy từ bài thật).

## Đã đo (02/01/2027, bản sao dữ liệu thật dựng tại chỗ, số của `app:do-tra-chu` khớp lần đo trên web thật 22/12)

- 113 bài đọc, 59.435 chữ (không kể số): **49,4% bấm vào không có nghĩa** (23.106 chữ không có thẻ, 6.265 chữ bị coi là tên riêng). Không kể tên riêng thì 43,5%. Gần hết là từ chức năng: ich, die, ist, das, der, sie.
- Mọi bài đều có bảng từ riêng (`reading_texts.glossary`, tab Từ vựng): 4.791 mục, nghĩa đúng theo câu, đủ tiếng Anh và tiếng Việt (gói `ban-dich`). Chưa chỗ nào nối bảng này với chữ trong bài.
- Ghép tự động bảng từ vào đúng chỗ trong bài: 4.713 mục (98,4%), 78 mục phải chỉ tay. Kể cả cụm từ và động từ tách.
- 1.602 mục (33%) là cụm từ, 1.329 mục (28%) là từ đơn không có trong từ điển: lấy từ khó theo từ điển thì sót khoảng 6 trên 10 mục.
- Tô cả bảng từ thì dày: trung bình 43 đến 48 chỗ một bài A1 đến B1. Chọn tay thử ba bài (A1, A2, B1) ra 25, 34, 31 chỗ, khoảng 20 chữ một chỗ. Lọc bằng quy tắc theo cấp không đạt (bỏ mất "Zischen", giữ "zwanzig"), phải đọc và chọn từng bài.
- 16 bài B1–B2 và B2 chỉ có 7 đến 34 mục, trung bình 12: cần viết thêm.

## Ba phương án

1. **Tô từ khó, chạm mới hiện nghĩa** (khuyên dùng). Chữ khác là chữ thường, không bấm được.
2. Nghĩa ghi sẵn: dưới mỗi đoạn ở điện thoại, ở lề phải trên máy tính.
3. Như 1, thêm nút Ít, Vừa, Nhiều (từ trọng tâm `focus`, danh sách đã chọn, cả bảng từ).

## Chung cho cả ba

- Nghĩa lấy từ bảng từ của bài, có ngay trong `GET /doc/{id}`, không gọi `/tra-chu`.
- Cụm từ và động từ tách tô thành một nhóm, chạm phần nào cũng ra cả cụm.
- `CauBamDuoc` còn dùng ở lời thoại bài nghe, câu ví dụ của trang từ, chép chính tả, câu chứng minh: các chỗ đó không có bảng từ; đề xuất chỉ cho bấm chữ có nghĩa.

## Đã làm (dữ liệu và máy chủ)

- `database/data/tu-kho-bai-doc.json`: 2.481 chỗ tô ở 113 bài, đọc và chọn tay từng bài; trung bình 15 chỗ một bài A1 (kể cả bài ngắn), 22 bài A2, 27 bài B1, 22 bài B2. Mỗi mục: `[mục bảng từ, đoạn, chữ trong bài, [[đầu, cuối], …], nguyên mẫu?]`. `them`: 195 mục viết thêm cho 17 bài `lesen-b2-*`, bản dịch ở `database/data/ban-dich/vi/tu-kho.jsonl`; các mục này cũng hiện ở tab Từ vựng.
- Bài `lesen-a2-21` tới `a2-34` và `b1-17` tới `b1-29` chỉ có 11 đến 18 mục một bài (400 đến 1.100 chữ): tô hết, chưa viết thêm.
- `App\Support\Doc\TuKho`: gắn lúc nhập (gói `doc`, `bo-sung`, trait `GanTuKho`), kiểm lại lúc trả API, tìm thẻ từ điển trùng đúng chữ. Thư mục nguồn có `tu-kho.json` cạnh `lesen.json` thì dùng file đó (test).
- `GET /tra-chu/co-nghia`: chữ nào trong câu có nghĩa, nhớ đệm một ngày mỗi chữ.
- Giọng đọc: 195 mục thêm chưa có file giọng Lernbuch, app đọc bằng giọng máy cho tới lượt tạo giọng kế tiếp.
- Không có migration. App cũ bỏ qua các trường mới.

Kiểm trên bản sao dữ liệu thật: 2.481 chỗ đều khớp chữ trong bài, 0 cảnh báo, chạy lại 0 tạo 0 sửa; mọi mục có nghĩa Việt.

## Đưa lên web thật

Sau khi lên `main`, chạy `nhap-lernweb` (`chay-thu` rồi `ghi`) theo thứ tự `ban-dich` (192 mới), `doc` (100 bài sửa), `bo-sung` (13 bài sửa). Ghi trước khi có giao diện mới cũng được: người học chỉ thấy tab Từ vựng của bài B2 có thêm từ.
