<?php

// Nghe chép chính tả (G5 tuần 3, tuần 4)
return [
    // Tổng dung lượng file audio của bài nghe (MB) trên đĩa 1 GB của gói Free
    'tong_mb' => (int) env('NGHE_TONG_MB', 200),

    // Phụ đề có sẵn của video YouTube (G5 tuần 4). bo = fake: nguồn giả (test, máy dev); trống: Supadata nếu có khoá.
    // luot_thang: trang dừng gọi Supadata khi đã tốn chừng này lượt trong tháng (gói Free của Supadata có 100).
    'phu_de' => [
        'bo' => env('SUB_DRIVER'),
        'khoa' => env('SUPADATA_API_KEY'),
        'goc' => env('SUPADATA_BASE_URL', 'https://api.supadata.ai/v1'),
        'cho_giay' => 10,
        'luot_thang' => (int) env('SUPADATA_LUOT_THANG', 90),
    ],

    // AI chép lời thoại ngay trong yêu cầu, không chờ lệnh nền (chỉ test trình duyệt với AI giả; không bao giờ ở production)
    'chep_ngay' => (bool) env('CHEP_NGAY', false),
];
