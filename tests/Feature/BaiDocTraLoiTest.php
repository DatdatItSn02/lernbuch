<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Illuminate\Support\Facades\DB;

// G5 tuần 5, mục tự kiểm 3, 4: máy chủ chấm câu hỏi đọc hiểu; đánh dấu đã đọc.

beforeEach(function () {
    $this->seed();
    $this->actingAs($this->u = User::factory()->create());
    $this->bai = taoBaiDoc();
    $this->q1 = taoCauHoiDoc($this->bai, ['sort' => 1, 'question' => 'Was findet Anna nicht?', 'answer' => 'die Milch', 'distractors' => json_encode(['das Brot', 'die Äpfel'])]);
    $this->q2 = taoCauHoiDoc($this->bai, ['sort' => 2, 'question' => 'Wie bezahlt Anna?', 'answer' => 'mit Karte', 'distractors' => json_encode(['bar', 'gar nicht']), 'evidence' => null]);
});

function tienDoDoc(int $u, int $bai): ?stdClass
{
    return DB::table('reading_progress')->where('user_id', $u)->where('text_id', $bai)->first();
}

it('chấm: đúng hết, sai một câu; lần sau đè lần trước; nộp xong thì đã đọc', function () {
    $r = $this->postJson("/api/v1/doc/{$this->bai}/tra-loi", ['answers' => [
        ['question_id' => $this->q2, 'choice' => 'mit Karte'], ['question_id' => $this->q1, 'choice' => 'die Milch'],
    ]])->assertOk();
    expect($r->json('data'))->toBe(['correct' => 2, 'total' => 2, 'saved' => true, 'results' => [
        ['question_id' => $this->q1, 'correct' => true, 'answer' => 'die Milch', 'evidence' => 'Die Milch findet Anna nicht.'],
        ['question_id' => $this->q2, 'correct' => true, 'answer' => 'mit Karte', 'evidence' => null],
    ]]);
    $td = tienDoDoc($this->u->id, $this->bai);
    expect([(int) $td->quiz_correct, (int) $td->quiz_total])->toBe([2, 2])->and($td->read_at)->not->toBeNull();
    $docLuc = (int) $td->read_at;

    $this->travel(5)->minutes();
    $this->postJson("/api/v1/doc/{$this->bai}/tra-loi", ['answers' => [
        ['question_id' => $this->q1, 'choice' => 'das Brot'], ['question_id' => $this->q2, 'choice' => 'mit Karte'],
    ]])->assertOk()->assertJsonPath('data.correct', 1)->assertJsonPath('data.results.0.correct', false);
    $td = tienDoDoc($this->u->id, $this->bai);
    expect([(int) $td->quiz_correct, (int) $td->quiz_total, (int) $td->read_at])->toBe([1, 2, $docLuc]);
    $this->getJson('/api/v1/doc')->assertJsonPath('data.0.quiz', ['correct' => 1, 'total' => 2])->assertJsonPath('data.0.read', true);
});

it('nộp sai dạng đều 422 ở answers và không ghi gì', function (Closure $than) {
    $this->postJson("/api/v1/doc/{$this->bai}/tra-loi", $than($this->q1, $this->q2))->assertUnprocessable()->assertJsonValidationErrors(['answers']);
    expect(DB::table('reading_progress')->count())->toBe(0);
})->with([
    'thiếu câu' => fn () => fn ($a, $b) => ['answers' => [['question_id' => $a, 'choice' => 'die Milch']]],
    'thừa câu' => fn () => fn ($a, $b) => ['answers' => [['question_id' => $a, 'choice' => 'die Milch'], ['question_id' => $b, 'choice' => 'bar'], ['question_id' => 999999, 'choice' => 'x']]],
    'lặp câu' => fn () => fn ($a, $b) => ['answers' => [['question_id' => $a, 'choice' => 'die Milch'], ['question_id' => $a, 'choice' => 'das Brot']]],
    'mã câu của bài khác' => fn () => fn ($a, $b) => ['answers' => [['question_id' => $a, 'choice' => 'die Milch'], ['question_id' => taoCauHoiDoc(taoBaiDoc()), 'choice' => 'die Milch']]],
    'choice lạ' => fn () => fn ($a, $b) => ['answers' => [['question_id' => $a, 'choice' => 'die Milch'], ['question_id' => $b, 'choice' => 'mit Bargeld']]],
    'choice không phải chuỗi' => fn () => fn ($a, $b) => ['answers' => [['question_id' => $a, 'choice' => 1], ['question_id' => $b, 'choice' => 'bar']]],
    'mã câu là chuỗi' => fn () => fn ($a, $b) => ['answers' => [['question_id' => (string) $a, 'choice' => 'die Milch'], ['question_id' => $b, 'choice' => 'bar']]],
    'không phải danh sách' => fn () => fn ($a, $b) => ['answers' => ['x' => ['question_id' => $a, 'choice' => 'die Milch']]],
    'trống' => fn () => fn ($a, $b) => ['answers' => []],
]);

it('bài không có câu hỏi (kể cả chỉ có câu nháp) 422', function () {
    $khong = taoBaiDoc();
    $nhap = taoCauHoiDoc($khong, ['status' => 'draft']);
    $this->postJson("/api/v1/doc/{$khong}/tra-loi", ['answers' => [['question_id' => $nhap, 'choice' => 'die Milch']]])->assertUnprocessable()->assertJsonValidationErrors(['answers']);
});

it('khách xem thử được chấm, saved false, không ghi; đánh dấu đã đọc của khách không ghi', function () {
    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    $this->postJson("/api/v1/doc/{$this->bai}/tra-loi", ['answers' => [
        ['question_id' => $this->q1, 'choice' => 'die Milch'], ['question_id' => $this->q2, 'choice' => 'bar'],
    ]])->assertOk()->assertJsonPath('data.saved', false)->assertJsonPath('data.correct', 1);
    $this->putJson("/api/v1/doc/{$this->bai}/da-doc", ['read' => true])->assertOk()->assertJsonPath('data.read', false);
    expect(DB::table('reading_progress')->count())->toBe(0);
});

it('bài bị ẩn giữa chừng: lần nộp kế tiếp 404', function () {
    $this->getJson("/api/v1/doc/{$this->bai}")->assertOk();
    DB::table('reading_texts')->where('id', $this->bai)->update(['status' => 'archived']);
    $this->postJson("/api/v1/doc/{$this->bai}/tra-loi", ['answers' => [['question_id' => $this->q1, 'choice' => 'die Milch'], ['question_id' => $this->q2, 'choice' => 'bar']]])->assertNotFound();
});

it('đã đọc: đặt, đặt lại không đổi read_at, bỏ thì giữ điểm; thiếu read 422', function () {
    $this->putJson("/api/v1/doc/{$this->bai}/da-doc", ['read' => true])->assertOk()->assertJsonPath('data.read', true);
    $luc = (int) tienDoDoc($this->u->id, $this->bai)->read_at;
    $this->travel(3)->minutes();
    $this->putJson("/api/v1/doc/{$this->bai}/da-doc", ['read' => true])->assertOk();
    expect((int) tienDoDoc($this->u->id, $this->bai)->read_at)->toBe($luc);

    DB::table('reading_progress')->update(['quiz_correct' => 1, 'quiz_total' => 2]);
    $this->putJson("/api/v1/doc/{$this->bai}/da-doc", ['read' => false])->assertOk()->assertJsonPath('data.read', false);
    $td = tienDoDoc($this->u->id, $this->bai);
    expect($td->read_at)->toBeNull()->and((int) $td->quiz_correct)->toBe(1);
    $this->getJson("/api/v1/doc/{$this->bai}")->assertJsonPath('data.read', false)->assertJsonPath('data.quiz', ['correct' => 1, 'total' => 2]);

    $this->putJson("/api/v1/doc/{$this->bai}/da-doc", [])->assertUnprocessable()->assertJsonValidationErrors(['read']);
});
