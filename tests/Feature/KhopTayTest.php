<?php

use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Notifications\DonDaThanhToan;
use App\Support\ThanhToan\KhopTay;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

// G4 tuần 4 (docs/viec-g4-tuan-4.md 1.6, mục tự kiểm 5): khớp tay, ghi tay, bỏ qua, huỷ đơn.

beforeEach(function () {
    $this->seed();
    batBan();
    Notification::fake();
    $this->nv = nhanVien('accountant');
    $this->actingAs($this->nv, 'web');
    $this->u = User::factory()->create();
    $this->don = Order::query()->where('public_id', $this->actingAs($this->u)->postJson('/api/v1/don', ['plan' => 'premium_1m'])->json('data.id'))->firstOrFail();
    $this->actingAs($this->nv, 'web');
});

function tienChuaKhop(int $id, int $tien, string $noiDung = 'chuyen tien'): Payment
{
    goiSePay(thanSePay($id, $tien, $noiDung))->assertOk();

    return Payment::query()->where('gateway_txn_id', (string) $id)->firstOrFail();
}

function loiO(callable $viec): array
{
    try {
        $viec();
    } catch (ValidationException $e) {
        return array_keys($e->errors());
    }

    return [];
}

it('khớp giao dịch không mã vào đơn chờ: đơn paid, gói mở, một thư, matched_by, nhật ký', function () {
    $p = tienChuaKhop(7001, 99000);
    expect($p->status)->toBe('unmatched');

    KhopTay::khop($p, strtolower($this->don->code), false, $this->nv->id);

    $p->refresh();
    expect([$p->status, $p->order_id, $p->matched_by, $p->payer_info['reason'] ?? null])->toBe(['succeeded', $this->don->id, $this->nv->id, null])
        ->and($this->don->fresh()->status)->toBe('paid')
        ->and(DB::table('subscriptions')->where('order_id', $this->don->id)->count())->toBe(1)
        ->and(dongNhatKy('payment.match'))->not->toBeEmpty();
    Notification::assertSentToTimes($this->u, DonDaThanhToan::class, 1);
});

it('đơn hết hạn 30 ngày vẫn khớp tay được; thiếu tiền chỉ khớp khi bật chấp nhận, ghi underpaid', function () {
    $this->don->forceFill(['status' => 'expired', 'expires_at' => time() - 30 * 86400])->save();
    $p = tienChuaKhop(7002, 90000);

    expect(loiO(fn () => KhopTay::khop($p, $this->don->code, false, $this->nv->id)))->toBe(['ma_don'])
        ->and($p->fresh()->status)->toBe('unmatched');

    KhopTay::khop($p, $this->don->code, true, $this->nv->id);
    expect($this->don->fresh()->status)->toBe('paid')->and($this->don->fresh()->meta)->toBe(['underpaid' => 9000]);
});

it('lỗi khớp: đơn đã trả, mã không có, giao dịch đã khớp: từ chối, không đổi gì', function () {
    $p = tienChuaKhop(7003, 99000);
    expect(loiO(fn () => KhopTay::khop($p, 'LB0000000000', false, $this->nv->id)))->toBe(['ma_don'])
        ->and(loiO(fn () => KhopTay::khop($p, '', false, $this->nv->id)))->toBe(['ma_don']);

    KhopTay::khop($p, $this->don->code, false, $this->nv->id);
    $p2 = tienChuaKhop(7004, 99000);
    expect(loiO(fn () => KhopTay::khop($p2, $this->don->code, false, $this->nv->id)))->toBe(['ma_don'])
        ->and(loiO(fn () => KhopTay::khop($p, $this->don->code, false, $this->nv->id)))->toBe(['ma_don'])
        ->and($p2->fresh()->status)->toBe('unmatched');
});

it('ghi tay: giao dịch manual, đơn paid, gói mở; lỗi trùng mã tham chiếu, đơn đã trả, mã sai khuôn, thiếu tiền', function () {
    expect(loiO(fn () => KhopTay::ghiTay($this->don, 99000, 'a b', '', false, $this->nv->id)))->toBe(['ma_tham_chieu'])
        ->and(loiO(fn () => KhopTay::ghiTay($this->don, 50000, 'FT123456', '', false, $this->nv->id)))->toBe(['so_tien'])
        ->and(Payment::query()->count())->toBe(0);

    $p = KhopTay::ghiTay($this->don, 99000, 'FT123456', 'khách chuyển từ ví', false, $this->nv->id);
    expect([$p->gateway, $p->status, $p->order_id])->toBe(['manual', 'succeeded', $this->don->id])
        ->and($this->don->fresh()->status)->toBe('paid')
        ->and(DB::table('subscriptions')->where('order_id', $this->don->id)->count())->toBe(1)
        ->and(dongNhatKy('payment.manual'))->not->toBeEmpty();

    $khac = Order::query()->where('public_id', $this->actingAs($this->u)->postJson('/api/v1/don', ['plan' => 'premium_1m'])->json('data.id'))->firstOrFail();
    expect(loiO(fn () => KhopTay::ghiTay($khac, 99000, 'FT123456', '', false, $this->nv->id)))->toBe(['ma_tham_chieu'])
        ->and(loiO(fn () => KhopTay::ghiTay($this->don, 99000, 'FT999999', '', false, $this->nv->id)))->toBe(['so_tien']);
});

it('bỏ qua và bỏ bỏ qua; huỷ đơn chỉ khi pending', function () {
    $p = tienChuaKhop(7005, 50000);
    KhopTay::boQua($p, $this->nv->id);
    expect(KhopTay::daBoQua($p->fresh()))->toBeTrue()->and($p->fresh()->status)->toBe('unmatched');
    KhopTay::boQua($p, $this->nv->id, false);
    expect(KhopTay::daBoQua($p->fresh()))->toBeFalse();

    KhopTay::huyDon($this->don, $this->nv->id);
    expect($this->don->fresh()->status)->toBe('canceled')
        ->and(loiO(fn () => KhopTay::huyDon($this->don, $this->nv->id)))->toBe(['don'])
        ->and(dongNhatKy('order.cancel'))->not->toBeEmpty();
});
