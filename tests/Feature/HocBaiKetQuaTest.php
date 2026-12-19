<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// Lộ trình học đợt 3 (docs/viec-lo-trinh-hoc-dot-3.md mục 4): kết quả bộ theo khối (meta.sets), điểm đạt của bài tự kiểm,
// đánh dấu tay bị chặn khi chưa đạt. Mẫu tests/fixtures/lernweb: K01.S06 là Selbsttest (khối B00, bộ lw-k01-s06-b00, một câu gap
// đáp án "bist"); K01.S01.B04 là bộ nhiều câu của bài thường.

beforeEach(function () {
    $this->seed();
    $this->artisan('app:nhap-lernweb', ['goi' => 'khoa-hoc', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

/** @return list<int> */
function cauCuaBo(string $slug): array
{
    return DB::table('exercises')->join('exercise_sets', 'exercise_sets.id', '=', 'exercises.set_id')->where('exercise_sets.slug', $slug)
        ->whereNull('exercises.deleted_at')->orderBy('exercises.sort')->pluck('exercises.id')->map(fn ($v) => (int) $v)->all();
}

/**
 * Nộp một lượt.
 *
 * @param  array<int, string>  $traLoi  id câu => câu trả lời
 */
function nopLuot(?string $bo, array $traLoi, string $mode = 'set'): void
{
    $bay = (int) now()->getTimestampMs();
    test()->postJson('/api/v1/bai-tap/ket-qua', [
        'uid' => (string) Str::ulid(), 'mode' => $mode, 'grading' => 'instant', 'set' => $bo, 'started_at_ms' => $bay - 600000, 'finished_at_ms' => $bay,
        'items' => array_map(fn ($id, $a) => ['id' => $id, 'answer' => $a], array_keys($traLoi), array_values($traLoi)),
    ])->assertOk();
}

/** @return array<string, mixed> */
function ketQuaPhan(string $phan): array
{
    return test()->getJson("/api/v1/khoa-hoc/K01/{$phan}")->assertOk()->json();
}

const BO_TU_KIEM = 'lw-k01-s06-b00';
const KHOI_TU_KIEM = 'K01.S06.B00';

it('chưa làm gì: khối tự kiểm có need và passed false, khối bộ thường không có need, phần không có bộ trả {}', function () {
    $tk = ketQuaPhan('S06')['meta']['sets'][KHOI_TU_KIEM];
    expect($tk)->toMatchArray(['slug' => BO_TU_KIEM, 'items' => 1, 'scored' => 1, 'answered' => 0, 'correct' => 0, 'wrong' => 0, 'need' => 1, 'passed' => false]);

    $thuong = ketQuaPhan('S01')['meta']['sets']['K01.S01.B04'];
    expect($thuong)->not->toHaveKey('need')->not->toHaveKey('passed')
        ->and($thuong['items'])->toBe(count(cauCuaBo('lw-k01-s01-b04')))->and($thuong['answered'])->toBe(0);

    expect($this->getJson('/api/v1/khoa-hoc/K01/S00')->assertOk()->getContent())->toContain('"sets":{}');
});

it('tự kiểm sai: chưa xong, đánh dấu tay 422, bỏ đánh dấu 200; đúng thì xong; làm lại sai vẫn giữ xong', function () {
    [$cau] = cauCuaBo(BO_TU_KIEM);
    nopLuot(BO_TU_KIEM, [$cau => 'falsch']);

    $r = ketQuaPhan('S06');
    expect($r['meta']['done'])->not->toContain(KHOI_TU_KIEM)
        ->and($r['meta']['sets'][KHOI_TU_KIEM])->toMatchArray(['answered' => 1, 'correct' => 0, 'wrong' => 1, 'passed' => false]);

    $this->putJson('/api/v1/khoa-hoc/K01/S06/xong', ['done' => true, 'block' => 'B00'])->assertUnprocessable()->assertJsonValidationErrors('block');
    $this->putJson('/api/v1/khoa-hoc/K01/S06/xong', ['done' => false, 'block' => 'B00'])->assertOk();

    nopLuot(BO_TU_KIEM, [$cau => 'bist']);
    $r = ketQuaPhan('S06');
    expect($r['meta']['done'])->toContain(KHOI_TU_KIEM)->and($r['meta']['sets'][KHOI_TU_KIEM])->toMatchArray(['correct' => 1, 'passed' => true]);
    $this->putJson('/api/v1/khoa-hoc/K01/S06/xong', ['done' => true, 'block' => 'B00'])->assertOk();

    nopLuot(BO_TU_KIEM, [$cau => 'falsch']);
    $r = ketQuaPhan('S06');
    expect($r['meta']['done'])->toContain(KHOI_TU_KIEM)->and($r['meta']['sets'][KHOI_TU_KIEM]['passed'])->toBeFalse();
});

it('sai rồi sửa bằng lượt ôn câu sai không có bộ: khối tự kiểm thành xong', function () {
    [$cau] = cauCuaBo(BO_TU_KIEM);
    nopLuot(BO_TU_KIEM, [$cau => 'falsch']);
    nopLuot(null, [$cau => 'bist'], 'wrong_review');

    expect(ketQuaPhan('S06')['meta']['done'])->toContain(KHOI_TU_KIEM);
});

it('bộ của bài thường: nộp sai vẫn xong (luật cũ); số đúng, đã làm, câu sai đúng; làm một phần thì answered < items', function () {
    $ids = cauCuaBo('lw-k01-s01-b04');
    nopLuot('lw-k01-s01-b04', [$ids[0] => 'zzz-sai', $ids[1] => 'zzz-sai']);

    $r = ketQuaPhan('S01');
    $kq = $r['meta']['sets']['K01.S01.B04'];
    expect($r['meta']['done'])->toContain('K01.S01.B04')
        ->and($kq['answered'])->toBe(2)->and($kq['correct'])->toBe(0)->and($kq['wrong'])->toBe(2)->and($kq['answered'])->toBeLessThan($kq['items']);
});

it('điểm đạt đổi theo lernweb.diem_dat; bộ hai câu đúng một nửa', function () {
    [$cau] = cauCuaBo(BO_TU_KIEM);
    $dong = (array) DB::table('exercises')->where('id', $cau)->first();
    unset($dong['id']);
    $cau2 = (int) DB::table('exercises')->insertGetId([...$dong, 'sig' => $dong['sig'].'-2', 'sort' => (int) $dong['sort'] + 1]);
    DB::table('exercise_sets')->where('slug', BO_TU_KIEM)->update(['item_count' => 2]);

    config(['lernweb.diem_dat' => 100]);
    nopLuot(BO_TU_KIEM, [$cau => 'bist', $cau2 => 'falsch']);
    $tk = ketQuaPhan('S06')['meta']['sets'][KHOI_TU_KIEM];
    expect($tk)->toMatchArray(['items' => 2, 'scored' => 2, 'correct' => 1, 'need' => 2, 'passed' => false])
        ->and(ketQuaPhan('S06')['meta']['done'])->not->toContain(KHOI_TU_KIEM);

    config(['lernweb.diem_dat' => 50]);
    expect(ketQuaPhan('S06')['meta']['sets'][KHOI_TU_KIEM])->toMatchArray(['need' => 1, 'passed' => true]);
    nopLuot(BO_TU_KIEM, [$cau => 'bist']);
    expect(ketQuaPhan('S06')['meta']['done'])->toContain(KHOI_TU_KIEM);
});

it('bộ chỉ có câu mở: đạt khi đã trả lời mọi câu', function () {
    [$cau] = cauCuaBo(BO_TU_KIEM);
    DB::table('exercises')->where('id', $cau)->update(['kind' => 'open']);
    expect(ketQuaPhan('S06')['meta']['sets'][KHOI_TU_KIEM])->toMatchArray(['scored' => 0, 'need' => 1, 'passed' => false]);

    nopLuot(BO_TU_KIEM, [$cau => 'Ich bin Ben.']);
    $r = ketQuaPhan('S06');
    expect($r['meta']['sets'][KHOI_TU_KIEM])->toMatchArray(['answered' => 1, 'passed' => true])->and($r['meta']['done'])->toContain(KHOI_TU_KIEM);
});

it('GET khoa-hoc/K01: meta.sets có mọi khối có bộ của chương, kèm slug', function () {
    $sets = $this->getJson('/api/v1/khoa-hoc/K01')->assertOk()->json('meta.sets');
    $coBo = DB::table('course_blocks')->join('course_chapters', 'course_chapters.id', '=', 'course_blocks.chapter_id')
        ->where('course_chapters.code', 'K01')->whereNull('course_blocks.deleted_at')->whereNotNull('course_blocks.exercise_set_id')
        ->pluck('course_blocks.code')->sort()->values()->all();

    expect(collect(array_keys($sets))->sort()->values()->all())->toBe($coBo)
        ->and($sets[KHOI_TU_KIEM]['slug'])->toBe(BO_TU_KIEM)->and($sets[KHOI_TU_KIEM])->toHaveKey('need');
});

it('khách xem thử: số 0, nộp bài đúng không tạo dòng tiến độ', function () {
    $this->actingAs(KhachXemThu::khach());
    [$cau] = cauCuaBo(BO_TU_KIEM);
    nopLuot(BO_TU_KIEM, [$cau => 'bist']);

    expect(ketQuaPhan('S06')['meta']['sets'][KHOI_TU_KIEM])->toMatchArray(['answered' => 0, 'correct' => 0, 'passed' => false])
        ->and(DB::table('user_block_progress')->count())->toBe(0);
});

it('"Xong phần này" (không có block) ở phần tự kiểm không đánh dấu khối có bộ', function () {
    $this->putJson('/api/v1/khoa-hoc/K01/S06/xong', ['done' => true])->assertOk();
    expect(ketQuaPhan('S06')['meta']['done'])->not->toContain(KHOI_TU_KIEM);
});
