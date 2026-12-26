# Mỗi tiếng giao diện một bản dịch đủ và đúng

Viết 27/12/2026, nhánh `work/moi-tieng` (từ `main` `6905593`). Người dùng 27/12 01:35: "WEB MẶC ĐỊNH TIẾNG ANH VÀ CHUYỂN ĐỔI NGÔN NGỮ TỰ CHỌN CHỈ CẦN DỊCH SANG NGÔN NGỮ MẶC ĐỊNH SAO CHO ĐÚNG TỰ NHIÊN CHÍNH XÁC NGHĨA VÀ CÁC NGÔN NGỮ KHÁC CŨNG VẬY, NGOÀI RA TIẾP TỤC THỰC HIỆN CÁC KẾ HOẠCH TIẾP THEO".

Hiểu là: web mặc định tiếng Anh, người học tự đổi tiếng; đang ở tiếng nào thì nghĩa và bản dịch hiện bằng tiếng đó, không lẫn tiếng khác; tiếng Anh đủ trước, rồi tiếng Việt; bản dịch nào cũng phải đúng nghĩa và tự nhiên. Các việc còn lại của `docs/viec-hoan-thien-a1-a2.md` làm tiếp theo thứ tự dưới đây.

## Các bước

| Bước | Việc | Trạng thái |
| --- | --- | --- |
| 1 | Tiếng của nghĩa mặc định đi theo tiếng giao diện (trước đó: bật cả ba tiếng) | đang làm |
| 2 | Tiếng Anh cho 1.339 câu ví dụ thêm hôm 26/12 (đang chỉ có bản tiếng Việt); vừa dịch vừa soát lại nghĩa tiếng Anh của 1.399 từ đó | |
| 3 | Tiếng Việt cho 953 từ và 33 mẫu giới từ còn thiếu của A1, A2 (nghĩa và một câu ví dụ); vừa dịch vừa soát nghĩa tiếng Anh | |
| 4 | Tên chương, tên phần, tên chủ đề tiếng Việt | |
| 5 | Tiếng Việt cho bài học và bài tập A1, A2 (chặng 4 của `docs/viec-hoan-thien-a1-a2.md`) | |

Lên `main`, chạy `ghi` trên web thật: hỏi người dùng.

## Bước 1: luật hiện tiếng

- Chưa chọn gì ở Cài đặt: chỉ bật tiếng giao diện (`UserSetting::macDinh()` ở máy chủ, `macDinhTheoTieng()` ở app). Đổi tiếng giao diện thì nghĩa đổi theo. Ai đã tự bật tắt tiếng ở Cài đặt, mục Nghĩa hiện trên thẻ, thì giữ lựa chọn đó.
- Nội dung chưa có bản dịch ở tiếng đang bật thì hiện một bản ở tiếng khác (có `lang` đúng), không để trống: nghĩa (`cacNghiaHien`, `nghiaChinh`), câu ví dụ (`cacBanDich`, `dichCau`), bảng tra chữ, bài ngữ pháp (`CacTieng`).
