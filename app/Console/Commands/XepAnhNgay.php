<?php

namespace App\Console\Commands;

use App\Support\AnhNgay\AnhNgay;
use Illuminate\Console\Command;

/** Xếp sẵn lịch ảnh mỗi ngày cho các ngày tới (giao diện L, đợt 3); chạy hằng ngày. */
class XepAnhNgay extends Command
{
    protected $signature = 'app:xep-anh-ngay';

    protected $description = 'Xếp sẵn lịch ảnh mỗi ngày cho các ngày tới';

    public function handle(): int
    {
        $this->info('Đã xếp '.AnhNgay::xepTruoc().' ngày mới.');

        return self::SUCCESS;
    }
}
