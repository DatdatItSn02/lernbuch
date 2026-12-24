<?php

namespace App\Support\TaiKhoan;

use Symfony\Component\HttpFoundation\Cookie;

/**
 * Phần riêng của từng người khi dùng tài khoản khách chung (khách đủ tính năng, 24/12/2026): ngày sinh đã khai và lời đồng ý
 * gửi nội dung cho nhà cung cấp AI. Hai điều này không ai khai thay người khác được, nên không ghi vào dòng users dùng chung
 * mà nằm trong cookie `khach_ai` của trình duyệt (HttpOnly, 180 ngày, không mã hoá: xem bootstrap/app.php).
 * Cookie chỉ chứa điều người đó tự khai, nhưng có chữ ký của máy chủ (HMAC theo APP_KEY): chỉ máy chủ ghi ra được, nên
 * "đã đồng ý" trong cookie luôn đi kèm một dòng consents (dấu vết) do chính lần đồng ý đó ghi. Giá trị sai khuôn hay sai
 * chữ ký (tự sửa, tự viết, APP_KEY đã đổi) coi như chưa khai: người đó khai lại.
 * Dạng: "<ngày sinh: giây Unix của 00:00 UTC>|<phiên bản lời đồng ý, rỗng khi chưa đồng ý>|<chữ ký 32 ký tự hex>".
 */
final class KhachRieng
{
    public const COOKIE = 'khach_ai';

    private const PHUT = 60 * 24 * 180;

    /** Giá trị vừa ghi trong request này (cookie mới chỉ có ở request sau). */
    private const THUOC_TINH = 'khach_rieng';

    private const KHUON = '/^(?:-?[0-9]{1,11})?\|(?:[A-Za-z0-9._-]{1,40})?\|[0-9a-f]{32}$/';

    /** @return array{birth: int|null, consent: string|null} */
    public static function doc(): array
    {
        $request = request();
        $vua = $request->attributes->get(self::THUOC_TINH);

        if (is_array($vua)) {
            return ['birth' => is_int($vua['birth'] ?? null) ? $vua['birth'] : null, 'consent' => is_string($vua['consent'] ?? null) ? $vua['consent'] : null];
        }

        $gt = $request->cookie(self::COOKIE);

        if (! is_string($gt) || preg_match(self::KHUON, $gt) !== 1) {
            return ['birth' => null, 'consent' => null];
        }

        // Khuôn bảo đảm có đúng hai dấu |
        [$sinh, $dongY, $chuKy] = explode('|', $gt);

        $dung = self::ky($sinh.'|'.$dongY);

        if ($dung === null || ! hash_equals($dung, $chuKy)) {
            return ['birth' => null, 'consent' => null];
        }

        return ['birth' => $sinh !== '' ? (int) $sinh : null, 'consent' => $dongY !== '' ? $dongY : null];
    }

    /** Chữ ký của phần nội dung cookie: 128 bit đầu của HMAC-SHA256 theo APP_KEY. Máy không có APP_KEY thì không ký được (null). */
    private static function ky(string $than): ?string
    {
        $khoa = (string) config('app.key');

        return $khoa === '' ? null : substr(hash_hmac('sha256', self::COOKIE.'|'.$than, $khoa), 0, 32);
    }

    public static function ngaySinh(): ?int
    {
        return self::doc()['birth'];
    }

    public static function dongY(): ?string
    {
        return self::doc()['consent'];
    }

    /**
     * Ghi đè một phần; trả cookie để gắn vào câu trả lời. Phần còn lại giữ nguyên.
     *
     * @param  array{birth?: int|null, consent?: string|null}  $moi
     */
    public static function ghi(array $moi): Cookie
    {
        $gt = [...self::doc(), ...$moi];
        request()->attributes->set(self::THUOC_TINH, $gt);
        $than = ($gt['birth'] ?? '').'|'.($gt['consent'] ?? '');

        // Không ký được thì ghi chữ ký không bao giờ khớp: lần sau coi như chưa khai, không ai tự viết cookie thay được
        return cookie(self::COOKIE, $than.'|'.(self::ky($than) ?? str_repeat('0', 32)), self::PHUT, '/', null, null, true, false, 'lax');
    }
}
