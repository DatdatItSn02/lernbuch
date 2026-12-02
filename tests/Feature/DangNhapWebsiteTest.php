<?php

use App\Filament\Pages\TrangDangNhapWebsite;
use App\Http\Middleware\KhachXemThu;
use App\Models\Role;
use App\Models\User;
use App\Support\QuanTri\DangNhapWebsite;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// G3 tuần 2, mục tự kiểm 10: quản trị cao nhất bật, tắt đăng nhập của website ở trang quản trị (bảng settings), không cần deploy.
// Chưa ai bấm thì theo XEM_THU. Trang quản trị không phụ thuộc.

beforeEach(fn () => $this->seed());

/** Ghi thẳng dòng trạng thái (giá trị JSON bất kỳ, kể cả giá trị lạ). */
function datDongDangNhap(mixed $gt): void
{
    DB::table('settings')->upsert(
        [['name' => DangNhapWebsite::TEN, 'value' => json_encode($gt), 'is_secret' => 0, 'updated_at' => time(), 'updated_by' => null]],
        ['name'],
        ['value', 'updated_at', 'updated_by'],
    );
}

it('chưa có dòng trong settings: theo XEM_THU, cả hai giá trị', function () {
    config(['app.xem_thu' => false]);
    expect(DangNhapWebsite::bat())->toBeTrue()->and(DangNhapWebsite::nguon())->toBe('env')->and(KhachXemThu::bat())->toBeFalse()
        ->and(DangNhapWebsite::lanSuaCuoi())->toBeNull();

    config(['app.xem_thu' => true]);
    expect(DangNhapWebsite::bat())->toBeFalse()->and(KhachXemThu::bat())->toBeTrue();
});

it('có dòng: dòng thắng cấu hình cả hai chiều', function () {
    // Cấu hình là xem thử, dòng bật đăng nhập: app đòi đăng nhập, trang đăng nhập mở
    config(['app.xem_thu' => true]);
    datDongDangNhap(true);
    expect(DangNhapWebsite::nguon())->toBe('quan_tri');
    $this->get('/app/hom-nay')->assertRedirect('/dang-nhap');
    $this->getJson('/api/v1/toi')->assertUnauthorized();
    $this->get('/dang-nhap')->assertOk();

    // Cấu hình là đăng nhập, dòng tắt đăng nhập: khách vào được, trang đăng nhập về trang chủ
    config(['app.xem_thu' => false]);
    datDongDangNhap(false);
    Auth::forgetGuards();
    $this->get('/app/hom-nay')->assertOk();
    Auth::forgetGuards();
    $this->getJson('/api/v1/toi')->assertOk()->assertJsonPath('data.guest', true);
    Auth::forgetGuards();
    $this->get('/dang-nhap')->assertRedirect('/');
});

it('giá trị lạ trong dòng thì theo cấu hình', function (mixed $la) {
    datDongDangNhap($la);

    config(['app.xem_thu' => true]);
    expect(DangNhapWebsite::bat())->toBeFalse()->and(DangNhapWebsite::nguon())->toBe('env');
    config(['app.xem_thu' => false]);
    expect(DangNhapWebsite::bat())->toBeTrue();
})->with(['chuỗi' => ['bat'], 'số' => [1], 'null' => [null], 'mảng' => [[true]]]);

it('quản trị cao nhất: mở được trang, thấy mục trong thanh điều hướng và trạng thái theo cấu hình ban đầu', function () {
    config(['app.xem_thu' => true]);
    $this->actingAs(nhanVien(Role::CAO_NHAT))->get('/admin')->assertOk()->assertSee('Đăng nhập của website');
    $this->get('/admin/dang-nhap-website')->assertOk()
        ->assertSee('data-trang-thai="tat"', false)
        ->assertSee('Đang theo cấu hình ban đầu của máy chủ')
        ->assertSee('Bật đăng nhập');
});

it('vai trò khác (kể cả admin có settings.manage) và người học: 403, không thấy mục', function () {
    $admin = nhanVien('admin');
    $admin->givePermissionTo('settings.manage');
    $this->actingAs($admin)->get('/admin')->assertOk()->assertDontSee('Đăng nhập của website');
    $this->get('/admin/dang-nhap-website')->assertForbidden();
    $this->actingAs(nhanVien('content_editor'))->get('/admin/dang-nhap-website')->assertForbidden();
    $this->actingAs(User::factory()->create())->get('/admin/dang-nhap-website')->assertForbidden();
});

it('bấm nút: đổi trạng thái, dòng settings có người sửa, nhật ký có trước và sau; bấm lần nữa đổi lại', function () {
    config(['app.xem_thu' => true]);
    $cao = nhanVien(Role::CAO_NHAT, ['name' => 'Quản trị Đạt']);
    $this->actingAs($cao, 'web');

    Livewire::test(TrangDangNhapWebsite::class)->assertActionHasLabel('doi', 'Bật đăng nhập')->callAction('doi')->assertNotified('Đã bật đăng nhập');

    expect(DangNhapWebsite::bat())->toBeTrue()->and(DangNhapWebsite::nguon())->toBe('quan_tri');
    $dong = DB::table('settings')->where('name', DangNhapWebsite::TEN)->first();
    expect((int) $dong->updated_by)->toBe($cao->id)->and(json_decode((string) $dong->value, true))->toBeTrue()
        ->and(DangNhapWebsite::lanSuaCuoi()['ten'] ?? null)->toBe('Quản trị Đạt');
    expect(json_decode((string) dongNhatKy('setting.update')['changes'], true))
        ->toEqual(['before' => [DangNhapWebsite::TEN => false], 'after' => [DangNhapWebsite::TEN => true]]);

    Livewire::test(TrangDangNhapWebsite::class)->assertActionHasLabel('doi', 'Tắt đăng nhập')->callAction('doi')->assertNotified('Đã tắt đăng nhập');
    expect(DangNhapWebsite::bat())->toBeFalse()
        ->and(DB::table('audit_logs')->where('action', 'setting.update')->count())->toBe(2);
    $this->get('/admin/dang-nhap-website')->assertSee('data-trang-thai="tat"', false)->assertDontSee('Đang theo cấu hình ban đầu')->assertSee('Đổi lần cuối: Quản trị Đạt');
});

it('lưu bằng người không phải quản trị cao nhất: ném lỗi, không ghi gì; lưu cùng giá trị thì không ghi nhật ký', function () {
    $admin = nhanVien('admin');
    $this->actingAs($admin, 'web');
    expect(fn () => DangNhapWebsite::luu(true, $admin))->toThrow(AuthorizationException::class);
    expect(DB::table('settings')->where('name', DangNhapWebsite::TEN)->exists())->toBeFalse()
        ->and(DB::table('audit_logs')->where('action', 'setting.update')->count())->toBe(0);

    // Quản trị cao nhất lưu đúng giá trị đang theo cấu hình: ghi dòng (từ nay theo trang quản trị) nhưng không có nhật ký đổi
    config(['app.xem_thu' => false]);
    $cao = nhanVien(Role::CAO_NHAT);
    $this->actingAs($cao, 'web');
    DangNhapWebsite::luu(true, $cao);
    DangNhapWebsite::luu(true, $cao);
    expect(DangNhapWebsite::nguon())->toBe('quan_tri')
        ->and(DB::table('audit_logs')->where('action', 'setting.update')->count())->toBe(0);
});

it('đăng nhập của website đang tắt: trang đăng nhập quản trị vẫn mở; quản trị cao nhất vẫn bật lại được', function () {
    datDongDangNhap(false);

    $this->get('/admin/login')->assertOk();

    $this->actingAs(nhanVien(Role::CAO_NHAT), 'web');
    Livewire::test(TrangDangNhapWebsite::class)->callAction('doi')->assertNotified('Đã bật đăng nhập');
    expect(DangNhapWebsite::bat())->toBeTrue();
});
