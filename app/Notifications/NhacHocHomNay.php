<?php

namespace App\Notifications;

use App\Models\User;
use App\Support\Hoc\NhacHoc;
use App\Support\Thu;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\URL;

/**
 * Lời nhắc học mỗi ngày (G3 tuần 7), gửi qua hàng đợi, theo các kênh lệnh app:nhac-hoc đã chọn: email, web push (KenhPush).
 * Chữ lấy từ lang/<tiếng của người nhận>/thu.php. Thư có đường dẫn tắt nhắc email không cần đăng nhập.
 */
class NhacHocHomNay extends Notification implements ShouldQueue
{
    use Queueable;

    /** @param list<string> $kenh 'email', 'push' */
    public function __construct(public readonly array $kenh) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return array_values(array_filter([
            in_array('email', $this->kenh, true) ? 'mail' : null,
            in_array('push', $this->kenh, true) ? KenhPush::class : null,
        ]));
    }

    public function toMail(User $notifiable): MailMessage
    {
        $nd = NhacHoc::noiDung($notifiable);
        $tat = self::duongTat($notifiable->id);

        return Thu::moi()
            ->subject(__('thu.nhac_hoc.tieu_de'))
            ->line($nd['body'])
            ->action(__('thu.nhac_hoc.nut'), url($nd['url']))
            ->line(__('thu.nhac_hoc.loi_cuoi'))
            ->line(__('thu.nhac_hoc.tat', ['link' => $tat]))
            ->withSymfonyMessage(fn ($thu) => $thu->getHeaders()->addTextHeader('List-Unsubscribe', '<'.$tat.'>'));
    }

    /** Đường dẫn có chữ ký, không hết hạn, để tắt nhắc học qua email. */
    public static function duongTat(int $userId): string
    {
        return URL::signedRoute('nhac-hoc.tat-email', ['user' => $userId]);
    }
}
