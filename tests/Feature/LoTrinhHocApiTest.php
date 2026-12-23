<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Illuminate\Support\Facades\DB;

// Lộ trình học đợt 1 (docs/viec-lo-trinh-hoc-dot-1.md mục 2): chọn trình độ, "Học tiếp" theo trình độ. Mẫu: K01 (16 khối), K03 (2 khối), cả hai cấp 1.

beforeEach(function () {
    $this->seed();
    $this->artisan('app:nhap-lernweb', ['goi' => 'khoa-hoc', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

/** Đánh dấu thẳng vào bảng các khối của một chương (tất cả, hoặc $n khối đầu). */
function xongKhoiLt(User $u, string $chuong, ?int $n = null): void
{
    $c = DB::table('course_chapters')->where('code', $chuong)->first();
    $ids = DB::table('course_blocks')->where('chapter_id', $c->id)->orderBy('id')->pluck('id');
    DB::table('user_block_progress')->insertOrIgnore(($n === null ? $ids : $ids->take($n))
        ->map(fn ($id) => ['user_id' => $u->id, 'block_id' => (int) $id, 'chapter_id' => (int) $c->id, 'done_at' => time()])->all());
}

it('mặc định: chưa chọn trình độ, các cấp có chương, chưa có Học tiếp', function () {
    $this->getJson('/api/v1/khoa-hoc')->assertOk()
        ->assertJsonPath('meta.level', null)->assertJsonPath('meta.levels', [1])->assertJsonPath('meta.next', null);
});

it('chọn trình độ: lưu vào khoá có chương, Học tiếp là K01; chọn lại thì sửa dòng cũ', function () {
    $r = $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1])->assertOk()->assertJsonPath('data.level', 1);
    expect($r->json('data.next.chapter'))->toBe('K01')->and($r->json('data.next.section'))->toBeString();

    $this->getJson('/api/v1/khoa-hoc')->assertJsonPath('meta.level', 1)->assertJsonPath('meta.next.chapter', 'K01');
    $khoa = (int) DB::table('courses')->where('slug', 'deutsch-a1-c2')->value('id');
    expect(DB::table('user_courses')->where('user_id', $this->user->id)->get())->toHaveCount(1)
        ->and((int) DB::table('user_courses')->where('user_id', $this->user->id)->value('course_id'))->toBe($khoa);

    DB::table('course_chapters')->where('code', 'K03')->update(['level' => 2]);
    capGoi($this->user);
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 2])->assertOk()->assertJsonPath('data.level', 2);
    expect(DB::table('user_courses')->where('user_id', $this->user->id)->count())->toBe(1)
        ->and((int) DB::table('user_courses')->where('user_id', $this->user->id)->value('placement_level'))->toBe(2);
});

it('trình độ sai thì 422', function (mixed $level) {
    $this->putJson('/api/v1/khoa-hoc/trinh-do', $level === 'thieu' ? [] : ['level' => $level])->assertStatus(422)->assertJsonValidationErrors('level');
    expect(DB::table('user_courses')->where('user_id', $this->user->id)->count())->toBe(0);
})->with([['thieu'], [0], [7], ['a'], [2]]);

it('chưa đăng nhập 401; không có chương nào 404', function () {
    auth()->logout();
    $this->app['auth']->forgetGuards();
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1])->assertUnauthorized();

    $this->actingAs($this->user);
    DB::table('course_chapters')->update(['deleted_at' => time()]);
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1])->assertNotFound();
});

it('cấp 2 thuộc gói Premium: người Free chọn 2 thì không có Học tiếp; Premium thì K03', function () {
    DB::table('course_chapters')->where('code', 'K03')->update(['level' => 2]);
    $free = nguoiFree();
    $this->actingAs($free);
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 2])->assertOk()->assertJsonPath('data.level', 2)->assertJsonPath('data.next', null);

    capGoi($free);
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 2])->assertOk()->assertJsonPath('data.next.chapter', 'K03');
});

it('Học tiếp: chưa chọn trình độ giữ luật cũ; nâng trình độ thì nhảy lên; hạ trình độ thì tiếp chương đang học', function () {
    DB::table('course_chapters')->where('code', 'K03')->update(['level' => 2]);
    capGoi($this->user);

    xongKhoiLt($this->user, 'K01', 1);
    $this->getJson('/api/v1/khoa-hoc')->assertJsonPath('meta.next.chapter', 'K01');

    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 2])->assertJsonPath('data.next.chapter', 'K03');

    xongKhoiLt($this->user, 'K03', 1);
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1])->assertJsonPath('data.next.chapter', 'K03');
});

it('xong hết hai chương thì không còn Học tiếp', function () {
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1]);
    xongKhoiLt($this->user, 'K01');
    xongKhoiLt($this->user, 'K03');
    $this->getJson('/api/v1/khoa-hoc')->assertJsonPath('meta.next', null);
});

it('khách xem thử: chọn trình độ trả 200 nhưng không lưu gì', function () {
    $this->actingAs(KhachXemThu::khach());
    $truoc = DB::table('user_courses')->count();
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1])->assertOk()->assertJsonPath('data.level', null)->assertJsonPath('data.next', null);
    expect(DB::table('user_courses')->count())->toBe($truoc);
});

it('Hôm nay: người chưa học gì đã chọn cấp 1 có Học tiếp K01', function () {
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1]);
    expect($this->getJson('/api/v1/hom-nay')->json('data.course.next.chapter'))->toBe('K01');
});

// Giao diện L đợt 27: khối "Học bài mới" ghi bài thứ mấy trong chương và bài nào đã xong
it('Hôm nay: bài học tiếp kèm cấp, thứ tự và các bài đã xong của chương; chưa chọn trình độ thì level null', function () {
    $khoa = fn () => $this->getJson('/api/v1/hom-nay')->assertOk()->json('data.course');
    expect($khoa())->toBe(['next' => null, 'level' => null]);

    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1])->assertOk();
    $c = DB::table('course_chapters')->where('code', 'K01')->first();
    // Phần Überblick không có khối nào nên không tính là một bài
    $phan = DB::table('course_sections as s')->where('s.chapter_id', $c->id)->whereNull('s.deleted_at')
        ->whereExists(fn ($q) => $q->from('course_blocks as b')->whereColumn('b.section_id', 's.id')->whereNull('b.deleted_at'))
        ->orderBy('s.sort')->orderBy('s.id')->get(['s.id', 's.code']);
    expect($phan)->toHaveCount(6);
    $dau = $khoa();
    expect($dau['level'])->toBe(1)
        ->and($dau['next'])->toMatchArray(['chapter' => 'K01', 'level' => 1, 'no' => 1, 'lessons' => array_fill(0, $phan->count(), false)]);

    // Xong hết khối của bài 1: bài 1 thành xong, bài học tiếp là bài 2; xong một phần thì bài chưa tính là xong
    $xong = fn (int $phanId, ?int $n = null) => DB::table('user_block_progress')->insertOrIgnore(DB::table('course_blocks')->where('section_id', $phanId)
        ->whereNull('deleted_at')->orderBy('id')->when($n !== null, fn ($q) => $q->limit($n))->pluck('id')
        ->map(fn ($id) => ['user_id' => $this->user->id, 'block_id' => (int) $id, 'chapter_id' => (int) $c->id, 'done_at' => time()])->all());
    $xong((int) $phan[0]->id);
    $sau = $khoa()['next'];
    expect($sau['no'])->toBe(2)
        ->and($sau['section'])->toBe(explode('.', $phan[1]->code)[1])
        ->and($sau['lessons'])->toBe([true, ...array_fill(0, $phan->count() - 1, false)]);

    // Tiến độ của người khác không lẫn vào
    $khac = User::factory()->create();
    $this->actingAs($khac)->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1])->assertOk();
    expect($khoa()['next']['no'])->toBe(1);
});

it('Hôm nay: học hết lộ trình thì next null mà level vẫn có (không mời chọn trình độ lại)', function () {
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1])->assertOk();
    xongKhoiLt($this->user, 'K01');
    xongKhoiLt($this->user, 'K03');
    expect($this->getJson('/api/v1/hom-nay')->json('data.course'))->toBe(['next' => null, 'level' => 1]);
});

// Lộ trình học đợt 1c: vị trí của chương trong chặng và giai đoạn, chương kế
it('chương: vị trí trong chặng, giai đoạn và chương kế', function () {
    $this->getJson('/api/v1/khoa-hoc/K01')->assertOk()
        ->assertJsonPath('meta.position', ['index' => 1, 'total' => 2, 'stage' => 1, 'stages' => 1])
        ->assertJsonPath('meta.after.code', 'K03');
    $this->getJson('/api/v1/khoa-hoc/K03')->assertOk()
        ->assertJsonPath('meta.position.index', 2)->assertJsonPath('meta.after', null);

    DB::table('course_chapters')->where('code', 'K01')->update(['sublevel' => 'A1.1']);
    DB::table('course_chapters')->where('code', 'K03')->update(['sublevel' => 'A1.2']);
    $this->getJson('/api/v1/khoa-hoc/K01')->assertJsonPath('meta.position.stage', 1)->assertJsonPath('meta.position.stages', 2);
    $this->getJson('/api/v1/khoa-hoc/K03')->assertJsonPath('meta.position.stage', 2)->assertJsonPath('meta.position.stages', 2);
});

it('chương: chương kế ở cấp khác thì mỗi chặng chỉ có một chương; chương khoá vẫn 403', function () {
    DB::table('course_chapters')->where('code', 'K03')->update(['level' => 2]);
    capGoi($this->user);
    $this->getJson('/api/v1/khoa-hoc/K01')->assertJsonPath('meta.position.total', 1)->assertJsonPath('meta.after.code', 'K03');
    $this->getJson('/api/v1/khoa-hoc/K03')->assertJsonPath('meta.position', ['index' => 1, 'total' => 1, 'stage' => 1, 'stages' => 1]);

    $this->actingAs(nguoiFree());
    $this->getJson('/api/v1/khoa-hoc/K03')->assertForbidden()->assertJsonMissingPath('meta.position');
});
