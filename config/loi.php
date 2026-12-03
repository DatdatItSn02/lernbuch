<?php

// Sổ lỗi (G3 tuần 9): ghi lỗi máy chủ, lệnh và app vào bảng error_events. phpunit.xml tắt; test của Sổ lỗi tự bật.
return [
    'ghi' => (bool) env('SO_LOI', true),

    // Tối đa số lần ghi mỗi phút (cả web); quá thì bỏ qua lần đó (một lỗi lặp không làm chậm cả web)
    'moi_phut' => 60,

    // Xoá dòng không gặp lại quá chừng này ngày (lệnh app:so-loi)
    'giu_ngay' => 90,
];
