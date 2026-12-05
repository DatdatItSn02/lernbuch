<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Hoc\KyNangYeu;
use Illuminate\Support\Facades\DB;

// G5 tuần 8, mục tự kiểm 8: gợi ý kỹ năng nên luyện ở Hôm nay, tính từ 7 ngày gần nhất.

beforeEach(function () {
    $this->seed();
});

function coDuNoiDung(): void
{
    taoBaiNghe();
    taoBaiDoc();
    taoDeViet();
    taoDeNoi();
}

function luyenNghe(User $u, int $diem, ?int $luc = null): void
{
    static $seg = 1000;
    DB::table('listening_progress')->insert(['user_id' => $u->id, 'segment_id' => ++$seg, 'clip_id' => 1, 'attempts' => 1,
        'passed' => $diem >= 80 ? 1 : 0, 'score' => $diem, 'updated_at' => $luc ?? time()]);
}

function luyenDoc(User $u, ?array $diem, ?int $luc = null): void
{
    static $bai = 1000;
    $luc ??= time();
    DB::table('reading_progress')->insert(['user_id' => $u->id, 'text_id' => ++$bai, 'read_at' => $luc,
        'quiz_correct' => $diem[0] ?? null, 'quiz_total' => $diem[1] ?? null, 'quiz_at' => $diem !== null ? $luc : null, 'updated_at' => $luc]);
}

function luyenViet(User $u, int $diem, int $max = 20): void
{
    DB::table('writing_submissions')->insert(['user_id' => $u->id, 'kind' => 'exam_writing', 'content' => 'x', 'score' => $diem, 'score_max' => $max, 'created_at' => time()]);
}

function luyenNoi(User $u, int $diem, string $tt = 'ok'): void
{
    DB::table('speaking_attempts')->insert(['user_id' => $u->id, 'task_id' => 1, 'provider' => 'azure', 'status' => $tt, 'overall_score' => $diem, 'created_at' => time()]);
}

it('không có nội dung nào thì null; chưa luyện gì thì nghe trước', function () {
    batAi();
    $u = nguoiHocAi();
    expect(KyNangYeu::cua($u))->toBeNull();
    coDuNoiDung();
    expect(KyNangYeu::cua($u))->toBe(['skill' => 'listen', 'reason' => 'none', 'score' => null, 'to' => '/nghe']);
});

it('đã luyện nghe thì sang đọc; rồi viết; rồi nói; chỉ xét kỹ năng có nội dung', function () {
    batAi();
    $u = nguoiHocAi();
    coDuNoiDung();
    luyenNghe($u, 90);
    expect(KyNangYeu::cua($u)['skill'])->toBe('read');
    luyenDoc($u, null);
    expect(KyNangYeu::cua($u)['skill'])->toBe('write');
    luyenViet($u, 18);
    expect(KyNangYeu::cua($u))->toBe(['skill' => 'speak', 'reason' => 'none', 'score' => null, 'to' => '/noi']);
    DB::table('speaking_tasks')->update(['status' => 'archived']);
    expect(KyNangYeu::cua($u))->toBeNull();
});

it('người không dùng được AI không bao giờ ra viết, nói', function () {
    $u = User::factory()->create();
    coDuNoiDung();
    luyenNghe($u, 90);
    luyenDoc($u, [2, 2]);
    expect(KyNangYeu::cua($u))->toBeNull();
});

it('mọi kỹ năng đã luyện: ra kỹ năng trung bình thấp nhất dưới 70; mọi trung bình từ 70 thì null', function () {
    batAi();
    $u = nguoiHocAi();
    coDuNoiDung();
    luyenNghe($u, 80);
    luyenNghe($u, 60);
    luyenDoc($u, [1, 2]);
    luyenDoc($u, [2, 2]);
    luyenDoc($u, null);
    luyenViet($u, 12);
    luyenNoi($u, 66);
    luyenNoi($u, 10, 'error');
    // nghe 70, đọc 75, viết 60, nói 66
    expect(KyNangYeu::cua($u))->toBe(['skill' => 'write', 'reason' => 'low', 'score' => 60, 'to' => '/viet']);

    luyenViet($u, 20);
    luyenNoi($u, 80, 'old');
    // viết 80, nói 73
    expect(KyNangYeu::cua($u))->toBeNull();
});

it('lượt cũ hơn 7 ngày không tính', function () {
    batAi();
    $u = nguoiHocAi();
    coDuNoiDung();
    luyenNghe($u, 90, time() - 8 * 86400);
    luyenDoc($u, [2, 2], time() - 8 * 86400);
    expect(KyNangYeu::cua($u)['skill'])->toBe('listen');
});

it('GET hom-nay có skill_tip khi có, không có khoá khi null; khách không có', function () {
    batAi();
    $u = nguoiHocAi();
    $this->actingAs($u);
    $this->getJson('/api/v1/hom-nay')->assertOk()->assertJsonMissingPath('data.skill_tip');
    coDuNoiDung();
    $this->getJson('/api/v1/hom-nay')->assertOk()->assertJsonPath('data.skill_tip', ['skill' => 'listen', 'reason' => 'none', 'score' => null, 'to' => '/nghe']);

    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    $this->getJson('/api/v1/hom-nay')->assertOk()->assertJsonMissingPath('data.skill_tip');
});
