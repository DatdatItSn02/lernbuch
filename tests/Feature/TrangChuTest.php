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

it('hai tiếng: câu chính, năm điểm, dòng beta, link pháp lý và dòng "Bản …"', function (string $tieng, array $chu) {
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
    'vi' => ['vi', ['Học tiếng Đức từ A1 đến B2', 'lịch ôn tự điều chỉnh', 'Học được khi mất mạng', 'Bản beta: miễn phí']],
    'en' => ['en', ['Learn German from A1 to B2', 'adapts to your memory', 'Works offline', 'Beta: free, with every feature open']],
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

    expect(TrangChu::soLieu())->toBe(['the' => $the, 'bai' => $bai, 'cau' => $cau])
        ->and(Cache::has(TrangChu::KHOA_NHO))->toBeTrue();

    // Nội dung đổi trong giờ nhớ đệm: trang chưa đổi số; hết nhớ đệm thì đổi
    DB::table('grammar_lessons')->where('status', 'published')->update(['status' => 'draft']);
    expect(TrangChu::soLieu()['bai'])->toBe($bai);
    Cache::forget(TrangChu::KHOA_NHO);
    expect(TrangChu::soLieu()['bai'])->toBe(0);

    $this->withUnencryptedCookie('ngon_ngu', 'en')->get('/')->assertSee('0 grammar lessons')
        ->assertSee(number_format($the, 0, ',', ',').' flashcards');
});

it('robots.txt cho dò trang công khai, chặn /admin, /api, /app', function () {
    $robots = (string) file_get_contents(public_path('robots.txt'));

    expect($robots)->toContain('User-agent: *')
        ->toContain("Disallow: /admin\n")->toContain("Disallow: /api\n")->toContain("Disallow: /app\n")
        ->not->toMatch('/^Disallow:\s*\/\s*$/m');
});
