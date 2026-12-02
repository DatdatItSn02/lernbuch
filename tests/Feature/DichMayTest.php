<?php

use App\Support\DichMay\DichMay;

// G3 tuần 3, mục tự kiểm 4: bộ kiểm bản dịch máy (mỗi luật một ca đạt, một ca trượt), chia lô, đọc câu trả lời.

it('hopLe: mỗi luật một ca trượt', function (string $goc, string $dich, string $kind, string $luat) {
    expect(DichMay::hopLe($goc, $dich, $kind))->toBe($luat);
})->with([
    'rỗng' => ['Ví dụ', '   ', 'grammar_text', 'rong'],
    'quá dài' => ['Ví dụ ngắn', str_repeat('x', 41), 'grammar_text', 'dai'],
    'còn chữ Việt' => ['Ví dụ', 'Examples (ví dụ)', 'grammar_text', 'con_viet'],
    'có chữ Hán' => ['Ví dụ', 'Examples 例子', 'grammar_text', 'con_viet'],
    'lệch số xuống dòng' => ["Dòng một\nDòng hai", 'Line one line two', 'grammar_text', 'ky_hieu'],
    'mất chỗ trống' => ['Điền ____ vào', 'Fill in', 'ex_instr', 'ky_hieu'],
    'mất mũi tên' => ['Frau là giống cái → die Frau.', 'Frau is feminine: die Frau.', 'ex_explanation', 'ky_hieu'],
    'mất dấu cần nhớ' => ['📌 Quy tắc: nhớ mạo từ', 'Rule: remember the article', 'grammar_text', 'ky_hieu'],
    'mất từ có ü' => ['Số nhiều giống số ít: ein Brötchen, zwei Brötchen.', 'Plural same as singular: one roll, two rolls.', 'card_tip', 'chu_duc'],
    'mất đoạn „…“' => ['Gọi là „Mitglied sein“ khi', 'Called „being a member“ when', 'ex_explanation', 'chu_duc'],
    'đổi chữ ngoài ngoặc của đề' => ['____ Lampe ist hell. (cái đèn)', '____ Lamp is bright. (the lamp)', 'ex_prompt', 'ngoai_ngoac'],
]);

it('hopLe: các ca đạt (giữ ký hiệu, chữ Đức; đề chỉ đổi phần trong ngoặc; chuỗi ngắn được dài tới 40)', function (string $goc, string $dich, string $kind) {
    expect(DichMay::hopLe($goc, $dich, $kind))->toBeNull();
})->with([
    'ngắn' => ['Ví dụ', 'Examples of usage in context', 'grammar_text'],
    'giữ mũi tên, chữ Đức' => ['Frau là giống cái → die Frau.', 'Frau is feminine → die Frau.', 'ex_explanation'],
    'giữ xuống dòng, ****' => ["**Lưu ý**\nNhớ học kèm mạo từ", "**Note**\nAlways learn the article", 'grammar_text'],
    'giữ chỗ trống' => ['Điền ____ vào', 'Fill ____ in', 'ex_instr'],
    'giữ từ có ü' => ['Số nhiều giống số ít: ein Brötchen, zwei Brötchen.', 'Plural same as singular: ein Brötchen, zwei Brötchen.', 'card_tip'],
    'đề chỉ đổi trong ngoặc' => ['____ Lampe ist hell. (cái đèn)', '____ Lampe ist hell. (the lamp)', 'ex_prompt'],
    'à la carte vẫn được' => ['Gọi món', 'Order à la carte', 'grammar_text'],
]);

it('chuDuc: lấy đoạn „…“ và từ có ä ö ü ß, bỏ dấu câu hai đầu, không trùng', function () {
    expect(DichMay::chuDuc('Nói „Grüß Gott“ ở Bayern; größer, größer! (Straße)'))->toBe(['„Grüß Gott“', 'Grüß', 'größer', 'Straße']);
});

it('chiaLo: liền nhau cùng loại, tối đa 30 chuỗi và 5.000 ký tự; chuỗi quá dài đứng một mình', function () {
    $c = fn (string $kind, int $dai, int $i) => ['kind' => $kind, 'ref' => 'r', 'text' => str_repeat('a', $dai), 'khoa' => (string) $i];
    $ds = [];

    for ($i = 0; $i < 65; $i++) {
        $ds[] = $c('grammar_text', 10, $i);
    }

    $ds[] = $c('grammar_cell', 10, 100);
    $ds[] = $c('grammar_cell', 6000, 101);
    $ds[] = $c('grammar_cell', 2600, 102);
    $ds[] = $c('grammar_cell', 2600, 103);

    expect(array_map(fn ($lo) => [$lo[0]['kind'], count($lo)], DichMay::chiaLo($ds)))->toBe([
        ['grammar_text', 30], ['grammar_text', 30], ['grammar_text', 5], ['grammar_cell', 1], ['grammar_cell', 1], ['grammar_cell', 1], ['grammar_cell', 1],
    ])->and(DichMay::chiaLo([]))->toBe([]);
});

it('docTraLoi: đọc đúng khuôn; bỏ mục thiếu i, i lạ, i trùng; không phải JSON hay sai khuôn thì null', function () {
    expect(DichMay::docTraLoi('{"items":[{"i":0,"en":"A"},{"i":1,"en":"B"}]}', 2))->toBe([0 => 'A', 1 => 'B'])
        ->and(DichMay::docTraLoi('{"items":[{"en":"A"},{"i":5,"en":"X"},{"i":"1","en":"Y"},{"i":1,"en":"B"}]}', 2))->toBe([1 => 'B'])
        ->and(DichMay::docTraLoi('{"items":[{"i":0,"en":"A"},{"i":0,"en":"A2"},{"i":1,"en":"B"}]}', 2))->toBe([1 => 'B'])
        ->and(DichMay::docTraLoi('không phải JSON', 2))->toBeNull()
        ->and(DichMay::docTraLoi('{"data":[]}', 2))->toBeNull()
        ->and(DichMay::docTraLoi('{"items":{"a":{"i":0,"en":"A"}}}', 2))->toBeNull();
});
