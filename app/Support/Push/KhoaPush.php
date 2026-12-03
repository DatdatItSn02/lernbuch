<?php

namespace App\Support\Push;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Khoá VAPID của máy chủ (G3 tuần 7): tự sinh lần đầu, lưu ở bảng settings (dòng push.vapid, khoá riêng mã hoá bằng APP_KEY).
 * Không ai phải tạo hay nhập khoá. Dòng hỏng (đổi APP_KEY) thì sinh lại: mọi máy phải bật lại thông báo.
 */
final class KhoaPush
{
    public const TEN = 'push.vapid';

    /** @var array{public: string, pem: string}|null */
    private static ?array $nho = null;

    /** @return array{public: string, pem: string} */
    public static function lay(): array
    {
        if (self::$nho !== null) {
            return self::$nho;
        }

        $khoa = self::doc();

        if ($khoa === null) {
            $pem = Vapid::taoKhoa();
            $dong = [
                'value' => json_encode(['public' => Vapid::congKhai($pem), 'private' => Crypt::encryptString($pem)]),
                'is_secret' => 1,
                'updated_at' => now()->getTimestamp(),
            ];

            // Hai request cùng lúc: một bên thêm được, bên kia đọc lại khoá đó
            if (DB::table('settings')->where('name', self::TEN)->exists()) {
                DB::table('settings')->where('name', self::TEN)->update($dong);
            } else {
                DB::table('settings')->insertOrIgnore(['name' => self::TEN, ...$dong]);
            }

            $khoa = self::doc() ?? ['public' => Vapid::congKhai($pem), 'pem' => $pem];
        }

        return self::$nho = $khoa;
    }

    /** Quên khoá đã nhớ trong tiến trình (test). */
    public static function quen(): void
    {
        self::$nho = null;
    }

    /** @return array{public: string, pem: string}|null */
    private static function doc(): ?array
    {
        $v = json_decode((string) DB::table('settings')->where('name', self::TEN)->value('value'), true);

        if (! is_array($v) || ! is_string($v['public'] ?? null) || ! is_string($v['private'] ?? null)) {
            return null;
        }

        try {
            $pem = Crypt::decryptString($v['private']);

            return Vapid::congKhai($pem) === $v['public'] ? ['public' => $v['public'], 'pem' => $pem] : null;
        } catch (Throwable) {
            return null;
        }
    }
}
