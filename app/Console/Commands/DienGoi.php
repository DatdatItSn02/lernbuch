<?php

namespace App\Console\Commands;

use App\Support\NhapNoiDung\DienGoi as BoDienGoi;
use Illuminate\Console\Command;
use RuntimeException;

/** Điền dữ liệu gói rà soát 29/11 vào các cột mới của G3 (chỉ ô đang trống). Không có --ghi thì chỉ chạy thử. */
class DienGoi extends Command
{
    protected $signature = 'app:dien-goi
        {--ghi : ghi vào database (không có thì chỉ chạy thử, in báo cáo)}
        {--tep= : file dữ liệu (mặc định database/du-lieu/goi-2911.json)}
        {--json= : ghi thêm báo cáo dạng JSON ra file này}';

    protected $description = 'Điền tên tiếng Anh nháp, vai trò và nhóm con bài ngữ pháp, cờ và cỡ phiên bộ bài từ gói 29/11 (chỉ ô đang trống)';

    public function handle(): int
    {
        $tep = is_string($t = $this->option('tep')) && $t !== '' ? $t : base_path(BoDienGoi::TEP_MAC_DINH);
        $ghi = (bool) $this->option('ghi');

        try {
            $bc = BoDienGoi::chay(BoDienGoi::doc($tep), $ghi);
        } catch (RuntimeException $e) {
            $this->error('✘ '.$e->getMessage().'. Không ghi gì.');

            return self::FAILURE;
        }

        $so = fn (int $n) => number_format($n, 0, ',', '.');
        $tong = 0;

        foreach (BoDienGoi::PHAN as $k => $ten) {
            $p = $bc[$k];
            $tong += $p['dien'];
            $this->line(sprintf('%s: %s %s, %s đã có nên bỏ qua, %s không có trong database, %s dòng trong database không có trong file',
                $ten, $ghi ? 'đã điền' : 'sẽ điền', $so($p['dien']), $so($p['bo_qua']), $so($p['so_thieu']), $so($p['thua'])));

            if ($p['thieu'] !== []) {
                $this->line('  không có trong database: '.implode(', ', $p['thieu']).($p['so_thieu'] > count($p['thieu']) ? ' …' : ''));
            }
        }

        if (is_string($json = $this->option('json')) && $json !== '') {
            file_put_contents($json, json_encode($bc, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)."\n");
        }

        if ($ghi) {
            $this->info('Đã ghi: '.$so($tong).' dòng.');
        } else {
            $this->info('Chạy thử: không ghi gì.');
        }

        return self::SUCCESS;
    }
}
