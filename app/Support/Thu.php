<?php

namespace App\Support;

use Illuminate\Notifications\Messages\MailMessage;

/**
 * Thư của mọi thông báo (giao diện L, đợt 5g): theme lernbuch-l (resources/views/vendor/mail/html/themes/lernbuch-l.css).
 * Lớp trong app/Notifications không tự viết "new MailMessage" (tests/Feature/ThuGiaoDienTest.php canh).
 */
final class Thu
{
    public const THEME_L = 'lernbuch-l';

    public static function moi(): MailMessage
    {
        return (new MailMessage)->theme(self::THEME_L);
    }
}
