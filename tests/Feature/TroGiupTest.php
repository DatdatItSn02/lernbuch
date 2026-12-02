<?php

use App\Filament\Pages\TrangTroGiup;
use App\Models\User;
use App\Support\HoTro\FaqMau;
use App\Support\HoTro\TroGiup;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// Câu hỏi thường gặp: 12 câu soạn sẵn trong pages (faq.vi), API theo ngôn ngữ giao diện, trang quản trị sửa (content.edit).

beforeEach(function () {
    $this->seed();
    $this->actingAs(User::factory()->create());
});

it('database mới có faq.vi với 12 câu; API trả đủ', function () {
    expect(DB::table('pages')->where('slug', 'faq.vi')->count())->toBe(1);

    $this->getJson('/api/v1/tro-giup/faq')->assertOk()
        ->assertJsonPath('data.title', 'Câu hỏi thường gặp')
        ->assertJsonCount(12, 'data.items')
        ->assertJsonPath('data.items.0.q', FaqMau::CAU[0]['q']);
});

it('nạp lại không nhân đôi, không ghi đè bản đã sửa', function () {
    DB::table('pages')->where('slug', 'faq.vi')->update(['body' => json_encode([['q' => 'Câu đã sửa', 'a' => 'Đáp']])]);

    TroGiup::napMau();
    TroGiup::napMau();

    expect(DB::table('pages')->where('slug', 'faq.vi')->count())->toBe(1);
    $this->getJson('/api/v1/tro-giup/faq')->assertJsonCount(1, 'data.items')->assertJsonPath('data.items.0.q', 'Câu đã sửa');
});

it('ngôn ngữ giao diện chưa có bản câu hỏi riêng thì lùi về faq.vi; trang nháp thì 404', function () {
    DB::table('pages')->where('slug', 'faq.en')->delete();
    $this->actingAs(User::factory()->create(['ui_locale' => 'en']))->getJson('/api/v1/tro-giup/faq')->assertOk()
        ->assertJsonCount(12, 'data.items')->assertJsonPath('data.items.0.q', FaqMau::CAU[0]['q']);

    DB::table('pages')->where('slug', 'faq.vi')->update(['status' => 'draft']);
    $this->getJson('/api/v1/tro-giup/faq')->assertNotFound();
});

it('thiếu content.edit thì 403; content_editor sửa được, có nhật ký số câu', function () {
    $this->actingAs(User::factory()->create())->get('/admin/tro-giup')->assertForbidden();
    $this->actingAs(nhanVien('support'))->get('/admin/tro-giup')->assertForbidden();
    $this->actingAs(nhanVien('content_editor'))->get('/admin/tro-giup')->assertOk()->assertSee(FaqMau::CAU[0]['q']);

    Livewire::test(TrangTroGiup::class)
        ->set('data.cau', [['q' => 'Câu mới?', 'a' => "Trả lời\nhai dòng."], ['q' => 'Câu hai?', 'a' => 'Có.']])
        ->call('save')->assertHasNoFormErrors();

    $this->getJson('/api/v1/tro-giup/faq')->assertJsonCount(2, 'data.items')->assertJsonPath('data.items.0.a', "Trả lời\nhai dòng.");
    $nk = dongNhatKy('tro_giup.sua');
    expect(json_decode((string) $nk['changes'], true))->toEqual(['before' => ['ngon_ngu' => 'vi', 'so_cau' => 12], 'after' => ['ngon_ngu' => 'vi', 'so_cau' => 2]]);
});

// ---- G3 tuần 2: bản tiếng Anh (mục tự kiểm 3) ----

it('database mới có faq.en với 12 câu tiếng Anh; người học chọn tiếng Anh nhận bản này', function () {
    expect(DB::table('pages')->where('slug', 'faq.en')->count())->toBe(1)
        ->and(FaqMau::CAU_EN)->toHaveCount(12);

    $this->actingAs(User::factory()->create(['ui_locale' => 'en']))->getJson('/api/v1/tro-giup/faq')->assertOk()
        ->assertJsonPath('data.title', 'Frequently asked questions')
        ->assertJsonCount(12, 'data.items')
        ->assertJsonPath('data.items.0.q', 'What is Lernbuch, and who is it for?');
});

it('nạp lại hai lần không nhân đôi faq.en; faq.vi đã sửa không bị đè; faq.en đã xoá thì nạp lại', function () {
    DB::table('pages')->where('slug', 'faq.vi')->update(['body' => json_encode([['q' => 'Câu đã sửa', 'a' => 'Đáp']])]);
    DB::table('pages')->where('slug', 'faq.en')->delete();

    TroGiup::napMau();
    TroGiup::napMau();

    expect(DB::table('pages')->where('slug', 'faq.en')->count())->toBe(1)
        ->and(TroGiup::cacCau(TroGiup::cuaTieng('vi')))->toBe([['q' => 'Câu đã sửa', 'a' => 'Đáp']])
        ->and(TroGiup::cacCau(TroGiup::cuaTieng('en')))->toBe(FaqMau::CAU_EN);
});

it('quản trị chọn bản tiếng Anh, sửa, lưu: chỉ faq.en đổi, nhật ký ghi bản tiếng; bản tiếng lạ bị từ chối', function () {
    $this->actingAs(nhanVien('content_editor'));

    Livewire::test(TrangTroGiup::class)
        ->assertSet('data.ban', 'vi')
        ->set('data.ban', 'en')
        ->assertSet('data.cau.0.q', 'What is Lernbuch, and who is it for?')
        ->set('data.cau', [['q' => 'New question?', 'a' => 'Yes.']])
        ->call('save')->assertHasNoFormErrors();

    expect(TroGiup::cacCau(TroGiup::cuaTieng('en')))->toBe([['q' => 'New question?', 'a' => 'Yes.']])
        ->and(TroGiup::cacCau(TroGiup::cuaTieng('vi')))->toHaveCount(12);
    expect(json_decode((string) dongNhatKy('tro_giup.sua')['changes'], true))
        ->toEqual(['before' => ['ngon_ngu' => 'en', 'so_cau' => 12], 'after' => ['ngon_ngu' => 'en', 'so_cau' => 1]]);

    expect(fn () => TroGiup::luu([['q' => 'x', 'a' => 'y']], null, 'fr'))->toThrow(InvalidArgumentException::class);
});

it('lưu 0 câu hoặc 41 câu báo lỗi, không đổi gì', function (int $so) {
    $this->actingAs(nhanVien('content_editor'));
    $cau = array_fill(0, $so, ['q' => 'Hỏi?', 'a' => 'Đáp.']);

    Livewire::test(TrangTroGiup::class)->set('data.cau', $cau)->call('save')->assertHasFormErrors(['cau']);

    expect(TroGiup::cacCau(TroGiup::trang('vi')))->toHaveCount(12);
})->with([0, 41]);

it('lớp xử lý từ chối câu rỗng và câu quá dài', function () {
    expect(fn () => TroGiup::luu([['q' => '', 'a' => 'x']], null))->toThrow(InvalidArgumentException::class)
        ->and(fn () => TroGiup::luu([['q' => 'x', 'a' => str_repeat('a', 1501)]], null))->toThrow(InvalidArgumentException::class)
        ->and(fn () => TroGiup::luu([], null))->toThrow(InvalidArgumentException::class);
});
