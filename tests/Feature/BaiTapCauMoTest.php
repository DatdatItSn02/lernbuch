<?php

use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// Đức–Anh đợt 2 (docs/viec-de-en-dot-2.md, B): câu mở (open) không chấm, không xu; câu tự chấm (extra.self) người học
// bấm "Tôi làm đúng" thì tính đúng nhưng không xu; ngữ cảnh của bộ và của câu; bộ khoá học ẩn khỏi thư viện và Luyện nhanh.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    $this->travelTo(lucHoc('2026-11-27 09:00:00'));
    $bay = time();
    $this->boKh = (int) DB::table('exercise_sets')->insertGetId([
        'lang' => 'de', 'base_lang' => 'en', 'slug' => 'lw-k01-s01-b04', 'title' => 'K01A · Übungen', 'title_en' => 'K01A · Übungen',
        'section' => 'course', 'level' => 1, 'grammar_lesson_id' => $this->m->bai['g-A1-22'], 'group_name' => 'K01 · Hallo!',
        'context' => "| Tag | Zeit |\n|---|---|\n| Montag | 9 Uhr |", 'script' => '| Wer | Deutsch |', 'status' => 'published', 'sort' => 100000,
        'created_at' => $bay, 'updated_at' => $bay,
    ]);
    $this->cauKh = [];
    $them = function (string $sig, string $kind, string $de, array $dapAn, array $extra, ?array $luaChon = null) use ($bay): void {
        $this->cauKh[$sig] = (int) DB::table('exercises')->insertGetId([
            'set_id' => $this->boKh, 'sig' => $sig, 'kind' => $kind, 'prompt' => $de, 'answers' => json_encode($dapAn, JSON_UNESCAPED_UNICODE),
            'choices' => $luaChon !== null ? json_encode($luaChon) : null, 'extra' => json_encode($extra, JSON_UNESCAPED_UNICODE),
            'sort' => count($this->cauKh), 'status' => 'published', 'created_at' => $bay, 'updated_at' => $bay,
        ]);
    };
    $them('lw:t.1', 'fill', 'Ich ____ Linh.', ['heiße'], ['case_sensitive' => true, 'instr' => 'Ergänzen Sie.', 'grp' => 'Ü1']);
    $them('lw:t.2', 'fill', 'Wie heißen Sie?', ['Wie heißt du?'], ['case_sensitive' => true, 'self' => true, 'grp' => 'Ü2', 'ctx' => '**Situation:** Sie treffen Kofi.']);
    $them('lw:t.3', 'open', 'Schreiben Sie über sich.', ['Ich heiße Sofia.'], ['mode' => 'write', 'grp' => 'Ü3']);
    $them('lw:t.4', 'open', 'Sagen Sie Ihren Namen.', ['Ich heiße Mia.'], ['mode' => 'say', 'example' => true, 'grp' => 'Ü3']);
});

/** @param  list<array<string, mixed>>  $items */
function ketQuaKhoaHoc(array $items, int $giay = 60, ?string $uid = null): array
{
    $xong = (int) now()->getTimestampMs();

    return ['uid' => $uid ?? (string) Str::ulid(), 'mode' => 'set', 'grading' => 'instant', 'set' => 'lw-k01-s01-b04',
        'started_at_ms' => $xong - $giay * 1000, 'finished_at_ms' => $xong, 'items' => $items];
}

it('phiên theo slug bộ khoá học: đủ trường mới (self, ctx, mode, example, grp, set.context, set.script)', function () {
    $this->actingAs(User::factory()->create());

    $ds = collect($this->getJson('/api/v1/bai-tap/phien?bo=lw-k01-s01-b04&thu_tu=1&n=20')->assertOk()->json('data'))->keyBy('id');

    expect($ds)->toHaveCount(4)
        ->and($ds[$this->cauKh['lw:t.1']])->toMatchArray(['self' => false, 'ctx' => null, 'mode' => null, 'example' => false, 'grp' => 'Ü1', 'instr' => 'Ergänzen Sie.'])
        ->and($ds[$this->cauKh['lw:t.2']])->toMatchArray(['self' => true, 'ctx' => '**Situation:** Sie treffen Kofi.'])
        ->and($ds[$this->cauKh['lw:t.3']])->toMatchArray(['kind' => 'open', 'mode' => 'write', 'example' => false, 'answers' => ['Ich heiße Sofia.']])
        ->and($ds[$this->cauKh['lw:t.4']])->toMatchArray(['kind' => 'open', 'mode' => 'say', 'example' => true])
        ->and($ds[$this->cauKh['lw:t.1']]['set'])->toMatchArray(['slug' => 'lw-k01-s01-b04', 'context' => "| Tag | Zeit |\n|---|---|\n| Montag | 9 Uhr |", 'script' => '| Wer | Deutsch |']);
});

it('kết quả: câu mở không tính điểm; tự chấm đúng tính đúng nhưng không xu; câu thường như cũ', function () {
    $u = User::factory()->create();
    $this->actingAs($u);

    $r = $this->postJson('/api/v1/bai-tap/ket-qua', ketQuaKhoaHoc([
        ['id' => $this->cauKh['lw:t.1'], 'answer' => 'heiße'],
        ['id' => $this->cauKh['lw:t.2'], 'answer' => 'Wie geht es dir?', 'self' => true],
        ['id' => $this->cauKh['lw:t.3'], 'answer' => 'Ich bin Anna.'],
        ['id' => $this->cauKh['lw:t.4'], 'answer' => '-'],
    ]))->assertOk();

    expect($r->json('data'))->toMatchArray(['duplicate' => false, 'correct' => 2, 'total' => 2, 'coins' => 5, 'too_fast' => false])
        ->and(collect($r->json('data.items'))->pluck('score', 'id')->all())->toEqual([
            $this->cauKh['lw:t.1'] => 2, $this->cauKh['lw:t.2'] => 2, $this->cauKh['lw:t.3'] => 2, $this->cauKh['lw:t.4'] => 2,
        ])
        ->and($r->json('data.items.0'))->not->toHaveKeys(['open', 'self', 'answer'])
        ->and(DB::table('exercise_runs')->where('user_id', $u->id)->first())->toMatchObject(['total' => 2, 'correct' => 2, 'coins' => 5, 'set_id' => $this->boKh])
        ->and(DB::table('user_exercise_stats')->where('user_id', $u->id)->count())->toBe(4)
        ->and(DB::table('user_daily_stats')->where('user_id', $u->id)->value('exercises'))->toBe(4);
});

it('tự chấm: bấm sai thì sai; gửi self ở câu không có cờ thì vẫn sai; khớp mẫu thì đúng và có xu', function () {
    $this->actingAs(User::factory()->create());

    $r = $this->postJson('/api/v1/bai-tap/ket-qua', ketQuaKhoaHoc([
        ['id' => $this->cauKh['lw:t.1'], 'answer' => 'heisse', 'self' => true],
        ['id' => $this->cauKh['lw:t.2'], 'answer' => 'Wie geht es dir?', 'self' => false],
    ]))->assertOk();
    expect($r->json('data'))->toMatchArray(['correct' => 0, 'total' => 2, 'coins' => 0])
        ->and(collect($r->json('data.items'))->pluck('score', 'id')->all())->toEqual([$this->cauKh['lw:t.1'] => 1, $this->cauKh['lw:t.2'] => 0]);

    $r = $this->postJson('/api/v1/bai-tap/ket-qua', ketQuaKhoaHoc([['id' => $this->cauKh['lw:t.2'], 'answer' => 'Wie heißt du']]))->assertOk();
    expect($r->json('data'))->toMatchArray(['correct' => 1, 'total' => 1, 'coins' => 5]);

    $this->postJson('/api/v1/bai-tap/ket-qua', ketQuaKhoaHoc([['id' => $this->cauKh['lw:t.2'], 'answer' => 'x', 'self' => 'có']]))
        ->assertUnprocessable()->assertJsonValidationErrors(['items.0.self']);
});

it('lượt chỉ có câu mở vẫn ghi được, 0 câu tính, 0 xu, không bị coi là quá nhanh; gửi lại cùng uid không ghi lần hai', function () {
    $u = User::factory()->create();
    $this->actingAs($u);
    $vao = ketQuaKhoaHoc([['id' => $this->cauKh['lw:t.3'], 'answer' => 'Ich bin Anna.'], ['id' => $this->cauKh['lw:t.4'], 'answer' => '-']], 1);

    $this->postJson('/api/v1/bai-tap/ket-qua', $vao)->assertOk()->assertJsonPath('data.total', 0)->assertJsonPath('data.coins', 0)->assertJsonPath('data.too_fast', false);
    $this->postJson('/api/v1/bai-tap/ket-qua', $vao)->assertOk()->assertJsonPath('data.duplicate', true);

    expect(DB::table('exercise_runs')->where('user_id', $u->id)->count())->toBe(1)
        ->and(DB::table('exercise_runs')->where('user_id', $u->id)->value('no_coin_reason'))->toBeNull();
});

it('bộ khoá học không hiện ở thư viện, không vào Luyện nhanh; vẫn hiện ở trang bài ngữ pháp và tải được', function () {
    $this->actingAs(User::factory()->create());

    expect(collect($this->getJson('/api/v1/bai-tap')->assertOk()->json('data.sets'))->pluck('slug')->all())->not->toContain('lw-k01-s01-b04');

    foreach (range(1, 3) as $_) {
        $nhanh = collect($this->getJson('/api/v1/bai-tap/phien?n=60')->assertOk()->json('data'))->pluck('id')->all();
        expect(array_intersect($nhanh, array_values($this->cauKh)))->toBe([]);
    }

    expect(collect($this->getJson('/api/v1/ngu-phap/g-A1-22')->assertOk()->json('data.sets'))->pluck('slug')->all())->toContain('lw-k01-s01-b04');
    $tai = $this->getJson('/api/v1/bai-tap/tai/lw-k01-s01-b04')->assertOk()->json('data');
    expect($tai)->toHaveCount(4)->and($tai[0]['set']['context'])->toStartWith('| Tag');
});

it('ôn câu sai có câu tự chấm đã làm sai', function () {
    $this->actingAs(User::factory()->create());
    $this->postJson('/api/v1/bai-tap/ket-qua', ketQuaKhoaHoc([['id' => $this->cauKh['lw:t.2'], 'answer' => 'Wie geht es dir?']]))->assertOk();

    $on = collect($this->getJson('/api/v1/bai-tap/phien?on=1&n=20')->assertOk()->json('data'));
    expect($on->pluck('id')->all())->toContain($this->cauKh['lw:t.2'])->and($on->firstWhere('id', $this->cauKh['lw:t.2'])['self'])->toBeTrue();
});
