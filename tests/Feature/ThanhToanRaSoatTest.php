<?php

use App\Filament\Pages\TrangMoDuChucNang;
use App\Filament\Resources\DonHangs\Pages\ViewDonHang;
use App\Filament\Resources\GiaoDichs\Pages\ViewGiaoDich;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Role;
use App\Models\User;
use App\Support\TaiKhoan\XoaTaiKhoan;
use Illuminate\Log\Events\MessageLogged;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Livewire\Livewire;

// Cổng mở bán (docs/viec-cong-mo-ban.md 1.8), mục tự kiểm 8: rà soát đường thanh toán.

beforeEach(function () {
    $this->seed();
    batBan();
    config(['thanh-toan.sepay.api_token' => 'token-gia-123']);
    Notification::fake();
    $this->u = User::factory()->create();
});

function donCua(User $u, array $them = []): Order
{
    $id = test()->actingAs($u)->postJson('/api/v1/don', ['plan' => 'premium_1m', ...$them])->assertSuccessful()->json('data.id');

    return Order::query()->where('public_id', $id)->firstOrFail();
}

it('POST don bỏ qua ô lạ (total, status, user_id, discount); người A không lấy được đơn, QR của người B', function () {
    $b = User::factory()->create();
    $d = donCua($this->u, ['total' => 1, 'status' => 'paid', 'user_id' => $b->id, 'discount' => 99000, 'subtotal' => 1]);
    expect($d->total)->toBe(99000)->and($d->discount)->toBe(0)->and($d->status)->toBe('pending')->and($d->user_id)->toBe($this->u->id);

    $this->actingAs($b)->getJson('/api/v1/don/'.$d->public_id)->assertNotFound();
    $this->actingAs($b)->get('/api/v1/don/'.$d->public_id.'/qr')->assertNotFound();
});

it('thử mã giảm giá liên tục bị throttle chặn; POST goi/dung-thu cũng vậy', function () {
    $this->actingAs($this->u);
    $ma = array_map(fn () => $this->postJson('/api/v1/don', ['plan' => 'premium_1m', 'coupon' => 'DOAN'.random_int(1, 999999)])->status(), range(1, 11));
    expect($ma[10])->toBe(429)->and(array_slice($ma, 0, 10))->not->toContain(429);

    $thu = array_map(fn () => $this->postJson('/api/v1/goi/dung-thu')->status(), range(1, 6));
    expect($thu[5])->toBe(429);
});

it('webhook: thân 1 MB chữ ký sai trả 401, không ghi gì; GET trả 405; log không có khoá hay chữ ký', function () {
    $log = [];
    Event::listen(MessageLogged::class, function (MessageLogged $e) use (&$log) {
        $log[] = $e->message.' '.json_encode($e->context);
    });
    $than = json_encode(thanSePay(1, 99000, str_repeat('A', 1024 * 1024)));
    $truoc = [DB::table('payment_events')->count(), Payment::query()->count()];

    goiSePay($than, 'khoa-sai')->assertUnauthorized();
    expect([DB::table('payment_events')->count(), Payment::query()->count()])->toBe($truoc);
    $this->get('/api/webhook/sepay')->assertStatus(405);
    goiSePay(thanSePay(2, 99000, 'CK'), 'khoa-sai')->assertUnauthorized();

    $chuKy = hash_hmac('sha256', now()->getTimestamp().'.'.$than, 'khoa-sai');
    $chu = implode("\n", $log);
    expect($chu)->not->toContain('khoa-live')->not->toContain('khoa-test')->not->toContain($chuKy)->not->toContain('token-gia-123');
});

it('không trang quản trị nào in giá trị ba khoá', function () {
    batBan('on', ['reconcile' => 'report']);
    $d = donDaTraQuaWebhook($this->u);
    $this->actingAs(nhanVien(Role::CAO_NHAT), 'web');
    $p = Payment::query()->firstOrFail();

    foreach (['/admin/thanh-toan', '/admin/don-hang', '/admin/don-hang/'.$d->id, '/admin/giao-dich', '/admin/giao-dich/'.$p->id, '/admin/doanh-thu', '/admin/mo-du-chuc-nang'] as $duong) {
        $chu = (string) $this->get($duong)->assertOk()->getContent();
        expect($chu)->not->toContain('khoa-live')->not->toContain('khoa-test')->not->toContain('token-gia-123');
    }
});

it('vai không có quyền: Doanh thu (CSV) 403; hoàn, khớp, ghi tay ẩn; báo trước, tặng quà ẩn với admin và 403 với support', function () {
    $d = donDaTraQuaWebhook($this->u);
    $p = Payment::query()->firstOrFail();

    $this->actingAs(nhanVien('content_editor'), 'web');
    foreach (['/admin/doanh-thu', '/admin/don-hang/'.$d->id, '/admin/giao-dich/'.$p->id, '/admin/mo-du-chuc-nang'] as $duong) {
        $this->get($duong)->assertForbidden();
    }

    $this->actingAs(nhanVien('support'), 'web');
    Livewire::test(ViewDonHang::class, ['record' => $d->id])->assertActionHidden('hoan-tien')->assertActionHidden('ghi-tay')->assertActionHidden('huy');
    Livewire::test(ViewGiaoDich::class, ['record' => $p->id])->assertActionHidden('khop')->assertActionHidden('bo-qua');
    $this->get('/admin/mo-du-chuc-nang')->assertForbidden();

    $this->actingAs(nhanVien('admin'), 'web');
    Livewire::test(TrangMoDuChucNang::class)->assertActionHidden('bao-truoc')->assertActionHidden('tang-qua')->assertActionHidden('ngay-tat');
});

it('tải dữ liệu: có đơn và gói của chính mình, không có giao dịch thô', function () {
    $d = donDaTraQuaWebhook($this->u);
    $tra = $this->actingAs($this->u)->get('/api/v1/toi/du-lieu')->assertOk();
    $chu = $tra->streamedContent();
    $du = json_decode($chu, true);

    expect(array_column($du['orders'], 'code'))->toBe([$d->code])
        ->and($du['subscriptions'])->toHaveCount(1)
        ->and($du)->not->toHaveKey('payments')
        ->and($chu)->not->toContain('transferAmount')->not->toContain('referenceCode')->not->toContain('"raw"');
});

it('xoá tài khoản giữ orders, subscriptions; webhook trả tiền cho đơn của người đã xoá không lỗi, không gửi thư', function () {
    $da = donDaTraQuaWebhook($this->u);
    $cho = donCua($this->u);
    XoaTaiKhoan::xoaDuLieu($this->u);

    expect(Order::query()->whereIn('id', [$da->id, $cho->id])->count())->toBe(2)
        ->and(DB::table('subscriptions')->where('user_id', $this->u->id)->count())->toBe(1);

    Notification::fake();
    goiSePay(thanSePay(4242, (int) $cho->total, 'CK '.$cho->code, ['transactionDate' => now()->setTimezone('Asia/Ho_Chi_Minh')->format('Y-m-d H:i:s')]))
        ->assertOk()->assertJson(['success' => true]);
    expect(Payment::query()->where('gateway_txn_id', '4242')->value('status'))->toBe('succeeded')->and($cho->fresh()->status)->toBe('paid');
    Notification::assertNothingSent();
});
