<?php

use App\Models\Role;
use App\Models\User;
use App\Support\GiaoDien;
use Illuminate\Support\Facades\DB;

// Giao diện L, đợt 9: chỉ còn giao diện L. Mọi trang (app học, trang chủ, trang tài khoản, trang công khai, /kiem-chu) có
// data-skin="l" và màu thanh xanh mực; dòng he_thong.giao_dien cũ trong settings và cookie giao_dien cũ không còn tác dụng.

beforeEach(function () {
    $this->seed();
    batCongKhai();
});

/** Ghi thẳng dòng giao diện cũ (dữ liệu còn sót trên web thật), giá trị JSON bất kỳ. */
function datDongGiaoDien(mixed $gt): void
{
    DB::table('settings')->upsert(
        [['name' => 'he_thong.giao_dien', 'value' => json_encode($gt), 'is_secret' => 0, 'updated_at' => time(), 'updated_by' => null]],
        ['name'],
        ['value', 'updated_at', 'updated_by'],
    );
}

const DUONG_MOI_TRANG = ['/', '/dang-nhap', '/kiem-chu', '/vi/grammatik'];

function coSkinL(string $html): bool
{
    return preg_match('/<html[^>]*\sdata-skin="l"/', $html) === 1;
}

it('mọi trang ở giao diện L, màu thanh xanh mực', function () {
    expect(GiaoDien::chung())->toBe(GiaoDien::L);

    foreach (DUONG_MOI_TRANG as $duong) {
        $html = (string) $this->get($duong)->assertOk()->getContent();
        expect(coSkinL($html))->toBeTrue($duong)->and($html)->not->toContain('#2d2364');
    }

    $this->get('/')->assertSee('<meta name="theme-color" content="#161a25">', false);
    $html = (string) $this->actingAs(User::factory()->create())->get('/app/hom-nay')->assertOk()->getContent();
    expect(coSkinL($html))->toBeTrue()->and($html)->toContain('<meta name="theme-color" content="#161a25">');
});

it('dòng giao diện cũ trong settings (kể cả "cu" hay giá trị lạ) không còn tác dụng', function (mixed $gt) {
    datDongGiaoDien($gt);

    expect(GiaoDien::chung())->toBe(GiaoDien::L)
        ->and(coSkinL((string) $this->get('/')->assertOk()->getContent()))->toBeTrue();
})->with(['cu', 'xanh', true, null]);

it('cookie xem thử cũ "cu" không còn tác dụng; đường xem thử và trang quản trị giao diện đã bỏ', function () {
    expect(coSkinL((string) $this->withUnencryptedCookie('giao_dien', 'cu')->get('/')->assertOk()->getContent()))->toBeTrue();

    $this->get('/giao-dien/cu')->assertNotFound();
    $this->actingAs(nhanVien(Role::CAO_NHAT))->get('/admin/giao-dien-website')->assertNotFound();
});

it('trang đăng nhập quản trị không có data-skin', function () {
    $html = (string) $this->get('/admin/login')->assertOk()->getContent();
    expect(str_contains($html, 'data-skin'))->toBeFalse();
});
