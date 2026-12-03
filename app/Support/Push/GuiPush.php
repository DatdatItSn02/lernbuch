<?php

namespace App\Support\Push;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use stdClass;
use Throwable;

/**
 * Gửi một push không mang nội dung (G3 tuần 7): yêu cầu POST rỗng có chữ ký VAPID tới endpoint của trình duyệt.
 * Service worker nhận push rồi tự hỏi /api/v1/nhac-hoc/noi-dung. Endpoint hết hạn (404, 410…) thì xoá đăng ký.
 */
final class GuiPush
{
    public const TTL = 43200;

    /** @return 'ok'|'het'|'loi' */
    public static function gui(stdClass $dangKy): string
    {
        $endpoint = (string) $dangKy->endpoint;

        if (! self::hostHopLe($endpoint)) {
            DB::table('push_subscriptions')->where('id', $dangKy->id)->delete();

            return 'het';
        }

        $khoa = KhoaPush::lay();
        $goc = Vapid::goc($endpoint);
        // Apple: không ký lại quá một lần mỗi giờ cho cùng một dịch vụ
        $jwt = Cache::remember('push:jwt:'.sha1($goc.$khoa['public']), 3600, fn () => Vapid::jwt($khoa['pem'], $goc, (string) config('push.lien_he'), now()->getTimestamp()));

        try {
            $tl = Http::timeout(8)->withHeaders([
                'TTL' => (string) self::TTL,
                'Urgency' => 'normal',
                'Authorization' => Vapid::tieuDe($jwt, $khoa['public']),
            ])->withBody('', 'application/octet-stream')->send('POST', $endpoint);
        } catch (Throwable $e) {
            Log::warning('Gửi push lỗi: '.$e->getMessage(), ['endpoint' => $goc]);

            return 'loi';
        }

        if (in_array($tl->status(), [200, 201, 202], true)) {
            return 'ok';
        }

        if (in_array($tl->status(), [400, 401, 403, 404, 410], true)) {
            DB::table('push_subscriptions')->where('id', $dangKy->id)->delete();

            return 'het';
        }

        Log::warning('Gửi push: dịch vụ trả '.$tl->status(), ['endpoint' => $goc]);

        return 'loi';
    }

    /** Chỉ https tới host của dịch vụ push lớn (config push.dich_vu): đúng tên, hoặc đuôi bắt đầu bằng dấu chấm. */
    public static function hostHopLe(string $endpoint): bool
    {
        $p = parse_url($endpoint);

        if (($p['scheme'] ?? '') !== 'https' || ! isset($p['host']) || isset($p['user']) || isset($p['port'])) {
            return false;
        }

        $host = strtolower($p['host']);

        foreach ((array) config('push.dich_vu') as $dv) {
            $dv = strtolower((string) $dv);

            if ($host === $dv || (str_starts_with($dv, '.') && str_ends_with($host, $dv) && strlen($host) > strlen($dv))) {
                return true;
            }
        }

        return false;
    }
}
