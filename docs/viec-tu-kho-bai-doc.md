# Từ khó trong bài đọc: chỉ tô từ quan trọng, bỏ bấm mọi chữ

Người dùng 02/01/2027 17:04: trong bài đọc chữ nào cũng bấm được nhưng nhiều chữ không có nghĩa vì không có trong từ điển; muốn bài chỉ tô từ hoặc cụm từ quan trọng, dễ gây khó hiểu, thay vì tất cả; xin vài phương án.

**Trạng thái: chờ người dùng chọn phương án.** Bản mẫu bảy khung: https://claude.ai/artifact/QQLFeAZMNxce8W9amJRbsG (chữ của bài mẫu tự viết, không lấy từ bài thật).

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
