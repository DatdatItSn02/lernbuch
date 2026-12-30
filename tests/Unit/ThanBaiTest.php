<?php

use App\Support\CongKhai\ThanBai;

// Bài ngữ pháp trên trang công khai: mã chương và ghi chú soạn bài không hiện cho người đọc (docs/viec-trang-cong-khai.md).

it('tên bài, tiêu đề phần: bỏ ghi chú soạn bài, chỗ dẫn sang chương khác, dấu thừa', function (string $ten, string $ra) {
    expect(ThanBai::boMa($ten))->toBe($ra);
})->with([
    ['weil — the verb goes to the end (repeat from K12)', 'weil — the verb goes to the end'],
    ['Comparing ways to travel (K21 and K20)', 'Comparing ways to travel'],
    ['Checklist — A2.1 (K13–K18)', 'Checklist — A2.1'],
    ['Revision — the Konjunktiv II from K20', 'Revision — the Konjunktiv II'],
    ['Without an article [book extension] — typical in ads', 'Without an article — typical in ads'],
    ['haben + zu and sein + zu [recognise]', 'haben + zu and sein + zu'],
    ['können (can, to be able to)', 'können (can, to be able to)'],
    ['', ''],
]);

it('thân bài: bỏ ghi chú soạn bài ở đầu đoạn và giữa câu, giữ link và dấu ngoặc vuông khác', function () {
    expect(ThanBai::boGhiChu("[book extension]. In notices the **action** is important.\n\ngegen [recognise] 8 Uhr"))->toBe("In notices the **action** is important.\n\ngegen 8 Uhr")
        ->and(ThanBai::boGhiChu("[phần mở rộng]. Trong thông báo …\n\n*Dativ* [phần mở rộng] | dem"))->toBe("Trong thông báo …\n\n*Dativ* | dem")
        ->and(ThanBai::boGhiChu('| gegen [recognise] | Akkusativ |'))->toBe('| gegen | Akkusativ |')
        ->and(ThanBai::boGhiChu('Ich heiße [Name]. [Duden](https://www.duden.de)'))->toBe('Ich heiße [Name]. [Duden](https://www.duden.de)')
        ->and(ThanBai::boGhiChu(''))->toBe('');
});

it('mã chương thành link tới bài của chương; bài B tới bài B; chương lạ chỉ còn chữ; trong thẻ thì giữ', function () {
    $dich = ['20' => 'https://x.test/a?b=1&c=2', '20b' => 'https://x.test/20b'];
    expect(ThanBai::linkChuong('<p>see K20.</p>', $dich))->toBe('<p>see <a href="https://x.test/a?b=1&amp;c=2"><span lang="de">Kapitel 20</span></a>.</p>')
        ->and(ThanBai::linkChuong('(K20B)', $dich))->toBe('(<a href="https://x.test/20b"><span lang="de">Kapitel 20</span></a>)')
        // Bài C không công khai: về bài đầu của chương; chương không có bài nào: chỉ còn chữ
        ->and(ThanBai::linkChuong('K20C', $dich))->toContain('href="https://x.test/a')
        ->and(ThanBai::linkChuong('from K07 and K38', $dich))->toBe('from <span lang="de">Kapitel 7</span> and <span lang="de">Kapitel 38</span>')
        ->and(ThanBai::linkChuong('<a href="/K20">Kino</a> OK1 K2 K200', $dich))->toBe('<a href="/K20">Kino</a> OK1 K2 K200')
        ->and(ThanBai::linkChuong('', $dich))->toBe('');
});

it('bảng tra chương: từng bài, và bài đầu tiên của chương dù danh sách xếp lộn; mã khác thì bỏ qua', function () {
    $bang = ThanBai::cacBaiTheoChuong(['lw-k20c-grammatik', 'lw-k20b-grammatik', 'g-A1-22', 'lw-k07a-grammatik'], fn (string $s) => "/{$s}");
    expect($bang)->toBe(['07a' => '/lw-k07a-grammatik', '07' => '/lw-k07a-grammatik', '20b' => '/lw-k20b-grammatik', '20' => '/lw-k20b-grammatik', '20c' => '/lw-k20c-grammatik'])
        ->and(ThanBai::cacBaiTheoChuong([], fn (string $s) => $s))->toBe([]);
});

it('bảng nằm trong khung; chỉ bảng có thể rộng hơn màn điện thoại mới xếp thành khối, ô mang nhãn cột', function () {
    $hep = '<table><tr><th>der</th><th>den</th></tr><tr><td>ein</td><td>einen</td></tr></table>';
    $rong = '<table><tr><th>ich</th><th>du</th><th>er/sie/es</th><th>wir</th><th>ihr</th><th>sie/Sie</th></tr><tr><td>werde</td><td>wirst</td><td><strong>wird</strong></td><td>werden</td><td>werdet</td><td>werden</td></tr></table>';
    expect(ThanBai::beRongBang($hep))->toBe((3 + 5) * 8 + 12)
        ->and(ThanBai::beRongBang($rong))->toBe((5 + 5 + 9 + 6 + 6 + 7) * 8 + 5 * 12)
        ->and(ThanBai::beRongBang('<table></table>'))->toBe(0);

    expect(ThanBai::bocBang("<p>a</p>{$hep}<p>b</p>{$rong}"))
        ->toBe('<p>a</p><div class="lb-ck-bang">'.$hep.'</div><p>b</p><div class="lb-ck-bang" data-xep>'.$rong.'</div>')
        ->and(ThanBai::bocBang('<p>không có bảng</p>'))->toBe('<p>không có bảng</p>')
        ->and(ThanBai::bocBang('<table><thead><tr><th>Situation</th><th>Was man <em>sagt</em></th><th></th></tr></thead><tbody><tr><td>Im Restaurant bestellen</td><td>Die Rechnung, bitte schön &amp; danke Unabhängigkeitserklärung</td><td>x</td></tr></tbody></table>'))
        ->toBe('<div class="lb-ck-bang" data-xep><table><thead><tr><th>Situation</th><th>Was man <em>sagt</em></th><th></th></tr></thead><tbody><tr><td>Im Restaurant bestellen</td><td data-nhan="Was man sagt">Die Rechnung, bitte schön &amp; danke Unabhängigkeitserklärung</td><td>x</td></tr></tbody></table></div>')
        // Hàng thiếu ô, chữ có thực thể HTML: không lỗi
        ->and(ThanBai::beRongBang('<table><tr><th>a</th><th>b</th></tr><tr><td>&quot;x&quot;</td></tr></table>'))->toBe((3 + 1) * 8 + 12);
});
