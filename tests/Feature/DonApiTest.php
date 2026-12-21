<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// G4 tuần 3 (docs/viec-g4-tuan-3.md 1.3, mục tự kiểm 3, 4): tạo đơn, xem đơn, mã QR, hai khoá mới của GET goi.

beforeEach(function () {
    $this->seed();
});

function taoDon(User $u, string $goi = 'premium_1m')
{
    return test()->actingAs($u)->postJson('/api/v1/don', ['plan' => $goi]);
}

it('tạo đơn đúng mọi cột; gọi lại trả đơn cũ 200; đổi giá thì đơn mới, đơn cũ giữ giá cũ', function () {
    batBan();
    $u = User::factory()->create();
    $this->travelTo(now());
    $d = taoDon($u)->assertCreated()->json('data');

    $o = Order::query()->where('public_id', $d['id'])->firstOrFail();
    expect($o->code)->toMatch('/^LB\d{10}$/')
        ->and([$o->status, $o->total, $o->subtotal, $o->discount, $o->quantity, $o->payment_method, $o->user_id, $o->created_by])
        ->toBe(['pending', 99000, 99000, 0, 1, 'bank_qr', $u->id, $u->id])
        ->and($o->expires_at)->toBe(now()->getTimestamp() + 86400)
        ->and($d['pay'])->toMatchArray(['bank' => 'MBBank', 'account_number' => '0123456789', 'account_name' => 'LERNBUCH THU', 'amount' => 99000, 'memo' => $o->code])
        ->and($d['pay']['qr'])->toBe('/api/v1/don/'.$o->public_id.'/qr')
        ->and($d['pay']['bank_logo'])->toBe(['wide' => '/anh/ngan-hang/970422.png', 'round' => '/anh/ngan-hang/970422-tron.png'])
        ->and(array_keys($d))->toBe(['id', 'code', 'status', 'total', 'subtotal', 'discount', 'coupon', 'created_at', 'expires_at', 'paid_at', 'plan', 'pay', 'plan_ends_at', 'lifetime', 'seller'])
        ->and($d['plan'])->toBe(['code' => 'premium_1m', 'name' => 'Premium 1 tháng', 'period_unit' => 'month', 'period_count' => 1]);

    expect(taoDon($u)->assertOk()->json('data.id'))->toBe($d['id']);

    DB::table('plans')->where('code', 'premium_1m')->update(['price' => 89000]);
    $moi = taoDon($u)->assertCreated()->json('data');
    expect($moi['id'])->not->toBe($d['id'])->and($moi['total'])->toBe(89000)
        ->and(Order::query()->where('public_id', $d['id'])->value('total'))->toBe(99000);
});

it('lỗi: bán tắt thì 403 chua_ban và bảng orders vẫn rỗng', function () {
    batBan('off');
    taoDon(User::factory()->create())->assertForbidden()->assertJsonPath('code', 'chua_ban');
    expect(Order::query()->count())->toBe(0);
});

it('lỗi: khách xem thử, nhân viên, gói không bán, đã trọn đời, quá 10 đơn một ngày', function () {
    batBan();

    taoDon(KhachXemThu::khach())->assertForbidden()->assertJsonPath('code', 'khach_khong_mua');
    taoDon(nhanVien('super_admin'))->assertForbidden()->assertJsonPath('code', 'nhan_vien_khong_mua');

    $u = User::factory()->create();
    taoDon($u, 'premium_12m')->assertUnprocessable()->assertJsonPath('code', 'goi_khong_ban');
    taoDon($u, 'free')->assertUnprocessable()->assertJsonPath('code', 'goi_khong_ban');
    $this->actingAs($u)->postJson('/api/v1/don', [])->assertUnprocessable();

    $tronDoi = User::factory()->create();
    capGoi($tronDoi, 'lifetime', null);
    taoDon($tronDoi)->assertStatus(409)->assertJsonPath('code', 'da_tron_doi');

    $nhieu = User::factory()->create();
    for ($i = 0; $i < 10; $i++) {
        Order::query()->forceCreate([
            'public_id' => (string) Str::ulid(), 'code' => 'LB26120900'.sprintf('%02d', $i), 'user_id' => $nhieu->id, 'plan_id' => 2,
            'subtotal' => 1, 'total' => 1, 'status' => 'expired', 'expires_at' => time() - 10,
        ]);
    }
    taoDon($nhieu)->assertStatus(429)->assertJsonPath('code', 'qua_nhieu_don');
});

it('GET don/{id}: đủ khoá; pay có khi chờ, null khi đã trả, quá hạn, thiếu tài khoản; của người khác và id sai khuôn thì 404', function () {
    batBan();
    $u = User::factory()->create();
    $id = taoDon($u)->json('data.id');

    $this->getJson("/api/v1/don/{$id}")->assertOk()->assertJsonPath('data.status', 'pending')->assertJsonPath('data.pay.amount', 99000);
    $this->actingAs(User::factory()->create())->getJson("/api/v1/don/{$id}")->assertNotFound();
    $this->actingAs($u)->getJson('/api/v1/don/khong-phai-ulid')->assertNotFound();

    batBan('on', ['account_name' => '']);
    $this->getJson("/api/v1/don/{$id}")->assertOk()->assertJsonPath('data.pay', null);
    batBan();

    $this->travel(25)->hours();
    $this->getJson("/api/v1/don/{$id}")->assertOk()->assertJsonPath('data.pay', null);
    $this->travelBack();

    Order::query()->where('public_id', $id)->update(['status' => 'paid', 'paid_at' => time()]);
    $this->getJson("/api/v1/don/{$id}")->assertOk()->assertJsonPath('data.pay', null)->assertJsonPath('data.status', 'paid');
});

it('GET don/{id}/qr: ảnh SVG khi chờ; đơn đã trả và đơn người khác 404', function () {
    batBan();
    $u = User::factory()->create();
    $id = taoDon($u)->json('data.id');

    $r = $this->get("/api/v1/don/{$id}/qr")->assertOk();
    expect($r->headers->get('Content-Type'))->toStartWith('image/svg+xml')->and($r->getContent())->toContain('<svg');

    $this->actingAs(User::factory()->create())->get("/api/v1/don/{$id}/qr")->assertNotFound();
    Order::query()->where('public_id', $id)->update(['status' => 'paid']);
    $this->actingAs($u)->get("/api/v1/don/{$id}/qr")->assertNotFound();
});

it('GET goi: can_buy và pending_order theo trạng thái bán và loại người', function () {
    $u = User::factory()->create(['email' => 'thu@example.com']);
    $ai = fn (User $x) => test()->actingAs($x)->getJson('/api/v1/goi')->assertOk()->json('data');

    expect($ai($u)['can_buy'])->toBeFalse()->and($ai($u)['pending_order'])->toBeNull();

    batBan('testers', ['tester_emails' => ['thu@example.com']]);
    expect($ai($u)['can_buy'])->toBeTrue()->and($ai(User::factory()->create())['can_buy'])->toBeFalse();

    batBan('on');
    expect($ai(KhachXemThu::khach())['can_buy'])->toBeFalse()->and($ai(nhanVien('super_admin'))['can_buy'])->toBeFalse();

    $d = taoDon($u)->json('data');
    expect($ai($u)['pending_order'])->toBe(['id' => $d['id'], 'code' => $d['code'], 'total' => 99000, 'expires_at' => $d['expires_at']]);
});

it('G4 tuần 4: POST don có mã giảm giá: đúng coupon_id, discount, total; gọi lại cùng mã ra đơn cũ, đổi hay bỏ mã ra đơn mới', function () {
    batBan();
    $ma = taoMa();
    taoMa(['code' => 'BOT5K', 'kind' => 'fixed', 'value' => 5000]);
    $u = User::factory()->create();
    $this->actingAs($u);

    $d = $this->postJson('/api/v1/don', ['plan' => 'premium_1m', 'coupon' => 'thu10'])->assertCreated()->json('data');
    expect([$d['subtotal'], $d['discount'], $d['total'], $d['coupon'], $d['pay']['amount']])->toBe([99000, 9900, 89100, 'THU10', 89100])
        ->and(Order::query()->where('public_id', $d['id'])->value('coupon_id'))->toBe($ma->id);

    expect($this->postJson('/api/v1/don', ['plan' => 'premium_1m', 'coupon' => 'THU10'])->assertOk()->json('data.id'))->toBe($d['id']);
    $khac = $this->postJson('/api/v1/don', ['plan' => 'premium_1m', 'coupon' => 'BOT5K'])->assertCreated()->json('data');
    $bo = $this->postJson('/api/v1/don', ['plan' => 'premium_1m'])->assertCreated()->json('data');
    expect([$khac['total'], $bo['total'], $bo['coupon']])->toBe([94000, 99000, null])
        ->and(count(array_unique([$d['id'], $khac['id'], $bo['id']])))->toBe(3);
});

it('G4 tuần 4, lỗi: năm ca của mã giảm giá đúng HTTP và code, không tạo đơn', function () {
    batBan();
    $khac = (int) DB::table('plans')->where('code', 'premium_12m')->value('id');
    taoMa(['code' => 'HET', 'ends_at' => time() - 10]);
    taoMa(['code' => 'SAIGOI', 'plan_ids' => [$khac]]);
    taoMa(['code' => 'DUNGHET', 'max_redemptions' => 0]);
    taoMa(['code' => 'LON', 'kind' => 'fixed', 'value' => 95000]);
    $this->actingAs(User::factory()->create());

    foreach (['KHONGCO' => 'ma_khong_co', 'HET' => 'ma_het_han', 'SAIGOI' => 'ma_khong_ap_goi', 'DUNGHET' => 'ma_het_luot', 'LON' => 'ma_qua_lon'] as $ma => $code) {
        $this->postJson('/api/v1/don', ['plan' => 'premium_1m', 'coupon' => $ma])->assertUnprocessable()->assertJsonPath('code', $code);
    }

    expect(Order::query()->count())->toBe(0);
});

it('G4 tuần 4: GET goi có orders mới nhất trước, đơn chờ quá hạn ghi expired, không lẫn đơn người khác; khách mảng rỗng', function () {
    batBan();
    $u = User::factory()->create();
    $this->actingAs(User::factory()->create())->postJson('/api/v1/don', ['plan' => 'premium_1m'])->assertCreated();
    $cu = $this->actingAs($u)->postJson('/api/v1/don', ['plan' => 'premium_1m'])->json('data');
    Order::query()->where('public_id', $cu['id'])->update(['expires_at' => time() - 5]);
    DB::table('plans')->where('code', 'premium_1m')->update(['price' => 89000]);
    $moi = $this->postJson('/api/v1/don', ['plan' => 'premium_1m'])->json('data');

    $ds = $this->getJson('/api/v1/goi')->assertOk()->json('data.orders');
    expect(array_column($ds, 'id'))->toBe([$moi['id'], $cu['id']])
        ->and(array_column($ds, 'status'))->toBe(['pending', 'expired'])
        ->and(array_keys($ds[0]))->toBe(['id', 'code', 'status', 'total', 'created_at', 'paid_at', 'plan_name']);

    expect($this->actingAs(KhachXemThu::khach())->getJson('/api/v1/goi')->json('data.orders'))->toBe([]);
});

it('G4 tuần 4: migration thêm reminded_stage mặc định 0', function () {
    $id = capGoi(User::factory()->create());
    expect(DB::table('subscriptions')->where('id', $id)->value('reminded_stage'))->toBe(0);
});
