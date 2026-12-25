<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\De\DeLuyen;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

// Đề thi thử đợt 26 (docs/viec-de-thi-dot-26.md mục 5.2 đến 5.5): chế độ thi nộp theo từng phần thi qua POST de-luyen/{id}/nop-bai.
// Câu bỏ trống tính sai; biểu mẫu chấm theo khoá; Viết tự do và Nói mà AI không chấm được thì tự chấm; final thì chốt lượt.

beforeEach(function () {
    $this->seed();
    $this->actingAs($this->u = User::factory()->create());
    $this->doc = taoBaiDoc();
    $this->d1 = taoCauHoiDoc($this->doc, ['sort' => 1]);
    $this->d2 = taoCauHoiDoc($this->doc, ['sort' => 2, 'question' => 'Wie bezahlt Anna?', 'answer' => 'mit Karte', 'distractors' => json_encode(['bar'])]);
    $this->d3 = taoCauHoiDoc($this->doc, ['sort' => 3, 'question' => 'Wie viele Äpfel?', 'answer' => 'sechs', 'distractors' => json_encode(['zwei'])]);
    $this->nghe = taoBaiNghe();
    $this->n1 = taoCauHoiNghe($this->nghe, ['sort' => 1]);
    $this->n2 = taoCauHoiNghe($this->nghe, ['sort' => 2, 'question' => 'Welche Tageszeit?', 'answer' => 'Morgen', 'distractors' => json_encode(['Abend'])]);
    $this->form = taoDeViet(['kind' => 'form', 'points' => null, 'items' => json_encode([
        ['id' => '1', 'label' => 'Familienname', 'key' => 'Rossi'], ['id' => '2', 'label' => 'Wohnort', 'key' => 'Freiburg', 'accept' => ['Freiburg im Breisgau']],
    ])]);
    $this->viet = taoDeViet(['points' => json_encode(['Eins', 'Zwei', 'Drei'])]);
    $this->noi = taoDeNoi();
    $this->de = taoDeLuyen([['read', $this->doc, 6], ['listen', $this->nghe, 4], ['write', $this->form, 2], ['write', $this->viet, 10], ['speak', $this->noi, 8]]);
    [$this->pDoc, $this->pNghe, $this->pForm, $this->pViet, $this->pNoi] = DB::table('exam_parts')->where('set_id', $this->de)->orderBy('sort')
        ->pluck('id')->map(fn ($i) => (int) $i)->all();
    $this->luot = $this->postJson("/api/v1/de-luyen/{$this->de}/bat-dau")->assertCreated()->json('data');
});

/** @param  list<array<string, mixed>>  $phan */
function nopBai(int $de, int $luot, array $phan, bool $final = false): TestResponse
{
    return test()->postJson("/api/v1/de-luyen/{$de}/nop-bai", ['attempt' => $luot, 'final' => $final, 'parts' => $phan]);
}

/** @param  array<int, string>  $chon  mã câu → lựa chọn */
function traLoiThi(array $chon): array
{
    return array_map(fn ($k, $v) => ['question_id' => $k, 'choice' => $v], array_keys($chon), $chon);
}

it('hạn của lượt: số phút của đề cộng quãng dư cho nghỉ giữa các phần thi và bước chấm', function () {
    expect($this->luot['deadline_at'] - $this->luot['started_at'])->toBe(20 * 60 + DeLuyen::DU_GIAY)->and(DeLuyen::DU_GIAY)->toBe(1800);
});

it('nộp từng phần thi rồi final: câu bỏ trống tính sai, biểu mẫu theo khoá, tự chấm, phần không gửi 0 điểm; lượt done', function () {
    // Phần thi Đọc: một đúng, một sai, một bỏ trống
    $r = nopBai($this->de, $this->luot['id'], [['part' => $this->pDoc, 'answers' => traLoiThi([$this->d1 => 'die Milch', $this->d2 => 'bar'])]])->assertOk()->json('data');
    expect($r['parts'][$this->pDoc])->toMatchArray(['recorded' => true, 'score' => 2, 'points' => 6])
        ->and(array_column($r['parts'][$this->pDoc]['review'], 'correct'))->toBe([true, false, false])
        ->and($r['parts'][$this->pDoc]['review'][2])->toMatchArray(['question_id' => $this->d3, 'answered' => false, 'answer' => 'sechs'])
        ->and($r['parts'][$this->pDoc]['review'][0])->not->toHaveKey('answered')
        ->and($r['attempt']['status'])->toBe('doing')
        ->and(array_column($r['attempt']['parts'], 'done'))->toBe([true, false, false, false, false]);

    // Phần thi Nghe: không gửi câu trả lời nào là bỏ trống cả phần
    $r = nopBai($this->de, $this->luot['id'], [['part' => $this->pNghe]])->assertOk()->json('data');
    expect($r['parts'][$this->pNghe])->toMatchArray(['recorded' => true, 'score' => 0, 'points' => 4])
        ->and(array_column($r['parts'][$this->pNghe]['review'], 'answered'))->toBe([false, false]);

    // Phần thi Viết: biểu mẫu chấm ngay (ô 2 nhận cả cách viết khác, không kể hoa thường); bài tự do chờ AI nên không gửi ở đây
    $r = nopBai($this->de, $this->luot['id'], [['part' => $this->pForm, 'fields' => ['1' => 'Rosi', '2' => 'freiburg im Breisgau']]])->assertOk()->json('data');
    expect($r['parts'][$this->pForm])->toMatchArray(['recorded' => true, 'score' => 1, 'points' => 2])
        ->and(array_column($r['parts'][$this->pForm]['review'], 'correct'))->toBe([false, true])
        ->and($r['parts'][$this->pForm]['review'][0])->toMatchArray(['id' => '1', 'value' => 'Rosi', 'key' => 'Rossi']);

    // Lần cuối: bài viết tự chấm (AI không chấm được); phần Nói không gửi gì
    $xong = nopBai($this->de, $this->luot['id'], [['part' => $this->pViet, 'self' => ['done' => [true, true, false], 'language' => 1]]], true)->assertOk()->json('data');
    expect($xong['parts'][$this->pViet])->toBe(['recorded' => true, 'score' => 5, 'points' => 10, 'review' => null])
        ->and($xong['attempt']['status'])->toBe('done')
        ->and([$xong['attempt']['score'], $xong['attempt']['max'], $xong['attempt']['percent'], $xong['attempt']['passed']])->toBe([8, 30, 27, false])
        ->and(array_column($xong['attempt']['parts'], 'score'))->toBe([2, 0, 1, 5, null])
        ->and($xong['attempt']['parts'][0]['detail'])->toBe(['correct' => 1, 'total' => 3])
        ->and($xong['attempt']['parts'][2]['detail'])->toBe(['score' => 1, 'max' => 2])
        ->and($xong['attempt']['parts'][3]['detail'])->toBe(['self' => 1, 'done' => 2, 'total' => 3, 'language' => 1]);

    // Chế độ thi không lưu bài, không gọi AI, không đụng tới tiến độ đọc
    expect(DB::table('writing_submissions')->count())->toBe(0)->and(DB::table('speaking_attempts')->count())->toBe(0)
        ->and(DB::table('ai_requests')->count())->toBe(0)->and(DB::table('reading_progress')->count())->toBe(0);
    $this->getJson("/api/v1/de-luyen/luot/{$this->luot['id']}")->assertOk()->assertJsonPath('data.score', 8);
});

it('phần Viết tự do, Nói gửi mà không có self: 0 điểm, detail ghi tự chấm với 0 ý', function () {
    $r = nopBai($this->de, $this->luot['id'], [['part' => $this->pViet], ['part' => $this->pNoi]], true)->assertOk()->json('data');
    expect($r['parts'][$this->pViet])->toBe(['recorded' => true, 'score' => 0, 'points' => 10, 'review' => null])
        ->and($r['parts'][$this->pNoi])->toBe(['recorded' => true, 'score' => 0, 'points' => 8, 'review' => null])
        ->and($r['attempt']['parts'][3]['detail'])->toBe(['self' => 1, 'done' => 0, 'total' => 3, 'language' => 0])
        ->and($r['attempt']['parts'][4]['detail'])->toBe(['self' => 1, 'done' => 0, 'total' => 2, 'language' => 0])
        ->and([$r['attempt']['status'], $r['attempt']['score']])->toBe(['done', 0]);
});

it('nộp lại phần đã có kết quả: recorded false, điểm giữ nguyên; phần AI đã chấm cũng giữ', function () {
    nopBai($this->de, $this->luot['id'], [['part' => $this->pDoc, 'answers' => traLoiThi([$this->d1 => 'die Milch'])]])->assertOk();
    DB::table('exam_part_results')->insert(['attempt_id' => $this->luot['id'], 'part_id' => $this->pViet, 'user_id' => $this->u->id, 'skill' => 'write',
        'points' => 10, 'score' => 7, 'detail' => '{"submission_id":1,"score":14,"max":20}', 'created_at' => time()]);

    $r = nopBai($this->de, $this->luot['id'], [
        ['part' => $this->pDoc, 'answers' => traLoiThi([$this->d1 => 'die Milch', $this->d2 => 'mit Karte', $this->d3 => 'sechs'])],
        ['part' => $this->pViet, 'self' => ['done' => [true, true, true], 'language' => 2]],
    ])->assertOk()->json('data');
    // Phần xem lại là của các câu vừa gửi; điểm là điểm đã ghi
    expect($r['parts'][$this->pDoc])->toMatchArray(['recorded' => false, 'score' => 2])
        ->and($r['parts'][$this->pViet])->toMatchArray(['recorded' => false, 'score' => 7])
        ->and(DB::table('exam_part_results')->count())->toBe(2);
});

it('lần cuối có thể không còn phần nào để gửi: chốt lượt; chưa phải lần cuối mà parts rỗng: 422', function () {
    nopBai($this->de, $this->luot['id'], [])->assertUnprocessable()->assertJsonValidationErrors('parts');
    $r = nopBai($this->de, $this->luot['id'], [], true)->assertOk()->json('data');
    expect($r['attempt']['status'])->toBe('done')->and($r['attempt']['score'])->toBe(0)->and($r['parts'])->toBe([]);

    // Lượt đã chốt: gọi lại không đổi gì, không ghi thêm
    $lai = nopBai($this->de, $this->luot['id'], [['part' => $this->pDoc, 'answers' => traLoiThi([$this->d1 => 'die Milch'])]], true)->assertOk()->json('data');
    expect($lai['attempt'])->toBe($r['attempt'])->and($lai['parts'][$this->pDoc])->toMatchArray(['recorded' => false, 'score' => null])
        ->and(DB::table('exam_part_results')->count())->toBe(0);
});

it('lượt quá hạn: không ghi, trả lượt đã chốt ở hạn; trong quãng gia hạn vẫn ghi', function () {
    $this->travel(20 * 60 + DeLuyen::DU_GIAY + 30)->seconds();
    nopBai($this->de, $this->luot['id'], [['part' => $this->pNghe, 'answers' => traLoiThi([$this->n1 => 'einen Kaffee', $this->n2 => 'Morgen'])]])
        ->assertOk()->assertJsonPath("data.parts.{$this->pNghe}.recorded", true)->assertJsonPath("data.parts.{$this->pNghe}.score", 4);

    $this->travel(31)->seconds();
    $r = nopBai($this->de, $this->luot['id'], [['part' => $this->pDoc, 'answers' => traLoiThi([$this->d1 => 'die Milch'])]])->assertOk()->json('data');
    expect($r['parts'][$this->pDoc])->toMatchArray(['recorded' => false, 'score' => null])
        ->and([$r['attempt']['status'], $r['attempt']['finished_at'], $r['attempt']['score']])->toBe(['done', $this->luot['deadline_at'], 4])
        ->and(DB::table('exam_part_results')->count())->toBe(1);
});

it('một phần sai thì cả lượt nộp 422 và không dòng nào được ghi', function (Closure $phanSai, string $khoa) {
    $dung = ['part' => $this->pNghe, 'answers' => traLoiThi([$this->n1 => 'einen Kaffee'])];
    nopBai($this->de, $this->luot['id'], [$dung, $phanSai($this)])->assertUnprocessable()->assertJsonValidationErrors($khoa);
    expect(DB::table('exam_part_results')->count())->toBe(0);
    $this->getJson("/api/v1/de-luyen/luot/{$this->luot['id']}")->assertJsonPath('data.status', 'doing');
})->with([
    'tự chấm sai số ý' => [fn ($t) => ['part' => $t->pViet, 'self' => ['done' => [true, true], 'language' => 1]], 'parts'],
    'tự chấm thiếu mức tiếng Đức' => [fn ($t) => ['part' => $t->pViet, 'self' => ['done' => [true, true, true]]], 'parts.1.self.language'],
    'mức tiếng Đức ngoài 0 đến 2' => [fn ($t) => ['part' => $t->pViet, 'self' => ['done' => [true, true, true], 'language' => 3]], 'parts.1.self.language'],
    'ô tự chấm không phải đúng sai' => [fn ($t) => ['part' => $t->pViet, 'self' => ['done' => [true, 'x', true], 'language' => 1]], 'parts.1.self.done.1'],
    'câu không thuộc bài' => [fn ($t) => ['part' => $t->pDoc, 'answers' => traLoiThi([999999 => 'die Milch'])], 'answers'],
    'câu lặp' => [fn ($t) => ['part' => $t->pDoc, 'answers' => [...traLoiThi([$t->d1 => 'die Milch']), ...traLoiThi([$t->d1 => 'das Brot'])]], 'answers'],
    'lựa chọn không thuộc câu' => [fn ($t) => ['part' => $t->pDoc, 'answers' => traLoiThi([$t->d1 => 'der Käse'])], 'answers'],
    'ô biểu mẫu quá dài' => [fn ($t) => ['part' => $t->pForm, 'fields' => ['1' => str_repeat('a', 201)]], 'parts.1.fields.1'],
    'câu viết lại quá dài' => [fn ($t) => ['part' => $t->pViet, 'items' => [['id' => '1', 'answer' => str_repeat('a', 401)]]], 'parts.1.items.0.answer'],
    'câu viết lại thiếu mã' => [fn ($t) => ['part' => $t->pViet, 'items' => [['answer' => 'x']]], 'parts.1.items.0.id'],
    'ô tự kiểm không phải chuỗi' => [fn ($t) => ['part' => $t->pViet, 'items' => [['id' => '1', 'answer' => 'x', 'checks' => [['a']]]]], 'parts.1.items.0.checks.0'],
    'phần lặp' => [fn ($t) => ['part' => $t->pNghe], 'parts.1.part'],
    'phần không có' => [fn ($t) => ['part' => 999999], 'parts'],
    'thiếu mã phần' => [fn ($t) => ['answers' => []], 'parts.1.part'],
]);

it('phần của đề khác: 422; kiểu đề viết lạ không chấm được: 422 khong_tu_cham, không ghi gì', function () {
    $deKhac = taoDeLuyen([['read', $this->doc]], ['title' => 'Anderer']);
    $phanKhac = (int) DB::table('exam_parts')->where('set_id', $deKhac)->value('id');
    nopBai($this->de, $this->luot['id'], [['part' => $phanKhac]])->assertUnprocessable()->assertJsonValidationErrors('parts');

    $la = taoDeViet(['kind' => 'la', 'points' => null]);
    $de = taoDeLuyen([['write', $la, 5]], ['title' => 'Unbekannt']);
    $luot = $this->postJson("/api/v1/de-luyen/{$de}/bat-dau")->assertCreated()->json('data');
    nopBai($de, $luot['id'], [['part' => $luot['parts'][0]['id']]], true)->assertUnprocessable()->assertJsonPath('code', 'khong_tu_cham');
    expect(DB::table('exam_part_results')->count())->toBe(0);
});

it('đề viết lại câu: từ bắt buộc do máy chủ kiểm, ô tự kiểm do người học đánh dấu; câu bỏ trống và câu thiếu từ 0 điểm; trả câu mẫu để xem lại', function () {
    $c = fn (string $id, string $tu) => ['id' => $id, 'sentence' => "Satz {$id}.", 'keyword' => $tu, 'sample' => "Muster {$id} mit {$tu}.",
        'checks' => [['id' => 'meaning', 'desc' => 'Bedeutung'], ['id' => 'form', 'desc' => 'Form']]];
    $vietLai = taoDeViet(['kind' => 'rewrite', 'points' => null, 'items' => json_encode([$c('1', 'obwohl'), $c('2', 'Hilfe'), $c('3', 'trotz')])]);
    $de = taoDeLuyen([['write', $vietLai, 12]], ['title' => 'Umformung']);
    $luot = $this->postJson("/api/v1/de-luyen/{$de}/bat-dau")->assertCreated()->json('data');
    $p = $luot['parts'][0]['id'];

    $r = nopBai($de, $luot['id'], [['part' => $p, 'items' => [
        // Có từ bắt buộc (không kể hoa thường): tính hai ô hợp lệ, ô lạ bỏ qua
        ['id' => '1', 'answer' => ' Obwohl es regnet, komme ich. ', 'checks' => ['meaning', 'form', 'la', 'form']],
        // Thiếu từ bắt buộc: 0 điểm dù đã đánh dấu
        ['id' => '2', 'answer' => 'Ich brauche Unterstützung.', 'checks' => ['meaning', 'form']],
        // Câu 3 bỏ trống (không gửi): 0 điểm, không 422
        ['id' => '9', 'answer' => 'Câu không thuộc đề.', 'checks' => ['meaning']],
    ]]], true)->assertOk()->json('data');

    // 2 trên 6 ô, phần 12 điểm: 4 điểm
    expect($r['parts'][$p])->toMatchArray(['recorded' => true, 'score' => 4, 'points' => 12])
        ->and($r['parts'][$p]['review'])->toBe([
            ['id' => '1', 'answer' => 'Obwohl es regnet, komme ich.', 'keyword_ok' => true, 'score' => 2, 'max' => 2, 'sample' => 'Muster 1 mit obwohl.'],
            ['id' => '2', 'answer' => 'Ich brauche Unterstützung.', 'keyword_ok' => false, 'score' => 0, 'max' => 2, 'sample' => 'Muster 2 mit Hilfe.'],
            ['id' => '3', 'answer' => '', 'keyword_ok' => false, 'score' => 0, 'max' => 2, 'sample' => 'Muster 3 mit trotz.'],
        ])
        ->and($r['attempt']['status'])->toBe('done')->and($r['attempt']['score'])->toBe(4)
        ->and($r['attempt']['parts'][0]['detail'])->toEqual(['self' => 1, 'done' => 2, 'total' => 6, 'score' => 2, 'max' => 6])
        // Chế độ thi không lưu bài viết lại câu thành lần nộp của màn luyện
        ->and(DB::table('writing_submissions')->count())->toBe(0);

    // Không gửi câu nào: cả phần 0 điểm
    $luot2 = $this->postJson("/api/v1/de-luyen/{$de}/bat-dau")->assertCreated()->json('data');
    $r2 = nopBai($de, $luot2['id'], [['part' => $p]], true)->assertOk()->json('data');
    expect($r2['parts'][$p])->toMatchArray(['recorded' => true, 'score' => 0])
        ->and(array_column($r2['parts'][$p]['review'], 'score'))->toBe([0, 0, 0]);
});

it('thân sai dạng: 422', function (array $than, string $khoa) {
    $this->postJson("/api/v1/de-luyen/{$this->de}/nop-bai", $than + ['attempt' => $this->luot['id'], 'final' => false, 'parts' => [['part' => $this->pNghe]]])
        ->assertUnprocessable()->assertJsonValidationErrors($khoa);
    expect(DB::table('exam_part_results')->count())->toBe(0);
})->with([
    'thiếu lượt' => [['attempt' => null], 'attempt'],
    'final không phải đúng sai' => [['final' => 'co'], 'final'],
    'parts không phải danh sách' => [['parts' => ['a' => ['part' => 1]]], 'parts'],
    'quá nhiều phần' => [['parts' => array_map(fn (int $i) => ['part' => $i], range(1, 17))], 'parts'],
]);

it('lượt của người khác, lượt của đề khác, lượt không có, đề đã ẩn: 404', function () {
    $deKhac = taoDeLuyen([['read', $this->doc]], ['title' => 'Anderer']);
    nopBai($deKhac, $this->luot['id'], [['part' => $this->pDoc]])->assertNotFound();
    nopBai($this->de, 999999, [['part' => $this->pDoc]])->assertNotFound();

    $this->actingAs(User::factory()->create());
    nopBai($this->de, $this->luot['id'], [['part' => $this->pDoc]])->assertNotFound();

    $this->actingAs($this->u);
    DB::table('exam_sets')->where('id', $this->de)->update(['status' => 'archived']);
    nopBai($this->de, $this->luot['id'], [['part' => $this->pDoc]])->assertNotFound();
    expect(DB::table('exam_part_results')->count())->toBe(0);
});

it('khách chỉ xem: 403, không dòng nào thêm', function () {
    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    nopBai($this->de, $this->luot['id'], [['part' => $this->pDoc]], true)->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    expect(DB::table('exam_part_results')->count())->toBe(0)->and(DB::table('exam_attempts')->where('status', 'done')->count())->toBe(0);
});

it('khách đủ tính năng làm trọn một đề như tài khoản; lượt nằm ở tài khoản khách dùng chung', function () {
    config(['app.xem_thu' => true, 'app.khach_day_du' => true]);
    datGoiMo(false);
    $this->app['auth']->forgetGuards();

    // Không actingAs: đi qua middleware KhachXemThu như người vào web thật
    $luot = $this->postJson("/api/v1/de-luyen/{$this->de}/bat-dau")->assertCreated()->json('data');
    nopBai($this->de, $luot['id'], [['part' => $this->pDoc, 'answers' => traLoiThi([$this->d1 => 'die Milch', $this->d2 => 'mit Karte', $this->d3 => 'sechs'])]])
        ->assertOk()->assertJsonPath("data.parts.{$this->pDoc}.score", 6);
    $xong = nopBai($this->de, $luot['id'], [['part' => $this->pNoi, 'self' => ['done' => [true, true], 'language' => 2]]], true)->assertOk()->json('data.attempt');

    expect([$xong['status'], $xong['score']])->toBe(['done', 14])
        ->and((int) DB::table('exam_attempts')->where('id', $luot['id'])->value('user_id'))->toBe((int) KhachXemThu::khach()->id);
});

it('fresh: khách dùng chung mở lượt riêng cho từng máy, không đụng lượt của máy khác; tài khoản thường vẫn nhận lượt đang làm', function () {
    $this->postJson("/api/v1/de-luyen/{$this->de}/bat-dau", ['fresh' => true])->assertOk()->assertJsonPath('data.id', $this->luot['id']);

    config(['app.xem_thu' => true, 'app.khach_day_du' => true]);
    datGoiMo(false);
    $this->app['auth']->forgetGuards();
    $a = $this->postJson("/api/v1/de-luyen/{$this->de}/bat-dau", ['fresh' => true])->assertCreated()->json('data.id');
    $b = $this->postJson("/api/v1/de-luyen/{$this->de}/bat-dau", ['fresh' => true])->assertCreated()->json('data.id');
    expect($b)->not->toBe($a);
    // Không có cờ: nhận lượt đang làm mới nhất, như trước
    $this->postJson("/api/v1/de-luyen/{$this->de}/bat-dau")->assertOk()->assertJsonPath('data.id', $b);
    // Lượt của máy kia vẫn nộp được và không chốt lượt của máy này
    nopBai($this->de, $a, [['part' => $this->pNghe]], true)->assertOk()->assertJsonPath('data.attempt.status', 'done');
    expect(DB::table('exam_attempts')->where('id', $b)->value('status'))->toBe('doing');
});

it('đề có ngưỡng theo nhóm kỹ năng: groups đúng sau lần nộp cuối', function () {
    $nhom = [['skills' => ['read', 'listen', 'write'], 'min' => 60], ['skills' => ['speak'], 'min' => 60]];
    $de = taoDeLuyen([['read', $this->doc, 60], ['speak', $this->noi, 40]], ['title' => 'A2', 'certificate' => 'Format A2',
        'scoring' => json_encode(['raw_max' => 100, 'scaled_max' => 100, 'factor' => 1, 'pass_points' => 60, 'groups' => $nhom])]);
    $luot = $this->postJson("/api/v1/de-luyen/{$de}/bat-dau")->assertCreated()->json('data');
    [$doc, $noi] = array_column($luot['parts'], 'id');

    $r = nopBai($de, $luot['id'], [
        ['part' => $doc, 'answers' => traLoiThi([$this->d1 => 'die Milch', $this->d2 => 'mit Karte', $this->d3 => 'sechs'])],
        ['part' => $noi, 'self' => ['done' => [true, false], 'language' => 1]],
    ], true)->assertOk()->json('data.attempt');

    // Đọc 60/60, Nói 14/40: tổng 74 đủ điểm nhưng nhóm Nói 35% nên chưa đạt
    expect($r['scaled']['score'])->toBe(74)->and($r['passed'])->toBeFalse()->and($r['groups'])->toBe([
        ['skills' => ['read'], 'percent' => 100, 'min' => 60, 'passed' => true],
        ['skills' => ['speak'], 'percent' => 35, 'min' => 60, 'passed' => false],
    ]);
});

it('giới hạn tần suất: quá 20 lượt nộp một phút thì 429', function () {
    foreach (range(1, 20) as $i) {
        nopBai($this->de, $this->luot['id'], [['part' => $this->pNghe]])->assertOk();
    }

    nopBai($this->de, $this->luot['id'], [['part' => $this->pNghe]])->assertStatus(429);
});
