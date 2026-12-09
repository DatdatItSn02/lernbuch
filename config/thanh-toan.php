<?php

// G4 tuần 3: thanh toán chuyển khoản qua SePay. Khoá webhook là GitHub Secret, deploy điền vào .env; trống là chưa đặt.
// Khoá Test (Test mode của SePay) chỉ có hiệu lực khi trạng thái bán là "Chỉ người mua thử".
return [
    'sepay' => [
        'secret' => env('SEPAY_WEBHOOK_SECRET'),
        'secret_test' => env('SEPAY_WEBHOOK_SECRET_TEST'),
    ],
];
