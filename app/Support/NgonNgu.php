<?php

namespace App\Support;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Cookie;

/**
 * Chọn ngôn ngữ giao diện: chỉ dùng ngôn ngữ đã có bản dịch (config app.ngon_ngu_giao_dien).
 * Người chưa chọn thấy tiếng mặc định (app.ngon_ngu_mac_dinh, tiếng Anh); trang quản trị luôn tiếng Việt.
 */
final class NgonNgu
{
    /** Cookie giữ tiếng đã chọn (không mã hoá, không HttpOnly: app học đọc bằng JS trước khi vẽ). */
    public const COOKIE = 'ngon_ngu';

    /** Tên tiếng viết bằng chính tiếng đó (nút đổi tiếng). */
    public const TEN_RIENG = ['en' => 'English', 'vi' => 'Tiếng Việt'];

    /** Tên tiếng viết trong lời nhắc gửi AI (prompt viết bằng tiếng Việt). */
    public const TEN_TRONG_LOI_NHAC = ['vi' => 'tiếng Việt', 'en' => 'tiếng Anh'];

    /** @return list<string> */
    public static function giaoDien(): array
    {
        /** @var list<string> $ds */
        $ds = config('app.ngon_ngu_giao_dien', ['vi']);

        return $ds;
    }

    public static function hopLe(mixed $ma): bool
    {
        return is_string($ma) && in_array($ma, self::giaoDien(), true);
    }

    /** Tiếng mặc định; cấu hình lạ thì lấy tiếng đầu tiên của danh sách. */
    public static function macDinh(): string
    {
        $ma = config('app.ngon_ngu_mac_dinh', 'en');

        return self::hopLe($ma) ? (string) $ma : (self::giaoDien()[0] ?? 'vi');
    }

    public static function chon(?string $ma): string
    {
        return self::hopLe($ma) ? (string) $ma : self::macDinh();
    }

    /** Request của trang quản trị (kể cả request cập nhật của Livewire gửi từ trang quản trị). */
    public static function laQuanTri(Request $request): bool
    {
        if ($request->is('admin', 'admin/*')) {
            return true;
        }

        $truoc = parse_url((string) $request->headers->get('referer'), PHP_URL_PATH);

        return is_string($truoc) && ($truoc === '/admin' || str_starts_with($truoc, '/admin/'));
    }

    /**
     * Tiếng của một request, theo thứ tự: trang quản trị → tiếng Việt; người đã đăng nhập thật → tiếng của tài khoản;
     * cookie ngon_ngu hợp lệ; tiếng mặc định. Không đọc Accept-Language.
     */
    public static function cuaRequest(Request $request): string
    {
        if (self::laQuanTri($request)) {
            return 'vi';
        }

        $user = $request->user();

        if ($user instanceof User && ! KhachXemThu::la($user)) {
            return self::chon($user->ui_locale);
        }

        $cookie = $request->cookie(self::COOKIE);

        return self::hopLe($cookie) ? (string) $cookie : self::macDinh();
    }

    /** Cookie ghi tiếng đã chọn: một năm, cả trang, SameSite Lax. */
    public static function cookie(string $ma): Cookie
    {
        return cookie(self::COOKIE, $ma, 60 * 24 * 365, '/', null, null, false, false, 'lax');
    }

    /** Tên tiếng đang dùng để ghi trong lời nhắc gửi AI. */
    public static function tenTrongLoiNhac(?string $ma = null): string
    {
        return self::TEN_TRONG_LOI_NHAC[$ma ?? app()->getLocale()] ?? self::TEN_TRONG_LOI_NHAC['vi'];
    }
}
