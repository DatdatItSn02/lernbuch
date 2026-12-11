<?php

namespace App\Http\Controllers;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\GiaoDien;
use App\Support\NgonNgu;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\App;

/**
 * Trang chủ: "/" theo tiếng của người xem (cookie, tài khoản), "/vi", "/en" theo đường dẫn để máy tìm kiếm thấy từng tiếng
 * (G5 tuần 2). Người chưa đăng nhập thật mở "/vi" thì nhận cookie tiếng Việt, để trang đăng ký và app mở đúng tiếng.
 */
class TrangChuController extends Controller
{
    public function goc(Request $request): Response
    {
        return response()->view(self::view($request), ['tiengDuong' => null]);
    }

    public function tieng(Request $request, string $tieng): Response
    {
        App::setLocale($tieng);
        $phanHoi = response()->view(self::view($request), ['tiengDuong' => $tieng]);
        $user = $request->user();

        if (! ($user instanceof User) || KhachXemThu::la($user)) {
            $phanHoi->withCookie(NgonNgu::cookie($tieng));
        }

        return $phanHoi;
    }

    /** Giao diện L (cài đặt chung hoặc cookie xem thử) dùng trang chủ mới; còn lại trang chủ cũ. */
    private static function view(Request $request): string
    {
        return GiaoDien::cuaRequest($request) === GiaoDien::L ? 'trang-chu-l' : 'welcome';
    }
}
