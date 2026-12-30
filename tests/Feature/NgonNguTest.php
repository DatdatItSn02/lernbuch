<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Notifications\XacMinhEmail;
use App\Support\LoiApi;
use App\Support\NgonNgu;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

// Đa ngôn ngữ: G1 (mục tự kiểm 19) chuẩn bị theo tài khoản; G3 tuần 2 (mục tự kiểm 1, 2): tiếng Anh mặc định, tiếng Việt là lựa chọn,
// cookie ngon_ngu cho người chưa đăng nhập, trang quản trị luôn tiếng Việt. Thiếu bản dịch thì hiện tiếng Việt, không hiện mã khoá.

it('trang app học đặt <html lang> theo ngôn ngữ giao diện và có mã CSRF cho nút đăng xuất', function () {
    $user = User::factory()->create();
    $this->actingAs($user)->get('/app/hom-nay')->assertOk()
        ->assertSee('<html lang="vi"', false)
        ->assertSee('<meta name="csrf-token" content="', false);
});

it('chọn ngôn ngữ chưa có bản dịch (vd tiếng Trung): trang, API và email theo tiếng mặc định', function () {
    $user = User::factory()->create(['ui_locale' => 'zh']);

    expect(NgonNgu::giaoDien())->toBe(['en', 'vi'])
        ->and($user->preferredLocale())->toBe('vi');
    $this->actingAs($user)->get('/app/hom-nay')->assertSee('<html lang="vi"', false);
    $this->getJson('/api/v1/toi')->assertJsonPath('data.ui_locale', 'vi');
    $this->putJson('/api/v1/toi/ho-so', ['goal' => 'work'])->assertStatus(422)
        ->assertJsonPath('errors.goal.0', 'Chưa có khoá học nào để chọn mục tiêu và trình độ.');

    // Web thật: tiếng mặc định là tiếng Anh
    config(['app.ngon_ngu_mac_dinh' => 'en']);
    expect($user->preferredLocale())->toBe('en');
});

it('tiếng Anh: trang, API, email bằng tiếng Anh; chữ còn thiếu bản dịch hiện tiếng Việt, không bao giờ hiện mã khoá', function () {
    $user = User::factory()->unverified()->create(['ui_locale' => 'en']);

    $this->actingAs($user)->get('/xac-minh-email')->assertOk()->assertSee('<html lang="en"', false)->assertSee('Verify your email');
    $this->getJson('/api/v1/toi')->assertStatus(403)->assertJsonPath('message', 'Please verify your email before you start learning.');
    $user->forceFill(['email_verified_at' => now()])->save();
    $this->getJson('/api/v1/toi')->assertJsonPath('data.ui_locale', 'en');
    $loi = $this->putJson('/api/v1/toi/ho-so', ['goal' => 'work'])->assertStatus(422)->json('errors.goal.0');
    expect($loi)->toBe('There is no course yet to set a goal and level for.');

    App::setLocale($user->preferredLocale());
    $thu = (new XacMinhEmail)->toMail($user);
    expect(App::getLocale())->toBe('en')
        ->and($thu->subject)->toBe('Verify your Lernbuch email')
        ->and($thu->actionText)->toBe('Verify email');

    // Khoá chỉ có ở tiếng Việt: lùi về tiếng Việt, không hiện mã khoá
    app('translator')->addLines(['api.chi_co_tieng_viet' => 'Chỉ có tiếng Việt.'], 'vi');
    expect(__('api.chi_co_tieng_viet'))->toBe('Chỉ có tiếng Việt.');
});

it('bài ngữ pháp và bộ bài tập có ngôn ngữ giải thích, mặc định tiếng Việt; cùng slug được có bản giải thích khác', function () {
    $bay = now()->getTimestamp();
    $bai = fn (array $doi = []) => DB::table('grammar_lessons')->insert($doi + [
        'lang' => 'de', 'slug' => 'perfekt', 'title' => 'Perfekt', 'blocks' => '[]', 'created_at' => $bay,
    ]);

    $bai();
    expect(DB::table('grammar_lessons')->value('base_lang'))->toBe('vi');
    $bai(['base_lang' => 'en', 'title' => 'Perfect tense']);
    expect(DB::table('grammar_lessons')->where('slug', 'perfekt')->count())->toBe(2);
    expect(fn () => $bai())->toThrow(UniqueConstraintViolationException::class);

    DB::table('exercise_sets')->insert(['lang' => 'de', 'slug' => 'so-nhieu-1', 'title' => 'Số nhiều 1', 'section' => 'plural', 'created_at' => $bay]);
    expect(DB::table('exercise_sets')->value('base_lang'))->toBe('vi');
});

it('thông báo AI và chấm phát âm bằng tiếng Anh: có đủ bản dịch, không hiện mã khoá', function () {
    $chuViet = require lang_path('vi/api.php');
    $chuAnh = require lang_path('en/api.php');
    $ma = array_values(array_filter(array_keys($chuViet), fn (string $k) => str_starts_with($k, 'ai_') || str_starts_with($k, 'phat_am_')));
    expect(count($ma))->toBeGreaterThan(20);

    App::setLocale('en');
    foreach ($ma as $k) {
        $message = LoiApi::json($k, 400)->getData(true)['message'];
        expect($message)->toBe($chuAnh[$k], $k)->not->toBe("api.{$k}")->not->toBe($chuViet[$k]);
    }

    // Một lượt thật qua API: AI tắt, người học chọn tiếng Anh
    $this->seed();
    (new NoiDungThuSeeder)->tao();
    batAi(['enabled' => false]);
    $this->actingAs(nguoiHocAi(['ui_locale' => 'en']));
    giaiThich(theMau('das Brötchen'))->assertStatus(503)
        ->assertJsonPath('code', 'ai_tam_tat')
        ->assertJsonPath('message', 'AI is turned off for now. Everything else works as usual.');
});

// ---- G3 tuần 2: luật chọn tiếng (mục tự kiểm 1) ----

it('mặc định ghi trong config/app.php là tiếng Anh; test chạy với NGON_NGU_MAC_DINH=vi', function () {
    expect((string) file_get_contents(config_path('app.php')))->toContain("'ngon_ngu_mac_dinh' => env('NGON_NGU_MAC_DINH', 'en')")
        ->and(config('app.ngon_ngu_mac_dinh'))->toBe('vi')
        ->and(config('app.locale'))->toBe('vi')->and(config('app.fallback_locale'))->toBe('vi');
});

it('khách chưa chọn: tiếng Anh dù trình duyệt để tiếng Việt hay tiếng Đức; ghi cookie ngon_ngu không mã hoá', function (string $trinhDuyet) {
    config(['app.ngon_ngu_mac_dinh' => 'en']);

    $this->withHeader('Accept-Language', $trinhDuyet)->get('/')->assertOk()
        ->assertSee('<html lang="en"', false)
        ->assertCookie('ngon_ngu', 'en', false)
        ->assertSee('Tomorrow morning in Germany, what will you say?');
})->with(['vi-VN,vi;q=0.9', 'de-DE,de;q=0.9']);

it('khách có cookie: theo cookie, không ghi lại cookie; cookie lạ bị bỏ qua và ghi lại tiếng mặc định', function () {
    config(['app.ngon_ngu_mac_dinh' => 'en']);

    $this->withUnencryptedCookie('ngon_ngu', 'vi')->get('/dang-nhap')->assertOk()
        ->assertSee('<html lang="vi"', false)->assertCookieMissing('ngon_ngu');
    $this->withUnencryptedCookie('ngon_ngu', 'xx')->get('/dang-nhap')->assertOk()
        ->assertSee('<html lang="en"', false)->assertCookie('ngon_ngu', 'en', false);
});

it('người đã đăng nhập: theo tiếng của tài khoản, cookie không thắng; cookie được ghi lại cho khớp', function () {
    config(['app.ngon_ngu_mac_dinh' => 'en']);
    $user = User::factory()->create(['ui_locale' => 'vi']);

    $this->actingAs($user)->withUnencryptedCookie('ngon_ngu', 'en')->get('/app/hom-nay')->assertOk()
        ->assertSee('<html lang="vi"', false)->assertCookie('ngon_ngu', 'vi', false);
    $this->withUnencryptedCookie('ngon_ngu', 'en')->getJson('/api/v1/toi')->assertJsonPath('data.ui_locale', 'vi');
});

it('trang quản trị luôn tiếng Việt, kể cả nhân viên chọn tiếng Anh; không ghi cookie', function () {
    config(['app.ngon_ngu_mac_dinh' => 'en']);
    $this->seed();
    $nv = nhanVien('admin', ['ui_locale' => 'en']);

    $this->actingAs($nv)->get('/admin')->assertOk()->assertSee('<html', false)->assertSee('lang="vi"', false)->assertCookieMissing('ngon_ngu');

    // Request cập nhật của Livewire gửi từ trang quản trị: nhận ra qua Referer; request từ app học thì không
    $tu = fn (string $truoc) => tap(Request::create('/livewire/update', 'POST'), fn (Request $r) => $r->headers->set('referer', 'https://lernbuch.test'.$truoc));
    expect(NgonNgu::laQuanTri($tu('/admin/tro-giup')))->toBeTrue()
        ->and(NgonNgu::laQuanTri($tu('/admin')))->toBeTrue()
        ->and(NgonNgu::laQuanTri($tu('/app/hom-nay')))->toBeFalse()
        ->and(NgonNgu::laQuanTri($tu('/administrator')))->toBeFalse()
        ->and(NgonNgu::laQuanTri(Request::create('/admin/login')))->toBeTrue()
        ->and(NgonNgu::cuaRequest($tu('/admin/tro-giup')))->toBe('vi');
});

// ---- G3 tuần 2: đổi tiếng (mục tự kiểm 2) ----

it('PUT /toi/ho-so đổi tiếng: người thật lưu vào tài khoản và có cookie; mã lạ 422', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->putJson('/api/v1/toi/ho-so', ['ui_locale' => 'en'])->assertOk()
        ->assertJsonPath('data.ui_locale', 'en')->assertCookie('ngon_ngu', 'en', false);
    expect($user->fresh()->ui_locale)->toBe('en');

    $this->putJson('/api/v1/toi/ho-so', ['ui_locale' => 'fr'])->assertStatus(422)->assertJsonValidationErrors('ui_locale');
    expect($user->fresh()->ui_locale)->toBe('en');
});

it('khách xem thử đổi tiếng: không đổi tài khoản khách dùng chung, chỉ ghi cookie; lần sau theo cookie', function () {
    $this->seed();
    config(['app.xem_thu' => true]);

    $this->putJson('/api/v1/toi/ho-so', ['ui_locale' => 'en'])->assertOk()
        ->assertJsonPath('data.ui_locale', 'en')->assertCookie('ngon_ngu', 'en', false);
    expect(User::query()->where('email', KhachXemThu::EMAIL)->value('ui_locale'))->toBe('vi');

    Auth::forgetGuards();
    $this->withCredentials()->withUnencryptedCookie('ngon_ngu', 'en')->getJson('/api/v1/toi')->assertJsonPath('data.ui_locale', 'en')->assertJsonPath('data.guest', true);
    Auth::forgetGuards();
    $this->unencryptedCookies = [];
    $this->getJson('/api/v1/toi')->assertJsonPath('data.ui_locale', 'vi');
});

it('POST /ngon-ngu: khách thì ghi cookie rồi quay lại trang trước; người thật lưu vào tài khoản; mã lạ 422', function () {
    $this->from('/dang-nhap')->post('/ngon-ngu', ['ma' => 'en'])->assertRedirect('/dang-nhap')->assertCookie('ngon_ngu', 'en', false);
    $this->post('/ngon-ngu', ['ma' => 'fr'])->assertStatus(422);
    $this->post('/ngon-ngu', [])->assertStatus(422);

    $user = User::factory()->create();
    $this->actingAs($user)->from('/')->post('/ngon-ngu', ['ma' => 'en'])->assertRedirect('/')->assertCookie('ngon_ngu', 'en', false);
    expect($user->fresh()->ui_locale)->toBe('en');
});

it('đăng ký khi đang dùng tiếng Anh: tài khoản mới có ui_locale = en, thư xác minh bằng tiếng Anh', function () {
    $this->seed();
    Notification::fake();

    $this->withUnencryptedCookie('ngon_ngu', 'en')->post('/dang-ky', [
        'name' => 'Anna', 'email' => 'anna@example.com', 'password' => 'hoc-tieng-duc-1', 'password_confirmation' => 'hoc-tieng-duc-1', 'dong_y' => '1',
    ])->assertRedirect('/app/khoa-hoc');

    $user = User::query()->where('email', 'anna@example.com')->firstOrFail();
    expect($user->ui_locale)->toBe('en');
    Notification::assertSentTo($user, XacMinhEmail::class, fn ($n, $kenh, $nguoi, $tieng) => $tieng === 'en');

    // Đăng ký không có cookie (test mặc định tiếng Việt): tài khoản tiếng Việt
    Auth::logout();
    $this->unencryptedCookies = [];
    $this->post('/dang-ky', ['name' => 'Lan', 'email' => 'lan@example.com', 'password' => 'hoc-tieng-duc-1', 'password_confirmation' => 'hoc-tieng-duc-1', 'dong_y' => '1']);
    expect(User::query()->where('email', 'lan@example.com')->value('ui_locale'))->toBe('vi');
});
