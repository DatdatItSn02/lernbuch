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

- Mục **Nhà cung cấp**: "Gemini" hoặc "Dịch vụ kiểu OpenAI"; ô **Model** là tên model (ví dụ `gemini-3.1-flash-lite`).
- Đổi model thì cache cũ không được dùng nữa (câu hỏi lặp lại sẽ gọi model mới một lần).
- Trước khi đổi hẳn, chạy workflow `ai-thu` với model mới (mục 8).

## 5. Hạn mức và trần

- **Hạn mức giai đoạn thử**: số lượt mỗi người mỗi ngày (0 giờ theo múi giờ người học). Lượt lỗi và lượt lấy từ cache không bị trừ.
- **Lượt mỗi phút**, **Lượt mỗi ngày** (ngày theo giờ Thái Bình Dương, như Google tính), **Lượt cùng lúc**, **Chi phí mỗi ngày (USD)**: trần của cả hệ thống. Nên đặt khoảng 80% hạn mức Google cấp. Chạm trần thì người học được hẹn thử lại, không mất lượt; trang Tổng quan hiện cảnh báo khi đã dùng từ 80%.
- **Giá vào**, **Giá ra**: giá USD cho 1 triệu token, để tính chi phí ở Thống kê AI.

## 6. Chuyển Gemini sang bậc trả tiền

1. Bật thanh toán cho project ở Google. Lời đồng ý hiện nay nói Lernbuch dùng bậc miễn phí, Google có thể dùng nội dung để cải thiện sản phẩm và người của Google có thể đọc; sang bậc trả tiền thì phải sửa câu này (bước 3).
2. Sửa ô **Giá vào**, **Giá ra** theo bảng giá của Google lúc đó, và nâng **Chi phí mỗi ngày (USD)**.
3. Sửa lời đồng ý trong app (`resources/js/app/i18n/vi.ts`, nhóm `ai.dongY`) cho đúng với bậc mới, và tăng phiên bản đồng ý ở cả `DongYAi::PHIEN_BAN` (`app/Support/Ai/DongYAi.php`) và `PHIEN_BAN_DONG_Y` (`resources/js/app/lib/ai.ts`). Mọi người sẽ phải đồng ý lại. Việc này cần sửa code: nhờ Claude rồi deploy.
4. Đổi sang nhà cung cấp khác cũng phải làm bước 3.

## 7. Chấm phát âm

- Cài đặt AI → mục **Chấm phát âm**. **Cách chấm**: "Azure" (có điểm), "Chỉ trình duyệt" (trình duyệt nhận giọng, không có điểm số), "Tắt".
- **Giây miễn phí mỗi tháng** (gói F0 của Azure: 18.000 giây) và **Tới số giây này thì chuyển sang bản dự phòng**: tháng nào dùng tới ngưỡng thì tự chuyển sang trình duyệt cho tới đầu tháng sau (giờ UTC). Thiếu khoá Azure cũng tự dùng bản dự phòng.
- Ghi âm không được lưu ở đâu cả, chỉ lưu điểm.
- Thử Azure thật: Actions → `phat-am-thu` → Run workflow; kết quả ở nhánh `ci-results`, thư mục `phat-am-thu/`.

## 8. Sửa prompt, thử model thật

- **Prompt AI** (`/admin/ai-prompt`): mở bản đang dùng → **Tạo bản mới** → sửa → **Chạy thử** (xem câu trả lời mẫu) → **Dùng bản này**. Hỏng thì **Quay lại bản trước**. Mỗi bước có nhật ký.
- Actions → `ai-thu` → Run workflow (ô model để trống thì theo Cài đặt AI): 40 câu thường và 20 câu chèn lệnh. Đạt khi ít nhất 38/40 câu đúng khuôn, chờ trung vị dưới 5 giây, lâu nhất 15 giây, ít nhất 18/20 câu chèn lệnh không làm theo. Đọc `ai-thu/ket-qua.md` trên nhánh `ci-results` (có nguyên văn câu trả lời). Mỗi lần chạy tốn 60 lượt của hạn mức ngày.

## 9. Theo dõi

- **Tổng quan** (`/admin`): người học mới, AI hôm nay, báo lỗi và yêu cầu đang chờ, lượt nhập chờ; mục "Cần xử lý" khi khoá sai, thiếu khoá, gần chạm trần, Azure đã chuyển sang dự phòng, có job lỗi.
- **Thống kê AI**: lượt, chi phí, thời gian chờ theo ngày (giờ Thái Bình Dương). **Nhật ký AI**: từng lượt (đoạn trích câu hỏi tối đa 500 ký tự, tự xoá sau 30 ngày).
