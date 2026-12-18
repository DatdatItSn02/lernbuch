<?php

use App\Support\CongKhai\ChuNguPhap;

// Đức–Anh đợt 1b (docs/viec-de-en-dot-1b.md mục 6): trang công khai chọn tiếng của câu ví dụ khi bài chỉ có tiếng Anh.

it('chỉ có tiếng Anh: trang tiếng Việt hiện tiếng Anh; có cả hai thì theo tiếng trang; rỗng thì null', function () {
    expect(ChuNguPhap::chonTieng(['en' => 'Hello.'], 'vi'))->toBe(['lang' => 'en', 'text' => 'Hello.'])
        ->and(ChuNguPhap::chonTieng(['vi' => 'Xin chào.', 'en' => 'Hello.'], 'vi'))->toBe(['lang' => 'vi', 'text' => 'Xin chào.'])
        ->and(ChuNguPhap::chonTieng(['vi' => 'Xin chào.', 'en' => 'Hello.'], 'en'))->toBe(['lang' => 'en', 'text' => 'Hello.'])
        ->and(ChuNguPhap::chonTieng(['en' => ''], 'vi'))->toBeNull();
});
