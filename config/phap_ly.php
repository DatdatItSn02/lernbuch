<?php

// Điều khoản, quyền riêng tư, xoá tài khoản (G3 tuần 8)
return [
    // Đổi chuỗi này thì mọi người học được hỏi đồng ý lại một lần (dải ở Hôm nay)
    'phien_ban' => '2026-12-10',

    // Hỏi người cũ đồng ý (khoá legal của GET /toi). phpunit.xml tắt để test cũ không đổi; test của tuần 8 tự bật
    'hoi' => (bool) env('PHAP_LY_HOI', true),

    // Hai trang còn dòng "Bản nháp" tới khi người dùng đọc xong
    'nhap' => (bool) env('PHAP_LY_NHAP', true),

    // Số ngày chờ trước khi xoá hẳn tài khoản; trong thời gian này huỷ được bằng đường dẫn trong thư
    'cho_xoa_ngay' => 7,

    'lien_he' => env('MAIL_FROM_ADDRESS', 'hello@example.com'),
];
