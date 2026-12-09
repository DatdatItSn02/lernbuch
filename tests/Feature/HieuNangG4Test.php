<?php

use App\Models\User;
use App\Support\ThanhToan\DoanhThu;
use Carbon\CarbonImmutable;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;

// Cổng mở bán (docs/viec-cong-mo-ban.md 1.8): đường bán hàng với 10.000 đơn và 10.000 giao dịch. Mục tiêu: p95 dưới 200 ms,
// số truy vấn không tăng theo số đơn. Chạy cùng nhóm hiệu năng: php artisan test --group=hieu-nang

const G4_SO_DON = 10_000;

/** 10.000 đơn đã trả (rải trong tháng 12/2026) và 10.000 giao dịch khớp, của 20 người khác. */
function dungDonG4(): void
{
    $plan = (int) DB::table('plans')->where('code', 'premium_1m')->value('id');
    $nguoi = User::factory()->count(20)->create()->pluck('id')->all();
    $goc = CarbonImmutable::parse('2026-12-01 00:00:00', 'Asia/Ho_Chi_Minh')->getTimestamp();

    for ($lo = 0; $lo < G4_SO_DON / 1000; $lo++) {
        $don = [];
        for ($j = 0; $j < 1000; $j++) {
            $i = $lo * 1000 + $j;
            $luc = $goc + $i * 200;
            $don[] = ['public_id' => (string) Str::ulid(), 'code' => sprintf('LB9%09d', $i), 'user_id' => $nguoi[$i % 20], 'plan_id' => $plan,
                'subtotal' => 99000, 'total' => 99000, 'status' => 'paid', 'payment_method' => 'bank_qr', 'paid_at' => $luc, 'expires_at' => $luc + 3600,
                'created_at' => $luc, 'updated_at' => $luc];
        }
        DB::table('orders')->insert($don);
    }

    DB::table('orders')->where('code', 'like', 'LB9%')->orderBy('id')->select(['id', 'paid_at'])->chunk(1000, function ($ds): void {
        DB::table('payments')->insert($ds->map(fn ($d) => ['order_id' => $d->id, 'gateway' => 'sepay', 'gateway_txn_id' => 'hn-'.$d->id, 'amount' => 99000,
            'status' => 'succeeded', 'paid_at' => $d->paid_at, 'created_at' => $d->paid_at, 'updated_at' => $d->paid_at])->all());
    });
}

/** Số truy vấn của một lần gọi. */
function demTruyVan(callable $goi): int
{
    DB::flushQueryLog();
    DB::enableQueryLog();
    $goi();
    $so = count(DB::getQueryLog());
    DB::disableQueryLog();

    return $so;
}

it('cổng mở bán: 10.000 đơn: GET goi, POST don, webhook khớp đơn, doanh thu tháng p95 dưới 200 ms; số truy vấn không tăng theo số đơn', function () {
    $this->seed();
    $this->travelTo(CarbonImmutable::parse('2026-12-20 09:00:00', 'Asia/Ho_Chi_Minh'));
    config(['app.api_moi_phut' => 100_000]);
    $this->withoutMiddleware(ThrottleRequests::class);
    batBan();
    Notification::fake();
    $u = User::factory()->create();

    // Đơn chờ cho từng lần gọi webhook (3 lần khởi động + 20 lần đo), mỗi đơn một người
    $taoCho = fn () => collect(range(0, 22))->map(function () {
        $id = test()->actingAs(User::factory()->create())->postJson('/api/v1/don', ['plan' => 'premium_1m'])->assertSuccessful()->json('data.id');

        return DB::table('orders')->where('public_id', $id)->first(['code', 'total']);
    })->values()->all();
    $webhook = fn (array $cho, int $goc) => fn (int $i) => goiSePay(thanSePay($goc + $i + 3, (int) $cho[$i + 3]->total, 'CK '.$cho[$i + 3]->code,
        ['transactionDate' => now()->setTimezone('Asia/Ho_Chi_Minh')->format('Y-m-d H:i:s')]))->assertOk();

    // Số truy vấn khi gần như chưa có đơn
    $choIt = $taoCho();
    $this->actingAs($u);
    $it = [
        'GET goi' => demTruyVan(fn () => $this->getJson('/api/v1/goi')->assertOk()),
        'POST don' => demTruyVan(fn () => $this->postJson('/api/v1/don', ['plan' => 'premium_1m'])->assertSuccessful()),
        'webhook' => demTruyVan(fn () => $webhook($choIt, 500_000)(0)),
        'DoanhThu::thang' => demTruyVan(fn () => DoanhThu::thang('2026-12')),
    ];

    dungDonG4();
    $cho = $taoCho();
    $this->actingAs($u);
    $nhieu = [
        'GET goi' => demTruyVan(fn () => $this->getJson('/api/v1/goi')->assertOk()),
        'POST don' => demTruyVan(fn () => $this->postJson('/api/v1/don', ['plan' => 'premium_1m'])->assertSuccessful()),
        'webhook' => demTruyVan(fn () => $webhook($cho, 600_000)(-3)),
        'DoanhThu::thang' => demTruyVan(fn () => DoanhThu::thang('2026-12')),
    ];
    $cho = $taoCho();
    $this->actingAs($u);

    $ketQua = [
        'GET goi' => doThoiGian(fn () => $this->getJson('/api/v1/goi')->assertOk()),
        'POST don (đơn chờ có sẵn)' => doThoiGian(fn () => $this->postJson('/api/v1/don', ['plan' => 'premium_1m'])->assertSuccessful()),
        'webhook khớp đơn' => doThoiGian($webhook($cho, 700_000)),
        'DoanhThu::thang' => doThoiGian(fn () => DoanhThu::thang('2026-12')),
    ];

    $bang = collect($ketQua)->map(fn (array $t, string $api) => sprintf('  %s p50 %6.1f ms   p95 %6.1f ms   max %6.1f ms', mb_str_pad($api, 30), $t['p50'], $t['p95'], $t['max']))->implode("\n");
    fwrite(STDERR, "\nHiệu năng G4 (".G4_SO_DON.' đơn, '.G4_SO_DON." giao dịch):\n{$bang}\nSố truy vấn ít đơn / nhiều đơn: ".json_encode([$it, $nhieu])."\n");

    expect(DB::table('orders')->where('status', 'paid')->count())->toBeGreaterThan(G4_SO_DON)
        ->and(DoanhThu::thang('2026-12'))->toBeArray();

    foreach ($it as $ten => $so) {
        expect($nhieu[$ten])->toBeLessThanOrEqual($so + 2, "{$ten}: {$so} truy vấn lúc ít đơn, {$nhieu[$ten]} lúc nhiều đơn");
    }

    foreach ($ketQua as $api => $t) {
        expect($t['p95'])->toBeLessThan(200.0, "{$api}: p95 {$t['p95']} ms");
    }
})->group('hieu-nang');
