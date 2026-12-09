<?php

use Illuminate\Routing\Route as RouteDinhTuyen;
use Illuminate\Support\Facades\Route;

// Cổng beta, rà soát 1.10: mọi route api/v1/* có lớp đăng nhập (hoặc khách xem thử) và giới hạn tần suất.
// Route công khai (không cần đăng nhập) phải ghi rõ ở đây kèm lý do.

const API_CONG_KHAI = [
    // 'GET api/v1/vi-du' => 'lý do',
    'POST api/webhook/sepay' => 'G4 tuần 3: SePay gọi từ máy chủ của họ; xác thực bằng chữ ký HMAC-SHA256 (SePayWebhookTest)',
];

/** @return list<RouteDinhTuyen> */
function routeApi(): array
{
    return array_values(array_filter(Route::getRoutes()->getRoutes(), fn (RouteDinhTuyen $r) => str_starts_with($r->uri(), 'api/')));
}

function tenRoute(RouteDinhTuyen $r): string
{
    return $r->methods()[0].' '.$r->uri();
}

it('có route api để kiểm (danh sách không rỗng do đọc sai)', function () {
    expect(count(routeApi()))->toBeGreaterThan(40);
});

it('mọi route api/v1 có đăng nhập sanctum, khách xem thử và giới hạn tần suất, trừ danh sách công khai', function () {
    $thieu = [];

    foreach (routeApi() as $r) {
        $ten = tenRoute($r);
        $lop = implode(' ', Route::gatherRouteMiddleware($r));
        $coGioiHan = str_contains($lop, 'ThrottleRequests');
        $coDangNhap = str_contains($lop, 'Authenticate:sanctum') && str_contains($lop, 'KhachXemThu');

        if (! $coGioiHan || (! $coDangNhap && ! array_key_exists($ten, API_CONG_KHAI))) {
            $thieu[] = $ten.($coGioiHan ? '' : ' (thiếu giới hạn)').($coDangNhap ? '' : ' (thiếu đăng nhập)');
        }
    }

    expect($thieu)->toBe([]);
});

it('route công khai ghi trong danh sách phải còn tồn tại (danh sách không cũ)', function () {
    $co = array_map(tenRoute(...), routeApi());

    foreach (array_keys(API_CONG_KHAI) as $ten) {
        expect($co)->toContain($ten);
    }
});

it('gọi thật: chưa đăng nhập thì 401 ở một route đọc và một route ghi', function () {
    config(['app.xem_thu' => false]);
    $this->seed();

    $this->getJson('/api/v1/toi')->assertUnauthorized();
    $this->postJson('/api/v1/lien-he', [])->assertUnauthorized();
});
