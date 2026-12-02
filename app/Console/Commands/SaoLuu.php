<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Database\Migrations\Migrator;
use Illuminate\Support\Facades\Process;
use Throwable;

/**
 * Sao lưu database ra storage/app/sao-luu/<YmdHis>-<tên>.sql.gz (deploy gọi ngay trước migration, chỉ khi có migration
 * mới). Mật khẩu đi qua file tạm quyền 0600, không nằm trên dòng lệnh; không in host, user, mật khẩu hay lỗi của công cụ.
 */
class SaoLuu extends Command
{
    protected $signature = 'app:sao-luu
        {--neu-co-migration : Chỉ sao lưu khi còn migration chưa chạy}
        {--ten= : Phần cuối tên file (vd tên bản deploy)}
        {--giu=7 : Số bản mới nhất được giữ}
        {--ra= : Ghi bản sao lưu ra đúng file này (đuôi .sql.gz); không tính vào các bản đang giữ, không xoá bản nào}';

    protected $description = 'Sao lưu database (mariadb-dump hoặc mysqldump, nén gzip), giữ một số bản mới nhất';

    /** Công cụ dump, theo thứ tự ưu tiên. */
    public const CONG_CU = ['mariadb-dump', 'mysqldump'];

    /** File dump đạt khi lớn hơn chừng này byte và có dòng kết thúc của công cụ. */
    private const TOI_THIEU_BYTE = 1024;

    private const DONG_KET = '-- Dump completed';

    public function handle(Migrator $migrator): int
    {
        $cauHinh = (array) config('database.connections.'.config('database.default'));

        if (! in_array($cauHinh['driver'] ?? '', ['mysql', 'mariadb'], true)) {
            $this->line('Kết nối database không phải MySQL hay MariaDB: bỏ qua sao lưu.');

            return self::SUCCESS;
        }

        if ($this->option('neu-co-migration') && ! self::coMigrationCho($migrator)) {
            $this->line('Không có migration mới, không sao lưu');

            return self::SUCCESS;
        }

        $congCu = self::timCongCu();

        if ($congCu === null) {
            $this->error('✘ Máy chủ không có mariadb-dump hay mysqldump');

            return self::FAILURE;
        }

        $raFile = trim((string) $this->option('ra'));

        if ($raFile !== '' && ! str_ends_with($raFile, '.sql.gz')) {
            $this->error('✘ --ra phải là file có đuôi .sql.gz');

            return self::FAILURE;
        }

        $thuMuc = $raFile !== '' ? dirname($raFile) : self::thuMuc();

        if (! is_dir($thuMuc) && ! mkdir($thuMuc, 0700, true) && ! is_dir($thuMuc)) {
            $this->error('✘ Không tạo được thư mục sao lưu');

            return self::FAILURE;
        }

        if ($raFile !== '') {
            $gz = $raFile;
            $sql = substr($raFile, 0, -3);
        } else {
            $ten = trim((string) preg_replace('/[^A-Za-z0-9._-]+/', '-', (string) $this->option('ten')), '-.');
            $goc = $thuMuc.'/'.now()->format('YmdHis').'-'.($ten !== '' ? mb_substr($ten, 0, 80) : 'tay');
            $sql = $goc.'.sql';
            $gz = $goc.'.sql.gz';
        }
        $tam = self::fileMatKhau($cauHinh);

        try {
            $kq = Process::timeout(900)->run([
                $congCu, '--defaults-extra-file='.$tam, '--single-transaction', '--quick', '--no-tablespaces', '--skip-lock-tables',
                '--default-character-set=utf8mb4', '--result-file='.$sql, (string) ($cauHinh['database'] ?? ''),
            ]);
        } catch (Throwable) {
            $kq = null;
        } finally {
            @unlink($tam);
        }

        if ($kq === null || ! $kq->successful()) {
            @unlink($sql);
            $this->error('✘ Sao lưu hỏng: '.$congCu.' thoát mã '.($kq?->exitCode() ?? 'không rõ').'; chưa migrate, bản đang chạy giữ nguyên');

            return self::FAILURE;
        }

        if (! self::dumpDu($sql)) {
            @unlink($sql);
            $this->error('✘ Sao lưu hỏng: file dump không đủ (thiếu dòng "'.self::DONG_KET.'" hoặc quá nhỏ)');

            return self::FAILURE;
        }

        if (! self::nen($sql, $gz)) {
            @unlink($sql);
            @unlink($gz);
            $this->error('✘ Sao lưu hỏng: không nén được file dump');

            return self::FAILURE;
        }

        @unlink($sql);

        if ($raFile !== '') {
            $this->info(sprintf('Đã sao lưu ra %s (%.1f MB)', basename($gz), (int) filesize($gz) / 1048576));

            return self::SUCCESS;
        }

        $giu = self::donBanCu(max(1, (int) $this->option('giu')));
        $this->info(sprintf('Đã sao lưu: %s (%.1f MB), đang giữ %d bản', basename($gz), (int) filesize($gz) / 1048576, $giu));

        return self::SUCCESS;
    }

    public static function thuMuc(): string
    {
        return rtrim((string) config('sao_luu.thu_muc', storage_path('app/sao-luu')), '/');
    }

    /** Dòng cho app:dung-luong: số bản sao lưu và tổng dung lượng. */
    public static function tomTat(): string
    {
        $ban = glob(self::thuMuc().'/*.sql.gz') ?: [];

        return sprintf('Sao lưu: %d bản, %.1f MB', count($ban), array_sum(array_map(fn ($f) => (int) filesize($f), $ban)) / 1048576);
    }

    /** Còn migration chưa chạy (database chưa có bảng migrations, tức lần đầu, thì coi như không). */
    private static function coMigrationCho(Migrator $migrator): bool
    {
        if (! $migrator->repositoryExists()) {
            return false;
        }

        $files = $migrator->getMigrationFiles([database_path('migrations'), ...$migrator->paths()]);

        return array_diff(array_keys($files), $migrator->getRepository()->getRan()) !== [];
    }

    /** @param  list<string>  $cacCongCu */
    public static function timCongCu(array $cacCongCu = self::CONG_CU): ?string
    {
        foreach ($cacCongCu as $ten) {
            try {
                if (Process::run(['sh', '-c', 'command -v '.$ten])->successful()) {
                    return $ten;
                }
            } catch (Throwable) {
                // không chạy được sh: coi như không có công cụ này
            }
        }

        return null;
    }

    /**
     * File [client] quyền 0600 cho --defaults-extra-file (mật khẩu không lên dòng lệnh, không vào danh sách tiến trình).
     *
     * @param  array<string, mixed>  $cauHinh
     */
    public static function fileMatKhau(array $cauHinh): string
    {
        $tam = (string) tempnam(sys_get_temp_dir(), 'saoluu');
        chmod($tam, 0600);
        $giaTri = fn (mixed $v) => '"'.addcslashes((string) $v, "\\\"\n").'"';
        $dong = ['[client]', 'host='.$giaTri($cauHinh['host'] ?? '127.0.0.1'), 'port='.(int) ($cauHinh['port'] ?? 3306),
            'user='.$giaTri($cauHinh['username'] ?? ''), 'password='.$giaTri($cauHinh['password'] ?? '')];
        file_put_contents($tam, implode("\n", $dong)."\n");

        return $tam;
    }

    private static function dumpDu(string $sql): bool
    {
        $co = is_file($sql) ? (int) filesize($sql) : 0;

        if ($co <= self::TOI_THIEU_BYTE) {
            return false;
        }

        $f = fopen($sql, 'rb');

        if ($f === false) {
            return false;
        }

        fseek($f, max(0, $co - 4096));
        $duoi = (string) stream_get_contents($f);
        fclose($f);

        return str_contains($duoi, self::DONG_KET);
    }

    /** Nén từng khối 1 MB (file lớn không phải đọc hết vào bộ nhớ). */
    private static function nen(string $sql, string $gz): bool
    {
        $vao = fopen($sql, 'rb');
        $ra = gzopen($gz, 'wb6');

        if ($vao === false || $ra === false) {
            return false;
        }

        $ok = true;

        while (! feof($vao)) {
            $khoi = fread($vao, 1048576);

            if ($khoi === false || ($khoi !== '' && gzwrite($ra, $khoi) === false)) {
                $ok = false;
                break;
            }
        }

        fclose($vao);

        return gzclose($ra) && $ok;
    }

    /** Xoá các bản ngoài $giu bản mới nhất (tên bắt đầu bằng YmdHis nên xếp theo tên là theo thời gian). */
    private static function donBanCu(int $giu): int
    {
        $ban = glob(self::thuMuc().'/*.sql.gz') ?: [];
        rsort($ban);

        foreach (array_slice($ban, $giu) as $f) {
            @unlink($f);
        }

        return min($giu, count($ban));
    }
}
