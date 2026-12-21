<?php

namespace App\Notifications;

use App\Models\User;
use App\Support\Thu;
use Carbon\CarbonImmutable;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Thư nhắc gia hạn gói, trước 7 ngày hoặc 1 ngày (G4 tuần 4); ngày theo múi giờ người nhận. */
class GoiSapHetHan extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public readonly string $goi, public readonly int $han, public readonly int $soNgay) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $muiGio = $notifiable instanceof User && $notifiable->timezone !== '' ? $notifiable->timezone : 'Asia/Ho_Chi_Minh';

        $tieuDe = __($this->soNgay === 1 ? 'thu.goi_sap_het.tieu_de_1' : 'thu.goi_sap_het.tieu_de_7', ['goi' => $this->goi]);
        $o = [__('thu.goi_sap_het.loi_dau', ['han' => CarbonImmutable::createFromTimestamp($this->han, $muiGio)->format('d/m/Y H:i')])];
        $tg = ['tua' => __($this->soNgay === 1 ? 'thu.goi_sap_het.tua_1' : 'thu.goi_sap_het.tua_7'), 'xem_truoc' => $o[0], 'o' => $o,
            'nut' => __('thu.goi_sap_het.nut'), 'url' => url('/app/goi'), 'chan' => [__('thu.goi_sap_het.loi_cuoi')]];

        // Giao diện L, đợt 17c: khung chung của thư về gói (resources/views/thu/goi.blade.php)
        return Thu::moi()->subject($tieuDe)->line($o[0])->action($tg['nut'], $tg['url'])->line($tg['chan'][0])
            ->view(['html' => 'thu.goi', 'text' => 'thu.goi-text'], ['tg' => $tg]);
    }
}
