<?php

use App\Models\Order;
use App\Models\User;
use App\Notifications\DonDaThanhToan;
use App\Support\ThanhToan\KichHoat;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// G4 tuần 3 (docs/viec-g4-tuan-3.md 1.6, mục tự kiểm 9): thư xác nhận thanh toán, tiếng Việt, tiếng Anh, trọn đời.

beforeEach(function () {
    $this->seed();
});

function thuCua(User $u, string $ma): array
{
    $d = Order::query()->forceCreate([
        'public_id' => (string) Str::ulid(), 'code' => 'LB2612091234', 'user_id' => $u->id, 'plan_id' => (int) DB::table('plans')->where('code', $ma)->value('id'),
        'subtotal' => 1188000, 'total' => 1188000, 'status' => 'paid', 'paid_at' => 1796785200, 'expires_at' => time(),
    ]);
    KichHoat::tuDon($d);
    $m = (new DonDaThanhToan($d))->toMail($u);
    app()->setLocale('vi');

    return [$m->subject, implode("\n", array_map(strval(...), $m->introLines)), implode("\n", array_map(strval(...), $m->outroLines)), $m->actionUrl, $d];
}

it('tiếng Việt: tiêu đề, số tiền có dấu chấm, giờ theo múi giờ người nhận, hạn, nút tới biên nhận', function () {
    $u = User::factory()->create(['ui_locale' => 'vi', 'timezone' => 'Asia/Ho_Chi_Minh']);
    app()->setLocale('vi');
    [$tieuDe, $than, $cuoi, $url, $d] = thuCua($u, 'premium_1m');

    expect($tieuDe)->toBe('Lernbuch đã nhận thanh toán đơn LB2612091234')
        ->and($than)->toContain('Số tiền: 1.188.000 đ')->toContain('Thanh toán lúc: 09/12/2026 10:00')->toContain('Dùng tới: ')
        ->and($cuoi)->toContain('chưa phải hoá đơn')
        ->and($url)->toEndWith('/app/don/'.$d->public_id);
});

it('tiếng Anh và gói trọn đời', function () {
    $u = User::factory()->create(['ui_locale' => 'en']);
    app()->setLocale('en');
    [$tieuDe, $than] = thuCua($u, 'lifetime');

    expect($tieuDe)->toBe('Lernbuch received your payment for order LB2612091234')->and($than)->toContain('Duration: lifetime')->toContain('Amount: 1.188.000 VND');
});

// Cổng mở bán 1.1: dòng người bán khi đã điền, không có khi chưa
it('người bán chưa điền: không có dòng', function () {
    $u = User::factory()->create(['ui_locale' => 'vi']);
    app()->setLocale('vi');
    [, $than] = thuCua($u, 'premium_1m');
    expect($than)->not->toContain('Người bán');
});

it('người bán đã điền: có dòng kèm mã số thuế', function () {
    batBan('off', ['seller_tax_id' => '0101234567']);
    $u = User::factory()->create(['ui_locale' => 'vi']);
    app()->setLocale('vi');
    [, $than] = thuCua($u, 'premium_1m');
    expect($than)->toContain('Người bán: Nguyễn Văn Thử, 1 Đường Thử, Hà Nội · Mã số thuế: 0101234567');
});
