<?php

use App\Models\User;
use App\Support\Ai\BoNoi\LoiBoNoi;
use App\Support\Ai\BoNoi\TraLoiAi;
use App\Support\Nghe\DoLoiThoai;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Sleep;

// G5 việc lẻ 0, mục tự kiểm 9: lệnh app:do-loi-thoai. Chỉ liệt kê thì không gọi AI; chỉ đo bài YouTube của thư viện;
// đối chiếu tỉ lệ từ sai và độ lệch mốc; ghi ai_requests loại transcribe; đầu ra không có chữ nào của lời thoại.

/** Lời thoại 5 câu có mốc, dùng cho bài thư viện đo được (đủ CAU_TOI_THIEU câu). */
const LOI_THOAI_DO = "0:00 Guten Morgen.\n0:03 Ich hätte gern einen Kaffee.\n0:07 Danke schön.\n0:10 Bitte sehr.\n0:12 Auf Wiedersehen.";

/** JSON AI giả trả cho lời thoại trên; $doi: vị trí → [mốc, chữ] để thay. */
function jsonDo(array $doi = []): string
{
    $cau = [['00:00', 'Guten Morgen.'], ['00:03', 'Ich hätte gern einen Kaffee.'], ['00:07', 'Danke schön.'], ['00:10', 'Bitte sehr.'], ['00:12', 'Auf Wiedersehen.']];
    foreach ($doi as $i => $c) {
        $cau[$i] = $c;
    }

    return (string) json_encode(['segments' => array_map(fn ($c) => ['t' => $c[0], 'text' => $c[1]], $cau)], JSON_UNESCAPED_UNICODE);
}

beforeEach(function () {
    $this->seed();
    batAi();
    Sleep::fake();
});

it('không --chay: chỉ liệt kê bài YouTube của thư viện có mốc, đủ câu; không gọi AI, không ghi gì', function () {
    $do = taoBaiNghe(['video_id' => 'aaaaaaaaaaa'], LOI_THOAI_DO);
    taoBaiNghe(['video_id' => 'bbbbbbbbbbb']);
    taoBaiNghe(['kind' => 'file', 'video_id' => null], LOI_THOAI_DO);
    taoBaiNghe(['video_id' => 'ccccccccccc'], "Guten Morgen.\nIch hätte gern einen Kaffee.\nDanke schön.\nBitte sehr.\nAuf Wiedersehen.");
    taoBaiNghe(['video_id' => 'ddddddddddd', 'deleted_at' => time()], LOI_THOAI_DO);
    taoBaiNghe(['video_id' => 'eeeeeeeeeee', 'owner_user_id' => User::factory()->create()->id], LOI_THOAI_DO);

    expect(Artisan::call('app:do-loi-thoai'))->toBe(0);
    $ra = Artisan::output();
    expect($ra)->toContain("bài {$do} · video aaaaaaaaaaa · 5 câu")->toContain('Chỉ liệt kê')
        ->not->toContain('bbbbbbbbbbb')->not->toContain('ccccccccccc')->not->toContain('ddddddddddd')->not->toContain('eeeeeeeeeee')
        ->and(aiGia()->daNhan)->toBe([])->and(DB::table('ai_requests')->count())->toBe(0);
});

it('chưa có bài nào: báo, thoát 0', function () {
    expect(Artisan::call('app:do-loi-thoai', ['--chay' => true]))->toBe(0)
        ->and(Artisan::output())->toContain('Chưa có bài YouTube nào của thư viện có lời thoại kèm mốc.');
});

it('bài của người học không được đo dù truyền mã', function () {
    $rieng = taoBaiNghe(['owner_user_id' => User::factory()->create()->id], LOI_THOAI_DO);

    expect(Artisan::call('app:do-loi-thoai', ['--chay' => true, '--bai' => [(string) $rieng]]))->toBe(0)
        ->and(Artisan::output())->toContain('Chưa có bài YouTube nào')
        ->and(aiGia()->daNhan)->toBe([]);
});

it('--chay: lời thoại giống hệt thì từ sai 0% và lệch 0; ghi ai_requests transcribe; gửi link video; không in chữ nào của lời thoại', function () {
    $bai = taoBaiNghe(['video_id' => 'aaaaaaaaaaa'], LOI_THOAI_DO);
    aiGia()->kich([new TraLoiAi(jsonDo(), 60000, 2000, 0, 20000)]);

    expect(Artisan::call('app:do-loi-thoai', ['--chay' => true, '--fps' => '0.5']))->toBe(0);
    $ra = Artisan::output();

    $yc = aiGia()->daNhan[0];
    expect($yc->loai)->toBe('transcribe')->and($yc->tepUri)->toBe('https://www.youtube.com/watch?v=aaaaaaaaaaa')->and($yc->fps)->toBe(0.5)
        ->and($yc->khuon)->toBe(DoLoiThoai::KHUON)->and($yc->maxTokens)->toBe(DoLoiThoai::MAX_TOKENS);
    // 40.000 × 0,25 + 20.000 × 0,5 + 2.000 × 1,5 = 23.000
    $dong = DB::table('ai_requests')->where('kind', 'transcribe')->first();
    expect([$dong->user_id, $dong->status, $dong->context_type, (int) $dong->context_id, $dong->input_excerpt, (int) $dong->input_tokens, (int) $dong->output_tokens, (int) $dong->cost_micro_usd])
        ->toBe([null, 'ok', 'listening_clip', $bai, 'video aaaaaaaaaaa', 60000, 2000, 23000]);
    expect($ra)->toContain("video aaaaaaaaaaa (bài {$bai}) · model gemini-3.1-flash-lite · fps 0,5")->toContain('trạng thái: ok')
        ->toContain('token vào 60.000 (âm thanh 20.000) · token ra 2.000 · chi phí quy đổi 0,0230 USD')
        ->toContain('câu 5 · mốc cuối 0:12 · mốc lùi 0')
        ->toContain('đối chiếu với 5 câu của bài (mốc cuối 0:12): từ sai 0,0% · lệch mốc trung vị 0,0 giây, 90% dưới 0,0 giây')
        ->toContain('tổng: 1/1 đạt · chi phí 0,0230 USD');
    foreach (['Guten', 'Morgen', 'Kaffee', 'Danke', 'Wiedersehen'] as $tu) {
        expect($ra)->not->toContain($tu);
    }
});

it('sai một từ trong mười một: từ sai 9,1%; mốc lùi được đếm', function () {
    taoBaiNghe(['video_id' => 'aaaaaaaaaaa'], "0:00 Guten Morgen.\n0:03 Ich hätte gern einen Kaffee.\n0:07 Danke schön.\n0:10 Hallo.\n0:20 Tschüss.");
    aiGia()->kich([jsonDo([1 => ['00:04', 'Ich hatte gern einen Kaffee.'], 3 => ['00:10', 'Hallo.'], 4 => ['00:09', 'Tschüss.']])]);

    expect(Artisan::call('app:do-loi-thoai', ['--chay' => true]))->toBe(0);
    expect(Artisan::output())->toContain('mốc lùi 1')->toContain('từ sai 9,1%');
});

it('JSON hỏng, bộ nối lỗi, lời thoại rỗng: đúng trạng thái, thoát 1; lời ra chạm trần token thì ghi có thể bị cắt', function () {
    taoBaiNghe(['video_id' => 'aaaaaaaaaaa'], LOI_THOAI_DO);
    $tham = ['--chay' => true, '--video' => ['bbbbbbbbbbb', 'ccccccccccc', 'ddddddddddd']];
    aiGia()->kich([
        new TraLoiAi('{"segments": [', 1000, DoLoiThoai::MAX_TOKENS),
        new LoiBoNoi(LoiBoNoi::TAM_THOI, 'x'),
        '{"segments":[]}',
        'không phải json',
    ]);

    expect(Artisan::call('app:do-loi-thoai', $tham))->toBe(1);
    $ra = Artisan::output();
    expect($ra)->toContain('trạng thái: json_hong · có thể bị cắt')->toContain('trạng thái: loi_bo_noi (tam_thoi)')
        ->toContain('trạng thái: loi_thoai_hong · 0 câu thô')->toContain('tổng: 0/4 đạt')
        ->and(DB::table('ai_requests')->where('kind', 'transcribe')->pluck('status')->all())->toBe(['error', 'error', 'ok', 'error'])
        ->and(DB::table('ai_requests')->where('context_type', 'video')->count())->toBe(3);
    Sleep::assertSleptTimes(3);
});

it('chạm trần: dừng, không gọi AI, thoát 1', function () {
    taoBaiNghe(['video_id' => 'aaaaaaaaaaa'], LOI_THOAI_DO);
    batAi(['monthly_spend_cap_usd' => 1]);
    dongAi(null, 1, ['cost_micro_usd' => 2_000_000]);

    expect(Artisan::call('app:do-loi-thoai', ['--chay' => true, '--video' => ['bbbbbbbbbbb']]))->toBe(1)
        ->and(Artisan::output())->toContain('trạng thái: tran')->toContain('Dừng: đang chạm trần')
        ->and(aiGia()->daNhan)->toBe([]);
});

it('tham số sai thoát 2, không gọi AI', function (array $tham) {
    expect(Artisan::call('app:do-loi-thoai', ['--chay' => true] + $tham))->toBe(2)->and(aiGia()->daNhan)->toBe([]);
})->with([
    'mã video 10 ký tự' => [['--video' => ['aaaaaaaaaa']]],
    'mã video có ký tự lạ' => [['--video' => ['aaaaaaaaaa;']]],
    'sáu video' => [['--video' => array_fill(0, 6, 'aaaaaaaaaaa')]],
    'fps 0' => [['--fps' => '0']],
    'fps chữ' => [['--fps' => 'nhanh']],
    'model có dấu cách' => [['--model' => 'gemini 3']],
    'bài không phải số' => [['--bai' => ['1x']]],
]);

it('tiLeTuSai: bảng ca', function (string $thamChieu, string $ai, float $mong) {
    expect(DoLoiThoai::tiLeTuSai(DoLoiThoai::tachTu($thamChieu), DoLoiThoai::tachTu($ai)))->toBe($mong);
})->with([
    'rỗng' => ['', 'Hallo', 0.0],
    'giống hệt, khác hoa thường và dấu câu' => ['Guten Morgen, Anna!', 'guten morgen anna', 0.0],
    'thêm một từ' => ['ich bin da', 'ich bin auch da', 1 / 3],
    'bớt một từ' => ['ich bin da', 'ich da', 1 / 3],
    'thay một từ' => ['ich bin da', 'ich war da', 1 / 3],
    'AI trống' => ['ich bin da', '', 1.0],
    "geht's là một từ" => ["wie geht's", 'wie geht s', 1.0],
]);

it('ms: đọc MM:SS và H:MM:SS; sai dạng thì null', function () {
    expect(DoLoiThoai::ms('01:15'))->toBe(75000)->and(DoLoiThoai::ms('1:02:03'))->toBe(3723000)
        ->and(DoLoiThoai::ms('1:75'))->toBeNull()->and(DoLoiThoai::ms('abc'))->toBeNull();
});

it('G5 tuần 4: --video có nguồn phụ đề thì đối chiếu với phụ đề và in dòng số của phụ đề; --den-giay vào yêu cầu; không in chữ', function () {
    // Phụ đề giả (NguonPhuDeGia::MAU) ra 6 câu, mốc 0:00 đến 0:13.8; AI giả trả đúng 6 câu đó
    $cau = ['Hallo und herzlich willkommen zu unserem Podcast.', 'Heute sprechen wir über das Frühstück.', 'Was isst du am Morgen?',
        'Ich esse meistens Brot mit Käse und trinke einen Kaffee.', 'Das klingt wirklich gut.', 'Ich trinke lieber Tee mit Zitrone.'];
    $moc = ['00:00', '00:03', '00:06', '00:08', '00:12', '00:13'];
    aiGia()->kich([(string) json_encode(['segments' => array_map(fn ($t, $c) => ['t' => $t, 'text' => $c], $moc, $cau)], JSON_UNESCAPED_UNICODE)]);

    expect(Artisan::call('app:do-loi-thoai', ['--chay' => true, '--video' => ['vvvvvvvvvvv'], '--den-giay' => '60']))->toBe(0);
    $ra = Artisan::output();

    expect(aiGia()->daNhan[0]->ketThucGiay)->toBe(60)
        ->and($ra)->toContain('video vvvvvvvvvvv · phụ đề de (subtitle): 8 mảnh → 6 câu · 6 câu kết bằng dấu câu · câu dài nhất 56 ký tự')
        ->toContain('fps mặc định · tới giây 60')
        ->toContain('đối chiếu với 6 câu của phụ đề (mốc cuối 0:13.8): từ sai 0,0%');
    foreach (['Hallo', 'Frühstück', 'Kaffee', 'Zitrone'] as $tu) {
        expect($ra)->not->toContain($tu);
    }
});

it('G5 tuần 4: video không có phụ đề thì in mã và đo không đối chiếu; liệt kê in "Nguồn phụ đề"', function () {
    aiGia()->kich([jsonDo()]);

    expect(Artisan::call('app:do-loi-thoai', ['--chay' => true, '--video' => ['nosub000000']]))->toBe(0);
    $ra = Artisan::output();
    expect($ra)->toContain('video nosub000000 · phụ đề: phu_de_khong_co (đo không đối chiếu)')->not->toContain('đối chiếu với');

    expect(Artisan::call('app:do-loi-thoai', ['--video' => ['aaaaaaaaaaa']]))->toBe(0)
        ->and(Artisan::output())->toContain('Nguồn phụ đề: có');
    config(['nghe.phu_de.bo' => null, 'nghe.phu_de.khoa' => '']);
    expect(Artisan::call('app:do-loi-thoai', ['--video' => ['aaaaaaaaaaa']]))->toBe(0)
        ->and(Artisan::output())->toContain('Nguồn phụ đề: không');
});

it('G5 tuần 4: --den-giay sai dạng thoát 2', function (string $den) {
    expect(Artisan::call('app:do-loi-thoai', ['--chay' => true, '--video' => ['aaaaaaaaaaa'], '--den-giay' => $den]))->toBe(2)
        ->and(aiGia()->daNhan)->toBe([]);
})->with(['9', '3601', 'mot', '1.5']);
