<?php

namespace App\Console\Commands;

use App\Support\QuanTri\DoViecHoc as DoViecHocQt;
use Illuminate\Console\Command;

/** In số đo việc học (G3 tuần 8): như trang quản trị "Đo việc học"; --json cho báo cáo cổng beta. */
class DoViecHoc extends Command
{
    protected $signature = 'app:do-viec-hoc
        {--json : in JSON}';

    protected $description = 'Đo việc học: người học mới, mỗi ngày, quay lại D1 và D7, phễu';

    public function handle(): int
    {
        $d = DoViecHocQt::tinh(now()->getTimestamp());

        if ((bool) $this->option('json')) {
            $this->line((string) json_encode($d, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));

            return self::SUCCESS;
        }

        $phan = fn (?float $x) => $x === null ? 'chưa đủ ngày' : number_format($x * 100, 1).' %';
        $this->line("Người học mới: 7 ngày {$d['moi']['bay_ngay']}, 30 ngày {$d['moi']['ba_muoi_ngay']}");
        $this->line('Quay lại theo tuần đăng ký:');
        $this->table(['Tuần', 'Đăng ký', 'D1', 'D7'], array_map(fn (array $t) => [$t['tuan'], $t['so_nguoi'], $t['so_nguoi'] === 0 ? '-' : $phan($t['d1']), $t['so_nguoi'] === 0 ? '-' : $phan($t['d7'])], $d['quay_lai']));
        $p = $d['pheu'];
        $this->line("Phễu 30 ngày: đăng ký {$p['dang_ky']} → xác minh {$p['xac_minh']} → học ngày đầu {$p['hoc_1']} → học ngày thứ hai {$p['hoc_2']}");
        $tb = $d['trung_binh'];
        $this->line('Trung vị mỗi ngày học: '.($tb['the_moi_ngay'] ?? '-').' thẻ, '.($tb['phut_moi_ngay'] ?? '-').' phút; đạt mục tiêu '.$phan($tb['dat_muc_tieu']));
        $this->table(['Ngày', 'Người học'], array_map(fn (array $n) => [$n['ngay'], $n['nguoi']], array_slice($d['hang_ngay'], 0, 7)));

        return self::SUCCESS;
    }
}
