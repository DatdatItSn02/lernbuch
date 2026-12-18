<?php

use App\Support\NhapLernweb\ChuyenDeViet;

// Đức–Anh đợt 5 (docs/viec-de-en-dot-5.md mục 4): chuyển bảng tiêu chí, đề viết, câu dịch của gói Viết, trên mẫu tự viết.

/** @return array<string, mixed> */
function mauViet(): array
{
    return json_decode((string) file_get_contents(dirname(__DIR__).'/fixtures/lernweb/schreiben/Lernweb_Schreiben_A1-C2_v4.json'), true);
}

/** @return array<string, array<string, mixed>> */
function bangMau(): array
{
    $ra = [];

    foreach (mauViet()['rubrics'] as $r) {
        $ra[$r['id']] = ChuyenDeViet::bang($r)['dong'];
    }

    return $ra;
}

it('bảng tiêu chí: mức xếp từ cao xuống, per_point, luật, min_words', function () {
    $b = bangMau();
    $tc = json_decode($b['G-B1-P1']['criteria'], true);

    expect($b['G-B1-P1'])->toMatchArray(['code' => 'G-B1-P1', 'max_points' => 20, 'multiplier' => 1, 'part' => 1])
        ->and(json_decode($b['G-B1-P1']['rules'], true))->toBe(['min_words' => 40])
        ->and(json_decode($b['G-B1-P1']['zero_rule'], true))->toMatchArray(['criterion_id' => 'fulfillment', 'band' => 'E'])
        ->and(array_column($tc[0]['levels'], 'band'))->toBe(['A', 'B', 'C', 'D', 'E'])
        ->and($tc[0]['levels'][1])->toBe(['band' => 'B', 'points' => 7.5, 'desc' => 'Level B'])
        ->and(json_decode($b['G-A1-P2']['criteria'], true)[0]['per_point'])->toBeTrue()
        ->and($b['G-A1-P2']['rules'])->toBeNull();
});

it('đề: ba kiểu, số từ, ý, tiêu chí, items, mẫu', function () {
    $b = bangMau();
    $t = mauViet()['tasks'];
    $mau = fn ($i) => mauViet()['model_answers'][$t[$i]['id']]['model_answer_de'];

    $a1 = ChuyenDeViet::de($t[0], $mau(0), $b, 1)['dong'];
    expect($a1)->toMatchArray(['code' => 'schreiben-goethe-a1-new-01', 'kind' => 'free', 'level' => 1, 'min_words' => 30, 'max_words' => null, 'rubric_code' => 'G-A1-P2', 'sort' => 1001])
        ->and(json_decode($a1['points'], true))->toBe(['Wann?', 'Welcher Film?', 'Wo treffen?'])
        ->and($a1['sample'])->toBe('Musterantwort für Nachricht an Tom.')
        ->and($a1['prompt_note'])->toBe('Goethe-Zertifikat A1 · Teil 2');

    expect(ChuyenDeViet::de($t[1], $mau(1), $b, 2)['dong'])->toMatchArray(['min_words' => 60, 'max_words' => 80, 'level' => 3]);

    $form = ChuyenDeViet::de($t[2], $mau(2), $b, 3)['dong'];
    expect($form)->toMatchArray(['kind' => 'form', 'points' => null, 'min_words' => 10])
        ->and(json_decode($form['items'], true)[2])->toBe(['id' => '3', 'label' => 'Geburtsdatum', 'key' => '5.3.1990'])
        ->and(json_decode($form['criteria'], true))->toBe([['code' => 'points', 'name' => 'Punkte', 'max' => 5, 'desc' => '']]);

    $vl = ChuyenDeViet::de($t[3], $mau(3), $b, 4)['dong'];
    expect($vl)->toMatchArray(['kind' => 'rewrite', 'sample' => null])
        ->and(json_decode($vl['items'], true)[0])->toMatchArray(['keyword' => 'Verspätung', 'checks' => [['id' => 'meaning', 'desc' => 'Same meaning'], ['id' => 'form', 'desc' => 'Correct form']]]);
});

it('đề lỗi: kiểu lạ, cấp lạ, không thấy bảng, form không có items', function (array $doi, string $chua) {
    $k = ChuyenDeViet::de([...mauViet()['tasks'][2], ...$doi], null, bangMau(), 1);

    expect($k['dong'])->toBeNull()->and(implode(' ', $k['loi']))->toContain($chua);
})->with([
    'kiểu lạ' => [['runtime_grading_mode' => 'x'], 'kiểu chấm lạ'],
    'cấp lạ' => [['level' => 'D1'], 'cấp lạ'],
    'bảng lạ' => [['rubric_id' => 'NO'], 'không thấy bảng'],
    'không items' => [['items' => []], 'không có items'],
]);

it('câu dịch: bộ theo cấp và chủ đề, slug, số câu, đáp án; câu thiếu đáp án là lỗi', function () {
    $k = ChuyenDeViet::boDich(mauViet()['translation_tasks']);

    expect($k['loi'])->toBe([])
        ->and(array_column($k['bo'], 'slug'))->toBe(['lw-tr-a1-01', 'lw-tr-a1-02'])
        ->and($k['bo'][1])->toMatchArray(['title' => 'Essen', 'level' => 1, 'item_count' => 3, 'group_name_en' => 'Translate into German · A1', 'sort' => 200102])
        ->and($k['cau'][0])->toMatchArray(['sig' => 'lw:TR-A1-001', 'bo' => 'lw-tr-a1-01', 'answers' => ['Mein Bruder ist groß.', 'Mein Bruder ist gross.'], 'sort' => 0]);

    expect(ChuyenDeViet::boDich([['id' => 'TR-X', 'level' => 'A1', 'prompt_en' => 'x', 'accepted_answers_de' => []]])['loi'])->toHaveCount(1);
});
