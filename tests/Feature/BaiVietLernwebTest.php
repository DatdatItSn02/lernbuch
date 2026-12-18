<?php

use App\Http\Middleware\KhachXemThu;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 5 (docs/viec-de-en-dot-5.md B2): đề viết theo bảng tiêu chí (AI giả chọn bậc, máy chủ tính điểm có nửa điểm, hệ số,
// luật 0 điểm, số từ tối thiểu, per_point), đề điền biểu mẫu và đề viết lại câu chấm không cần AI. Bài và bảng tự viết.

beforeEach(function () {
    $this->seed();
    batAi();
    $this->u = nguoiHocAi();
    $this->actingAs($this->u);
});

/** @return list<array<string, mixed>> năm mức A đến E, tối đa $max */
function mucViet(float $max): array
{
    return array_map(fn ($b, $p) => ['band' => $b, 'points' => $p, 'desc' => "Stufe {$b}"], ['A', 'B', 'C', 'D', 'E'], [$max, $max * 0.75, $max / 2, $max / 4, 0]);
}

/** @param  array<string, mixed>  $doi */
function taoBang(string $ma, array $tieuChi, int $max, array $doi = []): int
{
    return (int) DB::table('rubrics')->insertGetId([
        'code' => $ma, 'skill' => 'write', 'certificate' => 'Zertifikat Test', 'part' => 1, 'criteria' => json_encode($tieuChi, JSON_UNESCAPED_UNICODE),
        'max_points' => $max, 'multiplier' => 1, 'created_at' => time(), 'updated_at' => time(), ...$doi,
    ]);
}

function baTieuChi(): array
{
    return [['code' => 'fulfillment', 'name' => 'Erfüllung', 'levels' => mucViet(10)], ['code' => 'coherence', 'name' => 'Kohärenz', 'levels' => mucViet(10)],
        ['code' => 'vocabulary', 'name' => 'Wortschatz', 'levels' => mucViet(10)]];
}

it('đề có bảng: GET có tiêu chí của bảng và rubric; AI giả bậc N − 1 → mức B, điểm lẻ, score làm tròn, score_exact đúng', function () {
    $bang = taoBang('T-B1', baTieuChi(), 30, ['zero_rule' => json_encode(['criterion_id' => 'fulfillment', 'band' => 'E', 'task_points' => 0])]);
    $de = taoDeViet(['rubric_id' => $bang, 'max_words' => 120]);

    $g = $this->getJson("/api/v1/viet/{$de}")->assertOk();
    expect($g->json('data'))->toMatchArray(['kind' => 'free', 'max' => 30, 'max_words' => 120, 'rubric' => ['code' => 'T-B1', 'certificate' => 'Zertifikat Test', 'part' => 1]])
        ->and(array_column($g->json('data.criteria'), 'max'))->toBe([10, 10, 10]);

    $r = $this->postJson("/api/v1/viet/{$de}/nop", ['text' => BAI_VIET_MAU])->assertCreated();
    expect($r->json('data.score'))->toBe(22.5)->and($r->json('data.max'))->toBe(30)->and($r->json('data.zero'))->toBeFalse()
        ->and($r->json('data.criteria.0'))->toMatchArray(['code' => 'fulfillment', 'band' => 'B', 'score' => 7.5, 'max' => 10]);
    $dong = DB::table('writing_submissions')->latest('id')->first();
    expect((int) $dong->score)->toBe(23)->and((float) $dong->score_exact)->toBe(22.5);
    expect(aiGia()->daNhan[0]->thamSo['criteria'])->toContain('fulfillment | Erfüllung | tối đa 4 | 4 = Stufe A; 3 = Stufe B');

    $r = $this->postJson("/api/v1/viet/{$de}/nop", ['text' => BAI_VIET_MAU.' Deshalb komme ich.'])->assertCreated();
    expect($r->json('data.score'))->toBe(30);
    expect($this->getJson('/api/v1/viet')->json('data.0.last'))->toBe(['score' => 30, 'max' => 30]);
});

it('bài ngắn hơn min_words của bảng: 0 điểm và zero', function () {
    $bang = taoBang('T-B1', baTieuChi(), 30, ['zero_rule' => json_encode(['criterion_id' => 'fulfillment', 'band' => 'E', 'task_points' => 0]),
        'rules' => json_encode(['min_words' => 20])]);
    $de = taoDeViet(['rubric_id' => $bang]);

    $r = $this->postJson("/api/v1/viet/{$de}/nop", ['text' => BAI_VIET_MAU])->assertCreated();
    expect($r->json('data.score'))->toBe(0)->and($r->json('data.zero'))->toBeTrue()->and($r->json('data.criteria.0.band'))->toBe('E');
});

it('bảng có hệ số; tiêu chí per_point nhân theo ý của đề', function () {
    $hs = taoBang('T-C2', [['code' => 'fulfillment', 'name' => 'Erfüllung', 'levels' => mucViet(4)]], 16, ['multiplier' => 4]);
    $r = $this->postJson('/api/v1/viet/'.taoDeViet(['rubric_id' => $hs, 'title' => 'C2']).'/nop', ['text' => BAI_VIET_MAU])->assertCreated();
    expect($r->json('data'))->toMatchArray(['score' => 12, 'max' => 16])->and($r->json('data.criteria.0'))->toMatchArray(['score' => 12, 'max' => 16]);

    $ba = [['band' => 'A', 'points' => 3, 'desc' => ''], ['band' => 'B', 'points' => 1.5, 'desc' => ''], ['band' => 'C', 'points' => 0, 'desc' => '']];
    $mot = [['band' => 'A', 'points' => 1, 'desc' => ''], ['band' => 'B', 'points' => 0.5, 'desc' => ''], ['band' => 'C', 'points' => 0, 'desc' => '']];
    $pp = taoBang('T-A1', [['code' => 'content_point', 'name' => 'Inhalt', 'per_point' => true, 'levels' => $ba], ['code' => 'communication', 'name' => 'Kommunikation', 'levels' => $mot]], 7);
    $de = taoDeViet(['rubric_id' => $pp, 'title' => 'A1']);
    expect(array_column($this->getJson("/api/v1/viet/{$de}")->json('data.criteria'), 'name'))->toBe(['Warum schreiben Sie?', 'Wann ist die Party?', 'Kommunikation']);
    $r = $this->postJson("/api/v1/viet/{$de}/nop", ['text' => BAI_VIET_MAU])->assertCreated();
    expect($r->json('data.score'))->toBe(3.5)->and(array_column($r->json('data.criteria'), 'code'))->toBe(['content_point_1', 'content_point_2', 'communication']);
});

it('đề biểu mẫu: GET không lộ khoá; chấm theo ô, không gọi AI, không tốn lượt; khách bị chặn; thân sai dạng 422', function () {
    $o = [['id' => '1', 'label' => 'Vorname', 'key' => 'Anna'], ['id' => '2', 'label' => 'Geburtsdatum', 'key' => '5.3.2027'],
        ['id' => '3', 'label' => 'Telefonnummer', 'key' => '030 12345']];
    $de = taoDeViet(['kind' => 'form', 'items' => json_encode($o), 'title' => 'Formular']);

    $g = $this->getJson("/api/v1/viet/{$de}")->assertOk();
    expect($g->json('data.kind'))->toBe('form')->and($g->json('data.items'))->toBe([['id' => '1', 'label' => 'Vorname'], ['id' => '2', 'label' => 'Geburtsdatum'], ['id' => '3', 'label' => 'Telefonnummer']]);

    $aiTruoc = DB::table('ai_requests')->count();
    $r = $this->postJson("/api/v1/viet/{$de}/nop", ['fields' => ['1' => 'anna', '2' => '05.03.2027', '3' => '+49 30 12345']])->assertCreated();
    expect($r->json('data'))->toMatchArray(['score' => 3, 'max' => 3])->and(array_column($r->json('data.fields'), 'correct'))->toBe([true, true, true])
        ->and($r->json('quota.used'))->toBe(0)->and(DB::table('ai_requests')->count())->toBe($aiTruoc);

    $r = $this->postJson("/api/v1/viet/{$de}/nop", ['fields' => ['1' => 'Anne', '2' => '5.3.2027']])->assertCreated();
    expect($r->json('data.score'))->toBe(1)->and($r->json('data.fields.0'))->toMatchArray(['correct' => false, 'key' => 'Anna']);

    $this->postJson("/api/v1/viet/{$de}/nop", ['text' => 'Anna Anna Anna'])->assertUnprocessable()->assertJsonValidationErrors('fields');
    $this->actingAs(KhachXemThu::khach());
    $this->postJson("/api/v1/viet/{$de}/nop", ['fields' => ['1' => 'Anna']])->assertForbidden();
});

it('đề viết lại: đủ điểm; thiếu từ khoá thì câu đó 0; thiếu một câu 422', function () {
    $c = fn (string $id, string $kw) => ['id' => $id, 'sentence' => "Satz {$id}.", 'keyword' => $kw, 'sample' => "Muster mit {$kw}.",
        'checks' => [['id' => 'meaning', 'desc' => 'same meaning'], ['id' => 'form', 'desc' => 'correct form']]];
    $de = taoDeViet(['kind' => 'rewrite', 'items' => json_encode([$c('1', 'Verspätung'), $c('2', 'Hilfe')]), 'title' => 'Umformung']);

    expect($this->getJson("/api/v1/viet/{$de}")->json('data.items.0'))->toMatchArray(['keyword' => 'Verspätung', 'sample' => 'Muster mit Verspätung.']);

    $r = $this->postJson("/api/v1/viet/{$de}/nop", ['items' => [
        ['id' => '1', 'answer' => 'Er kam mit Verspätung.', 'checks' => ['meaning', 'form']],
        ['id' => '2', 'answer' => 'Sie half mir.', 'checks' => ['meaning', 'form']],
    ]])->assertCreated();
    expect($r->json('data'))->toMatchArray(['score' => 2, 'max' => 4])->and($r->json('data.items.1'))->toMatchArray(['keyword_ok' => false, 'score' => 0]);

    $this->postJson("/api/v1/viet/{$de}/nop", ['items' => [['id' => '1', 'answer' => 'Mit Verspätung.', 'checks' => []]]])
        ->assertUnprocessable()->assertJsonValidationErrors('items');
});

it('Đức–Anh đợt 8: bảng có thang mức thì rubric có thresholds xếp min giảm dần, tên bỏ "_"; bảng khác không có khoá này', function () {
    $bang = taoBang('T-DTZ', baTieuChi(), 30, ['rules' => json_encode(['thresholds' => ['B1' => [15, 20], 'A2' => [7, 14], 'below_A2' => [0, 6], 'hong' => [1]]])]);
    $de = taoDeViet(['rubric_id' => $bang]);
    $this->getJson("/api/v1/viet/{$de}")->assertOk()->assertJsonPath('data.rubric.thresholds', [
        ['label' => 'B1', 'min' => 15, 'max' => 20], ['label' => 'A2', 'min' => 7, 'max' => 14], ['label' => 'below A2', 'min' => 0, 'max' => 6],
    ]);

    $khac = taoDeViet(['rubric_id' => taoBang('T-X', baTieuChi(), 30)]);
    expect($this->getJson("/api/v1/viet/{$khac}")->json('data.rubric'))->not->toHaveKey('thresholds');
});
