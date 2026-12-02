<?php

namespace App\Console\Commands;

use App\Support\DichMay\DichMay as BoDichMay;
use App\Support\DichMay\NguonDich;
use Illuminate\Console\Command;

/**
 * Dịch máy sang tiếng Anh các chuỗi nội dung chỉ có tiếng Việt (docs/viec-g3-tuan-3.md mục 1.6). Không có --ghi thì chỉ
 * chạy thử: đếm theo loại, không gọi AI, không ghi gì. Có --ghi: dịch theo lô, lưu từng lô, dừng khi đủ --toi-da lô hoặc
 * khi đã dùng nửa hạn mức ngày; chạy lại thì làm tiếp phần còn lại.
 */
class DichMay extends Command
{
    protected $signature = 'app:dich-may
        {--ghi : gọi AI và lưu bản dịch (không có thì chỉ chạy thử)}
        {--toi-da=40 : số lô tối đa của lần chạy này (1 đến 100)}
        {--nghi=6.5 : số giây nghỉ giữa hai lô}
        {--loai= : chỉ một loại chuỗi (vd grammar_text)}';

    protected $description = 'Dịch máy sang tiếng Anh các chuỗi nội dung chỉ có tiếng Việt (chạy thử nếu không có --ghi)';

    public function handle(): int
    {
        $loai = is_string($l = $this->option('loai')) && $l !== '' ? $l : null;

        if ($loai !== null && ! array_key_exists($loai, NguonDich::LOAI)) {
            $this->error('✘ Loại lạ: '.$loai.'. Chọn một trong: '.implode(', ', array_keys(NguonDich::LOAI)));

            return self::FAILURE;
        }

        $toiDa = (int) $this->option('toi-da');

        if ($toiDa < 1 || $toiDa > 100) {
            $this->error('✘ --toi-da phải từ 1 đến 100');

            return self::FAILURE;
        }

        $so = fn (int $n) => number_format($n, 0, ',', '.');

        if (! $this->option('ghi')) {
            $tong = ['con_lai' => 0, 'so_lo' => 0];

            foreach (BoDichMay::chayThu($loai) as $kind => $p) {
                $this->line(sprintf('%s (%s): %s chuỗi khác nhau, %s đã có bản dịch, %s còn phải dịch, khoảng %s lượt gọi AI',
                    NguonDich::LOAI[$kind] ?? $kind, $kind, $so($p['tong']), $so($p['da_co']), $so($p['con_lai']), $so($p['so_lo'])));

                foreach ($p['mau'] as $m) {
                    $this->line('  · '.str_replace("\n", ' ⏎ ', $m));
                }

                $tong['con_lai'] += $p['con_lai'];
                $tong['so_lo'] += $p['so_lo'];
            }

            $this->line(sprintf('Tổng: %s chuỗi còn phải dịch, khoảng %s lượt gọi AI; mỗi ngày lệnh được dùng %s lượt (nửa hạn mức ngày).',
                $so($tong['con_lai']), $so($tong['so_lo']), $so(BoDichMay::toiDaMoiNgay())));
            $this->info('Chạy thử: không ghi gì.');

            return self::SUCCESS;
        }

        $kq = BoDichMay::chay($toiDa, max(0.0, (float) $this->option('nghi')), $loai, fn (string $dong) => $this->line($dong));

        if ($kq['ma'] === 2) {
            $this->error('✘ Chưa có khoá AI');

            return 2;
        }

        $this->line(sprintf('Đã gọi %s lô (%s lô lỗi hoặc bị chặn).', $so($kq['lo']), $so($kq['lo_loi'])));

        if ($kq['loai_bo'] !== []) {
            $this->line('Bị loại (không lưu, sẽ thử lại lần sau): '.implode(', ', array_map(fn ($l, $n) => "{$l} {$n}", array_keys($kq['loai_bo']), $kq['loai_bo'])));

            foreach ($kq['mau_loai_bo'] as $m) {
                $this->line('  · ['.$m['luat'].'] '.str_replace("\n", ' ⏎ ', $m['text']));
            }
        }

        if ($kq['dung'] !== null) {
            $kq['ma'] === 0 ? $this->warn($kq['dung']) : $this->error('✘ '.$kq['dung']);
        }

        $this->info('Đã lưu: '.$so($kq['luu']).' bản dịch. Còn lại: '.$so($kq['con_lai']).' chuỗi.');

        return $kq['ma'];
    }
}
