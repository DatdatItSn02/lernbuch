<?php

use App\Filament\Pages\TrangDangNhapWebsite;
use App\Models\User;
use App\Support\TaiKhoan\TranDangKy;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\Client\Factory as HttpFactory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Livewire\Livewire;

// Cổng beta, mục tự kiểm 6: trần số tài khoản người học trong beta.

beforeEach(function () {
    $this->seed();
    config(['services.google.client_id' => 'id-thu.apps.googleusercontent.com', 'services.google.client_secret' => 'bi-mat-thu']);
});

function datTran(int $so): void
{
    DB::table('settings')->upsert([['name' => TranDangKy::TEN, 'value' => json_encode($so), 'is_secret' => 0, 'updated_at' => time()]], ['name'], ['value']);
}

/** @return array<string, string> */
function dangKyTran(string $email): array
{
    return ['name' => 'Lan', 'email' => $email, 'password' => 'hoc-tieng-duc-1', 'password_confirmation' => 'hoc-tieng-duc-1', 'dong_y' => '1'];
}

/** Một lần vào bằng Google. Http::fake gọi lần hai không thay được giả lập cũ (cái cũ khớp trước), nên tạo lại factory. */
function veGoogleTran($t, string $email): void
{
    Http::swap(new HttpFactory);
    Http::fake([
        'oauth2.googleapis.com/*' => Http::response(['access_token' => 'tok', 'token_type' => 'Bearer']),
        'openidconnect.googleapis.com/*' => Http::response(['sub' => 'sub-'.md5($email), 'email' => $email, 'email_verified' => true, 'name' => 'G']),
    ]);
    $t->get('/dang-nhap/google');
    $t->get('/dang-nhap/google/ve?'.http_build_query(['state' => (string) session('google.state'), 'code' => 'ma']));
}

it('mặc định 200; nhân viên, khách xem thử, tài khoản thử và tài khoản đã xoá không tính', function () {
    expect(TranDangKy::tran())->toBe(200)->and(TranDangKy::dem())->toBe(0);
    User::factory()->create(['email' => 'that@gmail.com']);
    nhanVien('admin');
    User::factory()->create(['email' => 'khach-xem-thu@lernbuch.invalid']);
    User::factory()->create(['email' => 'hoc-may-tinh-1@lernbuch.test']);
    User::factory()->create(['email' => 'a@example.test']);
    User::factory()->create(['email' => 'da-xoa@gmail.com', 'deleted_at' => time()]);
    expect(TranDangKy::dem())->toBe(1);
});

it('dưới trần đăng ký được; đúng trần thì đăng ký bằng email bị chặn, có câu báo, trang đăng ký báo trước', function () {
    datTran(1);
    $this->post('/dang-ky', dangKyTran('mot@gmail.com'))->assertRedirect('/app/khoa-hoc');
    auth()->logout();
    $this->post('/dang-ky', dangKyTran('hai@gmail.com'))->assertSessionHasErrors(['email' => 'Bản beta đã đủ chỗ. Mời bạn quay lại sau.']);
    expect(User::query()->where('email', 'hai@gmail.com')->exists())->toBeFalse()
        ->and(DB::table('consents')->count())->toBe(2);
    $this->get('/dang-ky')->assertOk()->assertSee('Bản beta đã đủ chỗ');
});

it('đúng trần thì lần đầu vào bằng Google bị chặn; người đã có tài khoản vẫn vào', function () {
    $cu = User::factory()->create(['email' => 'cu@gmail.com']);
    datTran(1);
    veGoogleTran($this, 'moi@gmail.com');
    expect(User::query()->where('email', 'moi@gmail.com')->exists())->toBeFalse();
    $this->assertGuest();
    veGoogleTran($this, 'cu@gmail.com');
    $this->assertAuthenticatedAs($cu);
});

it('trần 0 không chặn', function () {
    User::factory()->count(3)->create();
    datTran(0);
    expect(TranDangKy::conCho())->toBeTrue();
    $this->post('/dang-ky', dangKyTran('bon@gmail.com'))->assertRedirect('/app/khoa-hoc');
});

it('giuCho: hết chỗ thì không gọi việc tạo; trong lúc giữ chỗ, dòng settings bị khoá trong giao dịch', function () {
    datTran(1);
    $goi = 0;
    expect(TranDangKy::giuCho(function () use (&$goi) {
        $goi++;
        expect(DB::transactionLevel())->toBeGreaterThan(0);
        User::factory()->create(['email' => 'mot@gmail.com']);

        return 'tao';
    }))->toBe('tao');
    expect(TranDangKy::giuCho(function () use (&$goi) {
        $goi++;

        return 'tao';
    }))->toBeNull()->and($goi)->toBe(1);
});

it('trang quản trị: quản trị cao nhất sửa trần, có nhật ký và dòng x/y; vai trò khác không vào được', function () {
    $nv = nhanVien('super_admin');
    $this->actingAs($nv);
    User::factory()->create(['email' => 'that@gmail.com']);
    $this->get('/admin/dang-nhap-website')->assertOk()->assertSee('Đã có 1/200 tài khoản người học');
    Livewire::test(TrangDangNhapWebsite::class)->callAction('tran', data: ['tran' => 150])->assertHasNoActionErrors();
    expect(TranDangKy::tran())->toBe(150)
        ->and(DB::table('audit_logs')->where('action', 'setting.update')->where('changes', 'like', '%'.TranDangKy::TEN.'%')->exists())->toBeTrue();
    Livewire::test(TrangDangNhapWebsite::class)->callAction('tran', data: ['tran' => -1])->assertHasActionErrors(['tran']);

    $this->actingAs(nhanVien('admin'))->get('/admin/dang-nhap-website')->assertForbidden();
    expect(fn () => TranDangKy::luu(5, nhanVien('admin')))->toThrow(AuthorizationException::class);
});
