# Giọng Lernbuch: một giọng đọc tạo sẵn cho cả web

Viết và làm 26/12/2026, nhánh `work/giong-doc`. Thay quyết định 18/12 "ưu tiên giọng có sẵn, chưa tạo file" (`docs/viec-nghe-thu-giong.md`). File `docs/viec-giong-doc.md` là việc khác của G3 (giọng trình duyệt), đừng nhầm.

## 1. Người dùng yêu cầu gì, kiểm ra gì

- 26/12, 12:27: "bạn kiểm tra giọng đọc của artifact sau … tôi muốn sử dụng giọng đọc này cho toàn hệ thống lernbuch".
- Artifact đó phát file tạo sẵn bằng **Supertonic 3** của Supertone: giọng nữ F4 đọc từ và câu, giọng nam M4 cho người nói là nam, tốc độ 0,85, 8 bước khử nhiễu. Không phải giọng của trình duyệt.
- Trước việc này web đọc bằng giọng tiếng Đức có sẵn trên máy người học: mỗi máy một giọng, máy không có giọng Đức thì không nghe được, hội thoại hai người vẫn một giọng.

## 2. Giọng và giấy phép

| | |
| --- | --- |
| Mô hình | Supertonic 3 (`Supertone/supertonic-3`), chạy bằng `sherpa-onnx` 2.0.4 trên CPU; địa chỉ tải và mã kiểm ở `tools/giong/mo-hinh.json` |
| Giấy phép | Mã nguồn MIT; mô hình BigScience Open RAIL-M: dùng cho sản phẩm bán được, phải nói rõ giọng do máy tạo. Đã ghi ở Trợ giúp trong app, trang `/nguon`, và trong từng file MP3 |
| Giọng | Mã `st3-` cộng tên giọng. Nữ theo thứ tự F4 (giọng chính), F1, F3, F5, F2; nam M4, M1, M3, M5, M2 |
| File | MP3 24 kHz, một kênh, 48 kbps, độ to −19 LUFS, cắt lặng hai đầu; khoảng 20 KB mỗi câu |

Supertone đã dừng dự án gốc nên mô hình được ghim theo mã sha256; file đã tạo dùng mãi, không cần mạng của ai.

## 3. App chọn file thế nào

- Tên file tính từ chữ: `/audio/<giọng>/<2 ký tự đầu>/<mã>.mp3`, `<mã>` là `sha1("<giọng>|normal|<chữ>")`, chữ đã chuẩn NFC và gộp khoảng trắng. Ba nơi cùng luật: `App\Support\AmThanh`, `lib/giongDoc.ts`, `tools/audio/giong.py`; bảng thử chung `tests/chung/audio-hash.json`. Nhờ vậy màn nào cũng nghe được mà máy chủ không phải gửi địa chỉ.
- `nghe(chữ)` (`lib/amThanh.ts`): file trước, không có thì giọng của máy. Máy chủ trả 404 thì nhớ, lần sau đọc bằng giọng của máy ngay; mạng yếu quá 5 giây cũng vậy.
- `mayGiongMay()` (`lib/mayGiongMay.ts`): bài nghe, hội thoại, phần Nghe của đề thi. `chiaGiong()` cho mỗi người một giọng, đoán nam nữ theo tên (`gioiNguoiNoi`, danh sách tên ở `data/tenNguoi.ts`), tải trước câu kế.
- **Công tắc**: có file `bo-giong.json` trong thư mục audio thì trang app có `<meta name="giong-doc">` và app mới dùng bộ giọng. Chưa có file đó thì mọi thứ như trước. `AUDIO_BO_GIONG` trong `.env` (true, false) thắng file đánh dấu.
- Chữ không có file: thẻ người học tự viết, lời của AI, chữ người học gõ. Các chữ đó đọc bằng giọng của máy.
- Gói tải về học không mạng có cả giọng đọc từ và câu ví dụ. iPhone chỉ cho tự phát sau cú chạm đầu tiên: `batDauNghe()` mở khoá loa ở cú chạm đó.
- Màn mới cần đọc tiếng Đức: gọi `nghe()` hay `mayGiongMay()`, đừng gọi thẳng `speak()`.

## 4. Chữ hiện và chữ để đọc

Tên file theo chữ hiện trong app; đọc thế nào do `tools/giong/doc_chu.py` quyết định: số, giờ, ngày, giá tiền, số điện thoại, đơn vị, chữ viết tắt ("z. B.", "jdn."), chữ viết hoa đánh vần ("PR" đọc "Peh-Err"), ký hiệu ngữ pháp ("+ Akk." không đọc), ngoặc, gạch chéo, mũi tên. Xem cách đọc: `python3 tools/giong/doc_chu.py "Der 27. Januar"`.

Luật chung đọc không hay thì ghi vào `tools/giong/cach-doc.json`: mục `tu` cho một từ hay tên riêng (thay ở mọi câu có nó), mục `chu` cho cả một câu. Chạy lại `tao` thì các chữ có cách đọc đổi theo được tạo lại, chữ khác giữ nguyên.

## 5. Máy nghe soát từng file

`tao.py` đọc xong mỗi file thì cho máy nghe thứ nhất (Parakeet v3) chép lại và so với chữ định đọc (`kiem.py`: so từng chữ cái và so mã âm tiếng Đức, vì máy nghe hay viết "der Teich" cho "der Teig"). Lệch thì hỏi máy nghe thứ hai (Canary 180M); vẫn lệch, hoặc dài ngắn bất thường, thì đọc lại, tối đa năm lần, giữ lần tốt nhất. Chữ còn lệch nằm ở `giong-doc/ket-qua/nghi.jsonl` của nhánh `ci-results`, lệch nhiều đứng trước: đọc danh sách này, chỗ nào giọng đọc sai thật thì sửa ở mục 4. Phần lớn là máy nghe không quen tên riêng.

## 6. Những chữ nào có file

`php artisan app:giong-xuat` (chỉ đọc) xuất nội dung đang xuất bản: thẻ, câu ví dụ, từ trên ảnh mỗi ngày, động từ, bài ngữ pháp, khối của khoá học, lời thoại bài nghe và đề thi, câu đọc theo, bài mẫu của phần Nói. `lib/gomGiong.ts` đổi nội dung đó thành đúng những chữ mà nút nghe của từng màn đọc, bằng chính các hàm của màn; `gomGiong.test.tsx` dựng màn thật và giữ hai bên khớp nhau. Màn mới lấy chữ từ nội dung mà gom chưa thấy thì thêm vào `gomGiong.ts`.

Bảy dòng giải thích bằng tiếng Anh trong bài ngữ pháp trước đây bị coi là câu ví dụ tiếng Đức (có nút nghe) nay là chữ thường (`laTiengAnh` ở `lib/soanMd.ts`).

## 7. Workflow `giong-doc`

| `che_do` | Làm gì | Đụng web thật |
| --- | --- | --- |
| `dem` | Gom danh sách, đếm | `nguon=may-chu` thì đọc database |
| `tao` | Tạo phần còn thiếu trên nhiều máy của GitHub (khoảng 2.400 chữ mỗi máy, tối đa 18 máy), soát, báo cáo. File nằm trong artifact của lượt chạy, giữ 90 ngày | như trên |
| `chep` | Chép file của các lượt ở ô `cac_run` lên `~/lernbuch/shared/audio`, kiểm đủ file đúng cỡ, ghi `media_assets` | **ghi** |
| `bat`, `tat` | Đặt, bỏ file đánh dấu | **ghi** |

- `nguon=dien-tap` dựng database từ dữ liệu trong kho (thiếu gói `noi`, vì gói đó chỉ có trên máy chủ); `may-chu` đọc nội dung thật và bỏ qua file đã có trên máy chủ. Ô `cac_run` khi `tao`: các lượt đã tạo rồi thì không tạo lại.
- Ba việc ghi nằm trong `tools/giong/len-web.sh`; `may-ao-thu` chạy đúng script đó trên máy thử (chép thiếu thì không ghi database, chạy lại không nhân đôi, bật, tắt).
- `chep`, `bat`, `tat` chỉ chạy bằng tay và **phải có người dùng đồng ý**.
- Workflow chưa có trên `main` thì chạy `dem`, `tao` bằng cách sửa `tools/giong/chay.json` rồi đẩy nhánh `work/giong-doc`.

**Khi thêm nội dung mới** (nhập gói, xuất bản bài): chữ mới chưa có file thì đọc bằng giọng của máy, không hỏng gì. Làm đủ giọng: `tao` với `nguon=may-chu` (chỉ tạo phần thiếu), xem báo cáo, rồi `chep` lượt đó.

```bash
gh workflow run giong-doc.yml --ref main -f che_do=tao -f nguon=may-chu
git fetch -q origin ci-results && git show origin/ci-results:latest-giong-doc-tao.txt
gh workflow run giong-doc.yml --ref main -f che_do=chep -f cac_run="<mã lượt tao>"
```

`xoa-noi-dung` xoá audio thì bỏ luôn file đánh dấu, web về giọng của máy.

## 8. Số liệu

SO_LIEU

## 9. Còn lại

CON_LAI
