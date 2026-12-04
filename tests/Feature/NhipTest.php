<?php

use App\Jobs\GhiNhip;
use Illuminate\Support\Facades\Cache;

// Cổng beta, mục tự kiểm 5: /up/nhip cho giám sát từ ngoài.

function ghiNhip(int $soPhut): void
{
    $now = now()->getTimestamp();
    for ($i = 0; $i < $soPhut; $i++) {
        Cache::put(GhiNhip::key($now - $i * 60), $now, now()->addDay());
    }
}

it('đủ 8 nhịp trong 10 phút: 200 {"ok":true}, không lộ gì khác, không lưu cache', function () {
    ghiNhip(8);
    $r = $this->getJson('/up/nhip')->assertOk()->assertExactJson(['ok' => true]);
    expect((string) $r->headers->get('Cache-Control'))->toContain('no-store');
});

it('thiếu nhịp (7 phút) hoặc không có nhịp nào: 503 {"ok":false}', function (int $so) {
    ghiNhip($so);
    $this->getJson('/up/nhip')->assertStatus(503)->assertExactJson(['ok' => false]);
})->with([7, 0]);

it('không cần đăng nhập, kể cả khi đăng nhập của website đang bật; lần 31 trong một phút bị chặn', function () {
    config(['app.xem_thu' => false]);
    ghiNhip(10);
    for ($i = 0; $i < 30; $i++) {
        $this->getJson('/up/nhip')->assertOk();
    }
    $this->getJson('/up/nhip')->assertStatus(429);
});

it('app:kiem-nhip vẫn đếm như cũ', function () {
    ghiNhip(9);
    $this->artisan('app:kiem-nhip')->assertSuccessful()->expectsOutputToContain('9/10');
});
