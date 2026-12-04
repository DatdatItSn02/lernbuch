<?php

namespace App\Support\TaiKhoan;

use App\Models\Role;
use App\Models\User;
use App\Support\NhatKy;
use Closure;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Trần số tài khoản người học trong beta (cổng beta, docs/viec-cong-beta.md mục 1.9 b). Ô he_thong.tran_dang_ky trong
 * settings, mặc định 200, 0 là không giới hạn. Đếm người học thật: không nhân viên, không khách xem thử, không email thử,
 * chưa xoá hẳn. Áp ở hai chỗ tạo tài khoản mới (đăng ký bằng email, lần đầu vào bằng Google); người đã có tài khoản vẫn vào.
 * Chỗ cuối cùng: hai yêu cầu cùng lúc không vượt trần (khoá dòng settings trong giao dịch, xem giuCho).
 */
final class TranDangKy
{
    public const TEN = 'he_thong.tran_dang_ky';

    public const MAC_DINH = 200;

    /** Email của tài khoản khách, tài khoản thử: không tính vào trần. */
    public const DUOI_KHONG_TINH = ['@lernbuch.invalid', '@lernbuch.test', '@example.test'];

    public static function tran(): int
    {
        $gt = DB::table('settings')->where('name', self::TEN)->value('value');
        $so = $gt === null ? null : json_decode((string) $gt, true);

        return is_int($so) && $so >= 0 ? $so : self::MAC_DINH;
    }

    public static function dem(): int
    {
        return self::nguoiHoc()->count();
    }

    public static function conCho(): bool
    {
        $tran = self::tran();

        return $tran === 0 || self::dem() < $tran;
    }

    /**
     * Chạy $tao (tạo tài khoản) chỉ khi còn chỗ, giữ khoá dòng settings tới khi xong: hai người cùng lấy chỗ cuối thì người
     * sau phải chờ người trước, rồi thấy đã đủ. Hết chỗ thì trả null, không gọi $tao.
     *
     * @template T
     *
     * @param  Closure(): T  $tao
     * @return T|null
     */
    public static function giuCho(Closure $tao): mixed
    {
        DB::table('settings')->insertOrIgnore(['name' => self::TEN, 'value' => json_encode(self::MAC_DINH), 'is_secret' => 0, 'updated_at' => now()->getTimestamp()]);

        return DB::transaction(function () use ($tao) {
            DB::table('settings')->where('name', self::TEN)->lockForUpdate()->value('value');

            return self::conCho() ? $tao() : null;
        });
    }

    /** Chỉ quản trị cao nhất; ghi nhật ký khi giá trị đổi. */
    public static function luu(int $tran, User $nguoiSua): void
    {
        if (! $nguoiSua->hasRole(Role::CAO_NHAT)) {
            throw new AuthorizationException('Chỉ quản trị cao nhất được đổi trần số tài khoản.');
        }

        $tran = max(0, $tran);
        $truoc = self::tran();

        DB::table('settings')->upsert(
            [['name' => self::TEN, 'value' => json_encode($tran), 'is_secret' => 0, 'updated_at' => now()->getTimestamp(), 'updated_by' => $nguoiSua->id]],
            ['name'],
            ['value', 'updated_at', 'updated_by'],
        );

        if ($truoc !== $tran) {
            NhatKy::ghi('setting.update', null, [self::TEN => $truoc], [self::TEN => $tran]);
        }
    }

    private static function nguoiHoc(): Builder
    {
        $q = DB::table('users')->where('is_staff', 0)->whereNull('deleted_at');

        foreach (self::DUOI_KHONG_TINH as $duoi) {
            $q->where('email', 'not like', '%'.$duoi);
        }

        return $q;
    }
}
