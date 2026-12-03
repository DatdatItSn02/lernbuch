<?php

namespace App\Console\Commands;

use App\Models\ErrorEvent;
use App\Models\User;
use App\Notifications\LoiMoi;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Notification;

/**
 * Sổ lỗi mỗi sáng (G3 tuần 9): xoá dòng không gặp lại quá config('loi.giu_ngay') ngày, gửi thư tóm tắt lỗi mới
 * hoặc quay lại cho nhân viên có quyền settings.manage. Không có lỗi mới thì không gửi.
 */
class SoLoi extends Command
{
    protected $signature = 'app:so-loi
        {--thu : chỉ đếm, không xoá, không gửi}';

    protected $description = 'Dọn Sổ lỗi và gửi thư tóm tắt lỗi mới (chạy thử nếu có --thu)';

    public function handle(): int
    {
        $thu = (bool) $this->option('thu');
        $cu = ErrorEvent::query()->where('last_seen_at', '<', now()->subDays((int) config('loi.giu_ngay'))->getTimestamp());
        $moi = ErrorEvent::query()->whereNull('resolved_at')->whereNull('notified_at')->orderByDesc('count')->get();
        $nguoiNhan = User::query()->where('is_staff', 1)->where('status', 'active')->whereNull('deleted_at')->get()
            ->filter(fn (User $u) => $u->can('settings.manage'))->values();

        if ($thu) {
            $this->line('Sẽ xoá '.$cu->count().' lỗi cũ, sẽ báo '.$moi->count().' lỗi mới cho '.$nguoiNhan->count().' người (chạy thử, chưa đổi gì).');

            return self::SUCCESS;
        }

        $xoa = $cu->delete();

        if ($moi->isNotEmpty() && $nguoiNhan->isNotEmpty()) {
            Notification::send($nguoiNhan, new LoiMoi($moi));
            ErrorEvent::query()->whereIn('id', $moi->pluck('id'))->update(['notified_at' => now()->getTimestamp()]);
        }

        $this->line("Đã xoá {$xoa} lỗi cũ, báo {$moi->count()} lỗi mới cho {$nguoiNhan->count()} người.");

        return self::SUCCESS;
    }
}
