<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\TaiKhoan\TranDangKy;
use App\Support\TrangChu;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

// Cổng beta, việc 1.9a và mục rà soát 8: trang chủ thật thay trang "đang xây dựng".

beforeEach(function () {
    $this->seed();
    Cache::forget(TrangChu::KHOA_NHO);
    config(['app.xem_thu' => false]);
});

function tranTrangChu(int $so): void
{
    DB::table('settings')->upsert([['name' => TranDangKy::TEN, 'value' => json_encode($so), 'is_secret' => 0, 'updated_at' => time()]], ['name'], ['value']);
}

it('hai tiếng: câu chính, câu giới thiệu, dòng beta, link pháp lý và dòng "Bản …"', function (string $tieng, array $chu) {
    config(['app.release' => '20261204000000-abc1234']);
    $r = $this->withUnencryptedCookie('ngon_ngu', $tieng)->get('/')->assertOk();

    foreach ($chu as $c) {
        $r->assertSee($c, false);
    }

    $r->assertSee('Bản 20261204000000-abc1234')
        ->assertSee(route('dieu-khoan'), false)->assertSee(route('quyen-rieng-tu'), false)
        ->assertSee('<meta name="description"', false)->assertSee('property="og:title"', false)
        ->assertDontSee('đang xây dựng')->assertDontSee('under construction');
})->with([
    'vi' => ['vi', ['Sáng mai ở Đức, bạn sẽ nói gì?', 'từ đã học tự quay lại đúng lúc bạn sắp quên', 'Bản beta: miễn phí']],
    'en' => ['en', ['Tomorrow morning in Germany, what will you say?', 'come back just before you forget them', 'Beta: free, with every feature open']],
]);

it('đăng nhập bật, còn chỗ: nút Tạo tài khoản và Đăng nhập, không có Xem thử', function () {
    $this->withUnencryptedCookie('ngon_ngu', 'vi')->get('/')->assertOk()
        ->assertSee(route('register'), false)->assertSee('Tạo tài khoản')
        ->assertSee(route('login'), false)
        ->assertDontSee('Xem thử ngay');
});

it('đủ trần: không có nút Tạo tài khoản mà có câu báo đủ chỗ; vẫn có Đăng nhập', function () {
    tranTrangChu(1);
    User::factory()->create(['email' => 'that@gmail.com']);

    $this->withUnencryptedCookie('ngon_ngu', 'vi')->get('/')->assertOk()
        ->assertDontSee(route('register'), false)
        ->assertSee(__('auth.beta_du_cho', [], 'vi'))
        ->assertSee(route('login'), false);
});

it('đang xem thử: chỉ có nút Xem thử ngay vào app, không có Tạo tài khoản', function () {
    config(['app.xem_thu' => true]);

    $this->withUnencryptedCookie('ngon_ngu', 'en')->get('/')->assertOk()
        ->assertSee('Try it now')->assertSee(route('app'), false)
        ->assertDontSee(route('register'), false)->assertDontSee('Create an account');
});

it('người học đã đăng nhập thấy Mở app học; khách xem thử không tính là đã đăng nhập', function () {
    $this->actingAs(User::factory()->create());
    $this->withUnencryptedCookie('ngon_ngu', 'vi')->get('/')->assertSee('Mở app học')->assertDontSee('Tạo tài khoản');

    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    $this->withUnencryptedCookie('ngon_ngu', 'vi')->get('/')->assertSee('Xem thử ngay')->assertDontSee('Mở app học');
});

it('số liệu đếm từ database (chỉ nội dung đã xuất bản, không tính thẻ riêng), nhớ đệm một giờ', function () {
    $the = DB::table('cards')->whereNull('deleted_at')->where('status', 'published')->whereNull('owner_user_id')->count();
    $bai = DB::table('grammar_lessons')->whereNull('deleted_at')->where('status', 'published')->count();
    $cau = DB::table('exercises')->whereNull('deleted_at')->where('status', 'published')->count();

    expect(TrangChu::soLieu())->toMatchArray(['the' => $the, 'bai' => $bai, 'cau' => $cau])
        ->and(Cache::has(TrangChu::KHOA_NHO))->toBeTrue();

    // Nội dung đổi trong giờ nhớ đệm: trang chưa đổi số; hết nhớ đệm thì đổi
    DB::table('grammar_lessons')->where('status', 'published')->update(['status' => 'draft']);
    expect(TrangChu::soLieu()['bai'])->toBe($bai);
    Cache::forget(TrangChu::KHOA_NHO);
    expect(TrangChu::soLieu()['bai'])->toBe(0);

    // Đợt 15: số thẻ nằm trong câu của khối "từ trong tấm ảnh", viết theo tiếng
    $this->withUnencryptedCookie('ngon_ngu', 'en')->get('/')
        ->assertSee('Lernbuch has <span data-dem="'.$the.'">'.number_format($the, 0, ',', ',').'</span> cards like these.', false);
});

it('robots.txt do máy chủ dựng: cho dò trang công khai, chặn /admin, /api, /app; dòng Sitemap chỉ khi công tắc bật', function () {
    expect(file_exists(public_path('robots.txt')))->toBeFalse('file tĩnh public/robots.txt che mất route');

    $tat = $this->get('/robots.txt')->assertOk()->assertHeader('Content-Type', 'text/plain; charset=UTF-8')->getContent();
    expect($tat)->toContain('User-agent: *')
        ->toContain("Disallow: /admin\n")->toContain("Disallow: /api\n")->toContain("Disallow: /app\n")
        ->not->toMatch('/^Disallow:\s*\/\s*$/m')->not->toContain('Sitemap:');

    batCongKhai();
    $bat = $this->get('/robots.txt')->assertOk()->getContent();
    expect($bat)->toContain('Sitemap: '.url('/sitemap.xml'))->toContain("Disallow: /admin\n")->toContain("Disallow: /app\n");
});

it('trang chủ theo tiếng: /vi, /en đúng tiếng dù cookie khác; canonical, hreflang, x-default; link đổi tiếng thay cho form', function () {
    $vi = $this->withUnencryptedCookie('ngon_ngu', 'en')->get('/vi')->assertOk()
        ->assertSee('Sáng mai ở Đức, bạn sẽ nói gì?')->assertSee('<html lang="vi"', false)
        ->assertSee('<link rel="canonical" href="'.url('/vi').'">', false)
        ->assertSee('hreflang="en" href="'.url('/en').'"', false)->assertSee('hreflang="x-default" href="'.url('/').'"', false)
        ->assertSee('href="'.url('/en').'" lang="en"', false)->assertDontSee('action="'.route('ngon-ngu').'"', false);
    expect($vi->getCookie('ngon_ngu', false)?->getValue())->toBe('vi');

    $this->withUnencryptedCookie('ngon_ngu', 'vi')->get('/en')->assertOk()->assertSee('Tomorrow morning in Germany, what will you say?')
        ->assertSee('<link rel="canonical" href="'.url('/en').'">', false);

    // Trang "/" giữ form POST đổi tiếng, canonical là "/"
    $this->get('/')->assertOk()->assertSee('<link rel="canonical" href="'.url('/').'">', false)
        ->assertSee('action="'.route('ngon-ngu').'"', false)->assertSee('hreflang="vi" href="'.url('/vi').'"', false);

    $this->get('/xx')->assertNotFound();
    $this->get('/de')->assertNotFound();
});

it('trang chủ theo tiếng: người học đã đăng nhập không bị đổi cookie, không đổi ui_locale', function () {
    $u = User::factory()->create(['ui_locale' => 'en']);
    $r = $this->actingAs($u)->withUnencryptedCookie('ngon_ngu', 'en')->get('/vi')->assertOk()->assertSee('Sáng mai ở Đức, bạn sẽ nói gì?');

    expect($r->getCookie('ngon_ngu', false))->toBeNull()->and($u->fresh()->ui_locale)->toBe('en');
});

it('link Ngữ pháp ở menu và chân trang chủ chỉ có khi trang công khai bật; Bảng giá thì luôn có', function () {
    $dem = fn (string $duong, string $link) => substr_count((string) $this->get($duong)->assertOk()->getContent(), 'href="'.url($link).'"');
    expect($dem('/vi', '/vi/grammatik'))->toBe(0)->and($dem('/vi', '/vi/preise'))->toBe(2);
    batCongKhai();
    expect($dem('/vi', '/vi/grammatik'))->toBe(2)->and($dem('/en', '/en/grammatik'))->toBe(2);
    $this->get('/vi')->assertSee('>Ngữ pháp</a>', false)->assertSee('>Bảng giá</a>', false);
    $this->get('/en')->assertSee('>Grammar</a>', false)->assertSee('>Pricing</a>', false);
});
