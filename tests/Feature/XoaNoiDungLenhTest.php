<?php

use App\Models\User;
use App\Support\NhapNoiDung\XoaNoiDung;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Process\PendingProcess;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;

// app:xoa-noi-dung (14/12/2026): không --ghi thì chỉ đếm; --ghi cần --xac-nhan=xoa-het, sao lưu database và nén audio bài
// nghe trước, rồi xoá hết bảng nội dung, dữ liệu học, audio; giữ tài khoản, khung, ảnh mỗi ngày, số liệu tổng.

const XND_GIONG = 'de_DE-thorsten-medium';

beforeEach(function () {
    $this->seed();
    $this->nd = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    $this->u = User::factory()->create();
    $bay = now()->getTimestamp();
    $the = (int) DB::table('cards')->value('id');

    DB::table('card_progress')->insert(['user_id' => $this->u->id, 'card_id' => $the, 'box' => 1, 'due_at' => $bay + 86400, 'reps' => 1,
        'lapses' => 0, 'last_rating' => 2, 'first_seen_at' => $bay, 'last_seen_at' => $bay]);
    DB::table('review_logs')->insert(['user_id' => $this->u->id, 'card_id' => $the, 'mode' => 'flashcard', 'rating' => 2,
        'box_before' => 0, 'box_after' => 1, 'reviewed_at' => $bay]);
    DB::table('decks')->insert(['owner_type' => 'user', 'owner_id' => $this->u->id, 'lang' => 'de', 'name' => 'Bộ của tôi', 'created_at' => $bay]);
    DB::table('user_stats')->insert(['user_id' => $this->u->id]);
    DB::table('user_courses')->insert(['user_id' => $this->u->id, 'course_id' => (int) (DB::table('courses')->value('id') ?? 1),
        'current_topic_id' => (int) DB::table('topics')->value('id'), 'enrolled_at' => $bay]);
    DB::table('daily_photos')->insert(['title_vi' => 'Ảnh giữ lại', 'created_at' => $bay]);

    $this->goc = sys_get_temp_dir().'/xoa-noi-dung-'.getmypid();
    File::deleteDirectory($this->goc);
    $this->audio = $this->goc.'/audio';
    File::ensureDirectoryExists($this->audio.'/'.XND_GIONG.'/ab');
    File::ensureDirectoryExists($this->audio.'/nghe');
    file_put_contents($this->audio.'/'.XND_GIONG.'/ab/abc.mp3', str_repeat('x', 100));
    file_put_contents($this->audio.'/nghe/bai-1.mp3', str_repeat('y', 200));
    file_put_contents($this->audio.'/ghi-chu.txt', 'giữ');
    config(['noi_dung.thu_muc_audio' => $this->audio, 'sao_luu.thu_muc' => $this->goc.'/sao-luu']);
});

afterEach(function () {
    File::deleteDirectory($this->goc);
});

/** Giả lập công cụ: có mariadb-dump; dump viết file đủ (hoặc thoát $maDump), tar tạo file đích. */
function xndGiaCongCu(int $maDump = 0): void
{
    Process::fake(function (PendingProcess $p) use ($maDump) {
        $lenh = is_array($p->command) ? array_values($p->command) : array_map(fn ($x) => trim($x, "'\""), preg_split('/\s+/', trim($p->command)) ?: []);
        $chuoi = implode(' ', $lenh);

        if (preg_match('/command -v ([\w-]+)/', $chuoi, $m)) {
            return Process::result(exitCode: $m[1] === 'mariadb-dump' ? 0 : 1);
        }

        if (($lenh[0] ?? '') === 'tar') {
            file_put_contents((string) $lenh[2], 'tar');

            return Process::result(exitCode: 0);
        }

        if ($maDump === 0 && preg_match('/--result-file=(\S+)/', $chuoi, $m)) {
            file_put_contents($m[1], str_repeat("-- dòng\n", 300)."-- Dump completed\n");
        }

        return Process::result(exitCode: $maDump);
    });
}

/** @return array<string, int> */
function xndSoDong(): array
{
    return XoaNoiDung::dem();
}

it('không --ghi: chỉ đếm, in số người và audio, không xoá gì', function () {
    $truoc = xndSoDong();

    expect(Artisan::call('app:xoa-noi-dung'))->toBe(0);
    $ra = Artisan::output();

    expect($ra)->toContain('== Nội dung')->toContain('card_progress')->toContain('Người có dữ liệu học: 1')
        ->toContain(XND_GIONG)->toContain('sẽ xoá')->toContain('ghi-chu.txt')->toContain('Chỉ đếm: không xoá gì.')
        ->and(xndSoDong())->toBe($truoc)
        ->and($truoc['cards'])->toBeGreaterThan(0)
        ->and($truoc['card_progress'])->toBe(1)
        ->and(is_file($this->audio.'/nghe/bai-1.mp3'))->toBeTrue();
});

it('--ghi thiếu hay sai xác nhận: mã 1, không xoá gì', function (array $thamSo) {
    $truoc = xndSoDong();

    expect(Artisan::call('app:xoa-noi-dung', $thamSo))->toBe(1)
        ->and(Artisan::output())->toContain('--xac-nhan=xoa-het')
        ->and(xndSoDong())->toBe($truoc)
        ->and(is_file($this->audio.'/'.XND_GIONG.'/ab/abc.mp3'))->toBeTrue();
})->with([
    'thiếu' => [['--ghi' => true]],
    'sai' => [['--ghi' => true, '--xac-nhan' => 'co']],
]);

it('--ghi: sao lưu, nén audio bài nghe, xoá hết bảng và audio; giữ tài khoản, khung, ảnh mỗi ngày, số liệu tổng', function () {
    xndGiaCongCu();
    $nguoi = DB::table('users')->count();
    $khoaHoc = DB::table('courses')->count();
    $loaiThe = DB::table('card_collections')->count();

    expect(Artisan::call('app:xoa-noi-dung', ['--ghi' => true, '--xac-nhan' => 'xoa-het']))->toBe(0);
    $ra = Artisan::output();

    expect($ra)->toContain('✔ Đã xoá hết')
        ->and(array_filter(xndSoDong()))->toBe([])
        ->and(DB::table('user_courses')->where('user_id', $this->u->id)->count())->toBe(1)
        ->and(DB::table('user_stats')->where('user_id', $this->u->id)->count())->toBe(1)
        ->and(DB::table('users')->count())->toBe($nguoi)
        ->and(DB::table('courses')->count())->toBe($khoaHoc)
        ->and(DB::table('card_collections')->count())->toBe($loaiThe)
        ->and(DB::table('daily_photos')->count())->toBe(1)
        ->and(DB::table('audit_logs')->where('action', 'noi_dung.xoa_het')->count())->toBe(1)
        ->and(is_dir($this->audio.'/'.XND_GIONG))->toBeFalse()
        ->and(is_dir($this->audio.'/nghe'))->toBeFalse()
        ->and(is_file($this->audio.'/ghi-chu.txt'))->toBeTrue()
        ->and(glob($this->goc.'/sao-luu/giu/*-truoc-xoa-noi-dung.sql.gz'))->toHaveCount(1)
        ->and(glob($this->goc.'/sao-luu/giu/*-audio-nghe.tar.gz'))->toHaveCount(1);
});

it('sao lưu hỏng: mã 1, không xoá dòng nào, audio còn nguyên', function () {
    xndGiaCongCu(maDump: 2);
    $truoc = xndSoDong();

    expect(Artisan::call('app:xoa-noi-dung', ['--ghi' => true, '--xac-nhan' => 'xoa-het']))->toBe(1)
        ->and(Artisan::output())->toContain('✘ Sao lưu database hỏng. Không xoá gì.')
        ->and(xndSoDong())->toBe($truoc)
        ->and(is_file($this->audio.'/nghe/bai-1.mp3'))->toBeTrue()
        ->and(is_file($this->audio.'/'.XND_GIONG.'/ab/abc.mp3'))->toBeTrue();
});
