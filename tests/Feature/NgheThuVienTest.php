<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

// G5 tuần 3, mục tự kiểm 5 và 6: thư viện bài nghe, số câu đạt của từng người, câu chưa đạt; ghi kết quả và lỗi khi ghi.

beforeEach(function () {
    $this->seed();
    $this->u = User::factory()->create();
});

/** @return list<int> */
function cauCua(int $bai): array
{
    return DB::table('listening_segments')->where('clip_id', $bai)->orderBy('sort')->pluck('id')->map(fn ($v) => (int) $v)->all();
}

it('thư viện: chỉ bài đã xuất bản, xếp theo cấp (chưa xếp cấp cuối) rồi thứ tự; nháp, ẩn, xoá không có', function () {
    $b2 = taoBaiNghe(['title' => 'B2', 'level' => 4]);
    $a1b = taoBaiNghe(['title' => 'A1 sau', 'level' => 1, 'sort' => 2]);
    $a1a = taoBaiNghe(['title' => 'A1 trước', 'level' => 1, 'sort' => 1]);
    $khong = taoBaiNghe(['title' => 'Không cấp', 'level' => null]);
    taoBaiNghe(['title' => 'Nháp', 'status' => 'draft']);
    taoBaiNghe(['title' => 'Ẩn', 'status' => 'archived']);
    taoBaiNghe(['title' => 'Xoá', 'deleted_at' => time()]);

    $this->actingAs($this->u)->getJson('/api/v1/nghe')->assertOk()
        ->assertJsonPath('data.library.*.id', [$a1a, $a1b, $b2, $khong])
        ->assertJsonPath('data.library.0.level', 'A1')->assertJsonPath('data.library.0.segments', 3)
        ->assertJsonPath('data.library.0.passed', 0)->assertJsonPath('data.library.3.level', null);
});

it('chi tiết bài file có audio_url, bài YouTube có video_id; câu có mốc', function () {
    $file = taoBaiNghe(['kind' => 'file', 'video_id' => null, 'audio_path' => 'im-cafe.mp3']);
    $yt = taoBaiNghe();

    $this->actingAs($this->u)->getJson("/api/v1/nghe/{$file}")->assertOk()
        ->assertJsonPath('data.audio_url', '/audio/nghe/im-cafe.mp3')->assertJsonPath('data.video_id', null)
        ->assertJsonPath('data.segments.2.text', 'Danke schön.')->assertJsonPath('data.segments.2.end_ms', null);
    $this->getJson("/api/v1/nghe/{$yt}")->assertOk()->assertJsonPath('data.video_id', 'aaaaaaaaaaa')->assertJsonPath('data.audio_url', null);
});

it('kết quả: ghi mới, ghi lại tăng attempts và đổi passed; passed và failed đúng theo từng người', function () {
    $bai = taoBaiNghe();
    $cau = cauCua($bai);
    $this->actingAs($this->u);

    $this->postJson("/api/v1/nghe/{$bai}/ket-qua", ['results' => [
        ['segment_id' => $cau[0], 'passed' => true, 'score' => 100],
        ['segment_id' => $cau[1], 'passed' => false, 'score' => 40],
    ]])->assertOk()->assertJsonPath('data.saved', 2);
    $this->getJson('/api/v1/nghe')->assertJsonPath('data.library.0.passed', 1)
        ->assertJsonPath('data.failed', [['id' => $bai, 'title' => 'Im Café', 'count' => 1]]);
    $this->getJson("/api/v1/nghe/{$bai}")->assertJsonPath("data.progress.{$cau[1]}", ['passed' => false, 'score' => 40]);

    $this->postJson("/api/v1/nghe/{$bai}/ket-qua", ['results' => [['segment_id' => $cau[1], 'passed' => true, 'score' => 90]]])->assertOk();
    $dong = DB::table('listening_progress')->where('user_id', $this->u->id)->where('segment_id', $cau[1])->first();
    expect((int) $dong->attempts)->toBe(2)->and((int) $dong->passed)->toBe(1)->and((int) $dong->score)->toBe(90);
    $this->getJson('/api/v1/nghe')->assertJsonPath('data.failed', [])->assertJsonPath('data.library.0.passed', 2);

    // Người khác không thấy kết quả của người này
    $this->actingAs(User::factory()->create())->getJson('/api/v1/nghe')->assertJsonPath('data.library.0.passed', 0)->assertJsonPath('data.failed', []);
});

it('câu chưa đạt của bài đã ẩn không tính trong failed', function () {
    $bai = taoBaiNghe();
    $this->actingAs($this->u)->postJson("/api/v1/nghe/{$bai}/ket-qua", ['results' => [['segment_id' => cauCua($bai)[0], 'passed' => false, 'score' => 0]]])->assertOk();
    DB::table('listening_clips')->where('id', $bai)->update(['status' => 'archived']);

    $this->getJson('/api/v1/nghe')->assertJsonPath('data.failed', []);
});

it('kết quả sai: câu của bài khác, điểm 101, 51 dòng, thiếu passed, rỗng đều 422 và không ghi gì', function () {
    $bai = taoBaiNghe();
    $khac = taoBaiNghe(['title' => 'Khác']);
    $cau = cauCua($bai);
    $this->actingAs($this->u);

    foreach ([
        [['segment_id' => cauCua($khac)[0], 'passed' => true, 'score' => 100]],
        [['segment_id' => $cau[0], 'passed' => true, 'score' => 101]],
        [['segment_id' => $cau[0], 'passed' => true, 'score' => -1]],
        array_fill(0, 51, ['segment_id' => $cau[0], 'passed' => true, 'score' => 100]),
        [['segment_id' => $cau[0], 'score' => 100]],
        [],
    ] as $ds) {
        $this->postJson("/api/v1/nghe/{$bai}/ket-qua", ['results' => $ds])->assertUnprocessable();
    }

    expect(DB::table('listening_progress')->count())->toBe(0);
});
