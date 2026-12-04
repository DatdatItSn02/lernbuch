# Lộ trình G4: Thương mại (bản rút gọn trong repo)

Viết 04/12/2026, lúc G3 còn việc "cổng beta". Bản đầy đủ cho người dùng đọc: tài liệu "Kế hoạch G4: Thương mại" (https://claude.ai/artifact/Wrp9HGZGx5gkSWBUJ4o2PY). File này để biết việc nào thuộc tuần nào; Opus chỉ cần file việc của tuần đang làm. **Chưa tuần nào của G4 có file việc**: Fable soạn từng tuần khi tới lượt, sau khi người dùng chốt các quyết định ở cuối file.

**04/12/2026: người dùng dự định làm G5 trước G4** (`docs/lo-trinh-g5.md`, chờ chốt). Nếu chốt: G4 bắt đầu sau cổng G5, tuần 4 chỉ còn hạn mức AI theo gói, tuần 1 đặt thêm quyền lợi cho các chức năng G5.

G4 bắt đầu sau khi cổng beta đạt (`docs/viec-cong-beta.md`) và beta đã mở. G4 làm song song với beta; công tắc "mở đủ chức năng" (`plans.open_access`) **vẫn bật** suốt G4, chỉ tắt ở bước cuối của cổng mở bán, vào ngày người dùng chọn.

| Tuần | Việc | Tình trạng | File việc |
| --- | --- | --- | --- |
| 1 | Quyền lợi theo gói áp thật ở máy chủ và trong app (cấp độ, chủ đề mẫu, chế độ học, học offline), dựa trên `access_tier` và `plan_entitlements` đã có; `GET /toi` trả gói và quyền lợi; màn mời nâng cấp; trang quản trị Gói và quyền lợi, công tắc mở đủ chức năng, cấp gói tay | chờ cổng beta | |
| 2 | Bảng giá; đơn hàng; mã QR chuyển khoản dựng tại chỗ; webhook SePay (ký HMAC, chống trùng, khớp theo mã đơn và số tiền); kích hoạt và nối tiếp gói; biên nhận, thư xác nhận | | |
| 3 | Quản trị đơn và giao dịch, khớp tay tiền vào không có mã, ghi hoàn tiền, mã giảm giá, dùng thử 7 ngày, nhắc gia hạn, hết hạn đúng giờ, "Gói của tôi" trong Cài đặt, báo cáo doanh thu và file CSV | | |
| 4 | AI trả phí: bậc trả tiền của Gemini, chi phí từng lượt và từng tháng (cột `cost_micro_usd` đã có), trần chi phí tháng, chọn model theo chức năng, mở AI cho mọi người từ 18 tuổi theo hạn mức của gói | | |
| việc lẻ | cổng mở bán: diễn tập một đơn thật, điều khoản mua bán và hoàn tiền (phiên bản điều khoản mới, xin đồng ý lại), thông báo trước cho người beta, sao lưu ra ngoài alwaysdata, rà soát đường thanh toán, tự kiểm G4, báo cáo G4, tắt công tắc | | |

Chạy song song, không chặn cổng nào ("đường beta"): sửa lỗi và góp ý của người beta mỗi tuần (Sổ lỗi, Liên hệ, Đo việc học); công cụ nội dung còn nợ từ kế hoạch gốc (gộp, tách, đổi tên chủ đề; dò trùng cụm câu; AI đề xuất cấp cho 1.966 từ; phân loại lại loại từ); nội dung (bài luyện cho 88 bài, giải thích cho 1.839 câu).

Nền đã có từ G0, không viết lại: 12 bảng (`entitlements`, `plans`, `plan_entitlements`, `subscriptions`, `orders`, `payments`, `payment_events`, `refunds`, `coupons`, `coupon_redemptions`, `invoices`, `referrals`); 5 gói, 8 quyền lợi trong `seed.sql`; `App\Support\QuyenLoi::so` (quyền lợi dạng số, có công tắc `plans.open_access`); `HanMucAi`, `HanMucPhatAm` đã theo gói; cột `access_tier` ở `topics`, `grammar_lessons`, `exercise_sets`.

SePay (đọc 04/12/2026, kiểm lại khi soạn tuần 2): webhook gửi JSON 12 trường (`id`, `gateway`, `transactionDate`, `accountNumber`, `subAccount`, `code`, `content`, `transferType`, `description`, `transferAmount`, `accumulated`, `referenceCode`); `id` không đổi giữa các lần gửi lại, dùng làm khoá chống trùng; phải trả HTTP 200 hoặc 201 với thân `{"success": true}` trong 30 giây; xác thực nên dùng HMAC-SHA256: đầu `X-SePay-Signature: sha256=<hex>` và `X-SePay-Timestamp`, chuỗi ký là `<timestamp>.<thân thô>`, mẫu của họ từ chối khi lệch quá 300 giây; `code` là mã thanh toán SePay tách từ nội dung chuyển khoản theo tiền tố đặt trong bảng điều khiển, `null` khi không khớp. Nguồn: https://developer.sepay.vn/en/sepay-webhooks/tich-hop-webhook, https://developer.sepay.vn/en/sepay-webhooks/xac-thuc. Có chế độ thử (Test mode) để diễn tập.

Quyết định chờ người dùng (đề xuất mặc định trong tài liệu G4): giá ba gói; người Free còn ôn thẻ đã học ở cấp bị khoá hay không; hạn mức AI của Premium theo chi phí thật; ngày tắt công tắc và ưu đãi cho người beta; tài khoản ngân hàng nhận tiền và tài khoản SePay; hình thức kinh doanh và thuế (hỏi kế toán); repo công khai hay riêng tư; gói máy chủ và tên miền riêng.
