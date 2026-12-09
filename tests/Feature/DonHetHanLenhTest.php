<?php

use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Str;

// G4 tuần 3 (mục tự kiểm 4): app:don-het-han chỉ đổi đơn chờ đã quá hạn giữ; có trong lịch.

beforeEach(function () {
    $this->seed();
});

it('chỉ đơn pending quá hạn thành expired', function () {
    $u = User::factory()->create();
    $tao = fn (string $ma, string $tt, int $han) => Order::query()->forceCreate([
        'public_id' => (string) Str::ulid(), 'code' => $ma, 'user_id' => $u->id, 'plan_id' => 2, 'subtotal' => 1, 'total' => 1,
        'status' => $tt, 'expires_at' => time() + $han,
    ]);
    $qua = $tao('LB2612090001', 'pending', -10);
    $con = $tao('LB2612090002', 'pending', 3600);
    $tra = $tao('LB2612090003', 'paid', -10);

    $this->artisan('app:don-het-han')->expectsOutputToContain('Đã đổi 1 đơn')->assertSuccessful();

    expect([$qua->fresh()->status, $con->fresh()->status, $tra->fresh()->status])->toBe(['expired', 'pending', 'paid']);
});

it('lệnh có trong lịch', function () {
    $this->artisan('schedule:list')->assertSuccessful()->expectsOutputToContain('app:don-het-han');
});
