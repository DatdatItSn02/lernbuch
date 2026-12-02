<?php

use App\Models\User;
use App\Support\Hoc\Fsrs;
use App\Support\Hoc\LichOn;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

// G3 tuần 4, mục tự kiểm 6 và 7: lệnh app:chuyen-fsrs. Chạy thử không đổi gì; --ghi đổi S, D theo mức và số lần quên, bật
// công tắc, mức, hạn ôn, số lượt, nhật ký ôn giữ nguyên; chạy lại không đổi gì; kiểm sai thì lùi hết; --tat về 6 mức.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
    $this->travelTo(lucHoc('2026-12-07 09:00:00'));
    $this->a = User::factory()->create();
    $this->b = User::factory()->create();
    $bay = lucHoc('2026-12-01 09:00:00')->getTimestamp();
    $dong = fn (User $u, string $the, int $box, int $lapses, ?float $s = null, ?float $d = null) => [
        'user_id' => $u->id, 'card_id' => $this->m->the[$the], 'box' => $box, 'due_at' => $box === 0 ? null : $bay + 86400 * $box,
        'reps' => $box + $lapses, 'lapses' => $lapses, 'last_rating' => 2, 'stability' => $s, 'difficulty' => $d, 'first_seen_at' => $bay, 'last_seen_at' => $bay,
    ];
    DB::table('card_progress')->insert([
        $dong($this->a, 'die Zahl', 1, 0), $dong($this->a, 'eins', 2, 3), $dong($this->a, 'zwei', 3, 8), $dong($this->a, 'drei', 5, 20),
        $dong($this->b, 'die Zahl', 4, 1), $dong($this->b, 'eins', 0, 0),
        $dong($this->b, 'zwei', 2, 0, 4.56, 6.78),   // đã có S, D (bật rồi tắt): giữ nguyên
    ]);
    DB::table('review_logs')->insert(['user_id' => $this->a->id, 'card_id' => $this->m->the['eins'], 'mode' => 'flashcard', 'rating' => 2,
        'box_before' => 1, 'box_after' => 2, 'reviewed_at' => $bay]);
    $this->bang = fn () => DB::table('card_progress')->orderBy('user_id')->orderBy('card_id')
        ->get(['user_id', 'card_id', 'box', 'due_at', 'reps', 'lapses', 'last_seen_at'])->map(fn ($x) => (array) $x)->all();
});

function sd(User $u, int $the): array
{
    $p = DB::table('card_progress')->where('user_id', $u->id)->where('card_id', $the)->first();

    return Fsrs::doc($p->stability, $p->difficulty);
}

it('chạy thử: đếm theo mức, không đổi bảng nào, không bật', function () {
    $truoc = ($this->bang)();

    expect(Artisan::call('app:chuyen-fsrs'))->toBe(0);
    $ra = Artisan::output();

    expect($ra)->toContain('Lịch đang dùng: 6 mức')->toContain('mức 2: 1 thẻ cần chuyển')->toContain('Cần chuyển: 5 thẻ của 2 người')
        ->toContain('Chạy thử: không ghi gì.')
        ->and(($this->bang)())->toBe($truoc)
        ->and(DB::table('card_progress')->whereNotNull('stability')->count())->toBe(1)
        ->and(LichOn::fsrsTu())->toBeNull();
});

it('--ghi: S, D đúng theo mức và số lần quên (0, 3, 8, 20), giữ dòng đã có; mức, hạn, lượt, nhật ký không đổi; bật; có nhật ký', function () {
    $truoc = ($this->bang)();
    $soLog = DB::table('review_logs')->count();

    expect(Artisan::call('app:chuyen-fsrs', ['--ghi' => true]))->toBe(0);
    $ra = Artisan::output();
    $the = $this->m->the;

    expect(sd($this->a, $the['die Zahl']))->toBe(Fsrs::tuMuc(1, 0))->toBe([1.0, 2.12])
        ->and(sd($this->a, $the['eins']))->toBe(Fsrs::tuMuc(2, 3))->toBe([3.0, 9.7])
        ->and(sd($this->a, $the['zwei']))->toBe(Fsrs::tuMuc(3, 8))
        ->and(sd($this->a, $the['drei']))->toBe(Fsrs::tuMuc(5, 8))->toBe([30.0, 9.98])
        ->and(sd($this->b, $the['die Zahl']))->toBe([14.0, 7.4])
        ->and(sd($this->b, $the['eins']))->toBe([null, null])
        ->and(sd($this->b, $the['zwei']))->toBe([4.56, 6.78])
        ->and(($this->bang)())->toBe($truoc)
        ->and(DB::table('review_logs')->count())->toBe($soLog)
        ->and(LichOn::fsrsTu())->toBe(lucHoc('2026-12-07 09:00:00')->getTimestamp())
        ->and($ra)->toContain('Đã chuyển 5 thẻ của 2 người. Lịch ôn: FSRS-6 từ 07/12/2026 09:00 (giờ Việt Nam).');
    expect(json_decode((string) dongNhatKy('hoc.chuyen_fsrs')['changes'], true)['after'])->toMatchArray(['the' => 5, 'nguoi' => 2]);

    // Chạy lại: không còn gì để chuyển, mốc giữ nguyên
    $this->travelTo(lucHoc('2026-12-08 09:00:00'));
    expect(Artisan::call('app:chuyen-fsrs', ['--ghi' => true]))->toBe(0)
        ->and(Artisan::output())->toContain('Đã chuyển 0 thẻ của 0 người')
        ->and(LichOn::fsrsTu())->toBe(lucHoc('2026-12-07 09:00:00')->getTimestamp());
});

it('kiểm sau khi chuyển sai (một thẻ có mức khác mức suy từ S): lùi hết, công tắc vẫn tắt, mã 1', function () {
    DB::table('card_progress')->where('user_id', $this->b->id)->where('card_id', $this->m->the['zwei'])->update(['stability' => 20.0]);

    $this->artisan('app:chuyen-fsrs', ['--ghi' => true])->expectsOutputToContain('1 thẻ có mức khác mức suy từ S; đã lùi lại')->assertFailed();

    expect(DB::table('card_progress')->whereNotNull('stability')->count())->toBe(1)
        ->and(LichOn::fsrsTu())->toBeNull()
        ->and(DB::table('audit_logs')->where('action', 'hoc.chuyen_fsrs')->exists())->toBeFalse();
});

it('--tat: về 6 mức, giữ S, D, có nhật ký; --ghi cùng --tat thì mã 1', function () {
    Artisan::call('app:chuyen-fsrs', ['--ghi' => true]);
    $this->artisan('app:chuyen-fsrs', ['--ghi' => true, '--tat' => true])->expectsOutputToContain('Chọn một')->assertFailed();
    expect(LichOn::fsrsTu())->not->toBeNull();

    $this->artisan('app:chuyen-fsrs', ['--tat' => true])->expectsOutputToContain('Lịch ôn: 6 mức.')->assertSuccessful();
    expect(LichOn::fsrsTu())->toBeNull()
        ->and(DB::table('card_progress')->where('box', '>=', 1)->whereNull('stability')->count())->toBe(0)
        ->and(dongNhatKy('hoc.tat_fsrs'))->not->toBeEmpty();

    $this->artisan('app:chuyen-fsrs')->expectsOutputToContain('Lịch đang dùng: 6 mức')->expectsOutputToContain('Cần chuyển: 0 thẻ')->assertSuccessful();
});

it('tắt rồi chấm (S về NULL) rồi bật lại: --ghi chuyển đúng các thẻ đó', function () {
    Artisan::call('app:chuyen-fsrs', ['--ghi' => true]);
    Artisan::call('app:chuyen-fsrs', ['--tat' => true]);
    $this->actingAs($this->a);
    $this->travelTo(lucHoc('2026-12-08 09:30:00'));
    $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($this->m->the['die Zahl'], 2, lucHoc('2026-12-08 09:00:00'))]])->assertOk();
    expect(sd($this->a, $this->m->the['die Zahl']))->toBe([null, null]);

    expect(Artisan::call('app:chuyen-fsrs', ['--ghi' => true]))->toBe(0)
        ->and(Artisan::output())->toContain('Đã chuyển 1 thẻ của 1 người')
        ->and(sd($this->a, $this->m->the['die Zahl']))->toBe(Fsrs::tuMuc(2, 0));
});
