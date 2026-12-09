<?php

use App\Models\Order;
use App\Models\Plan;
use App\Models\User;
use App\Support\Goi\Goi;
use App\Support\ThanhToan\KichHoat;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// G4 tuần 3 (docs/viec-g4-tuan-3.md 1.5, mục tự kiểm 8): mở gói từ đơn đã trả, cộng dồn hạn.

beforeEach(function () {
    $this->seed();
});

function donDaTra(User $u, string $ma = 'premium_1m'): Order
{
    return Order::query()->forceCreate([
        'public_id' => (string) Str::ulid(), 'code' => 'LB'.random_int(1000000000, 9999999999), 'user_id' => $u->id,
        'plan_id' => (int) DB::table('plans')->where('code', $ma)->value('id'), 'subtotal' => 99000, 'total' => 99000, 'status' => 'paid',
        'paid_at' => time(), 'expires_at' => time() + 3600,
    ]);
}

it('1 tháng từ 09/12 03:00 UTC hết 09/01; mua tiếp thì 09/02; một đơn chỉ một dòng', function () {
    $this->travelTo(CarbonImmutable::parse('2026-12-09 03:00:00', 'UTC'));
    $u = User::factory()->create();
    $d = donDaTra($u);

    $s = KichHoat::tuDon($d);
    expect($s->ends_at)->toBe(CarbonImmutable::parse('2027-01-09 03:00:00', 'UTC')->getTimestamp())
        ->and([$s->source, $s->order_id, $s->status])->toBe(['order', $d->id, 'active'])
        ->and(KichHoat::tuDon($d)->id)->toBe($s->id)
        ->and(DB::table('subscriptions')->where('order_id', $d->id)->count())->toBe(1);

    expect(KichHoat::tuDon(donDaTra($u))->ends_at)->toBe(CarbonImmutable::parse('2027-02-09 03:00:00', 'UTC')->getTimestamp());
});

it('31/01 thêm 1 tháng là 28/02; 12 tháng; trọn đời null', function () {
    $tu = CarbonImmutable::parse('2027-01-31 05:00:00', 'UTC')->getTimestamp();
    $goi = fn (string $ma) => Plan::query()->where('code', $ma)->firstOrFail();

    expect(KichHoat::han($goi('premium_1m'), $tu))->toBe(CarbonImmutable::parse('2027-02-28 05:00:00', 'UTC')->getTimestamp())
        ->and(KichHoat::han($goi('premium_12m'), $tu))->toBe(CarbonImmutable::parse('2028-01-31 05:00:00', 'UTC')->getTimestamp())
        ->and(KichHoat::han($goi('lifetime'), $tu))->toBeNull();
});

it('đã có gói cấp tay còn 10 ngày thì hạn mới tính từ hạn đó', function () {
    $u = User::factory()->create();
    $cu = capGoi($u, 'premium_1m', 10);
    $han = (int) DB::table('subscriptions')->where('id', $cu)->value('ends_at');

    $s = KichHoat::tuDon(donDaTra($u));
    expect($s->ends_at)->toBe(CarbonImmutable::createFromTimestampUTC($han)->addMonthsNoOverflow(1)->getTimestamp());
});

it('sau khi trả, gói của người học là bậc 2 (công tắc tắt)', function () {
    $u = nguoiFree();
    expect(Goi::cua($u)['tier'])->toBe(1);
    KichHoat::tuDon(donDaTra($u));
    expect(Goi::cua($u)['tier'])->toBe(2);
    $this->actingAs($u)->getJson('/api/v1/toi')->assertOk()->assertJsonPath('data.plan.tier', 2);
});
