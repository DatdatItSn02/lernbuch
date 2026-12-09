# Lộ trình G4: Thương mại (bản rút gọn trong repo)

Viết 04/12/2026; **soạn lại 08/12/2026** sau khi G5 (tuần 1 đến 9) đã lên `main` trước G4. Bản đầy đủ cho người dùng đọc: tài liệu "Kế hoạch G4: Thương mại" (https://claude.ai/artifact/Wrp9HGZGx5gkSWBUJ4o2PY). File này để biết việc nào thuộc tuần nào; Opus chỉ cần file việc của tuần đang làm. Tuần 1 và 2 đã có file việc (`viec-g4-tuan-1.md` trên `work/g4-tuan1`, `viec-g4-tuan-2.md` trên `work/g4-tuan2`); Fable soạn từng tuần khi tới lượt.

Thứ tự: G3 (cổng beta) → G5 → **cổng G5** (`docs/viec-cong-g5.md`) → G4 → G6. G4 bắt đầu sau khi cổng G5 có báo cáo, vì giá và hạn mức AI đặt theo mục "Số cho G4" của báo cáo đó. Công tắc "mở đủ chức năng" (`plans.open_access`) **vẫn bật** suốt G4, chỉ tắt ở bước cuối của cổng mở bán, vào ngày người dùng chọn. Mở beta (đợt 4 của cổng beta) không chặn tuần 1 đến 4, nhưng phải xong trước cổng mở bán.

**Số từ cổng G5 (09/12, `bao-cao-g5.md`):** chi phí AI một người một tháng: Free 0,64 (Trần), 0,41 (Đều), 0,17 (Nhẹ) USD; Premium 3,80, 0,94, 0,17 USD. Chép lời thoại video chiếm 72% mức Trần của Premium (0,018 USD một lượt). Giây Azure: Premium Trần 21.000 giây một người (gói F0 miễn phí 18.000 giây một tháng), Đều 4.200 giây (khoảng 4 người là hết F0).

| Tuần | Việc | Tình trạng | File việc |
| --- | --- | --- | --- |
| 1 | **Quyền lợi theo gói, phía máy chủ và quản trị.** Áp `access_tier` ở máy chủ cho mọi nội dung: chủ đề, bài ngữ pháp, bộ bài tập, động từ, bài đọc, đề viết, đề nói, đề luyện (cột đã có); thêm cột cho bài nghe của thư viện và module lộ trình (migration). Áp `levels`, `sample_topics`, `modes`, `offline`. Người Free vẫn ôn thẻ đã học ở cấp bị khoá (quyết định 2). `GET /toi` trả gói, hạn gói và 13 quyền lợi. Quản trị: trang Gói và quyền lợi (sửa giá, sửa từng số), công tắc mở đủ chức năng có cảnh báo và xem trước "bao nhiêu người bị ảnh hưởng", cấp gói tay, đặt `access_tier` hàng loạt. Model `Plan`, `PlanEntitlement`, `Subscription` (9 model còn lại làm ở tuần 3, 4). **Soạn 09/12, khác dòng này:** tuần 1 chỉ có máy chủ từ chối (403 `can_goi`); cờ `locked` trong danh sách, lọc Hôm nay và lộ trình chuyển sang tuần 2; `sample_topics` không áp (chủ đề không có cấp); động từ, Điền câu, Viết câu, tra từ không áp gói; nút tắt công tắc khoá tới cổng mở bán | xong trên nhánh 09/12 (`work/g4-tuan1`), chờ đưa lên `main` | `viec-g4-tuan-1.md` |
| 2 | **Quyền lợi trong app và AI theo gói.** Máy chủ thêm cờ `locked` vào các danh sách, lọc gợi ý ở Hôm nay và mục của lộ trình theo gói; app bỏ qua êm lỗi 403 khi tự tải chủ đề mà gói không có học offline (chuyển từ tuần 1). Dấu khoá ở cấp, chủ đề, chế độ học, tải về máy, và ở danh sách Đọc, Nghe, Viết, Nói, Đề luyện, Lộ trình; màn mời nâng cấp nói rõ được thêm gì (không chen vào giữa phiên học); thông báo hết lượt thống nhất cho 7 quyền lợi đếm lượt, kèm giờ có lượt mới; "Gói của tôi" trong Cài đặt; nhãn "miễn phí trong beta" khi công tắc còn bật. AI mở cho mọi người từ 18 tuổi theo hạn mức của gói (`audience = adults`), sau khi người dùng bật bậc trả tiền của Gemini; hạn mức bài nói có tính trần giây Azure của cả hệ thống **Soạn 09/12:** phần AI theo gói đã có sẵn (ô `audience`, trần giây Azure), tuần 2 chỉ thêm test; màn mời nâng cấp là màn Gói của tôi (`/goi?vi=…`); mục khoá vẫn bấm được và hiện khối "thuộc gói Premium" | **việc kế tiếp**, soạn 09/12 | `viec-g4-tuan-2.md` |
| 3 | Bảng giá; đơn hàng; mã QR chuyển khoản dựng tại chỗ; webhook SePay (ký HMAC, chống trùng, khớp theo mã đơn và số tiền); kích hoạt và nối tiếp gói; biên nhận, thư xác nhận | | |
| 4 | Quản trị đơn và giao dịch, khớp tay tiền vào không có mã, ghi hoàn tiền, mã giảm giá, dùng thử 7 ngày, nhắc gia hạn, hết hạn đúng giờ, lịch sử đơn trong "Gói của tôi", báo cáo doanh thu và file CSV | | |
| việc lẻ | cổng mở bán: diễn tập một đơn thật, điều khoản mua bán và hoàn tiền (phiên bản điều khoản mới, xin đồng ý lại), thông báo trước cho người beta, sao lưu ra ngoài alwaysdata, rà soát đường thanh toán, tự kiểm G4, báo cáo G4, tắt công tắc | | |

**Khác bản 04/12:** tuần 4 cũ (AI trả phí) đã làm ở G5 việc lẻ 0 (chi phí từng lượt, trần tháng, model theo chức năng, công tắc bậc trả tiền); phần còn lại (mở AI theo hạn mức gói) gộp vào tuần 2. Tuần 1 cũ tách đôi vì phải phủ thêm nội dung và 5 quyền lợi của G5. Đơn hàng thành tuần 3, quản trị đơn thành tuần 4. Vẫn 4 tuần và một cổng.

Chạy song song, không chặn cổng nào: sửa lỗi và góp ý của người beta; công cụ nội dung còn nợ (gộp, tách, đổi tên chủ đề; dò trùng cụm câu; AI đề xuất cấp cho 1.966 từ; phân loại lại loại từ); nội dung (bài luyện cho 88 bài, giải thích cho 1.839 câu; bài đọc, đề viết, đề nói, đề luyện, module lộ trình ở việc 27 đến 31 của người dùng).

Nền đã có, không viết lại: 12 bảng từ G0 (`entitlements`, `plans`, `plan_entitlements`, `subscriptions`, `orders`, `payments`, `payment_events`, `refunds`, `coupons`, `coupon_redemptions`, `invoices`, `referrals`); 5 gói, 13 quyền lợi trong `seed.sql` (8 của G0 và `dictation_links`, `subtitle_fetches`, `transcribe_daily`, `writing_daily`, `speaking_daily` của G5); `App\Support\QuyenLoi::so` (quyền lợi dạng số, có công tắc); `HanMucAi`, `HanMucPhatAm` đã theo gói; mọi chức năng đếm lượt của G5 đã chặn ở máy chủ theo `QuyenLoi::so` (cổng G5 có `QuyenLoiG5Test`); nền AI của G5 (`TranAi`, `CaiDatAi`, `ThongKeAi::theoThang`, `app:chi-phi-ai`).

Số khai sẵn trong `seed.sql`, G4 đặt lại theo báo cáo G5 (Free / Premium / trọn đời): lượt AI mỗi ngày 3 / 50 / 0; chấm phát âm 2 / 20 / 0; chấm bài viết 1 / 10 / 0; chấm bài nói 1 / 10 / 0; AI chép lời thoại 1 / 5 / 0; tải subtitle 2 / 10 / 10; đường dẫn nghe riêng 3 / không giới hạn; bộ thẻ tự tạo 1 / không giới hạn; đề luyện 1 / không giới hạn; cấp độ A1 / A1 đến B2; chế độ học 4 / 7; học offline không / có.

SePay (đọc 04/12/2026, **kiểm lại khi soạn tuần 3**): webhook gửi JSON 12 trường (`id`, `gateway`, `transactionDate`, `accountNumber`, `subAccount`, `code`, `content`, `transferType`, `description`, `transferAmount`, `accumulated`, `referenceCode`); `id` không đổi giữa các lần gửi lại, dùng làm khoá chống trùng; phải trả HTTP 200 hoặc 201 với thân `{"success": true}` trong 30 giây; xác thực nên dùng HMAC-SHA256: đầu `X-SePay-Signature: sha256=<hex>` và `X-SePay-Timestamp`, chuỗi ký là `<timestamp>.<thân thô>`, mẫu của họ từ chối khi lệch quá 300 giây; `code` là mã thanh toán SePay tách từ nội dung chuyển khoản theo tiền tố đặt trong bảng điều khiển, `null` khi không khớp. Nguồn: https://developer.sepay.vn/en/sepay-webhooks/tich-hop-webhook, https://developer.sepay.vn/en/sepay-webhooks/xac-thuc. Có chế độ thử (Test mode) để diễn tập.

Quyết định chờ người dùng (đề xuất mặc định trong tài liệu G4):

1. Giá ba gói (sau báo cáo G5).
2. Người Free còn ôn thẻ đã học ở cấp bị khoá hay không (đề xuất: có). Cần trước tuần 1.
3. Hạn mức AI của từng gói cho 5 quyền lợi AI (sau báo cáo G5). Cần trước tuần 2.
4. Ngày tắt công tắc và ưu đãi cho người beta.
5. Tài khoản ngân hàng nhận tiền và tài khoản SePay. Cần trước tuần 3.
6. Chính sách hoàn tiền. Cần trước tuần 4.
7. Hình thức kinh doanh và thuế (hỏi kế toán).
8. Repo công khai hay riêng tư.
9. Gói máy chủ và tên miền riêng.
10. **Mới:** nội dung bốn kỹ năng nào thuộc gói Free (đề xuất: mọi bài cấp A1, và một bài mẫu mỗi kỹ năng ở mỗi cấp cao hơn; lộ trình: xem được cả bản đồ, mở được module A1). Cần trước tuần 1.
11. **Mới:** Azure giữ gói miễn phí (18.000 giây mỗi tháng cho cả hệ thống, khoảng 300 bài nói) hay chuyển gói trả tiền trước ngày mở bán. Cần trước tuần 2.
12. **Mới:** làm lại giao diện trước hay sau G4. Nếu làm trước thì phải xong trước tuần 2 (tuần 2 thêm dấu khoá và màn mời nâng cấp vào hầu hết các màn); tuần 1, 3, 4 gần như không đụng giao diện người học.
