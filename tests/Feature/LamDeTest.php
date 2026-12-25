<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\De\DeLuyen;
use App\Support\PhatAm\CaiDatPhatAm;
use Illuminate\Support\Facades\DB;

// G5 tuần 8, mục tự kiểm 4 đến 6 (bộ chấm giả, AI giả): bắt đầu lượt, ghi kết quả từng phần qua bốn route nộp, chốt lượt.

beforeEach(function () {
    $this->seed();
    batAi();
    $this->u = nguoiHocAi();
    $this->actingAs($this->u);
    $this->doc = taoBaiDoc();
    $this->d1 = taoCauHoiDoc($this->doc, ['sort' => 1]);
    $this->d2 = taoCauHoiDoc($this->doc, ['sort' => 2, 'question' => 'Wie bezahlt Anna?', 'answer' => 'mit Karte', 'distractors' => json_encode(['bar'])]);
    $this->d3 = taoCauHoiDoc($this->doc, ['sort' => 3, 'question' => 'Wie viele Äpfel?', 'answer' => 'sechs', 'distractors' => json_encode(['zwei'])]);
    $this->nghe = taoBaiNghe();
    $this->n1 = taoCauHoiNghe($this->nghe, ['sort' => 1]);
    $this->n2 = taoCauHoiNghe($this->nghe, ['sort' => 2, 'question' => 'Welche Tageszeit?', 'answer' => 'Morgen', 'distractors' => json_encode(['Abend'])]);
    $this->viet = taoDeViet();
    $this->noi = taoDeNoi();
    $this->de = taoDeLuyen([['read', $this->doc], ['listen', $this->nghe], ['write', $this->viet], ['speak', $this->noi]]);
    $this->phan = DB::table('exam_parts')->where('set_id', $this->de)->orderBy('sort')->pluck('id', 'skill')->map(fn ($i) => (int) $i)->all();
});

function batDauDe(int $de): array
{
    return test()->postJson("/api/v1/de-luyen/{$de}/bat-dau")->assertCreated()->json('data');
}

function nopDoc(int $bai, array $chon, array $them = [])
{
    return test()->postJson("/api/v1/doc/{$bai}/tra-loi", ['answers' => array_map(fn ($k, $v) => ['question_id' => $k, 'choice' => $v], array_keys($chon), $chon), ...$them]);
}

function nopNghe(int $bai, array $chon, array $them = [])
{
    return test()->postJson("/api/v1/nghe/{$bai}/tra-loi", ['answers' => array_map(fn ($k, $v) => ['question_id' => $k, 'choice' => $v], array_keys($chon), $chon), ...$them]);
}

function thamDe(array $luot, int $phan): array
{
    return ['exam_attempt' => $luot['id'], 'exam_part' => $phan];
}

it('bắt đầu: 201 rồi gọi lại 200 cùng lượt; hạn đúng; các phần chưa nộp', function () {
    $this->freezeTime();
    $l = batDauDe($this->de);
    // Đợt 26: hạn là số phút của đề cộng DeLuyen::DU_GIAY (nghỉ giữa các phần thi, chờ chấm)
    expect([$l['status'], $l['no'], $l['deadline_at'] - $l['started_at'], $l['score'], $l['skills']])->toBe(['doing', 1, 1200 + DeLuyen::DU_GIAY, null, []])
        ->and(array_column($l['parts'], 'done'))->toBe([false, false, false, false])
        ->and(array_column($l['parts'], 'score'))->toBe([null, null, null, null]);
    $this->postJson("/api/v1/de-luyen/{$this->de}/bat-dau")->assertOk()->assertJsonPath('data.id', $l['id']);
    expect(DB::table('exam_attempts')->count())->toBe(1);
    $this->getJson("/api/v1/de-luyen/{$this->de}")->assertJsonPath('data.doing.id', $l['id']);
});

it('khách xem thử bắt đầu: 403', function () {
    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    $this->postJson("/api/v1/de-luyen/{$this->de}/bat-dau")->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    expect(DB::table('exam_attempts')->count())->toBe(0);
});

it('exam_prep: gói miễn phí mở được một đề; đề thứ hai 403 kèm limit; làm lại đề đã mở vẫn được', function () {
    datGoiMo(false);
    $de2 = taoDeLuyen([['read', $this->doc]], ['title' => 'Zweiter Test']);
    $l = batDauDe($this->de);
    $this->postJson("/api/v1/de-luyen/{$de2}/bat-dau")->assertForbidden()
        ->assertJsonPath('code', 'de_luyen_gioi_han')->assertJsonPath('limit', 1);
    $this->postJson("/api/v1/de-luyen/luot/{$l['id']}/nop")->assertOk();
    $this->postJson("/api/v1/de-luyen/{$this->de}/bat-dau")->assertCreated()->assertJsonPath('data.no', 2);
    $this->getJson("/api/v1/de-luyen/{$this->de}")->assertJsonPath('data.quota', ['limit' => 1, 'used' => 1]);
});

it('ghi kết quả qua bốn route: 17/25, 25/25, 20/25, 20/25; tổng 82%, đạt; bảng kỹ năng', function () {
    $l = batDauDe($this->de);

    $r = nopDoc($this->doc, [$this->d1 => 'die Milch', $this->d2 => 'mit Karte', $this->d3 => 'zwei'], thamDe($l, $this->phan['read']))->assertOk();
    expect($r->json('data.exam'))->toBe(['recorded' => true])->and($r->json('data.correct'))->toBe(2);
    nopNghe($this->nghe, [$this->n1 => 'einen Kaffee', $this->n2 => 'Morgen'], thamDe($l, $this->phan['listen']))->assertOk()->assertJsonPath('data.exam.recorded', true);
    $this->postJson("/api/v1/viet/{$this->viet}/nop", ['text' => BAI_VIET_MAU, ...thamDe($l, $this->phan['write'])])->assertCreated()
        ->assertJsonPath('exam.recorded', true)->assertJsonPath('data.score', 16);
    $this->postJson("/api/v1/noi/{$this->noi}/nop", ['audio' => wav64(), ...thamDe($l, $this->phan['speak'])])->assertCreated()
        ->assertJsonPath('exam.recorded', true)->assertJsonPath('data.scores.overall', 78);

    $dang = $this->getJson("/api/v1/de-luyen/luot/{$l['id']}")->assertOk()->json('data');
    expect(array_column($dang['parts'], 'score'))->toBe([17, 25, 20, 20])->and($dang['score'])->toBeNull()
        ->and($dang['parts'][0]['detail'])->toBe(['correct' => 2, 'total' => 3])
        ->and($dang['parts'][1]['detail'])->toBe(['correct' => 2, 'total' => 2])
        ->and(array_keys($dang['parts'][2]['detail']))->toBe(['submission_id', 'score', 'max'])
        ->and($dang['parts'][3]['detail']['overall'])->toBe(78)
        ->and($dang['parts'][3]['detail']['attempt_id'])->toBe((int) DB::table('speaking_attempts')->value('id'));

    $xong = $this->postJson("/api/v1/de-luyen/luot/{$l['id']}/nop")->assertOk()->json('data');
    expect([$xong['status'], $xong['score'], $xong['max'], $xong['percent'], $xong['passed']])->toBe(['done', 82, 100, 82, true])
        ->and($xong['skills'])->toBe([
            ['skill' => 'read', 'score' => 17, 'max' => 25, 'percent' => 68], ['skill' => 'listen', 'score' => 25, 'max' => 25, 'percent' => 100],
            ['skill' => 'write', 'score' => 20, 'max' => 25, 'percent' => 80], ['skill' => 'speak', 'score' => 20, 'max' => 25, 'percent' => 80],
        ]);

    // Nộp hai lần không đổi; bắt đầu lại ra lượt mới
    $this->travel(1)->minutes();
    expect($this->postJson("/api/v1/de-luyen/luot/{$l['id']}/nop")->json('data'))->toBe($xong);
    $this->postJson("/api/v1/de-luyen/{$this->de}/bat-dau")->assertCreated()->assertJsonPath('data.no', 2);
});

it('bản dự phòng của bài nói cũng ghi được', function () {
    CaiDatPhatAm::luu(['provider' => 'browser'], null);
    $l = batDauDe($this->de);
    $this->postJson("/api/v1/noi/{$this->noi}/nop/du-phong", ['heard' => 'Ich heiße Anna und ich komme aus Vietnam, weil ich Deutsch lerne.', ...thamDe($l, $this->phan['speak'])])
        ->assertCreated()->assertJsonPath('exam.recorded', true);
    expect(DB::table('exam_part_results')->where('part_id', $this->phan['speak'])->count())->toBe(1);
});

it('nộp lại cùng phần: recorded false, điểm cũ giữ nguyên', function () {
    $l = batDauDe($this->de);
    nopDoc($this->doc, [$this->d1 => 'die Milch', $this->d2 => 'mit Karte', $this->d3 => 'sechs'], thamDe($l, $this->phan['read']))->assertJsonPath('data.exam.recorded', true);
    nopDoc($this->doc, [$this->d1 => 'das Brot', $this->d2 => 'bar', $this->d3 => 'zwei'], thamDe($l, $this->phan['read']))
        ->assertOk()->assertJsonPath('data.exam.recorded', false)->assertJsonPath('data.correct', 0);
    expect((int) DB::table('exam_part_results')->value('score'))->toBe(25);
});

it('không ghi khi điều kiện không khớp, nhưng lượt nộp chính vẫn thành công', function (Closure $tham) {
    $l = batDauDe($this->de);
    $khac = User::factory()->create();
    $luotKhac = (int) DB::table('exam_attempts')->insertGetId(['user_id' => $khac->id, 'set_id' => $this->de, 'status' => 'doing',
        'started_at' => time(), 'deadline_at' => time() + 1200, 'created_at' => time()]);
    $deKhac = taoDeLuyen([['read', $this->doc]], ['title' => 'Anderer']);
    $phanDeKhac = (int) DB::table('exam_parts')->where('set_id', $deKhac)->value('id');

    $them = $tham($l['id'], $this->phan, $luotKhac, $phanDeKhac);
    nopDoc($this->doc, [$this->d1 => 'die Milch', $this->d2 => 'mit Karte', $this->d3 => 'sechs'], $them)
        ->assertOk()->assertJsonPath('data.exam.recorded', false)->assertJsonPath('data.correct', 3);
    expect(DB::table('exam_part_results')->count())->toBe(0);
})->with([
    'lượt của người khác' => fn ($l, $p, $lk, $pk) => ['exam_attempt' => $lk, 'exam_part' => $p['read']],
    'phần của đề khác' => fn ($l, $p, $lk, $pk) => ['exam_attempt' => $l, 'exam_part' => $pk],
    'sai kỹ năng' => fn ($l, $p, $lk, $pk) => ['exam_attempt' => $l, 'exam_part' => $p['listen']],
    'thiếu exam_part' => fn ($l, $p, $lk, $pk) => ['exam_attempt' => $l],
    'lượt không có' => fn ($l, $p, $lk, $pk) => ['exam_attempt' => 999999, 'exam_part' => $p['read']],
]);

it('sai content_id: cùng kỹ năng nhưng bài khác thì không ghi', function () {
    $l = batDauDe($this->de);
    $baiKhac = taoBaiDoc(['title' => 'Anders']);
    $q = taoCauHoiDoc($baiKhac);
    nopDoc($baiKhac, [$q => 'die Milch'], thamDe($l, $this->phan['read']))->assertOk()->assertJsonPath('data.exam.recorded', false);
});

it('lượt đã chốt, quá hạn hơn 60 giây: không ghi; trong 60 giây gia hạn vẫn ghi', function () {
    $l = batDauDe($this->de);
    $this->travel(20 * 60 + DeLuyen::DU_GIAY + 30)->seconds();
    nopNghe($this->nghe, [$this->n1 => 'einen Kaffee', $this->n2 => 'Morgen'], thamDe($l, $this->phan['listen']))->assertJsonPath('data.exam.recorded', true);
    $this->travel(31)->seconds();
    nopDoc($this->doc, [$this->d1 => 'die Milch', $this->d2 => 'mit Karte', $this->d3 => 'sechs'], thamDe($l, $this->phan['read']))
        ->assertOk()->assertJsonPath('data.exam.recorded', false);

    // Quá hạn: GET tự chốt với finished_at = deadline_at
    $r = $this->getJson("/api/v1/de-luyen/luot/{$l['id']}")->assertOk()->json('data');
    expect([$r['status'], $r['finished_at'], $r['score'], $r['percent'], $r['passed']])->toBe(['done', $l['deadline_at'], 25, 25, false]);

    $l2 = batDauDe($this->de);
    $this->postJson("/api/v1/de-luyen/luot/{$l2['id']}/nop")->assertOk();
    nopDoc($this->doc, [$this->d1 => 'die Milch', $this->d2 => 'mit Karte', $this->d3 => 'sechs'], thamDe($l2, $this->phan['read']))
        ->assertJsonPath('data.exam.recorded', false);
});

it('không có tham số thì không có khoá exam; tham số sai kiểu 422', function () {
    nopDoc($this->doc, [$this->d1 => 'die Milch', $this->d2 => 'mit Karte', $this->d3 => 'sechs'])->assertOk()->assertJsonMissingPath('data.exam');
    nopDoc($this->doc, [$this->d1 => 'die Milch', $this->d2 => 'mit Karte', $this->d3 => 'sechs'], ['exam_attempt' => 'abc', 'exam_part' => 0])
        ->assertUnprocessable()->assertJsonValidationErrors(['exam_attempt', 'exam_part']);
    $this->postJson("/api/v1/viet/{$this->viet}/nop", ['text' => BAI_VIET_MAU, 'exam_part' => -1])->assertUnprocessable()->assertJsonValidationErrors(['exam_part']);
});

it('phần chưa làm tính 0; mức đạt 90 thì chưa đạt; phần bị gỡ nội dung không tính', function () {
    DB::table('exam_sets')->where('id', $this->de)->update(['pass_percent' => 90]);
    $l = batDauDe($this->de);
    nopDoc($this->doc, [$this->d1 => 'die Milch', $this->d2 => 'mit Karte', $this->d3 => 'sechs'], thamDe($l, $this->phan['read']));
    nopNghe($this->nghe, [$this->n1 => 'einen Kaffee', $this->n2 => 'Abend'], thamDe($l, $this->phan['listen']));
    // Đề nói bị ẩn sau khi bắt đầu: phần nói không còn tính
    DB::table('speaking_tasks')->where('id', $this->noi)->update(['status' => 'archived']);

    $x = $this->postJson("/api/v1/de-luyen/luot/{$l['id']}/nop")->json('data');
    expect([$x['score'], $x['max'], $x['percent'], $x['passed']])->toBe([38, 75, 51, false])
        ->and(array_column($x['skills'], 'skill'))->toBe(['read', 'listen', 'write'])
        ->and($x['parts'][2]['done'])->toBeFalse();
});

it('lượt làm đề của người khác, lượt của đề đã ẩn: 404 ở cả hai route có {luot}', function () {
    $l = batDauDe($this->de);
    $this->actingAs(User::factory()->create());
    $this->getJson("/api/v1/de-luyen/luot/{$l['id']}")->assertNotFound();
    $this->postJson("/api/v1/de-luyen/luot/{$l['id']}/nop")->assertNotFound();

    $this->actingAs($this->u);
    DB::table('exam_sets')->where('id', $this->de)->update(['status' => 'archived']);
    $this->getJson("/api/v1/de-luyen/luot/{$l['id']}")->assertNotFound();
    $this->postJson("/api/v1/de-luyen/luot/{$l['id']}/nop")->assertNotFound();
    $this->getJson('/api/v1/de-luyen/luot/999999')->assertNotFound();
    expect(DB::table('exam_attempts')->where('id', $l['id'])->value('status'))->toBe('doing');
});
