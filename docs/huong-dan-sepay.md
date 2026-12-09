# Hướng dẫn SePay: đăng ký, nối ngân hàng, webhook, chạy thử

Viết 09/12/2026 theo tài liệu của SePay đọc cùng ngày (developer.sepay.vn, docs.sepay.vn, sepay.vn/bang-gia.html). Tên nút trong bảng điều khiển có thể khác đôi chút; không thấy mục nào thì bấm `Ctrl K` trong my.sepay.vn và gõ tên mục.

SePay không giữ tiền. Khách chuyển khoản thẳng vào tài khoản ngân hàng của bạn; SePay đọc giao dịch rồi báo cho Lernbuch qua một "webhook". Lernbuch nhận, khớp mã đơn và tự mở gói.

**Luật an toàn:** hai chuỗi "Secret Key" ở phần B và D chỉ dán vào GitHub Secrets. Không dán vào khung chat, không gửi cho Claude.

## Thứ tự

| Phần | Việc | Làm khi nào |
| --- | --- | --- |
| A | Đăng ký SePay, nối tài khoản ngân hàng, đặt cấu trúc mã thanh toán | làm được ngay |
| B | Tạo webhook Live, đặt secret `SEPAY_WEBHOOK_SECRET` | làm được ngay (địa chỉ webhook chỉ chạy sau khi tuần 3 lên web) |
| C | Điền trang Thanh toán trong `/admin`, đặt giá gói | sau khi G4 tuần 3 lên web |
| D | Chạy thử bằng Test mode của SePay (tiền giả) | sau phần C |
| E | Dọn sau khi thử | sau phần D |

## A. Đăng ký và nối ngân hàng

1. **Chọn tài khoản ngân hàng.** Nên mở một tài khoản **riêng cho Lernbuch**, không dùng chung với tiền cá nhân: gói miễn phí của SePay tính 50 giao dịch tiền vào mỗi tháng (vượt thì tính phí thêm), và mọi khoản tiền vào tài khoản đã nối đều được gửi sang web.
   - Tài khoản cá nhân, nhận thẳng vào tài khoản chính: ACB, MBBank, Sacombank, VietinBank, TPBank. Đây là nhóm dễ nhất.
   - VPBank cá nhân: nối được, nhận tiền vào.
   - BIDV, KienlongBank, MSB, OCB (cá nhân): chỉ nhận qua **tài khoản ảo (VA)**. Khi đó số in trên mã QR là số VA, không phải số tài khoản chính.
   - Vietcombank không nối được cho tài khoản cá nhân.
2. Vào https://my.sepay.vn, đăng ký tài khoản (gói FREE), làm theo các bước xác minh trên màn hình.
3. Menu **Ngân hàng → Kết nối tài khoản** → chọn **Cá nhân** → chọn ngân hàng → nhập số tài khoản, tên chủ tài khoản, số CCCD đã đăng ký với ngân hàng → xác thực OTP của ngân hàng. Mỗi ngân hàng có vài bước riêng, làm theo màn hình.
4. Ngân hàng thuộc nhóm VA: tạo một VA cho tài khoản vừa nối (nút thêm VA trong trang tài khoản đó). Ghi lại số VA.
5. Kiểm: tài khoản phải ở trạng thái **Active** (chấm xanh). Tự chuyển thử 1.000 đ vào tài khoản (hoặc số VA), rồi mở mục **Giao dịch** xem đã hiện chưa. Chưa Active thì webhook không chạy.
6. **Cấu hình Công ty → Cấu hình chung → Cấu trúc mã thanh toán**: giữ bật "Nhận diện mã thanh toán"; sửa mẫu đầu tiên thành: Tiền tố `LB`, độ dài hậu tố nhỏ nhất `10`, lớn nhất `10`, kiểu ký tự **Số nguyên**, trạng thái Đang hoạt động. (Mã đơn của Lernbuch có dạng `LB2612090042`.)

## B. Webhook Live

1. Menu **Tích hợp Webhook → Thêm webhook**.
2. Bước Cơ bản:
   - Tên: `Lernbuch`.
   - URL: `https://lernbuch.alwaysdata.net/api/webhook/sepay` (phải là `https://`).
   - Loại sự kiện: **Tiền vào**.
   - Kiểu dữ liệu: `application/json` (mặc định).
   - **Bật** "tự gửi lại khi máy chủ lỗi".
3. Bước Tài khoản: chọn đúng tài khoản ngân hàng ở phần A. Ô "bỏ qua giao dịch không có mã thanh toán": **để tắt** nếu tài khoản dùng riêng cho Lernbuch (để khách quên ghi nội dung vẫn hiện ra cho bạn khớp tay ở tuần 4); **bật** nếu bạn buộc phải dùng chung tài khoản cá nhân.
4. Bước Bảo mật: chọn **HMAC-SHA256**, tạo Secret Key, **chép ngay** (SePay chỉ hiện đầy đủ một lần).
5. Bước Cảnh báo: tuỳ chọn; nên bật báo qua Telegram khi hỏng 3 lần liên tiếp.
6. Lưu. Mở GitHub: repo `lernbuch` → **Settings → Secrets and variables → Actions → New repository secret**. Tên `SEPAY_WEBHOOK_SECRET`, giá trị là chuỗi vừa chép.
7. Nhắn Claude "đã đặt secret SePay". Lần deploy kế tiếp web mới nhận khoá.

Trước khi tuần 3 lên web, nút "Gửi thử" của webhook sẽ báo lỗi 404: chuyện bình thường.

## C. Điền trang Thanh toán (sau khi tuần 3 lên web)

1. `/admin` → Hệ thống → **Gói và quyền lợi**: đặt giá cho gói muốn bán và bật "Đang bán".
2. `/admin` → Hệ thống → **Thanh toán**:
   - Ngân hàng, số tài khoản nhận tiền (số VA nếu ngân hàng dùng VA), tên chủ tài khoản viết hoa không dấu, đúng như ngân hàng ghi.
   - Email người mua thử: email một **tài khoản người học** của bạn (tài khoản nhân viên không mua được gói).
   - Trạng thái bán: **Chỉ người mua thử**.
3. Trang phải báo "Khoá webhook Live: đã đặt". Chưa thì secret ở phần B chưa lên web (cần một lần deploy).

Lúc này chỉ email trong danh sách thấy nút Mua. Người học khác không thấy gì.

## D. Chạy thử bằng Test mode (không mất tiền)

1. Trong my.sepay.vn bấm **Test mode** ở thanh bên (biểu tượng bình thí nghiệm); đầu trang hiện dải vàng.
2. **Test mode → Tài khoản ngân hàng → Thêm tài khoản → Sao chép từ LIVE** (để số tài khoản giống hệt số đã điền ở phần C).
3. **Test mode → Tích hợp Webhook → Thêm webhook**: cùng URL như phần B, loại Tiền vào, bảo mật HMAC-SHA256. Chép Secret Key của webhook thử này, đặt thành GitHub Secret thứ hai tên `SEPAY_WEBHOOK_SECRET_TEST`. Nhắn Claude để deploy lại.
4. Trang Thanh toán trong `/admin` phải báo "Khoá Test: đã đặt".
5. Đăng nhập app bằng tài khoản người mua thử → Cài đặt → Gói → **Mua** một gói. Màn đơn hiện mã QR, số tiền và nội dung dạng `LB…`.
6. **Quét thử mã QR bằng app ngân hàng thật** và xem app có điền đúng ngân hàng, số tài khoản, tên, số tiền, nội dung không. **Không bấm chuyển.** Sai chỗ nào thì chụp màn hình gửi Claude.
7. Quay lại SePay: **Test mode → Mô phỏng giao dịch**: chọn tài khoản thử, loại **Tiền vào**, số tiền đúng bằng số trên đơn, nội dung là mã `LB…` của đơn → **Gửi giao dịch thử**.
8. Trong khoảng một phút, màn đơn trong app phải tự chuyển sang "Đã thanh toán" và bạn nhận được thư xác nhận. SePay: **Tích hợp Webhook → Lịch sử gửi** phải báo thành công.
9. Thử thêm ba ca, mỗi ca tạo một đơn mới hoặc dùng mã cũ như ghi: số tiền ít hơn đơn (gói không được mở); nội dung không có mã (không có gì xảy ra); gửi lại đúng giao dịch đã thành công (gói không bị cộng hai lần).

Kết quả lạ ở bước nào thì mở `/admin` → Hệ thống → Thanh toán, chép dòng "webhook gần nhất" (giờ, trạng thái, lý do) gửi Claude cùng số bước. Không cần gửi khoá.

## E. Dọn sau khi thử

1. `/admin` → Người học → tài khoản mua thử → **Thu hồi gói** vừa được mở bằng tiền giả.
2. SePay Test mode: tắt hoặc xoá webhook thử.
3. Trạng thái bán: để **Chỉ người mua thử** hoặc trả về **Tắt**. Chỉ chuyển sang **Mở bán** ở cổng mở bán, sau một đơn thật bằng tiền thật và khi đã có điều khoản mua bán.

Khi trạng thái là "Mở bán", khoá Test không còn tác dụng: giao dịch mô phỏng không mở được gói cho ai.

## Gói cước SePay

Gói FREE: 0 đ mỗi tháng, 50 giao dịch tiền vào mỗi tháng, có webhook; vượt thì SePay cho dùng tiếp và tính phí phần vượt. Gói STARTUP từ 120.000 đ mỗi tháng. Xem số hiện hành ở https://sepay.vn/bang-gia.html trước ngày mở bán.
