<?php

use App\Console\Commands\DemBang;
use Illuminate\Process\PendingProcess;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Route;

// Lệnh dùng cho diễn tập (docs/viec-dien-tap.md, T3, T4 và bước nạp của T5): đếm bảng, so hai lần đếm, gọi trang bên trong
// PHP, nạp bản sao lưu vào database thử (chặn database của web thật).

beforeEach(function () {
    $this->tam = sys_get_temp_dir().'/dien-tap-lenh-'.getmypid();
    File::deleteDirectory($this->tam);
    File::ensureDirectoryExists($this->tam);
});

afterEach(fn () => File::deleteDirectory($this->tam));

it('dem-bang: đếm thật mọi bảng, xếp theo tên, ghi JSON; không ghi gì vào database', function () {
    $this->seed();
    $truoc = DB::table('languages')->count();

    expect(Artisan::call('app:dem-bang', ['--json' => $this->tam.'/truoc.json']))->toBe(0);
    $ra = Artisan::output();
    $dem = json_decode((string) file_get_contents($this->tam.'/truoc.json'), true);
    $ten = array_keys($dem);
    $xep = $ten;
    sort($xep);

    expect($ten)->toBe($xep)->toContain('users', 'cards', 'review_logs', 'content_translations')
        ->and($dem['languages'])->toBe($truoc)->toBeGreaterThan(0)
        ->and($ra)->toContain('languages, '.$truoc)->toContain(count($dem).' bảng')
        ->and(DB::table('languages')->count())->toBe($truoc);
});

it('dem-bang --so-voi: chỉ in bảng đổi số dòng, bảng mới, bảng mất; file không đọc được thì mã 1', function () {
    $this->seed();
    Artisan::call('app:dem-bang', ['--json' => $this->tam.'/truoc.json']);
    $truoc = json_decode((string) file_get_contents($this->tam.'/truoc.json'), true);
    $truoc['bang_da_mat'] = 4;
    file_put_contents($this->tam.'/truoc.json', json_encode($truoc));
    DB::table('settings')->insert(['name' => 'thu.dem_bang', 'value' => '1', 'is_secret' => 0, 'updated_at' => time()]);

    expect(Artisan::call('app:dem-bang', ['--so-voi' => $this->tam.'/truoc.json']))->toBe(0);
    $ra = Artisan::output();
    expect($ra)->toContain('Bảng đổi số dòng')
        ->toContain('settings: '.$truoc['settings'].' → '.($truoc['settings'] + 1))
        ->toContain('bang_da_mat: 4 → đã mất')
        ->not->toContain('languages:');

    expect(DemBang::soSanh(['a' => 1, 'b' => 2], ['a' => 1, 'b' => 3, 'c' => 0]))->toBe(['b' => [2, 3], 'c' => [null, 0]])
        ->and(DemBang::soSanh(['a' => 1], ['a' => 1]))->toBe([]);

    $this->artisan('app:dem-bang', ['--so-voi' => $this->tam.'/khong-co.json'])->expectsOutputToContain('Không đọc được')->assertFailed();
});

it('thu-trang: gọi đủ sáu trang với tư cách khách, in mã và thời gian, mã 0 khi không trang nào từ 500', function () {
    $this->seed();

    expect(Artisan::call('app:thu-trang', ['--json' => $this->tam.'/trang.json']))->toBe(0);
    $kq = json_decode((string) file_get_contents($this->tam.'/trang.json'), true);

    expect(array_keys($kq))->toBe(['/up', '/', '/app', '/api/v1/chu-de', '/api/v1/ngu-phap', '/api/v1/bai-tap'])
        ->and($kq['/up']['ma'])->toBe(200)
        ->and(collect($kq)->every(fn ($t) => $t['ma'] < 500 && is_int($t['ms'])))->toBeTrue()
        ->and(Artisan::output())->toContain('✔ /up: 200');
});

it('thu-trang: trang lỗi 500 (kể cả ném ngoại lệ) thì mã 1; trang sai dạng bị từ chối', function () {
    Route::get('/loi-thu-trang', fn () => throw new RuntimeException('hỏng'));
    Route::get('/loi-503', fn () => response('bảo trì', 503));

    $this->artisan('app:thu-trang', ['--trang' => ['/up', '/loi-thu-trang']])
        ->expectsOutputToContain('✘ /loi-thu-trang: 500')->assertFailed();
    $this->artisan('app:thu-trang', ['--trang' => ['/loi-503']])->assertFailed();
    $this->artisan('app:thu-trang', ['--trang' => ['http://vidu.test/']])->expectsOutputToContain('không hợp lệ')->assertFailed();
});

it('nap-sao-luu: chặn web thật (production hoặc database lernbuch_app), thiếu --force, sai file; đủ điều kiện thì gọi công cụ với file tạm và nội dung giải nén', function () {
    $file = $this->tam.'/goc.sql.gz';
    file_put_contents($file, gzencode("CREATE TABLE t (a INT);\n-- Dump completed\n"));
    $ket = config('database.default');
    $goi = [];
    Process::fake(function (PendingProcess $p) use (&$goi) {
        $lenh = is_array($p->command) ? implode(' ', $p->command) : (string) $p->command;

        if (str_contains($lenh, 'command -v')) {
            return Process::result(exitCode: str_contains($lenh, 'mariadb') ? 0 : 1);
        }

        $goi[] = $lenh;

        return Process::result(exitCode: str_contains($lenh, 'hong_db') ? 1 : 0);
    });

    $this->artisan('app:nap-sao-luu', ['file' => $file])->expectsOutputToContain('Thiếu --force')->assertFailed();
    $this->artisan('app:nap-sao-luu', ['file' => $this->tam.'/khong-co.sql.gz', '--force' => true])->assertFailed();

    config(["database.connections.{$ket}.database" => 'lernbuch_app']);
    $this->artisan('app:nap-sao-luu', ['file' => $file, '--force' => true])->expectsOutputToContain('web thật')->assertFailed();

    config(["database.connections.{$ket}.database" => 'lernbuch_staging']);
    $this->app['env'] = 'production';
    $this->artisan('app:nap-sao-luu', ['file' => $file, '--force' => true])->expectsOutputToContain('web thật')->assertFailed();
    $this->app['env'] = 'testing';
    expect($goi)->toBe([]);

    $this->artisan('app:nap-sao-luu', ['file' => $file, '--force' => true])->expectsOutputToContain('Đã nạp goc.sql.gz')->assertSuccessful();
    expect($goi)->toHaveCount(1)->and($goi[0])->toContain('mariadb')->toContain('--defaults-extra-file=')->toContain('lernbuch_staging');

    config(["database.connections.{$ket}.database" => 'hong_db']);
    $this->artisan('app:nap-sao-luu', ['file' => $file, '--force' => true])->expectsOutputToContain('Nạp hỏng')->assertFailed();
});
