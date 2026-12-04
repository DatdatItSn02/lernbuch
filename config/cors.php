<?php

// CORS: app học gọi API cùng tên miền nên không cần mở cho nơi khác. Mặc định của Laravel trả
// Access-Control-Allow-Origin: * (ZAP chấm Medium 10098, 40040); ở đây chỉ nhận đúng APP_URL.
return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => [rtrim((string) env('APP_URL', 'http://localhost'), '/')],
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => false,
];
