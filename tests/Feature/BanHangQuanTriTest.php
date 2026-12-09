<?php

use App\Filament\Resources\DonHangs\Pages\ViewDonHang;
use App\Filament\Resources\GiaoDichs\Pages\ViewGiaoDich;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Livewire\Livewire;

// G4 tuần 4 (docs/viec-g4-tuan-4.md 1.9, mục tự kiểm 8): nhóm Bán hàng trong quản trị, quyền và hành động.

beforeEach(function () {
    $this->seed();
    batBan();
    Notification::fake();
    $this->u = User::factory()->create();
});

it('support xem được Đơn hàng, Giao dịch, Doanh thu nhưng không thấy hành động; content_editor không vào được; Mã giảm giá cần plans.manage', function () {
    $d = donDaTraQuaWebhook($this->u);

    $sp = nhanVien('support');
    $this->actingAs($sp, 'web');
    foreach (['/admin/don-hang', '/admin/don-hang/'.$d->id, '/admin/giao-dich', '/admin/doanh-thu'] as $duong) {
        $this->get($duong)->assertOk();
    }
    $this->get('/admin/ma-giam-gia')->assertForbidden();
    Livewire::test(ViewDonHang::class, ['record' => $d->id])->assertActionHidden('hoan-tien');

    $this->actingAs(nhanVien('content_editor'), 'web');
    foreach (['/admin/don-hang', '/admin/giao-dich', '/admin/doanh-thu', '/admin/ma-giam-gia'] as $duong) {
        $this->get($duong)->assertForbidden();
    }

    $this->actingAs(nhanVien('accountant'), 'web');
    $this->get('/admin/don-hang/'.$d->id)->assertOk()->assertSee($d->code);
    Livewire::test(ViewDonHang::class, ['record' => $d->id])->assertActionVisible('hoan-tien');
    $this->actingAs(nhanVien('admin'), 'web')->get('/admin/ma-giam-gia')->assertOk();
});

it('hành động qua Livewire: hoàn tiền, ghi tay, huỷ; lỗi thì không đổi gì', function () {
    $d = donDaTraQuaWebhook($this->u);
    $this->actingAs(nhanVien('accountant'), 'web');

    Livewire::test(ViewDonHang::class, ['record' => $d->id])->callAction('hoan-tien', data: ['so_tien' => 99000, 'ly_do' => 'Khách đổi ý', 'thu_hoi' => false]);
    expect($d->fresh()->status)->toBe('paid')->and(DB::table('refunds')->count())->toBe(0);
    Livewire::test(ViewDonHang::class, ['record' => $d->id])->callAction('hoan-tien', data: ['so_tien' => 99000, 'ly_do' => 'Khách đổi ý', 'thu_hoi' => true]);
    expect($d->fresh()->status)->toBe('refunded');

    $cho = Order::query()->where('public_id', $this->actingAs(User::factory()->create())->postJson('/api/v1/don', ['plan' => 'premium_1m'])->json('data.id'))->firstOrFail();
    $this->actingAs(nhanVien('accountant'), 'web');
    Livewire::test(ViewDonHang::class, ['record' => $cho->id])->callAction('ghi-tay', data: ['so_tien' => 99000, 'ma_tham_chieu' => 'FT555555', 'ghi_chu' => '', 'nhan_thieu' => false]);
    expect($cho->fresh()->status)->toBe('paid');

    $cho2 = Order::query()->where('public_id', $this->actingAs(User::factory()->create())->postJson('/api/v1/don', ['plan' => 'premium_1m'])->json('data.id'))->firstOrFail();
    $this->actingAs(nhanVien('accountant'), 'web');
    Livewire::test(ViewDonHang::class, ['record' => $cho2->id])->callAction('huy');
    expect($cho2->fresh()->status)->toBe('canceled');
});

it('khớp giao dịch qua trang xem; support gọi thẳng bị 403', function () {
    $cho = Order::query()->where('public_id', $this->actingAs($this->u)->postJson('/api/v1/don', ['plan' => 'premium_1m'])->json('data.id'))->firstOrFail();
    goiSePay(thanSePay(8001, 99000, 'khong co ma'))->assertOk();
    $p = Payment::query()->where('gateway_txn_id', '8001')->firstOrFail();

    $this->actingAs(nhanVien('support'), 'web');
    Livewire::test(ViewGiaoDich::class, ['record' => $p->id])->assertActionHidden('khop');

    $this->actingAs(nhanVien('accountant'), 'web');
    Livewire::test(ViewGiaoDich::class, ['record' => $p->id])->callAction('khop', data: ['ma_don' => $cho->code, 'nhan_thieu' => false]);
    expect($p->fresh()->status)->toBe('succeeded')->and($cho->fresh()->status)->toBe('paid');
});
