<?php

use App\Support\GiaoDien;
use Illuminate\Support\Facades\DB;

// Giao diện L, đợt 5g (docs/viec-giao-dien-l-dot-5g.md mục 2.2): manifest là route, màu theo giao diện chung (không theo cookie).

beforeEach(function () {
    $this->seed();
});

function ghiGiaoDienManifest(mixed $gt): void
{
    DB::table('settings')->upsert(
        [['name' => GiaoDien::TEN, 'value' => json_encode($gt), 'is_secret' => 0, 'updated_at' => now()->getTimestamp(), 'updated_by' => null]],
        ['name'],
        ['value', 'updated_at', 'updated_by'],
    );
}

it('chưa có dòng giao diện: manifest không cần đăng nhập, đúng kiểu, màu giao diện cũ, đủ thông tin cài app', function () {
    $r = $this->get('/manifest.webmanifest')->assertOk();
    $m = $r->json();

    expect((string) $r->headers->get('Content-Type'))->toStartWith('application/manifest+json')
        ->and($m['theme_color'])->toBe('#2d2364')
        ->and($m['background_color'])->toBe('#f8f9fe')
        ->and($m['name'])->toBe('Lernbuch')
        ->and($m['start_url'])->toBe('/app')
        ->and($m['icons'])->toHaveCount(3);
});

it('giao diện chung L: màu thanh và màu nền của giao diện L', function () {
    ghiGiaoDienManifest('l');
    $m = $this->get('/manifest.webmanifest')->assertOk()->json();

    expect($m['theme_color'])->toBe('#161a25')->and($m['background_color'])->toBe('#faf6f1');
});

it('giao diện chung cũ, cookie xem thử L: manifest vẫn theo giao diện chung', function () {
    ghiGiaoDienManifest('cu');
    $m = $this->withUnencryptedCookie(GiaoDien::COOKIE, 'l')->get('/manifest.webmanifest')->assertOk()->json();

    expect($m['theme_color'])->toBe('#2d2364');
});

it('dòng giao diện mang giá trị lạ: về màu giao diện cũ, vẫn trả được', function () {
    ghiGiaoDienManifest('xanh');
    $m = $this->get('/manifest.webmanifest')->assertOk()->json();

    expect($m['theme_color'])->toBe('#2d2364')->and($m['background_color'])->toBe('#f8f9fe');
});

it('không còn file manifest tĩnh trong public/, mẫu trong resources/sw là JSON hợp lệ', function () {
    expect(is_file(public_path('manifest.webmanifest')))->toBeFalse()
        ->and(json_decode((string) file_get_contents(resource_path('sw/manifest.webmanifest')), true))->toBeArray();
});
