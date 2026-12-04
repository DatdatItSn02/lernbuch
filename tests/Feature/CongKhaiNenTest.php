<?php

use App\Support\CongKhai\CongKhai;
use Database\Seeders\NoiDungThuSeeder;

// G5 tuần 2, mục tự kiểm 1 và 5: công tắc trang công khai; không phiên, đầu nhớ đệm, 304, đầu bảo mật, giới hạn theo IP.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    $this->duongTu = '/vi/wort/'.CongKhai::khoaThe($this->m->the['das Brot'], 'das Brot');
});

/** @return list<string> */
function duongCongKhai(string $tu): array
{
    return [$tu, '/vi/grammatik', '/en/grammatik', '/vi/grammatik/g-A1-22', '/sitemap.xml', '/sitemap-trang.xml', '/sitemap-wort-vi-1.xml'];
}

it('công tắc tắt (mặc định): mọi trang công khai 404; bật thì 200', function () {
    expect(CongKhai::bat())->toBeFalse();

    foreach (duongCongKhai($this->duongTu) as $d) {
        $this->get($d)->assertNotFound();
    }

    batCongKhai();

    foreach (duongCongKhai($this->duongTu) as $d) {
        $this->get($d)->assertOk();
    }

    batCongKhai(false);
    $this->get($this->duongTu)->assertNotFound();
});

it('không phiên, không cookie; Cache-Control public một giờ, ETag, gửi lại If-None-Match thì 304', function (string $loai) {
    batCongKhai();
    $d = ['tu' => $this->duongTu, 'bai' => '/vi/grammatik/g-A1-22', 'muc-luc' => '/en/grammatik', 'sitemap' => '/sitemap-wort-vi-1.xml'][$loai];
    $r = $this->get($d)->assertOk();

    expect($r->headers->getCookies())->toBe([])
        ->and((string) $r->headers->get('Cache-Control'))->toContain('public')->toContain('max-age=3600')
        ->and($r->headers->get('ETag'))->not->toBeNull();

    // Hai lần mở cho cùng ETag (HTML không có nonce, CSRF hay giờ)
    expect($this->get($d)->headers->get('ETag'))->toBe($r->headers->get('ETag'));
    $this->get($d, ['If-None-Match' => (string) $r->headers->get('ETag')])->assertStatus(304);
})->with(['tu', 'bai', 'muc-luc', 'sitemap']);

it('đủ đầu bảo mật, CSP chặt; HTML không có thẻ script, không có mã CSRF', function () {
    batCongKhai();

    foreach ([$this->duongTu, '/vi/grammatik/g-A1-22', '/vi/grammatik'] as $d) {
        $r = $this->get($d)->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        $csp = (string) $r->headers->get('Content-Security-Policy');
        expect($csp)->toContain("default-src 'self'")->toMatch("/script-src 'self' 'nonce-[A-Za-z0-9+\\/=]+'/")
            ->not->toMatch("/script-src[^;]*'unsafe-inline'/");
        expect((string) $r->getContent())->not->toContain('<script')->not->toContain('_token')->not->toContain('csrf');
    }
});

it('quá số lần mỗi phút của một IP thì 429; IP khác vẫn mở được', function () {
    batCongKhai();
    config(['app.cong_khai_moi_phut' => 3]);

    for ($i = 0; $i < 3; $i++) {
        $this->get($this->duongTu)->assertOk();
    }

    $this->get($this->duongTu)->assertStatus(429);
    $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.9'])->get($this->duongTu)->assertOk();
});

it('đường dẫn sai dạng: tiếng lạ, mã không phải số, slug ký tự lạ đều 404', function () {
    batCongKhai();

    foreach (['/de/wort/1', '/vi/wort/abc', '/vi/wort/0-x', '/vi/grammatik/a_b', '/sitemap-wort-de-1.xml', '/sitemap-wort-vi-0.xml'] as $d) {
        $this->get($d)->assertNotFound();
    }
});
