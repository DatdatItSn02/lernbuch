<?php

// Phần học (G3 tuần 7). HUY_HIEU=false: tắt việc xét huy hiệu (test PHP chạy tắt để các phép so xu cũ không đổi).

return [
    'huy_hieu' => (bool) env('HUY_HIEU', true),
];
