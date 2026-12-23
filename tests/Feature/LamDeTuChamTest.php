<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\De\LamDe;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

// Đề thi thử đợt 21 (docs/viec-de-thi-dot-21.md mục 3): tự chấm phần Viết tự do và Nói trong đề, không gọi AI, không lưu bài.

beforeEach(function () {
    $this->seed();
    $this->actingAs($this->u = User::factory()->create());
    $this->viet = taoDeViet(['points' => json_encode(['Eins', 'Zwei', 'Drei'])]);
    $this->noi = taoDeNoi(['points' => null]);
    $this->form = taoDeViet(['kind' => 'form', 'points' => null, 'items' => json_encode([['id' => '1', 'label' => 'Name', 'key' => 'Lang']])]);
    $this->doc = taoBaiDoc();
    taoCauHoiDoc($this->doc);
    $this->de = taoDeLuyen([['write', $this->viet, 10], ['speak', $this->noi, 6], ['write', $this->form, 1], ['read', $this->doc, 5]]);
    $this->luot = $this->postJson("/api/v1/de-luyen/{$this->de}/bat-dau")->assertCreated()->json('data');
    $this->phan = array_column($this->luot['parts'], 'id');
});

function guiTuCham(int $luot, int $phan, array $done, mixed $language): TestResponse
{
    return test()->postJson("/api/v1/de-luyen/luot/{$luot}/phan/{$phan}/tu-cham", ['done' => $done, 'language' => $language]);
}

it('điểm theo số ý đã có và mức tiếng Đức', function (int $diem, int $k, int $n, int $muc, int $ra) {
    expect(LamDe::diemTuCham($diem, $k, $n, $muc))->toBe($ra);
})->with([
    [10, 2, 3, 2, 7], [10, 2, 3, 1, 5], [10, 3, 3, 2, 10], [10, 3, 3, 1, 7], [10, 3, 3, 0, 4], [10, 0, 3, 2, 0],
    [10, 1, 4, 2, 3], [40, 2, 3, 1, 19], [6, 1, 1, 1, 4],
]);

it('ghi điểm viết và nói vào lượt, lần sau không đổi; không lưu bài, không gọi AI; kết quả có detail.self', function () {
    [$viet, $noi] = $this->phan;
    guiTuCham($this->luot['id'], $viet, [true, true, false], 1)->assertOk()->assertExactJson(['data' => ['recorded' => true, 'score' => 5, 'points' => 10]]);
    guiTuCham($this->luot['id'], $viet, [true, true, true], 2)->assertOk()->assertExactJson(['data' => ['recorded' => false, 'score' => null, 'points' => 10]]);
    // Đề nói không có ý nào: một ô "đã làm bài"
    guiTuCham($this->luot['id'], $noi, [true], 2)->assertOk()->assertJsonPath('data.score', 6);

    $kq = $this->postJson("/api/v1/de-luyen/luot/{$this->luot['id']}/nop")->assertOk()->json('data');
    expect($kq['score'])->toBe(11)->and($kq['parts'][0]['detail'])->toBe(['self' => 1, 'done' => 2, 'total' => 3, 'language' => 1])
        ->and($kq['parts'][1]['detail']['self'])->toBe(1);
    expect(DB::table('writing_submissions')->count())->toBe(0)->and(DB::table('speaking_attempts')->count())->toBe(0)->and(DB::table('ai_requests')->count())->toBe(0);
});

it('phần đã có điểm AI thì giữ; lượt đã nộp hay quá hạn thì không ghi', function () {
    $viet = $this->phan[0];
    DB::table('exam_part_results')->insert(['attempt_id' => $this->luot['id'], 'part_id' => $viet, 'user_id' => $this->u->id, 'skill' => 'write', 'points' => 10,
        'score' => 3, 'detail' => '{"submission_id":1,"score":6,"max":20}', 'created_at' => time()]);
    guiTuCham($this->luot['id'], $viet, [true, true, true], 2)->assertOk()->assertJsonPath('data.recorded', false);
    expect((int) DB::table('exam_part_results')->value('score'))->toBe(3);

    $this->travel(2)->hours();
    guiTuCham($this->luot['id'], $this->phan[1], [true], 2)->assertOk()->assertJsonPath('data.recorded', false)->assertJsonPath('data.score', null);
    expect(DB::table('exam_part_results')->count())->toBe(1);
});

it('thân sai, phần không tự chấm được: 422 và không ghi', function () {
    [$viet, , $form, $doc] = $this->phan;
    guiTuCham($this->luot['id'], $viet, [true, true], 2)->assertUnprocessable()->assertJsonValidationErrors('done');
    guiTuCham($this->luot['id'], $viet, [], 2)->assertUnprocessable()->assertJsonValidationErrors('done');
    guiTuCham($this->luot['id'], $viet, [true, 'x', true], 2)->assertUnprocessable();
    guiTuCham($this->luot['id'], $viet, [true, true, true], 3)->assertUnprocessable()->assertJsonValidationErrors('language');
    guiTuCham($this->luot['id'], $form, [true], 2)->assertUnprocessable()->assertJsonPath('code', 'khong_tu_cham');
    guiTuCham($this->luot['id'], $doc, [true], 2)->assertUnprocessable()->assertJsonPath('code', 'khong_tu_cham');
    expect(DB::table('exam_part_results')->count())->toBe(0);
});

it('lượt của người khác, phần của đề khác, nội dung đã gỡ: 404; khách xem thử: 403', function () {
    $viet = $this->phan[0];
    $deKhac = taoDeLuyen([['write', $this->viet, 10]]);
    $phanKhac = (int) DB::table('exam_parts')->where('set_id', $deKhac)->value('id');
    guiTuCham($this->luot['id'], $phanKhac, [true, true, true], 2)->assertNotFound();

    $this->actingAs(User::factory()->create());
    guiTuCham($this->luot['id'], $viet, [true, true, true], 2)->assertNotFound();

    $this->actingAs($this->u);
    DB::table('writing_tasks')->where('id', $this->viet)->update(['status' => 'archived']);
    guiTuCham($this->luot['id'], $viet, [true, true, true], 2)->assertNotFound();

    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    guiTuCham($this->luot['id'], $viet, [true, true, true], 2)->assertForbidden();
    expect(DB::table('exam_part_results')->count())->toBe(0);
});
