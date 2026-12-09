<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Support\Goi\Goi;
use App\Support\Goi\KhoaNoiDung;
use App\Support\LuyenTap\NguPhap;
use App\Support\NoiDung;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Routing\Route;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

/**
 * Chặn nội dung khoá theo gói ở các route có {id} hay {slug} (G4 tuần 1, docs/viec-g4-tuan-1.md 1.3). Tham số là kind của
 * KhoaNoiDung (goi:read). Gói đã mở hết (bậc 2, hay công tắc "mở đủ chức năng" bật) thì đi tiếp, không đọc nội dung. Không thấy
 * nội dung thì đi tiếp để controller trả 404. Khoá thì 403 can_goi.
 */
final class KiemGoi
{
    public function handle(Request $request, Closure $next, string $kind): Response
    {
        [$bang, $coCap] = KhoaNoiDung::bang($kind);
        $user = $request->user();

        if (! $user instanceof User || Goi::bac($user) >= 2) {
            return $next($request);
        }

        $cot = ['id', 'access_tier', ...($coCap ? ['level'] : []), ...($kind === 'listen' ? ['owner_user_id'] : [])];
        $q = DB::table($bang)->where('lang', NoiDung::LANG);
        $route = $request->route();
        $slug = $route instanceof Route ? $route->parameter('slug') : null;
        $id = $route instanceof Route ? $route->parameter('id') : null;

        if (in_array($kind, ['topic', 'grammar'], true)) {
            if (! is_string($slug)) {
                return $next($request);
            }

            // Theo đúng cách controller tìm (bài theo tiếng giải thích, chủ đề nhỏ đã xuất bản)
            $q = $kind === 'grammar' ? NguPhap::cacBai()->where('slug', $slug) : NoiDung::cacChuDe()->where('slug', $slug)->where('depth', 3);
        } elseif (is_string($id) && ctype_digit($id)) {
            $q->where('id', (int) $id);
        } else {
            return $next($request);
        }

        $dong = $q->first($cot);

        if ($dong !== null) {
            KhoaNoiDung::chan(Goi::cua($user), $kind, $dong);
        }

        return $next($request);
    }
}
