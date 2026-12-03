<?php

namespace App\Support\Push;

use RuntimeException;

/**
 * VAPID (RFC 8292) cho web push, chỉ dùng openssl của PHP: tạo cặp khoá P-256, lấy khoá công khai dạng trình duyệt cần
 * (65 byte, base64url), ký JWT ES256 cho tiêu đề Authorization. Không gửi kèm nội dung nên không cần mã hoá payload
 * (RFC 8291): service worker tự hỏi máy chủ câu chữ khi nhận push. Lớp này không đụng database, không đọc cấu hình.
 */
final class Vapid
{
    /** JWT sống tối đa 24 giờ (RFC 8292); dùng 12 giờ. */
    public const HAN_GIAY = 43200;

    /** Khoá riêng mới, dạng PEM. */
    public static function taoKhoa(): string
    {
        $khoa = openssl_pkey_new(['curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC]);

        if ($khoa === false || ! openssl_pkey_export($khoa, $pem)) {
            throw new RuntimeException('Không tạo được khoá VAPID: '.openssl_error_string());
        }

        return (string) $pem;
    }

    /** Khoá công khai của một khoá riêng PEM: điểm chưa nén 0x04 || X || Y (65 byte), base64url. Đưa cho PushManager.subscribe. */
    public static function congKhai(string $pem): string
    {
        $khoa = openssl_pkey_get_private($pem);
        $ct = $khoa !== false ? openssl_pkey_get_details($khoa) : false;

        if ($ct === false || ($ct['ec']['curve_name'] ?? null) !== 'prime256v1') {
            throw new RuntimeException('Khoá VAPID không phải khoá EC P-256.');
        }

        return self::b64("\x04".str_pad($ct['ec']['x'], 32, "\0", STR_PAD_LEFT).str_pad($ct['ec']['y'], 32, "\0", STR_PAD_LEFT));
    }

    /**
     * JWT cho một dịch vụ push. $dichVu: gốc của endpoint, vd "https://fcm.googleapis.com". $lienHe: "mailto:…" hoặc URL https.
     */
    public static function jwt(string $pem, string $dichVu, string $lienHe, int $bayGio): string
    {
        $dau = self::b64((string) json_encode(['typ' => 'JWT', 'alg' => 'ES256']));
        $than = self::b64((string) json_encode(['aud' => $dichVu, 'exp' => $bayGio + self::HAN_GIAY, 'sub' => $lienHe], JSON_UNESCAPED_SLASHES));

        if (! openssl_sign($dau.'.'.$than, $der, $pem, OPENSSL_ALGO_SHA256)) {
            throw new RuntimeException('Không ký được JWT VAPID: '.openssl_error_string());
        }

        return $dau.'.'.$than.'.'.self::b64(self::derSangRaw($der));
    }

    /** Giá trị tiêu đề Authorization của một lần gửi push. */
    public static function tieuDe(string $jwt, string $congKhai): string
    {
        return 'vapid t='.$jwt.', k='.$congKhai;
    }

    /** Gốc (scheme và host, kèm cổng nếu có) của một endpoint: giá trị aud của JWT. */
    public static function goc(string $endpoint): string
    {
        $p = parse_url($endpoint);

        return ($p['scheme'] ?? 'https').'://'.($p['host'] ?? '').(isset($p['port']) ? ':'.$p['port'] : '');
    }

    /** Chữ ký ECDSA dạng DER (openssl) sang dạng JWT cần: R || S, mỗi số đúng 32 byte. */
    public static function derSangRaw(string $der): string
    {
        $vt = 2 + (ord($der[1]) > 0x80 ? ord($der[1]) - 0x80 : 0);
        $so = [];

        foreach ([0, 1] as $_) {
            if (($der[$vt] ?? '') !== "\x02") {
                throw new RuntimeException('Chữ ký DER không đúng dạng.');
            }

            $dai = ord($der[$vt + 1]);
            $so[] = str_pad(ltrim(substr($der, $vt + 2, $dai), "\0"), 32, "\0", STR_PAD_LEFT);
            $vt += 2 + $dai;
        }

        return $so[0].$so[1];
    }

    /** Ngược của derSangRaw (để kiểm chữ ký bằng openssl_verify trong test). */
    public static function rawSangDer(string $raw): string
    {
        $mot = function (string $so): string {
            $so = ltrim($so, "\0");
            $so = $so === '' || ord($so[0]) >= 0x80 ? "\0".$so : $so;

            return "\x02".chr(strlen($so)).$so;
        };
        $than = $mot(substr($raw, 0, 32)).$mot(substr($raw, 32, 32));

        return "\x30".chr(strlen($than)).$than;
    }

    public static function b64(string $du): string
    {
        return rtrim(strtr(base64_encode($du), '+/', '-_'), '=');
    }

    public static function giaiB64(string $chu): string
    {
        return (string) base64_decode(strtr($chu, '-_', '+/').str_repeat('=', (4 - strlen($chu) % 4) % 4), true);
    }
}
