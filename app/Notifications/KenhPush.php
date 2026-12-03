<?php

namespace App\Notifications;

use App\Support\Push\GuiPush;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\DB;

/** Kênh thông báo web push (G3 tuần 7): một push rỗng tới mỗi máy đã đăng ký của người nhận. Không ném lỗi. */
class KenhPush
{
    public function send(object $notifiable, Notification $notification): void
    {
        $id = $notifiable->id ?? null;

        if (! is_int($id)) {
            return;
        }

        foreach (DB::table('push_subscriptions')->where('user_id', $id)->get(['id', 'endpoint']) as $dangKy) {
            GuiPush::gui($dangKy);
        }
    }
}
