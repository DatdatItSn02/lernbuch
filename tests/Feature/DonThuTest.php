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

function thuCua(User $u, string $ma, array $doi = []): array
{
    $d = Order::query()->forceCreate([
        'public_id' => (string) Str::ulid(), 'code' => 'LB2612091234', 'user_id' => $u->id, 'plan_id' => (int) DB::table('plans')->where('code', $ma)->value('id'),
        'subtotal' => 1188000, 'total' => 1188000, 'status' => 'paid', 'paid_at' => 1796785200, 'expires_at' => time(), ...$doi,
    ]);
    KichHoat::tuDon($d);
    $m = (new DonDaThanhToan($d))->toMail($u);
    $html = (string) $m->render();
    $chu = view('thu.bien-lai-text', $m->viewData)->render();
    app()->setLocale('vi');

    return [$m->subject, implode("\n", array_map(strval(...), $m->introLines)), $html, $chu, $m->actionUrl, $d];
}

// Giao diện L, đợt 17c: thư biên lai HTML (resources/views/thu/bien-lai.blade.php) và bản chữ thường.
it('tiếng Việt: tiêu đề có số tiền và mã, giờ theo múi giờ người nhận, hạn, email, hình thức, tổng, nút tới biên nhận', function () {
    $u = User::factory()->create(['ui_locale' => 'vi', 'timezone' => 'Asia/Ho_Chi_Minh', 'email' => 'hoc@thu.vn']);
    app()->setLocale('vi');
    [$tieuDe, $than, $html, $chu, $url, $d] = thuCua($u, 'premium_1m');

    expect($tieuDe)->toBe('Lernbuch đã nhận 1.188.000 đ: biên nhận LB2612091234')
        ->and($than)->toContain('Mã biên nhận: LB2612091234')->toContain('Ngày: 09/12/2026 10:00')->toContain('Tài khoản: hoc@thu.vn')
        ->toContain('Hình thức: Chuyển khoản ngân hàng')->toContain('Tổng đã trả: 1.188.000 đ')->toContain('Bạn dùng được tới ')
        ->and($html)->toContain('<h1')->toContain('Đã nhận thanh toán')->toContain('1.188.000 đ')->toContain('alt="Lernbuch"')
        ->toContain('href="'.url('/app/don/'.$d->public_id).'"')->toContain('chưa phải hoá đơn')->toContain('max-width:560px')
        ->and($chu)->toContain('Mã biên nhận: LB2612091234')->toContain('Xem biên nhận: '.url('/app/don/'.$d->public_id))
        ->and($url)->toEndWith('/app/don/'.$d->public_id);
});

it('múi giờ khác thì ngày theo múi giờ người nhận', function () {
    $u = User::factory()->create(['ui_locale' => 'vi', 'timezone' => 'Europe/Berlin']);
    app()->setLocale('vi');
    [, $than] = thuCua($u, 'premium_1m');
    expect($than)->toContain('Ngày: 09/12/2026 04:00');
});

it('tiếng Anh và gói trọn đời', function () {
    $u = User::factory()->create(['ui_locale' => 'en']);
    app()->setLocale('en');
    [$tieuDe, $than, $html] = thuCua($u, 'lifetime');

    expect($tieuDe)->toBe('Lernbuch received 1.188.000 VND: receipt LB2612091234')->and($than)->toContain('It is yours for life.')->toContain('Total paid: 1.188.000 VND')
        ->and($html)->toContain('Payment received')->toContain('not a tax invoice');
});

it('có giảm giá: dòng giá gốc, dòng mã giảm và số trừ, tổng đã trả là số sau giảm; không giảm thì không có dòng mã', function () {
    $u = User::factory()->create(['ui_locale' => 'vi']);
    app()->setLocale('vi');
    $c = DB::table('coupons')->insertGetId(['code' => 'THU17C', 'kind' => 'percent', 'value' => 10, 'created_at' => time()]);
    [, $than] = thuCua($u, 'premium_1m', ['subtotal' => 99000, 'discount' => 9900, 'total' => 89100, 'coupon_id' => $c]);
    expect($than)->toContain(': 99.000 đ')->toContain('Mã giảm giá THU17C: −9.900 đ')->toContain('Tổng đã trả: 89.100 đ');

    [, $than] = thuCua($u, 'premium_1m', ['code' => 'LB2612091235']);
    expect($than)->not->toContain('Mã giảm giá');
});

// Người dùng 21/12: biên lai không có tên, địa chỉ, số điện thoại, mã số thuế người bán, kể cả khi quản trị đã điền
it('lỗi: người bán đã điền vẫn không xuất hiện trong thư (HTML, chữ thường, các dòng)', function () {
    batBan('off', ['seller_tax_id' => '0101234567']);
    $u = User::factory()->create(['ui_locale' => 'vi']);
    app()->setLocale('vi');
    [$tieuDe, $than, $html, $chu] = thuCua($u, 'premium_1m');
    foreach (['Người bán', 'Nguyễn Văn Thử', '1 Đường Thử', '0101234567', 'Mã số thuế'] as $x) {
        expect($tieuDe.$than.$html.$chu)->not->toContain($x);
    }
});
