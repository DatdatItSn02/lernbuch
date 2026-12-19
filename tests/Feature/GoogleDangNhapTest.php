<?php

use App\Models\SocialAccount;
use App\Models\User;
use App\Support\TaiKhoan\DongY;
use App\Support\TaiKhoan\XoaTaiKhoan;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Factory as HttpFactory;
use Illuminate\Http\Client\Request as YeuCauHttp;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

// G3 tuần 8, mục tự kiểm 2, 3: đăng nhập Google viết tay (OAuth 2.0 kiểu mã), Http::fake thay Google.

beforeEach(function () {
    $this->seed();
    config(['services.google.client_id' => 'id-thu.apps.googleusercontent.com', 'services.google.client_secret' => 'bi-mat-thu']);
});

/** @param array<string, mixed> $doi */
function nguoiGoogle(array $doi = []): array
{
    return array_merge(['sub' => '1098765432101', 'email' => 'Mai.Google@Example.com', 'email_verified' => true, 'name' => 'Mai Google'], $doi);
}

/** @param array<string, mixed>|null $info null = không cần giả Google (lỗi trước bước gọi) */
function giaGoogle(?array $info, int $maToken = 200, int $maNguoi = 200): void
{
    Http::fake([
        'oauth2.googleapis.com/*' => Http::response($maToken === 200 ? ['access_token' => 'tok-thu', 'token_type' => 'Bearer'] : ['error' => 'invalid_grant'], $maToken),
        'openidconnect.googleapis.com/*' => Http::response($info ?? [], $maNguoi),
    ]);
}

/** Bấm nút Google rồi Google trả về với mã: trả câu trả lời của /dang-nhap/google/ve. */
function veTuGoogle(TestCase $t, array $thamSo = ['code' => 'ma-thu']): TestResponse
{
    $t->get('/dang-nhap/google')->assertRedirect();
    $state = (string) session('google.state');

    return $t->get('/dang-nhap/google/ve?'.http_build_query(['state' => $state, ...$thamSo]));
}

it('chuyển sang Google với đủ tham số và lưu state', function () {
    $dich = $this->get('/dang-nhap/google')->assertRedirect()->headers->get('Location');
    parse_str((string) parse_url((string) $dich, PHP_URL_QUERY), $q);

    expect($dich)->toStartWith('https://accounts.google.com/o/oauth2/v2/auth?')
        ->and($q)->toMatchArray([
            'client_id' => 'id-thu.apps.googleusercontent.com',
            'redirect_uri' => route('google.ve'),
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'prompt' => 'select_account',
        ])
        ->and($q['state'])->toBe(session('google.state'))->and(strlen($q['state']))->toBe(40);
});

it('tắt khi thiếu mã hoặc đang xem thử: cả hai đường 404, trang đăng nhập không có nút', function (string $ca) {
    match ($ca) {
        'thieu_id' => config(['services.google.client_id' => '']),
        'thieu_bi_mat' => config(['services.google.client_secret' => null]),
        'xem_thu' => config(['app.xem_thu' => true]),
    };

    $this->get('/dang-nhap/google')->assertNotFound();
    $this->get('/dang-nhap/google/ve?state=a&code=b')->assertNotFound();

    if ($ca !== 'xem_thu') {
        $this->get('/dang-nhap')->assertOk()->assertDontSee('Tiếp tục với Google');
    }
})->with(['thieu_id', 'thieu_bi_mat', 'xem_thu']);

it('có mã thì trang đăng nhập và đăng ký có nút Google và câu đồng ý', function () {
    $this->get('/dang-nhap')->assertOk()->assertSee('Tiếp tục với Google')->assertSee(route('google.chuyen'), false)->assertSee(route('dieu-khoan'), false);
    $this->get('/dang-ky')->assertOk()->assertSee('Tiếp tục với Google');
});

it('state sai, thiếu, dùng lại lần hai: báo lỗi, không tạo người', function () {
    giaGoogle(nguoiGoogle());
    $truoc = User::query()->count();

    $this->get('/dang-nhap/google');
    $this->get('/dang-nhap/google/ve?state=sai&code=x')->assertRedirect('/dang-nhap')->assertSessionHasErrors(['email' => __('auth.google_loi')]);

    // state đã bị lấy ra ở lần trên: dùng lại cũng hỏng
    $this->get('/dang-nhap/google');
    $state = (string) session('google.state');
    $this->get('/dang-nhap/google/ve?state='.$state.'&code=x')->assertRedirect('/app/khoa-hoc');
    Auth::logout();
    $this->get('/dang-nhap/google/ve?state='.$state.'&code=x')->assertRedirect('/dang-nhap')->assertSessionHasErrors('email');

    $this->get('/dang-nhap/google/ve?code=x')->assertRedirect('/dang-nhap')->assertSessionHasErrors('email');
    expect(User::query()->count())->toBe($truoc + 1);
});

it('người dùng bấm huỷ ở Google: google_huy, không gọi Google', function () {
    Http::fake();
    veTuGoogle($this, ['error' => 'access_denied'])->assertRedirect('/dang-nhap')->assertSessionHasErrors(['email' => __('auth.google_huy')]);
    Http::assertNothingSent();
    $this->assertGuest();
});

it('Google lỗi (token 400, userinfo 500, lỗi mạng): google_loi, không tạo người', function (string $ca) {
    $truoc = User::query()->count();
    match ($ca) {
        'token' => giaGoogle(nguoiGoogle(), 400),
        'nguoi' => giaGoogle(nguoiGoogle(), 200, 500),
        'mang' => Http::fake(fn () => throw new ConnectionException('hết giờ')),
    };

    veTuGoogle($this)->assertRedirect('/dang-nhap')->assertSessionHasErrors(['email' => __('auth.google_loi')]);
    $this->assertGuest();
    expect(User::query()->count())->toBe($truoc);
})->with(['token', 'nguoi', 'mang']);

it('người mới: tạo tài khoản đã xác minh, không mật khẩu, có liên kết, hai dòng đồng ý, tiếng đúng, có lịch sử đăng nhập', function () {
    giaGoogle(nguoiGoogle());

    veTuGoogle($this)->assertRedirect('/app/khoa-hoc');

    $u = User::query()->where('email', 'mai.google@example.com')->firstOrFail();
    $this->assertAuthenticatedAs($u);
    expect($u->name)->toBe('Mai Google')
        ->and($u->password)->toBeNull()
        ->and($u->email_verified_at)->not->toBeNull()
        ->and($u->ui_locale)->toBe('vi')
        ->and(SocialAccount::query()->where('user_id', $u->id)->first()?->only(['provider', 'provider_user_id', 'email']))
        ->toBe(['provider' => 'google', 'provider_user_id' => '1098765432101', 'email' => 'mai.google@example.com'])
        ->and(DongY::daDongY($u))->toBeTrue()
        ->and(DB::table('login_events')->where('user_id', $u->id)->where('event', 'login')->exists())->toBeTrue();

    Http::assertSent(fn (YeuCauHttp $r) => $r->url() === 'https://oauth2.googleapis.com/token'
        && $r['code'] === 'ma-thu' && $r['grant_type'] === 'authorization_code' && $r['client_secret'] === 'bi-mat-thu' && $r['redirect_uri'] === route('google.ve'));
    Http::assertSent(fn (YeuCauHttp $r) => str_starts_with($r->url(), 'https://openidconnect.googleapis.com/v1/userinfo') && $r->hasHeader('Authorization', 'Bearer tok-thu'));
});

it('người mới không có tên ở Google: lấy phần trước @; đăng ký khi đang dùng tiếng Anh thì ui_locale = en', function () {
    giaGoogle(nguoiGoogle(['name' => '', 'email' => 'anna.k@example.com']));
    $this->withUnencryptedCookie('ngon_ngu', 'en');

    veTuGoogle($this)->assertRedirect('/app/khoa-hoc');
    $u = User::query()->where('email', 'anna.k@example.com')->firstOrFail();
    expect($u->name)->toBe('anna.k')->and($u->ui_locale)->toBe('en');
});

it('đã liên kết: đăng nhập đúng người, không tạo thêm; gọi lại cùng sub không nhân đôi liên kết; email đổi thì cập nhật', function () {
    giaGoogle(nguoiGoogle());
    veTuGoogle($this);
    $u = User::query()->where('email', 'mai.google@example.com')->firstOrFail();
    Auth::logout();
    $soNguoi = User::query()->count();

    // Http::fake cộng dồn, cái đăng ký trước được dùng trước: thay bộ gọi mới rồi giả lại
    Http::swap(new HttpFactory);
    giaGoogle(nguoiGoogle(['email' => 'mai.moi@example.com']));
    veTuGoogle($this)->assertRedirect('/app');

    $this->assertAuthenticatedAs($u);
    expect(User::query()->count())->toBe($soNguoi)
        ->and(SocialAccount::query()->where('provider_user_id', '1098765432101')->count())->toBe(1)
        ->and(SocialAccount::query()->where('provider_user_id', '1098765432101')->value('email'))->toBe('mai.moi@example.com');
});

it('email trùng người cũ chưa liên kết: liên kết vào người đó, xác minh email nếu chưa; mật khẩu giữ nguyên', function () {
    $cu = User::factory()->unverified()->create(['email' => 'mai.google@example.com']);
    giaGoogle(nguoiGoogle());

    veTuGoogle($this)->assertRedirect('/app');

    $this->assertAuthenticatedAs($cu);
    $cu->refresh();
    expect($cu->email_verified_at)->not->toBeNull()
        ->and($cu->password)->not->toBeNull()
        ->and(SocialAccount::query()->where('user_id', $cu->id)->exists())->toBeTrue()
        ->and(User::query()->where('email', 'mai.google@example.com')->count())->toBe(1);
});

it('nhân viên không vào bằng Google, kể cả khi đã có liên kết', function () {
    $nv = nhanVien('admin', ['email' => 'mai.google@example.com']);
    giaGoogle(nguoiGoogle());

    veTuGoogle($this)->assertRedirect('/dang-nhap')->assertSessionHasErrors(['email' => __('auth.google_nhan_vien')]);
    $this->assertGuest();
    expect(SocialAccount::query()->count())->toBe(0);

    SocialAccount::query()->create(['user_id' => $nv->id, 'provider' => 'google', 'provider_user_id' => '1098765432101', 'email' => $nv->email]);
    veTuGoogle($this)->assertSessionHasErrors(['email' => __('auth.google_nhan_vien')]);
    $this->assertGuest();
});

it('email Google chưa xác minh, thiếu sub: từ chối, không tạo người', function (array $doi) {
    $truoc = User::query()->count();
    giaGoogle(nguoiGoogle($doi));

    veTuGoogle($this)->assertRedirect('/dang-nhap')->assertSessionHasErrors(['email' => __('auth.google_chua_xac_minh')]);
    expect(User::query()->count())->toBe($truoc);
})->with([
    'chưa xác minh' => [['email_verified' => false]],
    'xác minh là chuỗi' => [['email_verified' => 'true']],
    'thiếu sub' => [['sub' => '']],
]);

it('tài khoản bị khoá, đang chờ xoá: đúng lời báo, không đăng nhập', function (string $trangThai, string $ma) {
    User::factory()->create(['email' => 'mai.google@example.com'])->forceFill(['status' => $trangThai])->save();
    giaGoogle(nguoiGoogle());

    veTuGoogle($this)->assertRedirect('/dang-nhap')->assertSessionHasErrors(['email' => __('auth.'.$ma)]);
    $this->assertGuest();
})->with([
    ['suspended', 'bi_khoa'],
    [XoaTaiKhoan::CHO_XOA, 'cho_xoa'],
]);

it('quá trần tạo tài khoản của mạng này: google_qua_nhieu, người đã có vẫn vào được', function () {
    for ($i = 0; $i < 5; $i++) {
        RateLimiter::hit('dang-ky:127.0.0.1', 3600);
    }
    giaGoogle(nguoiGoogle());
    veTuGoogle($this)->assertSessionHasErrors(['email' => __('auth.google_qua_nhieu')]);
    expect(User::query()->where('email', 'mai.google@example.com')->exists())->toBeFalse();

    User::factory()->create(['email' => 'mai.google@example.com']);
    veTuGoogle($this)->assertRedirect('/app');
});
