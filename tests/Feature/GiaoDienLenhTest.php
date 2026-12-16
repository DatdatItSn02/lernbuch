<?php

use App\Models\Role;
use App\Models\User;
use App\Support\GiaoDien;
use Illuminate\Support\Facades\DB;

// Giao diện L, đợt 6: lệnh app:giao-dien đổi giao diện chung trên máy chủ (workflow giao-dien), ghi tên quản trị cao nhất.

beforeEach(function () {
    $this->seed();
});

it('bật l: ghi giao diện, tên người sửa, nhật ký; chạy lại không thêm nhật ký; về cu thì thêm một dòng', function () {
    $cao = nhanVien(Role::CAO_NHAT, ['name' => 'Quản trị Đạt']);

    $this->artisan('app:giao-dien', ['ma' => 'l'])->expectsOutputToContain('Giao diện chung: cu → l')->assertSuccessful();
    expect(GiaoDien::chung())->toBe('l')
        ->and(GiaoDien::lanSuaCuoi()['ten'] ?? null)->toBe('Quản trị Đạt');
    $dong = dongNhatKy('setting.update');
    expect((int) $dong['actor_id'])->toBe($cao->id)
        ->and(json_decode((string) $dong['changes'], true))->toEqual(['before' => [GiaoDien::TEN => 'cu'], 'after' => [GiaoDien::TEN => 'l']]);

    $this->artisan('app:giao-dien', ['ma' => 'l'])->assertSuccessful();
    expect(DB::table('audit_logs')->where('action', 'setting.update')->count())->toBe(1);

    $this->artisan('app:giao-dien', ['ma' => 'cu'])->expectsOutputToContain('Giao diện chung: l → cu')->assertSuccessful();
    expect(GiaoDien::chung())->toBe('cu')
        ->and(DB::table('audit_logs')->where('action', 'setting.update')->count())->toBe(2);
});

it('hai quản trị cao nhất: ghi tên người có id nhỏ hơn', function () {
    $dau = nhanVien(Role::CAO_NHAT, ['name' => 'Người đầu']);
    nhanVien(Role::CAO_NHAT, ['name' => 'Người sau']);

    $this->artisan('app:giao-dien', ['ma' => 'l'])->expectsOutputToContain('ghi tên Người đầu')->assertSuccessful();
    expect(GiaoDien::lanSuaCuoi()['ten'] ?? null)->toBe('Người đầu')
        ->and((int) dongNhatKy('setting.update')['actor_id'])->toBe($dau->id);
});

it('--thu: in sẽ đổi gì, không ghi settings, không nhật ký', function () {
    nhanVien(Role::CAO_NHAT);

    $this->artisan('app:giao-dien', ['ma' => 'l', '--thu' => true])->expectsOutputToContain('Chạy thử')->assertSuccessful();
    expect(DB::table('settings')->where('name', GiaoDien::TEN)->exists())->toBeFalse()
        ->and(DB::table('audit_logs')->where('action', 'setting.update')->count())->toBe(0)
        ->and(GiaoDien::chung())->toBe('cu');
});

it('lỗi: mã lạ thất bại, không ghi gì', function () {
    nhanVien(Role::CAO_NHAT);

    $this->artisan('app:giao-dien', ['ma' => 'xanh'])->expectsOutputToContain('Giao diện không hợp lệ')->assertFailed();
    expect(DB::table('settings')->where('name', GiaoDien::TEN)->exists())->toBeFalse();
});

it('lỗi: không có quản trị cao nhất (chỉ admin và người học) thì thất bại, không ghi gì', function () {
    nhanVien('admin');
    User::factory()->create();

    $this->artisan('app:giao-dien', ['ma' => 'l'])->expectsOutputToContain('Chưa có quản trị cao nhất')->assertFailed();
    expect(DB::table('settings')->where('name', GiaoDien::TEN)->exists())->toBeFalse();
});

it('lỗi: quản trị cao nhất nhưng không phải nhân viên thì coi như không có', function () {
    $u = User::factory()->create();
    $u->assignRole(Role::CAO_NHAT);

    $this->artisan('app:giao-dien', ['ma' => 'l'])->assertFailed();
    expect(GiaoDien::chung())->toBe('cu');
});
