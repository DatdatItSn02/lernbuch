<?php

namespace App\Console\Commands;

use App\Support\NoiDungDoc;
use Illuminate\Console\Command;
use Symfony\Component\Console\Output\OutputInterface;

/**
 * Xuất nội dung có chữ tiếng Đức mà app đọc thành tiếng, mỗi dòng một JSON (App\Support\NoiDungDoc), để workflow giong-doc tạo file bằng
 * giọng Lernbuch. Chỉ đọc database, không ghi gì. Danh sách ra stdout, số liệu ra stderr.
 */
class GiongXuat extends Command
{
    protected $signature = 'app:giong-xuat';

    protected $description = 'In nội dung có chữ tiếng Đức cần đọc (JSON mỗi dòng) để workflow giong-doc tạo file giọng Lernbuch';

    public function handle(): int
    {
        $dem = [];

        foreach (NoiDungDoc::dong() as $d) {
            // In nguyên văn: chữ có dấu < > không bị hiểu là thẻ định dạng của console
            $this->output->writeln(json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR), OutputInterface::OUTPUT_RAW);
            $dem[$d['k']] = ($dem[$d['k']] ?? 0) + 1;
        }

        ksort($dem);
        fwrite(STDERR, 'Đã xuất: '.implode(', ', array_map(fn (string $k, int $n) => "{$k} {$n}", array_keys($dem), $dem)).".\n");

        return self::SUCCESS;
    }
}
