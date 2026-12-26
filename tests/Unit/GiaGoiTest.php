<?php

use App\Support\Goi\GiaGoi;

// Giao diện L, đợt 17a: cùng kết quả với resources/js/app/lib/giaGoi.test.ts.

$g = fn (string $code, int $price, string $unit, int $n = 1) => ['code' => $code, 'price' => $price, 'period_unit' => $unit, 'period_count' => $n];

it('giá mỗi tháng làm tròn tới nghìn; trọn đời null', function () use ($g) {
    expect(GiaGoi::giaThang($g('a', 499000, 'month', 6)))->toBe(83000)
        ->and(GiaGoi::giaThang($g('b', 899000, 'year')))->toBe(75000)
        ->and(GiaGoi::giaThang($g('c', 2000000, 'lifetime')))->toBeNull();
});

it('tiết kiệm so với kỳ ngắn nhất; lỗi: dưới 5%, kỳ ngắn nhất, một kỳ thì null', function () use ($g) {
    $ds = [$g('p1', 99000, 'month'), $g('p6', 499000, 'month', 6), $g('p12', 899000, 'year'), $g('p2', 196000, 'month', 2)];
    expect(array_map(fn ($x) => GiaGoi::tietKiem($x, $ds), $ds))->toBe([null, 16, 24, null])
        ->and(GiaGoi::tietKiem($ds[0], [$ds[0]]))->toBeNull();
});

it('kỳ chọn sẵn: ba kỳ trở lên thì kỳ rẻ thứ hai mỗi tháng, hai kỳ thì kỳ rẻ hơn, một kỳ hay chỉ trọn đời thì kỳ đầu; chưa bán thì không có', function () use ($g) {
    $thang = $g('p1', 99000, 'month');
    $nua = $g('p6', 499000, 'month', 6);
    $nam = $g('p12', 899000, 'year');
    $doi = $g('pl', 1999000, 'lifetime');
    expect(GiaGoi::kyMacDinh([$thang, $nua, $nam]))->toBe('p6')
        ->and(GiaGoi::kyMacDinh([$nam, $thang, $doi, $nua]))->toBe('p6')
        ->and(GiaGoi::kyMacDinh([$thang, $nam]))->toBe('p12')
        ->and(GiaGoi::kyMacDinh([$thang, $doi]))->toBe('p1')
        ->and(GiaGoi::kyMacDinh([$doi]))->toBe('pl')
        ->and(GiaGoi::kyMacDinh([]))->toBeNull();
});

it('các điều trên thẻ: hai gói cùng thứ tự, số âm là không giới hạn, mục không có thì bỏ', function () {
    $free = ['levels' => [1], 'offline' => false, 'custom_decks' => 3, 'exam_prep' => 1, 'ai_daily' => 3];
    $prem = ['levels' => [1, 2, 6], 'offline' => true, 'custom_decks' => -1, 'exam_prep' => -1, 'ai_daily' => 50];
    expect(GiaGoi::cacDieu($free, false))->toBe([['noiDungFree', 0], ['ai', 3], ['de', 1], ['boThe', 3]])
        ->and(GiaGoi::cacDieu($prem, true))->toBe([['noiDung', 6], ['ai', 50], ['de', -1], ['boThe', -1], ['offline', 0]])
        // Mục bằng 0 thì bỏ; thiếu dữ liệu hay sai kiểu thì vẫn có điều đầu, không lỗi
        ->and(GiaGoi::cacDieu(['ai_daily' => 0, 'exam_prep' => null, 'custom_decks' => 'x', 'offline' => 'co'], false))->toBe([['noiDungFree', 0]])
        ->and(GiaGoi::cacDieu([], true))->toBe([['noiDung', 6]]);
});
