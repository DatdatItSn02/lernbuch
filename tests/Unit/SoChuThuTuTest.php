<?php

use App\Support\Noi\DiemDocTheo;
use App\Support\PhatAm\SoChu;

// Đức–Anh đợt 6 (docs/viec-de-en-dot-6.md mục 3.1): so theo thứ tự bằng dãy con chung dài nhất và luật đạt của câu đọc theo.

$nghe = fn (array $kq) => array_map(fn (array $t) => $t['heard'], $kq);

it('so theo thứ tự: từ lặp không nhảy cóc, đảo thứ tự, nói thừa, rỗng, ß thành ss', function () use ($nghe) {
    // So tham lam (so) ghép "die" đầu với "die" thứ hai rồi bỏ lỡ các từ sau; so theo thứ tự thì không
    expect($nghe(SoChu::soThuTu('Die Katze sieht die Maus.', 'Katze sieht die Maus')))->toBe([false, true, true, true, true])
        ->and($nghe(SoChu::so('Die Katze sieht die Maus.', 'Katze sieht die Maus')))->toBe([true, false, false, false, true])
        ->and($nghe(SoChu::soThuTu('Ich gehe heute nach Hause.', 'heute gehe ich nach Hause')))->toBe([true, false, false, true, true])
        ->and($nghe(SoChu::soThuTu('Ich esse Brot.', 'also ich äh esse gern Brot ja')))->toBe([true, true, true])
        ->and($nghe(SoChu::soThuTu('Ich esse Brot.', '')))->toBe([false, false, false])
        ->and(SoChu::soThuTu('Er heißt Max.', 'er heisst max')[1])->toBe(['word' => 'heißt', 'heard' => true])
        ->and(SoChu::soThuTu('  ', 'x'))->toBe([]);
});

it('chỉ xét 200 từ đầu của lời nghe được', function () use ($nghe) {
    expect($nghe(SoChu::soThuTu('Ende', str_repeat('la ', 200).'Ende')))->toBe([false])
        ->and($nghe(SoChu::soThuTu('Ende', str_repeat('la ', 199).'Ende')))->toBe([true]);
});

it('luật đạt: hơn một nửa; đúng một nửa chưa đạt; Azure bỏ từ nói thừa', function () {
    $tr = fn (array $co) => array_map(fn (bool $c) => ['word' => 'x', 'heard' => $c], $co);
    $az = fn (array $loi) => array_map(fn (string $e) => ['word' => 'x', 'score' => 80, 'error' => $e], $loi);

    expect(DiemDocTheo::tu($tr([true, true, false, false]), 'browser'))->toBe(['matched' => 2, 'total' => 4, 'passed' => false, 'percent' => 50])
        ->and(DiemDocTheo::tu($tr([true, true, true, false, false]), 'browser'))->toBe(['matched' => 3, 'total' => 5, 'passed' => true, 'percent' => 60])
        ->and(DiemDocTheo::tu([], 'browser'))->toBe(['matched' => 0, 'total' => 0, 'passed' => false, 'percent' => 0])
        ->and(DiemDocTheo::tu($az(['none', 'none', 'inserted', 'mispronounced', 'omitted']), 'azure'))
        ->toBe(['matched' => 2, 'total' => 4, 'passed' => false, 'percent' => 50])
        ->and(DiemDocTheo::tu($az(['none', 'none', 'inserted', 'inserted', 'omitted']), 'azure')['passed'])->toBeTrue();
});
