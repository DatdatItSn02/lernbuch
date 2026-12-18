<?php

use App\Support\NhapLernweb\ChuyenBaiDoc;

// Đức–Anh đợt 4 (docs/viec-de-en-dot-4.md mục 4): chuyển một bài lesen.json, trên mẫu tự viết tests/fixtures/lernweb/lesen.

/** @return array<string, mixed> bài thứ $i của mẫu, đã sửa bằng $sua */
function baiMauDoc(int $i = 0, ?callable $sua = null): array
{
    $ds = json_decode((string) file_get_contents(dirname(__DIR__).'/fixtures/lernweb/lesen/lesen.json'), true);

    return $sua !== null ? $sua($ds[$i]) : $ds[$i];
}

it('chuyển bài: mã, cấp, thân giữ "## ", bảng từ có def và focus, thứ tự', function () {
    $r = ChuyenBaiDoc::bai(baiMauDoc());

    expect($r['loi'])->toBe([])
        ->and($r['bai'])->toMatchArray(['code' => 'lesen-a1-01', 'level' => 1, 'kind' => 'story', 'minutes' => 30, 'sort' => 101, 'access_tier' => 2])
        ->and($r['bai']['body'])->toContain("\n\n## Am See\n\n")
        ->and(json_decode($r['bai']['glossary'], true)[0])->toBe(['de' => 'der See', 'en' => 'lake', 'focus' => true])
        ->and(json_decode($r['bai']['glossary'], true)[2])->toBe(['de' => 'treffen', 'en' => 'to meet', 'def' => 'jemanden sehen und sprechen']);
    expect(ChuyenBaiDoc::bai(baiMauDoc(1))['bai'])->toMatchArray(['level' => 3, 'sort' => 401]);
});

it('chuyển từng dạng câu đúng cột', function () {
    $c = collect(ChuyenBaiDoc::bai(baiMauDoc())['cau'])->keyBy('code');

    expect($c['a1-01.r01'])->toMatchArray(['type' => 'tfn', 'answer' => 'richtig', 'extra' => null])
        ->and($c['a1-01.r03'])->toMatchArray(['type' => 'tfn', 'answer' => 'nicht', 'evidence' => null, 'extra' => ['note' => 'The story does not mention a sister.']])
        ->and($c['a1-01.r04'])->toMatchArray(['type' => 'choice', 'answer' => 'Tom', 'distractors' => ['ihre Mutter', 'einen Lehrer']])
        ->and($c['a1-01.r05'])->toMatchArray(['type' => 'order', 'answer' => '', 'items' => ['Mia fährt zum See.', 'Mia trifft Tom.', 'Sie schwimmen.', 'Mia fährt nach Hause.']])
        ->and($c['a1-01.r05']['extra']['ev'])->toHaveCount(4)
        ->and($c['a1-01.r06'])->toMatchArray(['type' => 'match', 'items' => null])
        ->and($c['a1-01.r06']['extra']['pairs'][1])->toBe(['Tom', 'hat einen Ball'])
        ->and($c['a1-01.r07'])->toMatchArray(['type' => 'gap', 'answer' => 'zwei', 'items' => ['2']])
        ->and($c['a1-01.r08'])->toMatchArray(['type' => 'gap', 'items' => null])
        ->and($c['a1-01.r09'])->toMatchArray(['type' => 'open', 'extra' => ['sample_de' => 'Am Samstag fahre ich gern Rad.', 'sample_en' => 'On Saturday I like cycling.', 'criteria' => ['Aktivität', 'Tag', 'ganzer Satz']]])
        ->and($c['a1-01.v01'])->toMatchArray(['kind' => 'vocab', 'type' => 'choice', 'question' => 'der See', 'answer' => 'lake', 'extra' => ['opt_lang' => 'en'], 'sort' => 101])
        ->and($c['a1-01.v02'])->toMatchArray(['answer' => 'jemanden sehen und sprechen', 'extra' => null]);
});

it('lỗi: câu chứng minh không khớp hay khớp hai chỗ, dạng lạ, đáp án ngoài khoảng, cấp lạ, id sai mẫu', function (callable $sua, string $chua) {
    $r = ChuyenBaiDoc::bai(baiMauDoc(0, $sua));

    expect($r['bai'])->toBeNull()->and($r['cau'])->toBe([])
        ->and(collect($r['loi'])->contains(fn ($l) => str_contains($l, $chua)))->toBeTrue();
})->with([
    'ev không khớp' => [function ($b) {
        $b['exercises'][0]['ev'] = 'Das steht nicht da.';

        return $b;
    }, 'khớp 0 chỗ'],
    'ev khớp hai chỗ' => [function ($b) {
        $b['exercises'][0]['ev'] = 'Mia';

        return $b;
    }, 'cần đúng một'],
    'dạng lạ' => [function ($b) {
        $b['exercises'][1]['type'] = 'xx';

        return $b;
    }, 'dạng lạ'],
    'mc ngoài khoảng' => [function ($b) {
        $b['exercises'][3]['a'] = 5;

        return $b;
    }, 'ngoài các lựa chọn'],
    'vocab ngoài khoảng' => [function ($b) {
        $b['vocab'][0]['glossary_index'] = 99;

        return $b;
    }, 'glossary_index'],
    'cấp lạ' => [function ($b) {
        $b['level'] = 'Z9';

        return $b;
    }, 'cấp lạ'],
    'mã câu trùng' => [function ($b) {
        $b['exercises'][1]['id'] = 'a1-01.r01';

        return $b;
    }, 'trống hoặc trùng'],
    'thân ngắn' => [function ($b) {
        $b['paragraphs'] = ['Kurz.'];
        $b['exercises'] = [];

        return $b;
    }, 'thân bài'],
]);

it('id sai mẫu thì không chuyển', function () {
    expect(ChuyenBaiDoc::bai(['id' => 'x1-01'])['loi'][0])->toContain('sai mẫu');
});
