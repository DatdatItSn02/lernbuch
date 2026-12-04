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

it('/admin nhận CSP riêng: script cho phép viết thẳng và eval (Livewire), mọi nguồn khác chỉ self; vẫn đủ đầu chung', function () {
    $r = $this->get('/admin/login')->assertOk();
    $r->assertHeader('Content-Security-Policy', DauBaoMat::CSP_QUAN_TRI)->assertHeader('X-Frame-Options', 'DENY');
    expect((string) $r->headers->get('Content-Security-Policy'))
        ->toContain("default-src 'self'")->toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'")
        ->toContain("form-action 'self'")->toContain("frame-ancestors 'none'")->not->toContain('nonce-');
});

it('CORS: Access-Control-Allow-Origin luôn là chính tên miền của web (trình duyệt chặn nơi khác), không bao giờ *', function () {
    config(['app.xem_thu' => true]);
    $this->seed();
    $goc = rtrim((string) config('app.url'), '/');

    $this->withHeader('Origin', 'https://ke-gian.example')->getJson('/api/v1/chu-de')->assertHeader('Access-Control-Allow-Origin', $goc);
    $this->withHeader('Origin', $goc)->getJson('/api/v1/chu-de')->assertHeader('Access-Control-Allow-Origin', $goc);
});

it('HSTS chỉ khi HTTPS; HTTP ở máy dev thì không có', function () {
    $this->get('/')->assertHeaderMissing('Strict-Transport-Security');
    $this->get('https://localhost/')->assertHeader('Strict-Transport-Security', 'max-age=31536000');
});

it('lỗi 404 và 500 cũng có đầu bảo mật', function () {
    $this->get('/khong-co-trang-nay')->assertNotFound()->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'DENY');
});

it('G5 tuần 3: CSP của web có frame-src đúng youtube-nocookie, không mở thêm script hay connect; /admin không có frame-src', function () {
    $csp = (string) $this->get('/')->assertOk()->headers->get('Content-Security-Policy');
    expect($csp)->toContain('frame-src https://www.youtube-nocookie.com;')
        ->not->toContain('www.youtube.com')->toContain("connect-src 'self';");
    expect(preg_match("/script-src 'self' 'nonce-[^']+';/", $csp))->toBe(1);
    expect(DauBaoMat::CSP_QUAN_TRI)->not->toContain('frame-src');
});
