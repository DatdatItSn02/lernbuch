<?php

namespace App\Notifications;

use App\Support\Thu;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Thư báo gói đã hết hạn, tài khoản về Free (G4 tuần 4). */
class GoiDaHetHan extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public readonly string $goi) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return Thu::moi()
            ->subject(__('thu.goi_het.tieu_de', ['goi' => $this->goi]))
            ->line(__('thu.goi_het.loi_dau'))
            ->action(__('thu.goi_het.nut'), url('/app/goi'));
    }
}
