<?php

namespace App\Support;

use Illuminate\Notifications\Messages\MailMessage;

/**
 * Thư của mọi thông báo (giao diện L, đợt 5g): giao diện chung là L thì dùng theme lernbuch-l
 * (resources/views/vendor/mail/html/themes/lernbuch-l.css), không thì theme mặc định của Laravel.
 * Lớp trong app/Notifications không tự viết "new MailMessage" (tests/Feature/ThuGiaoDienTest.php canh).
 */
final class Thu
{
    public const THEME_L = 'lernbuch-l';

    public static function moi(): MailMessage
    {
        $thu = new MailMessage;

        return GiaoDien::chung() === GiaoDien::L ? $thu->theme(self::THEME_L) : $thu;
    }
}
