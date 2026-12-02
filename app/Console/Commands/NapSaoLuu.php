<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Process;
use Throwable;

/**
 * Nạp một bản sao lưu (.sql.gz của app:sao-luu) vào database đang nối. Chỉ cho bản diễn tập (deploy/remote-dien-tap.sh):
 * từ chối khi APP_ENV là production, khi tên database trùng database của web thật (lernbuch_app), hoặc thiếu --force.
 * Mật khẩu đi qua file tạm 0600 như app:sao-luu; không in host, user, mật khẩu hay lỗi của công cụ.
 */
class NapSaoLuu extends Command
{
    protected $signature = 'app:nap-sao-luu {file : File .sql.gz} {--force : Bắt buộc: xác nhận ghi đè database đang nối}';

    protected $description = 'Nạp bản sao lưu vào database đang nối (chỉ dùng cho bản diễn tập)';

    public const CONG_CU = ['mariadb', 'mysql'];

    /** Database của web thật: không bao giờ nạp vào đây. */
    public const DB_THAT = 'lernbuch_app';

    public function handle(): int
    {
        $cauHinh = (array) config('database.connections.'.config('database.default'));
        $ten = (string) ($cauHinh['database'] ?? '');

        if (app()->isProduction() || $ten === self::DB_THAT) {
            $this->error('✘ Không nạp vào database của web thật');

            return self::FAILURE;
        }

        if (! $this->option('force')) {
            $this->error('✘ Thiếu --force: lệnh này ghi đè database đang nối');

            return self::FAILURE;
        }

        $file = (string) $this->argument('file');

        if (! is_file($file) || ! str_ends_with($file, '.sql.gz')) {
            $this->error('✘ Không có file .sql.gz: '.basename($file));

            return self::FAILURE;
        }

        if (! in_array($cauHinh['driver'] ?? '', ['mysql', 'mariadb'], true)) {
            $this->error('✘ Kết nối database không phải MySQL hay MariaDB');

            return self::FAILURE;
        }

        $congCu = SaoLuu::timCongCu(self::CONG_CU);

        if ($congCu === null) {
            $this->error('✘ Máy chủ không có mariadb hay mysql');

            return self::FAILURE;
        }

        $vao = fopen('compress.zlib://'.$file, 'rb');
        $tam = SaoLuu::fileMatKhau($cauHinh);
        $bat = microtime(true);

        try {
            $kq = $vao === false ? null : Process::timeout(1800)->input($vao)
                ->run([$congCu, '--defaults-extra-file='.$tam, '--default-character-set=utf8mb4', $ten]);
        } catch (Throwable) {
            $kq = null;
        } finally {
            @unlink($tam);

            if (is_resource($vao)) {
                fclose($vao);
            }
        }

        if ($kq === null || ! $kq->successful()) {
            $this->error('✘ Nạp hỏng: '.$congCu.' thoát mã '.($kq?->exitCode() ?? 'không rõ'));

            return self::FAILURE;
        }

        $this->info(sprintf('Đã nạp %s (%.1f MB nén) trong %.1f giây', basename($file), (int) filesize($file) / 1048576, microtime(true) - $bat));

        return self::SUCCESS;
    }
}
