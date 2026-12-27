<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G5 tuần 6, mục tự kiểm 3, 4: thư viện đề viết (chỉ đề đã xuất bản, xếp đúng, lần nộp theo từng người) và xem một bài nộp.

beforeEach(function () {
    $this->seed();
    $this->actingAs($this->u = User::factory()->create());
});

/** Một bài nộp theo đề, ghi thẳng vào database. */
function baiNopMau(int $userId, int $deId, int $lan, int $diem = 16, array $doi = []): int
{
    return (int) DB::table('writing_submissions')->insertGetId([
        'user_id' => $userId, 'kind' => 'exam_writing', 'content' => "Bài lần {$lan}", 'task_id' => $deId, 'attempt' => $lan,
        'score' => $diem, 'score_max' => 20, 'word_count' => 3, 'created_at' => 1000 + $lan,
        'result' => json_encode(['criteria' => [['code' => 'task', 'name' => 'Đúng yêu cầu đề', 'max' => 5, 'score' => 4, 'comment' => 'Tốt.']],
            'errors' => [], 'corrected' => "Bài lần {$lan}", 'summary' => 'Ổn.', 'tips' => ['Viết thêm.']], JSON_UNESCAPED_UNICODE),
        ...$doi,
    ]);
}

it('danh sách: chỉ đề đã xuất bản; xếp theo cấp (chưa xếp cấp cuối), thứ tự, mã; attempts và last theo từng người', function () {
    $c = taoDeViet(['title' => 'C', 'level' => null]);
    $b = taoDeViet(['title' => 'B', 'level' => 2]);
    $a2 = taoDeViet(['title' => 'A2', 'level' => 1, 'sort' => 5]);
    $a1 = taoDeViet(['title' => 'A1', 'level' => 1, 'sort' => 1, 'min_words' => 40]);
    taoDeViet(['title' => 'Nháp', 'status' => 'draft']);
    baiNopMau($this->u->id, $a1, 1, 12);
    baiNopMau($this->u->id, $a1, 2, 18);
    baiNopMau(User::factory()->create()->id, $b, 1);
    DB::table('writing_submissions')->insert(['user_id' => $this->u->id, 'kind' => 'sentence', 'content' => 'x', 'created_at' => 1]);

    $ds = $this->getJson('/api/v1/viet')->assertOk()->json('data');
    expect(array_column($ds, 'id'))->toBe([$a1, $a2, $b, $c])
        ->and($ds[0])->toBe(['id' => $a1, 'title' => 'A1', 'level' => 'A1', 'min_words' => 40, 'max_words' => null, 'kind' => 'free',
            'preview' => ['Warum schreiben Sie?', 'Wann ist die Party?'], 'attempts' => 2, 'last' => ['score' => 18, 'max' => 20]])
        ->and($ds[2]['attempts'])->toBe(0)->and($ds[2]['last'])->toBeNull()
        ->and($ds[3]['level'])->toBeNull();
});

it('tờ giấy của đề ở danh sách: biểu mẫu là nhãn các ô, viết lại câu là câu đầu và từ cho sẵn, không lộ đáp án', function () {
    taoDeViet(['title' => 'Form', 'kind' => 'form', 'sort' => 1, 'points' => null, 'sample' => 'Costa', 'items' => json_encode([['id' => '1', 'label' => 'Familienname', 'key' => 'Costa'], ['id' => '2', 'label' => ' '], ['id' => '3', 'label' => 'Wohnort', 'key' => 'Köln']])]);
    taoDeViet(['title' => 'Um', 'kind' => 'rewrite', 'sort' => 2, 'points' => null, 'items' => json_encode([['id' => '1', 'sentence' => 'Es regnet.', 'keyword' => 'Regen', 'sample' => 'Der Regen fällt.'], ['id' => '2', 'sentence' => 'Zwei.', 'keyword' => 'b', 'sample' => 'c']])]);
    taoDeViet(['title' => 'Trống', 'sort' => 3, 'points' => null, 'items' => null]);

    $tl = $this->getJson('/api/v1/viet')->assertOk();
    expect(array_column($tl->json('data'), 'preview'))->toBe([['Familienname', 'Wohnort'], ['Es regnet.', 'Regen'], []])
        ->and($tl->getContent())->not->toContain('Costa')->not->toContain('Der Regen');
});

it('đề nháp, đã ẩn, đã xoá: không có trong danh sách và 404 ở cả ba route có {id}', function () {
    $nhap = taoDeViet(['status' => 'draft']);
    $an = taoDeViet(['status' => 'archived']);
    $xoa = taoDeViet(['deleted_at' => time()]);
    batAi();
    $this->actingAs(nguoiHocAi());

    expect($this->getJson('/api/v1/viet')->json('data'))->toBe([]);
    foreach ([$nhap, $an, $xoa, 999999] as $id) {
        $bai = baiNopMau(auth()->id(), $id, 1);
        $this->getJson("/api/v1/viet/{$id}")->assertNotFound();
        $this->getJson("/api/v1/viet/{$id}/bai/{$bai}")->assertNotFound();
        $this->postJson("/api/v1/viet/{$id}/nop", ['text' => BAI_VIET_MAU])->assertNotFound();
    }
    expect(aiGia()->daNhan)->toBe([]);
});

it('chi tiết: đủ khoá, tổng điểm tối đa, các lần nộp mới nhất trước, latest đầy đủ, quota theo gói', function () {
    datGoiMo(false);
    $de = taoDeViet(['sample' => "Liebe Lena,\nViele Grüße"]);
    baiNopMau($this->u->id, $de, 1, 12);
    $moi = baiNopMau($this->u->id, $de, 2, 18);

    $d = $this->getJson("/api/v1/viet/{$de}")->assertOk()->json('data');
    expect(array_keys($d))->toBe(['id', 'title', 'level', 'prompt', 'note', 'points', 'min_words', 'max_words', 'kind', 'criteria', 'max', 'sample', 'submissions', 'latest', 'quota'])
        ->and($d['points'])->toBe(['Warum schreiben Sie?', 'Wann ist die Party?'])
        ->and($d['max'])->toBe(20)->and($d['criteria'][0])->toBe(['code' => 'task', 'name' => 'Đúng yêu cầu đề', 'max' => 5, 'desc' => 'Viết đủ các ý của đề, đúng thể loại và người nhận.'])
        ->and($d['sample'])->toBe("Liebe Lena,\nViele Grüße")
        ->and(array_column($d['submissions'], 'attempt'))->toBe([2, 1])
        ->and($d['submissions'][0])->toBe(['id' => $moi, 'attempt' => 2, 'created_at' => 1002, 'words' => 3, 'score' => 18, 'max' => 20])
        ->and($d['latest']['text'])->toBe('Bài lần 2')->and($d['latest']['tips'])->toBe(['Viết thêm.'])
        ->and($d['quota']['limit'])->toBe(1)->and($d['quota']['used'])->toBe(0);

    datGoiMo(true);
    expect($this->getJson("/api/v1/viet/{$de}")->json('data.quota.limit'))->toBe(10);
});

it('khách xem thử xem được đề, không có lần nộp', function () {
    $de = taoDeViet();
    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    baiNopMau(auth()->id(), $de, 1);

    $d = $this->getJson("/api/v1/viet/{$de}")->assertOk()->json('data');
    expect($d['submissions'])->toBe([])->and($d['latest'])->toBeNull();
});

it('bài nộp của người khác, của đề khác, của Viết câu: 404', function () {
    $de = taoDeViet();
    $khac = taoDeViet(['title' => 'Khác']);
    $cuaToi = baiNopMau($this->u->id, $de, 1);
    $nguoiKhac = baiNopMau(User::factory()->create()->id, $de, 1);
    $deKhac = baiNopMau($this->u->id, $khac, 1);
    $vietCau = (int) DB::table('writing_submissions')->insertGetId(['user_id' => $this->u->id, 'kind' => 'sentence', 'content' => 'x', 'task_id' => $de, 'created_at' => 1]);

    foreach ([$nguoiKhac, $deKhac, $vietCau, 999999] as $bai) {
        $this->getJson("/api/v1/viet/{$de}/bai/{$bai}")->assertNotFound();
    }
    $b = $this->getJson("/api/v1/viet/{$de}/bai/{$cuaToi}")->assertOk()->json('data');
    expect(array_keys($b))->toBe(['id', 'attempt', 'created_at', 'text', 'words', 'score', 'max', 'criteria', 'errors', 'corrected', 'summary', 'tips'])
        ->and($b['criteria'][0]['comment'])->toBe('Tốt.');
});

it('đề mẫu của máy thử: chạy lại không nhân đôi; A1 có ba ý và bài mẫu, A2 không có', function () {
    NoiDungThuSeeder::baiNgheMau();
    NoiDungThuSeeder::deVietMau();
    NoiDungThuSeeder::deVietMau();

    $ds = $this->getJson('/api/v1/viet')->assertOk()->json('data');
    expect(array_column($ds, 'title'))->toBe(['E-Mail: Einladung zum Geburtstag', 'Meine Wohnung'])
        ->and(array_column($ds, 'level'))->toBe(['A1', 'A2']);
    $a1 = $this->getJson('/api/v1/viet/'.$ds[0]['id'])->json('data');
    $a2 = $this->getJson('/api/v1/viet/'.$ds[1]['id'])->json('data');
    expect($a1['points'])->toHaveCount(3)->and($a1['sample'])->toStartWith('Liebe Lena,')->and($a1['max'])->toBe(20)
        ->and($a2['points'])->toBe([])->and($a2['sample'])->toBeNull()->and($a2['note'])->toBeNull();
});
