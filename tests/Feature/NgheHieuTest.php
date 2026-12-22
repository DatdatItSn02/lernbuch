<?php

use App\Filament\Resources\BaiNghes\Pages\EditBaiNghe;
use App\Filament\Resources\BaiNghes\RelationManagers\CauHoiNgheRelationManager;
use App\Http\Middleware\KhachXemThu;
use App\Models\ListeningClip;
use App\Models\ListeningQuestion;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// G5 tuần 8, mục tự kiểm 1, 2: câu hỏi nghe hiểu (API chấm không lưu, bảng con ở quản trị).

beforeEach(function () {
    $this->seed();
    $this->actingAs($this->u = User::factory()->create());
    $this->bai = taoBaiNghe();
    $this->q1 = taoCauHoiNghe($this->bai, ['sort' => 1]);
    $this->q2 = taoCauHoiNghe($this->bai, ['sort' => 2, 'kind' => 'main', 'question' => 'Welche Tageszeit ist es?', 'answer' => 'Morgen',
        'distractors' => json_encode(['Abend', 'Nacht']), 'evidence' => null]);
});

function demBangNgheHieu(): array
{
    return [
        DB::table('listening_progress')->count(), DB::table('reading_progress')->count(), DB::table('exam_part_results')->count(),
        DB::table('ai_requests')->count(),
    ];
}

it('chi tiết bài thư viện có câu hỏi đã xuất bản, không lộ đáp án; danh sách có số câu khi lớn hơn 0', function () {
    taoCauHoiNghe($this->bai, ['status' => 'draft', 'question' => 'Nháp?']);
    taoCauHoiNghe($this->bai, ['deleted_at' => time(), 'question' => 'Đã xoá?']);
    $khong = taoBaiNghe(['title' => 'Ohne Fragen']);

    $r = $this->getJson("/api/v1/nghe/{$this->bai}")->assertOk();
    expect(array_column($r->json('data.questions'), 'id'))->toBe([$this->q1, $this->q2])
        ->and($r->json('data.questions.0'))->toHaveKeys(['id', 'kind', 'question', 'options'])
        ->and($r->json('data.questions.0'))->not->toHaveKeys(['answer', 'evidence', 'distractors'])
        ->and($r->json('data.questions.0.options'))->toEqualCanonicalizing(['einen Kaffee', 'einen Tee', 'ein Wasser']);
    expect($this->getJson("/api/v1/nghe/{$khong}")->json('data'))->not->toHaveKey('questions');

    $ds = collect($this->getJson('/api/v1/nghe')->assertOk()->json('data.library'))->keyBy('id');
    expect($ds[$this->bai]['questions'])->toBe(2)->and($ds[$khong])->not->toHaveKey('questions');
});

it('bài riêng không có khoá questions dù có dòng câu hỏi', function () {
    $rieng = taoBaiNghe(['owner_user_id' => $this->u->id]);
    taoCauHoiNghe($rieng);
    expect($this->getJson("/api/v1/nghe/{$rieng}")->assertOk()->json('data'))->not->toHaveKey('questions');
    $mine = $this->getJson('/api/v1/nghe')->json('data.mine.0');
    expect($mine)->not->toHaveKey('questions');
});

it('chấm đúng, sai; không ghi bảng nào', function () {
    $truoc = demBangNgheHieu();
    $r = $this->postJson("/api/v1/nghe/{$this->bai}/tra-loi", ['answers' => [
        ['question_id' => $this->q2, 'choice' => 'Abend'], ['question_id' => $this->q1, 'choice' => 'einen Kaffee'],
    ]])->assertOk();
    expect($r->json('data'))->toBe(['correct' => 1, 'total' => 2, 'results' => [
        ['question_id' => $this->q1, 'correct' => true, 'answer' => 'einen Kaffee', 'evidence' => 'Ich hätte gern einen Kaffee.'],
        ['question_id' => $this->q2, 'correct' => false, 'answer' => 'Morgen', 'evidence' => null],
    ]]);
    expect(demBangNgheHieu())->toBe([0, 0, 0, 0]);
});

it('kiem-cau: chấm một câu nghe hiểu, không ghi; sai dạng, bài riêng 422, bài nháp hay của người khác 404', function () {
    $truoc = demBangNgheHieu();
    $duong = "/api/v1/nghe/{$this->bai}/kiem-cau";
    $this->postJson($duong, ['question_id' => $this->q1, 'choice' => 'einen Tee'])->assertOk()
        ->assertExactJson(['data' => ['question_id' => $this->q1, 'correct' => false, 'answer' => 'einen Kaffee', 'evidence' => 'Ich hätte gern einen Kaffee.']]);
    $this->postJson($duong, ['question_id' => $this->q1, 'choice' => 'Mittag'])->assertUnprocessable()->assertJsonValidationErrors(['question_id']);
    $rieng = taoBaiNghe(['owner_user_id' => $this->u->id]);
    $this->postJson("/api/v1/nghe/{$rieng}/kiem-cau", ['question_id' => taoCauHoiNghe($rieng), 'choice' => 'einen Kaffee'])->assertUnprocessable();
    $khac = taoBaiNghe(['owner_user_id' => User::factory()->create()->id]);
    $this->postJson("/api/v1/nghe/{$khac}/kiem-cau", ['question_id' => $this->q1, 'choice' => 'einen Kaffee'])->assertNotFound();
    $nhap = taoBaiNghe(['status' => 'draft']);
    $this->postJson("/api/v1/nghe/{$nhap}/kiem-cau", ['question_id' => $this->q1, 'choice' => 'einen Kaffee'])->assertNotFound();
    expect(demBangNgheHieu())->toBe($truoc);
});

it('nộp sai dạng đều 422 ở answers', function (Closure $than) {
    $this->postJson("/api/v1/nghe/{$this->bai}/tra-loi", $than($this->q1, $this->q2))->assertUnprocessable()->assertJsonValidationErrors(['answers']);
})->with([
    'thiếu câu' => fn ($a, $b) => ['answers' => [['question_id' => $a, 'choice' => 'einen Kaffee']]],
    'thừa câu' => fn ($a, $b) => ['answers' => [['question_id' => $a, 'choice' => 'einen Kaffee'], ['question_id' => $b, 'choice' => 'Morgen'], ['question_id' => 999999, 'choice' => 'x']]],
    'choice lạ' => fn ($a, $b) => ['answers' => [['question_id' => $a, 'choice' => 'einen Kaffee'], ['question_id' => $b, 'choice' => 'Mittag']]],
    'trống' => fn ($a, $b) => ['answers' => []],
]);

it('nghe hiểu: bài nháp, bài riêng của người khác 404; bài không có câu hỏi 422', function () {
    $tl = ['answers' => [['question_id' => $this->q1, 'choice' => 'einen Kaffee']]];
    $nhap = taoBaiNghe(['status' => 'draft']);
    taoCauHoiNghe($nhap);
    $cuaNguoiKhac = taoBaiNghe(['owner_user_id' => User::factory()->create()->id]);
    $this->postJson("/api/v1/nghe/{$nhap}/tra-loi", $tl)->assertNotFound();
    $this->postJson("/api/v1/nghe/{$cuaNguoiKhac}/tra-loi", $tl)->assertNotFound();
    $this->postJson('/api/v1/nghe/999999/tra-loi', $tl)->assertNotFound();

    $khong = taoBaiNghe();
    $nhapCau = taoCauHoiNghe($khong, ['status' => 'draft']);
    $this->postJson("/api/v1/nghe/{$khong}/tra-loi", ['answers' => [['question_id' => $nhapCau, 'choice' => 'einen Kaffee']]])
        ->assertUnprocessable()->assertJsonValidationErrors(['answers']);
    $rieng = taoBaiNghe(['owner_user_id' => $this->u->id]);
    $cauRieng = taoCauHoiNghe($rieng);
    $this->postJson("/api/v1/nghe/{$rieng}/tra-loi", ['answers' => [['question_id' => $cauRieng, 'choice' => 'einen Kaffee']]])
        ->assertUnprocessable()->assertJsonValidationErrors(['answers']);
});

it('khách xem thử được chấm, không ghi gì', function () {
    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    $truoc = demBangNgheHieu();
    $this->postJson("/api/v1/nghe/{$this->bai}/tra-loi", ['answers' => [
        ['question_id' => $this->q1, 'choice' => 'einen Kaffee'], ['question_id' => $this->q2, 'choice' => 'Morgen'],
    ]])->assertOk()->assertJsonPath('data.correct', 2)->assertJsonMissingPath('data.exam');
    expect(demBangNgheHieu())->toBe($truoc);
});

function bangCauHoiNghe(int $bai)
{
    return Livewire::test(CauHoiNgheRelationManager::class, ['ownerRecord' => ListeningClip::query()->findOrFail($bai), 'pageClass' => EditBaiNghe::class]);
}

it('quản trị: tạo, sửa, xoá câu nghe hiểu; xuất bản thì có người duyệt', function () {
    $bai = taoBaiNghe(['title' => 'Am Bahnhof']);
    $nguoi = nhanVien('content_reviewer');
    $this->actingAs($nguoi);

    bangCauHoiNghe($bai)->callTableAction('create', data: ['kind' => 'main', 'question' => 'Wo sind die Leute?', 'answer' => 'am Bahnhof', 'distractors' => ['im Kino'], 'sort' => 1])
        ->assertHasNoTableActionErrors();
    $q = ListeningQuestion::query()->where('clip_id', $bai)->sole();
    expect([$q->origin, $q->status, $q->distractors, $q->reviewed_at])->toBe(['manual', 'draft', ['im Kino'], null]);

    bangCauHoiNghe($bai)->callTableAction('edit', $q, data: ['status' => 'published'])->assertHasNoTableActionErrors();
    $q->refresh();
    expect([$q->status, $q->reviewed_by])->toBe(['published', $nguoi->id])->and($q->reviewed_at)->not->toBeNull();

    bangCauHoiNghe($bai)->callTableAction('delete', $q);
    expect(ListeningQuestion::query()->where('clip_id', $bai)->count())->toBe(0);
});

it('quản trị: lựa chọn sai trùng đáp án báo lỗi; câu thứ 21 bị từ chối', function () {
    $this->actingAs(nhanVien('content_editor'));
    $bai = taoBaiNghe(['title' => 'Viele Fragen']);
    bangCauHoiNghe($bai)->callTableAction('create', data: ['kind' => 'detail', 'question' => 'Was?', 'answer' => 'Tee', 'distractors' => ['TEE'], 'sort' => 1])
        ->assertHasTableActionErrors(['distractors']);

    foreach (range(1, 20) as $i) {
        taoCauHoiNghe($bai, ['question' => "Frage {$i}?", 'sort' => $i]);
    }

    bangCauHoiNghe($bai)->callTableAction('create', data: ['kind' => 'detail', 'question' => 'Frage 21?', 'answer' => 'a', 'distractors' => ['b'], 'sort' => 21])
        ->assertNotified('Mỗi bài tối đa 20 câu hỏi.');
    expect(ListeningQuestion::query()->where('clip_id', $bai)->count())->toBe(20);
});
