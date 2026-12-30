<?php

use App\Http\Middleware\KhachXemThu;
use App\Support\Noi\NgheTam;
use App\Support\PhatAm\BoChamGia;
use App\Support\PhatAm\CaiDatPhatAm;
use App\Support\PhatAm\HanMucPhatAm;
use App\Support\PhatAm\KetQuaNhanChu;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

// Đề thi thử đợt 26 (docs/viec-de-thi-dot-26.md mục 4b, 5.6): POST noi/{id}/nghe-tam nhận chữ một đoạn ghi âm ngắn trong lúc
// người học đang nói. Không phải lượt chấm: không trừ lượt, không lưu âm thanh hay chữ; chỉ ghi số mili giây đã gửi Azure.

beforeEach(function () {
    $this->seed();
    batAi();
    $this->u = nguoiHocAi();
    $this->de = taoDeNoi();
    $this->actingAs($this->u);
});

function ngheTam(int $de, string $audio, int $seq = 0): TestResponse
{
    return test()->postJson("/api/v1/noi/{$de}/nghe-tam", ['audio' => $audio, 'seq' => $seq]);
}

it('một đoạn có tiếng: 200, đúng thứ tự và chữ; Azure nhận file một lần; không lượt nói, không nhật ký AI, chỉ ghi số mili giây', function () {
    $r = ngheTam($this->de, wav64(), 3)->assertOk();
    expect($r->json())->toBe(['data' => ['seq' => 3, 'text' => BoChamGia::CHU_NGAN]])
        ->and(chamGia()->daNhan)->toHaveCount(1)
        ->and(chamGia()->daNhan[0])->toBe(['wav' => base64_decode(wav64()), 'cauMau' => ''])
        ->and(aiGia()->daNhan)->toBe([])
        ->and(DB::table('ai_requests')->count())->toBe(0);

    $dong = DB::table('speaking_attempts')->sole();
    expect([(int) $dong->user_id, (int) $dong->task_id, $dong->provider, $dong->status, (int) $dong->azure_ms])->toBe([(int) $this->u->id, $this->de, 'azure', 'live', 2000])
        ->and([$dong->attempt, $dong->transcript, $dong->result, $dong->overall_score, $dong->audio_ms])->toBe([null, null, null, null, null])
        ->and(HanMucPhatAm::giayThangNay())->toBe(2);

    // Không phải một lượt nói: đề vẫn chưa có lượt nào, lượt trong ngày còn nguyên
    $d = $this->getJson("/api/v1/noi/{$this->de}")->json('data');
    expect($d['submissions'])->toBe([])->and($d['latest'])->toBeNull()->and($d['quota']['used'])->toBe(0);
});

it('các đoạn trong một ngày cộng vào một dòng; sang ngày mới (UTC) là dòng mới; đề khác, người khác có dòng riêng', function () {
    // Đi tới (không lùi): đề vừa tạo có published_at là bây giờ
    $this->travelTo(now('UTC')->addDay()->setTime(10, 0));
    ngheTam($this->de, wav64(2.0), 0)->assertOk();
    ngheTam($this->de, wav64(5.0), 1)->assertOk()->assertJsonPath('data.text', BoChamGia::CHU_NGAN.BoChamGia::CHU_THEM);
    expect(DB::table('speaking_attempts')->count())->toBe(1)
        ->and((int) DB::table('speaking_attempts')->value('azure_ms'))->toBe(7000)
        ->and(HanMucPhatAm::giayThangNay())->toBe(7);

    $khac = taoDeNoi(['title' => 'Einkaufen']);
    ngheTam($khac, wav64(1.0))->assertOk();
    $this->actingAs(nguoiHocAi());
    ngheTam($this->de, wav64(1.0))->assertOk();
    expect(DB::table('speaking_attempts')->where('status', 'live')->count())->toBe(3);

    $this->actingAs($this->u);
    $this->travelTo(now('UTC')->addDay()->setTime(0, 0, 5));
    ngheTam($this->de, wav64(3.0))->assertOk();
    expect(DB::table('speaking_attempts')->where('user_id', $this->u->id)->where('task_id', $this->de)->orderBy('id')->pluck('azure_ms')->map(fn ($v) => (int) $v)->all())
        ->toBe([7000, 3000]);
});

it('không trừ lượt bài nói: sau nhiều đoạn, lượt chấm vẫn là lượt 1 và chỉ lượt chấm được đếm', function () {
    datGoiMo(false);

    foreach (range(0, 4) as $i) {
        ngheTam($this->de, wav64(), $i)->assertOk();
    }

    $r = $this->postJson("/api/v1/noi/{$this->de}/nop", ['audio' => wav64()])->assertCreated();
    expect($r->json('data.attempt'))->toBe(1)->and($r->json('quota'))->toMatchArray(['limit' => 1, 'used' => 1])
        ->and(DB::table('speaking_attempts')->where('status', 'ok')->count())->toBe(1)
        // Năm đoạn 2 giây, rồi lượt chấm gửi Azure hai lần
        ->and(HanMucPhatAm::giayThangNay())->toBe(14);
    $d = $this->getJson("/api/v1/noi/{$this->de}")->json('data');
    expect(array_column($d['submissions'], 'attempt'))->toBe([1]);
});

it('im lặng: chữ rỗng, không gọi Azure, không ghi gì; Azure không nghe ra: chữ rỗng, vẫn tính giây', function () {
    ngheTam($this->de, wav64(2.0, 0), 1)->assertOk()->assertExactJson(['data' => ['seq' => 1, 'text' => '']]);
    expect(chamGia()->daNhan)->toBe([])->and(DB::table('speaking_attempts')->count())->toBe(0);

    chamGia()->kichNhan([KetQuaNhanChu::rong('silence')]);
    ngheTam($this->de, wav64(), 2)->assertOk()->assertExactJson(['data' => ['seq' => 2, 'text' => '']]);
    expect((int) DB::table('speaking_attempts')->sole()->azure_ms)->toBe(2000);
});

it('Azure lỗi: 503; đã gửi thì vẫn tính giây, chưa gửi thì không', function () {
    chamGia()->kichNhan([KetQuaNhanChu::loi('http'), KetQuaNhanChu::loi('timeout', false)]);

    ngheTam($this->de, wav64())->assertStatus(503)->assertJsonPath('code', 'phat_am_loi_tam_thoi');
    expect((int) DB::table('speaking_attempts')->sole()->azure_ms)->toBe(2000);
    ngheTam($this->de, wav64())->assertStatus(503)->assertJsonPath('code', 'phat_am_loi_tam_thoi');
    expect((int) DB::table('speaking_attempts')->sole()->azure_ms)->toBe(2000);
});

it('chữ Azure trả về được cắt gọn và giới hạn độ dài', function () {
    chamGia()->kichNhan([KetQuaNhanChu::co('  Guten Tag.  '), KetQuaNhanChu::co(str_repeat('ä', 700))]);

    ngheTam($this->de, wav64())->assertOk()->assertJsonPath('data.text', 'Guten Tag.');
    expect(mb_strlen(ngheTam($this->de, wav64())->assertOk()->json('data.text')))->toBe(NgheTam::CHU_TOI_DA);
});

it('thân sai: thiếu audio, thiếu hoặc sai seq 422; file hỏng, quá dài, quá ngắn 422 đúng mã; không gọi Azure, không ghi gì', function () {
    $duong = "/api/v1/noi/{$this->de}/nghe-tam";
    $this->postJson($duong, ['seq' => 0])->assertUnprocessable()->assertJsonValidationErrors('audio');
    $this->postJson($duong, ['audio' => wav64()])->assertUnprocessable()->assertJsonValidationErrors('seq');

    foreach ([-1, NgheTam::THU_TU_TOI_DA + 1, 'a', 1.5] as $seq) {
        $this->postJson($duong, ['audio' => wav64(), 'seq' => $seq])->assertUnprocessable()->assertJsonValidationErrors('seq');
    }

    ngheTam($this->de, wav64(1.0), NgheTam::THU_TU_TOI_DA)->assertOk();
    chamGia()->daNhan = [];
    DB::table('speaking_attempts')->delete();

    ngheTam($this->de, 'không phải base64 !!!')->assertUnprocessable()->assertJsonPath('code', 'phat_am_sai_dinh_dang');
    ngheTam($this->de, base64_encode('RIFFxxxxWAVE'))->assertUnprocessable()->assertJsonPath('code', 'phat_am_sai_dinh_dang');
    ngheTam($this->de, base64_encode(wavMau(2.0, 8000, 44100)))->assertUnprocessable()->assertJsonPath('code', 'phat_am_sai_dinh_dang');
    ngheTam($this->de, wav64(9.0))->assertUnprocessable()->assertJsonPath('code', 'phat_am_qua_dai');
    ngheTam($this->de, wav64(0.2))->assertUnprocessable()->assertJsonPath('code', 'nghe_tam_qua_ngan')->assertJsonPath('message', 'Đoạn ghi âm ngắn quá.');
    // Đúng 8 giây còn nhận, đúng 0,3 giây còn nhận
    ngheTam($this->de, wav64(8.0))->assertOk();
    ngheTam($this->de, wav64(0.3))->assertOk();
    expect(chamGia()->daNhan)->toHaveCount(2);
});

it('chạm trần tháng của chữ tạm: 429, không gọi Azure; lượt chấm vẫn chạy', function () {
    $tran = NgheTam::tranGiay();
    expect($tran)->toBe(intdiv(CaiDatPhatAm::tatCa()['switch_at_seconds'] * 4, 5))->and($tran)->toBeGreaterThan(0);
    $dong = ['user_id' => $this->u->id, 'task_id' => $this->de, 'provider' => 'azure', 'status' => 'old', 'created_at' => time()];
    $id = DB::table('speaking_attempts')->insertGetId([...$dong, 'azure_ms' => ($tran - 1) * 1000]);

    ngheTam($this->de, wav64(1.0))->assertOk();
    expect(HanMucPhatAm::giayThangNay())->toBe($tran);
    chamGia()->daNhan = [];

    ngheTam($this->de, wav64())->assertStatus(429)->assertJsonPath('code', 'nghe_tam_tam_tat')
        ->assertJsonPath('message', 'Phần hiện chữ khi nói đang tạm tắt. App vẫn ghi âm và chấm như thường.');
    expect(chamGia()->daNhan)->toBe([]);
    $this->postJson("/api/v1/noi/{$this->de}/nop", ['audio' => wav64()])->assertCreated();

    // Giây của tháng trước không tính
    DB::table('speaking_attempts')->where('id', '!=', $id)->delete();
    DB::table('speaking_attempts')->where('id', $id)->update(['azure_ms' => $tran * 1000, 'created_at' => now('UTC')->startOfMonth()->getTimestamp() - 10]);
    ngheTam($this->de, wav64())->assertOk();
});

it('bị từ chối như lượt chấm: chế độ trình duyệt 409, tắt 503, hết lượt nói 429, hết lượt AI 429; không gọi Azure', function () {
    CaiDatPhatAm::luu(['provider' => 'browser'], null);
    ngheTam($this->de, wav64())->assertStatus(409)->assertJsonPath('code', 'phat_am_doi_che_do');
    CaiDatPhatAm::luu(['provider' => 'off'], null);
    ngheTam($this->de, wav64())->assertStatus(503)->assertJsonPath('code', 'phat_am_tam_tat');
    CaiDatPhatAm::luu(['provider' => 'azure'], null);

    datGoiMo(false);
    $this->postJson("/api/v1/noi/{$this->de}/nop", ['audio' => wav64()])->assertCreated();
    chamGia()->daNhan = [];
    ngheTam($this->de, wav64())->assertStatus(429)->assertJsonPath('code', 'noi_het_luot');

    datGoiMo(true);
    dongAi($this->u, 50);
    ngheTam($this->de, wav64())->assertStatus(429)->assertJsonPath('code', 'ai_het_luot');
    expect(chamGia()->daNhan)->toBe([])->and(DB::table('speaking_attempts')->where('status', 'live')->count())->toBe(0);
});

it('AI chưa sẵn sàng (chưa đồng ý, chưa mở cho người này): 403 đúng mã; khách chỉ xem: 403', function () {
    $this->actingAs(nguoiHocAi(dongY: false));
    ngheTam($this->de, wav64())->assertForbidden()->assertJsonPath('code', 'ai_can_dong_y');
    $this->actingAs(nguoiHocAi(thu: false));
    ngheTam($this->de, wav64())->assertForbidden()->assertJsonPath('code', 'ai_chua_mo');

    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    ngheTam($this->de, wav64())->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    expect(chamGia()->daNhan)->toBe([])->and(DB::table('speaking_attempts')->count())->toBe(0);
});

it('đề nháp, đã ẩn, đã xoá: 404, không gọi Azure; đề nói dài cũng nhận', function () {
    foreach ([['status' => 'draft'], ['status' => 'archived'], ['deleted_at' => time()]] as $doi) {
        ngheTam(taoDeNoi($doi), wav64())->assertNotFound();
    }

    ngheTam(999999, wav64())->assertNotFound();
    expect(chamGia()->daNhan)->toBe([]);

    ngheTam(taoDeNoi(['kind' => 'long', 'min_seconds' => 60, 'long_seconds' => 180]), wav64())->assertOk()->assertJsonPath('data.text', BoChamGia::CHU_NGAN);
});

it('giới hạn tần suất: quá 60 đoạn một phút thì 429', function () {
    foreach (range(0, 59) as $i) {
        ngheTam($this->de, wav64(0.5, 0), $i)->assertOk();
    }

    ngheTam($this->de, wav64(0.5, 0), 60)->assertStatus(429)->assertJsonPath('code', 'qua_nhieu_lan');
});
