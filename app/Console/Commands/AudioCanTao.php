<?php

namespace App\Console\Commands;

use App\Support\AmThanh;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Console\Output\OutputInterface;

/**
 * Danh sách chữ cần tạo audio (workflow audio gọi qua SSH, rồi đọc bằng Piper): mặt trước của mọi thẻ hệ thống đang hiện,
 * mỗi dòng một JSON {"text": "..."}, bỏ chữ trùng và chữ đã có file của giọng này. Số liệu in ra stderr để không lẫn vào danh sách.
 */
class AudioCanTao extends Command
{
    protected $signature = 'app:audio-can-tao {--giong= : Giọng Piper (mặc định: giọng đang dùng, AUDIO_GIONG)} {--gioi-han=0 : Chỉ lấy chừng này chữ (0 là tất cả)}';

    protected $description = 'In danh sách chữ chưa có audio (JSON mỗi dòng) để workflow audio tạo bằng Piper';

    public function handle(): int
    {
        $giong = (string) ($this->option('giong') ?: AmThanh::giong());
        $gioiHan = (int) $this->option('gioi-han');

        if (preg_match(AmThanh::MAU_GIONG, $giong) !== 1) {
            $this->components->error("Tên giọng '{$giong}' không đúng dạng của Piper, vd de_DE-thorsten-medium.");

            return self::FAILURE;
        }

        $daCo = DB::table('media_assets')->where('kind', AmThanh::LOAI)->where('voice', $giong)->count();
        $tong = 0;

        // Thẻ hệ thống đã xuất bản, và thẻ nháp của lượt nhập đang chờ xuất bản (thẻ riêng của người dùng không tạo audio)
        foreach (AmThanh::chuThieu($giong) as $chu) {
            // In nguyên văn: chữ có dấu < > không bị hiểu là thẻ định dạng của console
            $this->output->writeln(json_encode(['text' => $chu], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), OutputInterface::OUTPUT_RAW);

            $tong++;

            if ($gioiHan > 0 && $tong >= $gioiHan) {
                break;
            }
        }

        fwrite(STDERR, sprintf("Giọng %s: %d chữ cần tạo, %d đã có file.\n", $giong, $tong, $daCo));

        return self::SUCCESS;
    }
}
