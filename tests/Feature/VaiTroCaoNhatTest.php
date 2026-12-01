<?php

use App\Models\Role;
use App\Models\User;
use App\Support\QuanTri\VaiTroCaoNhat;
use Illuminate\Support\Facades\DB;

// Tài khoản quản trị tạo từ bản đầu (chỉ có is_staff) được gán vai trò Quản trị cao nhất một lần; không nới quyền cho ai khác.

/** Nhân viên như lệnh app:create-admin của G0 tạo ra: is_staff, không vai trò. */
function nhanVienCu(array $doi = []): User
{
    $user = User::factory()->create($doi);
    $user->forceFill(['is_staff' => true])->save();

    return $user;
}

beforeEach(fn () => $this->seed());

it('chưa ai là quản trị cao nhất: nhân viên đang hoạt động chưa có vai trò được gán, thấy trang quản trị; có nhật ký', function () {
    $cu = nhanVienCu();
    expect($cu->can('content.edit'))->toBeFalse();

    expect(VaiTroCaoNhat::ganChoTaiKhoanCu())->toBe(1);

    $cu = User::query()->findOrFail($cu->id);
    expect($cu->hasRole(Role::CAO_NHAT))->toBeTrue()->and($cu->can('settings.manage'))->toBeTrue()
        ->and(Role::query()->where('name', Role::CAO_NHAT)->count())->toBe(1);
    $this->actingAs($cu)->get('/admin')->assertOk()->assertSee('Kiểm tra chất lượng')->assertSee('Cài đặt AI');
    $this->actingAs($cu)->get('/admin/cai-dat-ai')->assertOk();

    $nk = dongNhatKy('user.roles');
    expect($nk['actor_id'])->toBeNull()->and((int) $nk['subject_id'])->toBe($cu->id)
        ->and(json_decode((string) $nk['changes'], true))->toEqual(['before' => ['roles' => []], 'after' => ['roles' => ['super_admin']]]);

    // Chạy lại: không làm gì thêm
    expect(VaiTroCaoNhat::ganChoTaiKhoanCu())->toBe(0)
        ->and(DB::table('audit_logs')->where('action', 'user.roles')->count())->toBe(1);
});

it('lỗi trên web thật: nhân viên chưa có vai trò vào được /admin nhưng không thấy mục nào', function () {
    // Mỗi test một lần mở /admin: Filament giữ thanh điều hướng đã dựng trong cùng một tiến trình test
    $this->actingAs(nhanVienCu())->get('/admin')->assertOk()->assertSee('Tổng quan')
        ->assertDontSee('Kiểm tra chất lượng')->assertDontSee('Cài đặt AI');
});

it('không gán cho người học, nhân viên bị khoá, nhân viên đã có vai trò khác', function () {
    $nguoiHoc = User::factory()->create();
    $biKhoa = nhanVienCu(['status' => 'suspended']);
    $bienTap = nhanVien('content_editor');

    expect(VaiTroCaoNhat::ganChoTaiKhoanCu())->toBe(0);

    foreach ([$nguoiHoc, $biKhoa, $bienTap] as $u) {
        expect(User::query()->findOrFail($u->id)->hasRole(Role::CAO_NHAT))->toBeFalse();
    }
    expect(User::query()->findOrFail($bienTap->id)->getRoleNames()->all())->toBe(['content_editor'])
        ->and(DB::table('audit_logs')->where('action', 'user.roles')->count())->toBe(0);
});

it('đã có người giữ vai trò Quản trị cao nhất thì nhân viên chưa có vai trò giữ nguyên', function () {
    nhanVien(Role::CAO_NHAT);
    $cu = nhanVienCu();

    expect(VaiTroCaoNhat::ganChoTaiKhoanCu())->toBe(0)
        ->and(User::query()->findOrFail($cu->id)->getRoleNames()->all())->toBe([]);
});

it('database chưa nạp vai trò: tạo vai trò rồi gán; không có nhân viên nào thì không tạo gì', function () {
    DB::table('model_has_roles')->delete();
    DB::table('role_has_permissions')->delete();
    DB::table('roles')->delete();

    expect(VaiTroCaoNhat::ganChoTaiKhoanCu())->toBe(0)->and(DB::table('roles')->count())->toBe(0);

    $cu = nhanVienCu();
    expect(VaiTroCaoNhat::ganChoTaiKhoanCu())->toBe(1)
        ->and(User::query()->findOrFail($cu->id)->hasRole(Role::CAO_NHAT))->toBeTrue();
});
