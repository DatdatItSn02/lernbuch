<?php

use App\Support\NhapNoiDung\AnhXa;

// Đức–Anh đợt 1b (docs/viec-de-en-dot-1b.md mục 4): ánh xạ file nhập theo tiếng gốc; file tiếng Việt cho kết quả như trước.

$o = fn (array $a) => json_decode((string) json_encode($a), false);

it('thẻ tiếng Việt: nghĩa, ví dụ {vi}, ghi chú như trước; không giữ ghi chú cũ', function () use ($o) {
    $c = $o(['key' => 'de-apfel', 'collection' => 'vocab', 'level' => 'A1', 'front' => 'der Apfel', 'pos' => 'noun', 'gender' => 'm',
        'meanings' => ['vi' => ['quả táo'], 'en' => ['apple']], 'examples' => [['de' => 'Ein Apfel.', 'vi' => 'Một quả táo.', 'origin' => 'written']],
        'note_vi' => 'Ghi chú.']);
    $x = AnhXa::the($c, 'n1.v');

    expect($x['con']['dich'])->toBe(['vi' => 'quả táo', 'en' => 'apple'])
        ->and($x['con']['vi_du'][0]['translations'])->toBe(['vi' => 'Một quả táo.'])
        ->and($x['dong']['note'])->toBe('Ghi chú.')->and($x['dong']['_giu_note'])->toBeFalse();
});

it('thẻ tiếng Anh: nghĩa, ví dụ {en}, ghi chú tiếng Anh; không có ghi chú thì giữ ghi chú cũ; có cả hai tiếng thì ví dụ có cả hai', function () use ($o) {
    $c = $o(['key' => 'de-kaffee', 'collection' => 'vocab', 'level' => 'A1', 'front' => 'der Kaffee', 'pos' => 'noun', 'gender' => 'm',
        'meanings' => ['en' => ['coffee']], 'examples' => [['de' => 'Ein Kaffee.', 'en' => 'A coffee.', 'origin' => 'written']], 'note_en' => 'Note.']);
    $x = AnhXa::the($c, 'n1.v', 'en');
    expect($x['con']['dich'])->toBe(['en' => 'coffee'])
        ->and($x['con']['vi_du'][0]['translations'])->toBe(['en' => 'A coffee.'])
        ->and($x['dong']['note'])->toBe('Note.')->and($x['dong']['_giu_note'])->toBeFalse();

    unset($c->note_en);
    $c->examples[0]->vi = 'Một ly cà phê.';
    $y = AnhXa::the($c, 'n1.v', 'en');
    expect($y['dong']['note'])->toBeNull()->and($y['dong']['_giu_note'])->toBeTrue()
        ->and($y['con']['vi_du'][0]['translations'])->toBe(['vi' => 'Một ly cà phê.', 'en' => 'A coffee.']);
});

it('bài ngữ pháp: tên theo tiếng gốc, khối ví dụ chỉ tiếng có, base_lang', function () use ($o) {
    $g = $o(['key' => 'a1-x', 'chapter' => 'C', 'level' => 'A1', 'title_vi' => 'Tên Việt', 'title_en' => 'English title',
        'blocks' => [['type' => 'example', 'de' => 'Hallo.', 'en' => 'Hello.'], ['type' => 'text', 'md' => 'Text **bold**.']]]);

    $en = AnhXa::bai($g, 'A1-10', 0, 'en');
    expect($en)->toMatchArray(['title' => 'English title', 'base_lang' => 'en'])
        ->and($en['blocks'][0])->toBe(['t' => 'ex', 'x' => 'Hallo.', 'L' => ['en' => 'Hello.']])
        ->and($en['blocks'][1])->toBe(['t' => 'p', 'x' => 'Text bold.']);

    $vi = AnhXa::bai($g, 'A1-10', 0);
    expect($vi)->toMatchArray(['title' => 'Tên Việt', 'base_lang' => 'vi']);
});

it('câu bài tập: giải thích theo tiếng gốc rồi tiếng kia; nhãn câu dịch theo tiếng; _goc', function () use ($o) {
    $x = $o(['key' => 'k-1', 'set' => 'bo', 'type' => 'translate', 'level' => 'A1', 'prompt' => 'Translate: Hi.', 'answers' => ['Hallo.'],
        'explain_vi' => 'Việt.', 'origin' => 'written']);

    expect(AnhXa::cau($x, 0, 'en'))->toMatchArray(['explanation' => 'Việt.', 'extra' => ['label' => 'Translate into German'], '_goc' => 'en'])
        ->and(AnhXa::cau($x, 0))->toMatchArray(['explanation' => 'Việt.', 'extra' => ['label' => 'Dịch sang tiếng Đức'], '_goc' => 'vi']);

    $x->explain_en = 'English.';
    expect(AnhXa::cau($x, 0, 'en')['explanation'])->toBe('English.')->and(AnhXa::cau($x, 0)['explanation'])->toBe('Việt.');
});

it('động từ: nghĩa của các tiếng có; chủ đề: name_vi nhận tiếng Anh khi không có tiếng Việt', function () use ($o) {
    $chia = ['praesens' => ['ich' => 'trinke', 'du' => 'trinkst', 'er' => 'trinkt', 'wir' => 'trinken', 'ihr' => 'trinkt', 'sie' => 'trinken'],
        'perfekt' => 'hat getrunken', 'praeteritum' => 'trank'];

    expect(AnhXa::dongTu($o(['infinitive' => 'trinken', 'level' => 'A1', 'meanings_en' => ['to drink'], 'conjugation' => $chia]))['meanings'])->toBe(['en' => 'to drink'])
        ->and(AnhXa::dongTu($o(['infinitive' => 'essen', 'level' => 'A1', 'meanings_vi' => ['ăn', 'dùng bữa'], 'conjugation' => $chia]))['meanings'])->toBe(['vi' => 'ăn; dùng bữa'])
        ->and(AnhXa::tenChuDe($o(['key' => 'x', 'title_en' => 'Drinks'])))->toBe(['name_vi' => 'Drinks', 'name_en' => 'Drinks'])
        ->and(AnhXa::tenChuDe($o(['key' => 'x', 'title_vi' => 'Đồ uống'])))->toBe(['name_vi' => 'Đồ uống', 'name_en' => null])
        ->and(AnhXa::tenChuDe($o(['key' => 'x', 'title_vi' => 'Đồ uống', 'title_en' => 'Drinks'])))->toBe(['name_vi' => 'Đồ uống', 'name_en' => 'Drinks']);
});
