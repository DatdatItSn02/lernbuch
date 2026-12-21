<?php

use App\Support\ThanhToan\VietQr;

// Giao diện L, đợt 17b: mỗi ngân hàng nhận chuyển khoản có logo ngang và biểu tượng tròn (public/anh/ngan-hang/).

it('mỗi BIN của NGAN_HANG có <BIN>.png và <BIN>-tron.png là ảnh PNG đọc được', function () {
    foreach (array_keys(VietQr::NGAN_HANG) as $bin) {
        foreach (["{$bin}.png", "{$bin}-tron.png"] as $ten) {
            $anh = @getimagesize(public_path("anh/ngan-hang/{$ten}"));
            expect($anh)->not->toBeFalse("thiếu hoặc hỏng {$ten}")->and($anh[2] ?? null)->toBe(IMAGETYPE_PNG);
        }
    }
});

it('lỗi: thư mục không có PNG nào ngoài các BIN đang dùng', function () {
    $can = [];
    foreach (array_keys(VietQr::NGAN_HANG) as $bin) {
        $can[] = "{$bin}.png";
        $can[] = "{$bin}-tron.png";
    }
    $co = array_map('basename', glob(public_path('anh/ngan-hang/*.png')) ?: []);
    expect(array_values(array_diff($co, $can)))->toBe([]);
});
