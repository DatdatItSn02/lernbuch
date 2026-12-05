<?php

use App\Http\Middleware\KhachXemThu;
use App\Support\Ai\BoNoi\LoiBoNoi;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\PromptBan2;
use App\Support\Viet\DeViet;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

// G5 tuần 6, mục tự kiểm 5, 6 (AI giả): nộp bài viết cho AI chấm từng tiêu chí; các trường hợp bị từ chối không gọi AI, không lưu.

beforeEach(function () {
    $this->seed();
    batAi();
    $this->u = nguoiHocAi();
    $this->de = taoDeViet();
    $this->actingAs($this->u);
});

function nopViet(int $de, string $chu): TestResponse
{
    return test()->postJson("/api/v1/viet/{$de}/nop", ['text' => $chu]);
}

/** Câu trả lời AI cho loại write, tự soạn. */
function chamAi(array $tieuChi): string
{
    return (string) json_encode(['criteria' => $tieuChi, 'errors' => [], 'corrected' => 'x', 'summary' => 'y', 'tips' => []], JSON_UNESCAPED_UNICODE);
}

it('nộp: 201, điểm từng tiêu chí và tổng, attempt tăng, dòng lưu đúng cột, result có ảnh chụp tiêu chí; AI nhận đúng đề', function () {
    $r = nopViet($this->de, BAI_VIET_MAU)->assertCreated();
    expect($r->json('data.score'))->toBe(16)->and($r->json('data.max'))->toBe(20)->and($r->json('data.attempt'))->toBe(1)
        ->and(array_column($r->json('data.criteria'), 'score'))->toBe([4, 4, 4, 4])
        ->and($r->json('data.criteria.0'))->toBe(['code' => 'task', 'name' => 'Đúng yêu cầu đề', 'max' => 5, 'score' => 4, 'comment' => 'Nhận xét (AI giả) cho task.'])
        ->and($r->json('data.errors'))->toHaveCount(1)->and($r->json('data.words'))->toBe(16)
        ->and($r->json('meta.used'))->toBe(1)->and($r->json('quota.used'))->toBe(1);

    $yc = aiGia()->daNhan[0];
    expect($yc->loai)->toBe('write')
        ->and($yc->nguoiDung)->toContain('<input>'.BAI_VIET_MAU.'</input>')
        ->and($yc->nguoiDung)->toContain('Schreiben Sie eine E-Mail an Ihre Freundin Lena.')
        ->and($yc->nguoiDung)->toContain('Warum schreiben Sie?; Wann ist die Party?')
        ->and($yc->nguoiDung)->toContain('grammar | Ngữ pháp và chính tả | tối đa 5 | Cấu trúc câu')
        ->and($yc->heThong)->toContain('trình độ người học A1');

    $dong = DB::table('ai_requests')->where('kind', 'write')->sole();
    expect([$dong->input_excerpt, $dong->context_type, (int) $dong->context_id])->toBe(['đề viết #'.$this->de, 'writing_task', $this->de])
        ->and(DB::table('ai_cache')->where('kind', 'write')->count())->toBe(0);
    $luu = DB::table('writing_submissions')->sole();
    expect([$luu->kind, (int) $luu->task_id, (int) $luu->attempt, (int) $luu->score, (int) $luu->score_max, $luu->card_id, $luu->verdict, (int) $luu->ai_request_id])
        ->toBe(['exam_writing', $this->de, 1, 16, 20, null, null, (int) $dong->id])
        ->and(json_decode((string) $luu->result, true)['criteria'][3]['name'])->toBe('Ngữ pháp và chính tả');

    $r2 = nopViet($this->de, BAI_VIET_MAU.' Deshalb komme ich.')->assertCreated();
    expect($r2->json('data.score'))->toBe(20)->and($r2->json('data.attempt'))->toBe(2)->and($r2->json('data.errors'))->toBe([]);
});

it('đề chưa xếp cấp dùng trình độ của người học; điểm vượt tối đa bị cắt; mã lạ bị bỏ; AI trả trùng mã lấy cái đầu', function () {
    $de = taoDeViet(['level' => null]);
    aiGia()->kich([chamAi([
        ['code' => 'task', 'score' => 9, 'comment' => 'a'], ['code' => 'task', 'score' => 1, 'comment' => 'b'], ['code' => 'la', 'score' => 3, 'comment' => 'c'],
        ['code' => 'coherence', 'score' => 2, 'comment' => 'd'], ['code' => 'vocab', 'score' => 3, 'comment' => 'e'], ['code' => 'grammar', 'score' => 0, 'comment' => 'f'],
    ])]);

    $r = nopViet($de, BAI_VIET_MAU)->assertCreated();
    expect(array_column($r->json('data.criteria'), 'code'))->toBe(['task', 'coherence', 'vocab', 'grammar'])
        ->and(array_column($r->json('data.criteria'), 'score'))->toBe([5, 2, 3, 0])
        ->and($r->json('data.score'))->toBe(10);
});

it('AI thiếu một tiêu chí, JSON hỏng, bộ nối lỗi: báo lỗi, không lưu bài, không trừ writing_daily', function () {
    aiGia()->kich([
        chamAi([['code' => 'task', 'score' => 3, 'comment' => 'a']]),
        '{hỏng',
        new LoiBoNoi(LoiBoNoi::CAU_HINH, 'x'),
    ]);

    nopViet($this->de, BAI_VIET_MAU)->assertStatus(502)->assertJsonPath('code', 'ai_tra_loi_hong');
    nopViet($this->de, BAI_VIET_MAU)->assertStatus(502)->assertJsonPath('code', 'ai_tra_loi_hong');
    nopViet($this->de, BAI_VIET_MAU)->assertJsonPath('code', 'ai_loi_cau_hinh');
    expect(DB::table('writing_submissions')->count())->toBe(0)
        ->and($this->getJson("/api/v1/viet/{$this->de}")->json('data.quota.used'))->toBe(0);
});

it('lần thứ 11 xoá lần cũ nhất; giữ 10 lần mới nhất', function () {
    DB::table('plan_entitlements')->where('entitlement_code', 'writing_daily')->update(['value' => '-1']);
    for ($i = 1; $i <= 11; $i++) {
        nopViet($this->de, BAI_VIET_MAU." Nummer {$i}.")->assertCreated();
        $this->travel(61)->seconds();
    }

    expect(DB::table('writing_submissions')->orderBy('attempt')->pluck('attempt')->all())->toBe(range(2, 11));
});

it('từ chối, không gọi AI, không lưu: chữ sai, dưới 10 từ, bài chưa sửa, khách', function () {
    foreach (['', '   ', '!!! ??? ...', str_repeat('a', 2501)] as $chu) {
        nopViet($this->de, $chu)->assertUnprocessable()->assertJsonValidationErrors(['text']);
    }
    nopViet($this->de, 'Eins zwei drei vier fünf sechs sieben acht neun.')->assertUnprocessable()
        ->assertJsonValidationErrors(['text' => 'Bài cần ít nhất 10 từ.']);
    expect(aiGia()->daNhan)->toBe([]);

    nopViet($this->de, BAI_VIET_MAU)->assertCreated();
    nopViet($this->de, str_replace("\n", "   \n", BAI_VIET_MAU)."\n\n")->assertUnprocessable()->assertJsonPath('code', 'viet_chua_sua');
    expect(aiGia()->daNhan)->toHaveCount(1)->and(DB::table('writing_submissions')->count())->toBe(1);

    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    nopViet($this->de, BAI_VIET_MAU)->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    expect(aiGia()->daNhan)->toHaveCount(1);
});

it('hết writing_daily: 429 kèm limit, reset_at; qua ngày mới của người học thì nộp được', function () {
    datGoiMo(false);
    nopViet($this->de, BAI_VIET_MAU)->assertCreated();
    nopViet($this->de, BAI_VIET_MAU.' Noch ein Satz.')->assertStatus(429)->assertJsonPath('code', 'viet_het_luot')->assertJsonPath('limit', 1)
        ->assertJsonPath('message', 'Hôm nay bạn đã dùng hết 1 lượt chấm bài viết.');
    expect(aiGia()->daNhan)->toHaveCount(1);

    $this->travel(1)->days();
    nopViet($this->de, BAI_VIET_MAU.' Noch ein Satz.')->assertCreated();
});

it('năm ca cổng AI và hết ai_daily: đúng mã, không gọi AI, không lưu', function () {
    $ca = [
        'ai_tam_tat' => [fn () => nguoiHocAi(), 503, fn () => CaiDatAi::luu(['enabled' => false], null)],
        'ai_chua_mo' => [fn () => nguoiHocAi(thu: false), 403, null],
        'ai_can_ngay_sinh' => [fn () => nguoiHocAi(['birth_date' => null]), 403, null],
        'ai_chua_du_tuoi' => [fn () => nguoiHocAi(['birth_date' => now()->subYears(17)->startOfDay()->getTimestamp()]), 403, null],
        'ai_can_dong_y' => [fn () => nguoiHocAi(dongY: false), 403, null],
        'ai_het_luot' => [fn () => nguoiHocAi(), 429, fn () => dongAi(auth()->user(), 50)],
    ];

    foreach ($ca as $ma => [$tao, $http, $truoc]) {
        batAi();
        $this->actingAs($tao());

        if ($truoc !== null) {
            $truoc();
        }

        nopViet($this->de, BAI_VIET_MAU)->assertStatus($http)->assertJsonPath('code', $ma);
    }

    expect(aiGia()->daNhan)->toBe([])->and(DB::table('writing_submissions')->count())->toBe(0);
});

it('sửa tiêu chí của đề sau khi nộp: bài cũ vẫn trả tiêu chí cũ', function () {
    $bai = (int) nopViet($this->de, BAI_VIET_MAU)->assertCreated()->json('data.id');
    DB::table('writing_tasks')->where('id', $this->de)->update(['criteria' => json_encode(DeViet::docTieuChi('moi | Mới | 10')[0])]);

    $b = $this->getJson("/api/v1/viet/{$this->de}/bai/{$bai}")->assertOk()->json('data');
    expect(array_column($b['criteria'], 'code'))->toBe(['task', 'coherence', 'vocab', 'grammar'])->and($b['max'])->toBe(20)
        ->and($this->getJson("/api/v1/viet/{$this->de}")->json('data.max'))->toBe(10);
});

it('lời nhắc write của seed.sql giống hệt migration; đang dùng, 4000 token', function () {
    $m = require database_path('migrations/2027_02_23_000002_prompt_cham_viet.php');
    $p = DB::table('ai_prompts')->where('kind', 'write')->sole();
    expect($p->system_prompt)->toBe(PromptBan2::DAU.$m::SHAPE)
        ->and($p->user_template)->toBe($m::MAU)
        ->and((int) $p->max_tokens)->toBe(4000)->and((int) $p->is_active)->toBe(1);
});
