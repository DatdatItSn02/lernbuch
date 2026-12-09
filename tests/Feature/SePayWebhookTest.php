<?php

use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentEvent;
use App\Models\User;
use App\Notifications\DonDaThanhToan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

// G4 tuần 3 (docs/viec-g4-tuan-3.md 1.4, mục tự kiểm 5, 6, 7): webhook SePay: chữ ký, khớp đơn, chống trùng.

beforeEach(function () {
    $this->seed();
    batBan();
    Notification::fake();
    $this->nguoi = User::factory()->create();
    $this->don = Order::query()->where('public_id', $this->actingAs($this->nguoi)->postJson('/api/v1/don', ['plan' => 'premium_1m'])->json('data.id'))->firstOrFail();
});

function demBa(): array
{
    return [PaymentEvent::query()->count(), Payment::query()->count(), DB::table('subscriptions')->where('source', 'order')->count()];
}

function dungThanhCong($r): void
{
    $r->assertOk();
    expect($r->getContent())->toBe('{"success": true}');
}

it('chữ ký đúng khoá Live: 200 thân {"success": true}, đơn paid, gói mở, một thư', function () {
    dungThanhCong(goiSePay(thanSePay(1001, 99000, $this->don->code.' chuyen tien')));

    expect($this->don->fresh()->status)->toBe('paid')
        ->and(Payment::query()->firstOrFail()->only(['status', 'order_id', 'amount']))->toBe(['status' => 'succeeded', 'order_id' => $this->don->id, 'amount' => 99000])
        ->and(PaymentEvent::query()->firstOrFail()->status)->toBe('processed');
    Notification::assertSentToTimes($this->nguoi, DonDaThanhToan::class, 1);
});

it('khoá Test chỉ mở gói khi trạng thái là người mua thử; mở bán thì ignored', function () {
    goiSePay(thanSePay(1002, 99000, $this->don->code), 'khoa-test')->assertOk();
    expect(PaymentEvent::query()->firstOrFail()->error)->toBe('thu_ngoai_dien_tap')->and($this->don->fresh()->status)->toBe('pending');

    batBan('testers', ['tester_emails' => [$this->nguoi->email]]);
    dungThanhCong(goiSePay(thanSePay(1003, 99000, $this->don->code), 'khoa-test'));
    expect($this->don->fresh()->status)->toBe('paid')->and(Payment::query()->firstOrFail()->payer_info['test'] ?? null)->toBeTrue();
});

it('lỗi: sai chữ ký, thiếu đầu, lệch 301 giây, thời gian không phải số, thân bị đổi: 401 và không thêm dòng nào', function () {
    $than = thanSePay(1004, 99000, $this->don->code);
    $tho = (string) json_encode($than);
    $luc = time();
    $kyDung = 'sha256='.hash_hmac('sha256', $luc.'.'.$tho, 'khoa-live');

    goiSePay($than, 'khoa-sai')->assertUnauthorized();
    goiSePay($than, null)->assertUnauthorized();
    goiSePay($than, 'khoa-live', time() - 301)->assertUnauthorized();
    goiSePay($than, 'khoa-live', time() + 301)->assertUnauthorized();
    goiSePay($than, null, null, ['HTTP_X_SEPAY_TIMESTAMP' => 'abc', 'HTTP_X_SEPAY_SIGNATURE' => $kyDung])->assertUnauthorized();
    goiSePay(str_replace('99000', '99001', $tho), null, null, ['HTTP_X_SEPAY_TIMESTAMP' => (string) $luc, 'HTTP_X_SEPAY_SIGNATURE' => $kyDung])->assertUnauthorized();

    expect(demBa())->toBe([0, 0, 0])->and($this->don->fresh()->status)->toBe('pending');
});

it('lỗi: chưa đặt khoá nào thì 503', function () {
    config(['thanh-toan.sepay.secret' => null, 'thanh-toan.sepay.secret_test' => '']);
    goiSePay(thanSePay(1005, 99000, $this->don->code))->assertStatus(503);
    expect(demBa())->toBe([0, 0, 0]);
});

it('bảng khớp đơn: từng nhánh ra đúng trạng thái sự kiện, giao dịch và lý do', function (Closure $chuan, array $mongDoi) {
    [$than, $truoc] = $chuan($this->don);
    $truoc?->__invoke($this->don);

    dungThanhCong(goiSePay($than));

    $e = PaymentEvent::query()->orderByDesc('id')->firstOrFail();
    $p = Payment::query()->where('gateway_txn_id', (string) $than['id'])->first();
    expect([$e->status, $e->error, $p?->status, $p?->order_id === null ? null : 'don', $p?->payer_info['reason'] ?? null])->toBe($mongDoi);
})->with([
    'tiền ra' => [fn ($d) => [thanSePay(2001, 99000, $d->code, ['transferType' => 'out']), null], ['ignored', 'tien_ra', null, null, null]],
    'sai tài khoản' => [fn ($d) => [thanSePay(2002, 99000, $d->code, ['accountNumber' => '999999999']), null], ['ignored', 'sai_tai_khoan', null, null, null]],
    'không mã' => [fn ($d) => [thanSePay(2003, 99000, 'chuyen tien hoc phi'), null], ['processed', null, 'unmatched', null, 'khong_ma']],
    'không có đơn' => [fn ($d) => [thanSePay(2004, 99000, 'LB2001010000'), null], ['processed', null, 'unmatched', null, 'khong_thay_don']],
    'đơn đã huỷ' => [fn ($d) => [thanSePay(2005, 99000, $d->code), fn ($d) => $d->forceFill(['status' => 'canceled'])->save()], ['processed', null, 'unmatched', null, 'don_canceled']],
    'quá hạn 8 ngày' => [fn ($d) => [thanSePay(2006, 99000, $d->code), fn ($d) => $d->forceFill(['status' => 'expired', 'expires_at' => time() - 8 * 86400])->save()], ['processed', null, 'unmatched', null, 'qua_han']],
    'thiếu tiền' => [fn ($d) => [thanSePay(2007, 98999, $d->code), null], ['processed', null, 'unmatched', null, 'thieu_tien']],
    'khớp' => [fn ($d) => [thanSePay(2008, 99000, $d->code), null], ['processed', null, 'succeeded', 'don', null]],
    'hết hạn 6 ngày vẫn nhận' => [fn ($d) => [thanSePay(2009, 99000, $d->code), fn ($d) => $d->forceFill(['status' => 'expired', 'expires_at' => time() - 6 * 86400])->save()], ['processed', null, 'succeeded', 'don', null]],
    'mã viết thường' => [fn ($d) => [thanSePay(2010, 99000, strtolower($d->code).' ck'), null], ['processed', null, 'succeeded', 'don', null]],
    'mã chỉ ở trường code' => [fn ($d) => [thanSePay(2011, 99000, 'chuyen khoan', ['code' => $d->code]), null], ['processed', null, 'succeeded', 'don', null]],
    'đúng tài khoản ảo' => [fn ($d) => [thanSePay(2012, 99000, $d->code, ['accountNumber' => '111', 'subAccount' => '0123456789']), null], ['processed', null, 'succeeded', 'don', null]],
]);

it('trả thừa: đơn paid và ghi meta.overpaid', function () {
    goiSePay(thanSePay(3001, 100000, $this->don->code))->assertOk();
    expect($this->don->fresh()->status)->toBe('paid')->and($this->don->fresh()->meta)->toBe(['overpaid' => 1000]);
});

it('chống trùng: cùng id hai lần thì một giao dịch, một dòng gói, một thư; id khác cùng mã thì don_paid', function () {
    $than = thanSePay(4001, 99000, $this->don->code);
    dungThanhCong(goiSePay($than));
    dungThanhCong(goiSePay($than));
    expect(demBa())->toBe([1, 1, 1]);
    Notification::assertSentToTimes($this->nguoi, DonDaThanhToan::class, 1);

    goiSePay(thanSePay(4002, 99000, $this->don->code))->assertOk();
    expect(Payment::query()->where('gateway_txn_id', '4002')->firstOrFail()->payer_info['reason'])->toBe('don_paid')
        ->and(DB::table('subscriptions')->where('source', 'order')->count())->toBe(1);
});

it('thân sai khuôn và nút "Gửi thử" (id 0) trả 200, không tạo giao dịch', function () {
    dungThanhCong(goiSePay('khong phai json'));
    dungThanhCong(goiSePay(['id' => 'abc', 'transferType' => 'in', 'transferAmount' => 1]));
    dungThanhCong(goiSePay(thanSePay(0, 99000, $this->don->code)));

    expect(PaymentEvent::query()->orderBy('id')->pluck('error')->all())->toBe(['sai_khuon', 'sai_khuon', 'gui_thu'])->and(Payment::query()->count())->toBe(0);
});

it('lỗi giữa chừng: 500, đơn vẫn pending, sự kiện failed; gửi lại sau khi hết lỗi thì xử lý được', function () {
    DB::table('plans')->where('id', $this->don->plan_id)->update(['period_unit' => 'month']);
    // Làm KichHoat ném lỗi: xoá hẳn gói của đơn (Plan::withTrashed()->findOrFail không thấy)
    $goi = DB::table('plans')->where('id', $this->don->plan_id)->first();
    DB::table('plans')->where('id', $this->don->plan_id)->delete();

    $than = thanSePay(5001, 99000, $this->don->code);
    goiSePay($than)->assertStatus(500);
    expect($this->don->fresh()->status)->toBe('pending')->and(PaymentEvent::query()->firstOrFail()->status)->toBe('failed')
        ->and(Payment::query()->count())->toBe(0);

    DB::table('plans')->insert((array) $goi);
    dungThanhCong(goiSePay($than));
    expect($this->don->fresh()->status)->toBe('paid')->and(PaymentEvent::query()->firstOrFail()->status)->toBe('processed');
});

it('không thư cho tiền không khớp', function () {
    goiSePay(thanSePay(6001, 1000, $this->don->code))->assertOk();
    Notification::assertNothingSent();
});
