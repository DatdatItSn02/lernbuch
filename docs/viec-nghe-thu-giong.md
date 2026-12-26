# Nghe thử giọng đọc trước khi tạo âm thanh

**Đã xong theo cách khác (26/12): người dùng tự chọn giọng, là giọng của một artifact họ gửi (Supertonic 3, nữ F4, nam M4). Đọc `docs/viec-giong-lernbuch.md`; không làm file này nữa.** Trước đó tạm hoãn (người dùng 18/12, 22:40: hiện tại ưu tiên giọng có sẵn, chưa cần tạo file giọng đọc).

Viết 18/12/2026 cho Opus. **Người dùng yêu cầu 18/12: trước khi tạo bất kỳ âm thanh mới nào, người dùng phải được nghe thử các loại giọng và tự chọn; mục tiêu là một giọng tự nhiên nhất có thể.** Đợt 6 (câu đọc theo) và đợt 7 (bài nghe, hội thoại) không được tạo âm thanh khi người dùng chưa chọn.

Việc này nhỏ, không phụ thuộc đợt 5: làm lúc nào cũng được, nên làm sớm vì người dùng cần thời gian nghe. Nhánh `work/du-lieu-de-en`. Không đưa lên `main`. Không tạo âm thanh cho nội dung thật, không ghi gì lên web thật.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và các file ở cột "Đọc làm mẫu". Không đọc lộ trình, không mở dữ liệu của người dùng.
2. Không dò lại: workflow `audio.yml` đã có chế độ `nghe-thu` cho Piper (đọc 20 từ rời, ghi `audio-thu/` ở nhánh `ci-results`). Việc này làm một workflow **mới** vì cần câu dài, hội thoại và thêm nhà cung cấp; không sửa `audio.yml`.
3. Claude không bao giờ đọc, in hay ghi giá trị khoá. Workflow chỉ dùng `secrets.*` qua biến môi trường, không `echo`.
4. Mẫu chữ tự viết (repo công khai), không lấy câu từ dữ liệu thật.

### Bảng việc

| # | Việc | Sửa | Đọc làm mẫu |
| --- | --- | --- | --- |
| 1 | Chữ mẫu và script tạo file nghe thử | `tools/audio/giong-thu/mau.json`, `tools/audio/giong-thu/tao.py` (mới) | `tools/audio/tao_audio.py` (cách gọi Piper, ffmpeg), `tools/audio/giong.py` (`dia_chi_model`, kiểm giấy phép) |
| 2 | Workflow | `.github/workflows/nghe-thu-giong.yml` (mới) | `.github/workflows/audio.yml` dòng 33 đến 80 (cài Piper, ghi `ci-results` bằng `report.sh` với `REPORT_FILES`) |
| 3 | Đẩy nhánh, chờ workflow, lấy file về, dựng một trang nghe thử, gửi người dùng | | |
| 4 | Ghi kết quả chọn giọng khi người dùng trả lời | `docs/lo-trinh-de-en.md` (quyết định 8), `tools/audio/giong.json` nếu thêm giọng Piper | |

## 1. Giọng ứng viên

Ba nhóm. Nhóm nào lỗi (không có khoá, API từ chối) thì ghi vào log và bỏ qua, không làm hỏng cả lượt.

1. **Piper** (miễn phí, chạy ngay trên máy CI, đang dùng cho 8.466 file audio của thẻ): mọi giọng trong `cho_phep` của `tools/audio/giong.json`, mỗi giọng ở chất lượng cao nhất được ghi (`thorsten-high`, `thorsten-medium`, `kerstin-low`, `eva_k-x_low`, `karlsson-low`, `ramona-low`). Không thêm giọng ngoài danh sách (giấy phép).
2. **Azure Neural TTS** (secret `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` đã có, đang dùng cho chấm phát âm): gọi `GET https://{region}.tts.speech.microsoft.com/cognitiveservices/voices/list` để lấy danh sách thật, lọc `Locale = de-DE`, lấy tối đa 10 giọng, ưu tiên giọng có `Multilingual` hoặc `HD` trong `ShortName`, cân bằng nam và nữ theo trường `Gender`. Tạo bằng `POST …/cognitiveservices/v1` với SSML, đầu ra `audio-24khz-48kbitrate-mono-mp3`. Không ghi tên giọng theo trí nhớ: dùng đúng danh sách API trả về.
3. **Gemini TTS** (secret `GEMINI_API_KEY` đã có): gọi `GET https://generativelanguage.googleapis.com/v1beta/models` lấy các model có `tts` trong tên; không có thì bỏ nhóm này. Có thì dùng model đầu tiên theo tên, 4 giọng dựng sẵn (2 nam, 2 nữ theo tài liệu của model), và **một bản hội thoại hai giọng trong một lần gọi** nếu model hỗ trợ. Đầu ra PCM thì đổi sang mp3 bằng ffmpeg.

## 2. Chữ mẫu (`mau.json`, tự viết)

Ba mẫu, để nghe đúng ba việc sẽ dùng giọng:

- `cau`: 6 câu rời từ A1 đến B2 (có ä, ö, ü, ß, số, giờ, một câu hỏi, một câu cảm thán), đọc cách nhau 0,6 giây. Dùng cho "đọc theo".
- `hoi-thoai`: 8 lượt lời của hai người (một nữ, một nam), tình huống đời thường cấp A2. Piper: nữ `kerstin`, nam `thorsten` khi đang thử một trong hai, giọng kia giữ làm bạn thoại; Azure: ghép giọng đang thử với một giọng khác giới đầu danh sách; Gemini: bản hai giọng.
- `doan`: một đoạn thông báo khoảng 70 từ cấp B1 (kiểu bài nghe).

## 3. Đầu ra

- File: `giong-thu/<nhom>__<giong>__<mau>.mp3` (mono, 24 kHz trở lên, 48 đến 64 kbit/s; không lọc, không tăng âm).
- `giong-thu/index.json`: mỗi file `{nhom, giong, gioi_tinh, mau, file, giay, ky_tu}`; kèm `loi` (nhóm nào bỏ qua và vì sao) và `ky_tu_mau` (số ký tự mỗi mẫu).
- Ghi vào nhánh `ci-results`, thư mục `giong-thu/`, bằng `report.sh` như `audio.yml`.

Workflow `nghe-thu-giong.yml`: chạy khi đẩy lên `work/**` **và** commit có sửa `tools/audio/giong-thu/**` hoặc chính file workflow (`on.push.paths`), thêm `workflow_dispatch` để sau này bấm tay. `permissions: contents: write`, `timeout-minutes: 30`, `concurrency: group: audio`.

## 4. Gửi người dùng (bước 3)

1. Lấy file về: `git fetch origin ci-results` rồi `git show` từng file vào một thư mục tạm (không commit vào nhánh code).
2. Dựng **một file HTML** tự chứa (âm thanh nhúng base64, không gọi mạng), tiếng Việt, mở được trên điện thoại:
   - xếp theo **mẫu** (cùng một mẫu, mọi giọng nằm cạnh nhau để so), mỗi giọng một dòng: tên giọng, nhóm, nam hay nữ, nút nghe;
   - đầu trang: chữ của ba mẫu để người dùng dò theo;
   - cuối trang: bảng tóm tắt từng nhóm (mục 5). Không tự xếp hạng giọng nào hay hơn: người dùng là người nghe.
3. Gửi file cho người dùng (công cụ gửi file), kèm ba câu hỏi: chọn giọng nào cho câu rời; hội thoại dùng một hay hai giọng, giọng nào; có chấp nhận nhà cung cấp trả tiền không.

## 5. Điều phải nói rõ với người dùng (không tô vẽ)

- **Piper**: miễn phí, không giới hạn, giấy phép đã kiểm; giọng nghe máy hơn hai nhóm kia.
- **Azure**: bậc miễn phí của Azure Speech có 0,5 triệu ký tự Neural mỗi tháng (trang giá của Azure, xem 18/12/2026); vượt thì tính tiền theo triệu ký tự, giá xem tại https://azure.microsoft.com/pricing/details/speech/ lúc quyết định. Chưa biết tài nguyên của người dùng đang ở bậc nào: hỏi.
- **Gemini TTS**: tính tiền theo token, không có bậc miễn phí trong bảng giá Cloud (xem 18/12/2026); giá tại https://cloud.google.com/text-to-speech/pricing.
- **Lượng cần tạo** (đếm 18/12 trên gói Lộ trình): 216 hội thoại và 72 lời bài nghe, khoảng 0,66 triệu ký tự tính cả bảng và bản dịch (phần tiếng Đức cần đọc ít hơn, đợt 7 đếm lại); cộng 7.000 câu đọc theo của gói Nói (đợt 6 đếm).
- Nếu chọn nhà cung cấp trả tiền: trước khi tạo hàng loạt phải đọc điều khoản dùng âm thanh tạo ra cho sản phẩm bán, và ước tính tiền từ số ký tự thật. Việc đó thuộc đợt 6, 7, không thuộc file này.

## 6. Khi người dùng đã chọn (bước 4)

Ghi vào quyết định 8 của `docs/lo-trinh-de-en.md`: giọng cho câu rời, giọng cho hội thoại (một hay hai), nhà cung cấp, ngày chọn. Đợt 6, 7 đọc quyết định này; chưa có thì dừng và hỏi.

## Ghi chú khi làm

(Opus ghi ở đây những chỗ làm khác file này và lý do.)
