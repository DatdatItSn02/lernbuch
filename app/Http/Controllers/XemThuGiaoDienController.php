<?php

namespace App\Http\Controllers;

use App\Support\GiaoDien;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;

/** Xem thử giao diện trên trình duyệt này (GET /giao-dien/{cu|l|chung}): ghi hoặc xoá cookie giao_dien, rồi về trang trước. */
class XemThuGiaoDienController extends Controller
{
    public function __invoke(Request $request, string $ma): RedirectResponse
    {
        $truoc = (string) $request->headers->get('referer');
        $cungMay = $truoc !== '' && parse_url($truoc, PHP_URL_HOST) === $request->getHost();
        $ve = redirect()->to($cungMay ? $truoc : route('home'));

        return GiaoDien::hopLe($ma)
            ? $ve->withCookie(GiaoDien::cookie($ma))
            : $ve->withCookie(Cookie::forget(GiaoDien::COOKIE));
    }
}
