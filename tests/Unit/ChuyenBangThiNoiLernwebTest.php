<?php

use App\Support\NhapLernweb\ChuyenDuLieuNoi;

// Đức–Anh đợt 8 (docs/viec-de-en-dot-8.md mục 4.1): bảng điểm kỳ thi nói thành rubrics speak_exam; dữ liệu tự viết.

$bang = fn (array $doi = []) => ['id' => 'LW-B1-T', 'provider' => 'Goethe', 'level' => 'B1', 'official_max_points' => 100, 'raw_multiplier' => 2,
    'grade_description_en' => 'Bands A to E.', 'official_pass_rule_en' => '60 of 100.', 'official_a1_rule_en' => 'Full, half, zero.', 'scoring_status' => 'x',
    'point_rows' => [
        ['part' => 1, 'criterion' => 'Erfüllung', 'points_A_to_E' => null, 'max_points' => 8],
        ['part' => 1, 'criterion' => 'Interaktion', 'points_A_to_E' => [4, 3, 2, 1, 0]],
        ['part' => 2, 'criterion' => 'Erfüllung', 'points_A_to_E' => [12, 9, 6, 3, 0]],
        ['part' => 3, 'criterion' => 'Erfüllung', 'points_A_to_E' => [10, 7.5, 5, 2.5, 0]],
        ['part' => 'all', 'criterion' => 'Aussprache', 'points_A_to_E' => [16, 12, 8, 4, 0]],
    ], ...$doi];

it('dòng: mã tiêu chí theo phần, lưới đều cho dòng không có lưới, tổng thô, luật', function () use ($bang) {
    $k = ChuyenDuLieuNoi::bangThi($bang());
    $tc = json_decode($k['dong']['criteria'], true);

    expect($k['loi'])->toBe([])
        ->and($k['dong'])->toMatchArray(['code' => 'LW-B1-T', 'skill' => 'speak_exam', 'certificate' => 'Goethe B1 Sprechen', 'max_points' => 50, 'multiplier' => 1])
        ->and(array_column($tc, 'code'))->toBe(['p1_1', 'p1_2', 'p2_1', 'p3_1', 'all_1'])
        ->and(array_column($tc[0]['levels'], 'points'))->toBe([8, 6, 4, 2, 0])
        ->and($tc[4]['part'])->toBeNull()->and($tc[3]['levels'][1])->toBe(['band' => 'B', 'points' => 7.5])
        ->and(json_decode($k['dong']['rules'], true))->toBe(['scaled_max' => 100, 'guide' => 'Bands A to E.', 'pass_rule' => '60 of 100.', 'status' => 'x']);
});

it('A1 không có dòng: dựng ba phần từ hằng, ba mức, guide lấy luật A1; cấp khác không có dòng thì cảnh báo', function () use ($bang) {
    $k = ChuyenDuLieuNoi::bangThi($bang(['level' => 'A1', 'official_max_points' => 25, 'raw_multiplier' => 1, 'point_rows' => []]));
    $tc = json_decode($k['dong']['criteria'], true);

    expect($k['loi'])->toBe([])->and($k['dong']['max_points'])->toBe(15)
        ->and(array_column($tc, 'part'))->toBe([1, 2, 3])
        ->and(array_column($tc[1]['levels'], 'points'))->toBe([6, 3, 0])
        ->and(json_decode($k['dong']['rules'], true)['guide'])->toBe('Full, half, zero.');

    $c2 = ChuyenDuLieuNoi::bangThi($bang(['level' => 'C2', 'point_rows' => []]));
    expect($c2['dong'])->toBeNull()->and($c2['loi'])->toBe([])->and($c2['canh_bao'])->toHaveCount(1);
});

it('lỗi: phần sai, lưới không giảm, số cuối khác 0, không lưới không max, tổng nhân hệ số lệch', function (array $dong, ?int $thang, string $chua) use ($bang) {
    $k = ChuyenDuLieuNoi::bangThi($bang(['point_rows' => $dong, ...($thang !== null ? ['official_max_points' => $thang] : [])]));
    expect($k['dong'])->toBeNull()->and(implode(' ', $k['loi']))->toContain($chua);
})->with([
    'phần sai' => [[['part' => 12, 'criterion' => 'x', 'points_A_to_E' => [4, 3, 2, 1, 0]]], null, 'phần sai'],
    'không giảm' => [[['part' => 1, 'criterion' => 'x', 'points_A_to_E' => [4, 5, 2, 1, 0]]], null, 'giảm dần'],
    'cuối khác 0' => [[['part' => 1, 'criterion' => 'x', 'points_A_to_E' => [4, 3, 2, 1, 1]]], null, 'giảm dần'],
    'không max' => [[['part' => 1, 'criterion' => 'x', 'points_A_to_E' => null]], null, 'không có lưới'],
    'lệch' => [[['part' => 1, 'criterion' => 'x', 'points_A_to_E' => [4, 3, 2, 1, 0]]], 100, 'official_max_points'],
]);

it('bộ đề nói mang rubric_code', function () {
    $p = ['part' => 1, 'type' => 'presentation', 'title_de' => 'T', 'instructions_de' => 'I', 'cue_cards_de' => ['A']];
    $e = ['id' => 'LW-SP-GOE-B1-01', 'level' => 'B1', 'title_de' => 'X', 'certificate' => 'Goethe B1', 'rubric_id' => 'LW-B1-T', 'parts' => [$p]];

    expect(ChuyenDuLieuNoi::boDe($e, ['parts' => [$p]], 1)['dong']['rubric_code'])->toBe('LW-B1-T')
        ->and(ChuyenDuLieuNoi::boDe([...$e, 'rubric_id' => ''], ['parts' => [$p]], 1)['dong']['rubric_code'])->toBeNull();
});
