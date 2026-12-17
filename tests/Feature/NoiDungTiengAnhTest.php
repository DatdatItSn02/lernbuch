<?php

use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 1, A1: bài ngữ pháp và bộ bài tập viết sẵn tiếng Anh (base_lang = en) hiện ở thư viện với mọi tiếng giao diện,
// nguyên văn, không cờ tiếng Việt, không tra bản dịch; nội dung tiếng Việt cũ giữ nguyên cách cũ.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    config(['app.ngon_ngu_giao_dien' => ['en', 'vi']]);
});

/** Chép một dòng (bỏ id), đổi vài cột; trả id mới. */
function chepDong(string $bang, int $id, array $doi): int
{
    $d = (array) DB::table($bang)->where('id', $id)->first();
    unset($d['id']);

    return (int) DB::table($bang)->insertGetId([...$d, ...$doi]);
}

/** Bài ngữ pháp và bộ bài tiếng Anh (bộ có các câu chép từ bt-LB3). */
function taoNoiDungAnh(string $slugBai = 'lw-k01a-grammatik', string $slugBo = 'lw-k01a-uebungen'): array
{
    $baiGoc = (int) DB::table('grammar_lessons')->where('slug', 'g-A1-22')->value('id');
    $khoi = [['t' => 'h2', 'x' => 'Sie or du?'], ['t' => 'p', 'x' => 'German has two ways to say "you".']];
    $bai = chepDong('grammar_lessons', $baiGoc, ['base_lang' => 'en', 'slug' => $slugBai, 'title' => 'Sie or du?', 'blocks' => json_encode($khoi)]);
    $boGoc = (int) DB::table('exercise_sets')->where('slug', 'bt-LB3')->value('id');
    $bo = chepDong('exercise_sets', $boGoc, ['base_lang' => 'en', 'slug' => $slugBo, 'title' => 'Exercises: greetings', 'grammar_lesson_id' => $bai]);

    foreach (DB::table('exercises')->where('set_id', $boGoc)->pluck('id') as $i => $c) {
        chepDong('exercises', (int) $c, ['set_id' => $bo, 'sig' => "lw-{$i}"]);
    }

    return ['bai' => $bai, 'bo' => $bo, 'khoi' => $khoi];
}

it('bài và bộ tiếng Anh hiện ở thư viện cả hai tiếng giao diện, nguyên văn, có base_lang, không cờ tiếng Việt', function (string $tieng) {
    $this->m->taoBanDich();
    $x = taoNoiDungAnh();
    $this->actingAs(User::factory()->create(['ui_locale' => $tieng]));

    $truyVan = [];
    DB::listen(function ($q) use (&$truyVan) {
        if (str_contains($q->sql, 'content_translations')) {
            $truyVan[] = $q->bindings;
        }
    });
    $b = $this->getJson('/api/v1/ngu-phap/lw-k01a-grammatik')->assertOk()->json('data');
    expect($b['base_lang'])->toBe('en')->and($b['blocks'])->toBe($x['khoi'])->and($b['translation'])->toBeNull()
        ->and(collect($b['sets'])->pluck('slug')->all())->toContain('lw-k01a-uebungen');

    $ds = $this->getJson('/api/v1/bai-tap')->assertOk()->json('data');
    $bo = collect($ds['sets'])->firstWhere('slug', 'lw-k01a-uebungen');
    expect($bo)->not->toBeNull()->and($bo['base_lang'])->toBe('en')->and($bo['title'])->toBe('Exercises: greetings')
        ->and(collect($ds['sets'])->firstWhere('slug', 'bt-LB3')['base_lang'])->toBe('vi');

    $cau = $this->getJson('/api/v1/bai-tap/phien?bo=lw-k01a-uebungen&thu_tu=1&n=20')->assertOk()->json('data');
    expect($cau)->not->toBeEmpty()->and(collect($cau)->pluck('vi')->flatten()->filter()->all())->toBe([]);

    expect(collect($this->getJson('/api/v1/ngu-phap')->assertOk()->json('data.lessons'))->pluck('slug')->all())->toContain('lw-k01a-grammatik');
})->with(['en', 'vi']);

it('bài tiếng Việt cũ vẫn như trước: giao diện en có cờ vi khi chưa có bản dịch', function () {
    taoNoiDungAnh();
    $this->actingAs(User::factory()->create(['ui_locale' => 'en']));
    $b = $this->getJson('/api/v1/ngu-phap/g-A1-22')->assertOk()->json('data');
    expect($b['base_lang'])->toBe('vi')->and($b['translation'])->not->toBeNull()
        ->and(collect($b['blocks'])->where('vi', true)->count())->toBeGreaterThan(0);
});

it('hai bài cùng slug khác tiếng giải thích: mỗi tiếng giao diện lấy đúng bài của mình, không lẫn', function () {
    taoNoiDungAnh('g-A1-22', 'bt-LB3');

    $this->actingAs(User::factory()->create(['ui_locale' => 'en']));
    expect($this->getJson('/api/v1/ngu-phap/g-A1-22')->assertOk()->json('data.base_lang'))->toBe('en')
        ->and($this->getJson('/api/v1/bai-tap/phien?bo=bt-LB3&thu_tu=1&n=20')->assertOk()->json('data.0.set.title'))->toBe('Exercises: greetings');

    $this->actingAs(User::factory()->create(['ui_locale' => 'vi']));
    expect($this->getJson('/api/v1/ngu-phap/g-A1-22')->assertOk()->json('data.base_lang'))->toBe('vi')
        ->and($this->getJson('/api/v1/bai-tap/phien?bo=bt-LB3&thu_tu=1&n=20')->assertOk()->json('data.0.set.title'))->not->toBe('Exercises: greetings');
});

it('bài tiếng Anh nháp hay đã xoá không hiện; slug lạ 404', function () {
    $x = taoNoiDungAnh();
    DB::table('grammar_lessons')->where('id', $x['bai'])->update(['status' => 'draft']);
    $this->actingAs(User::factory()->create(['ui_locale' => 'en']));
    $this->getJson('/api/v1/ngu-phap/lw-k01a-grammatik')->assertNotFound();
    $this->getJson('/api/v1/ngu-phap/khong-co')->assertNotFound();
});
