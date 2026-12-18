<?php

use App\Support\NhapLernweb\ChuyenLoiThoai;

// Đức–Anh đợt 7a (docs/viec-de-en-dot-7a.md mục 3): tách hội thoại, lời thoại khoá học thành lượt lời và câu; dữ liệu tự viết.

it('hội thoại ba cột có dòng bối cảnh: bỏ bối cảnh, tiêu đề, dòng kẻ; người nói, tiếng Đức, tiếng Anh', function () {
    $md = "Morgens im Büro.\n\n| Wer | Deutsch | English |\n|---|---|---|\n| Ana | Hallo! | Hi! |\n| **Ben** | Guten *Tag*. | |";
    $r = ChuyenLoiThoai::luot($md);

    expect($r['loi'])->toBe([])
        ->and($r['luot'])->toBe([
            ['speaker' => 'Ana', 'de' => 'Hallo!', 'en' => 'Hi!'],
            ['speaker' => 'Ben', 'de' => 'Guten Tag.', 'en' => null],
        ]);
});

it('lời thoại hai cột Wer hoặc Text; hai bảng có dòng đậm xen giữa; người nói có dấu đậm và chấm giữa', function () {
    $md = "**Hörtext 1 — Straße:**\n| Wer | Deutsch |\n|---|---|\n| **Gespräch 1** · Kellner | Bitte schön. |\n\n**Hörtext 2:**\n| Text | Deutsch |\n|:--|:--|\n| 1 · Ansage | Achtung an Gleis 4. |";
    $r = ChuyenLoiThoai::luot($md);

    expect($r['loi'])->toBe([])
        ->and(array_column($r['luot'], 'speaker'))->toBe(['Gespräch 1 · Kellner', '1 · Ansage'])
        ->and(array_column($r['luot'], 'de'))->toBe(['Bitte schön.', 'Achtung an Gleis 4.'])
        ->and(array_column($r['luot'], 'en'))->toBe([null, null]);
});

it('bỏ lời dẫn sân khấu và dấu sao; lượt chỉ có lời dẫn bị bỏ', function () {
    $md = "| Wer | Deutsch |\n|---|---|\n| Gast | *(nach zehn Minuten)* Das Essen ist kalt. |\n| Kellner | *(geht weg)* |\n| Lehrerin | Das ist Maier mit *ai*. |";
    $r = ChuyenLoiThoai::luot($md);

    expect(array_column($r['luot'], 'de'))->toBe(['Das Essen ist kalt.', 'Das ist Maier mit ai.'])->and($r['loi'])->toBe([]);
});

it('lượt dài nhiều câu: mảnh không quá 400, nối lại ra chữ gốc, bản dịch ở mảnh đầu', function () {
    $cau = 'Wir treffen uns morgen um acht Uhr vor dem alten Bahnhof im Zentrum der Stadt. ';
    $dai = trim(str_repeat($cau, 11));
    $luot = [['speaker' => 'Jana', 'de' => $dai, 'en' => 'Long text.']];
    $c = ChuyenLoiThoai::cau($luot);

    expect(mb_strlen($dai))->toBeGreaterThan(800)
        ->and(count($c))->toBeGreaterThanOrEqual(3)
        ->and(max(array_map(fn ($x) => mb_strlen($x['text']), $c)))->toBeLessThanOrEqual(400)
        ->and(implode(' ', array_column($c, 'text')))->toBe($dai)
        ->and(array_column($c, 'translation'))->toBe(['Long text.', ...array_fill(0, count($c) - 1, null)])
        ->and(array_unique(array_column($c, 'speaker')))->toBe(['Jana'])
        ->and(ChuyenLoiThoai::soTach($luot))->toBe(1);
});

it('một câu 500 ký tự không có dấu chấm: cắt ở khoảng trắng, không mảnh nào quá 400', function () {
    $dai = trim(str_repeat('wort ', 100));
    $m = ChuyenLoiThoai::tach($dai);

    expect(count($m))->toBe(2)
        ->and(mb_strlen($m[0]))->toBeLessThanOrEqual(400)
        ->and(implode(' ', $m))->toBe($dai)
        ->and(ChuyenLoiThoai::tach('Kurz.'))->toBe(['Kurz.']);
});

it('lỗi: thân rỗng, không có bảng, dòng bảng một ô', function () {
    expect(ChuyenLoiThoai::luot(null)['loi'])->toBe(['không có lượt lời nào.'])
        ->and(ChuyenLoiThoai::luot("Nur Text.\nOhne Tabelle.")['loi'])->toBe(['không có lượt lời nào.'])
        ->and(ChuyenLoiThoai::luot("| Wer | Deutsch |\n|---|---|\n| Ana |\n| Ben | Ja. |"))
        ->toBe(['luot' => [['speaker' => 'Ben', 'de' => 'Ja.', 'en' => null]], 'loi' => ['dòng 3: bảng chỉ có một ô.']]);
});
