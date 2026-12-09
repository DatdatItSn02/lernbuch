<?php

namespace App\Console\Commands;

use App\Support\ThanhToan\DonHang;
use Illuminate\Console\Command;

/** Đơn mua gói còn chờ mà quá hạn giữ thì thành expired (G4 tuần 3), chạy mỗi giờ. Tiền về sau đó vẫn mở gói trong 7 ngày. */
class DonHetHan extends Command
{
    protected $signature = 'app:don-het-han';

    protected $description = 'Đổi đơn chờ thanh toán đã quá hạn giữ thành hết hạn';

    public function handle(): int
    {
        $this->line('Đã đổi '.DonHang::hetHan().' đơn sang hết hạn.');

        return self::SUCCESS;
    }
}
