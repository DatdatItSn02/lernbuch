<?php

use App\Filament\Pages\TrangThongKeAi;
use App\Support\QuanTri\ThongKeAi;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// Mục tự kiểm 17 (phần Thống kê AI): ngày theo giờ Thái Bình Dương, đúng từng cột.

beforeEach(function () {
    $this->seed();
    // 10:00 ngày 28/11 giờ Los Angeles
    $this->travelTo(CarbonImmutable::parse('2026-11-28 10:00:00', 'America/Los_Angeles'));
});

function lucLA(string $gio): int
{
    return CarbonImmutable::parse($gio, 'America/Los_Angeles')->getTimestamp();
}

it('từng cột của một ngày đúng số; lượt sát nửa đêm nằm đúng ngày; ngày không có lượt là 0', function () {
    $hoc = nguoiHocAi();
    dongAi($hoc, 2, ['created_at' => lucLA('2026-11-28 00:00:00'), 'input_tokens' => 100, 'output_tokens' => 50, 'cost_micro_usd' => 200, 'latency_ms' => 1000]);
    dongAi($hoc, 1, ['created_at' => lucLA('2026-11-28 09:00:00'), 'latency_ms' => 3000]);
    dongAi($hoc, 1, ['created_at' => lucLA('2026-11-28 09:30:00'), 'cache_hit' => 1, 'latency_ms' => 0]);
    dongAi($hoc, 1, ['created_at' => lucLA('2026-11-28 09:40:00'), 'status' => 'error', 'latency_ms' => 20000]);
    dongAi($hoc, 1, ['created_at' => lucLA('2026-11-28 09:50:00'), 'status' => 'blocked']);
    dongAi($hoc, 1, ['created_at' => lucLA('2026-11-28 09:55:00'), 'status' => 'quota']);
    dongAi($hoc, 3, ['created_at' => lucLA('2026-11-27 23:59:59'), 'cost_micro_usd' => 1000]);

    $ngay = ThongKeAi::theoNgay();
    expect($ngay)->toHaveCount(30)
        ->and($ngay[0])->toMatchArray(['ngay' => '28/11/2026', 'luot' => 7, 'ok' => 4, 'cache' => 1, 'loi' => 1, 'chan' => 1, 'het_luot' => 1,
            'token_vao' => 200, 'token_ra' => 100, 'chi_phi_micro' => 400, 'cho_tb' => 1667, 'cho_max' => 3000])
        ->and($ngay[1])->toMatchArray(['ngay' => '27/11/2026', 'luot' => 3, 'chi_phi_micro' => 3000, 'cho_tb' => null])
        ->and($ngay[2])->toMatchArray(['luot' => 0, 'ok' => 0, 'chi_phi_micro' => 0, 'cho_max' => null]);
});

it('theo loại 7 ngày; hôm nay so với trần chỉ đếm lượt tới nhà cung cấp', function () {
    batAi(['rpd_cap' => 500, 'daily_spend_cap_usd' => 20]);
    dongAi(null, 2, ['kind' => 'translate', 'created_at' => lucLA('2026-11-28 08:00:00'), 'cost_micro_usd' => 1000]);
    dongAi(null, 1, ['kind' => 'word', 'created_at' => lucLA('2026-11-28 08:00:00'), 'cache_hit' => 1]);
    dongAi(null, 1, ['kind' => 'word', 'created_at' => lucLA('2026-11-28 08:00:00'), 'status' => 'quota']);
    dongAi(null, 5, ['kind' => 'word', 'created_at' => lucLA('2026-11-20 08:00:00')]);

    expect(ThongKeAi::theoLoai())->toBe([
        ['kind' => 'translate', 'luot' => 2, 'cache' => 0, 'loi' => 0, 'chi_phi_micro' => 2000],
        ['kind' => 'word', 'luot' => 2, 'cache' => 1, 'loi' => 0, 'chi_phi_micro' => 0],
    ])->and(ThongKeAi::homNay())->toBe(['luot' => 2, 'tran_luot' => 500, 'chi_phi_micro' => 2000, 'tran_chi_phi_usd' => 20.0, 'phat_am_luot' => 0, 'phat_am_phut_thang' => 0.0]);
});

it('chấm phát âm không tính vào lượt của Gemini; đếm riêng lượt hôm nay và phút Azure trong tháng (giờ UTC)', function () {
    $hoc = nguoiHocAi();
    dongAi($hoc, 1, ['kind' => 'word', 'created_at' => lucLA('2026-11-28 08:00:00')]);
    dongAi($hoc, 2, ['kind' => 'pron', 'provider' => 'azure_speech', 'created_at' => lucLA('2026-11-28 08:00:00')]);
    $lan = fn (string $luc, string $ben, ?int $ms) => DB::table('pronunciation_attempts')->insert([
        'user_id' => $hoc->id, 'reference_text' => 'das Brot', 'provider' => $ben, 'status' => 'ok', 'audio_ms' => $ms, 'created_at' => lucLA($luc),
    ]);
    $lan('2026-11-28 08:00:00', 'azure', 60000);
    $lan('2026-11-28 09:00:00', 'browser', null);
    $lan('2026-11-27 23:00:00', 'azure', 30000);
    $lan('2026-10-31 10:00:00', 'azure', 600000);

    expect(ThongKeAi::homNay())->toMatchArray(['luot' => 1, 'phat_am_luot' => 2, 'phat_am_phut_thang' => 1.5]);

    $this->actingAs(nhanVien('admin'));
    Livewire::test(TrangThongKeAi::class)->assertSee('Chấm phát âm hôm nay: 2 lượt · tháng này: 1,5 phút');
});

it('trang mở được khi chưa có lượt nào và khi có số liệu', function () {
    $this->actingAs(nhanVien('admin'));
    Livewire::test(TrangThongKeAi::class)->assertOk()->assertSee('Thái Bình Dương')->assertSee('Chưa có lượt hỏi AI nào');

    dongAi(null, 3, ['kind' => 'chat', 'created_at' => lucLA('2026-11-28 08:00:00'), 'cost_micro_usd' => 12345]);
    Livewire::test(TrangThongKeAi::class)->assertSee('28/11/2026')->assertSee('Trò chuyện')->assertSee('0,0370');
});

it('G5 việc lẻ 0: theo tháng và chức năng: lượt, số người không trùng, dòng không có người không đếm, chi phí mỗi người, dòng tổng, ranh giới tháng giờ Thái Bình Dương', function () {
    $a = nguoiHocAi();
    $b = nguoiHocAi();
    dongAi($a, 2, ['kind' => 'word', 'cost_micro_usd' => 1000, 'created_at' => lucLA('2026-11-01 00:00:00')]);
    dongAi($b, 1, ['kind' => 'word', 'cost_micro_usd' => 1000]);
    dongAi($a, 1, ['kind' => 'chat', 'cost_micro_usd' => 3000, 'status' => 'error']);
    dongAi(null, 2, ['kind' => 'mt', 'cost_micro_usd' => 500]);
    dongAi($a, 1, ['kind' => 'word', 'cache_hit' => 1, 'cost_micro_usd' => 9000]);
    dongAi($a, 1, ['kind' => 'word', 'status' => 'blocked']);
    dongAi($b, 1, ['kind' => 'word', 'cost_micro_usd' => 7000, 'created_at' => lucLA('2026-10-31 23:59:59')]);

    $t = ThongKeAi::theoThang();
    expect($t)->toHaveCount(3)
        ->and($t[0]['thang'])->toBe('11/2026')
        ->and($t[0]['dong'])->toBe([
            ['kind' => 'chat', 'luot' => 1, 'nguoi' => 1, 'chi_phi_micro' => 3000, 'moi_nguoi_micro' => 3000],
            ['kind' => 'mt', 'luot' => 2, 'nguoi' => 0, 'chi_phi_micro' => 1000, 'moi_nguoi_micro' => null],
            ['kind' => 'word', 'luot' => 3, 'nguoi' => 2, 'chi_phi_micro' => 3000, 'moi_nguoi_micro' => 1500],
        ])
        ->and($t[0]['tong'])->toBe(['luot' => 6, 'nguoi' => 2, 'chi_phi_micro' => 7000, 'moi_nguoi_micro' => 3500])
        ->and($t[1]['thang'])->toBe('10/2026')
        ->and($t[1]['tong'])->toMatchArray(['luot' => 1, 'nguoi' => 1, 'chi_phi_micro' => 7000])
        ->and($t[2])->toBe(['thang' => '09/2026', 'dong' => [], 'tong' => ['luot' => 0, 'nguoi' => 0, 'chi_phi_micro' => 0, 'moi_nguoi_micro' => null]])
        ->and(ThongKeAi::thangNay())->toBe(['chi_phi_micro' => 7000, 'tran_usd' => 30.0]);

    $this->actingAs(nhanVien('admin'));
    Livewire::test(TrangThongKeAi::class)->assertSee('Theo tháng và chức năng')->assertSee('Tháng 11/2026')->assertSee('Tháng này (USD)')
        ->assertSee('Dịch máy')->assertSee('0,0035')->assertSee('Chưa có lượt nào.');
});
