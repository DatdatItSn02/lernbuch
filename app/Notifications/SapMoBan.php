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

        $o = [__('thu.sap_mo_ban.loi_dau', ['ngay' => $ngay]), __('thu.sap_mo_ban.giu')];
        $tg = ['tua' => __('thu.sap_mo_ban.tieu_de', ['ngay' => $ngay]), 'xem_truoc' => $o[0], 'o' => $o,
            'nut' => __('thu.sap_mo_ban.nut'), 'url' => url('/'.$tieng.'/preise'), 'chan' => [__('thu.sap_mo_ban.loi_cuoi')]];

        // Giao diện L, đợt 17c: giữ nội dung, đổi sang khung chung của thư về gói
        return Thu::moi()
            ->subject($tg['tua'])
            ->line($o[0])
            ->line($o[1])
            ->action($tg['nut'], $tg['url'])
            ->line($tg['chan'][0])
            ->view(['html' => 'thu.goi', 'text' => 'thu.goi-text'], ['tg' => $tg]);
    }
}
