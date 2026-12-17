<?php

namespace App\Notifications;

use App\Models\SupportTicket;
use App\Support\Thu;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Email báo nhân viên đã trả lời một yêu cầu ở trang Liên hệ, gửi qua hàng đợi. Chữ lấy từ lang/<ngôn ngữ của người nhận>/thu.php.
 * Nội dung trả lời đi dưới dạng chữ thường (MailMessage tự thoát HTML).
 */
class TraLoiHoTro extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public readonly SupportTicket $yeuCau, public readonly string $noiDung) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $thu = Thu::moi()
            ->subject(__('thu.ho_tro.tieu_de', ['chu_de' => mb_strimwidth($this->yeuCau->subject, 0, 80, '…')]))
            ->line(__('thu.ho_tro.loi_dau'));

        foreach (preg_split('/\R/', $this->noiDung) ?: [] as $dong) {
            $thu->line($dong);
        }

        return $thu->action(__('thu.ho_tro.nut'), url('/app/lien-he/'.$this->yeuCau->id))
            ->line(__('thu.ho_tro.loi_cuoi'));
    }
}
