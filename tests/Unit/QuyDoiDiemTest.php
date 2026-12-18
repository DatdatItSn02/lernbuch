<?php

use App\Support\De\QuyDoiDiem;

// Đức–Anh đợt 8 (docs/viec-de-en-dot-8.md quyết định 2): quy đổi điểm đề luyện theo chứng chỉ.

it('A1: hệ số 1,66, không vượt thang, không có ngưỡng thì passed null', function () {
    $s = ['raw_max' => 15, 'scaled_max' => 25, 'factor' => 1.66, 'pass_points' => null];

    expect(QuyDoiDiem::tinh($s, 15))->toBe(['raw' => 15, 'raw_max' => 15, 'scaled' => 25, 'scaled_max' => 25, 'pass_points' => null, 'passed' => null])
        ->and(QuyDoiDiem::tinh($s, 9)['scaled'])->toBe(15)
        ->and(QuyDoiDiem::tinh($s, 0)['scaled'])->toBe(0);
});

it('A2 hệ số 1,25; B1 đạt ở 60, chưa đạt ở 59; thang tự tính khi thiếu scaled_max; thiếu raw_max thì null', function () {
    expect(QuyDoiDiem::tinh(['raw_max' => 20, 'scaled_max' => 25, 'factor' => 1.25], 17)['scaled'])->toBe(21);
    $b1 = ['raw_max' => 100, 'scaled_max' => 100, 'factor' => 1, 'pass_points' => 60];
    expect(QuyDoiDiem::tinh($b1, 60)['passed'])->toBeTrue()->and(QuyDoiDiem::tinh($b1, 59)['passed'])->toBeFalse()
        ->and(QuyDoiDiem::tinh(['raw_max' => 20, 'factor' => 5], 20)['scaled_max'])->toBe(100)
        ->and(QuyDoiDiem::tinh(['raw_max' => 20, 'factor' => 5, 'scaled_max' => 90], 20)['scaled'])->toBe(90)
        ->and(QuyDoiDiem::tinh(null, 5))->toBeNull()->and(QuyDoiDiem::tinh(['factor' => 2], 5))->toBeNull();
});
