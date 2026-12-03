<?php

namespace App\Console\Commands;

use App\Support\TaiKhoan\XoaTaiKhoan as XoaTaiKhoanTk;
use Illuminate\Console\Command;

/**
 * Xoá hẳn các tài khoản đã xin xoá và quá thời gian chờ (G3 tuần 8), chạy mỗi ngày: xoá dữ liệu học, ẩn danh dòng users.
 * Lỗi giữa chừng thì lùi lại cả người đó, lần chạy sau thử lại.
 */
class XoaTaiKhoan extends Command
{
    protected $signature = 'app:xoa-tai-khoan
        {--thu : chỉ đếm, không xoá}';

    protected $description = 'Xoá hẳn tài khoản đã quá thời gian chờ xoá (chạy thử nếu có --thu)';

    public function handle(): int
    {
        $thu = (bool) $this->option('thu');
        $kq = XoaTaiKhoanTk::xoaToiHan($thu);

        if ($thu) {
            $this->line("Sẽ xoá {$kq['nguoi']} tài khoản (chạy thử, chưa đổi gì).");

            return self::SUCCESS;
        }

        $this->line("Đã xoá {$kq['nguoi']} tài khoản, lỗi {$kq['loi']}.");

        foreach ($kq['bang'] as $bang => $so) {
            $this->line(sprintf('  %-24s %d dòng', $bang, $so));
        }

        return $kq['loi'] > 0 ? self::FAILURE : self::SUCCESS;
    }
}
