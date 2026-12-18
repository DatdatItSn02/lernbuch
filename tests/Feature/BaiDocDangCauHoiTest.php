<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\ReadingQuestion;
use App\Models\User;
use App\Support\Doc\BaiDoc;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Việc từ, nghe, đọc B6: bốn loại câu hỏi đọc (choice, tfn, order, gap): luật, GET không lộ đáp án, chấm.

const CAU_ORDER = ['Sie füttern die Enten.', 'Sie spielen Fußball.', 'Sie essen ein Eis.'];

beforeEach(function () {
    $this->seed();
    $this->actingAs($this->u = User::factory()->create());
    $this->bai = taoBaiDoc();
    $this->c = taoCauHoiDoc($this->bai, ['sort' => 1, 'question' => 'Wie bezahlt Anna?', 'answer' => 'mit Karte', 'distractors' => json_encode(['bar']), 'evidence' => null]);
    $this->t = taoCauHoiDoc($this->bai, ['sort' => 2, 'type' => 'tfn', 'question' => 'Anna findet die Milch sofort.', 'answer' => 'falsch', 'distractors' => '[]']);
    $this->o = taoCauHoiDoc($this->bai, ['sort' => 3, 'type' => 'order', 'question' => 'Ordnen Sie.', 'answer' => '', 'distractors' => '[]', 'items' => json_encode(CAU_ORDER)]);
    $this->g = taoCauHoiDoc($this->bai, ['sort' => 4, 'type' => 'gap', 'question' => 'Anna bezahlt mit ___ .', 'answer' => 'Karte', 'distractors' => '[]', 'items' => json_encode(['der Karte'])]);
});

function traLoiDung(object $t, array $doi = []): array
{
    return array_values(array_replace([
        $t->c => ['question_id' => $t->c, 'choice' => 'mit Karte'],
        $t->t => ['question_id' => $t->t, 'choice' => 'falsch'],
        $t->o => ['question_id' => $t->o, 'order' => CAU_ORDER],
        $t->g => ['question_id' => $t->g, 'choice' => 'Karte'],
    ], $doi));
}

it('loiDang: hợp lệ từng loại; từng lỗi báo đúng ô', function (array $d, array $o) {
    expect(array_keys(ReadingQuestion::loiDang($d)))->toBe($o);
})->with([
    'choice đúng' => [['type' => 'choice', 'question' => 'Was?', 'answer' => 'a', 'distractors' => ['b']], []],
    'choice thiếu sai' => [['type' => 'choice', 'question' => 'Was?', 'answer' => 'a', 'distractors' => []], ['distractors']],
    'tfn đúng' => [['type' => 'tfn', 'question' => 'X.', 'answer' => 'nicht'], []],
    'tfn sai mã' => [['type' => 'tfn', 'question' => 'X.', 'answer' => 'richtig!'], ['answer']],
    'order đúng' => [['type' => 'order', 'question' => 'Ordnen', 'items' => CAU_ORDER], []],
    'order 2 câu' => [['type' => 'order', 'question' => 'Ordnen', 'items' => ['a', 'b']], ['items']],
    'order 8 câu' => [['type' => 'order', 'question' => 'Ordnen', 'items' => ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']], []],
    'order 9 câu' => [['type' => 'order', 'question' => 'Ordnen', 'items' => ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']], ['items']],
    'order trùng' => [['type' => 'order', 'question' => 'Ordnen', 'items' => ['a', 'B', 'b']], ['items']],
    'gap đúng' => [['type' => 'gap', 'question' => 'Ich ___ .', 'answer' => 'bin', 'items' => ['war']], []],
    'gap không chỗ trống' => [['type' => 'gap', 'question' => 'Ich bin.', 'answer' => 'bin'], ['question']],
    'gap hai chỗ trống' => [['type' => 'gap', 'question' => 'Ich ___ ___ .', 'answer' => 'bin'], ['question']],
    'gap thiếu từ' => [['type' => 'gap', 'question' => 'Ich ___ .', 'answer' => '  '], ['answer']],
    'gap 5 đáp án khác' => [['type' => 'gap', 'question' => 'Ich ___ .', 'answer' => 'bin', 'items' => ['a', 'b', 'c', 'd', 'e']], []],
    'gap 6 đáp án khác' => [['type' => 'gap', 'question' => 'Ich ___ .', 'answer' => 'bin', 'items' => ['a', 'b', 'c', 'd', 'e', 'f']], ['items']],
    'match đúng' => [['type' => 'match', 'question' => 'Ordnen Sie zu.', 'extra' => ['pairs' => [['Anna', 'Lehrerin'], ['Ben', 'Koch']]]], []],
    'match một cặp' => [['type' => 'match', 'question' => 'Ordnen Sie zu.', 'extra' => ['pairs' => [['Anna', 'Lehrerin']]]], ['extra']],
    'match vế trùng' => [['type' => 'match', 'question' => 'Ordnen Sie zu.', 'extra' => ['pairs' => [['Anna', 'Koch'], ['Ben', 'koch']]]], ['extra']],
    'match vế rỗng' => [['type' => 'match', 'question' => 'Ordnen Sie zu.', 'extra' => ['pairs' => [['Anna', ''], ['Ben', 'Koch']]]], ['extra']],
    'open đúng' => [['type' => 'open', 'question' => 'Was denken Sie?', 'extra' => ['sample_de' => 'Ich denke …', 'criteria' => ['Meinung']]], []],
    'open thiếu mẫu' => [['type' => 'open', 'question' => 'Was denken Sie?', 'extra' => []], ['extra']],
    'loại lạ' => [['type' => 'xx', 'question' => 'X'], ['type']],
    'câu hỏi rỗng' => [['type' => 'tfn', 'question' => '', 'answer' => 'falsch'], ['question']],
]);

it('GET: không lộ đáp án; câu choice không có khoá type; tfn ba mã; order đã xáo khác thứ tự đúng; gap không lựa chọn', function () {
    $ds = collect($this->getJson("/api/v1/doc/{$this->bai}")->assertOk()->json('data.questions'))->keyBy('id');
    expect($ds[$this->c])->not->toHaveKey('type')
        ->and($ds[$this->t])->toMatchArray(['type' => 'tfn', 'options' => ['richtig', 'falsch', 'nicht']])
        ->and($ds[$this->o]['type'])->toBe('order')
        ->and($ds[$this->o]['options'])->not->toBe(CAU_ORDER)
        ->and(collect($ds[$this->o]['options'])->sort()->values()->all())->toBe(collect(CAU_ORDER)->sort()->values()->all())
        ->and($ds[$this->g])->toMatchArray(['type' => 'gap', 'options' => []]);
    $chu = json_encode($ds->all());
    expect($chu)->not->toContain('der Karte')->not->toContain('"answer"')->not->toContain('evidence');
});

it('order: md5 ra đúng thứ tự gốc thì vẫn đưa câu đầu xuống cuối', function () {
    // Tìm một mã câu mà thứ tự md5 trùng thứ tự gốc
    foreach (range(1, 5000) as $id) {
        $q = (object) ['id' => $id, 'type' => 'order', 'items' => json_encode(['x', 'y'])];
        $md5 = ['x', 'y'];
        usort($md5, fn ($a, $b) => strcmp(md5($id.'|'.$a), md5($id.'|'.$b)));
        if ($md5 === ['x', 'y']) {
            expect(BaiDoc::luaChonDang($q))->toBe(['y', 'x']);

            return;
        }
    }
    $this->fail('không tìm được mã');
});

it('chấm đúng hết; gap nhận hoa thường, khoảng trắng thừa, đáp án khác; kết quả có type và thứ tự đúng; ghi tiến độ', function () {
    $r = $this->postJson("/api/v1/doc/{$this->bai}/tra-loi", ['answers' => traLoiDung($this, [$this->g => ['question_id' => $this->g, 'choice' => '  der   KARTE ']])])->assertOk();
    expect($r->json('data.correct'))->toBe(4)->and($r->json('data.total'))->toBe(4);
    $kq = collect($r->json('data.results'))->keyBy('question_id');
    expect($kq[$this->c])->not->toHaveKey('type')
        ->and($kq[$this->t]['type'])->toBe('tfn')
        ->and($kq[$this->o])->toMatchArray(['type' => 'order', 'items' => CAU_ORDER])
        ->and($kq[$this->g])->toMatchArray(['type' => 'gap', 'answer' => 'Karte'])
        ->and(DB::table('reading_progress')->where('user_id', $this->u->id)->value('quiz_correct'))->toBe(4);
});

it('chấm sai từng loại; gap không nhận ss thay ß', function () {
    $g2 = taoCauHoiDoc($this->bai, ['sort' => 5, 'type' => 'gap', 'question' => 'Das ist ___ .', 'answer' => 'groß', 'distractors' => '[]']);
    $r = $this->postJson("/api/v1/doc/{$this->bai}/tra-loi", ['answers' => [...traLoiDung($this, [
        $this->c => ['question_id' => $this->c, 'choice' => 'bar'],
        $this->t => ['question_id' => $this->t, 'choice' => 'nicht'],
        $this->o => ['question_id' => $this->o, 'order' => array_reverse(CAU_ORDER)],
        $this->g => ['question_id' => $this->g, 'choice' => 'Kasse'],
    ]), ['question_id' => $g2, 'choice' => 'gross']]])->assertOk();
    expect($r->json('data.correct'))->toBe(0)->and($r->json('data.total'))->toBe(5);
});

it('câu trả lời sai dạng thì 422, không ghi', function (Closure $sua) {
    $this->postJson("/api/v1/doc/{$this->bai}/tra-loi", ['answers' => $sua($this)])->assertStatus(422)->assertJsonValidationErrors('answers');
    expect(DB::table('reading_progress')->count())->toBe(0);
})->with([
    'order thiếu câu' => [fn ($t) => traLoiDung($t, [$t->o => ['question_id' => $t->o, 'order' => array_slice(CAU_ORDER, 0, 2)]])],
    'order thừa câu' => [fn ($t) => traLoiDung($t, [$t->o => ['question_id' => $t->o, 'order' => [...CAU_ORDER, 'x']]])],
    'order câu lạ' => [fn ($t) => traLoiDung($t, [$t->o => ['question_id' => $t->o, 'order' => ['x', 'y', 'z']]])],
    'order gửi choice' => [fn ($t) => traLoiDung($t, [$t->o => ['question_id' => $t->o, 'choice' => 'x']])],
    'choice gửi order' => [fn ($t) => traLoiDung($t, [$t->c => ['question_id' => $t->c, 'order' => ['mit Karte']]])],
    'tfn mã lạ' => [fn ($t) => traLoiDung($t, [$t->t => ['question_id' => $t->t, 'choice' => 'ja']])],
    'gap rỗng' => [fn ($t) => traLoiDung($t, [$t->g => ['question_id' => $t->g, 'choice' => '   ']])],
    'gap quá dài' => [fn ($t) => traLoiDung($t, [$t->g => ['question_id' => $t->g, 'choice' => str_repeat('a', 201)]])],
    'thiếu một câu' => [fn ($t) => array_slice(traLoiDung($t), 0, 3)],
]);

it('khách xem thử được chấm, không ghi', function () {
    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    $this->postJson("/api/v1/doc/{$this->bai}/tra-loi", ['answers' => traLoiDung($this)])->assertOk()
        ->assertJsonPath('data.saved', false)->assertJsonPath('data.correct', 4);
    expect(DB::table('reading_progress')->count())->toBe(0);
});

it('model: lưu câu tfn, order, gap thì dọn ô không dùng; câu cũ là choice', function () {
    $q = ReadingQuestion::query()->create(['text_id' => $this->bai, 'kind' => 'main', 'type' => 'order', 'question' => ' Ordnen ', 'answer' => 'x',
        'distractors' => ['a'], 'items' => [' a ', '', 'b', 'c'], 'status' => 'draft']);
    expect($q->fresh()->only(['type', 'answer', 'distractors', 'items']))->toEqual(['type' => 'order', 'answer' => '', 'distractors' => [], 'items' => ['a', 'b', 'c']]);
    $t = ReadingQuestion::query()->create(['text_id' => $this->bai, 'kind' => 'main', 'type' => 'tfn', 'question' => 'X', 'answer' => 'nicht',
        'distractors' => ['a'], 'items' => ['z'], 'status' => 'draft']);
    expect($t->fresh()->only(['distractors', 'items']))->toEqual(['distractors' => [], 'items' => null])
        ->and(ReadingQuestion::query()->find($this->c)->type)->toBe('choice');
});

it('bài mẫu bốn loại của máy thử: chạy lại không nhân đôi, chấm đủ 4/4 với đáp án đúng', function () {
    NoiDungThuSeeder::baiDocBonLoai();
    NoiDungThuSeeder::baiDocBonLoai();
    $bai = (int) DB::table('reading_texts')->where('title', NoiDungThuSeeder::BAI_BON_LOAI)->sole()->id;
    $q = DB::table('reading_questions')->where('text_id', $bai)->orderBy('sort')->get();
    expect($q->pluck('type')->all())->toBe(['choice', 'tfn', 'order', 'gap']);
    foreach ($q as $c) {
        expect(ReadingQuestion::loiDang(['type' => $c->type, 'question' => $c->question, 'answer' => $c->answer,
            'distractors' => json_decode($c->distractors, true), 'items' => json_decode((string) $c->items, true)]))->toBe([]);
    }
    $tl = $q->map(fn ($c) => $c->type === 'order' ? ['question_id' => $c->id, 'order' => json_decode($c->items, true)] : ['question_id' => $c->id, 'choice' => $c->answer])->all();
    $this->postJson("/api/v1/doc/{$bai}/tra-loi", ['answers' => $tl])->assertOk()->assertJsonPath('data.correct', 4);
});
