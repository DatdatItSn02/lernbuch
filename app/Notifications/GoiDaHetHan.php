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
        $tg = ['tua' => __('thu.goi_het.tua'), 'xem_truoc' => __('thu.goi_het.loi_dau'), 'o' => [__('thu.goi_het.loi_dau')],
            'nut' => __('thu.goi_het.nut'), 'url' => url('/app/goi'), 'chan' => []];

        // Giao diện L, đợt 17c: khung chung của thư về gói
        return Thu::moi()
            ->subject(__('thu.goi_het.tieu_de', ['goi' => $this->goi]))
            ->line($tg['o'][0])
            ->action($tg['nut'], $tg['url'])
            ->view(['html' => 'thu.goi', 'text' => 'thu.goi-text'], ['tg' => $tg]);
    }
}
