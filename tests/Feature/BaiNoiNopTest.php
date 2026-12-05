<?php

use App\Http\Middleware\KhachXemThu;
use App\Support\Ai\BoNoi\LoiBoNoi;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\PromptBan2;
use App\Support\PhatAm\BoChamGia;
use App\Support\PhatAm\CaiDatPhatAm;
use App\Support\PhatAm\HanMucPhatAm;
use App\Support\PhatAm\KetQuaCham;
use App\Support\PhatAm\KetQuaNhanChu;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

// G5 tuần 7, mục tự kiểm 5 đến 8 (bộ chấm giả, AI giả): nộp bài nói có ghi âm và bản dự phòng; các trường hợp bị từ chối.

beforeEach(function () {
    $this->seed();
    batAi();
    $this->u = nguoiHocAi();
    $this->de = taoDeNoi();
    $this->actingAs($this->u);
});

function nopNoi(int $de, string $audio): TestResponse
{
    return test()->postJson("/api/v1/noi/{$de}/nop", ['audio' => $audio]);
}

function nopNoiDuPhong(int $de, string $chu): TestResponse
{
    return test()->postJson("/api/v1/noi/{$de}/nop/du-phong", ['heard' => $chu]);
}

it('nộp có ghi âm: 201, lời chép, năm điểm, Azure nhận file hai lần (lần hai câu mẫu là lời chép), Gemini nhận đúng đề', function () {
    $r = nopNoi($this->de, wav64())->assertCreated();
    expect($r->json('data.transcript'))->toBe(BoChamGia::CHU_NGAN)
        ->and($r->json('data.scores'))->toBe(['overall' => 78, 'pron' => 92, 'fluency' => 88, 'vocab' => 70, 'grammar' => 60])
        ->and($r->json('data.attempt'))->toBe(1)->and($r->json('data.provider'))->toBe('azure')
        ->and(array_keys($r->json('data.words.0')))->toBe(['word', 'score', 'error'])
        ->and($r->json('data.versions.simple'))->toBe(['de' => 'Ich heiße Anna.', 'vi' => 'Tôi tên là Anna.'])
        ->and($r->json('data.errors'))->toHaveCount(1)
        ->and($r->json('quota.used'))->toBe(1);

    expect(chamGia()->daNhan)->toHaveCount(2)
        ->and(chamGia()->daNhan[0]['cauMau'])->toBe('')
        ->and(chamGia()->daNhan[1]['cauMau'])->toBe(BoChamGia::CHU_NGAN)
        ->and(chamGia()->daNhan[0]['wav'])->toBe(base64_decode(wav64()));

    $yc = aiGia()->daNhan[0];
    expect($yc->loai)->toBe('speak')
        ->and($yc->nguoiDung)->toContain('<input>'.BoChamGia::CHU_NGAN.'</input>')
        ->and($yc->nguoiDung)->toContain('Stellen Sie sich vor.')
        ->and($yc->nguoiDung)->toContain('Wie heißen Sie?; Woher kommen Sie?')
        ->and($yc->heThong)->toContain('trình độ người học A1');

    $dong = DB::table('speaking_attempts')->sole();
    expect([$dong->status, (int) $dong->audio_ms, (int) $dong->azure_ms, (int) $dong->overall_score])->toBe(['ok', 2000, 4000, 78]);
    $pron = DB::table('ai_requests')->where('kind', 'pron')->sole();
    expect([$pron->context_type, (int) $pron->context_id, $pron->input_excerpt, $pron->status])->toBe(['speaking_task', $this->de, 'đề nói #'.$this->de, 'ok']);
    $speak = DB::table('ai_requests')->where('kind', 'speak')->sole();
    expect($speak->input_excerpt)->toBe('đề nói #'.$this->de)->and((int) $dong->ai_request_id)->toBe((int) $speak->id)
        ->and(DB::table('ai_requests')->where('input_excerpt', 'like', '%Anna%')->count())->toBe(0)
        ->and(HanMucPhatAm::giayThangNay())->toBe(4);

    $r2 = nopNoi($this->de, wav64(5.0))->assertCreated();
    expect($r2->json('data.scores'))->toBe(['overall' => 90, 'pron' => 92, 'fluency' => 88, 'vocab' => 90, 'grammar' => 90])
        ->and($r2->json('data.attempt'))->toBe(2)->and($r2->json('data.errors'))->toBe([]);
});

it('chấm phát âm lỗi: vẫn 201, hai điểm Azure null, tổng tính trên hai điểm còn lại', function () {
    chamGia()->kich([KetQuaCham::loi('http')]);

    $r = nopNoi($this->de, wav64())->assertCreated();
    expect($r->json('data.scores'))->toBe(['overall' => 65, 'pron' => null, 'fluency' => null, 'vocab' => 70, 'grammar' => 60])
        ->and($r->json('data.words'))->toBe([])
        ->and(DB::table('ai_requests')->where('kind', 'pron')->value('status'))->toBe('error');
});

it('file im lặng: 422, không gọi Azure, không ghi dòng', function () {
    nopNoi($this->de, wav64(2.0, 0))->assertUnprocessable()->assertJsonPath('code', 'noi_khong_nghe');
    expect(chamGia()->daNhan)->toBe([])->and(DB::table('speaking_attempts')->count())->toBe(0);
});

it('Azure không nghe ra hoặc lời chép 2 từ: 422, dòng empty có azure_ms, không gọi Gemini', function (KetQuaNhanChu $nhan) {
    chamGia()->kichNhan([$nhan]);

    nopNoi($this->de, wav64())->assertUnprocessable()->assertJsonPath('code', 'noi_khong_nghe');
    $dong = DB::table('speaking_attempts')->sole();
    expect([$dong->status, (int) $dong->azure_ms, $dong->transcript])->toBe(['empty', 2000, null])
        ->and(aiGia()->daNhan)->toBe([])->and(chamGia()->daNhan)->toHaveCount(1);
})->with([
    'không nghe ra' => [KetQuaNhanChu::rong('silence')],
    'hai từ' => [KetQuaNhanChu::co('Hallo Anna.')],
]);

it('Azure lỗi: 503, dòng error', function () {
    chamGia()->kichNhan([KetQuaNhanChu::loi('http')]);

    nopNoi($this->de, wav64())->assertStatus(503)->assertJsonPath('code', 'phat_am_loi_tam_thoi');
    expect(DB::table('speaking_attempts')->value('status'))->toBe('error')->and(aiGia()->daNhan)->toBe([]);
});

it('Gemini hỏng: 502, dòng error có azure_ms, không trừ speaking_daily', function () {
    aiGia()->kich(['{hỏng']);

    nopNoi($this->de, wav64())->assertStatus(502)->assertJsonPath('code', 'ai_tra_loi_hong');
    $dong = DB::table('speaking_attempts')->sole();
    expect([$dong->status, (int) $dong->azure_ms])->toBe(['error', 4000])
        ->and($this->getJson("/api/v1/noi/{$this->de}")->json('data.quota.used'))->toBe(0);
});

it('hết speaking_daily và hết ai_daily: 429, không gọi Azure', function () {
    datGoiMo(false);
    nopNoi($this->de, wav64())->assertCreated();
    chamGia()->daNhan = [];
    nopNoi($this->de, wav64())->assertStatus(429)->assertJsonPath('code', 'noi_het_luot')->assertJsonPath('limit', 1)
        ->assertJsonPath('message', 'Hôm nay bạn đã dùng hết 1 lượt chấm bài nói.');
    expect(chamGia()->daNhan)->toBe([]);

    datGoiMo(true);
    dongAi($this->u, 50);
    nopNoi($this->de, wav64())->assertStatus(429)->assertJsonPath('code', 'ai_het_luot');
    expect(chamGia()->daNhan)->toBe([]);
});

it('chế độ trình duyệt gọi route ghi âm 409; tắt 503; file dài hơn số giây của đề 422; khách 403', function () {
    CaiDatPhatAm::luu(['provider' => 'browser'], null);
    nopNoi($this->de, wav64())->assertStatus(409)->assertJsonPath('code', 'phat_am_doi_che_do');
    CaiDatPhatAm::luu(['provider' => 'off'], null);
    nopNoi($this->de, wav64())->assertStatus(503)->assertJsonPath('code', 'phat_am_tam_tat');
    CaiDatPhatAm::luu(['provider' => 'azure'], null);

    $ngan = taoDeNoi(['max_seconds' => 10]);
    nopNoi($ngan, wav64(12.0))->assertUnprocessable()->assertJsonPath('code', 'phat_am_qua_dai');
    expect(chamGia()->daNhan)->toBe([]);

    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    nopNoi($this->de, wav64())->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    expect(DB::table('speaking_attempts')->count())->toBe(0);
});

it('năm ca cổng AI: đúng mã, không gọi Azure, không gọi AI', function () {
    $ca = [
        'ai_tam_tat' => [fn () => nguoiHocAi(), 503, fn () => CaiDatAi::luu(['enabled' => false], null)],
        'ai_chua_mo' => [fn () => nguoiHocAi(thu: false), 403, null],
        'ai_can_ngay_sinh' => [fn () => nguoiHocAi(['birth_date' => null]), 403, null],
        'ai_chua_du_tuoi' => [fn () => nguoiHocAi(['birth_date' => now()->subYears(17)->startOfDay()->getTimestamp()]), 403, null],
        'ai_can_dong_y' => [fn () => nguoiHocAi(dongY: false), 403, null],
    ];

    foreach ($ca as $ma => [$tao, $http, $truoc]) {
        batAi();
        $this->actingAs($tao());

        if ($truoc !== null) {
            $truoc();
        }

        nopNoi($this->de, wav64())->assertStatus($http)->assertJsonPath('code', $ma);
    }

    expect(chamGia()->daNhan)->toBe([])->and(aiGia()->daNhan)->toBe([]);
});

it('bản dự phòng: 201, provider browser, hai điểm Azure null, không gọi bộ chấm, không có dòng pron', function () {
    CaiDatPhatAm::luu(['provider' => 'browser'], null);

    $r = nopNoiDuPhong($this->de, 'Ich heiße Anna und ich komme aus Vietnam, weil ich Deutsch lerne.')->assertCreated();
    expect($r->json('data.provider'))->toBe('browser')
        ->and($r->json('data.scores'))->toBe(['overall' => 90, 'pron' => null, 'fluency' => null, 'vocab' => 90, 'grammar' => 90])
        ->and(chamGia()->daNhan)->toBe([])
        ->and(DB::table('ai_requests')->where('kind', 'pron')->count())->toBe(0)
        ->and(DB::table('speaking_attempts')->value('azure_ms'))->toBeNull();

    foreach (['', '!!! ???', str_repeat('a', 2001), 'Hallo Anna'] as $chu) {
        nopNoiDuPhong($this->de, $chu)->assertUnprocessable();
    }
    expect(DB::table('speaking_attempts')->count())->toBe(1);

    CaiDatPhatAm::luu(['provider' => 'azure'], null);
    nopNoiDuPhong($this->de, 'Ich heiße Anna und komme aus Vietnam.')->assertStatus(409);
});

it('lượt thứ 11 làm lượt cũ nhất thành old: mất lời chép và kết quả, còn azure_ms; không trả lượt old', function () {
    DB::table('plan_entitlements')->where('entitlement_code', 'speaking_daily')->update(['value' => '-1']);
    batAi(['trial_daily_cap' => 100]);

    for ($i = 1; $i <= 11; $i++) {
        nopNoi($this->de, wav64())->assertCreated();
        $this->travel(61)->seconds();
    }

    $cu = DB::table('speaking_attempts')->orderBy('id')->first();
    expect([$cu->status, $cu->transcript, $cu->result, (int) $cu->azure_ms])->toBe(['old', null, null, 4000])
        ->and(DB::table('speaking_attempts')->where('status', 'ok')->count())->toBe(10);
    $d = $this->getJson("/api/v1/noi/{$this->de}")->json('data');
    expect(array_column($d['submissions'], 'attempt'))->toBe(range(11, 2));
    $this->getJson("/api/v1/noi/{$this->de}/luot/{$cu->id}")->assertNotFound();
});

it('lời nhắc speak của seed.sql giống hệt migration; đang dùng, 3500 token', function () {
    $m = require database_path('migrations/2027_03_02_000002_prompt_cham_noi.php');
    $p = DB::table('ai_prompts')->where('kind', 'speak')->sole();
    expect($p->system_prompt)->toBe(PromptBan2::DAU.$m::SHAPE)
        ->and($p->user_template)->toBe($m::MAU)
        ->and((int) $p->max_tokens)->toBe(3500)->and((int) $p->is_active)->toBe(1);
});

it('AI giả không được, bộ nối lỗi cấu hình: 503, dòng error', function () {
    aiGia()->kich([new LoiBoNoi(LoiBoNoi::CAU_HINH, 'x')]);

    nopNoi($this->de, wav64())->assertStatus(503)->assertJsonPath('code', 'ai_loi_cau_hinh');
    expect(DB::table('speaking_attempts')->value('status'))->toBe('error');
});
