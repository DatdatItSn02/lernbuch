<?php

use App\Support\Noi\TuChamNoi;

// Đức–Anh đợt 8 (docs/viec-de-en-dot-8.md mục 4.1): tự chấm bộ đề nói: nhóm theo phần, điểm nhóm, tổng và quy đổi.

$muc = fn (array $d) => array_map(fn ($p, $b) => ['band' => $b, 'points' => $p], $d, array_slice(['A', 'B', 'C', 'D', 'E'], 0, count($d)));
$tc = fn () => [
    ['code' => 'all_1', 'part' => null, 'name' => 'Aussprache', 'levels' => $muc([16, 12, 8, 4, 0])],
    ['code' => 'p2_1', 'part' => 2, 'name' => 'Erfüllung', 'levels' => $muc([12, 9, 6, 3, 0])],
    ['code' => 'p1_1', 'part' => 1, 'name' => 'Erfüllung', 'levels' => $muc([8, 6, 4, 2, 0])],
    ['code' => 'p1_2', 'part' => 1, 'name' => 'Interaktion', 'levels' => $muc([4, 3, 2, 1, 0])],
    ['code' => 'p3_1', 'part' => 3, 'name' => 'Erfüllung', 'levels' => $muc([10, 7.5, 5, 2.5, 0])],
];

it('nhóm theo phần tăng dần, cả bài cuối', function () use ($tc) {
    expect(array_column(TuChamNoi::nhom($tc()), 'part'))->toBe([1, 2, 3, null])
        ->and(array_column(TuChamNoi::nhom($tc())[0]['criteria'], 'code'))->toBe(['p1_1', 'p1_2']);
});

it('điểm nhóm, tổng, quy đổi 75/100 khi đủ nhóm; chưa đủ thì complete false', function () use ($tc) {
    $c = $tc();
    expect(TuChamNoi::tinh($c, 1, ['p1_1' => 1, 'p1_2' => 0]))->toBe(['rating' => ['p1_1' => 1, 'p1_2' => 0], 'score' => 10.0])
        ->and(TuChamNoi::tinh($c, 3, ['p3_1' => 1])['score'])->toBe(7.5)
        ->and(TuChamNoi::tinh($c, null, ['all_1' => 2])['score'])->toBe(8.0);

    expect(TuChamNoi::tong($c, 50, 100, ['p1' => 10.0, 'p2' => 12.0, 'p3' => 7.5, 'all' => 8.0]))
        ->toBe(['raw' => 37.5, 'raw_max' => 50, 'scaled' => 75.0, 'scaled_max' => 100, 'rated' => 4, 'groups' => 4, 'complete' => true])
        ->and(TuChamNoi::tong($c, 50, 100, ['p1' => 10.0])['complete'])->toBeFalse();
});

it('lỗi: nhóm rỗng, thiếu mã, thừa mã, bậc ngoài khoảng, bậc không phải số nguyên', function (?int $phan, array $r) use ($tc) {
    TuChamNoi::tinh($tc(), $phan, $r);
})->throws(InvalidArgumentException::class)->with([
    'nhóm rỗng' => [7, []],
    'thiếu mã' => [1, ['p1_1' => 0]],
    'thừa mã' => [1, ['p1_1' => 0, 'p1_2' => 0, 'x' => 0]],
    'bậc 5' => [2, ['p2_1' => 5]],
    'bậc chuỗi' => [2, ['p2_1' => '1']],
]);
