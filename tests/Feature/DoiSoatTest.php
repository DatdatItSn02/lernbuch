<?php

use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Support\ThanhToan\DoiSoat;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;

// Cổng mở bán (docs/viec-cong-mo-ban.md 1.6), mục tự kiểm 6: đối soát với API của SePay (Http::fake, không gọi mạng thật).

beforeEach(function () {
    $this->seed();
    $this->travelTo(now()->setTimezone('Asia/Ho_Chi_Minh')->setDate(2026, 12, 9)->setTime(12, 0));
    config(['thanh-toan.sepay.api_token' => 'token-gia']);
    batBan('on', ['reconcile' => 'report']);
    Notification::fake();
    $this->nguoi = User::factory()->create();
    $this->don = Order::query()->where('public_id', $this->actingAs($this->nguoi)->postJson('/api/v1/don', ['plan' => 'premium_1m'])->json('data.id'))->firstOrFail();
});

/**
 * Một giao dịch tiền vào như API v2 của SePay trả (mặc định: đúng tài khoản, đủ tiền cho đơn, hai giờ trước).
 *
 * @param  array<string, mixed>  $doi
 * @return array<string, mixed>
 */
function gdApi(Order $don, array $doi = []): array
{
    return [
        'id' => (string) Str::uuid(), 'bank_brand_name' => 'MBBank', 'account_number' => '0123456789', 'va' => null,
        'transaction_date' => now()->setTimezone('Asia/Ho_Chi_Minh')->subHours(2)->format('Y-m-d H:i:s'),
        'amount_in' => (int) $don->total, 'amount_out' => 0, 'transaction_content' => 'NGUYEN VAN A '.$don->code, 'reference_number' => 'FT'.random_int(1000, 9999999),
        'code' => null, ...$doi,
    ];
}

/** @param  list<array<string, mixed>>  $ds */
function apiTra(array $ds, bool $conNua = false): void
{
    Http::fake([DoiSoat::URL.'*' => Http::response(['status' => 'success', 'data' => $ds, 'meta' => ['pagination' => ['has_more' => $conNua]]])]);
}

/** @return Collection<int, Payment> */
function dongThieu(): Collection
{
    return Payment::query()->where('gateway_txn_id', 'like', 'api:%')->get();
}

it('off: không gọi mạng, báo đang tắt; không có token: không gọi mạng, báo thiếu token', function () {
    Http::fake();
    batBan('on', ['reconcile' => 'off']);
    expect(DoiSoat::chay()['loi'])->toBe('đang tắt');

    batBan('on', ['reconcile' => 'report']);
    config(['thanh-toan.sepay.api_token' => null]);
    expect(DoiSoat::chay()['loi'])->toBe('chưa có token');
    Http::assertNothingSent();
});

it('report: thêm dòng thieu_webhook có mã đơn, không đụng đơn; chạy lại không thêm lần hai; gửi đúng token và khoảng giờ', function () {
    $gd = gdApi($this->don);
    apiTra([$gd]);

    expect(DoiSoat::chay())->toMatchArray(['doc' => 1, 'da_co' => 0, 'thieu' => 1, 'nhan' => 0, 'loi' => null]);
    $p = dongThieu()->sole();
    expect($p->status)->toBe('unmatched')->and($p->gateway_txn_id)->toBe('api:'.$gd['id'])->and($p->order_id)->toBeNull()
        ->and($p->payer_info)->toMatchArray(['reason' => 'thieu_webhook', 'order_code' => $this->don->code, 'reference' => $gd['reference_number']])
        ->and($this->don->fresh()->status)->toBe('pending');

    expect(DoiSoat::chay())->toMatchArray(['doc' => 1, 'da_co' => 1, 'thieu' => 0]);
    expect(dongThieu())->toHaveCount(1)->and(DoiSoat::chuLanCuoi())->toContain('đã có 1');

    Http::assertSent(fn (Request $r) => $r->hasHeader('Authorization', 'Bearer token-gia') && $r['transfer_type'] === 'in'
        && $r['transaction_date_to'] === now()->setTimezone('Asia/Ho_Chi_Minh')->subMinutes(DoiSoat::CHO_PHUT)->format('Y-m-d H:i:s')
        && $r['transaction_date_from'] === now()->setTimezone('Asia/Ho_Chi_Minh')->subHours(DoiSoat::GIO)->format('Y-m-d H:i:s'));
});

it('--thu: đếm nhưng không ghi gì, không lưu lần cuối', function () {
    apiTra([gdApi($this->don)]);
    expect(DoiSoat::chay(true))->toMatchArray(['thieu' => 1, 'nhan' => 0]);
    expect(dongThieu())->toHaveCount(0)->and(DoiSoat::chuLanCuoi())->toBe('Chưa chạy');
});

it('đã có qua webhook: (b) cùng số tiền và mã tham chiếu; (c) cùng số tiền, giờ, nội dung thì bỏ qua', function () {
    $gio = now()->setTimezone('Asia/Ho_Chi_Minh')->subHours(2)->format('Y-m-d H:i:s');
    goiSePay(thanSePay(111, (int) $this->don->total, 'NGUYEN VAN A '.$this->don->code, ['transactionDate' => $gio, 'referenceCode' => 'FT777']))->assertOk();
    $don2 = Order::query()->where('public_id', $this->actingAs(User::factory()->create())->postJson('/api/v1/don', ['plan' => 'premium_1m'])->json('data.id'))->firstOrFail();
    goiSePay(thanSePay(222, (int) $don2->total, 'CK '.$don2->code, ['transactionDate' => $gio, 'referenceCode' => 'KHAC']))->assertOk();

    apiTra([
        gdApi($this->don, ['reference_number' => 'FT777', 'transaction_date' => $gio, 'transaction_content' => 'noi dung khac']),
        gdApi($don2, ['reference_number' => 'FT222-API', 'transaction_date' => $gio, 'transaction_content' => 'CK '.$don2->code]),
    ]);

    expect(DoiSoat::chay())->toMatchArray(['doc' => 2, 'da_co' => 2, 'thieu' => 0]);
    expect(dongThieu())->toHaveCount(0);
});

it('sai tài khoản thì bỏ qua; tài khoản ảo (va) trùng thì vẫn đọc', function () {
    apiTra([gdApi($this->don, ['account_number' => '999999']), gdApi($this->don, ['account_number' => '999999', 'va' => '0123456789', 'amount_in' => 5000])]);
    expect(DoiSoat::chay())->toMatchArray(['doc' => 1, 'thieu' => 1]);
    expect(dongThieu()->sole()->amount)->toBe(5000);
});

it('auto: đúng mã đủ tiền thì khớp, đơn đã trả, mở gói; thiếu tiền thì để chưa khớp', function () {
    batBan('on', ['reconcile' => 'auto']);
    $don2 = Order::query()->where('public_id', $this->actingAs(User::factory()->create())->postJson('/api/v1/don', ['plan' => 'premium_1m'])->json('data.id'))->firstOrFail();
    apiTra([gdApi($this->don), gdApi($don2, ['amount_in' => 1000])]);

    expect(DoiSoat::chay())->toMatchArray(['doc' => 2, 'thieu' => 2, 'nhan' => 1]);
    expect($this->don->fresh()->status)->toBe('paid')
        ->and(DB::table('subscriptions')->where('user_id', $this->nguoi->id)->where('source', 'order')->count())->toBe(1)
        ->and($don2->fresh()->status)->toBe('pending');
    $ps = dongThieu()->keyBy('amount');
    expect($ps[(int) $this->don->total]->status)->toBe('succeeded')->and($ps[(int) $this->don->total]->payer_info)->not->toHaveKey('reason')
        ->and($ps[1000]->status)->toBe('unmatched')->and($ps[1000]->payer_info['reason'])->toBe('thieu_webhook');
});

it('webhook về sau cho giao dịch đã nhận qua API: không ghi thêm', function () {
    $gd = gdApi($this->don, ['reference_number' => 'FT888']);
    apiTra([$gd]);
    DoiSoat::chay();
    $truoc = Payment::query()->count();

    goiSePay(thanSePay(333, (int) $this->don->total, 'NGUYEN VAN A '.$this->don->code, ['referenceCode' => 'FT888']))->assertOk()->assertJson(['success' => true]);
    expect(Payment::query()->count())->toBe($truoc)->and($this->don->fresh()->status)->toBe('pending');
});

it('API lỗi 500, 401, hết giờ: loi có chữ, không ném, không ghi', function (Closure $tra, string $chu) {
    Http::fake([DoiSoat::URL.'*' => $tra]);
    $kq = DoiSoat::chay();
    expect($kq['loi'])->toContain($chu)->and($kq['loi'])->not->toContain('token-gia')->and(dongThieu())->toHaveCount(0);
})->with([
    '500' => [fn () => Http::response('loi', 500), 'mã 500'],
    '401' => [fn () => Http::response(['error' => 'unauthorized'], 401), 'mã 401'],
    'hết giờ' => [fn () => throw new ConnectionException('timeout'), 'không gọi được'],
    'thân lạ' => [fn () => Http::response(['data' => 'x'], 200), 'mã 200'],
]);

it('phân trang: has_more mãi thì dừng ở 10 trang', function () {
    apiTra([], true);
    DoiSoat::chay();
    Http::assertSentCount(DoiSoat::TRANG_TOI_DA);
});

it('lệnh app:doi-soat-sepay chạy và in kết quả; có lịch 30 phút', function () {
    apiTra([gdApi($this->don)]);
    $this->artisan('app:doi-soat-sepay')->assertSuccessful();
    expect(dongThieu())->toHaveCount(1);

    $lich = collect(app(Schedule::class)->events())->first(fn ($e) => str_contains((string) $e->command, 'app:doi-soat-sepay'));
    expect($lich)->not->toBeNull()->and($lich->expression)->toBe('*/30 * * * *');
});
