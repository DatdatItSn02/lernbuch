<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Ai\BoNoi\LoiBoNoi;
use App\Support\Ai\BoNoi\TraLoiAi;
use App\Support\Ai\TuChoiAi;
use App\Support\Nghe\ChepLoiThoai;
use App\Support\Nghe\PhuDe\NguonPhuDeGia;
use App\Support\Nghe\PhuDe\TaiPhuDe;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

// G5 tuần 4, mục tự kiểm 12, 13 (AI giả): xin AI chép (công tắc, cổng AI, lượt ngày, trần, dòng pending, kết quả đã có);
// lệnh nền app:chep-loi-thoai (pending thành ok, thử lại một lần, lỗi, chạm trần, cắt 600 câu); API và Tải subtitle dùng bản AI.

beforeEach(function () {
    $this->seed();
    datGoiMo(false);
    batAi(['transcribe_enabled' => true]);
    config(['nghe.chep_ngay' => false]);
    $this->u = nguoiHocAi();
});

function maChep(User $u, string $video, bool $quanTri = false): string
{
    try {
        return ChepLoiThoai::xin($u, $video, $quanTri)['status'];
    } catch (TuChoiAi $e) {
        return $e->ma;
    }
}

function dongGemini(string $video = 'aaaaaaaaaaa'): ?stdClass
{
    return DB::table('video_subtitles')->where('video_id', $video)->where('provider', 'gemini')->first();
}

it('công tắc tắt: người học 503 chep_ai_tat, quản trị vẫn xin được; cổng AI chưa sẵn sàng bị từ chối đúng mã', function () {
    batAi(['transcribe_enabled' => false]);
    expect(maChep($this->u, 'aaaaaaaaaaa'))->toBe('chep_ai_tat')
        ->and(maChep(nhanVien('content_editor'), 'aaaaaaaaaaa', true))->toBe('pending');

    batAi(['transcribe_enabled' => true]);
    expect(maChep(User::factory()->create(), 'bbbbbbbbbbb'))->toBeIn(['ai_chua_mo', 'ai_can_ngay_sinh'])
        ->and(maChep(nguoiHocAi(dongY: false), 'bbbbbbbbbbb'))->toBe('ai_can_dong_y')
        ->and(dongGemini('bbbbbbbbbbb'))->toBeNull();
});

it('lần đầu tạo dòng pending; gọi lại vẫn pending, không thêm dòng; đã ok thì trả ngay, không tính lượt', function () {
    expect(maChep($this->u, 'aaaaaaaaaaa'))->toBe('pending')->and(maChep($this->u, 'aaaaaaaaaaa'))->toBe('pending')
        ->and(DB::table('video_subtitles')->where('provider', 'gemini')->count())->toBe(1)
        ->and(aiGia()->daNhan)->toBe([]);
    $d = dongGemini();
    expect([$d->status, (int) $d->attempts, (int) $d->created_by, $d->cues])->toBe(['pending', 0, $this->u->id, null]);

    Artisan::call('app:chep-loi-thoai');
    $kq = ChepLoiThoai::xin($this->u, 'aaaaaaaaaaa');
    expect($kq)->toBe(['status' => 'ok', 'transcript' => "0:00 Guten Morgen.\n0:03 Ich hätte gern einen Kaffee.\n0:07 Danke schön.", 'lang' => 'de',
        'wanted' => 'de', 'sentences' => 3, 'cached' => true, 'source' => 'ai']);

    // Gói miễn phí: 1 lượt mỗi ngày; video đã chép không tính
    $khac = nguoiHocAi();
    expect(maChep($khac, 'aaaaaaaaaaa'))->toBe('ok')->and(maChep($khac, 'ccccccccccc'))->toBe('pending');
    try {
        ChepLoiThoai::xin($khac, 'ddddddddddd');
        $this->fail('phải từ chối');
    } catch (TuChoiAi $e) {
        expect([$e->ma, $e->trangThai, $e->them['limit']])->toBe(['chep_ai_het_luot', 429, 1])->and($e->them['reset_at'])->toBeGreaterThan(time());
    }
});

it('chạm trần chi phí tháng: từ chối, không tạo dòng; lệnh nền gặp trần thì dừng, không gọi AI', function () {
    batAi(['transcribe_enabled' => true, 'monthly_spend_cap_usd' => 1]);
    expect(maChep($this->u, 'aaaaaaaaaaa'))->toBe('pending');
    dongAi(null, 1, ['cost_micro_usd' => 2_000_000]);

    // Quản trị (không tính lượt ngày) vẫn bị trần chặn
    expect(maChep($this->u, 'bbbbbbbbbbb', true))->toBe('ai_het_ngan_sach')->and(dongGemini('bbbbbbbbbbb'))->toBeNull();
    Artisan::call('app:chep-loi-thoai');
    expect(Artisan::output())->toContain('Dừng: đang chạm trần AI')
        ->and(aiGia()->daNhan)->toBe([])->and(dongGemini()->status)->toBe('pending')->and((int) dongGemini()->attempts)->toBe(0);
});

it('lệnh nền: câu và mốc đúng; ai_requests transcribe có token, chi phí, user_id NULL; gửi giới hạn số phút', function () {
    batAi(['transcribe_enabled' => true, 'transcribe_max_minutes' => 7]);
    ChepLoiThoai::xin($this->u, 'aaaaaaaaaaa');
    aiGia()->kich([new TraLoiAi((string) json_encode(['segments' => [['t' => '00:00', 'text' => 'Hallo.'], ['t' => '01:02', 'text' => 'Tschüss.']]]), 3000, 200, 0, 1000)]);

    expect(Artisan::call('app:chep-loi-thoai'))->toBe(0)->and(Artisan::output())->toContain('Đã xử lý 1 video.');
    $yc = aiGia()->daNhan[0];
    expect($yc->tepUri)->toBe('https://www.youtube.com/watch?v=aaaaaaaaaaa')->and($yc->ketThucGiay)->toBe(420)->and($yc->loai)->toBe('transcribe');
    $d = dongGemini();
    expect([$d->status, (int) $d->cue_count, json_decode((string) $d->cues, true), $d->expires_at])->toBe(['ok', 2, [[0, null, 'Hallo.'], [62000, null, 'Tschüss.']], null]);
    $ai = DB::table('ai_requests')->where('kind', 'transcribe')->sole();
    expect([$ai->user_id, $ai->status, (int) $ai->input_tokens, (int) $ai->output_tokens])->toBe([null, 'ok', 3000, 200])
        ->and((int) $ai->cost_micro_usd)->toBeGreaterThan(0);
});

it('lệnh nền: lỗi lần một giữ pending, lần hai thành error; error chưa hết hạn 502, hết hạn thì xếp lại', function () {
    ChepLoiThoai::xin($this->u, 'aaaaaaaaaaa');
    aiGia()->kich([new LoiBoNoi(LoiBoNoi::TAM_THOI, 'x'), '{hỏng']);

    Artisan::call('app:chep-loi-thoai');
    expect(dongGemini()->status)->toBe('pending')->and((int) dongGemini()->attempts)->toBe(1);
    Artisan::call('app:chep-loi-thoai');
    expect(dongGemini()->status)->toBe('error')->and((int) dongGemini()->attempts)->toBe(2);

    expect(maChep($this->u, 'aaaaaaaaaaa'))->toBe('chep_ai_loi');
    $this->travel(61)->minutes();
    expect(maChep(nguoiHocAi(), 'aaaaaaaaaaa'))->toBe('pending')->and((int) dongGemini()->attempts)->toBe(0);
});

it('lệnh nền cắt còn 600 câu; 0 câu là lỗi', function () {
    ChepLoiThoai::xin($this->u, 'aaaaaaaaaaa');
    $nhieu = array_map(fn (int $i) => ['t' => sprintf('%02d:%02d', intdiv($i, 60), $i % 60), 'text' => "Satz {$i}."], range(0, 650));
    aiGia()->kich([(string) json_encode(['segments' => $nhieu]), (string) json_encode(['segments' => []]), (string) json_encode(['segments' => []])]);

    Artisan::call('app:chep-loi-thoai');
    expect((int) dongGemini()->cue_count)->toBe(600);

    ChepLoiThoai::xin($this->u, 'bbbbbbbbbbb', true);
    Artisan::call('app:chep-loi-thoai');
    Artisan::call('app:chep-loi-thoai');
    expect(dongGemini('bbbbbbbbbbb')->status)->toBe('error');
});

it('Tải subtitle trả bản AI (source ai) khi video không có phụ đề; GET trạng thái trả đủ bốn trạng thái', function () {
    $this->actingAs($this->u);
    $ma = NguonPhuDeGia::MA_KHONG_CO;
    $this->getJson("/api/v1/nghe/phu-de/ai/{$ma}")->assertOk()->assertJsonPath('data.status', 'none');

    $this->postJson('/api/v1/nghe/phu-de', ['url' => "https://youtu.be/{$ma}"])->assertUnprocessable()->assertJsonPath('code', 'phu_de_khong_co');
    $this->postJson('/api/v1/nghe/phu-de/ai', ['url' => "https://youtu.be/{$ma}"])->assertStatus(202)
        ->assertJsonPath('data.status', 'pending')->assertJsonPath('data.video_id', $ma);
    $this->getJson("/api/v1/nghe/phu-de/ai/{$ma}")->assertOk()->assertJsonPath('data.status', 'pending');

    Artisan::call('app:chep-loi-thoai');
    $this->getJson("/api/v1/nghe/phu-de/ai/{$ma}")->assertOk()->assertJsonPath('data.status', 'ok')->assertJsonPath('data.sentences', 3);
    $this->postJson('/api/v1/nghe/phu-de/ai', ['url' => "https://youtu.be/{$ma}"])->assertOk()->assertJsonPath('data.source', 'ai');
    $this->postJson('/api/v1/nghe/phu-de', ['url' => "https://youtu.be/{$ma}"])->assertOk()
        ->assertJsonPath('data.source', 'ai')->assertJsonPath('data.cached', true)->assertJsonPath('data.sentences', 3);
    expect(TaiPhuDe::lay($this->u, $ma)['transcript'])->toStartWith('0:00 Guten Morgen.');

    DB::table('video_subtitles')->where('provider', 'gemini')->update(['status' => 'error']);
    $this->getJson("/api/v1/nghe/phu-de/ai/{$ma}")->assertJsonPath('data.status', 'error');
    $this->getJson('/api/v1/nghe/phu-de/ai/ngan')->assertNotFound();
});

it('chep_ngay bật (test trình duyệt) thì trả ok ngay; ở production thì không', function () {
    config(['nghe.chep_ngay' => true]);
    expect(ChepLoiThoai::xin($this->u, 'aaaaaaaaaaa'))->toMatchArray(['status' => 'ok', 'sentences' => 3]);

    app()->detectEnvironment(fn () => 'production');
    try {
        expect(ChepLoiThoai::xin($this->u, 'bbbbbbbbbbb', true)['status'])->toBe('pending');
    } finally {
        app()->detectEnvironment(fn () => 'testing');
    }
});

it('API: khách 403; meta.ai_transcribe theo công tắc, sai với khách; ai_transcribe_minutes', function () {
    $this->actingAs($this->u);
    $this->getJson('/api/v1/nghe')->assertJsonPath('meta.ai_transcribe', true)->assertJsonPath('meta.ai_transcribe_minutes', 10);
    batAi(['transcribe_enabled' => false]);
    $this->getJson('/api/v1/nghe')->assertJsonPath('meta.ai_transcribe', false);
    $this->postJson('/api/v1/nghe/phu-de/ai', ['url' => 'https://youtu.be/aaaaaaaaaaa'])->assertStatus(503)->assertJsonPath('code', 'chep_ai_tat');
    $this->postJson('/api/v1/nghe/phu-de/ai', ['url' => 'https://vimeo.com/1'])->assertUnprocessable()->assertJsonValidationErrors(['url']);

    batAi(['transcribe_enabled' => true]);
    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    $this->getJson('/api/v1/nghe')->assertJsonPath('meta.ai_transcribe', false);
    $this->postJson('/api/v1/nghe/phu-de/ai', ['url' => 'https://youtu.be/aaaaaaaaaaa'])->assertForbidden();
    $this->getJson('/api/v1/nghe/phu-de/ai/aaaaaaaaaaa')->assertForbidden();
});
