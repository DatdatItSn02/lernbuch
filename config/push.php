<?php

// Web push nhắc học (G3 tuần 7). Máy chủ chỉ gửi tới dịch vụ push của các trình duyệt lớn; khoá VAPID tự sinh (App\Support\Push\KhoaPush).

return [
    // Host được nhận: đúng tên, hoặc đuôi bắt đầu bằng dấu chấm
    'dich_vu' => ['fcm.googleapis.com', '.push.services.mozilla.com', '.notify.windows.com', '.push.apple.com'],
    'lien_he' => env('PUSH_LIEN_HE', 'mailto:'.env('MAIL_FROM_ADDRESS', 'hello@example.com')),
];
