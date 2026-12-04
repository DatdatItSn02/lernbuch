<?php

namespace App\Console\Commands;

use App\Support\Nghe\ChepLoiThoai;
use Illuminate\Console\Command;

/**
 * Chạy nền mỗi phút (G5 tuần 4, phần C): chép lời thoại các video đang chờ (video_subtitles provider gemini, pending), cũ nhất
 * trước. Chạy quá 40 giây thì không nhận dòng mới; chạm trần AI thì dừng, không ngủ chờ. Không in chữ của lời thoại.
 */
class ChepLoiThoaiLenh extends Command
{
    public const GIAY_NHAN_TOI_DA = 40;

    protected $signature = 'app:chep-loi-thoai {--toi-da=5 : số video tối đa mỗi lần}';

    protected $description = 'Gemini chép lời thoại các video đang chờ (nút Nhờ AI chép lời thoại)';

    public function handle(): int
    {
        $batDau = now()->getTimestamp();
        $xong = 0;

        foreach (ChepLoiThoai::dangCho(max(1, (int) $this->option('toi-da'))) as $dong) {
            if (now()->getTimestamp() - $batDau > self::GIAY_NHAN_TOI_DA) {
                break;
            }

            if (! ChepLoiThoai::xuLy($dong)) {
                $this->line('Dừng: đang chạm trần AI của hệ thống.');

                break;
            }

            $xong++;
        }

        $this->line("Đã xử lý {$xong} video.");

        return self::SUCCESS;
    }
}
