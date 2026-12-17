<?php

namespace App\Notifications;

use App\Models\Order;
use App\Models\Subscription;
use App\Models\User;
use App\Support\ThanhToan\CaiDatThanhToan;
use App\Support\Thu;
use Carbon\CarbonImmutable;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Thư xác nhận đã nhận thanh toán một đơn mua gói (G4 tuần 3), gửi qua hàng đợi; chữ lấy từ lang/<tiếng người nhận>/thu.php,
 * giờ theo múi giờ của người nhận. Biên nhận, chưa phải hoá đơn.
 */
class DonDaThanhToan extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public readonly Order $don) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $muiGio = $notifiable instanceof User && $notifiable->timezone !== '' ? $notifiable->timezone : 'Asia/Ho_Chi_Minh';
        $gio = fn (int $luc) => CarbonImmutable::createFromTimestamp($luc, $muiGio)->format('d/m/Y H:i');
        $sub = Subscription::query()->where('order_id', $this->don->id)->first();
        $thu = Thu::moi()
            ->subject(__('thu.don.tieu_de', ['ma' => $this->don->code]))
            ->line(__('thu.don.loi_dau', ['goi' => (string) $this->don->goi?->name]))
            ->line(__('thu.don.so_tien', ['tien' => number_format($this->don->total, 0, ',', '.')]))
            ->line(__('thu.don.luc', ['luc' => $gio($this->don->paid_at ?? now()->getTimestamp())]))
            ->line($sub !== null && $sub->ends_at === null ? __('thu.don.tron_doi') : __('thu.don.han', ['han' => $sub?->ends_at !== null ? $gio($sub->ends_at) : '']));

        $nb = CaiDatThanhToan::nguoiBan();

        if ($nb !== null) {
            $thu->line(__('thu.don.nguoi_ban', ['ten' => $nb['name'], 'dia_chi' => $nb['address']]).($nb['tax_id'] !== '' ? ' · '.__('thu.don.mst', ['so' => $nb['tax_id']]) : ''));
        }

        return $thu->action(__('thu.don.nut'), url('/app/don/'.$this->don->public_id))->line(__('thu.don.loi_cuoi'));
    }
}
