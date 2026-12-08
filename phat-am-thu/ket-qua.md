# Thử Azure chấm phát âm

Lúc: 2026-12-08T17:31:35+00:00

| id | HTTP | RecognitionStatus | Tổng | Chính xác | Trôi chảy | Đầy đủ | Lỗi từng từ | Có điểm âm | Chờ (ms) | Mong đợi |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dung-cau | 200 | Success | 95.6 | 93 | 99 | 100 | — | có | 735 | điểm cao, không từ nào sai |
| dung-tu | 200 | Success | 94.6 | 91 | 100 | 100 | — | có | 419 | điểm cao |
| sai-tu | 200 | Success | 90.2 | 90 | 87 | 100 | — | có | 533 | từ zwei bị đánh dấu đọc sai |
| bo-tu | 200 | Success | 63.8 | 53 | 100 | 60 | zwei: Omission, bitte: Omission | có | 440 | từ zwei và bitte bị đánh dấu bỏ sót |
| im-lang | 200 | Success | 0 | 0 | 0 | 0 | Guten: Omission, Morgen: Omission | không | 276 | NoMatch hoặc InitialSilenceTimeout |
| on | 200 | Success | 0 | 0 | 0 | 0 | Guten: Omission, Morgen: Omission | không | 692 | không nhận ra chữ, hoặc điểm rất thấp |
| khong-mau | 200 | Success | 96.4 | 94 | 100 | 100 | — | có | 847 | chấm được khi không có câu mẫu |
| dai | 200 | Success | 95.6 | 93 | 99 | 100 | — | có | 2747 | câu dài 20 đến 25 giây vẫn chấm được |

## Kết luận

- Azure trả điểm từng âm cho tiếng Đức: **có**
- Từ đọc sai bị đánh dấu: **không**
- Từ bỏ sót bị đánh dấu: **có**
- Chấm được khi không có câu mẫu: **có**
- Azure nhận chữ tiếng Đức khi không có câu mẫu: **có**

Nguyên văn câu trả lời ở ket-qua.json.
