<?php

namespace App\Support;

use App\Models\Role;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use Symfony\Component\HttpFoundation\Cookie;

/**
 * Giao diện của website (làm lại giao diện theo mẫu L, đợt 1): "cu" (vở ô li) hoặc "l" (thêm data-skin="l" vào thẻ <html>).
 * Giao diện chung ở bảng settings, chỉ quản trị cao nhất đổi (trang "Giao diện website"); chưa có dòng thì "cu".
 * Mỗi trình duyệt xem thử được giao diện khác bằng cookie giao_dien (/giao-dien/{ma}); trang công khai không theo cookie.
 */
final class GiaoDien
{
    public const TEN = 'he_thong.giao_dien';

    /** Cookie xem thử (không mã hoá, như cookie ngon_ngu). */
    public const COOKIE = 'giao_dien';

    public const CU = 'cu';

    public const L = 'l';

    public const DS = [self::CU, self::L];

    public static function hopLe(mixed $ma): bool
    {
        return is_string($ma) && in_array($ma, self::DS, true);
    }

    /** Giá trị đã lưu, null khi chưa có dòng hay giá trị lạ. */
    private static function daLuu(): ?string
    {
        $gt = DB::table('settings')->where('name', self::TEN)->value('value');
        $gt = $gt === null ? null : json_decode((string) $gt, true);

        return self::hopLe($gt) ? (string) $gt : null;
    }

    /** Giao diện chung của website. */
    public static function chung(): string
    {
        return self::L; // THỬ (đợt 9): đo xem bao nhiêu test vỡ khi chỉ còn giao diện L
    }

    /** Giao diện của một request: cookie xem thử hợp lệ, không thì giao diện chung. */
    public static function cuaRequest(Request $request): string
    {
        $cookie = $request->cookie(self::COOKIE);

        return self::hopLe($cookie) ? (string) $cookie : self::chung();
    }

    /** Màu thanh trình duyệt (thẻ meta theme-color). */
    public static function mauThanh(string $ma): string
    {
        return $ma === self::L ? '#161a25' : '#2d2364';
    }

    /** Màu nền lúc app đã cài đang mở (background_color của manifest): màu giấy bản sáng. */
    public static function mauNen(string $ma): string
    {
        return $ma === self::L ? '#faf6f1' : '#f8f9fe';
    }

    /** Cookie xem thử: một năm, cả trang, SameSite Lax (như cookie ngon_ngu). */
    public static function cookie(string $ma): Cookie
    {
        return cookie(self::COOKIE, $ma, 60 * 24 * 365, '/', null, null, false, false, 'lax');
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
    public static function luu(string $ma, User $nguoiSua): void
    {
        if (! self::hopLe($ma)) {
            throw new InvalidArgumentException('Giao diện không hợp lệ: '.$ma);
        }

        if (! $nguoiSua->hasRole(Role::CAO_NHAT)) {
            throw new AuthorizationException('Chỉ quản trị cao nhất được đổi giao diện của website.');
        }

        $truoc = self::chung();

        if ($truoc === $ma && self::daLuu() !== null) {
            return;
        }

        DB::table('settings')->upsert(
            [['name' => self::TEN, 'value' => json_encode($ma), 'is_secret' => 0, 'updated_at' => now()->getTimestamp(), 'updated_by' => $nguoiSua->id]],
            ['name'],
            ['value', 'updated_at', 'updated_by'],
        );

        if ($truoc !== $ma) {
            NhatKy::ghi('setting.update', null, [self::TEN => $truoc], [self::TEN => $ma]);
        }
    }
}
