<?php

use App\Support\NhapLernweb\ChuyenDeViet;

// Đức–Anh đợt 8 (docs/viec-de-en-dot-8.md mục 3.1): bộ đề viết thành đề luyện có quy đổi điểm; dữ liệu tự viết.

$bo = fn (array $doi = []) => ['id' => 'GOETHE-A1-MOCK-07', 'level' => 'A1', 'certificate' => 'Goethe A1', 'task_ids' => ['T-1', 'T-2'],
    'duration_minutes' => 20, 'max_raw_points' => 15, 'module_pass_points' => null, 'reporting_score' => ['raw_max' => 15, 'factor_for_overall_exam' => 1.66], ...$doi];
$diem = ['T-1' => 5, 'T-2' => 10];

it('dòng, phần theo thứ tự, scoring A1; B1 lấy thang và ngưỡng của reporting_score', function () use ($bo, $diem) {
    $k = ChuyenDeViet::boDe($bo(), $diem, 3);
    expect($k['loi'])->toBe([])
        ->and($k['dong'])->toMatchArray(['code' => 'schreiben-goethe-a1-mock-07', 'title' => 'Goethe A1 · Schreiben 07', 'level' => 1, 'minutes' => 20,
            'certificate' => 'Goethe A1', 'pass_percent' => 60, 'sort' => 1003, 'access_tier' => 2])
        ->and(json_decode($k['dong']['scoring'], true))->toBe(['raw_max' => 15, 'scaled_max' => 25, 'factor' => 1.66, 'pass_points' => null])
        ->and($k['phan'])->toBe([['sort' => 1, 'skill' => 'write', 'task_code' => 'schreiben-t-1', 'points' => 5], ['sort' => 2, 'skill' => 'write', 'task_code' => 'schreiben-t-2', 'points' => 10]]);

    $b1 = ChuyenDeViet::boDe($bo(['level' => 'B1', 'max_raw_points' => 15, 'module_pass_points' => 60,
        'reporting_score' => ['raw_max' => 15, 'scaled_max' => 100, 'module_pass_points' => 60]]), $diem, 1);
    expect(json_decode($b1['dong']['scoring'], true))->toBe(['raw_max' => 15, 'scaled_max' => 100, 'factor' => 1, 'pass_points' => 60]);
});

it('lỗi: mã, cấp, certificate, đề lạ, phút, tổng điểm', function (array $doi, string $chua) use ($bo, $diem) {
    $k = ChuyenDeViet::boDe($bo($doi), $diem, 1);
    expect($k['dong'])->toBeNull()->and(implode(' ', $k['loi']))->toContain($chua);
})->with([
    'mã' => [['id' => 'x y'], 'sai mẫu'],
    'cấp' => [['level' => 'D1'], 'cấp lạ'],
    'certificate' => [['certificate' => ' '], 'certificate'],
    'đề lạ' => [['task_ids' => ['T-1', 'T-9']], 'không thấy đề T-9'],
    'không đề' => [['task_ids' => []], '1 đến 12'],
    'phút' => [['duration_minutes' => 300], 'duration_minutes'],
    'tổng' => [['max_raw_points' => 20], 'max_raw_points'],
]);
