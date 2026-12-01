<?php

namespace App\Support\QuanTri;

use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Sửa một lần cho tài khoản quản trị tạo từ bản đầu (G0): lệnh app:create-admin khi đó chỉ bật is_staff, chưa gán vai trò.
 * Từ G1, quyền đi theo vai trò, nên tài khoản đó vào được /admin nhưng không thấy mục nào.
 */
class VaiTroCaoNhat
{
    /**
     * Khi chưa ai giữ vai trò Quản trị cao nhất: gán vai trò đó cho mọi nhân viên đang hoạt động chưa có vai trò nào.
     * Nhân viên không vai trò chỉ có thể sinh ra từ lệnh app:create-admin (cần SSH), vì trang Nhân viên cần sẵn một quản trị
     * cao nhất mới tạo được người khác. Đã có người giữ vai trò này thì không làm gì.
     *
     * @return int số tài khoản được gán
     */
    public static function ganChoTaiKhoanCu(): int
    {
        $vaiTro = Role::query()->where('name', Role::CAO_NHAT)->where('guard_name', 'web')->first();
        $bang = (string) config('permission.table_names.model_has_roles', 'model_has_roles');

        if ($vaiTro !== null && DB::table($bang)->where('role_id', $vaiTro->getKey())->exists()) {
            return 0;
        }

        $ds = User::query()->where('is_staff', true)->where('status', 'active')->whereDoesntHave('roles')->orderBy('id')->get();

        if ($ds->isEmpty()) {
            return 0;
        }

        $vaiTro ??= Role::findOrCreate(Role::CAO_NHAT, 'web');
        $bay = time();

        DB::transaction(function () use ($ds, $vaiTro, $bay): void {
            foreach ($ds as $user) {
                $user->assignRole($vaiTro);
                DB::table('audit_logs')->insert([
                    'actor_id' => null,
                    'action' => 'user.roles',
                    'subject_type' => $user->getMorphClass(),
                    'subject_id' => $user->getKey(),
                    'changes' => json_encode(['before' => ['roles' => []], 'after' => ['roles' => [Role::CAO_NHAT]]]),
                    'created_at' => $bay,
                ]);
            }
        });

        return $ds->count();
    }
}
