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
    $this->goi = [];
    $this->tamTrongLuc = null;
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
 * Giả lập công cụ: $co là công cụ có trên máy; $dump(path) viết file kết quả, trả mã thoát.
 *
 * @param  list<string>  $co
 */
function giaCongCu(array $co, ?Closure $dump = null): void
{
    $t = test();
    Process::fake(function (PendingProcess $p) use ($co, $dump, $t) {
        $lenh = is_array($p->command) ? $p->command : [$p->command];

        if ($lenh[0] === 'sh') {
            return Process::result(exitCode: in_array(substr($lenh[2], strlen('command -v ')), $co, true) ? 0 : 1);
        }

        $t->goi[] = $lenh;
        $tam = substr((string) collect($lenh)->first(fn ($x) => str_starts_with($x, '--defaults-extra-file=')), strlen('--defaults-extra-file='));
        $t->tamTrongLuc = ['ton_tai' => is_file($tam), 'quyen' => is_file($tam) ? fileperms($tam) & 0777 : null, 'chu' => is_file($tam) ? file_get_contents($tam) : '', 'duong' => $tam];
        $ra = substr((string) collect($lenh)->first(fn ($x) => str_starts_with($x, '--result-file=')), strlen('--result-file='));

        return Process::result(exitCode: $dump !== null ? $dump($ra) : 0);
    });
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
    giaCongCu(['mariadb-dump'], fn ($ra) => dumpTot($ra));

    $this->artisan('app:sao-luu', ['--neu-co-migration' => true])->expectsOutputToContain('Không có migration mới, không sao lưu')->assertSuccessful();
    expect($this->goi)->toBe([])->and(banSaoLuu())->toBe([]);
});

it('có migration chờ: gọi đúng một lần, mật khẩu ở file tạm 0600 rồi file tạm bị xoá; file .gz giải nén ra đúng nội dung', function () {
    coMigrationCho();
    giaCongCu(['mariadb-dump', 'mysqldump'], fn ($ra) => dumpTot($ra));

    expect(Artisan::call('app:sao-luu', ['--neu-co-migration' => true, '--ten' => '20261129-abc1234']))->toBe(0);
    $ra = Artisan::output();
    $dong = implode(' ', $this->goi[0]);

    expect($this->goi)->toHaveCount(1)
        ->and($this->goi[0][0])->toBe('mariadb-dump')
        ->and($this->goi[0])->toContain('--single-transaction', '--quick', '--no-tablespaces', '--skip-lock-tables', '--default-character-set=utf8mb4')
        ->and(end($this->goi[0]))->toBe((string) config('database.connections.'.config('database.default').'.database'))
        ->and($dong)->not->toContain('p@ss')->not->toContain('nguoi_dung_bi_mat')->not->toContain('may-chu-bi-mat')
        ->and($this->tamTrongLuc['ton_tai'])->toBeTrue()
        ->and($this->tamTrongLuc['quyen'])->toBe(0600)
        ->and($this->tamTrongLuc['chu'])->toContain('[client]')->toContain('password="p@ss \"w0rd\" \\\\ ;#x"')->toContain('user="nguoi_dung_bi_mat"')
        ->and(is_file($this->tamTrongLuc['duong']))->toBeFalse();

    $ban = banSaoLuu();
    expect($ban)->toHaveCount(1)->and($ban[0])->toMatch('/^\d{14}-20261129-abc1234\.sql\.gz$/')
        ->and(gzdecode((string) file_get_contents($this->thuMuc.'/'.$ban[0])))->toContain("VALUES (1,'Grüße')")->toContain('-- Dump completed')
        ->and($ra)->toContain('Đã sao lưu: '.$ban[0])->toContain('đang giữ 1 bản')
        ->and($ra)->not->toContain('may-chu-bi-mat')->not->toContain('nguoi_dung_bi_mat')->not->toContain('p@ss');
});

it('không có mariadb-dump thì dùng mysqldump', function () {
    giaCongCu(['mysqldump'], fn ($ra) => dumpTot($ra));

    $this->artisan('app:sao-luu')->assertSuccessful();
    expect($this->goi[0][0])->toBe('mysqldump');
});

it('công cụ thoát mã khác 0: mã 1, không để lại .sql hay .gz, file tạm vẫn bị xoá, không in lỗi của công cụ', function () {
    giaCongCu(['mariadb-dump'], function (string $ra) {
        file_put_contents($ra, '-- dở');

        return 2;
    });

    $this->artisan('app:sao-luu')->expectsOutputToContain('mariadb-dump thoát mã 2')->doesntExpectOutputToContain('may-chu-bi-mat')->assertFailed();
    expect(banSaoLuu())->toBe([])->and(is_file($this->tamTrongLuc['duong']))->toBeFalse();
});

it('file ra thiếu dòng "-- Dump completed", quá nhỏ hoặc không có: mã 1, không để lại file', function (string $kieu) {
    giaCongCu(['mariadb-dump'], function (string $ra) use ($kieu) {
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
    giaCongCu([]);

    $this->artisan('app:sao-luu')->expectsOutputToContain('✘ Máy chủ không có mariadb-dump hay mysqldump')->assertFailed();
    expect($this->goi)->toBe([]);
});

it('đang có 9 bản thì sau khi chạy còn 7 bản mới nhất', function () {
    File::ensureDirectoryExists($this->thuMuc);
    foreach (range(1, 9) as $i) {
        file_put_contents($this->thuMuc.sprintf('/2026010%d000000-cu.sql.gz', $i), 'x');
    }
    giaCongCu(['mariadb-dump'], fn ($ra) => dumpTot($ra));

    $this->artisan('app:sao-luu', ['--ten' => 'moi'])->expectsOutputToContain('đang giữ 7 bản')->assertSuccessful();
    $ban = banSaoLuu();
    sort($ban);
    expect($ban)->toHaveCount(7)->and($ban[0])->toBe('20260104000000-cu.sql.gz')->and(end($ban))->toEndWith('-moi.sql.gz');
});

it('kết nối sqlite: bỏ qua, mã 0, không gọi gì', function () {
    giaCongCu(['mariadb-dump'], fn ($ra) => dumpTot($ra));
    config(['database.connections.sqlite_thu' => ['driver' => 'sqlite', 'database' => ':memory:'], 'database.default' => 'sqlite_thu']);

    $this->artisan('app:sao-luu', ['--neu-co-migration' => true])->expectsOutputToContain('bỏ qua')->assertSuccessful();
    expect($this->goi)->toBe([]);
    Process::assertNothingRan();
});
