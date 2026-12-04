<?php

use App\Support\Ai\BoNoi\BoNoiGia;
use App\Support\Ai\BoNoi\LoiBoNoi;
use App\Support\Ai\BoNoi\YeuCauAi;
use App\Support\DichMay\DichMay;
use App\Support\DichMay\NguonDich;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Sleep;

// G3 tuần 3, mục tự kiểm 5: lệnh app:dich-may. Chạy thử không gọi AI, không ghi gì; --ghi dịch theo lô, lưu từng lô,
// chạy lại thì không gọi thêm; bản dịch hỏng không lưu; lỗi nhà cung cấp dừng đúng cách; để dành nửa hạn mức ngày.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    batAi();
    Sleep::fake();
});

/** Câu trả lời mẫu đúng khuôn của AI giả cho lô đang gọi. */
function dungKhuon(): Closure
{
    return fn (YeuCauAi $yc) => BoNoiGia::mau($yc);
}

it('chạy thử: in theo loại và tổng, không gọi AI, không bảng nào đổi', function () {
    expect(Artisan::call('app:dich-may'))->toBe(0);
    $ra = Artisan::output();

    expect($ra)->toContain('Bài ngữ pháp: đoạn văn, tiêu đề (grammar_text):')->toContain('Câu bài tập: giải thích (ex_explanation):')
        ->toContain('· Ví dụ')->toContain('Tổng: ')->toContain('Chạy thử: không ghi gì.')
        ->and(aiGia()->daNhan)->toBe([])
        ->and(DB::table('content_translations')->count())->toBe(0)
        ->and(DB::table('ai_requests')->count())->toBe(0)
        ->and(DB::table('audit_logs')->where('action', 'noi_dung.dich_may')->count())->toBe(0);
});

it('--ghi: lưu mọi chuỗi còn phải dịch, mỗi lô một dòng ai_requests loại mt, có nhật ký; chạy lại thì không gọi AI thêm', function () {
    $canDich = count(NguonDich::canDich('en'));
    expect($canDich)->toBeGreaterThan(10);

    expect(Artisan::call('app:dich-may', ['--ghi' => true]))->toBe(0);
    $ra = Artisan::output();
    $soLo = count(aiGia()->daNhan);

    expect($ra)->toContain("Đã lưu: {$canDich} bản dịch. Còn lại: 0 chuỗi.")
        ->and(DB::table('content_translations')->count())->toBe($canDich)
        ->and(DB::table('content_translations')->where('origin', 'machine')->whereNull('reviewed_at')->count())->toBe($canDich)
        ->and(DB::table('content_translations')->where('src_text', 'Ví dụ')->value('text'))->toBe('EN: Vi du')
        ->and(DB::table('content_translations')->where('src_text', 'Ví dụ')->value('ref'))->toBe('g-A1-22')
        ->and(DB::table('ai_requests')->where('kind', 'mt')->where('status', 'ok')->count())->toBe($soLo)
        ->and(DB::table('ai_requests')->whereNull('user_id')->where('context_type', 'translation')->count())->toBe($soLo)
        ->and(json_decode((string) DB::table('audit_logs')->where('action', 'noi_dung.dich_may')->value('changes'), true)['after'])
        ->toMatchArray(['lo' => $soLo, 'luu' => $canDich, 'con_lai' => 0]);

    // Mỗi lô một loại, tối đa 30 chuỗi; hệ thống dặn dịch đúng câu cố định, khuôn JSON có i và en
    foreach (aiGia()->daNhan as $yc) {
        $items = json_decode($yc->nguoiDung, true);
        expect(count($items))->toBeLessThanOrEqual(DichMay::LO_CHUOI)->and($yc->loai)->toBe('mt')
            ->and($yc->heThong)->toBe(DichMay::HE_THONG)->and($yc->khuon)->toBe(DichMay::KHUON);
    }

    expect(Artisan::call('app:dich-may', ['--ghi' => true]))->toBe(0)
        ->and(aiGia()->daNhan)->toHaveCount($soLo)
        ->and(Artisan::output())->toContain('Đã lưu: 0 bản dịch. Còn lại: 0 chuỗi.');
});

it('--toi-da=1 chỉ gọi một lô; --loai chỉ dịch một loại; giá trị lạ bị từ chối, không gọi AI', function () {
    expect(Artisan::call('app:dich-may', ['--ghi' => true, '--toi-da' => 1]))->toBe(0)
        ->and(aiGia()->daNhan)->toHaveCount(1)
        ->and(Artisan::output())->toContain('Đã gọi 1 lô')->toContain('Đã gọi đủ 1 lô');

    expect(Artisan::call('app:dich-may', ['--ghi' => true, '--loai' => 'card_tip']))->toBe(0)
        ->and(DB::table('content_translations')->where('kind', 'card_tip')->count())->toBeGreaterThan(0)
        ->and(DB::table('content_translations')->whereNotIn('kind', ['card_tip', 'grammar_text'])->count())->toBe(0);

    $truoc = count(aiGia()->daNhan);
    expect(Artisan::call('app:dich-may', ['--ghi' => true, '--loai' => 'khong-co']))->toBe(1)
        ->and(Artisan::output())->toContain('Loại lạ')
        ->and(Artisan::call('app:dich-may', ['--ghi' => true, '--toi-da' => 0]))->toBe(1)
        ->and(Artisan::call('app:dich-may', ['--ghi' => true, '--toi-da' => 101]))->toBe(1)
        ->and(aiGia()->daNhan)->toHaveCount($truoc);
});

it('bản dịch không qua bộ kiểm thì không lưu và có trong báo cáo; lần chạy sau thử lại chuỗi đó', function () {
    aiGia()->kich([function (YeuCauAi $yc) {
        $items = json_decode($yc->nguoiDung, true);

        return json_encode(['items' => array_map(fn ($m) => ['i' => $m['i'], 'en' => $m['i'] === 0 ? 'Vẫn còn tiếng Việt' : 'EN '.$m['i']], $items)]);
    }]);

    expect(Artisan::call('app:dich-may', ['--ghi' => true, '--loai' => 'grammar_cell']))->toBe(0);
    $ra = Artisan::output();
    $dau = NguonDich::canDich('en', 'grammar_cell');

    expect($ra)->toContain('Bị loại (không lưu, sẽ thử lại lần sau): con_viet 1')->toContain('[con_viet] giống đực')
        ->and(array_column($dau, 'text'))->toBe(['giống đực'])
        ->and(DB::table('content_translations')->where('src_text', 'giống đực')->exists())->toBeFalse();

    Artisan::call('app:dich-may', ['--ghi' => true, '--loai' => 'grammar_cell']);
    expect(DB::table('content_translations')->where('src_text', 'giống đực')->value('text'))->toBe('EN: giong duc');
});

it('câu trả lời sai khuôn: lô đó không lưu gì, các lô sau vẫn chạy', function () {
    aiGia()->kich(['không phải JSON']);

    expect(Artisan::call('app:dich-may', ['--ghi' => true]))->toBe(0)
        ->and(Artisan::output())->toContain('câu trả lời không đúng khuôn')
        ->and(DB::table('content_translations')->where('kind', 'grammar_text')->count())->toBe(0)
        ->and(DB::table('content_translations')->where('kind', 'grammar_cell')->count())->toBeGreaterThan(0);
});

it('lỗi tạm thời ba lần liền: dừng mã 0, giữ phần đã lưu, nghỉ 30 giây giữa các lần thử', function () {
    $tam = new LoiBoNoi(LoiBoNoi::TAM_THOI, 'quá tải');
    aiGia()->kich([dungKhuon(), $tam, $tam, $tam]);

    expect(Artisan::call('app:dich-may', ['--ghi' => true]))->toBe(0)
        ->and(Artisan::output())->toContain('lỗi tạm thời nhiều lần')
        ->and(DB::table('content_translations')->where('kind', 'grammar_text')->count())->toBeGreaterThan(0)
        ->and(DB::table('content_translations')->where('kind', '<>', 'grammar_text')->count())->toBe(0)
        ->and(DB::table('ai_requests')->where('kind', 'mt')->where('status', 'error')->count())->toBe(3);

    Sleep::assertSlept(fn ($d) => (int) $d->totalSeconds === DichMay::NGU_KHI_LOI, 2);
});

it('lỗi cấu hình: dừng mã 1, không lưu gì; bị chặn thì bỏ lô đó và đi tiếp', function () {
    aiGia()->kich([new LoiBoNoi(LoiBoNoi::CAU_HINH, 'Gemini: HTTP 403')]);
    expect(Artisan::call('app:dich-may', ['--ghi' => true]))->toBe(1)
        ->and(Artisan::output())->toContain('Lỗi cấu hình')
        ->and(DB::table('content_translations')->count())->toBe(0);

    aiGia()->kich([new LoiBoNoi(LoiBoNoi::BI_CHAN, 'chặn')]);
    expect(Artisan::call('app:dich-may', ['--ghi' => true]))->toBe(0)
        ->and(DB::table('content_translations')->where('kind', 'grammar_text')->count())->toBe(0)
        ->and(DB::table('content_translations')->where('kind', 'grammar_cell')->count())->toBeGreaterThan(0);
});

it('đã dùng nửa hạn mức ngày (cả lượt của người học): dừng trước khi gọi, báo rõ', function () {
    batAi(['rpd_cap' => 4]);
    dongAi(null, 2, ['kind' => 'word']);

    expect(Artisan::call('app:dich-may', ['--ghi' => true]))->toBe(0)
        ->and(Artisan::output())->toContain('Đã dùng nửa hạn mức ngày')
        ->and(aiGia()->daNhan)->toBe([])
        ->and(DB::table('content_translations')->count())->toBe(0);
});

it('G5 việc lẻ 0: chạm trần chi phí tháng thì dừng ngay, không ngủ chờ, không gọi AI', function () {
    batAi(['monthly_spend_cap_usd' => 1]);
    dongAi(null, 1, ['cost_micro_usd' => 1_000_000, 'created_at' => now()->getTimestamp() - 120]);

    expect(Artisan::call('app:dich-may', ['--ghi' => true]))->toBe(0)
        ->and(Artisan::output())->toContain('Đã chạm trần chi phí AI của tháng, dừng.')
        ->and(aiGia()->daNhan)->toBe([]);
    Sleep::assertNeverSlept();
});
