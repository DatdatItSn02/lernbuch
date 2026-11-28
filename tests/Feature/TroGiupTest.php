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

it('ngôn ngữ giao diện khác lùi về faq.vi; trang nháp thì 404', function () {
    config(['app.ngon_ngu_giao_dien' => ['vi', 'en']]);
    $this->actingAs(User::factory()->create(['ui_locale' => 'en']))->getJson('/api/v1/tro-giup/faq')->assertOk()->assertJsonCount(12, 'data.items');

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
    expect(json_decode((string) $nk['changes'], true))->toEqual(['before' => ['so_cau' => 12], 'after' => ['so_cau' => 2]]);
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
