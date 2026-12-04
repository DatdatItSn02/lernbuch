<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Vite;
use Symfony\Component\HttpFoundation\Response;

/**
 * Đầu bảo mật cho mọi phản hồi (cổng beta, docs/viec-cong-beta.md mục 1.4 a).
 *
 * CSP chặt cho trang của app, trang công khai và API: script chỉ từ cùng tên miền hoặc có nonce (script viết thẳng trong
 * Blade lấy nonce bằng Vite::cspNonce()). Trang quản trị (Filament, Livewire, Alpine cần script viết thẳng và eval) nhận
 * CSP riêng: mọi nguồn khác vẫn chỉ 'self', riêng script cho 'unsafe-inline' 'unsafe-eval' (ZAP chấm Medium nếu thiếu
 * default-src, xem .zap/rules.tsv). Lúc chạy Vite dev (file hot) thì bỏ CSP.
 * HSTS chỉ khi yêu cầu là HTTPS, hoặc web thật có APP_URL https (alwaysdata kết thúc TLS ở máy chủ trước PHP).
 */
class DauBaoMat
{
    /** Đường dẫn nhận CSP của trang quản trị (Filament, Livewire). */
    public const QUAN_TRI = ['admin', 'admin/*', 'livewire/*'];

    public function handle(Request $request, Closure $next): Response
    {
        $quanTri = $request->is(...self::QUAN_TRI);
        $csp = ! $quanTri && ! Vite::isRunningHot();

        if ($csp) {
            Vite::useCspNonce();
        }

        /** @var Response $phanHoi */
        $phanHoi = $next($request);
        $dau = $phanHoi->headers;

        $dau->set('X-Content-Type-Options', 'nosniff');
        $dau->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $dau->set('X-Frame-Options', 'DENY');
        $dau->set('Cross-Origin-Opener-Policy', 'same-origin');
        $dau->set('Permissions-Policy', 'camera=(), geolocation=(), payment=(), microphone=(self)');
        $dau->remove('X-Powered-By');

        if ($request->secure() || (app()->isProduction() && str_starts_with((string) config('app.url'), 'https://'))) {
            $dau->set('Strict-Transport-Security', 'max-age=31536000');
        }

        $dau->set('Content-Security-Policy', $csp ? self::cspDayDu((string) Vite::cspNonce()) : self::CSP_QUAN_TRI);

        return $phanHoi;
    }

    /** Ảnh đại diện mặc định của Filament lấy từ ui-avatars.com. */
    public const CSP_QUAN_TRI = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; "
        ."img-src 'self' data: blob: https://ui-avatars.com; media-src 'self' blob:; font-src 'self' data:; connect-src 'self'; "
        ."worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

    public static function cspDayDu(string $nonce): string
    {
        return implode('; ', [
            "default-src 'self'",
            "script-src 'self' 'nonce-{$nonce}'",
            // React và Tailwind đặt style thẳng trên phần tử
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob:",
            "media-src 'self' blob:",
            "font-src 'self' data:",
            "connect-src 'self'",
            "worker-src 'self'",
            // Trình phát nhúng của YouTube cho bài nghe (G5 tuần 3): chỉ đúng tên miền này
            'frame-src https://www.youtube-nocookie.com',
            "manifest-src 'self'",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'",
        ]);
    }
}
