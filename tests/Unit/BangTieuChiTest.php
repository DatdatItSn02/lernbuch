<?php

use App\Support\Viet\BangTieuChi;

// Đức–Anh đợt 5 (docs/viec-de-en-dot-5.md B1): bậc AI chọn đổi thành mức và điểm, hệ số, luật 0 điểm, số từ tối thiểu, per_point.

/** @return list<array<string, mixed>> năm mức A đến E có nửa điểm, tối đa $max */
function namMuc(float $max): array
{
    return array_map(fn ($b, $p) => ['band' => $b, 'points' => $p, 'desc' => "Mức {$b}"], ['A', 'B', 'C', 'D', 'E'], [$max, $max * 0.75, $max / 2, $max / 4, 0]);
}

function bangB1(): array
{
    return [['code' => 'fulfillment', 'name' => 'Erfüllung', 'levels' => namMuc(10)], ['code' => 'coherence', 'name' => 'Kohärenz', 'levels' => namMuc(10)]];
}

it('dòng gửi AI: mã, tên, tối đa N, mô tả từng bậc; bỏ dấu | và xuống dòng', function () {
    $muc = BangTieuChi::cacMuc([['code' => 'fulfillment', 'name' => "Erfül|lung\nx", 'levels' => [
        ['band' => 'A', 'points' => 1, 'desc' => 'gut'], ['band' => 'B', 'points' => 0, 'desc' => 'schlecht'],
    ]]], []);

    expect(BangTieuChi::dongAi($muc))->toBe('fulfillment | Erfül lung x | tối đa 1 | 1 = gut; 0 = schlecht');
});

it('đổi bậc ra mức và điểm lẻ; bậc ngoài khoảng kẹp lại', function () {
    $kq = BangTieuChi::tinh(['max_points' => 20], BangTieuChi::cacMuc(bangB1(), []), ['fulfillment' => 3, 'coherence' => 9], 100);

    expect($kq['criteria'][0])->toMatchArray(['band' => 'B', 'score' => 7.5, 'max' => 10.0])
        ->and($kq['criteria'][1])->toMatchArray(['band' => 'A', 'score' => 10.0])
        ->and($kq['total'])->toBe(17.5)->and($kq['zero'])->toBeFalse();
    expect(BangTieuChi::tinh(['max_points' => 20], BangTieuChi::cacMuc(bangB1(), []), ['fulfillment' => -2, 'coherence' => 0], 100)['total'])->toBe(0.0);
});

it('hệ số nhân vào từng tiêu chí và tổng; tổng không vượt tối đa', function () {
    $muc = BangTieuChi::cacMuc([['code' => 'a', 'name' => 'A', 'levels' => [['band' => 'A', 'points' => 4, 'desc' => ''], ['band' => 'B', 'points' => 0, 'desc' => '']]]], []);
    $kq = BangTieuChi::tinh(['max_points' => 16, 'multiplier' => 4], $muc, ['a' => 1], 100);

    expect($kq['criteria'][0])->toMatchArray(['score' => 16.0, 'max' => 16.0])->and($kq['total'])->toBe(16.0);
    expect(BangTieuChi::tinh(['max_points' => 10, 'multiplier' => 4], $muc, ['a' => 1], 100)['total'])->toBe(10.0);
});

it('luật 0 điểm bốn dạng và quy ước lạc đề', function (array $z, array $bac, bool $khong) {
    $muc = BangTieuChi::cacMuc(bangB1(), []);
    expect(BangTieuChi::tinh(['max_points' => 20, 'zero_rule' => $z], $muc, $bac, 100)['zero'])->toBe($khong);
})->with([
    'criterion E' => [['criterion_id' => 'fulfillment', 'band' => 'E', 'task_points' => 0], ['fulfillment' => 0, 'coherence' => 4], true],
    'criterion khác E' => [['criterion_id' => 'fulfillment', 'band' => 'E', 'task_points' => 0], ['fulfillment' => 1, 'coherence' => 0], false],
    'any E' => [['any_criterion_band' => 'E', 'task_points' => 0], ['fulfillment' => 4, 'coherence' => 0], true],
    'all D chưa đủ' => [['all_criteria_band' => 'D', 'task_points' => 0], ['fulfillment' => 1, 'coherence' => 2], false],
    'all D' => [['all_criteria_band' => 'D', 'task_points' => 0], ['fulfillment' => 1, 'coherence' => 1], true],
    'all 0 điểm' => [['all_criteria_points' => 0, 'task_points' => 0], ['fulfillment' => 0, 'coherence' => 0], true],
    'off_topic' => [['off_topic' => true, 'all_criteria_band' => 'D', 'task_points' => 0], ['fulfillment' => 0, 'coherence' => 4], true],
]);

it('bài ngắn hơn min_words: đạt yêu cầu đề về bậc 0 rồi áp luật 0 điểm', function () {
    $bang = ['max_points' => 20, 'zero_rule' => ['criterion_id' => 'fulfillment', 'band' => 'E', 'task_points' => 0], 'rules' => ['min_words' => 40]];
    $muc = BangTieuChi::cacMuc(bangB1(), []);

    expect(BangTieuChi::tinh($bang, $muc, ['fulfillment' => 4, 'coherence' => 4], 39))->toMatchArray(['total' => 0.0, 'zero' => true])
        ->and(BangTieuChi::tinh($bang, $muc, ['fulfillment' => 4, 'coherence' => 4], 40)['total'])->toBe(20.0);
});

it('tiêu chí per_point nhân theo từng ý; thiếu mã thì lỗi', function () {
    $t = [['code' => 'content_point', 'name' => 'Inhalt', 'per_point' => true, 'levels' => [['band' => 'A', 'points' => 3, 'desc' => ''], ['band' => 'B', 'points' => 1.5, 'desc' => ''], ['band' => 'C', 'points' => 0, 'desc' => '']]],
        ['code' => 'communication', 'name' => 'Kommunikation', 'levels' => [['band' => 'A', 'points' => 1, 'desc' => ''], ['band' => 'B', 'points' => 0.5, 'desc' => ''], ['band' => 'C', 'points' => 0, 'desc' => '']]]];
    $muc = BangTieuChi::cacMuc($t, ['Wann?', 'Wo?', 'Wer?']);

    expect(array_column($muc, 'code'))->toBe(['content_point_1', 'content_point_2', 'content_point_3', 'communication'])
        ->and($muc[1]['name'])->toBe('Wo?')
        ->and(BangTieuChi::tinh(['max_points' => 10], $muc, ['content_point_1' => 2, 'content_point_2' => 2, 'content_point_3' => 1, 'communication' => 1], 30)['total'])->toBe(8.0);

    expect(fn () => BangTieuChi::tinh(['max_points' => 10], $muc, ['content_point_1' => 2], 30))->toThrow(InvalidArgumentException::class);
});
