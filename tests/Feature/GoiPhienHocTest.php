<?php

use App\Support\Goi\Goi;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// G4 tuần 1 (docs/viec-g4-tuan-1.md 1.3, mục tự kiểm 7, 8): phiên học, tải về máy, bài tập theo gói. Chủ đề mẫu mặc định là
// Premium (access_tier 2): người Free chưa có từ mới nào cho tới khi quản trị đặt chủ đề Free.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    $this->actingAs($this->u = nguoiFree());
});

/** Chủ đề của các thẻ trong phiên. @return list<string> slug */
function chuDeCuaPhien(array $phien): array
{
    $ids = array_column($phien['cards'], 'id');

    return DB::table('cards')->join('topics', 'topics.id', '=', 'cards.topic_id')->whereIn('cards.id', $ids)->distinct()->pluck('topics.slug')->sort()->values()->all();
}

it('chế độ ngoài gói 403 kind mode; chủ đề khoá 403, chỉ ôn thì được; tải chủ đề 403 kind offline', function () {
    $this->postJson('/api/v1/hoc/phien', ['mode' => 'listening'])->assertForbidden()->assertJson(['code' => 'can_goi', 'kind' => 'mode']);
    $this->postJson('/api/v1/hoc/phien', ['mode' => 'quiz'])->assertCreated();
    $this->postJson('/api/v1/hoc/phien', ['topic' => 'banh-mi-tu-vung'])->assertForbidden()->assertJson(['code' => 'can_goi', 'kind' => 'topic']);
    $this->postJson('/api/v1/hoc/phien', ['topic' => 'banh-mi-tu-vung', 'review_only' => true])->assertCreated()->assertJsonPath('data.counts.new', 0);
    $this->getJson('/api/v1/hoc/tai/banh-mi-tu-vung')->assertForbidden()->assertJson(['code' => 'can_goi', 'kind' => 'offline']);

    DB::table('topics')->where('slug', 'banh-mi-tu-vung')->update(['access_tier' => 1]);
    $this->postJson('/api/v1/hoc/phien', ['topic' => 'banh-mi-tu-vung'])->assertCreated();
    $this->getJson('/api/v1/hoc/tai/banh-mi-tu-vung')->assertForbidden()->assertJsonPath('kind', 'offline');

    capGoi($this->u);
    $this->postJson('/api/v1/hoc/phien', ['mode' => 'listening'])->assertCreated();
    $this->getJson('/api/v1/hoc/tai/banh-mi-tu-vung')->assertOk();
});

it('không nêu chủ đề: từ mới chỉ từ chủ đề mở; chủ đề đang học bị khoá thì sang chủ đề mở kế tiếp; khoá hết thì 0 từ mới', function () {
    $this->postJson('/api/v1/hoc/phien', [])->assertCreated()->assertJsonPath('data.counts.new', 0);

    DB::table('topics')->where('slug', 'so-dem-tu-vung')->update(['access_tier' => 1]);
    $p = $this->postJson('/api/v1/hoc/phien', [])->assertCreated()->json('data');
    expect($p['counts']['new'])->toBeGreaterThan(0)->and(chuDeCuaPhien($p))->toBe(['so-dem-tu-vung']);

    DB::table('topics')->where('slug', 'so-dem-tu-vung')->update(['access_tier' => 2]);
    DB::table('topics')->where('slug', 'banh-mi-tu-vung')->update(['access_tier' => 1]);
    $p = $this->postJson('/api/v1/hoc/phien', [])->assertCreated()->json('data');
    expect($p['counts']['new'])->toBeGreaterThan(0)->and(chuDeCuaPhien($p))->toBe(['banh-mi-tu-vung']);
});

it('thẻ đến hạn của chủ đề khoá vẫn có trong phiên; lượt chấm của thẻ khoá, chế độ ngoài gói vẫn ghi', function () {
    $the = $this->m->the['das Brot'];
    DB::table('card_progress')->insert(['user_id' => $this->u->id, 'card_id' => $the, 'box' => 1, 'due_at' => time() - 86400, 'reps' => 1,
        'last_rating' => 2, 'first_seen_at' => time() - 2 * 86400, 'last_seen_at' => time() - 2 * 86400]);

    $p = $this->postJson('/api/v1/hoc/phien', [])->assertCreated()->json('data');
    expect(array_column($p['cards'], 'id'))->toContain($the)->and($p['counts']['new'])->toBe(0);

    $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($the, 2, now()->toImmutable(), null, 3000, 'listening')]])->assertOk();
    expect(DB::table('review_logs')->where('user_id', $this->u->id)->where('card_id', $the)->count())->toBe(1);
});

it('bài tập: bộ khoá 403; không nêu bộ thì không có câu của bộ khoá; tải bộ 403 offline; ghi kết quả của bộ khoá vẫn được', function () {
    $this->getJson('/api/v1/bai-tap/phien?bo=bt-LB3')->assertOk();
    DB::table('exercise_sets')->where('slug', 'bt-LB3')->update(['level' => 3]);
    $this->getJson('/api/v1/bai-tap/phien?bo=bt-LB3')->assertForbidden()->assertJson(['code' => 'can_goi', 'kind' => 'exercise']);
    $this->getJson('/api/v1/bai-tap/phien?bo=dx-g1-1A,bt-LB3')->assertForbidden();

    $ids = array_column($this->getJson('/api/v1/bai-tap/phien?n=1000')->assertOk()->json('data'), 'id');
    $cuaBo = DB::table('exercises')->where('set_id', $this->m->bo['bt-LB3'])->pluck('id')->map(fn ($v) => (int) $v)->all();
    expect(array_intersect($ids, $cuaBo))->toBe([]);

    $this->getJson('/api/v1/bai-tap/tai/dx-g1-1A')->assertForbidden()->assertJsonPath('kind', 'offline');

    $xong = now()->getTimestampMs();
    $this->postJson('/api/v1/bai-tap/ket-qua', ['uid' => (string) Str::ulid(), 'mode' => 'set', 'grading' => 'instant', 'set' => 'bt-LB3',
        'started_at_ms' => $xong - 60_000, 'finished_at_ms' => $xong, 'items' => [['id' => $this->m->cau['lb3:1'], 'answer' => 'Der']]])->assertOk();

    datGoiMo(true);
    $ids = array_column($this->getJson('/api/v1/bai-tap/phien?n=1000')->assertOk()->json('data'), 'id');
    expect(array_intersect($ids, $cuaBo))->not->toBe([]);
});

it('GET toi có plan đúng với Goi::cua: Free khi tắt công tắc, Premium, công tắc bật', function () {
    expect($this->getJson('/api/v1/toi')->json('data.plan'))->toBe(Goi::cua($this->u))
        ->and($this->getJson('/api/v1/toi')->json('data.plan.code'))->toBe('free');
    capGoi($this->u, 'premium_12m', 365);
    expect($this->getJson('/api/v1/toi')->json('data.plan'))->toBe(Goi::cua($this->u))
        ->and($this->getJson('/api/v1/toi')->json('data.plan.tier'))->toBe(2);
    datGoiMo(true);
    expect($this->getJson('/api/v1/toi')->json('data.plan.open_access'))->toBeTrue();
});

it('Hôm nay và số còn lại, Free: khoá hết thì không có từ mới mà ôn vẫn đúng; một chủ đề Free thì số khớp với phiên thật', function () {
    $the = $this->m->the['das Brot'];
    DB::table('card_progress')->insert(['user_id' => $this->u->id, 'card_id' => $the, 'box' => 1, 'due_at' => time() - 86400, 'reps' => 1,
        'last_rating' => 2, 'first_seen_at' => time() - 2 * 86400, 'last_seen_at' => time() - 2 * 86400]);

    $h = $this->getJson('/api/v1/hom-nay')->assertOk()->json('data');
    expect($h['new_available'])->toBe(0)->and($h['new_topic'])->toBeNull()->and($h['new_next'])->toBe(0)->and($h['due'])->toBe(1);
    expect($this->getJson('/api/v1/hoc/con-lai')->json('data'))->toBe(['review' => 1, 'new' => 0])
        ->and($this->getJson('/api/v1/hoc/con-lai?chu_de=banh-mi-tu-vung')->json('data.new'))->toBe(0);

    DB::table('topics')->where('slug', 'so-dem-tu-vung')->update(['access_tier' => 1]);
    $h = $this->getJson('/api/v1/hom-nay')->json('data');
    $conLai = $this->getJson('/api/v1/hoc/con-lai')->json('data');
    $p = $this->postJson('/api/v1/hoc/phien', [])->assertCreated()->json('data');
    expect($h['new_topic']['slug'])->toBe('so-dem-tu-vung')
        ->and($h['new_available'])->toBe(soTheChuDe($this->m->chuDe['t-so.v']))
        ->and($conLai['new'])->toBe($p['counts']['new'])->and($h['new_next'])->toBe($p['counts']['new']);
});
