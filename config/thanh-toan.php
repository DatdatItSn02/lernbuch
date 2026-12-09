<?php

// G4 tuần 3: thanh toán chuyển khoản qua SePay. Khoá webhook là GitHub Secret, deploy điền vào .env; trống là chưa đặt.
// Khoá Test (Test mode của SePay) chỉ có hiệu lực khi trạng thái bán là "Chỉ người mua thử".
return [
    'sepay' => [
        'secret' => env('SEPAY_WEBHOOK_SECRET'),
        'secret_test' => env('SEPAY_WEBHOOK_SECRET_TEST'),
        // Cổng mở bán: token API của SePay cho đối soát (app:doi-soat-sepay); trống là chưa đặt
        'api_token' => env('SEPAY_API_TOKEN'),
    ],

    // Số ngày được yêu cầu hoàn tiền kể từ ngày thanh toán (in trong Điều khoản, trang Bảng giá, trang xem đơn của quản trị)
    'hoan_ngay' => 7,
];
