<?php

use App\Filament\Resources\Thes\Pages\EditThe;
use App\Support\NoiDung;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// Đức–Anh đợt 1, A2 phần máy chủ: nghĩa chính theo tiếng giao diện (thẻ chỉ có nghĩa tiếng Anh); form thẻ nhận một trong hai nghĩa.

it('nghiaChinh: tiếng giao diện, rồi en, rồi vi, rồi nghĩa đầu tiên có; bỏ nghĩa trống', function () {
    App::setLocale('vi');
    expect(NoiDung::nghiaChinh(['vi' => 'bàn', 'en' => 'table']))->toBe('bàn')
        ->and(NoiDung::nghiaChinh(['en' => 'table']))->toBe('table')
        ->and(NoiDung::nghiaChinh(['vi' => '  ', 'en' => 'table']))->toBe('table')
        ->and(NoiDung::nghiaChinh(['zh' => '桌子']))->toBe('桌子')
        ->and(NoiDung::nghiaChinh([]))->toBe('')
        ->and(NoiDung::nghiaChinh(['vi' => 'bàn', 'en' => 'table'], 'en'))->toBe('table')
        ->and(NoiDung::nghiaChinh(['vi' => 'bàn', 'zh' => '桌子'], 'ja'))->toBe('bàn');

    App::setLocale('en');
    expect(NoiDung::nghiaChinh(['vi' => 'bàn']))->toBe('bàn')
        ->and(NoiDung::nghiaChinh(['vi' => 'bàn', 'en' => 'table']))->toBe('table');
});

describe('form thẻ', function () {
    beforeEach(function () {
        $this->seed();
        $this->m = (new NoiDungThuSeeder)->tao();
        $this->brot = $this->m->the['das Brot'];
        $this->actingAs(nhanVien('content_editor'));
    });

    it('chỉ có nghĩa tiếng Anh thì lưu được, dòng vi bị xoá, không tạo dòng vi rỗng', function () {
        Livewire::test(EditThe::class, ['record' => $this->brot])
            ->fillForm(['nghia_vi' => '', 'nghia_en' => 'bread'])->call('save')->assertHasNoFormErrors();
        expect(DB::table('card_translations')->where('card_id', $this->brot)->pluck('meaning', 'lang')->only(['vi', 'en'])->all())
            ->toBe(['en' => 'bread']);
    });

    it('thiếu cả hai nghĩa thì lỗi, không đổi gì', function () {
        $truoc = DB::table('card_translations')->where('card_id', $this->brot)->orderBy('lang')->pluck('meaning', 'lang')->all();
        Livewire::test(EditThe::class, ['record' => $this->brot])
            ->fillForm(['nghia_vi' => '', 'nghia_en' => ''])->call('save')->assertHasFormErrors(['nghia_vi', 'nghia_en']);
        expect(DB::table('card_translations')->where('card_id', $this->brot)->orderBy('lang')->pluck('meaning', 'lang')->all())->toBe($truoc);
    });

    it('chỉ có nghĩa tiếng Việt vẫn lưu được như trước', function () {
        Livewire::test(EditThe::class, ['record' => $this->brot])
            ->fillForm(['nghia_vi' => 'bánh mì', 'nghia_en' => ''])->call('save')->assertHasNoFormErrors();
        expect(DB::table('card_translations')->where('card_id', $this->brot)->where('lang', 'en')->exists())->toBeFalse();
    });
});

describe('quản trị: phát âm và cụm từ', function () {
    beforeEach(function () {
        $this->seed();
        $this->m = (new NoiDungThuSeeder)->tao();
        $this->brot = $this->m->the['das Brot'];
        DB::table('cards')->where('id', $this->brot)->update(['extra' => json_encode(['register' => 'neutral', 'patterns' => [['pattern' => 'Brot mit + Dat.', 'meaning' => 'bread with']]])]);
        $this->actingAs(nhanVien('content_editor'));
    });

    it('điền IPA, cụm từ thì ghi vào extra, giữ khoá khác; xoá trắng thì bỏ khoá; mẫu giới từ hiện để đọc', function () {
        Livewire::test(EditThe::class, ['record' => $this->brot])
            ->assertFormSet(['ipa' => null, 'cum_tu' => []])
            ->assertSee('Brot mit + Dat. · bread with')
            ->fillForm(['ipa' => ' bʁoːt ', 'cum_tu' => ['frisches Brot', ' ', 'Brot backen']])->call('save')->assertHasNoFormErrors();
        $extra = json_decode((string) DB::table('cards')->where('id', $this->brot)->value('extra'), true);
        expect($extra['ipa'])->toBe('bʁoːt')->and($extra['collocations'])->toBe(['frisches Brot', 'Brot backen'])
            ->and($extra['register'])->toBe('neutral')->and($extra['patterns'][0]['pattern'])->toBe('Brot mit + Dat.');

        Livewire::test(EditThe::class, ['record' => $this->brot])->assertFormSet(['ipa' => 'bʁoːt'])
            ->fillForm(['ipa' => '', 'cum_tu' => []])->call('save')->assertHasNoFormErrors();
        $extra = json_decode((string) DB::table('cards')->where('id', $this->brot)->value('extra'), true);
        expect($extra)->not->toHaveKeys(['ipa', 'collocations'])->and($extra['register'])->toBe('neutral');
    });

    it('IPA có dấu /, quá dài hay quá 6 cụm từ thì lỗi', function () {
        Livewire::test(EditThe::class, ['record' => $this->brot])->fillForm(['ipa' => '/bʁoːt/'])->call('save')->assertHasFormErrors(['ipa']);
        Livewire::test(EditThe::class, ['record' => $this->brot])->fillForm(['ipa' => str_repeat('a', 121)])->call('save')->assertHasFormErrors(['ipa']);
        Livewire::test(EditThe::class, ['record' => $this->brot])->fillForm(['cum_tu' => ['a', 'b', 'c', 'd', 'e', 'f', 'g']])->call('save')->assertHasFormErrors(['cum_tu']);
    });
});
