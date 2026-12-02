<?php

namespace App\Http\Middleware;

use App\Support\NgonNgu;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;

/**
 * Đặt ngôn ngữ của trang, email và thông báo lỗi (NgonNgu::cuaRequest), rồi ghi cookie ngon_ngu khi cookie khác tiếng đó,
 * để app học biết tiếng ngay khi mở. Trang quản trị luôn tiếng Việt và không đổi cookie.
 */
class DatNgonNgu
{
    public function handle(Request $request, Closure $next): Response
    {
        $ma = NgonNgu::cuaRequest($request);
        App::setLocale($ma);

        $response = $next($request);

        // Lời gọi bên trong (vd PUT /toi/ho-so vừa đổi tiếng) có thể đã tự đặt cookie: không ghi đè
        if (! NgonNgu::laQuanTri($request) && $request->cookie(NgonNgu::COOKIE) !== $ma && ! $this->daCo($response)) {
            $response->headers->setCookie(NgonNgu::cookie($ma));
        }

        return $response;
    }

    private function daCo(Response $response): bool
    {
        foreach ($response->headers->getCookies() as $c) {
            if ($c->getName() === NgonNgu::COOKIE) {
                return true;
            }
        }

        return false;
    }
}
