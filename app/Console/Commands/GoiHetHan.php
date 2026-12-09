<?php

namespace App\Console\Commands;

use App\Support\ThanhToan\HetHan;
use Illuminate\Console\Command;

/** Gói hết hạn đổi trạng thái, gửi thư báo; nhắc gia hạn trước 7 ngày và 1 ngày (G4 tuần 4). Chạy mỗi giờ. */
class GoiHetHan extends Command
{
    protected $signature = 'app:goi-het-han
        {--thu : chỉ đếm, không đổi, không gửi}';

    protected $description = 'Đổi gói đã hết hạn, gửi thư báo hết hạn và nhắc gia hạn (chạy thử nếu có --thu)';

    public function handle(): int
    {
        $d = HetHan::chay((bool) $this->option('thu'));
        $this->line("Hết hạn {$d['het_han']} dòng gói, thư báo hết hạn {$d['thu_het']}, nhắc 7 ngày {$d['nhac_7']}, nhắc 1 ngày {$d['nhac_1']}."
            .($this->option('thu') ? ' (chạy thử, chưa đổi gì)' : ''));

        return self::SUCCESS;
    }
}
