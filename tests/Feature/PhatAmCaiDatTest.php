<?php

use App\Filament\Pages\TrangCaiDatAi;
use App\Support\PhatAm\CaiDatPhatAm;
use App\Support\PhatAm\CheDoPhatAm;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// T8: mục Chấm phát âm ở trang Cài đặt AI: lưu từng ô, báo lỗi đúng ô, ngưỡng không vượt số giây miễn phí, không hiện khoá, Tắt có hiệu lực ngay, ghi nhật ký.

beforeEach(fn () => $this->seed());

it('lưu từng ô phát âm, có hiệu lực ngay và ghi nhật ký phat_am.cai_dat chỉ với ô đã đổi', function () {
    $this->actingAs($nguoi = nhanVien('admin'));

    Livewire::test(TrangCaiDatAi::class)
        ->assertFormSet(['pron_provider' => 'azure', 'pron_max_seconds' => 15, 'pron_trial_daily_cap' => 20, 'pron_monthly_free_seconds' => 18000, 'pron_switch_at_seconds' => 16200])
        ->fillForm(['pron_provider' => 'browser', 'pron_max_seconds' => 20, 'pron_trial_daily_cap' => 5, 'pron_monthly_free_seconds' => 9000, 'pron_switch_at_seconds' => 8000])
        ->call('save')
        ->assertHasNoFormErrors();

    expect(CaiDatPhatAm::tatCa())->toBe(['provider' => 'browser', 'max_seconds' => 20, 'trial_daily_cap' => 5, 'monthly_free_seconds' => 9000, 'switch_at_seconds' => 8000])
        ->and(DB::table('settings')->where('name', 'pron.max_seconds')->value('updated_by'))->toBe($nguoi->id);
    $thay = json_decode(dongNhatKy('phat_am.cai_dat')['changes'], true);
    expect($thay['before'])->toEqual(['pron.provider' => 'azure', 'pron.max_seconds' => 15, 'pron.trial_daily_cap' => 20, 'pron.monthly_free_seconds' => 18000, 'pron.switch_at_seconds' => 16200])
        ->and($thay['after']['pron.provider'])->toBe('browser')
        ->and(DB::table('audit_logs')->where('action', 'setting.update')->count())->toBe(0);

    Livewire::test(TrangCaiDatAi::class)->fillForm(['pron_trial_daily_cap' => 7])->call('save')->assertHasNoFormErrors();
    $thay = json_decode(DB::table('audit_logs')->where('action', 'phat_am.cai_dat')->orderByDesc('id')->value('changes'), true);
    expect($thay)->toEqual(['before' => ['pron.trial_daily_cap' => 5], 'after' => ['pron.trial_daily_cap' => 7]]);

    Livewire::test(TrangCaiDatAi::class)->call('save')->assertHasNoFormErrors();
    expect(DB::table('audit_logs')->where('action', 'phat_am.cai_dat')->count())->toBe(2);
});

it('giá trị phát âm sai báo lỗi đúng ô, không lưu gì', function (string $o, mixed $giaTri) {
    $this->actingAs(nhanVien('admin'));
    $truoc = DB::table('settings')->where('name', 'like', 'pron.%')->orderBy('name')->get()->all();

    Livewire::test(TrangCaiDatAi::class)->fillForm([$o => $giaTri])->call('save')->assertHasFormErrors([$o]);

    expect(DB::table('settings')->where('name', 'like', 'pron.%')->orderBy('name')->get()->all())->toEqual($truoc)
        ->and(DB::table('audit_logs')->where('action', 'phat_am.cai_dat')->count())->toBe(0);
})->with([
    'cách chấm lạ' => ['pron_provider', 'google'],
    'giây tối đa dưới 5' => ['pron_max_seconds', 4],
    'giây tối đa quá 30' => ['pron_max_seconds', 31],
    'lượt thử âm' => ['pron_trial_daily_cap', -1],
    'lượt thử là chữ' => ['pron_trial_daily_cap', 'hai'],
    'giây miễn phí quá trần' => ['pron_monthly_free_seconds', 360001],
    'ngưỡng lớn hơn giây miễn phí' => ['pron_switch_at_seconds', 18001],
]);

it('lớp lưu cũng chặn ngưỡng lớn hơn giây miễn phí, kể cả khi gọi thẳng', function () {
    CaiDatPhatAm::luu(['switch_at_seconds' => 20000, 'max_seconds' => 99, 'la' => 1], null);

    expect(CaiDatPhatAm::tatCa()['switch_at_seconds'])->toBe(16200)
        ->and(CaiDatPhatAm::tatCa()['max_seconds'])->toBe(15)
        ->and(DB::table('settings')->where('name', 'pron.la')->exists())->toBeFalse();
});

it('trang chỉ báo Đã có hoặc Chưa có, không bao giờ hiện khoá Azure', function () {
    $this->actingAs(nhanVien('admin'));

    config(['ai.azure.khoa' => null]);
    $this->get('/admin/cai-dat-ai')->assertOk()->assertSee('Chấm phát âm')->assertSee('Chưa có');

    config(['ai.azure.khoa' => 'KHOA-AZURE-BI-MAT-123', 'ai.azure.vung' => 'westeurope']);
    $this->get('/admin/cai-dat-ai')->assertOk()->assertSee('Đã có')->assertDontSee('KHOA-AZURE-BI-MAT-123');
});

it('chọn Tắt: /toi báo mode off và API chấm trả 503 ngay lượt kế tiếp', function () {
    (new NoiDungThuSeeder)->tao();
    batAi();
    $hoc = nguoiHocAi();

    // Quản trị lưu trước: gọi API làm guard mặc định thành sanctum, actingAs sau đó không đổi người của guard web
    expect(CheDoPhatAm::cua())->toBe('azure');
    $this->actingAs(nhanVien('admin'));
    Livewire::test(TrangCaiDatAi::class)->fillForm(['pron_provider' => 'off'])->call('save')->assertHasNoFormErrors();

    $this->actingAs($hoc)->getJson('/api/v1/toi')->assertJsonPath('data.ai.pron.mode', 'off');
    $this->postJson('/api/v1/ai/phat-am', ['card_id' => theMau('das Brötchen'), 'audio' => wav64()])
        ->assertStatus(503)->assertJsonPath('code', 'phat_am_tam_tat');
    expect(DB::table('pronunciation_attempts')->count())->toBe(0);
});

it('người không có quyền ai.manage không lưu được cài đặt phát âm', function () {
    $this->actingAs(nhanVien('content_editor'))->get('/admin/cai-dat-ai')->assertForbidden();
});
