<?php

// Chữ trong thư gửi người học. Khoá riêng của Lernbuch để không phụ thuộc chữ tiếng Anh của Laravel (đổi theo phiên bản).
// Thêm ngôn ngữ giao diện mới: chép file này sang lang/<mã>/thu.php rồi dịch.

return [
    'xac_minh' => [
        'tieu_de' => 'Xác minh email Lernbuch',
        'loi_dau' => 'Bấm nút dưới đây để xác minh email và bắt đầu học.',
        'nut' => 'Xác minh email',
        'het_han' => 'Link này hết hạn sau :phut phút.',
        'loi_cuoi' => 'Nếu bạn không tạo tài khoản Lernbuch, cứ bỏ qua thư này.',
    ],
    'dat_lai' => [
        'tieu_de' => 'Đặt lại mật khẩu Lernbuch',
        'loi_dau' => 'Có người vừa yêu cầu đặt lại mật khẩu cho tài khoản Lernbuch của bạn.',
        'nut' => 'Đặt lại mật khẩu',
        'het_han' => 'Link này hết hạn sau :phut phút.',
        'loi_cuoi' => 'Nếu không phải bạn yêu cầu, cứ bỏ qua thư này; mật khẩu vẫn như cũ.',
    ],
    'ho_tro' => [
        'tieu_de' => 'Lernbuch trả lời yêu cầu: :chu_de',
        'loi_dau' => 'Lernbuch đã trả lời yêu cầu bạn gửi ở trang Liên hệ:',
        'nut' => 'Xem trong Lernbuch',
        'loi_cuoi' => 'Bạn trả lời tiếp ngay trong trang Liên hệ của app, không trả lời thư này.',
    ],
    'nhac_hoc' => [
        'tieu_de' => 'Đến giờ học tiếng Đức',
        'giu_chuoi' => 'Học hôm nay để giữ chuỗi :n ngày.',
        'den_han' => 'Có :n thẻ đang chờ ôn.',
        'tu_moi' => 'Dành vài phút cho từ mới hôm nay nhé.',
        'nut' => 'Học ngay',
        'loi_cuoi' => 'Bạn nhận thư này vì đã bật nhắc học qua email trong Cài đặt của Lernbuch.',
        'tat' => 'Tắt nhắc học qua email: :link',
        'trang_hoi' => 'Tắt nhắc học qua email cho :email?',
        'trang_nut' => 'Tắt nhắc học qua email',
        'trang_xong' => 'Đã tắt. Bạn bật lại được trong Cài đặt của app.',
    ],
    'loi_moi' => [
        'tieu_de' => 'Lernbuch: :n lỗi mới',
        'mo_dau' => 'Từ lần báo trước có :n loại lỗi mới hoặc quay lại.',
        'nut' => 'Mở Sổ lỗi',
    ],
    'xoa_tai_khoan' => [
        'tieu_de' => 'Lernbuch sẽ xoá tài khoản của bạn ngày :ngay',
        'than' => 'Chúng tôi đã nhận yêu cầu xoá tài khoản :email. Ngày :ngay, tiến độ học và mọi dữ liệu học của bạn sẽ bị xoá hẳn. Nếu không phải bạn yêu cầu, hoặc bạn đổi ý, bấm nút dưới đây.',
        'nut' => 'Giữ tài khoản',
        'trang_tieu_de' => 'Giữ tài khoản',
        'trang_hoi' => 'Giữ tài khoản :email?',
        'trang_xong' => 'Đã giữ tài khoản. Bạn đăng nhập lại như bình thường.',
        'trang_khong_con' => 'Không còn yêu cầu xoá nào cho tài khoản này.',
        'trang_dang_nhap' => 'Đăng nhập',
    ],
    'don' => [
        'tieu_de' => 'Lernbuch đã nhận thanh toán đơn :ma',
        'loi_dau' => 'Cảm ơn bạn. Gói :goi đã được mở.',
        'so_tien' => 'Số tiền: :tien đ',
        'luc' => 'Thanh toán lúc: :luc',
        'han' => 'Dùng tới: :han',
        'tron_doi' => 'Thời hạn: trọn đời',
        'nut' => 'Xem biên nhận',
        'nguoi_ban' => 'Người bán: :ten, :dia_chi',
        'mst' => 'Mã số thuế: :so',
        'loi_cuoi' => 'Đây là biên nhận thanh toán, chưa phải hoá đơn. Cần giúp thì nhắn ở trang Liên hệ trong app.',
    ],
    'goi_sap_het' => [
        'tieu_de_7' => 'Gói :goi của bạn còn 7 ngày',
        'tieu_de_1' => 'Gói :goi của bạn hết hạn ngày mai',
        'loi_dau' => 'Gói dùng tới :han. Gia hạn trước lúc đó thì thời gian mới được cộng nối tiếp, không mất ngày nào.',
        'nut' => 'Xem gói',
        'loi_cuoi' => 'Không gia hạn thì tài khoản về gói Free; tiến độ học vẫn giữ nguyên.',
    ],
    'goi_het' => [
        'tieu_de' => 'Gói :goi của bạn đã hết hạn',
        'loi_dau' => 'Tài khoản đã về gói Free. Tiến độ học vẫn giữ nguyên.',
        'nut' => 'Xem gói',
    ],
    'sap_mo_ban' => [
        'tieu_de' => 'Lernbuch: thay đổi từ ngày :ngay',
        'loi_dau' => 'Cảm ơn bạn đã dùng Lernbuch trong thời gian thử nghiệm. Từ ngày :ngay, một số bài và chức năng sẽ thuộc gói Premium.',
        'giu' => 'Gói Free vẫn miễn phí. Thẻ bạn đã học vẫn ôn được, tiến độ giữ nguyên.',
        'nut' => 'Xem bảng giá',
        'loi_cuoi' => 'Điều khoản có thêm phần mua gói và hoàn tiền; app sẽ mời bạn đọc và đồng ý.',
    ],
];
