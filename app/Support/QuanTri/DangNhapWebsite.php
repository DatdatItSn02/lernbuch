<?php

namespace App\Support\QuanTri;

use App\Models\Role;
use App\Models\User;
use App\Support\NhatKy;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;

/**
 * Bật, tắt chức năng đăng nhập của website (trang "Đăng nhập của website", chỉ quản trị cao nhất).
 * Tắt đăng nhập = chế độ xem thử: ai cũng vào app học bằng tài khoản khách dùng chung, các trang đăng nhập, đăng ký đóng.
 * Trạng thái ở bảng settings; chưa ai bấm thì theo giá trị ban đầu XEM_THU (config app.xem_thu). Trang quản trị không phụ thuộc.
 */
final class DangNhapWebsite
{
    public const TEN = 'he_thong.dang_nhap';

    /** Giá trị đã lưu (true, false) hoặc null khi chưa có dòng hay giá trị lạ. */
    private static function daLuu(): ?bool
    {
        $gt = DB::table('settings')->where('name', self::TEN)->value('value');
        $gt = $gt === null ? null : json_decode((string) $gt, true);

        return is_bool($gt) ? $gt : null;
    }

    /** true = đăng nhập bật (người học phải đăng nhập); false = xem thử. */
    public static function bat(): bool
    {
        return self::daLuu() ?? ! (bool) config('app.xem_thu', false);
    }

    /** 'quan_tri' khi theo lựa chọn ở trang quản trị, 'env' khi theo cấu hình ban đầu của máy chủ. */
    public static function nguon(): string
    {
        return self::daLuu() === null ? 'env' : 'quan_tri';
    }

    /**
     * Lần đổi cuối: người đổi và lúc đổi (Unix), null khi chưa ai đổi.
     *
     * @return array{ten: string, luc: int}|null
     */
    public static function lanSuaCuoi(): ?array
    {
        $dong = DB::table('settings')->where('name', self::TEN)->first(['updated_at', 'updated_by']);

        if ($dong === null || $dong->updated_at === null) {
            return null;
        }

        $ten = $dong->updated_by !== null ? DB::table('users')->where('id', (int) $dong->updated_by)->value('name') : null;

        return ['ten' => is_string($ten) ? $ten : 'Không rõ', 'luc' => (int) $dong->updated_at];
    }

    /** Chỉ quản trị cao nhất đổi được; giá trị không đổi thì không ghi gì. */
    public static function luu(bool $bat, User $nguoiSua): void
    {
        if (! $nguoiSua->hasRole(Role::CAO_NHAT)) {
            throw new AuthorizationException('Chỉ quản trị cao nhất được bật, tắt đăng nhập của website.');
        }

        $truoc = self::bat();

        if ($truoc === $bat && self::nguon() === 'quan_tri') {
            return;
        }

        DB::table('settings')->upsert(
            [['name' => self::TEN, 'value' => json_encode($bat), 'is_secret' => 0, 'updated_at' => now()->getTimestamp(), 'updated_by' => $nguoiSua->id]],
            ['name'],
            ['value', 'updated_at', 'updated_by'],
        );

        if ($truoc !== $bat) {
            NhatKy::ghi('setting.update', null, [self::TEN => $truoc], [self::TEN => $bat]);
        }
    }
}
