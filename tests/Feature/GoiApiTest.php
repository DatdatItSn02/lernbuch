<?php

use App\Support\Goi\Goi;
use Illuminate\Support\Facades\DB;

// G4 tuần 2 (docs/viec-g4-tuan-2.md 1.2, mục tự kiểm 5): GET goi cho màn Gói của tôi; AI mở theo hạn mức gói.

beforeEach(function () {
    $this->seed();
});

it('GET goi: đủ khoá, so sánh đúng số trong database, sửa số thì đổi theo; chưa gói nào đang bán thì offers rỗng', function () {
    $u = nguoiFree();
    $this->actingAs($u);
    $d = $this->getJson('/api/v1/goi')->assertOk()->json('data');

    expect(array_keys($d))->toBe(['plan', 'compare', 'offers', 'can_buy', 'pending_order', 'trial', 'orders', 'refund_days'])
        ->and($d['refund_days'])->toBe(7)
        ->and($d['plan'])->toBe(Goi::cua($u))
        ->and($d['compare']['free']['entitlements']['ai_daily'])->toBe(3)
        ->and($d['compare']['premium']['entitlements']['ai_daily'])->toBe(50)
        ->and($d['compare']['premium']['entitlements']['custom_decks'])->toBe(-1)
        ->and($d['offers'])->toBe([]);

    $prem = (int) DB::table('plans')->where('code', 'premium_1m')->value('id');
    DB::table('plan_entitlements')->where('plan_id', $prem)->where('entitlement_code', 'ai_daily')->update(['value' => '40']);
    DB::table('plans')->where('id', $prem)->update(['is_active' => 1, 'price' => 99000, 'compare_at_price' => 129000]);
    $d = $this->getJson('/api/v1/goi')->json('data');
    expect($d['compare']['premium']['entitlements']['ai_daily'])->toBe(40)
        ->and($d['offers'])->toBe([['code' => 'premium_1m', 'name' => 'Premium 1 tháng', 'price' => 99000, 'compare_at_price' => 129000,
            'period_unit' => 'month', 'period_count' => 1, 'trial_days' => 7]]);

    DB::table('plans')->where('tier', 2)->update(['is_public' => 0]);
    expect($this->getJson('/api/v1/goi')->json('data.compare.premium'))->toBeNull()
        ->and($this->getJson('/api/v1/goi')->json('data.offers'))->toBe([]);
});

it('khách xem thử gọi được GET goi', function () {
    config(['app.xem_thu' => true]);
    $this->getJson('/api/v1/goi')->assertOk()->assertJsonPath('data.plan.code', 'free')->assertJsonPath('data.plan.open_access', true);
});

it('AI theo gói: mở cho mọi người từ 18 tuổi, công tắc tắt: Free theo hạn của Free, Premium theo hạn của Premium (không bị trần giai đoạn thử)', function () {
    batAi(['audience' => 'adults', 'trial_daily_cap' => 5]);
    datGoiMo(false);
    $free = nguoiHocAi([], false);
    $prem = nguoiHocAi([], false);
    capGoi($prem);

    $this->actingAs($free)->getJson('/api/v1/toi')->assertJsonPath('data.ai.limit', 3);
    $this->actingAs($prem)->getJson('/api/v1/toi')->assertJsonPath('data.ai.limit', 50);
    dongAi($free, 3);
    $this->actingAs($free)->postJson('/api/v1/ai/dich', ['text' => 'Guten Tag', 'target' => 'vi'])->assertStatus(429)->assertJsonPath('code', 'ai_het_luot');
});
