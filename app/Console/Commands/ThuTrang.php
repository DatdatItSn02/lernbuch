<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Throwable;

/**
 * Gọi vài trang ngay bên trong PHP (qua HTTP kernel, không qua web server), với tư cách khách, chỉ GET; in mã HTTP và thời
 * gian. Dùng cho diễn tập (bản thử không có địa chỉ web). Có trang trả từ 500 trở lên thì mã thoát 1.
 */
class ThuTrang extends Command
{
    public const TRANG = ['/up', '/', '/app', '/api/v1/chu-de', '/api/v1/ngu-phap', '/api/v1/bai-tap'];

    protected $signature = 'app:thu-trang
        {--trang=* : Thay danh sách mặc định (mỗi trang bắt đầu bằng /)}
        {--json= : Ghi kết quả ra file JSON}';

    protected $description = 'Gọi các trang chính bên trong PHP (khách, GET), in mã HTTP và thời gian';

    public function handle(Kernel $kernel): int
    {
        /** @var list<string> $trang */
        $trang = array_values(array_filter((array) $this->option('trang'), 'is_string')) ?: self::TRANG;

        foreach ($trang as $t) {
            if (! preg_match('#^/[A-Za-z0-9/_.-]*$#', $t)) {
                $this->error('✘ Trang không hợp lệ: '.$t);

                return self::FAILURE;
            }
        }

        $kq = [];
        $hong = false;

        foreach ($trang as $t) {
            $bat = hrtime(true);

            try {
                $yeuCau = Request::create($t, 'GET', server: ['HTTP_ACCEPT' => str_starts_with($t, '/api/') ? 'application/json' : 'text/html']);
                $tl = $kernel->handle($yeuCau);
                $ma = $tl->getStatusCode();
                $kernel->terminate($yeuCau, $tl);
            } catch (Throwable) {
                $ma = 500;
            }

            $ms = (int) round((hrtime(true) - $bat) / 1e6);
            $kq[$t] = ['ma' => $ma, 'ms' => $ms];
            $hong = $hong || $ma >= 500;
            $this->line(sprintf('%s %s: %d (%d ms)', $ma >= 500 ? '✘' : '✔', $t, $ma, $ms));
        }

        $json = trim((string) $this->option('json'));

        if ($json !== '') {
            file_put_contents($json, json_encode($kq, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)."\n");
        }

        return $hong ? self::FAILURE : self::SUCCESS;
    }
}
