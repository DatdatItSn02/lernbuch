# Mỗi tiếng giao diện một bản dịch đủ và đúng

Viết 27/12/2026, nhánh `work/moi-tieng` (từ `main` `6905593`). Người dùng 27/12 01:35: "WEB MẶC ĐỊNH TIẾNG ANH VÀ CHUYỂN ĐỔI NGÔN NGỮ TỰ CHỌN CHỈ CẦN DỊCH SANG NGÔN NGỮ MẶC ĐỊNH SAO CHO ĐÚNG TỰ NHIÊN CHÍNH XÁC NGHĨA VÀ CÁC NGÔN NGỮ KHÁC CŨNG VẬY, NGOÀI RA TIẾP TỤC THỰC HIỆN CÁC KẾ HOẠCH TIẾP THEO".

Hiểu là: web mặc định tiếng Anh, người học tự đổi tiếng; đang ở tiếng nào thì nghĩa và bản dịch hiện bằng tiếng đó, không lẫn tiếng khác; tiếng Anh đủ trước, rồi tiếng Việt; bản dịch nào cũng phải đúng nghĩa và tự nhiên. Các việc còn lại của `docs/viec-hoan-thien-a1-a2.md` làm tiếp theo thứ tự dưới đây.

## Các bước

| Bước | Việc | Trạng thái |
| --- | --- | --- |
| 1 | Tiếng của nghĩa mặc định đi theo tiếng giao diện (trước đó: bật cả ba tiếng) | xong trên nhánh 27/12 |
| 2 | Tiếng Anh cho 1.339 câu ví dụ thêm hôm 26/12 (đang chỉ có bản tiếng Việt); vừa dịch vừa soát lại nghĩa tiếng Anh của 1.399 từ đó | xong trên nhánh 27/12 |
| 3 | Tiếng Việt cho 953 từ và 33 mẫu giới từ còn thiếu của A1, A2 (nghĩa và một câu ví dụ); vừa dịch vừa soát nghĩa tiếng Anh | xong trên nhánh 27/12 |
| 4 | Tên chương, tên phần, tên chủ đề tiếng Việt | |
| 5 | Tiếng Việt cho bài học và bài tập A1, A2 (chặng 4 của `docs/viec-hoan-thien-a1-a2.md`) | |

Lên `main`, chạy `ghi` trên web thật: hỏi người dùng.

## Bước 1: luật hiện tiếng

- Chưa chọn gì ở Cài đặt: chỉ bật tiếng giao diện (`UserSetting::macDinh()` ở máy chủ, `macDinhTheoTieng()` ở app). Đổi tiếng giao diện thì nghĩa đổi theo. Ai đã tự bật tắt tiếng ở Cài đặt, mục Nghĩa hiện trên thẻ, thì giữ lựa chọn đó.
- Nội dung chưa có bản dịch ở tiếng đang bật thì hiện một bản ở tiếng khác (có `lang` đúng), không để trống: nghĩa (`cacNghiaHien`, `nghiaChinh`), câu ví dụ (`cacBanDich`, `dichCau`), bảng tra chữ, bài ngữ pháp (`CacTieng`).

## Bước 2 và 3: thẻ từ

- `database/data/lernweb-vi/tu-a1.jsonl`, `tu-a2.jsonl` nay đủ 2.385 thẻ của A1, A2 (2.352 từ, 33 mẫu giới từ). `vd` nhận thêm `en`; khoá mới `cau` gắn bản tiếng Việt vào câu đang có ở thẻ. Tiếng Anh viết theo chính tả Anh (Anh), như phần còn lại của dữ liệu.
- Soát nghĩa tiếng Anh của cả 2.352 từ trong lúc dịch: 77 từ sửa ở `database/data/lernweb-tu-sua.json` (nghĩa thiếu, như "eng": tight; narrow; dạng chia nằm lẫn trong nghĩa, như "to work out (hat geklappt)": dạng chia đã có ở bảng động từ; số chỉ ghi "1", nay "one (1)"; nữ giới ghi "(f.)"), kèm 4 câu ví dụ không khớp từ (vd "die Elektrikerin" có câu về "einen Elektriker") và 4 bản tiếng Anh chưa tự nhiên. 3 thẻ mẫu giới từ có ghi chú tiếng Việt lẫn trong dữ liệu tiếng Anh: viết lại bằng tiếng Anh.
- Quét cả dữ liệu gốc: mọi câu ví dụ của mọi cấp có bản tiếng Anh; ngoài ba ghi chú trên không còn chuỗi tiếng Việt nào hiện ra ở giao diện tiếng Anh.
- Chạy trên web thật (sau khi lên `main`): `tu-vung`, `cum-tu`, `tu-vi`, mỗi gói `chay-thu` rồi `ghi`.
