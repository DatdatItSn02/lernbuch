<?php

namespace App\Notifications;

use App\Models\Order;
use App\Models\Subscription;
use App\Models\User;
use App\Support\Thu;
use Carbon\CarbonImmutable;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\DB;

/**
 * Thư xác nhận đã nhận thanh toán một đơn mua gói (G4 tuần 3), gửi qua hàng đợi; chữ lấy từ lang/<tiếng người nhận>/thu.php,
 * giờ theo múi giờ của người nhận. Biên nhận, chưa phải hoá đơn.
 * Giao diện L, đợt 17c: thư HTML riêng (resources/views/thu/bien-lai.blade.php, bản chữ thường bien-lai-text) kiểu biên lai
 * của các trang lớn: số tiền lớn, ô "gói đã mở", bảng dòng tiền, nút "Xem biên nhận". Không có người bán (người dùng 21/12).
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
        $ngay = fn (int $luc) => CarbonImmutable::createFromTimestamp($luc, $muiGio)->format('d/m/Y');
        $tien = fn (int $so) => __('thu.don.tien', ['tien' => number_format($so, 0, ',', '.')]);
        $sub = Subscription::query()->where('order_id', $this->don->id)->first();
        $tronDoi = $sub !== null && $sub->ends_at === null;
        $han = $sub?->ends_at !== null ? $ngay((int) $sub->ends_at) : '';
        $goi = (string) $this->don->goi?->name;
        $ma = $this->don->code;
        $maGiam = $this->don->coupon_id !== null ? (string) DB::table('coupons')->where('id', $this->don->coupon_id)->value('code') : '';

        $dong = [
            [__('thu.don.ma'), $ma],
            [__('thu.don.ngay'), $gio($this->don->paid_at ?? now()->getTimestamp())],
            [__('thu.don.tai_khoan'), $notifiable instanceof User ? (string) $notifiable->email : ''],
            [__('thu.don.hinh_thuc'), __('thu.don.chuyen_khoan')],
            [$goi, $tien((int) $this->don->subtotal)],
        ];

        if ($this->don->discount > 0) {
            $dong[] = [__('thu.don.giam', ['ma' => $maGiam]), '−'.$tien((int) $this->don->discount)];
        }

        $bl = [
            'tua' => __('thu.don.tua'),
            'xem_truoc' => $tronDoi ? __('thu.don.xem_truoc_tron_doi', ['goi' => $goi]) : __('thu.don.xem_truoc', ['goi' => $goi, 'han' => $han]),
            'tong' => $tien((int) $this->don->total),
            'tong_ten' => __('thu.don.tong'),
            'mo_dam' => __('thu.don.mo_dam', ['goi' => $goi]),
            'mo' => $tronDoi ? __('thu.don.mo_tron_doi') : __('thu.don.mo', ['han' => $han]),
            'dong' => $dong,
            'nut' => __('thu.don.nut'),
            'url' => url('/app/don/'.$this->don->public_id),
            'chan' => [__('thu.don.chan_1'), __('thu.don.chan_2'), __('thu.don.chan_3')],
        ];

        // Các dòng của MailMessage giữ đủ nội dung (bản dự phòng, test đọc được); thư gửi đi dùng view riêng ở trên
        $thu = Thu::moi()
            ->subject(__('thu.don.tieu_de', ['tien' => number_format($this->don->total, 0, ',', '.'), 'ma' => $ma]))
            ->line($bl['tua'].': '.$bl['tong'])
            ->line($bl['mo_dam'].' '.$bl['mo']);

        foreach ($dong as [$ten, $giaTri]) {
            $thu->line($ten.': '.$giaTri);
        }

        $thu->line($bl['tong_ten'].': '.$bl['tong'])->action($bl['nut'], $bl['url']);

        foreach ($bl['chan'] as $doan) {
            $thu->line($doan);
        }

        return $thu->view(['html' => 'thu.bien-lai', 'text' => 'thu.bien-lai-text'], ['bl' => $bl]);
    }
}
