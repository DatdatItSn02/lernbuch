<?php

use App\Support\Noi\DiemNoiDai;

// Đức–Anh đợt 6 (docs/viec-de-en-dot-6.md quyết định 4, 5): quy điểm AI 0–10 ra điểm tiêu chí, cắt bản chép.

$tc = [['code' => 'task', 'name' => 'Task', 'max' => 35], ['code' => 'vocabulary', 'name' => 'Vocab', 'max' => 25],
    ['code' => 'grammar', 'name' => 'Grammar', 'max' => 25], ['code' => 'coherence', 'name' => 'Coherence', 'max' => 15]];

it('quy điểm: 9 cho mọi tiêu chí ra 92, 10 ra 100; điểm AI ngoài 0–10 bị kẹp', function () use ($tc) {
    $ai = fn (int $d) => array_fill_keys(['task', 'vocabulary', 'grammar', 'coherence'], ['score' => $d, 'comment' => 'ok']);

    expect(DiemNoiDai::tinh($tc, $ai(9))['total'])->toBe(92)
        ->and(array_column(DiemNoiDai::tinh($tc, $ai(9))['criteria'], 'score'))->toBe([32, 23, 23, 14])
        ->and(DiemNoiDai::tinh($tc, $ai(10))['total'])->toBe(100)
        ->and(DiemNoiDai::tinh($tc, $ai(14))['total'])->toBe(100)
        ->and(DiemNoiDai::tinh($tc, $ai(0))['criteria'][0])->toBe(['code' => 'task', 'name' => 'Task', 'max' => 35, 'score' => 0, 'comment' => 'ok']);
});

it('thiếu tiêu chí thì lỗi', function () use ($tc) {
    DiemNoiDai::tinh($tc, ['task' => ['score' => 5, 'comment' => '']]);
})->throws(InvalidArgumentException::class);

it('cắt bản chép ở 3.000 ký tự tại khoảng trắng', function () {
    [$ngan, $cat] = DiemNoiDai::cat('Ich spreche.');
    [$dai, $cat2] = DiemNoiDai::cat(str_repeat('Wort ', 700));
    [$khongCach, $cat3] = DiemNoiDai::cat(str_repeat('a', 3500));

    expect($ngan)->toBe('Ich spreche.')->and($cat)->toBeFalse()
        ->and($cat2)->toBeTrue()->and(mb_strlen($dai))->toBeLessThanOrEqual(3000)->and(str_ends_with($dai, 'Wort'))->toBeTrue()
        ->and($cat3)->toBeTrue()->and(mb_strlen($khongCach))->toBe(3000);
});
