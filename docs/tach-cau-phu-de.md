# Tách câu cho phụ đề bị cắt ngang

Soạn 05/12/2026 cho tuần 4 của G5 (Nghe 2, nút "Tải subtitle"). Bản mẫu chạy được: `tools/nghe/tach_cau.py`; mẫu thử dùng chung cho Python và PHP: `tools/nghe/tach_cau_mau.json` (13 trường hợp); test: `python3 -m unittest tools/nghe/test_tach_cau.py` (CI không chạy, chạy tay).

## 1. Vì sao cần

Phụ đề YouTube (qua Supadata, hoặc dán tay từ bảng "Show transcript") là phụ đề cuốn: mỗi mảnh là một dòng hiển thị, không phải một câu. Đo trên file người dùng gửi 05/12 (video tiếng Anh 20 phút 47 giây, 442 mảnh; không đưa file vào repo):

- 435 trên 441 cặp mảnh liền nhau chồng thời gian lên nhau (`offset + duration` vượt `offset` của mảnh sau).
- Chỉ 174 mảnh kết thúc đúng chỗ hết câu; 155 mảnh có chỗ hết câu nằm giữa mảnh.
- 103 mảnh mở đầu bằng `>>` (đổi người nói).

`LoiThoai::gop` chỉ gộp nguyên mảnh nên không sửa được câu hết giữa mảnh. Chép chính tả cần mỗi dòng là một câu trọn.

## 2. Thuật toán

Vào: danh sách mảnh `{start_ms, end_ms|null, text}` theo thứ tự thời gian và mã ngôn ngữ của bài. Ra: danh sách câu `{start_ms, end_ms, text}`.

1. **Làm sạch từng mảnh** như `LoiThoai::sach` (bỏ thẻ `<…>`, chú thích `[…]`, `♪`, gộp khoảng trắng, bỏ khoảng trắng trước dấu câu) nhưng giữ `>>` để làm mốc đổi người nói. Gạch `-`, `–`, `—` đứng đầu mảnh hoặc ngay sau chỗ hết câu cũng là đổi người nói. Dấu đổi người nói không vào chữ của câu.
2. **Mốc cuối thật của mảnh:** `min(end_ms, start_ms của mảnh sau)` vì mảnh chồng lên nhau; thiếu `end_ms` thì lấy mốc đầu mảnh sau, mảnh cuối cùng thì cộng 4000. Mốc đầu lùi so với mảnh trước thì kẹp về mốc trước.
3. **Chia giờ cho từng từ** theo số ký tự (mỗi từ tính thêm 1 cho khoảng trắng). Thời gian nói của mảnh là `min(mốc cuối - mốc đầu, số ký tự × 200)`: mảnh dài hơn mức đó thì phần sau là khoảng lặng.
4. **Nối tất cả thành một dòng từ**, rồi ngắt câu:
   - Sau từ kết thúc bằng `. ! ? …` (cho phép dấu ngoặc, nháy đóng theo sau).
   - Dấu chấm không ngắt khi: từ là chữ viết tắt (`VIET_TAT` trong bản mẫu: danh sách của `LoiThoai::VIET_TAT`, thêm vài chữ tiếng Anh như `Mr, Mrs, e.g` và chữ cái đơn của `z. B.`, `d. h.`, `u. a.`); bài tiếng Đức và từ là số 1 đến 2 chữ số (`am 3. Mai`); từ sau viết thường.
   - Trước từ có dấu đổi người nói.
   - Khi khoảng lặng giữa hai từ từ 3600 ms (có dấu câu) hoặc 1200 ms (không có dấu câu).
5. **Phụ đề không có dấu câu** (dưới 1 dấu kết câu trên 60 từ, thường là phụ đề tự sinh): chỉ ngắt theo khoảng lặng và đổi người nói, giới hạn dài 100 ký tự thay cho 180.
6. **Câu quá dài** (hơn 180 ký tự hoặc hơn 15 giây, từ 6 từ trở lên): tách đôi ở chỗ gần giữa nhất, ưu tiên sau dấu `, ; :`, rồi chỗ có khoảng lặng từ 300 ms, rồi trước liên từ (`und, aber, weil, dass, and, but, because…`); lặp lại cho từng nửa.
7. **Mảnh quá ngắn** (dưới 12 ký tự hoặc dưới 1 giây, như "Ja.", "oder?", "Oh,") gộp vào câu bên cạnh khi cách nhau dưới 1200 ms và tổng không quá giới hạn dài. Thứ tự xét: câu trước còn dang dở thì gộp lùi; mảnh dang dở hoặc câu sau cùng người nói thì gộp tới; còn lại gộp lùi, không được thì gộp tới.
8. **Mốc của câu:** `start_ms` là mốc của từ đầu; `end_ms` là `min(mốc cuối của từ cuối + 600, start_ms của câu sau)`.

Hằng số nằm ở đầu `tach_cau.py`. Mọi phép chia là chia lấy phần nguyên, độ dài tính theo ký tự Unicode, để bản PHP (`intdiv`, `mb_strlen`, `mb_strtolower`) cho kết quả y hệt mẫu thử.

Bất biến (có test): không mất và không thêm chữ; `start_ms` không lùi; `start_ms ≤ end_ms ≤ start_ms` của câu sau.

## 3. Kết quả trên file của người dùng

| | Trước (mảnh) | Sau, có dấu câu | Sau, giả lập bỏ hết dấu câu |
|---|---|---|---|
| Số dòng | 442 | 308 | 207 |
| Dòng kết thúc đúng chỗ hết câu | 174 | 304 | (không có dấu) |
| Ký tự mỗi dòng (giữa, ít nhất, nhiều nhất) | 36, 3, 40 | 37, 12, 150 | 61, 28, 99 |
| Thời lượng mỗi dòng | chồng nhau | giữa 3,6 giây; 1,1 đến 12,6 giây | giữa 5,9 giây; 2,0 đến 11,2 giây |
| Dòng chồng thời gian | 435 | 0 | 0 |

4 dòng còn lại không kết bằng dấu câu: 3 dòng là chỗ đổi người nói giữa câu, 1 dòng là câu quá dài được tách ở dấu phẩy. Dán tay chỉ có mốc đầu cho kết quả giống hệt cột giữa.

Giới hạn đã biết: giờ của từ là ước lượng theo số ký tự, sai số cỡ vài trăm mili giây ở câu bắt đầu giữa mảnh; chưa đo với phụ đề tiếng Đức thật (mẫu tiếng Đức là chữ tự soạn).

## 4. Việc cho tuần 4 (đã làm 05/12, `TachCau`, `TachCauTest`)

- Viết `App\Support\Nghe\TachCau::tach(array $manh, string $ngonNgu): array` theo bản mẫu; test Pest đọc `tools/nghe/tach_cau_mau.json` và so từng câu, thêm trường hợp lỗi như `test_tach_cau.py`.
- Dùng cho mọi nguồn có mốc: thay `LoiThoai::gop` (SRT/VTT và YouTube dán tay) và cho dữ liệu Supadata. Test cũ của `gop` phải sửa theo.
- **Bẫy:** ô sửa lời thoại ghi mốc `m:ss` (tới giây, `LoiThoai::moc`) và không ghi mốc cuối; hai câu ngắn trong cùng một giây sẽ trùng mốc. Tuần 4 cho `moc` và `MOC_YT` thêm phần mười giây (`0:12.4`).
- `LoiThoai::CAU_TOI_DA` đang là 300 câu; video 20 phút 47 giây của người dùng ra 308 câu nên sẽ bị từ chối. **Người dùng chốt 05/12: nâng lên 600.**
- Mốc đầu vào hỏng (lùi, trùng) không gây lỗi nhưng có thể ra câu dài 0 ms; tuần 4 chọn không từ chối, `TachCau` kẹp về mốc trước.

Danh sách việc đầy đủ: `docs/viec-g5-tuan-4.md`.

## 5. Nút "Tải subtitle" (người dùng chốt 05/12)

- Tên nút: **"Tải subtitle"**, cạnh ô link YouTube ở Đường dẫn của tôi và ở trang quản trị Bài nghe. Bấm là lời thoại đã tách câu, kèm mốc, điền vào ô; sửa được trước khi lưu.
- Nguồn thứ nhất: Supadata, gói miễn phí 100 lượt mỗi tháng dùng chung cả trang. `GET https://api.supadata.ai/v1/transcript`, header `x-api-key`, tham số `url`, `lang` (ngôn ngữ của bài), `mode=native` (chỉ phụ đề có sẵn, 1 lượt; không dùng `auto` hay `generate` vì chép bằng AI tốn 2 lượt mỗi phút). Trả `{lang, availableLangs, content: [{text, offset, duration, lang}]}`, thời gian tính bằng mili giây; không có ngôn ngữ đã xin thì trả ngôn ngữ đầu tiên có, nên phải so `lang`. Mã 206: video không có phụ đề; 404: không tồn tại hoặc riêng tư; 403: bị giới hạn; 429 (`limit-exceeded`): hết lượt hoặc gọi quá nhanh, hai trường hợp cùng một mã; 401, 402: khoá hoặc gói có vấn đề; 202 kèm `jobId`: việc chạy nền (không gặp với `native`, coi là lỗi). Tài liệu chưa nhất quán việc 206 có tốn lượt không. Nguồn (kiểm 05/12): https://docs.supadata.ai/get-transcript, https://docs.supadata.ai/errors
- Lưu kết quả theo mã video và ngôn ngữ để một video không tốn hai lượt; đếm lượt trong tháng và chặn trước khi hết.
- Không có phụ đề, hết lượt hoặc dịch vụ lỗi: báo rõ, chỉ sang phần hướng dẫn tự lấy; Gemini chép từ video là đường dự phòng khi phép đo ở `viec-g5-le-0.md` cho phép.
- Chỉ gửi link video cho Supadata, không gửi dữ liệu người học.
- Khoá `SUPADATA_API_KEY`: người dùng tự đăng ký và tự nhập vào GitHub Secrets (ghi thành một việc trong `viec-cua-nguoi-dung.md` khi soạn tuần 4).

### Hướng dẫn tự lấy subtitle (đặt cạnh nút, mở ra khi bấm)

Bản nháp chữ, kiểm lại nhãn trên YouTube khi làm:

1. Mở video trên YouTube bằng máy tính (trang web trên điện thoại không có mục này; ứng dụng YouTube thì có).
2. Bấm "...thêm" dưới video để mở phần mô tả, kéo xuống cuối, bấm "Hiện bản chép lời" (Show transcript).
3. Trong bảng bản chép lời, để nguyên dấu thời gian (nút ba chấm, "Bật/tắt dấu thời gian").
4. Bôi đen toàn bộ, sao chép, dán vào ô lời thoại. Trang tự ghép các dòng bị cắt ngang thành câu.

Video không có nút "Hiện bản chép lời" là video không có phụ đề.
