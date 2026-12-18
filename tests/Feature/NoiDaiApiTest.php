<?php

use App\Http\Middleware\KhachXemThu;
use App\Support\Ai\BoNoi\LoiBoNoi;
use App\Support\PhatAm\CaiDatPhatAm;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

// Đức–Anh đợt 6 (docs/viec-de-en-dot-6.md mục 3.3): bài nói dài: bản chép lời và số giây, AI giả chấm theo bảng tiêu chí
// (9 mọi tiêu chí → 92, có "deshalb" → 100), cắt 3.000 ký tự, số từ tối thiểu, lỗi. Dữ liệu tự viết.

beforeEach(function () {
    $this->seed();
    batAi();
    $this->u = nguoiHocAi();
    $this->actingAs($this->u);
    $this->bang = DB::table('rubrics')->insertGetId(['code' => 'LONG-A1', 'skill' => 'speak', 'certificate' => 'Practice', 'max_points' => 100,
        'criteria' => json_encode([['code' => 'task', 'name' => 'Task | fulfilment', 'max' => 35, 'desc' => 'Cover cues.'], ['code' => 'vocabulary', 'name' => 'Vocabulary', 'max' => 25, 'desc' => ''],
            ['code' => 'grammar', 'name' => 'Grammar', 'max' => 25, 'desc' => ''], ['code' => 'coherence', 'name' => 'Coherence', 'max' => 15, 'desc' => '']]),
        'created_at' => time()]);
    $this->bo = DB::table('speaking_sets')->insertGetId(['code' => 'set-a1', 'title' => 'Alltag', 'certificate' => 'Goethe A1', 'level' => 1, 'status' => 'published', 'created_at' => time()]);
    $this->de = taoDeNoi(['title' => 'Mein Tag', 'prompt' => 'Erzählen Sie.', 'kind' => 'long', 'min_seconds' => 20, 'long_seconds' => 45, 'min_words' => 12,
        'sample' => 'Ich stehe auf.', 'rubric_id' => $this->bang, 'set_id' => $this->bo, 'sort' => 1001]);
});

const CHEP_DAI = 'Ich stehe um sieben Uhr auf und trinke Kaffee. Dann fahre ich mit dem Bus zur Arbeit.';

function nopDai(int $de, string $chep = CHEP_DAI, int $giay = 30): TestResponse
{
    return test()->postJson("/api/v1/noi/{$de}/nop/dai", ['transcript' => $chep, 'seconds' => $giay]);
}

it('danh sách và chi tiết đề dài: kind, giây, bảng tiêu chí, bài mẫu, bộ đề', function () {
    $ds = collect($this->getJson('/api/v1/noi')->json('data'))->keyBy('id');
    expect($ds[$this->de])->toMatchArray(['kind' => 'long', 'seconds' => [20, 45]]);

    $this->getJson("/api/v1/noi/{$this->de}")->assertOk()->assertJsonPath('kind', null)->assertJsonPath('data.kind', 'long')
        ->assertJsonPath('data.min_words', 12)->assertJsonPath('data.long_seconds', 45)->assertJsonPath('data.sample', 'Ich stehe auf.')
        ->assertJsonPath('data.criteria.0', ['code' => 'task', 'name' => 'Task | fulfilment', 'max' => 35, 'desc' => 'Cover cues.'])
        ->assertJsonPath('data.set', ['code' => 'set-a1', 'title' => 'Alltag']);
});

it('nộp: 201, 92 điểm, bảng bốn tiêu chí, AI nhận đúng đề (tối đa 10, tên bỏ "|"), lượt hiện ở chi tiết', function () {
    $r = nopDai($this->de)->assertCreated();
    expect($r->json('data.scores.overall'))->toBe(92)->and($r->json('data.kind'))->toBe('long')
        ->and(array_column($r->json('data.criteria'), 'score'))->toBe([32, 23, 23, 14])
        ->and($r->json('data.seconds'))->toBe(30)->and($r->json('data.cut'))->toBeFalse()->and($r->json('data.provider'))->toBe('browser')
        ->and($r->json('data.transcript'))->toBe(CHEP_DAI)->and($r->json('data.summary'))->not->toBe('');
    $ts = aiGia()->daNhan[0]->thamSo;
    expect($ts['criteria'])->toContain('task | Task fulfilment | tối đa 10 | Cover cues.')
        ->and($ts['task'])->toStartWith('Mündliche Aufgabe.')->and($ts['task'])->toContain('Thema: Mein Tag. Erzählen Sie.')
        ->and(DB::table('speaking_attempts')->first(['overall_score', 'vocab_score', 'grammar_score', 'audio_ms', 'pron_score']))
        ->toEqual((object) ['overall_score' => 92, 'vocab_score' => 90, 'grammar_score' => 90, 'audio_ms' => 30000, 'pron_score' => null]);

    nopDai($this->de, CHEP_DAI.' Deshalb komme ich spät nach Hause.')->assertCreated()->assertJsonPath('data.scores.overall', 100)->assertJsonPath('data.attempt', 2);
    $this->getJson("/api/v1/noi/{$this->de}")->assertJsonPath('data.latest.scores.overall', 100)->assertJsonCount(2, 'data.submissions');
});

it('bản chép quá 3.000 ký tự thì cắt, cut true; dưới số từ tối thiểu thì 422 noi_ngan, không gọi AI', function () {
    nopDai($this->de, str_repeat('Ich spreche sehr gern Deutsch. ', 150))->assertCreated()->assertJsonPath('data.cut', true);
    expect(mb_strlen(aiGia()->daNhan[0]->thamSo['text']))->toBeLessThanOrEqual(3000);

    aiGia()->daNhan = [];
    nopDai($this->de, 'Ich stehe um sieben Uhr auf.')->assertStatus(422)->assertJsonPath('code', 'noi_ngan')
        ->assertJsonPath('message', 'Bản chép lời cần ít nhất 12 từ. Hãy nói thêm rồi nộp lại.');
    expect(aiGia()->daNhan)->toBe([]);
});

it('lỗi: thiếu giây 422, sai kiểu đề 404 cả hai chiều, chế độ tắt 503, AI hỏng 502, hết lượt 429, khách 403', function () {
    $this->postJson("/api/v1/noi/{$this->de}/nop/dai", ['transcript' => CHEP_DAI])->assertUnprocessable()->assertJsonValidationErrors('seconds');
    $this->postJson("/api/v1/noi/{$this->de}/nop/dai", ['transcript' => CHEP_DAI, 'seconds' => 10801])->assertUnprocessable();
    $this->postJson("/api/v1/noi/{$this->de}/nop", ['audio' => wav64()])->assertNotFound();
    $this->postJson("/api/v1/noi/{$this->de}/nop/du-phong", ['heard' => CHEP_DAI])->assertNotFound();
    nopDai(taoDeNoi())->assertNotFound();

    CaiDatPhatAm::luu(['provider' => 'off'], null);
    nopDai($this->de)->assertStatus(503)->assertJsonPath('code', 'phat_am_tam_tat');
    CaiDatPhatAm::luu(['provider' => 'browser'], null);
    nopDai($this->de)->assertCreated();

    aiGia()->kich(['{hỏng']);
    nopDai($this->de)->assertStatus(502)->assertJsonPath('code', 'ai_tra_loi_hong');
    aiGia()->kich([new LoiBoNoi(LoiBoNoi::CAU_HINH, 'x')]);
    nopDai($this->de)->assertStatus(503);

    datGoiMo(false);
    nopDai($this->de)->assertStatus(429)->assertJsonPath('code', 'noi_het_luot');

    $this->actingAs(KhachXemThu::khach());
    nopDai($this->de)->assertForbidden();
});

it('đề không có bảng tiêu chí: 502, không gọi AI', function () {
    DB::table('speaking_tasks')->where('id', $this->de)->update(['rubric_id' => null]);
    nopDai($this->de)->assertStatus(502)->assertJsonPath('code', 'ai_tra_loi_hong');
    expect(aiGia()->daNhan)->toBe([]);
});
