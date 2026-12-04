<?php

use Illuminate\Process\PendingProcess;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;

// Sao lưu trước migration (app:sao-luu): chỉ khi có migration mới; mật khẩu không lên dòng lệnh; hỏng thì mã 1, không để
// file dở; giữ 7 bản mới nhất; không in host, user, mật khẩu.

const MAT_KHAU_GIA = 'p@ss "w0rd" \\ ;#x';

beforeEach(function () {
    $this->thuMuc = sys_get_temp_dir().'/sao-luu-test-'.getmypid();
    File::deleteDirectory($this->thuMuc);
    config(['sao_luu.thu_muc' => $this->thuMuc]);
    $ket = config('database.default');
    config(["database.connections.{$ket}.host" => 'may-chu-bi-mat.vidu', "database.connections.{$ket}.username" => 'nguoi_dung_bi_mat',
        "database.connections.{$ket}.password" => MAT_KHAU_GIA]);
    $this->ketNoiChinh = $ket;
});

afterEach(function () {
    // Trả kết nối chính về như cũ trước khi RefreshDatabase lùi transaction (test sqlite đổi database.default)
    config(['database.default' => $this->ketNoiChinh]);
    File::deleteDirectory($this->thuMuc);
});

/** Có một migration chưa chạy (xoá dòng của migration mới nhất; RefreshDatabase trả lại sau test). */
function coMigrationCho(): void
{
    DB::table('migrations')->where('id', DB::table('migrations')->max('id'))->delete();
}

/**
 * Giả lập công cụ: $co là công cụ có trên máy; $dump(path) viết file kết quả, trả mã thoát. Trả về chỗ ghi lại các lần
 * gọi công cụ dump ($g->goi) và file tạm lúc công cụ chạy ($g->tam). (Không ghi vào thuộc tính của test: test() trả một
 * proxy, gán thêm phần tử vào mảng qua proxy thì PHP báo lỗi.)
 *
 * @param  list<string>  $co
 */
function giaCongCu(array $co, ?Closure $dump = null): stdClass
{
    $g = (object) ['goi' => [], 'tam' => null];
    Process::fake(function (PendingProcess $p) use ($co, $dump, $g) {
        // Lệnh có thể là mảng hoặc chuỗi đã thoát (tuỳ bản Laravel): quy về mảng
        $lenh = is_array($p->command) ? array_values($p->command) : array_map(fn ($x) => trim($x, "'\""), preg_split('/\s+/', trim($p->command)) ?: []);
        $chuoi = implode(' ', $lenh);

        if (preg_match('/command -v ([\w-]+)/', $chuoi, $m)) {
            return Process::result(exitCode: in_array($m[1], $co, true) ? 0 : 1);
        }

        $g->goi[] = $lenh;
        $thamSo = fn (string $ten) => preg_match('/--'.$ten.'=(\S+)/', $chuoi, $m) ? $m[1] : '';
        $tam = $thamSo('defaults-extra-file');
        $g->tam = ['ton_tai' => is_file($tam), 'quyen' => is_file($tam) ? fileperms($tam) & 0777 : null, 'chu' => is_file($tam) ? (string) file_get_contents($tam) : '', 'duong' => $tam];

        return Process::result(exitCode: $dump !== null ? $dump($thamSo('result-file')) : 0);
    });

    return $g;
}

function dumpTot(string $ra): int
{
    file_put_contents($ra, "-- MariaDB dump\n".str_repeat("INSERT INTO t VALUES (1,'Grüße');\n", 100)."-- Dump completed on 2026-11-29 10:00:00\n");

    return 0;
}

function banSaoLuu(): array
{
    return array_map('basename', glob(test()->thuMuc.'/*') ?: []);
}

it('không có migration chờ: không gọi công cụ, mã 0', function () {
    $g = giaCongCu(['mariadb-dump'], fn ($ra) => dumpTot($ra));

    $this->artisan('app:sao-luu', ['--neu-co-migration' => true])->expectsOutputToContain('Không có migration mới, không sao lưu')->assertSuccessful();
    expect($g->goi)->toBe([])->and(banSaoLuu())->toBe([]);
});

it('có migration chờ: gọi đúng một lần, mật khẩu ở file tạm 0600 rồi file tạm bị xoá; file .gz giải nén ra đúng nội dung', function () {
    coMigrationCho();
    $g = giaCongCu(['mariadb-dump', 'mysqldump'], fn ($ra) => dumpTot($ra));

    expect(Artisan::call('app:sao-luu', ['--neu-co-migration' => true, '--ten' => '20261129-abc1234']))->toBe(0);
    $ra = Artisan::output();
    $dong = implode(' ', $g->goi[0]);

    expect($g->goi)->toHaveCount(1)
        ->and($g->goi[0][0])->toBe('mariadb-dump')
        ->and($g->goi[0])->toContain('--single-transaction', '--quick', '--no-tablespaces', '--skip-lock-tables', '--default-character-set=utf8mb4')
        ->and(end($g->goi[0]))->toBe((string) config('database.connections.'.config('database.default').'.database'))
        ->and($dong)->not->toContain('p@ss')->not->toContain('nguoi_dung_bi_mat')->not->toContain('may-chu-bi-mat')
        ->and($g->tam['ton_tai'])->toBeTrue()
        // Windows không có quyền kiểu Unix: chỉ kiểm 0600 ở Linux, macOS
        ->and(PHP_OS_FAMILY === 'Windows' || $g->tam['quyen'] === 0600)->toBeTrue('file tạm phải có quyền 0600')
        ->and($g->tam['chu'])->toContain('[client]')->toContain('password="p@ss \"w0rd\" \\\\ ;#x"')->toContain('user="nguoi_dung_bi_mat"')
        ->and(is_file($g->tam['duong']))->toBeFalse();

    $ban = banSaoLuu();
    expect($ban)->toHaveCount(1)->and($ban[0])->toMatch('/^\d{14}-20261129-abc1234\.sql\.gz$/')
        ->and(gzdecode((string) file_get_contents($this->thuMuc.'/'.$ban[0])))->toContain("VALUES (1,'Grüße')")->toContain('-- Dump completed')
        ->and($ra)->toContain('Đã sao lưu: '.$ban[0])->toContain('đang giữ 1 bản')
        ->and($ra)->not->toContain('may-chu-bi-mat')->not->toContain('nguoi_dung_bi_mat')->not->toContain('p@ss');
});

it('không có mariadb-dump thì dùng mysqldump', function () {
    $g = giaCongCu(['mysqldump'], fn ($ra) => dumpTot($ra));

    $this->artisan('app:sao-luu')->assertSuccessful();
    expect($g->goi[0][0])->toBe('mysqldump');
});

it('công cụ thoát mã khác 0: mã 1, không để lại .sql hay .gz, file tạm vẫn bị xoá, không in lỗi của công cụ', function () {
    $g = giaCongCu(['mariadb-dump'], function (string $ra) {
        file_put_contents($ra, '-- dở');

        return 2;
    });

    $this->artisan('app:sao-luu')->expectsOutputToContain('mariadb-dump thoát mã 2')->doesntExpectOutputToContain('may-chu-bi-mat')->assertFailed();
    expect(banSaoLuu())->toBe([])->and(is_file($g->tam['duong']))->toBeFalse();
});

it('file ra thiếu dòng "-- Dump completed", quá nhỏ hoặc không có: mã 1, không để lại file', function (string $kieu) {
    $g = giaCongCu(['mariadb-dump'], function (string $ra) use ($kieu) {
        match ($kieu) {
            'thieu_dong_ket' => file_put_contents($ra, str_repeat("INSERT INTO t VALUES (1);\n", 100)),
            'qua_nho' => file_put_contents($ra, "-- Dump completed\n"),
            default => null,
        };

        return 0;
    });

    $this->artisan('app:sao-luu')->expectsOutputToContain('file dump không đủ')->assertFailed();
    expect(banSaoLuu())->toBe([]);
})->with(['thieu_dong_ket', 'qua_nho', 'khong_co_file']);

it('thiếu cả hai công cụ: mã 1 và đúng câu báo', function () {
    $g = giaCongCu([]);

    $this->artisan('app:sao-luu')->expectsOutputToContain('✘ Máy chủ không có mariadb-dump hay mysqldump')->assertFailed();
    expect($g->goi)->toBe([]);
});

it('đang có 9 bản thì sau khi chạy còn 7 bản mới nhất', function () {
    File::ensureDirectoryExists($this->thuMuc);
    foreach (range(1, 9) as $i) {
        file_put_contents($this->thuMuc.sprintf('/2026010%d000000-cu.sql.gz', $i), 'x');
    }
    $g = giaCongCu(['mariadb-dump'], fn ($ra) => dumpTot($ra));

    $this->artisan('app:sao-luu', ['--ten' => 'moi'])->expectsOutputToContain('đang giữ 7 bản')->assertSuccessful();
    $ban = banSaoLuu();
    sort($ban);
    expect($ban)->toHaveCount(7)->and($ban[0])->toBe('20260104000000-cu.sql.gz')->and(end($ban))->toEndWith('-moi.sql.gz');
});

it('kết nối sqlite: bỏ qua, mã 0, không gọi gì', function () {
    $g = giaCongCu(['mariadb-dump'], fn ($ra) => dumpTot($ra));
    config(['database.connections.sqlite_thu' => ['driver' => 'sqlite', 'database' => ':memory:'], 'database.default' => 'sqlite_thu']);

    $this->artisan('app:sao-luu', ['--neu-co-migration' => true])->expectsOutputToContain('bỏ qua')->assertSuccessful();
    expect($g->goi)->toBe([]);
    Process::assertNothingRan();
});

it('--ra: ghi đúng file đó, không đụng các bản đang giữ dù đã đủ 7 bản', function () {
    File::ensureDirectoryExists($this->thuMuc);
    foreach (range(1, 7) as $i) {
        file_put_contents($this->thuMuc.sprintf('/2026010%d000000-cu.sql.gz', $i), 'x');
    }
    $ra = sys_get_temp_dir().'/dien-tap-'.getmypid().'/goc.sql.gz';
    File::deleteDirectory(dirname($ra));
    $g = giaCongCu(['mariadb-dump'], fn ($f) => dumpTot($f));

    $this->artisan('app:sao-luu', ['--ra' => $ra])->expectsOutputToContain('Đã sao lưu ra goc.sql.gz')->assertSuccessful();

    expect(is_file($ra))->toBeTrue()
        ->and(gzdecode((string) file_get_contents($ra)))->toContain('-- Dump completed')
        ->and(is_file(substr($ra, 0, -3)))->toBeFalse()
        ->and(banSaoLuu())->toHaveCount(7)
        ->and($g->goi)->toHaveCount(1);
    File::deleteDirectory(dirname($ra));
});

it('--ra sai đuôi: mã 1, không gọi công cụ; --ra mà công cụ hỏng thì không để lại file', function () {
    $g = giaCongCu(['mariadb-dump'], function (string $f) {
        file_put_contents($f, '-- dở');

        return 2;
    });

    $this->artisan('app:sao-luu', ['--ra' => sys_get_temp_dir().'/goc.sql'])->expectsOutputToContain('đuôi .sql.gz')->assertFailed();
    expect($g->goi)->toBe([]);

    $ra = sys_get_temp_dir().'/dien-tap-hong-'.getmypid().'.sql.gz';
    $this->artisan('app:sao-luu', ['--ra' => $ra])->assertFailed();
    expect(is_file($ra))->toBeFalse()->and(is_file(substr($ra, 0, -3)))->toBeFalse();
});

it('cổng beta: lịch có sao lưu mỗi đêm lúc 02:47 giờ Việt Nam (19:47 UTC)', function () {
    Artisan::call('schedule:list');
    $ra = Artisan::output();
    expect($ra)->toContain('app:sao-luu --ten=hang-ngay --giu=7')->toMatch('/47\s+19\s+\*\s+\*\s+\*\s+php artisan app:sao-luu/');
});
