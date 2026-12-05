<?php

use App\Models\PathItem;
use App\Models\PathModule;
use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G5 tuần 9, mục tự kiểm 3, 4, 6: tiến độ tính từ tiến độ sẵn có của từng nội dung, không mất khi gỡ mục hay đổi nhánh,
// bảng theo kỹ năng.

beforeEach(function () {
    $this->seed();
    batAi();
    $this->nd = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    $this->actingAs($this->u = nguoiHocAi());
});

function moduleLoTrinh(int $id): array
{
    return test()->getJson("/api/v1/lo-trinh/{$id}")->assertOk()->json('data');
}

function docXong(User $u, int $bai): void
{
    DB::table('reading_progress')->insert(['user_id' => $u->id, 'text_id' => $bai, 'read_at' => time(), 'updated_at' => time()]);
}

it('tiến độ của bảy loại: trước 0, sau khi làm thì xong; chủ đề và bài nghe có x/n', function () {
    $nd = $this->nd;
    $u = $this->u;
    $chuDe = $nd->chuDe['t-banh.v'];
    $nThe = soTheChuDe($chuDe);
    $nghe = taoBaiNghe();
    $nCau = (int) DB::table('listening_clips')->where('id', $nghe)->value('segment_count');
    $doc = taoBaiDoc();
    $viet = taoDeViet();
    $noi = taoDeNoi();
    $de = taoDeLuyen();
    $id = taoModule([['grammar', $nd->bai['g-A1-22']], ['topic', $chuDe], ['read', $doc], ['listen', $nghe], ['write', $viet], ['speak', $noi], ['exam', $de]]);

    $m = moduleLoTrinh($id);
    expect([$m['items'], $m['done'], $m['percent']])->toBe([7, 0, 0])
        ->and(array_column($m['list'], 'done'))->toBe(array_fill(0, 7, false))
        ->and($m['list'][1]['progress'])->toBe(['x' => 0, 'n' => $nThe])
        ->and($m['list'][3]['progress'])->toBe(['x' => 0, 'n' => $nCau]);

    // Chủ đề: 2 thẻ đã học (mức 1 trở lên); một thẻ mức 0 không tính
    $the = DB::table('cards')->where('topic_id', $chuDe)->whereNull('owner_user_id')->where('status', 'published')->orderBy('id')->pluck('id');
    DB::table('card_progress')->insert([
        ['user_id' => $u->id, 'card_id' => $the[0], 'box' => 1], ['user_id' => $u->id, 'card_id' => $the[1], 'box' => 4], ['user_id' => $u->id, 'card_id' => $the[2], 'box' => 0],
    ]);
    // Bài nghe: một câu đạt, một câu chưa
    $cau = DB::table('listening_segments')->where('clip_id', $nghe)->orderBy('sort')->pluck('id');
    DB::table('listening_progress')->insert([
        ['user_id' => $u->id, 'segment_id' => $cau[0], 'clip_id' => $nghe, 'attempts' => 1, 'passed' => 1, 'score' => 100, 'updated_at' => time()],
        ['user_id' => $u->id, 'segment_id' => $cau[1], 'clip_id' => $nghe, 'attempts' => 1, 'passed' => 0, 'score' => 40, 'updated_at' => time()],
    ]);
    $m = moduleLoTrinh($id);
    expect($m['list'][1]['progress'])->toBe(['x' => 2, 'n' => $nThe])->and($m['list'][1]['done'])->toBeFalse()
        ->and($m['list'][3]['progress'])->toBe(['x' => 1, 'n' => $nCau])
        ->and($m['percent'])->toBe((int) round(100 * (2 / $nThe + 1 / $nCau) / 7));

    DB::table('user_lesson_progress')->insert(['user_id' => $u->id, 'lesson_id' => $nd->bai['g-A1-22'], 'status' => 'read', 'read_at' => time()]);
    docXong($u, $doc);
    DB::table('writing_submissions')->insert(['user_id' => $u->id, 'kind' => 'exam_writing', 'content' => 'x', 'task_id' => $viet, 'score' => 12, 'score_max' => 20, 'created_at' => time()]);
    DB::table('speaking_attempts')->insert(['user_id' => $u->id, 'task_id' => $noi, 'provider' => 'azure', 'status' => 'old', 'created_at' => time()]);
    DB::table('exam_attempts')->insert(['user_id' => $u->id, 'set_id' => $de, 'status' => 'done', 'started_at' => time(), 'deadline_at' => time() + 60, 'created_at' => time()]);
    $m = moduleLoTrinh($id);
    expect(array_column($m['list'], 'done'))->toBe([true, false, true, false, true, true, true])->and($m['done'])->toBe(5);

    DB::table('card_progress')->where('user_id', $u->id)->delete();
    DB::table('card_progress')->insert($the->map(fn ($c) => ['user_id' => $u->id, 'card_id' => $c, 'box' => 2])->all());
    DB::table('listening_progress')->where('user_id', $u->id)->update(['passed' => 1]);
    foreach ($cau->slice(2) as $s) {
        DB::table('listening_progress')->insert(['user_id' => $u->id, 'segment_id' => $s, 'clip_id' => $nghe, 'attempts' => 1, 'passed' => 1, 'score' => 90, 'updated_at' => time()]);
    }
    $m = moduleLoTrinh($id);
    expect([$m['done'], $m['percent']])->toBe([7, 100])->and($m['list'][1]['progress'])->toBe(['x' => $nThe, 'n' => $nThe]);
});

it('cái không tính là xong: bài viết lỗi không có điểm, lượt nói lỗi, lượt đề đang làm, tiến độ của người khác', function () {
    $viet = taoDeViet();
    $noi = taoDeNoi();
    $de = taoDeLuyen();
    $doc = taoBaiDoc(['title' => 'Khác']);
    $id = taoModule([['write', $viet], ['speak', $noi], ['exam', $de], ['read', $doc]]);
    $u = $this->u;
    DB::table('writing_submissions')->insert(['user_id' => $u->id, 'kind' => 'exam_writing', 'content' => 'x', 'task_id' => $viet, 'score' => null, 'created_at' => time()]);
    DB::table('speaking_attempts')->insert(['user_id' => $u->id, 'task_id' => $noi, 'provider' => 'azure', 'status' => 'error', 'created_at' => time()]);
    DB::table('exam_attempts')->insert(['user_id' => $u->id, 'set_id' => $de, 'status' => 'doing', 'started_at' => time(), 'deadline_at' => time() + 60, 'created_at' => time()]);
    docXong(User::factory()->create(), $doc);

    expect(moduleLoTrinh($id)['done'])->toBe(0);
});

it('phần trăm làm tròn đúng; summary, next; hết thì next null', function () {
    $bai = array_map(fn ($i) => taoBaiDoc(['title' => "Text {$i}"]), range(1, 7));
    $a = taoModule(array_map(fn ($b) => ['read', $b], $bai));
    $b2 = taoBaiDoc(['title' => 'Zweites Modul']);
    $b = taoModule([['read', $b2]]);

    $d = $this->getJson('/api/v1/lo-trinh')->json('data');
    expect($d['next'])->toBe(['module_id' => $a, 'module_title' => 'Module số 1', 'kind' => 'read', 'title' => 'Text 1', 'de' => true, 'to' => "/doc/{$bai[0]}"]);

    docXong($this->u, $bai[0]);
    expect(moduleLoTrinh($a)['percent'])->toBe(14);
    docXong($this->u, $bai[1]);
    expect(moduleLoTrinh($a)['percent'])->toBe(29);
    expect($this->getJson('/api/v1/lo-trinh')->json('data.next.title'))->toBe('Text 3');

    foreach (array_slice($bai, 2) as $x) {
        docXong($this->u, $x);
    }

    $d = $this->getJson('/api/v1/lo-trinh')->json('data');
    expect($d['summary'])->toBe(['modules' => 2, 'done' => 1, 'percent' => 88])
        ->and($d['next'])->toMatchArray(['module_id' => $b, 'title' => 'Zweites Modul']);

    docXong($this->u, $b2);
    $d = $this->getJson('/api/v1/lo-trinh')->json('data');
    expect([$d['summary'], $d['next']])->toBe([['modules' => 2, 'done' => 2, 'percent' => 100], null]);
});

it('không mất tiến độ: gỡ mục, gắn lại, xoá mềm rồi khôi phục module, đổi nhánh', function () {
    $doc = taoBaiDoc();
    $doc2 = taoBaiDoc(['title' => 'Zwei']);
    $id = taoModule([['read', $doc], ['read', $doc2]]);
    docXong($this->u, $doc);
    expect(moduleLoTrinh($id)['percent'])->toBe(50);

    PathItem::query()->where('module_id', $id)->where('content_id', $doc)->delete();
    expect(DB::table('reading_progress')->where('user_id', $this->u->id)->count())->toBe(1)
        ->and(moduleLoTrinh($id)['percent'])->toBe(0);

    PathItem::query()->create(['module_id' => $id, 'kind' => 'read', 'content_id' => $doc, 'sort' => 9]);
    expect(moduleLoTrinh($id))->toMatchArray(['done' => 1, 'percent' => 50]);

    PathModule::query()->findOrFail($id)->delete();
    $this->getJson("/api/v1/lo-trinh/{$id}")->assertNotFound();
    PathModule::withTrashed()->findOrFail($id)->restore();
    expect(moduleLoTrinh($id)['percent'])->toBe(50);

    $bang = fn () => collect(['reading_progress', 'user_lesson_progress', 'card_progress', 'listening_progress', 'writing_submissions', 'speaking_attempts', 'exam_attempts'])
        ->mapWithKeys(fn ($t) => [$t => DB::table($t)->count()])->all();
    $truoc = $bang();
    $this->putJson('/api/v1/lo-trinh/nhanh', ['track' => 'exam'])->assertOk();
    $this->putJson('/api/v1/lo-trinh/nhanh', ['track' => 'general'])->assertOk();
    expect($bang())->toBe($truoc)->and(moduleLoTrinh($id)['percent'])->toBe(50);
});

it('theo kỹ năng: cấp thấp nhất còn mục chưa xong, xong hết thì cấp cao nhất; đề luyện không tính; chỉ nhánh đang dùng', function () {
    $nd = $this->nd;
    $g22 = $nd->bai['g-A1-22'];
    $g23 = $nd->bai['g-A1-23'];
    $docA1 = taoBaiDoc(['title' => 'A1 Text']);
    $docA2 = taoBaiDoc(['title' => 'A2 Text']);
    taoModule([['grammar', $g22], ['read', $docA1], ['exam', taoDeLuyen()]]);
    taoModule([['grammar', $g23], ['read', $docA2]], ['level' => 2]);
    taoModule([['topic', $nd->chuDe['t-banh.v']]], ['level' => 3, 'tracks' => ['work']]);

    $kn = fn () => $this->getJson('/api/v1/lo-trinh')->json('data.skills');
    expect($kn())->toBe([
        ['skill' => 'grammar', 'level' => 'A1', 'done' => 0, 'total' => 1],
        ['skill' => 'read', 'level' => 'A1', 'done' => 0, 'total' => 1],
    ]);

    DB::table('user_lesson_progress')->insert(['user_id' => $this->u->id, 'lesson_id' => $g22, 'status' => 'read', 'read_at' => time()]);
    docXong($this->u, $docA1);
    expect($kn())->toBe([
        ['skill' => 'grammar', 'level' => 'A2', 'done' => 0, 'total' => 1],
        ['skill' => 'read', 'level' => 'A2', 'done' => 0, 'total' => 1],
    ]);

    DB::table('user_lesson_progress')->insert(['user_id' => $this->u->id, 'lesson_id' => $g23, 'status' => 'read', 'read_at' => time()]);
    docXong($this->u, $docA2);
    expect($kn())->toBe([
        ['skill' => 'grammar', 'level' => 'A2', 'done' => 1, 'total' => 1],
        ['skill' => 'read', 'level' => 'A2', 'done' => 1, 'total' => 1],
    ]);
});
