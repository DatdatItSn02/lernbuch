<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\ThanhToan\CaiDatThanhToan;
use Illuminate\Support\Facades\DB;

// G4 tuần 4 (docs/viec-g4-tuan-4.md 1.4, mục tự kiểm 3): dùng thử Premium.

beforeEach(function () {
    $this->seed();
    batBan();
    datGoiMo(false);
    DB::table('plans')->where('code', 'premium_1m')->update(['trial_days' => 7]);
});

function batDungThu(bool $bat = true): void
{
    DB::table('settings')->upsert([['name' => 'billing.trial', 'value' => json_encode($bat), 'is_secret' => 0, 'updated_at' => time()]], ['name'], ['value']);
}

it('mặc định tắt: trial null, POST 409 hoặc 403', function () {
    $u = User::factory()->create();
    expect(CaiDatThanhToan::tatCa()['trial'])->toBeFalse();
    $this->actingAs($u)->getJson('/api/v1/goi')->assertOk()->assertJsonPath('data.trial', null);
    $this->postJson('/api/v1/goi/dung-thu')->assertStatus(409);
});

it('bật: GET goi có trial; POST tạo dòng trialing đúng hạn, reminded_stage 1, GET toi ra bậc 2', function () {
    batDungThu();
    $u = User::factory()->create();
    $this->actingAs($u)->getJson('/api/v1/goi')->assertOk()->assertJsonPath('data.trial', ['days' => 7, 'plan_name' => 'Premium 1 tháng']);
    $this->travelTo(now());

    $this->postJson('/api/v1/goi/dung-thu')->assertCreated()->assertJsonPath('data.ends_at', now()->getTimestamp() + 7 * 86400);
    $s = DB::table('subscriptions')->where('user_id', $u->id)->first();
    expect([$s->status, $s->source, (int) $s->reminded_stage])->toBe(['trialing', 'trial', 1]);
    $this->getJson('/api/v1/toi')->assertJsonPath('data.plan.tier', 2);
    $this->getJson('/api/v1/goi')->assertJsonPath('data.trial', null);
});

it('lỗi: lần hai 409; người từng có gói (đã hết hạn, đã thu hồi) 409; khách, nhân viên, bán tắt 403; công tắc bật thì trial null', function () {
    batDungThu();
    $u = User::factory()->create();
    $this->actingAs($u)->postJson('/api/v1/goi/dung-thu')->assertCreated();
    $this->postJson('/api/v1/goi/dung-thu')->assertStatus(409)->assertJsonPath('code', 'da_dung_thu');

    foreach (['expired', 'revoked'] as $tt) {
        $cu = User::factory()->create();
        capGoi($cu, 'premium_1m', -1, ['status' => $tt]);
        $this->actingAs($cu)->postJson('/api/v1/goi/dung-thu')->assertStatus(409);
    }

    $this->actingAs(KhachXemThu::khach())->postJson('/api/v1/goi/dung-thu')->assertForbidden();
    $this->actingAs(nhanVien('super_admin'))->postJson('/api/v1/goi/dung-thu')->assertForbidden();

    $moi = User::factory()->create();
    datGoiMo(true);
    $this->actingAs($moi)->getJson('/api/v1/goi')->assertJsonPath('data.trial', null);
    datGoiMo(false);
    batBan('off');
    $this->postJson('/api/v1/goi/dung-thu')->assertForbidden()->assertJsonPath('code', 'chua_ban');
    expect(DB::table('subscriptions')->where('user_id', $moi->id)->count())->toBe(0);
});
