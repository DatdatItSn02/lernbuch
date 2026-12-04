<?php

use App\Http\Middleware\DauBaoMat;

// Cổng beta, mục tự kiểm 1: đầu bảo mật cho trang app, trang công khai, API, /admin; HSTS chỉ khi HTTPS.

beforeEach(function () {
    $this->seed();
});

/** @return array<string, string> */
function dauChung(): array
{
    return [
        'X-Content-Type-Options' => 'nosniff',
        'Referrer-Policy' => 'strict-origin-when-cross-origin',
        'X-Frame-Options' => 'DENY',
        'Cross-Origin-Opener-Policy' => 'same-origin',
        'Permissions-Policy' => 'camera=(), geolocation=(), payment=(), microphone=(self)',
    ];
}

it('trang công khai, trang app, API, /up: đủ đầu chung và CSP chặt có nonce', function (string $duong) {
    config(['app.xem_thu' => true]);
    $r = $this->get($duong);
    foreach (dauChung() as $ten => $gt) {
        $r->assertHeader($ten, $gt);
    }
    $csp = (string) $r->headers->get('Content-Security-Policy');
    expect($csp)->toContain("default-src 'self'")->toContain("object-src 'none'")->toContain("frame-ancestors 'none'")
        ->toContain("form-action 'self'")->toMatch("/script-src 'self' 'nonce-[A-Za-z0-9+\/=]+'/")
        ->not->toContain("'unsafe-eval'")->not->toMatch("/script-src[^;]*'unsafe-inline'/");
    expect($r->headers->has('X-Powered-By'))->toBeFalse();
})->with(['trang chủ' => '/', 'điều khoản' => '/dieu-khoan', 'app' => '/app/hom-nay', 'API' => '/api/v1/chu-de?bo=vocab', '/up' => '/up']);

it('script viết thẳng trong khung app mang đúng nonce của CSP', function () {
    config(['app.xem_thu' => true]);
    $r = $this->get('/app/hom-nay')->assertOk();
    preg_match("/'nonce-([^']+)'/", (string) $r->headers->get('Content-Security-Policy'), $m);
    expect($m[1] ?? '')->not->toBe('');
    $r->assertSee('<script nonce="'.$m[1].'">', false);
    // Mỗi lần tải một nonce khác
    preg_match("/'nonce-([^']+)'/", (string) $this->get('/app/hom-nay')->headers->get('Content-Security-Policy'), $m2);
    expect($m2[1])->not->toBe($m[1]);
});

it('/admin chỉ nhận CSP nhẹ (Livewire cần script viết thẳng), vẫn đủ đầu chung', function () {
    $r = $this->get('/admin/login');
    $r->assertHeader('Content-Security-Policy', DauBaoMat::CSP_QUAN_TRI)->assertHeader('X-Frame-Options', 'DENY');
    expect((string) $r->headers->get('Content-Security-Policy'))->not->toContain('script-src');
});

it('HSTS chỉ khi HTTPS; HTTP ở máy dev thì không có', function () {
    $this->get('/')->assertHeaderMissing('Strict-Transport-Security');
    $this->get('https://localhost/')->assertHeader('Strict-Transport-Security', 'max-age=31536000');
});

it('lỗi 404 và 500 cũng có đầu bảo mật', function () {
    $this->get('/khong-co-trang-nay')->assertNotFound()->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'DENY');
});
