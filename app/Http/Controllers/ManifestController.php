<?php

namespace App\Http\Controllers;

use App\Support\GiaoDien;
use Illuminate\Http\Response;

/**
 * Manifest của app (PWA) ở /manifest.webmanifest, mẫu ở resources/sw/manifest.webmanifest (giao diện L, đợt 5g):
 * theme_color và background_color theo giao diện chung, không theo cookie xem thử. Không có file cùng tên trong public/,
 * nếu có thì máy chủ web trả thẳng file đó và bỏ qua lớp này.
 */
class ManifestController extends Controller
{
    public const MAU = 'sw/manifest.webmanifest';

    public function __invoke(): Response
    {
        /** @var array<string, mixed> $m */
        $m = json_decode((string) file_get_contents(resource_path(self::MAU)), true, 16, JSON_THROW_ON_ERROR);
        $giaoDien = GiaoDien::chung();
        $m['theme_color'] = GiaoDien::mauThanh($giaoDien);
        $m['background_color'] = GiaoDien::mauNen($giaoDien);

        return response((string) json_encode($m, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), 200, [
            'Content-Type' => 'application/manifest+json; charset=utf-8',
            // Hỏi lại máy chủ mỗi lần: đổi công tắc là manifest đổi theo
            'Cache-Control' => 'no-cache',
        ]);
    }
}
