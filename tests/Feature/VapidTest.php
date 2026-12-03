<?php

use App\Support\Push\Vapid;

// G3 tuần 7: VAPID cho web push bằng openssl thuần (không có gói ngoài). Khoá công khai đúng dạng trình duyệt cần,
// JWT ES256 xác minh được bằng chính khoá đó; chữ ký sửa một byte thì hỏng.

it('khoá công khai là điểm P-256 chưa nén 65 byte, base64url không đệm; mỗi lần tạo một khoá khác', function () {
    $pem = Vapid::taoKhoa();
    $ck = Vapid::congKhai($pem);

    expect($ck)->toMatch('/^[A-Za-z0-9_-]{87}$/')
        ->and(strlen(Vapid::giaiB64($ck)))->toBe(65)
        ->and(Vapid::giaiB64($ck)[0])->toBe("\x04")
        ->and(Vapid::congKhai($pem))->toBe($ck)
        ->and(Vapid::congKhai(Vapid::taoKhoa()))->not->toBe($ck);
});

it('JWT: đầu ES256, aud là gốc endpoint, hết hạn sau 12 giờ, chữ ký 64 byte xác minh được; sửa một byte thì hỏng', function () {
    foreach (range(1, 40) as $_) {   // chữ ký DER có lúc ngắn hơn 32 byte mỗi số: thử nhiều khoá
        $pem = Vapid::taoKhoa();
        $jwt = Vapid::jwt($pem, 'https://fcm.googleapis.com', 'mailto:lernbuch@example.com', 1_700_000_000);
        [$dau, $than, $ky] = explode('.', $jwt);
        $congKhai = openssl_pkey_get_details(openssl_pkey_get_private($pem))['key'];
        $raw = Vapid::giaiB64($ky);
        $sai = $raw;
        $sai[10] = chr(ord($sai[10]) ^ 1);

        expect(json_decode(Vapid::giaiB64($dau), true))->toBe(['typ' => 'JWT', 'alg' => 'ES256'])
            ->and(json_decode(Vapid::giaiB64($than), true))->toBe(['aud' => 'https://fcm.googleapis.com', 'exp' => 1_700_043_200, 'sub' => 'mailto:lernbuch@example.com'])
            ->and(strlen($raw))->toBe(64)
            ->and(openssl_verify($dau.'.'.$than, Vapid::rawSangDer($raw), $congKhai, OPENSSL_ALGO_SHA256))->toBe(1)
            ->and(openssl_verify($dau.'.'.$than, Vapid::rawSangDer($sai), $congKhai, OPENSSL_ALGO_SHA256))->not->toBe(1);
    }
});

it('gốc của endpoint và tiêu đề Authorization', function () {
    expect(Vapid::goc('https://updates.push.services.mozilla.com/wpush/v2/gAAAA'))->toBe('https://updates.push.services.mozilla.com')
        ->and(Vapid::goc('https://web.push.apple.com/QGkAbc'))->toBe('https://web.push.apple.com')
        ->and(Vapid::goc('https://vi-du.test:8443/a'))->toBe('https://vi-du.test:8443')
        ->and(Vapid::tieuDe('a.b.c', 'KHOA'))->toBe('vapid t=a.b.c, k=KHOA');
});

it('khoá không phải EC P-256, chữ ký DER hỏng thì báo lỗi rõ', function () {
    $rsa = openssl_pkey_new(['private_key_type' => OPENSSL_KEYTYPE_RSA, 'private_key_bits' => 2048]);
    openssl_pkey_export($rsa, $pemRsa);

    expect(fn () => Vapid::congKhai($pemRsa))->toThrow(RuntimeException::class)
        ->and(fn () => Vapid::congKhai('không phải khoá'))->toThrow(RuntimeException::class)
        ->and(fn () => Vapid::derSangRaw("\x30\x04\x03\x00\x03\x00"))->toThrow(RuntimeException::class);
});
