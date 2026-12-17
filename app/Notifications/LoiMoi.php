<?php

namespace App\Notifications;

use App\Filament\Resources\Lois\LoiResource;
use App\Models\ErrorEvent;
use App\Support\Thu;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/** Thư tóm tắt Sổ lỗi mỗi sáng (G3 tuần 9): lỗi mới hoặc quay lại từ lần báo trước, tối đa 10 lỗi nhiều lần nhất. Gửi ngay. */
class LoiMoi extends Notification
{
    public const TOI_DA = 10;

    /** @param Collection<int, ErrorEvent> $loi */
    public function __construct(public readonly Collection $loi) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $n = $this->loi->count();
        $thu = Thu::moi()
            ->subject(__('thu.loi_moi.tieu_de', ['n' => $n]))
            ->line(__('thu.loi_moi.mo_dau', ['n' => $n]));

        foreach ($this->loi->sortByDesc('count')->take(self::TOI_DA) as $l) {
            $thu->line('×'.$l->count.' · '.(LoiResource::NGUON[$l->source] ?? $l->source).' · '.Str::limit($l->message, 120).($l->location !== null ? ' ('.$l->location.')' : ''));
        }

        return $thu->action(__('thu.loi_moi.nut'), LoiResource::getUrl(panel: 'admin'));
    }
}
