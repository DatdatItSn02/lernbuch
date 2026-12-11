<?php

use App\Filament\Resources\Thes\Pages\EditThe;
use App\Models\User;
use App\Support\NoiDung;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// Việc từ, nghe, đọc C4: lời giải thích của thẻ (card_translations.note) ở API, phiên học, quản trị, migration mẫu.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
    $this->travelTo(lucHoc('2026-11-27 09:00:00'));
    $this->brot = $this->m->the['das Brot'];
});

function datGiaiThich(int $the, string $tieng, ?string $chu): void
{
    DB::table('card_translations')->where('card_id', $the)->where('lang', $tieng)->update(['note' => $chu]);
}

it('chi tiết thẻ: explain theo tiếng giao diện; không có tiếng đó thì không có khoá (không lấy tiếng khác)', function () {
    datGiaiThich($this->brot, 'vi', 'Bánh mì nói chung.');
    $this->actingAs(User::factory()->create(['ui_locale' => 'vi']));
    $this->getJson("/api/v1/the/{$this->brot}")->assertOk()->assertJsonPath('data.explain', 'Bánh mì nói chung.');

    $this->actingAs(User::factory()->create(['ui_locale' => 'en']));
    expect($this->getJson("/api/v1/the/{$this->brot}")->assertOk()->json('data'))->not->toHaveKey('explain');
    datGiaiThich($this->brot, 'en', 'Bread in general.');
    $this->getJson("/api/v1/the/{$this->brot}")->assertJsonPath('data.explain', 'Bread in general.');

    // Lời chỉ có khoảng trắng coi như không có
    datGiaiThich($this->brot, 'en', '   ');
    expect($this->getJson("/api/v1/the/{$this->brot}")->json('data'))->not->toHaveKey('explain');
});

it('tiếng khác vi, en thì dùng en', function () {
    app()->setLocale('zh');
    expect(NoiDung::tiengGiaiThich())->toBe('en');
    app()->setLocale('vi');
    expect(NoiDung::tiengGiaiThich())->toBe('vi');
});

it('phiên quiz: thẻ và đáp án nhiễu có explain khi có, có audio; không có thì không có khoá; số truy vấn không đổi theo lời giải thích', function () {
    $this->actingAs(User::factory()->create(['ui_locale' => 'vi']));
    DB::flushQueryLog();
    DB::enableQueryLog();
    $truoc = collect($this->postJson('/api/v1/hoc/phien', ['mode' => 'quiz'])->assertCreated()->json('data.cards'));
    $soTruoc = count(DB::getQueryLog());
    expect($truoc->first())->not->toHaveKey('explain')
        ->and($truoc->first()['options'][0])->toHaveKey('audio')->not->toHaveKey('explain');

    foreach ($this->m->the as $id) {
        datGiaiThich($id, 'vi', 'Giải thích '.$id);
    }
    DB::flushQueryLog();
    $sau = collect($this->postJson('/api/v1/hoc/phien', ['mode' => 'quiz'])->assertCreated()->json('data.cards'));
    $soSau = count(DB::getQueryLog());
    DB::disableQueryLog();

    $c = $sau->first();
    expect($c['explain'])->toBe('Giải thích '.$c['id'])
        ->and($c['options'][0]['explain'])->toBe('Giải thích '.$c['options'][0]['id'])
        ->and($soSau)->toBeLessThanOrEqual($soTruoc);
});

it('gói tải về có explain', function () {
    datGiaiThich($this->brot, 'vi', 'Bánh mì nói chung.');
    $this->actingAs(User::factory()->create(['ui_locale' => 'vi']));
    $chuDe = DB::table('topics')->where('id', DB::table('cards')->where('id', $this->brot)->value('topic_id'))->value('slug');
    $goi = $this->getJson("/api/v1/hoc/tai/{$chuDe}")->assertOk()->json('data.cards');
    expect(collect($goi)->firstWhere('id', $this->brot)['explain'])->toBe('Bánh mì nói chung.');
});

it('quản trị: điền hai tiếng, xoá trắng, nhật ký; ô khoá khi chưa có nghĩa cùng tiếng thì không đụng', function () {
    $this->actingAs(nhanVien('content_editor'));
    Livewire::test(EditThe::class, ['record' => $this->brot])
        ->assertFormSet(['giai_thich_vi' => null, 'giai_thich_en' => null])
        ->fillForm(['giai_thich_vi' => '  Bánh mì nói chung. ', 'giai_thich_en' => 'Bread.'])->call('save')->assertHasNoFormErrors();
    expect(DB::table('card_translations')->where('card_id', $this->brot)->pluck('note', 'lang')->only(['vi', 'en'])->all())
        ->toEqual(['vi' => 'Bánh mì nói chung.', 'en' => 'Bread.'])
        ->and(DB::table('audit_logs')->where('action', 'card.explain')->count())->toBe(1);

    Livewire::test(EditThe::class, ['record' => $this->brot])->fillForm(['giai_thich_en' => ''])->call('save')->assertHasNoFormErrors();
    expect(DB::table('card_translations')->where('card_id', $this->brot)->where('lang', 'en')->value('note'))->toBeNull();

    // Thẻ không có nghĩa tiếng Anh: ô tiếng Anh khoá
    DB::table('card_translations')->where('card_id', $this->brot)->where('lang', 'en')->delete();
    Livewire::test(EditThe::class, ['record' => $this->brot])->assertFormFieldIsDisabled('giai_thich_en')->assertFormFieldIsEnabled('giai_thich_vi');

    Livewire::test(EditThe::class, ['record' => $this->brot])->fillForm(['giai_thich_vi' => str_repeat('a', 301)])->call('save')->assertHasFormErrors(['giai_thich_vi']);
});

it('migration: ghi lời mẫu cho aufstehen, der Tisch khi có thẻ; đã có lời thì giữ; không có thẻ thì không lỗi', function () {
    $m = require database_path('migrations/2027_04_06_000001_dang_cau_hoi_giai_thich.php');
    expect($m::ghiMau())->toBe(0);

    $tisch = $this->m->themThe('t-banh.v', 'der Tisch', 'noun', 'die Tische', 1, 1, 1, ['vi' => 'cái bàn', 'en' => 'table'], [], 'der');
    $auf = $this->m->themThe('t-banh.v', 'aufstehen', 'verb', 'steht auf', 1, 1, 1, ['vi' => 'thức dậy'], [], null);
    datGiaiThich($auf, 'vi', 'Đã có.');
    expect($m::ghiMau())->toBe(2);
    expect(DB::table('card_translations')->where('card_id', $tisch)->pluck('note', 'lang')->all())->toEqual(['vi' => $m::MAU['der Tisch']['vi'], 'en' => $m::MAU['der Tisch']['en']])
        ->and(DB::table('card_translations')->where('card_id', $auf)->where('lang', 'vi')->value('note'))->toBe('Đã có.');
    expect($m::ghiMau())->toBe(0);
});
