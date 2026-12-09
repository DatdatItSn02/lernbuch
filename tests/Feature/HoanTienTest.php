<?php

use App\Models\Order;
use App\Models\User;
use App\Support\ThanhToan\HoanTien;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

// G4 tuần 4 (docs/viec-g4-tuan-4.md 1.7, mục tự kiểm 6): ghi hoàn tiền.

beforeEach(function () {
    $this->seed();
    batBan();
    datGoiMo(false);
    Notification::fake();
    $this->nv = nhanVien('accountant');
    $this->u = User::factory()->create();
});

function hoanLoi(callable $viec): array
{
    try {
        $viec();
    } catch (ValidationException $e) {
        return array_keys($e->errors());
    }

    return [];
}

it('hoàn hết: đơn refunded, giao dịch refunded, gói revoked, GET toi về bậc 1, nhật ký', function () {
    $d = donDaTraQuaWebhook($this->u);
    $this->actingAs($this->u)->getJson('/api/v1/toi')->assertJsonPath('data.plan.tier', 2);
    $this->actingAs($this->nv, 'web');

    HoanTien::ghi($d, 99000, 'Khách đổi ý', true, $this->nv->id);

    expect($d->fresh()->status)->toBe('refunded')
        ->and(DB::table('payments')->where('order_id', $d->id)->value('status'))->toBe('refunded')
        ->and(DB::table('subscriptions')->where('order_id', $d->id)->value('status'))->toBe('revoked')
        ->and(HoanTien::conLai($d))->toBe(0)
        ->and(dongNhatKy('order.refund'))->not->toBeEmpty();
    $this->actingAs($this->u)->getJson('/api/v1/toi')->assertJsonPath('data.plan.tier', 1);
});

it('hoàn một phần: partially_refunded, gói còn; hai lần cộng dồn đúng conLai', function () {
    $d = donDaTraQuaWebhook($this->u);
    HoanTien::ghi($d, 30000, 'Giảm giá bù', false, $this->nv->id);
    expect($d->fresh()->status)->toBe('partially_refunded')->and(HoanTien::conLai($d))->toBe(69000)
        ->and(DB::table('subscriptions')->where('order_id', $d->id)->value('status'))->toBe('active');

    HoanTien::ghi($d, 9000, 'Bù thêm', false, $this->nv->id);
    expect(HoanTien::conLai($d))->toBe(60000);
});

it('trả thừa 1.000 rồi hoàn 1.000: vẫn paid', function () {
    $d = donDaTraQuaWebhook($this->u, ['tien' => 100000]);
    HoanTien::ghi($d, 1000, 'Trả lại phần thừa', false, $this->nv->id);
    expect($d->fresh()->status)->toBe('paid')->and(HoanTien::conLai($d))->toBe(99000);
});

it('lỗi: quá conLai, số 0, thiếu lý do, hoàn hết mà không thu hồi, đơn chưa trả: từ chối, không ghi dòng nào', function () {
    $d = donDaTraQuaWebhook($this->u);

    expect(hoanLoi(fn () => HoanTien::ghi($d, 99001, 'x', true, $this->nv->id)))->toBe(['so_tien'])
        ->and(hoanLoi(fn () => HoanTien::ghi($d, 0, 'x', true, $this->nv->id)))->toBe(['so_tien'])
        ->and(hoanLoi(fn () => HoanTien::ghi($d, 1000, '  ', true, $this->nv->id)))->toBe(['ly_do'])
        ->and(hoanLoi(fn () => HoanTien::ghi($d, 99000, 'x', false, $this->nv->id)))->toBe(['thu_hoi']);

    $cho = $this->actingAs(User::factory()->create())->postJson('/api/v1/don', ['plan' => 'premium_1m'])->json('data.id');
    $don = Order::query()->where('public_id', $cho)->firstOrFail();
    expect(hoanLoi(fn () => HoanTien::ghi($don, 1000, 'x', false, $this->nv->id)))->toBe(['so_tien'])
        ->and(DB::table('refunds')->count())->toBe(0)->and($d->fresh()->status)->toBe('paid');
});
