<?php

namespace App\Notifications;

use App\Support\Thu;
use Carbon\CarbonImmutable;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Thư báo trước cho người beta: từ ngày tắt công tắc, một số bài và chức năng thuộc gói Premium (cổng mở bán). */
class SapMoBan extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public readonly int $ngayTat) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $ngay = CarbonImmutable::createFromTimestamp($this->ngayTat, 'Asia/Ho_Chi_Minh')->format('d/m/Y');
        $tieng = app()->getLocale() === 'en' ? 'en' : 'vi';

        return Thu::moi()
            ->subject(__('thu.sap_mo_ban.tieu_de', ['ngay' => $ngay]))
            ->line(__('thu.sap_mo_ban.loi_dau', ['ngay' => $ngay]))
            ->line(__('thu.sap_mo_ban.giu'))
            ->action(__('thu.sap_mo_ban.nut'), url('/'.$tieng.'/preise'))
            ->line(__('thu.sap_mo_ban.loi_cuoi'));
    }
}
