<?php

use App\Models\User;
use App\Support\Doc\BaiDoc;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 4 (docs/viec-de-en-dot-4.md mục 3): dạng câu match, open, câu từ vựng, ghi chú câu "nicht", câu chứng minh từng
// mục, bảng từ của bài; câu mở không chấm; nộp tới 40 câu. Bài và câu tự viết.

const GHEP_DUNG = [['Anna', 'kauft Brot'], ['Die Verkäuferin', 'hilft'], ['Die Kasse', 'nimmt Karte']];

beforeEach(function () {
    $this->seed();
    $this->actingAs(User::factory()->create());
    $this->bai = taoBaiDoc(['code' => 'lesen-t-01', 'objective' => 'Understand a shopping trip.', 'minutes' => 30,
        'glossary' => json_encode([['de' => 'die Kasse', 'en' => 'checkout', 'focus' => true], ['de' => 'frisch', 'en' => 'fresh', 'def' => 'neu gemacht']])]);
    $this->t = taoCauHoiDoc($this->bai, ['sort' => 1, 'type' => 'tfn', 'question' => 'Anna hat einen Hund.', 'answer' => 'nicht', 'distractors' => '[]',
        'evidence' => null, 'extra' => json_encode(['note' => 'The text does not mention pets.'])]);
    $this->m = taoCauHoiDoc($this->bai, ['sort' => 2, 'type' => 'match', 'question' => 'Ordnen Sie zu.', 'answer' => '', 'distractors' => '[]', 'evidence' => null,
        'extra' => json_encode(['pairs' => GHEP_DUNG, 'ev' => ['Sie braucht Brot', 'Sie fragt eine Verkäuferin.', null]])]);
    $this->g = taoCauHoiDoc($this->bai, ['sort' => 3, 'type' => 'gap', 'question' => 'Anna kauft ___ Äpfel.', 'answer' => 'sechs', 'distractors' => '[]',
        'items' => json_encode(['6', 'a', 'b', 'c', 'd'])]);
    $this->v = taoCauHoiDoc($this->bai, ['sort' => 101, 'kind' => 'vocab', 'question' => 'die Kasse', 'answer' => 'checkout',
        'distractors' => json_encode(['bakery', 'car', 'garden']), 'evidence' => null, 'extra' => json_encode(['opt_lang' => 'en'])]);
    $this->o = taoCauHoiDoc($this->bai, ['sort' => 4, 'type' => 'open', 'question' => 'Was kaufen Sie gern?', 'answer' => '', 'distractors' => '[]', 'evidence' => null,
        'extra' => json_encode(['sample_de' => 'Ich kaufe gern Obst.', 'sample_en' => 'I like buying fruit.', 'criteria' => ['Antwort', 'Grund']])]);
});

function traLoiLw(object $t, array $doi = []): array
{
    return array_values(array_replace([
        $t->t => ['question_id' => $t->t, 'choice' => 'nicht'],
        $t->m => ['question_id' => $t->m, 'pairs' => array_column(GHEP_DUNG, 1)],
        $t->g => ['question_id' => $t->g, 'choice' => 'sechs'],
        $t->v => ['question_id' => $t->v, 'choice' => 'checkout'],
    ], $doi));
}

it('GET: mục tiêu, thời lượng, bảng từ; match có left và options là hoán vị, không lộ cặp; open có mẫu; câu từ có opt_lang', function () {
    $d = $this->getJson("/api/v1/doc/{$this->bai}")->assertOk()->json('data');
    $q = collect($d['questions'])->keyBy('id');

    expect($d)->toMatchArray(['objective' => 'Understand a shopping trip.', 'minutes' => 30])
        ->and($d['glossary'][0])->toBe(['de' => 'die Kasse', 'en' => 'checkout', 'focus' => true])
        ->and($q[$this->m])->toMatchArray(['type' => 'match', 'left' => ['Anna', 'Die Verkäuferin', 'Die Kasse']])
        ->and($q[$this->m]['options'])->not->toBe(array_column(GHEP_DUNG, 1))
        ->and(collect($q[$this->m]['options'])->sort()->values()->all())->toBe(collect(array_column(GHEP_DUNG, 1))->sort()->values()->all())
        ->and($q[$this->m])->not->toHaveKey('pairs')
        ->and($q[$this->o])->toMatchArray(['type' => 'open', 'options' => [], 'sample' => ['de' => 'Ich kaufe gern Obst.', 'en' => 'I like buying fruit.'], 'criteria' => ['Antwort', 'Grund']])
        ->and($q[$this->v])->toMatchArray(['kind' => 'vocab', 'opt_lang' => 'en'])
        ->and($q[$this->v]['options'])->toHaveCount(4);
});

it('bài cũ không có objective, minutes, glossary; danh sách không đếm câu mở', function () {
    $cu = taoBaiDoc(['title' => 'Alt']);
    taoCauHoiDoc($cu);
    expect($this->getJson("/api/v1/doc/{$cu}")->json('data'))->not->toHaveKeys(['objective', 'minutes', 'glossary']);

    $ds = collect($this->getJson('/api/v1/doc')->assertOk()->json('data'))->keyBy('id');
    expect($ds[$this->bai]['questions'])->toBe(4);
});

it('chấm: đúng hết 4/4 (câu mở không gửi, không tính); kết quả có note, evidences, pairs', function () {
    $r = $this->postJson("/api/v1/doc/{$this->bai}/tra-loi", ['answers' => traLoiLw($this)])->assertOk();
    $kq = collect($r->json('data.results'))->keyBy('question_id');

    expect($r->json('data'))->toMatchArray(['correct' => 4, 'total' => 4])
        ->and($kq[$this->t]['note'])->toBe('The text does not mention pets.')
        ->and($kq[$this->m])->toMatchArray(['correct' => true, 'type' => 'match', 'pairs' => GHEP_DUNG, 'evidences' => ['Sie braucht Brot', 'Sie fragt eine Verkäuferin.', null]])
        ->and($kq)->not->toHaveKey($this->o);
    expect(DB::table('reading_progress')->value('quiz_total'))->toBe(4);
});

it('chấm match sai một cặp; điền từ nhận đáp án khác thứ năm, ngoặc kép bao ngoài và dấu chấm cuối', function () {
    $sai = ['kauft Brot', 'nimmt Karte', 'hilft'];
    $r = $this->postJson("/api/v1/doc/{$this->bai}/tra-loi", ['answers' => traLoiLw($this, [$this->m => ['question_id' => $this->m, 'pairs' => $sai]])])->assertOk();
    expect($r->json('data.correct'))->toBe(3);

    foreach (['d', '„Sechs“.', ' 6! '] as $chu) {
        $r = $this->postJson("/api/v1/doc/{$this->bai}/tra-loi", ['answers' => traLoiLw($this, [$this->g => ['question_id' => $this->g, 'choice' => $chu]])])->assertOk();
        expect($r->json('data.correct'))->toBe(4, $chu);
    }

    expect(BaiDoc::chuanGap('"Haus."'))->toBe('haus')->and(BaiDoc::chuanGap('Straße'))->toBe('straße');
});

it('lỗi: match thiếu vế, vế lạ, gửi choice cho match, gửi trả lời cho câu mở, thiếu câu đóng: 422, không ghi gì', function (callable $doi) {
    $this->postJson("/api/v1/doc/{$this->bai}/tra-loi", ['answers' => $doi($this)])->assertUnprocessable();
    expect(DB::table('reading_progress')->count())->toBe(0);
})->with([
    'thiếu vế' => [fn ($t) => traLoiLw($t, [$t->m => ['question_id' => $t->m, 'pairs' => ['kauft Brot', 'hilft']]])],
    'vế lạ' => [fn ($t) => traLoiLw($t, [$t->m => ['question_id' => $t->m, 'pairs' => ['kauft Brot', 'hilft', 'schläft']]])],
    'vế trùng' => [fn ($t) => traLoiLw($t, [$t->m => ['question_id' => $t->m, 'pairs' => ['kauft Brot', 'hilft', 'hilft']]])],
    'choice cho match' => [fn ($t) => traLoiLw($t, [$t->m => ['question_id' => $t->m, 'choice' => 'hilft']])],
    'pairs cho tfn' => [fn ($t) => traLoiLw($t, [$t->t => ['question_id' => $t->t, 'pairs' => ['nicht']]])],
    'trả lời câu mở' => [fn ($t) => [...traLoiLw($t), ['question_id' => $t->o, 'choice' => 'Ich kaufe Brot.']]],
    'thiếu câu từ' => [fn ($t) => array_values(array_filter(traLoiLw($t), fn ($a) => $a['question_id'] !== $t->v))],
]);

it('bài chỉ có câu mở: như bài không có câu hỏi (422)', function () {
    $b = taoBaiDoc(['title' => 'Nur offen']);
    $o = taoCauHoiDoc($b, ['type' => 'open', 'answer' => '', 'distractors' => '[]', 'extra' => json_encode(['sample_de' => 'X'])]);
    $this->postJson("/api/v1/doc/{$b}/tra-loi", ['answers' => [['question_id' => $o, 'choice' => 'x']]])->assertUnprocessable();
});

it('nộp tới 40 câu một lần: 33 câu được, 41 câu thì 422', function () {
    $b = taoBaiDoc(['title' => 'Lang']);
    $ids = [];

    for ($i = 1; $i <= 33; $i++) {
        $ids[] = taoCauHoiDoc($b, ['sort' => $i, 'type' => 'tfn', 'answer' => 'richtig', 'distractors' => '[]']);
    }

    $tl = array_map(fn ($id) => ['question_id' => $id, 'choice' => 'richtig'], $ids);
    $this->postJson("/api/v1/doc/{$b}/tra-loi", ['answers' => $tl])->assertOk()->assertJsonPath('data.correct', 33);

    $nhieu = array_map(fn ($i) => ['question_id' => $i, 'choice' => 'richtig'], range(1, 41));
    $this->postJson("/api/v1/doc/{$b}/tra-loi", ['answers' => $nhieu])->assertUnprocessable()->assertJsonValidationErrors('answers');
});

it('câu sắp xếp 8 mục chấm được', function () {
    $tam = ['A eins.', 'B zwei.', 'C drei.', 'D vier.', 'E fünf.', 'F sechs.', 'G sieben.', 'H acht.'];
    $b = taoBaiDoc(['title' => 'Acht']);
    $o = taoCauHoiDoc($b, ['type' => 'order', 'answer' => '', 'distractors' => '[]', 'items' => json_encode($tam)]);
    $this->postJson("/api/v1/doc/{$b}/tra-loi", ['answers' => [['question_id' => $o, 'order' => $tam]]])->assertOk()->assertJsonPath('data.correct', 1);
});
