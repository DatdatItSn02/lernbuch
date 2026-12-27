<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\PhatAm\CaiDatPhatAm;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G5 tuần 7, mục tự kiểm 3, 4: thư viện đề nói (chỉ đề đã xuất bản, lượt theo từng người) và xem một lượt.

beforeEach(function () {
    $this->seed();
    $this->actingAs($this->u = User::factory()->create());
});

/** Một lượt nói ghi thẳng vào database. */
function luotNoiMau(int $userId, int $deId, int $lan, int $tong = 78, array $doi = []): int
{
    return (int) DB::table('speaking_attempts')->insertGetId([
        'user_id' => $userId, 'task_id' => $deId, 'attempt' => $lan, 'provider' => 'azure', 'status' => 'ok', 'transcript' => "Lời chép {$lan}",
        'overall_score' => $tong, 'pron_score' => 92, 'fluency_score' => 88, 'vocab_score' => 70, 'grammar_score' => 60,
        'result' => json_encode(['vocab_comment' => 'v', 'grammar_comment' => 'g', 'content' => 'c', 'errors' => [['why' => 'w', 'wrong' => 'a', 'right' => 'b']],
            'corrected' => 'x', 'versions' => ['neutral' => ['vi' => 'n2', 'de' => 'n1'], 'simple' => ['de' => 's1', 'vi' => 's2'], 'advanced' => ['de' => 'a1', 'vi' => 'a2']],
            'tips' => ['t'], 'words' => [['error' => 'none', 'score' => 90, 'word' => 'Ich']]], JSON_UNESCAPED_UNICODE),
        'audio_ms' => 2000, 'azure_ms' => 4000, 'created_at' => 1000 + $lan, ...$doi,
    ]);
}

it('danh sách: chỉ đề đã xuất bản; xếp theo cấp, thứ tự, mã; attempts và last chỉ đếm dòng ok của từng người', function () {
    $c = taoDeNoi(['title' => 'C', 'level' => null]);
    $b = taoDeNoi(['title' => 'B', 'level' => 2, 'max_seconds' => 20]);
    $a = taoDeNoi(['title' => 'A', 'level' => 1]);
    taoDeNoi(['title' => 'Nháp', 'status' => 'draft']);
    luotNoiMau($this->u->id, $a, 1, 60);
    luotNoiMau($this->u->id, $a, 2, 85);
    luotNoiMau($this->u->id, $a, 0, 0, ['status' => 'empty', 'attempt' => null]);
    luotNoiMau($this->u->id, $a, 0, 0, ['status' => 'old', 'attempt' => null]);
    luotNoiMau(User::factory()->create()->id, $b, 1);

    $ds = $this->getJson('/api/v1/noi')->assertOk()->json('data');
    expect(array_column($ds, 'id'))->toBe([$a, $b, $c])
        ->and($ds[0])->toBe(['id' => $a, 'title' => 'A', 'level' => 'A1', 'max_seconds' => 30, 'kind' => 'short', 'seconds' => null,
            'points' => ['Wie heißen Sie?', 'Woher kommen Sie?'], 'attempts' => 2, 'last' => ['overall' => 85]])
        ->and($ds[1]['attempts'])->toBe(0)->and($ds[1]['last'])->toBeNull()->and($ds[1]['max_seconds'])->toBe(20);
});

it('đề nháp, đã ẩn, đã xoá: không có trong danh sách và 404 ở cả bốn route có {id}', function () {
    batAi();
    $this->actingAs(nguoiHocAi());
    $ids = [taoDeNoi(['status' => 'draft']), taoDeNoi(['status' => 'archived']), taoDeNoi(['deleted_at' => time()]), 999999];

    expect($this->getJson('/api/v1/noi')->json('data'))->toBe([]);
    foreach ($ids as $id) {
        $l = luotNoiMau(auth()->id(), $id, 1);
        $this->getJson("/api/v1/noi/{$id}")->assertNotFound();
        $this->getJson("/api/v1/noi/{$id}/luot/{$l}")->assertNotFound();
        $this->postJson("/api/v1/noi/{$id}/nop", ['audio' => wav64()])->assertNotFound();
        $this->postJson("/api/v1/noi/{$id}/nop/du-phong", ['heard' => 'Ich heiße Anna.'])->assertNotFound();
    }
    expect(chamGia()->daNhan)->toBe([])->and(aiGia()->daNhan)->toBe([]);
});

it('chi tiết: đủ khoá, các lượt mới nhất trước, latest đầy đủ, quota theo gói, mode theo cài đặt', function () {
    datGoiMo(false);
    $de = taoDeNoi();
    luotNoiMau($this->u->id, $de, 1, 60);
    $moi = luotNoiMau($this->u->id, $de, 2, 85);

    $d = $this->getJson("/api/v1/noi/{$de}")->assertOk()->json('data');
    expect(array_keys($d))->toBe(['id', 'title', 'level', 'prompt', 'note', 'points', 'max_seconds', 'submissions', 'latest', 'quota', 'mode', 'kind'])
        ->and($d['points'])->toBe(['Wie heißen Sie?', 'Woher kommen Sie?'])
        ->and($d['submissions'])->toBe([['id' => $moi, 'attempt' => 2, 'created_at' => 1002, 'overall' => 85], ['id' => $moi - 1, 'attempt' => 1, 'created_at' => 1001, 'overall' => 60]])
        ->and($d['latest']['transcript'])->toBe('Lời chép 2')
        ->and($d['quota']['limit'])->toBe(1)->and($d['mode'])->toBe('azure');

    datGoiMo(true);
    CaiDatPhatAm::luu(['provider' => 'browser'], null);
    expect($this->getJson("/api/v1/noi/{$de}")->json('data.quota.limit'))->toBe(10)
        ->and($this->getJson("/api/v1/noi/{$de}")->json('data.mode'))->toBe('browser');
    CaiDatPhatAm::luu(['provider' => 'off'], null);
    expect($this->getJson("/api/v1/noi/{$de}")->json('data.mode'))->toBe('off');
});

it('khách xem thử xem được đề, không có lượt', function () {
    $de = taoDeNoi();
    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    luotNoiMau(auth()->id(), $de, 1);

    $d = $this->getJson("/api/v1/noi/{$de}")->assertOk()->json('data');
    expect($d['submissions'])->toBe([])->and($d['latest'])->toBeNull();
});

it('lượt nói của người khác, của đề khác, lượt đã xoá nội dung: 404', function () {
    $de = taoDeNoi();
    $khac = taoDeNoi(['title' => 'Khác']);
    $cuaToi = luotNoiMau($this->u->id, $de, 1);

    foreach ([luotNoiMau(User::factory()->create()->id, $de, 1), luotNoiMau($this->u->id, $khac, 1),
        luotNoiMau($this->u->id, $de, 2, 0, ['status' => 'old']), luotNoiMau($this->u->id, $de, 0, 0, ['status' => 'empty']), 999999] as $l) {
        $this->getJson("/api/v1/noi/{$de}/luot/{$l}")->assertNotFound();
    }

    $l = $this->getJson("/api/v1/noi/{$de}/luot/{$cuaToi}")->assertOk()->json('data');
    expect(array_keys($l))->toBe(['id', 'attempt', 'created_at', 'provider', 'transcript', 'scores', 'words', 'vocab_comment', 'grammar_comment',
        'content', 'errors', 'corrected', 'versions', 'tips'])
        ->and($l['scores'])->toBe(['overall' => 78, 'pron' => 92, 'fluency' => 88, 'vocab' => 70, 'grammar' => 60])
        ->and($l['versions'])->toBe(['simple' => ['de' => 's1', 'vi' => 's2'], 'neutral' => ['de' => 'n1', 'vi' => 'n2'], 'advanced' => ['de' => 'a1', 'vi' => 'a2']])
        ->and($l['errors'][0])->toBe(['wrong' => 'a', 'right' => 'b', 'why' => 'w'])
        ->and($l['words'][0])->toBe(['word' => 'Ich', 'score' => 90, 'error' => 'none']);
});

it('đề mẫu của máy thử: chạy lại không nhân đôi', function () {
    NoiDungThuSeeder::baiNgheMau();
    NoiDungThuSeeder::deNoiMau();
    NoiDungThuSeeder::deNoiMau();

    $ds = $this->getJson('/api/v1/noi')->assertOk()->json('data');
    expect(array_column($ds, 'title'))->toBe(['Sich vorstellen', 'Mein Wochenende'])
        ->and(array_column($ds, 'max_seconds'))->toBe([30, 20])
        ->and($this->getJson('/api/v1/noi/'.$ds[0]['id'])->json('data.points'))->toHaveCount(4);
});
