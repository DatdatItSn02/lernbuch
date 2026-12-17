<?php

use Illuminate\Support\Facades\DB;

// Giao diện L, đợt 5g và đợt 9 (docs/viec-giao-dien-l-dot-9.md): manifest là route, màu của giao diện L (giao diện duy nhất).

beforeEach(function () {
    $this->seed();
});

it('manifest không cần đăng nhập, đúng kiểu, màu giao diện L, đủ thông tin cài app', function () {
    $r = $this->get('/manifest.webmanifest')->assertOk();
    $m = $r->json();

    expect((string) $r->headers->get('Content-Type'))->toStartWith('application/manifest+json')
        ->and($m['theme_color'])->toBe('#161a25')
        ->and($m['background_color'])->toBe('#faf6f1')
        ->and($m['name'])->toBe('Lernbuch')
        ->and($m['start_url'])->toBe('/app')
        ->and($m['icons'])->toHaveCount(3);
});

it('dòng giao diện cũ "cu" trong settings và cookie xem thử cũ không đổi màu manifest', function () {
    DB::table('settings')->upsert(
        [['name' => 'he_thong.giao_dien', 'value' => json_encode('cu'), 'is_secret' => 0, 'updated_at' => now()->getTimestamp(), 'updated_by' => null]],
        ['name'],
        ['value', 'updated_at', 'updated_by'],
    );
    $m = $this->withUnencryptedCookie('giao_dien', 'cu')->get('/manifest.webmanifest')->assertOk()->json();

    expect($m['theme_color'])->toBe('#161a25')->and($m['background_color'])->toBe('#faf6f1');
});

it('không còn file manifest tĩnh trong public/, mẫu trong resources/sw là JSON hợp lệ mang màu L', function () {
    $mau = json_decode((string) file_get_contents(resource_path('sw/manifest.webmanifest')), true);

    expect(is_file(public_path('manifest.webmanifest')))->toBeFalse()
        ->and($mau)->toBeArray()
        ->and($mau['theme_color'])->toBe('#161a25');
});
