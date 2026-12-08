<?php

use App\Console\Commands\ChiPhiAi;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

// Cổng G5 (docs/viec-cong-g5.md 1.4): app:chi-phi-ai chỉ in số tổng; bảng chi phí theo hạn mức của gói.

beforeEach(function () {
    $this->seed();
    $this->travelTo(CarbonImmutable::parse('2026-12-15 10:00:00', 'America/Los_Angeles'));
});

function chayChiPhiAi(array $tham = []): array
{
    Artisan::call('app:chi-phi-ai', ['--json' => true] + $tham);

    return json_decode(Artisan::output(), true);
}

/** File ket-qua.json giả của app:ai-thu với trung vị chi phí từng loại. */
function fileDonGia(array $gia): string
{
    $duong = sys_get_temp_dir().'/don-gia-'.uniqid().'.json';
    file_put_contents($duong, json_encode(['tong' => ['chi_phi' => array_map(fn ($g) => ['trung_vi_micro' => $g], $gia)]]));

    return $duong;
}

const DON_GIA_MAU = ['translate' => 100, 'lookup' => 100, 'grammar' => 100, 'chat' => 100, 'word' => 100, 'ask' => 100, 'write' => 1000, 'speak' => 2000];

it('tháng không có lượt: bảng tháng 0, không in phân vị, bảng theo hạn mức vẫn có số (chép lời thoại theo số đo 05/12)', function () {
    $kq = chayChiPhiAi();

    expect($kq['thang'])->toHaveCount(3)->and($kq['thang'][0]['tong'])->toBe(['luot' => 0, 'nguoi' => 0, 'chi_phi_micro' => 0, 'moi_nguoi_micro' => null])
        ->and($kq['phan_vi'])->toBe(['so_nguoi' => 0, 'ghi' => 'Ít hơn 5 người dùng AI tháng này, không in phân vị.'])
        ->and($kq['don_gia']['micro'])->toBe(['ai_daily' => null, 'writing_daily' => null, 'speaking_daily' => null, 'transcribe_daily' => -1])
        ->and($kq['theo_han_muc']['free']['tran']['thieu'])->toBe(['ai_daily', 'writing_daily', 'speaking_daily'])
        // chỉ còn chép lời thoại: 30 lượt × 10 phút × 2.100 micro USD
        ->and($kq['theo_han_muc']['free']['tran']['micro'])->toBe(30 * 10 * 2100);
});

it('đơn giá từ file ai-thu: gói Free mức Trần và Đều, Premium mức Nhẹ đúng từng lượt; giây Azure', function () {
    $kq = chayChiPhiAi(['--don-gia' => fileDonGia(DON_GIA_MAU)]);
    $free = $kq['theo_han_muc']['free'];

    expect($kq['don_gia']['micro'])->toBe(['ai_daily' => 100, 'writing_daily' => 1000, 'speaking_daily' => 2000, 'transcribe_daily' => -1])
        ->and($free['tran']['luot'])->toBe(['ai_daily' => 90, 'writing_daily' => 30, 'speaking_daily' => 30, 'transcribe_daily' => 30, 'pron_daily' => 60])
        ->and($free['tran']['micro'])->toBe(90 * 100 + 30 * 1000 + 30 * 2000 + 30 * 21000)
        ->and($free['tran']['azure_giay'])->toBe(30 * 60 + 60 * 5)
        ->and($free['deu']['luot'])->toBe(['ai_daily' => 20, 'writing_daily' => 20, 'speaking_daily' => 20, 'transcribe_daily' => 20, 'pron_daily' => 20])
        ->and($kq['theo_han_muc']['premium_1m']['nhe']['luot'])->toBe(['ai_daily' => 40, 'writing_daily' => 8, 'speaking_daily' => 8, 'transcribe_daily' => 8, 'pron_daily' => 16])
        ->and($free['tran']['thieu'])->toBe([]);
});

it('hạn mức -1 thì ghi không giới hạn và bỏ khỏi tổng; gói trọn đời (AI = 0) ra 0; file đơn giá hỏng thì bỏ qua', function () {
    $free = DB::table('plans')->where('code', 'free')->value('id');
    DB::table('plan_entitlements')->where('plan_id', $free)->where('entitlement_code', 'writing_daily')->update(['value' => '-1']);
    $hong = sys_get_temp_dir().'/hong-'.uniqid().'.json';
    file_put_contents($hong, '{hỏng');

    $kq = chayChiPhiAi(['--don-gia' => fileDonGia(DON_GIA_MAU).','.$hong.',/khong/co.json']);
    expect($kq['theo_han_muc']['free']['tran']['khong_gioi_han'])->toBe(['writing_daily'])
        ->and($kq['theo_han_muc']['free']['tran']['luot'])->not->toHaveKey('writing_daily')
        ->and($kq['theo_han_muc']['free']['tran']['micro'])->toBe(90 * 100 + 30 * 2000 + 30 * 21000);

    $tronDoi = ChiPhiAi::theoHanMuc(['ai_daily' => 100, 'writing_daily' => 1000, 'speaking_daily' => 2000, 'transcribe_daily' => -1], 10, ['lifetime']);
    expect($tronDoi['lifetime']['tran']['micro'])->toBe(0)->and($tronDoi['lifetime']['tran']['azure_giay'])->toBe(0);
});

it('dưới 5 người thì không in phân vị; từ 5 người thì có trung vị, p90, lớn nhất', function () {
    $nguoi = collect(range(1, 4))->map(fn () => nguoiHocAi());
    $nguoi->each(fn ($u, $i) => dongAi($u, 1, ['cost_micro_usd' => ($i + 1) * 100]));
    expect(chayChiPhiAi()['phan_vi'])->toHaveKey('ghi');

    dongAi(nguoiHocAi(), 1, ['cost_micro_usd' => 1000]);
    expect(chayChiPhiAi()['phan_vi'])->toBe(['so_nguoi' => 5, 'trung_vi_micro' => 300, 'p90_micro' => 1000, 'lon_nhat_micro' => 1000]);
});

it('chỉ in số tổng: không email, không mã người, không đoạn trích; có giây Azure và lượt Supadata của tháng', function () {
    $u = nguoiHocAi(['email' => 'nguoi-hoc-bi-mat@example.test']);
    dongAi($u, 2, ['cost_micro_usd' => 500, 'input_excerpt' => 'DOAN-TRICH-BI-MAT', 'kind' => 'write']);
    DB::table('video_subtitles')->insert(['video_id' => 'abcdefghijk', 'provider' => 'supadata', 'lang' => 'de', 'status' => 'ok', 'credits' => 1, 'created_at' => now()->getTimestamp()]);

    Artisan::call('app:chi-phi-ai', ['--json' => true]);
    $chu = Artisan::output();
    $kq = json_decode($chu, true);

    expect($chu)->not->toContain('nguoi-hoc-bi-mat')->not->toContain('DOAN-TRICH-BI-MAT')->not->toContain('"user_id"')
        ->and($kq['thang'][0]['tong']['luot'])->toBe(2)
        ->and($kq['azure_supadata'][0])->toBe(['thang' => '12/2026', 'azure_giay' => 0, 'supadata_luot' => 1])
        // không có file đơn giá: chấm bài viết lấy trung bình trong nhật ký
        ->and($kq['don_gia']['micro']['writing_daily'])->toBe(500)->and($kq['don_gia']['nguon']['writing_daily'])->toBe('nhật ký AI');

    Artisan::call('app:chi-phi-ai');
    expect(Artisan::output())->toContain('free · tran:')->not->toContain('nguoi-hoc-bi-mat');
});
