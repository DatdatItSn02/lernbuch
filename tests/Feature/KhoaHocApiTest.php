<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\TaiKhoan\XoaTaiKhoan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// Đức–Anh đợt 3 (docs/viec-de-en-dot-3.md, B): API khoá học theo chương trên mẫu tests/fixtures/lernweb (K01 16 khối, K03 2 khối;
// tuyến R01, R02), đánh dấu khối đã xong, tự đánh dấu khi nộp bài, Học tiếp, Hôm nay và Lộ trình.

beforeEach(function () {
    $this->seed();
    $this->artisan('app:nhap-lernweb', ['goi' => 'khoa-hoc', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

/** id khối theo mã đầy đủ */
function khoiKh(string $ma): int
{
    return (int) DB::table('course_blocks')->where('code', $ma)->value('id');
}

/** Đánh dấu thẳng vào bảng mọi khối của chương (để thử Học tiếp). */
function xongCaChuong(User $u, string $chuong): void
{
    $c = DB::table('course_chapters')->where('code', $chuong)->first();
    DB::table('user_block_progress')->insertOrIgnore(DB::table('course_blocks')->where('chapter_id', $c->id)->pluck('id')
        ->map(fn ($id) => ['user_id' => $u->id, 'block_id' => (int) $id, 'chapter_id' => (int) $c->id, 'done_at' => time()])->all());
}

it('danh sách: hai chương đúng thứ tự, số khối, tuyến; chưa học thì done rỗng, next null', function () {
    $r = $this->getJson('/api/v1/khoa-hoc')->assertOk();

    expect($r->json('data.chapters'))->toHaveCount(2)
        ->and($r->json('data.chapters.0'))->toMatchArray(['code' => 'K01', 'level' => 1, 'sublevel' => 'A1.1', 'title_de' => 'Hallo!', 'title_en' => 'Hello!',
            'hours' => 8, 'theme' => 'Erste Kontakte', 'routes' => ['R01', 'R02'], 'blocks' => 16])
        ->and($r->json('data.chapters.0'))->not->toHaveKey('locked')
        ->and($r->json('data.chapters.1'))->toMatchArray(['code' => 'K03', 'routes' => ['R02'], 'blocks' => 2])
        ->and($r->json('data.routes'))->toBe([['id' => 'R01', 'theme' => 'Erste Kontakte'], ['id' => 'R02', 'theme' => 'Dinge']])
        ->and($r->json('meta.done'))->toBe([])
        ->and($r->json('meta.next'))->toBeNull();
});

it('chương nháp không hiện; không có chương thì danh sách rỗng, vẫn 200', function () {
    DB::table('course_chapters')->where('code', 'K03')->update(['status' => 'draft']);
    expect($this->getJson('/api/v1/khoa-hoc')->json('data.chapters'))->toHaveCount(1);
    $this->getJson('/api/v1/khoa-hoc/K03')->assertNotFound();

    DB::table('course_chapters')->update(['status' => 'draft']);
    $this->getJson('/api/v1/khoa-hoc')->assertOk()->assertJsonPath('data.chapters', [])->assertJsonPath('data.routes', []);
});

it('gói Free: chương cấp A1 mở, chương cấp 2 khoá (locked, 403 can_goi kind chapter ở cả ba đường); Premium mở', function () {
    DB::table('course_chapters')->where('code', 'K03')->update(['level' => 2]);
    $free = nguoiFree();
    $this->actingAs($free);

    $ds = collect($this->getJson('/api/v1/khoa-hoc')->json('data.chapters'))->keyBy('code');
    expect($ds['K01'])->not->toHaveKey('locked')->and($ds['K03']['locked'])->toBeTrue();
    $this->getJson('/api/v1/khoa-hoc/K01')->assertOk();
    $this->getJson('/api/v1/khoa-hoc/K03')->assertForbidden()->assertJson(['code' => 'can_goi', 'kind' => 'chapter']);
    $this->getJson('/api/v1/khoa-hoc/K03/S01')->assertForbidden();
    $this->putJson('/api/v1/khoa-hoc/K03/S01/xong', ['done' => true])->assertForbidden();
    expect(DB::table('user_block_progress')->count())->toBe(0);

    capGoi($free);
    expect(collect($this->getJson('/api/v1/khoa-hoc')->json('data.chapters'))->pluck('locked')->filter()->all())->toBe([]);
    $this->getJson('/api/v1/khoa-hoc/K03')->assertOk();
});

it('một chương: 7 phần đúng loại, khối đúng thứ tự, prev và next; mã lạ hay sai mẫu 404', function () {
    $r = $this->getJson('/api/v1/khoa-hoc/K01')->assertOk();

    expect(collect($r->json('data.sections'))->pluck('kind')->all())->toBe(['overview', 'lesson', 'lesson', 'pronunciation', 'culture', 'skills', 'selftest'])
        ->and($r->json('data.sections.1'))->toMatchArray(['code' => 'K01.S01', 'lesson_code' => 'K01A'])
        ->and(collect($r->json('data.sections.1.blocks'))->pluck('kind')->all())->toBe(['goals', 'vocab', 'dialog', 'grammar', 'exercises', 'text'])
        ->and($r->json('data.sections.0.blocks'))->toBe([])
        ->and($r->json('data'))->toMatchArray(['prev' => null, 'next' => 'K03'])
        ->and($r->json('meta.done'))->toBe([]);
    expect($this->getJson('/api/v1/khoa-hoc/K03')->json('data'))->toMatchArray(['prev' => 'K01', 'next' => null]);

    $this->getJson('/api/v1/khoa-hoc/K99')->assertNotFound();
    $this->getJson('/api/v1/khoa-hoc/k01')->assertNotFound();
    $this->getJson('/api/v1/khoa-hoc/K1')->assertNotFound();
});

it('một phần: thân markdown, bài ngữ pháp, bộ có số câu, khối lời thoại ẩn, phần mở đầu, prev và next; phần lạ 404', function () {
    $r = $this->getJson('/api/v1/khoa-hoc/K01/S01')->assertOk();
    $khoi = collect($r->json('data.blocks'))->keyBy(fn ($k) => substr($k['code'], -3));

    expect($r->json('data.chapter'))->toMatchArray(['code' => 'K01', 'level' => 1])
        ->and($khoi)->toHaveCount(6)
        ->and($khoi['B03']['lesson']['slug'])->toBe('lw-k01a-grammatik')
        ->and($khoi['B04']['set'])->toBe(['slug' => 'lw-k01-s01-b04', 'items' => 14])
        ->and($khoi['B01'])->not->toHaveKey('topic')
        ->and($khoi['B00'])->not->toHaveKeys(['hidden', 'set', 'lesson'])
        ->and($r->json('data.prev'))->toMatchArray(['section' => 'S00'])
        ->and($r->json('data.next'))->toMatchArray(['section' => 'S02']);

    expect(collect($this->getJson('/api/v1/khoa-hoc/K01/S05')->json('data.blocks'))->firstWhere('kind', 'script'))->toMatchArray(['hidden' => true]);
    $dau = $this->getJson('/api/v1/khoa-hoc/K01/S00')->assertOk();
    expect($dau->json('data.blocks'))->toBe([])->and($dau->json('data.intro'))->not->toBeNull()->and($dau->json('data.prev'))->toBeNull();
    expect($this->getJson('/api/v1/khoa-hoc/K01/S06')->json('data.next'))->toBeNull();

    $this->getJson('/api/v1/khoa-hoc/K01/S09')->assertNotFound();
});

it('bài ngữ pháp trả bài học chứa nó; khối đã xoá, chương nháp hay bài ngoài khoá học thì null', function () {
    $bai = fn () => $this->getJson('/api/v1/ngu-phap/lw-k01a-grammatik')->assertOk()->json('data.course');

    expect($bai())->toBe(['chapter' => 'K01', 'section' => 'S01', 'lesson' => 'K01A', 'title_de' => 'Guten Tag!', 'title_en' => 'Greeting']);

    DB::table('course_chapters')->where('code', 'K01')->update(['status' => 'draft']);
    expect($bai())->toBeNull();
    DB::table('course_chapters')->where('code', 'K01')->update(['status' => 'published']);

    DB::table('course_blocks')->where('code', 'K01.S01.B03')->update(['deleted_at' => time()]);
    expect($bai())->toBeNull();
});

it('bộ của khối về nháp thì khối không còn set, nội dung vẫn trả', function () {
    DB::table('exercise_sets')->where('slug', 'lw-k01-s01-b04')->update(['status' => 'draft']);

    $k = collect($this->getJson('/api/v1/khoa-hoc/K01/S01')->json('data.blocks'))->firstWhere('code', 'K01.S01.B04');
    expect($k)->not->toHaveKey('set')->and($k['title_de'])->toBe('Übungen');
});

it('đánh dấu một khối, lần hai giữ lúc cũ, bỏ đánh dấu; xong phần đánh mọi khối không có bộ; lỗi 422 và 404', function () {
    $this->travelTo(now()->setTime(8, 0));
    $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', ['done' => true, 'block' => 'B00'])->assertOk()->assertJsonPath('data.done', ['K01.S01.B00']);
    $luc = DB::table('user_block_progress')->value('done_at');

    $this->travelTo(now()->addHour());
    $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', ['done' => true, 'block' => 'B00'])->assertOk();
    expect(DB::table('user_block_progress')->value('done_at'))->toBe($luc);

    $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', ['done' => false, 'block' => 'B00'])->assertOk()->assertJsonPath('data.done', []);

    $r = $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', ['done' => true])->assertOk();
    expect($r->json('data.done'))->toBe(['K01.S01.B00', 'K01.S01.B01', 'K01.S01.B02', 'K01.S01.B03', 'K01.S01.B05'])
        ->and(DB::table('user_block_progress')->where('block_id', khoiKh('K01.S01.B04'))->exists())->toBeFalse();
    $this->getJson('/api/v1/khoa-hoc/K01')->assertJsonCount(5, 'meta.done');
    expect($this->getJson('/api/v1/khoa-hoc')->json('meta.done'))->toBe(['K01' => 5]);

    $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', ['done' => false])->assertUnprocessable()->assertJsonValidationErrors('block');
    $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', [])->assertUnprocessable()->assertJsonValidationErrors('done');
    $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', ['done' => true, 'block' => 'X1'])->assertUnprocessable();
    $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', ['done' => true, 'block' => 'B09'])->assertNotFound();
    $this->putJson('/api/v1/khoa-hoc/K01/S09/xong', ['done' => true])->assertNotFound();
});

it('khách xem thử: đọc được, không ghi dòng nào, done rỗng, next null, Hôm nay không có course', function () {
    $this->actingAs(KhachXemThu::khach());

    $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', ['done' => true])->assertOk()->assertJsonPath('data.done', []);
    expect(DB::table('user_block_progress')->count())->toBe(0);
    $this->getJson('/api/v1/khoa-hoc')->assertOk()->assertJsonPath('meta.next', null);
    expect($this->getJson('/api/v1/hom-nay')->json('data'))->not->toHaveKey('course');
});

it('nộp một lượt làm bộ của khối thì khối thành đã xong; bộ ngoài khoá học không tạo dòng', function () {
    $bay = (int) now()->getTimestampMs();
    $cau = (int) DB::table('exercises')->join('exercise_sets', 'exercise_sets.id', '=', 'exercises.set_id')
        ->where('exercise_sets.slug', 'lw-k01-s01-b04')->orderBy('exercises.sort')->value('exercises.id');
    $gui = fn (?string $bo, int $id) => $this->postJson('/api/v1/bai-tap/ket-qua', ['uid' => (string) Str::ulid(), 'mode' => 'set', 'grading' => 'instant',
        'set' => $bo, 'started_at_ms' => $bay - 60000, 'finished_at_ms' => $bay, 'items' => [['id' => $id, 'answer' => 'x']]])->assertOk();

    $gui('lw-k01-s01-b04', $cau);
    expect($this->getJson('/api/v1/khoa-hoc/K01')->json('meta.done'))->toBe(['K01.S01.B04']);

    DB::table('user_block_progress')->delete();
    $khac = DB::table('exercise_sets')->where('section', '!=', 'course')->value('id');

    if ($khac !== null) {
        $gui(null, (int) DB::table('exercises')->where('set_id', $khac)->value('id'));
    }

    expect(DB::table('user_block_progress')->count())->toBe(0);
});

it('làm theo thứ tự với tu: bỏ qua câu đầu; tu âm 422', function () {
    $tat = collect($this->getJson('/api/v1/bai-tap/phien?bo=lw-k01-s01-b04&thu_tu=1&n=20')->assertOk()->json('data'))->pluck('id');
    $sau = collect($this->getJson('/api/v1/bai-tap/phien?bo=lw-k01-s01-b04&thu_tu=1&n=20&tu=1')->assertOk()->json('data'))->pluck('id');

    expect($tat)->toHaveCount(14)->and($sau->all())->toBe($tat->slice(1)->values()->all());
    $this->getJson('/api/v1/bai-tap/phien?bo=lw-k01-s01-b04&thu_tu=1&tu=-1')->assertUnprocessable();
});

it('Học tiếp: theo khối gần nhất, sang phần kế, sang chương kế; Free không được dẫn sang chương khoá', function () {
    $hocTiep = fn () => $this->getJson('/api/v1/khoa-hoc')->json('meta.next');

    $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', ['done' => true, 'block' => 'B00'])->assertOk();
    expect($hocTiep())->toMatchArray(['chapter' => 'K01', 'section' => 'S01']);

    DB::table('user_block_progress')->insert(['user_id' => $this->user->id, 'block_id' => khoiKh('K01.S01.B04'),
        'chapter_id' => DB::table('course_chapters')->where('code', 'K01')->value('id'), 'done_at' => time()]);
    $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', ['done' => true])->assertOk();
    expect($hocTiep())->toMatchArray(['chapter' => 'K01', 'section' => 'S02']);

    xongCaChuong($this->user, 'K01');
    expect($hocTiep())->toMatchArray(['chapter' => 'K03', 'section' => 'S01']);

    xongCaChuong($this->user, 'K03');
    expect($hocTiep())->toBeNull();

    DB::table('course_chapters')->where('code', 'K03')->update(['level' => 2]);
    $free = nguoiFree();
    $this->actingAs($free);
    xongCaChuong($free, 'K01');
    expect($hocTiep())->toBeNull();
});

it('Hôm nay có course khi có chương; Lộ trình có meta.chapters', function () {
    $this->getJson('/api/v1/hom-nay')->assertOk()->assertJsonPath('data.course.next', null);
    $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', ['done' => true, 'block' => 'B00'])->assertOk();
    $this->getJson('/api/v1/hom-nay')->assertJsonPath('data.course.next.chapter', 'K01')->assertJsonPath('data.course.next.section', 'S01');
    $this->getJson('/api/v1/lo-trinh')->assertOk()->assertJsonPath('meta.chapters', true);

    DB::table('course_chapters')->update(['status' => 'draft']);
    expect($this->getJson('/api/v1/hom-nay')->json('data'))->not->toHaveKey('course');
    $this->getJson('/api/v1/lo-trinh')->assertJsonPath('meta.chapters', false);
});

it('xoá tài khoản xoá tiến độ khối', function () {
    $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', ['done' => true])->assertOk();
    DB::table('user_block_progress')->insert(['user_id' => 999999, 'block_id' => 1, 'chapter_id' => 1, 'done_at' => time()]);

    XoaTaiKhoan::xoaDuLieu($this->user);

    expect(DB::table('user_block_progress')->where('user_id', $this->user->id)->count())->toBe(0)
        ->and(DB::table('user_block_progress')->count())->toBe(1);
});
