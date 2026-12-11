<?php

// Ảnh mỗi ngày (giao diện L, đợt 3): trần kho file, cỡ ảnh, lịch.
return [
    // Tổng dung lượng các file ảnh (MB); máy chủ alwaysdata Free có 1 GB cho mọi thứ
    'tran_mb' => 200,
    // Một file tải lên, tính bằng KB
    'file_toi_da_kb' => 3072,
    // Ảnh hẹp hơn chỉ lưu được ở trạng thái nháp
    'rong_toi_thieu' => 1600,
    // Ba cỡ (bề rộng) tạo khi có GD, lớn tới nhỏ
    'co' => [1920, 960, 480],
    'tu_toi_da' => 3,
    // Không bốc lại ảnh đã hiện trong ngần này ngày (trước và sau)
    'tranh_lap' => 30,
    // Lịch xếp sẵn bao nhiêu ngày tới
    'xep_truoc' => 14,
    // Múi giờ của khách và trang quản trị
    'mui_gio_khach' => 'Asia/Ho_Chi_Minh',
];
