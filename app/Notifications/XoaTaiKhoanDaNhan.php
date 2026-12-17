<?php

namespace App\Notifications;

use App\Models\User;
use App\Support\TaiKhoan\XoaTaiKhoan;
use App\Support\Thu;
use Carbon\CarbonImmutable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Thư báo đã nhận yêu cầu xoá tài khoản (G3 tuần 8), gửi ngay (không qua hàng đợi) theo tiếng của người nhận.
 * Nút "Giữ tài khoản" là đường dẫn có chữ ký, hết hạn đúng lúc xoá hẳn.
 */
class XoaTaiKhoanDaNhan extends Notification
{
    public function __construct(public readonly int $han) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        $ngay = CarbonImmutable::createFromTimestamp($this->han, $notifiable->timezone)->format('d/m/Y');

        return Thu::moi()
            ->subject(__('thu.xoa_tai_khoan.tieu_de', ['ngay' => $ngay]))
            ->line(__('thu.xoa_tai_khoan.than', ['email' => $notifiable->email, 'ngay' => $ngay]))
            ->action(__('thu.xoa_tai_khoan.nut'), XoaTaiKhoan::duongHuy($notifiable, $this->han));
    }
}
