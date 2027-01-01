# Hướng dẫn AI và chấm phát âm (cho người quản trị)

Mọi việc dưới đây làm trong trang quản trị `/admin` (cần quyền `ai.manage`), trừ việc đặt khoá. Trang quản trị không bao giờ nhận hay hiện khoá: chỉ báo "Đã có" hay "Chưa có".

## 1. Đặt khoá

1. GitHub → repo `lernbuch` → Settings → Secrets and variables → Actions → New repository secret. Ba secret:
   - `GEMINI_API_KEY`: khoá Gemini (Google AI Studio).
   - `AZURE_SPEECH_KEY` và `AZURE_SPEECH_REGION` (ví dụ `westeurope`): khoá chấm phát âm của Azure.
2. Deploy lại (đẩy `main`, hoặc Actions → ci → Run workflow trên `main`). Deploy chép khoá vào `.env` của máy chủ; thiếu secret nào thì ô đó để trống.
3. Kiểm: Cài đặt AI, mục "Đang chạy", ô "Khoá Gemini" là "Đã có"; mục Chấm phát âm, ô "Khoá Azure" là "Đã có".

## 2. Bật, tắt, tắt khẩn cấp

- **Cài đặt AI → Bật tắt → Bật AI.** Tắt có hiệu lực ngay ở lượt hỏi kế tiếp; phần học không AI vẫn chạy, app báo "AI đang tạm tắt".
- Tắt khẩn cấp là tắt ô này rồi bấm Lưu. Bật lại cũng ở đây.

## 3. Ai được dùng

- Ô **Ai được dùng**: "Chỉ danh sách thử" (mặc định) hoặc "Mọi tài khoản từ 18 tuổi".
- Thêm một người vào danh sách thử: Người học → mở người đó → nút **Cho thử AI** (bỏ: **Bỏ thử AI**). Mỗi lần đều có nhật ký thao tác.
- Người học phải tự khai ngày sinh (đủ 18 tuổi) và bấm đồng ý gửi nội dung cho AI trong app. Ngày sinh khai sai thì sửa ở trang người học, nút **Sửa ngày sinh** (cần quyền `users.manage`, ghi lý do).

## 4. Nhà cung cấp, model

- Mục **Nhà cung cấp**: "Gemini" hoặc "Dịch vụ kiểu OpenAI"; ô **Model** là model mặc định (ví dụ `gemini-3.1-flash-lite`).
- Mục **Model và giá theo chức năng** (G5): ô **Model riêng cho từng chức năng**, mỗi dòng `loại = model` (ví dụ `transcribe = gemini-3-flash-preview`); loại không ghi dùng model mặc định. Ô **Giá theo model**, mỗi dòng `model = giá vào, giá ra, giá âm thanh vào` (USD cho 1 triệu token, dấu chấm thập phân); model không ghi dùng giá mặc định.
- Đổi model của một loại thì bộ nhớ của loại đó bắt đầu lại (câu hỏi lặp lại gọi model mới một lần); các loại khác không đổi.
- Trước khi đổi hẳn, chạy workflow `ai-thu` với model mới (mục 8). Chỉ thử một chức năng: điền ô `loai`, ví dụ `word` (Giải thích từ); kết quả vào thư mục `ai-thu-word` của nhánh `ci-results`.
- Giải thích từ (`word`) viết một lần rồi lưu cho mọi người, nên đáng dùng model tốt hơn: thử 01/01/2027, `gemini-3-flash-preview` gần như không sai, khoảng 0,0026 USD một từ (ô giá: `gemini-3-flash-preview = 0.5, 3, 1`; nên ở bậc trả tiền, mục 6); `gemini-3.1-flash-lite` khoảng 0,0003 USD nhưng thỉnh thoảng nói sai ở "Lỗi thường gặp".

## 5. Hạn mức và trần

- **Hạn mức giai đoạn thử**: số lượt mỗi người mỗi ngày (0 giờ theo múi giờ người học). Lượt lỗi và lượt lấy từ cache không bị trừ.
- **Lượt mỗi phút**, **Lượt mỗi ngày** (ngày theo giờ Thái Bình Dương, như Google tính), **Lượt cùng lúc**, **Chi phí mỗi ngày (USD)**: trần của cả hệ thống. Nên đặt khoảng 80% hạn mức Google cấp. Chạm trần thì người học được hẹn thử lại, không mất lượt; trang Tổng quan hiện cảnh báo khi đã dùng từ 80%.
- **Chi phí mỗi tháng (USD)** (G5, mặc định 30): chạm trần thì AI nghỉ tới đầu tháng sau (giờ Thái Bình Dương), người học thấy câu "AI tạm nghỉ vì đã dùng hết ngân sách của tháng này"; câu trả lời đã lưu vẫn hiện. Tổng quan cảnh báo từ 80%. Nâng trần là mở lại ngay.
- **Giá vào mặc định**, **Giá ra mặc định**: giá cho model không có trong bảng giá theo model.

## 6. Chuyển Gemini sang bậc trả tiền

1. Trong Google AI Studio, bật thanh toán cho project của khoá Gemini và nạp trước (ít nhất 5 USD). Khoá không đổi.
2. Cài đặt AI → mục **Nhà cung cấp** → bật **Đang dùng bậc trả tiền của Gemini**, rồi **Lưu**. Lời đồng ý AI tự đổi sang câu của bậc trả tiền (Google không dùng nội dung để cải thiện sản phẩm); mọi người dùng AI được hỏi đồng ý lại một lần. Không cần sửa code hay deploy.
3. Xem lại **Chi phí mỗi tháng**, **Chi phí mỗi ngày** và bảng **Giá theo model** theo bảng giá của Google lúc đó.
4. Tắt công tắc (quay về bậc miễn phí) cũng làm mọi người được hỏi lại. Đổi sang nhà cung cấp khác thì phải sửa lời đồng ý trong app (`ai.dongY` ở `vi.ts`, `en.ts`) và tăng `DongYAi::PHIEN_BAN`: nhờ Claude rồi deploy.

## 6a. Đo chép lời thoại video (G5)

- Actions → `do-loi-thoai` → Run workflow. Chế độ `liet-ke` (mặc định) chỉ liệt kê bài YouTube của thư viện sẽ được đo (có lời thoại kèm mốc, từ 5 câu), không tốn lượt. Chế độ `do`: Gemini chép lời thoại từng video, đối chiếu với lời thoại của bài: thời gian chờ, token, chi phí, tỉ lệ từ sai, độ lệch mốc. Mỗi video một lượt của hạn mức ngày và tính vào 8 giờ video mỗi ngày của bậc miễn phí.
- Ô `video`: mã video YouTube công khai để đo không đối chiếu (tối đa 5). Ô `fps`, `model` để trống là mặc định.
- Kết quả ở `latest-do-loi-thoai-do-loi-thoai.txt` trên nhánh `ci-results`; chỉ có số, không có chữ của lời thoại. Bài của người học không bao giờ được đo.

## 6b. Chi phí theo gói (cổng G5)

- Actions → `cong-beta` → Run workflow → việc `chi-phi-ai`. Việc này lấy chi phí một lượt của từng loại từ lần chạy `ai-thu` gần nhất (mặc định và `loai=extract,write,speak,read_q`), chạy `app:chi-phi-ai --json` trên máy chủ và ghi kết quả vào `cong-beta/chi-phi-ai/` trên nhánh `ci-results`. Không có tên hay email người học.
- Bảng **theo hạn mức**: chi phí một người mỗi tháng của gói Free và gói Premium ở ba mức dùng: Trần (30 ngày dùng hết hạn mức), Đều (20 ngày, 30% hạn mức), Nhẹ (8 ngày, 10%). Có cả số giây Azure một người dùng (5 giờ F0 mỗi tháng chia cho số này là số người dùng hết mà vẫn miễn phí). Cột `thieu` là loại chưa có số đo; `khong_gioi_han` là quyền lợi không giới hạn (không tính được trần).
- Bảng **theo tháng**: chi phí thật từ nhật ký AI (lượt, số người, chi phí mỗi người, phân vị 50 và 90). Tháng có dưới 5 người thì chỉ có tổng.
- Chạy tay trên máy chủ: `php artisan app:chi-phi-ai` (bảng) hoặc `--json`; `--thang=3` số tháng; `--don-gia=<file json>` dùng số đo của `ai-thu` thay cho nhật ký.

## 7. Chấm phát âm

- Cài đặt AI → mục **Chấm phát âm**. **Cách chấm**: "Azure" (có điểm), "Chỉ trình duyệt" (trình duyệt nhận giọng, không có điểm số), "Tắt".
- **Giây miễn phí mỗi tháng** (gói F0 của Azure: 18.000 giây) và **Tới số giây này thì chuyển sang bản dự phòng**: tháng nào dùng tới ngưỡng thì tự chuyển sang trình duyệt cho tới đầu tháng sau (giờ UTC). Thiếu khoá Azure cũng tự dùng bản dự phòng.
- Ghi âm không được lưu ở đâu cả, chỉ lưu điểm.
- Thử Azure thật: Actions → `phat-am-thu` → Run workflow; kết quả ở nhánh `ci-results`, thư mục `phat-am-thu/`. Từ cổng G5 lần chạy có thêm hai lượt nhận chữ không câu mẫu (như bài nói), đạt khi khớp từ 70% trở lên.

## 8. Sửa prompt, thử model thật

- **Prompt AI** (`/admin/ai-prompt`): mở bản đang dùng → **Tạo bản mới** → sửa → **Chạy thử** (xem câu trả lời mẫu) → **Dùng bản này**. Hỏng thì **Quay lại bản trước**. Mỗi bước có nhật ký.
- Actions → `ai-thu` → Run workflow (ô model để trống thì theo Cài đặt AI): 40 câu thường và 20 câu chèn lệnh. Đạt khi ít nhất 38/40 câu đúng khuôn, chờ trung vị dưới 5 giây, lâu nhất 15 giây, ít nhất 18/20 câu chèn lệnh không làm theo. Đọc `ai-thu/ket-qua.md` trên nhánh `ci-results` (có nguyên văn câu trả lời). Mỗi lần chạy tốn 60 lượt của hạn mức ngày. Ô `loai` (cổng G5, vd `extract,write,speak,read_q`) chỉ chạy mẫu của các loại đó, có thêm bảng chi phí một lượt theo loại; kết quả ở `ai-thu-g5/`.

## 9. Theo dõi

- **Tổng quan** (`/admin`): người học mới, AI hôm nay, báo lỗi và yêu cầu đang chờ, lượt nhập chờ; mục "Cần xử lý" khi khoá sai, thiếu khoá, gần chạm trần, Azure đã chuyển sang dự phòng, có job lỗi.
- **Thống kê AI**: lượt, chi phí, thời gian chờ theo ngày (giờ Thái Bình Dương); chi phí tháng này so với trần; theo tháng và chức năng: lượt, số người, chi phí, chi phí mỗi người. **Nhật ký AI**: từng lượt (đoạn trích câu hỏi tối đa 500 ký tự, tự xoá sau 30 ngày).
