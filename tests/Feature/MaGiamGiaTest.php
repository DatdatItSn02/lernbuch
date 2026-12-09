<?php

use App\Models\Coupon;
use App\Models\Order;
use App\Models\Plan;
use App\Models\User;
use App\Support\ThanhToan\MaGiamGia;
use Illuminate\Support\Facades\DB;

// G4 tuần 4 (docs/viec-g4-tuan-4.md 1.3, mục tự kiểm 1, 2): mã giảm giá.

beforeEach(function () {
    $this->seed();
    batBan();
    $this->goi = Plan::query()->where('code', 'premium_1m')->firstOrFail();
});

it('giam: phần trăm làm tròn xuống, số tiền không quá giá', function () {
    expect(MaGiamGia::giam(taoMa(['value' => 15]), 99999))->toBe(14999)
        ->and(MaGiamGia::giam(taoMa(['code' => 'BOT20K', 'kind' => 'fixed', 'value' => 20000]), 99000))->toBe(20000)
        ->and(MaGiamGia::giam(Coupon::query()->where('code', 'BOT20K')->firstOrFail(), 5000))->toBe(5000);
});

it('tim: nhận viết thường, có dấu cách; mã days, tắt, đã xoá, sai khuôn thì null', function () {
    taoMa();
    expect(MaGiamGia::tim(' thu 10 ')?->code)->toBe('THU10');

    taoMa(['code' => 'NGAY7', 'kind' => 'days', 'value' => 7]);
    taoMa(['code' => 'TAT', 'is_active' => false]);
    taoMa(['code' => 'DAXOA'])->delete();
    expect([MaGiamGia::tim('NGAY7'), MaGiamGia::tim('tat'), MaGiamGia::tim('DAXOA'), MaGiamGia::tim('A!'), MaGiamGia::tim('x')])->toBe([null, null, null, null, null]);
});

it('kiem: đúng từng mã lỗi theo thứ tự', function () {
    $u = User::factory()->create();
    $bay = time();
    $khac = Plan::query()->where('code', 'premium_12m')->firstOrFail();

    expect(MaGiamGia::kiem(taoMa(), $u, $this->goi, $bay))->toBeNull()
        ->and(MaGiamGia::kiem(taoMa(['code' => 'HET', 'ends_at' => $bay - 1]), $u, $this->goi, $bay))->toBe('ma_het_han')
        ->and(MaGiamGia::kiem(taoMa(['code' => 'CHUA', 'starts_at' => $bay + 60]), $u, $this->goi, $bay))->toBe('ma_het_han')
        ->and(MaGiamGia::kiem(taoMa(['code' => 'SAIGOI', 'plan_ids' => [$khac->id]]), $u, $this->goi, $bay))->toBe('ma_khong_ap_goi')
        ->and(MaGiamGia::kiem(taoMa(['code' => 'DUNGGOI', 'plan_ids' => [$this->goi->id]]), $u, $this->goi, $bay))->toBeNull();

    $tong = taoMa(['code' => 'TONG1', 'max_redemptions' => 1]);
    $tong->forceFill(['redeemed_count' => 1])->save();
    expect(MaGiamGia::kiem($tong, $u, $this->goi, $bay))->toBe('ma_het_luot');

    $moiNguoi = taoMa(['code' => 'MOT', 'per_user_limit' => 1]);
    DB::table('coupon_redemptions')->insert(['coupon_id' => $moiNguoi->id, 'user_id' => $u->id, 'order_id' => null, 'created_at' => $bay]);
    expect(MaGiamGia::kiem($moiNguoi, $u, $this->goi, $bay))->toBe('ma_het_luot')
        ->and(MaGiamGia::kiem(taoMa(['code' => 'LON', 'kind' => 'fixed', 'value' => 90000]), $u, $this->goi, $bay))->toBe('ma_qua_lon');
});

it('trả đủ qua webhook: đúng một lượt dùng; gửi lại không đếm thêm; tạo đơn mà chưa trả thì không đếm', function () {
    $ma = taoMa();
    $u = User::factory()->create();

    $this->actingAs(User::factory()->create())->postJson('/api/v1/don', ['plan' => 'premium_1m', 'coupon' => 'THU10'])->assertCreated();
    expect($ma->fresh()->redeemed_count)->toBe(0);

    $d = donDaTraQuaWebhook($u, ['coupon' => 'thu10']);
    expect([$d->status, $d->total, $d->discount])->toBe(['paid', 89100, 9900])
        ->and(DB::table('coupon_redemptions')->where('order_id', $d->id)->count())->toBe(1)
        ->and($ma->fresh()->redeemed_count)->toBe(1);

    $p = DB::table('payments')->where('order_id', $d->id)->first();
    goiSePay(thanSePay((int) $p->gateway_txn_id, 89100, $d->code))->assertOk();
    expect($ma->fresh()->redeemed_count)->toBe(1)->and(Order::query()->find($d->id)?->status)->toBe('paid');
});
