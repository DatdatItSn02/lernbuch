<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\DichMay\KhoBanDich;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;


// G3 tuần 5, mục tự kiểm 4: sổ tay câu sai. Câu từng sai, chưa thuộc, chưa bấm "Đã hiểu", câu và bộ đang xuất bản.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    config(['app.ngon_ngu_giao_dien' => ['en', 'vi']]);
    $this->actingAs($this->u = User::factory()->create());
});

/** Một lượt làm bộ bt-LB3 như app gửi (cùng dạng với ketQuaBaiTap của LuyenTapApiTest). */
function ketQuaCauSai(NoiDungThuSeeder $m, array $traLoi): array
{
    $xong = (int) now()->getTimestampMs();

    return [
        'uid' => (string) Str::ulid(), 'mode' => 'set', 'grading' => 'instant', 'set' => 'bt-LB3',
        'started_at_ms' => $xong - 60_000, 'finished_at_ms' => $xong,
        'items' => array_map(fn (array $x) => ['id' => $m->cau[$x[0]], 'answer' => $x[1]], $traLoi),
    ];
}

function cauSaiThu(int $user, int $cau, array $doi): void
{
    DB::table('user_exercise_stats')->insert([...['user_id' => $user, 'exercise_id' => $cau, 'correct_count' => 0, 'wrong_count' => 1,
        'correct_streak' => 0, 'last_correct' => 0, 'last_answer' => 'sai', 'last_at' => 1_796_000_000], ...$doi]);
}

it('danh sách: đúng điều kiện, mới sai trước, đủ trường; đếm ở sổ tay', function () {
    $c = $this->m->cau;
    $this->postJson('/api/v1/bai-tap/ket-qua', ketQuaCauSai($this->m, [['lb3:1', 'Die'], ['lb3:2', 'Die'], ['lb3:3', 'das']]))->assertOk();
    cauSaiThu($this->u->id, $c['lb3:4'], ['wrong_count' => 2, 'correct_streak' => 2, 'last_correct' => 1]);     // đã thuộc
    cauSaiThu($this->u->id, $c['lb3:nhap'], []);                                                                  // câu nháp
    cauSaiThu($this->u->id, $c['nhap:1'], []);                                                                    // bộ nháp
    cauSaiThu(User::factory()->create()->id, $c['dx:g1:1A:1'], []);                                              // người khác

    $r = $this->getJson('/api/v1/so-tay/cau-sai')->assertOk();
    $ds = collect($r->json('data'))->keyBy('id');

    expect($ds->keys()->sort()->values()->all())->toBe(collect([$c['lb3:1'], $c['lb3:3']])->sort()->values()->all())
        ->and($r->json('meta'))->toBe(['page' => 1, 'pages' => 1, 'total' => 2])
        ->and($ds[$c['lb3:1']])->toMatchArray([
            'kind' => 'mc', 'prompt' => '____ Tisch ist neu.', 'answer' => 'Der', 'last_answer' => 'Die', 'wrong_count' => 1,
            'explanation' => 'Tisch là giống đực: der Tisch.',
            'set' => ['slug' => 'bt-LB3', 'title' => 'Giống danh từ & mạo từ (der / die / das)'],
            'lesson' => ['slug' => 'g-A1-22', 'title' => $ds[$c['lb3:1']]['lesson']['title']],
        ])
        ->and($ds[$c['lb3:3']]['last_answer'])->toBe('das')
        ->and($this->getJson('/api/v1/so-tay')->json('meta.counts.mistakes'))->toBe(2);
});

it('Đã hiểu: câu rời danh sách, rời phiên Ôn câu sai và số weak; hoàn tác; sai lại thì quay về', function () {
    $c = $this->m->cau;
    $this->postJson('/api/v1/bai-tap/ket-qua', ketQuaCauSai($this->m, [['lb3:1', 'Die']]))->assertOk();
    $weak = fn () => collect($this->getJson('/api/v1/bai-tap')->json('data.sets'))->firstWhere('slug', 'bt-LB3')['weak'];
    $phien = fn () => collect($this->getJson('/api/v1/bai-tap/phien?on=1&n=15')->json('data'))->pluck('id')->all();
    expect($weak())->toBe(1)->and($phien())->toBe([$c['lb3:1']]);

    $this->putJson("/api/v1/bai-tap/cau/{$c['lb3:1']}/da-hieu", ['dismissed' => true])->assertOk()->assertExactJson(['data' => ['dismissed' => true]]);
    expect($this->getJson('/api/v1/so-tay/cau-sai')->json('data'))->toBe([])->and($weak())->toBe(0)->and($phien())->toBe([]);

    $this->putJson("/api/v1/bai-tap/cau/{$c['lb3:1']}/da-hieu", ['dismissed' => false])->assertOk();
    expect($this->getJson('/api/v1/so-tay/cau-sai')->json('meta.total'))->toBe(1);

    $this->putJson("/api/v1/bai-tap/cau/{$c['lb3:1']}/da-hieu", ['dismissed' => true])->assertOk();
    $this->travel(1)->minutes();
    $this->postJson('/api/v1/bai-tap/ket-qua', ketQuaCauSai($this->m, [['lb3:1', 'Das']]))->assertOk();
    expect($this->getJson('/api/v1/so-tay/cau-sai')->json('data.0.last_answer'))->toBe('Das')
        ->and(DB::table('user_exercise_stats')->where('user_id', $this->u->id)->where('exercise_id', $c['lb3:1'])->value('dismissed_at'))->toBeNull();
});

it('trả lời đúng hai lần liền thì câu tự rời sổ; lần đúng không gỡ "Đã hiểu"', function () {
    $c = $this->m->cau;
    $this->postJson('/api/v1/bai-tap/ket-qua', ketQuaCauSai($this->m, [['lb3:2', 'Der']]))->assertOk();
    $this->travel(1)->minutes();
    $this->postJson('/api/v1/bai-tap/ket-qua', ketQuaCauSai($this->m, [['lb3:2', 'Die']]))->assertOk();
    expect($this->getJson('/api/v1/so-tay/cau-sai')->json('meta.total'))->toBe(1);
    $this->travel(1)->minutes();
    $this->postJson('/api/v1/bai-tap/ket-qua', ketQuaCauSai($this->m, [['lb3:2', 'Die']]))->assertOk();
    expect($this->getJson('/api/v1/so-tay/cau-sai')->json('meta.total'))->toBe(0);
});

it('phân trang 20 câu, trang quá số trang thì về trang cuối', function () {
    $bo = DB::table('exercise_sets')->where('slug', 'bt-LB3')->value('id');
    for ($i = 0; $i < 23; $i++) {
        $id = DB::table('exercises')->insertGetId(['set_id' => $bo, 'sig' => 'them:'.$i, 'kind' => 'fill', 'prompt' => "Câu {$i} ____.",
            'answers' => '["x"]', 'sort' => 100 + $i, 'status' => 'published', 'created_at' => 1, 'updated_at' => 1]);
        cauSaiThu($this->u->id, $id, ['last_at' => 1_796_000_000 + $i]);
    }

    $r1 = $this->getJson('/api/v1/so-tay/cau-sai')->assertOk();
    expect($r1->json('data'))->toHaveCount(20)->and($r1->json('meta'))->toBe(['page' => 1, 'pages' => 2, 'total' => 23])
        ->and($r1->json('data.0.prompt'))->toBe('Câu 22 ____.');
    expect($this->getJson('/api/v1/so-tay/cau-sai?trang=9')->json('meta.page'))->toBe(2);
    $this->getJson('/api/v1/so-tay/cau-sai?trang=0')->assertStatus(422);
});

it('giao diện tiếng Anh: giải thích có bản dịch máy thì có cờ mt; chưa dịch thì vi', function () {
    $c = $this->m->cau;
    $this->u->forceFill(['ui_locale' => 'en'])->save();
    $this->postJson('/api/v1/bai-tap/ket-qua', ketQuaCauSai($this->m, [['lb3:1', 'Die'], ['lb3:2', 'Der']]))->assertOk();
    $bay = time();
    DB::table('content_translations')->insert(['lang' => 'en', 'src_hash' => KhoBanDich::khoa('Tisch là giống đực: der Tisch.'),
        'src_text' => 'Tisch là giống đực: der Tisch.', 'text' => 'Tisch is masculine: der Tisch.', 'kind' => 'ex_explanation',
        'origin' => 'machine', 'created_at' => $bay, 'updated_at' => $bay]);

    $ds = collect($this->getJson('/api/v1/so-tay/cau-sai')->assertOk()->json('data'))->keyBy('id');
    expect($ds[$c['lb3:1']])->toMatchArray(['explanation' => 'Tisch is masculine: der Tisch.', 'mt' => true])
        ->and($ds[$c['lb3:2']]['vi'])->toContain('explanation');
});

it('lỗi: câu chưa làm 404, thiếu dismissed 422, khách xem thử 403', function () {
    $c = $this->m->cau;
    $this->putJson("/api/v1/bai-tap/cau/{$c['lb3:1']}/da-hieu", ['dismissed' => true])->assertNotFound();
    $this->putJson('/api/v1/bai-tap/cau/99999999/da-hieu', ['dismissed' => true])->assertNotFound();
    $this->putJson("/api/v1/bai-tap/cau/{$c['lb3:1']}/da-hieu", [])->assertStatus(422);

    $this->actingAs(KhachXemThu::khach());
    $this->putJson("/api/v1/bai-tap/cau/{$c['lb3:1']}/da-hieu", ['dismissed' => true])->assertForbidden();
});
