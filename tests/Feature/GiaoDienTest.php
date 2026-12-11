<?php

use App\Filament\Pages\TrangGiaoDien;
use App\Models\Role;
use App\Models\User;
use App\Support\GiaoDien;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// Giao diện L, đợt 1: công tắc giao diện (bảng settings, chỉ quản trị cao nhất) và cookie xem thử giao_dien.
// Bật thì thẻ <html> có data-skin="l" ở app học, trang chủ, trang tài khoản, /kiem-chu; trang công khai chỉ theo giao diện chung.

beforeEach(function () {
    $this->seed();
    batCongKhai();
});

/** Ghi thẳng dòng giao diện (giá trị JSON bất kỳ, kể cả giá trị lạ). */
function datDongGiaoDien(mixed $gt): void
{
    DB::table('settings')->upsert(
        [['name' => GiaoDien::TEN, 'value' => json_encode($gt), 'is_secret' => 0, 'updated_at' => time(), 'updated_by' => null]],
        ['name'],
        ['value', 'updated_at', 'updated_by'],
    );
}

const DUONG_THEO_COOKIE = ['/', '/dang-nhap', '/kiem-chu'];
const DUONG_CONG_KHAI = '/vi/grammatik';
const CO_SKIN_L = '/<html[^>]*\sdata-skin="l"/';

function coSkinL(string $html): bool
{
    return preg_match(CO_SKIN_L, $html) === 1;
}

it('chưa có dòng settings: giao diện cũ ở mọi trang, không data-skin, màu thanh cũ', function () {
    expect(GiaoDien::chung())->toBe('cu');

    foreach ([...DUONG_THEO_COOKIE, DUONG_CONG_KHAI] as $duong) {
        $html = (string) $this->get($duong)->assertOk()->getContent();
        expect(coSkinL($html))->toBeFalse($duong)->and(str_contains($html, 'data-skin'))->toBeFalse($duong);
    }

    $this->get('/')->assertSee('<meta name="theme-color" content="#2d2364">', false);
});

it('quản trị cao nhất bật giao diện L: mọi trang, cả app học, có data-skin="l" và màu thanh mới', function () {
    GiaoDien::luu('l', nhanVien(Role::CAO_NHAT));
    expect(GiaoDien::chung())->toBe('l');

    foreach ([...DUONG_THEO_COOKIE, DUONG_CONG_KHAI] as $duong) {
        expect(coSkinL((string) $this->get($duong)->assertOk()->getContent()))->toBeTrue($duong);
    }

    $this->get('/')->assertSee('<meta name="theme-color" content="#161a25">', false);
    $html = (string) $this->actingAs(User::factory()->create())->get('/app/hom-nay')->assertOk()->getContent();
    expect(coSkinL($html))->toBeTrue()->and($html)->toContain('<meta name="theme-color" content="#161a25">');
});

it('giao diện chung cũ, cookie xem thử l: trang thường đổi, trang công khai không đổi', function () {
    $this->withUnencryptedCookie(GiaoDien::COOKIE, 'l');

    foreach (DUONG_THEO_COOKIE as $duong) {
        expect(coSkinL((string) $this->get($duong)->assertOk()->getContent()))->toBeTrue($duong);
    }

    expect(coSkinL((string) $this->get(DUONG_CONG_KHAI)->assertOk()->getContent()))->toBeFalse();
});

it('giao diện chung L, cookie xem thử cu: trang thường về giao diện cũ, trang công khai vẫn L', function () {
    datDongGiaoDien('l');
    $this->withUnencryptedCookie(GiaoDien::COOKIE, 'cu');

    expect(coSkinL((string) $this->get('/')->assertOk()->getContent()))->toBeFalse()
        ->and(coSkinL((string) $this->get(DUONG_CONG_KHAI)->assertOk()->getContent()))->toBeTrue();
});

it('cookie giá trị lạ thì theo giao diện chung', function (string $la) {
    datDongGiaoDien('l');
    $this->withUnencryptedCookie(GiaoDien::COOKIE, $la);
    expect(coSkinL((string) $this->get('/')->getContent()))->toBeTrue();

    datDongGiaoDien('cu');
    expect(coSkinL((string) $this->get('/')->getContent()))->toBeFalse();
})->with(['x', '', 'L']);

it('dòng settings giá trị lạ thì giao diện cũ', function (mixed $la) {
    datDongGiaoDien($la);
    expect(GiaoDien::chung())->toBe('cu')
        ->and(coSkinL((string) $this->get('/')->getContent()))->toBeFalse();
})->with(['xanh', true, null, 'L']);

it('GET /giao-dien/{ma}: ghi, xoá cookie; mã lạ 404; chỉ quay về trang trước cùng máy chủ', function () {
    $this->get('/giao-dien/l', ['referer' => url('/dang-nhap')])
        ->assertRedirect(url('/dang-nhap'))->assertCookie(GiaoDien::COOKIE, 'l', false);
    $this->get('/giao-dien/cu')->assertRedirect(route('home'))->assertCookie(GiaoDien::COOKIE, 'cu', false);
    $this->get('/giao-dien/chung')->assertRedirect(route('home'))->assertCookieExpired(GiaoDien::COOKIE);
    $this->get('/giao-dien/x')->assertNotFound();
    $this->get('/giao-dien/l', ['referer' => 'https://ke-xau.example/trang'])->assertRedirect(route('home'));
});

it('lưu bằng người không phải quản trị cao nhất: ném lỗi, không ghi gì; cùng giá trị: không nhật ký; mã lạ: ném lỗi', function () {
    foreach ([nhanVien('admin'), User::factory()->create()] as $nguoi) {
        $this->actingAs($nguoi, 'web');
        expect(fn () => GiaoDien::luu('l', $nguoi))->toThrow(AuthorizationException::class);
    }
    expect(DB::table('settings')->where('name', GiaoDien::TEN)->exists())->toBeFalse();

    $cao = nhanVien(Role::CAO_NHAT);
    $this->actingAs($cao, 'web');
    GiaoDien::luu('cu', $cao);
    GiaoDien::luu('cu', $cao);
    expect(DB::table('settings')->where('name', GiaoDien::TEN)->exists())->toBeTrue()
        ->and(DB::table('audit_logs')->where('action', 'setting.update')->count())->toBe(0);

    expect(fn () => GiaoDien::luu('xanh', $cao))->toThrow(InvalidArgumentException::class);
    expect(GiaoDien::chung())->toBe('cu');
});

it('trang quản trị: quản trị cao nhất mở được, bấm nút đổi và ghi nhật ký; bấm lần nữa đổi lại', function () {
    $cao = nhanVien(Role::CAO_NHAT, ['name' => 'Quản trị Đạt']);
    $this->actingAs($cao, 'web');
    $this->get('/admin/giao-dien-website')->assertOk()->assertSee('data-giao-dien="cu"', false)->assertSee('/giao-dien/l', false);
    $this->get('/admin')->assertSee('Giao diện website');

    Livewire::test(TrangGiaoDien::class)->assertActionHasLabel('doi', 'Bật giao diện L cho mọi người')->callAction('doi')->assertNotified('Đã bật giao diện L');
    expect(GiaoDien::chung())->toBe('l')
        ->and(GiaoDien::lanSuaCuoi()['ten'] ?? null)->toBe('Quản trị Đạt')
        ->and(json_decode((string) dongNhatKy('setting.update')['changes'], true))
        ->toEqual(['before' => [GiaoDien::TEN => 'cu'], 'after' => [GiaoDien::TEN => 'l']]);

    Livewire::test(TrangGiaoDien::class)->assertActionHasLabel('doi', 'Về giao diện cũ')->callAction('doi')->assertNotified('Đã về giao diện cũ');
    expect(GiaoDien::chung())->toBe('cu')
        ->and(DB::table('audit_logs')->where('action', 'setting.update')->count())->toBe(2);
    $this->get('/admin/giao-dien-website')->assertSee('Đổi lần cuối: Quản trị Đạt');
});

it('vai trò khác (kể cả admin) và người học: 403, không thấy mục', function () {
    $this->actingAs(nhanVien('admin'), 'web');
    $this->get('/admin/giao-dien-website')->assertForbidden();
    $this->get('/admin')->assertDontSee('Giao diện website');

    $this->actingAs(User::factory()->create(), 'web');
    $this->get('/admin/giao-dien-website')->assertForbidden();
});

it('giao diện L bật: trang đăng nhập quản trị không có data-skin', function () {
    datDongGiaoDien('l');
    $html = (string) $this->get('/admin/login')->assertOk()->getContent();
    expect(str_contains($html, 'data-skin'))->toBeFalse();
});
