<?php

namespace App\Console\Commands;

use App\Support\ThanhToan\DoiSoat;
use Illuminate\Console\Command;

/** Đối soát giao dịch tiền vào với API SePay (cổng mở bán), mỗi 30 phút; tự thôi khi tắt hoặc chưa có token. */
class DoiSoatSePay extends Command
{
    protected $signature = 'app:doi-soat-sepay
        {--thu : chỉ đếm, không ghi}';

    protected $description = 'Đối soát giao dịch tiền vào 48 giờ qua với API SePay (chạy thử nếu có --thu)';

    public function handle(): int
    {
        $k = DoiSoat::chay((bool) $this->option('thu'));
        $this->line("Đọc {$k['doc']}, đã có {$k['da_co']}, thiếu {$k['thieu']}, tự nhận {$k['nhan']}.".($k['loi'] !== null ? " Lỗi: {$k['loi']}." : '')
            .($this->option('thu') ? ' (chạy thử, chưa ghi gì)' : ''));

        return self::SUCCESS;
    }
}
