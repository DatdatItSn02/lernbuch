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

it('năm điều; hai gói bằng nhau thì không có điều nào', function () {
    $free = ['levels' => [1], 'modes' => ['a', 'b'], 'offline' => false, 'custom_decks' => 3, 'dictation_links' => 2, 'exam_prep' => 1, 'ai_daily' => 3];
    $prem = ['levels' => [1, 2, 6], 'modes' => ['a', 'b', 'c'], 'offline' => true, 'custom_decks' => -1, 'dictation_links' => -1, 'exam_prep' => -1, 'ai_daily' => 50];
    expect(array_column(GiaGoi::namDieu($free, $prem), 'loai'))->toBe(['noiDung', 'modes', 'offline', 'gioiHan', 'ai'])
        ->and(GiaGoi::namDieu($prem, $prem))->toBe([]);
});
