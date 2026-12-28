<?php

use App\Support\CongKhai\MucLucNguPhap;

// Trang ngữ pháp công khai (docs/viec-trang-cong-khai.md): tên bài gọn, chữ để so. Phần tìm và chủ đề chạy trên database ở CongKhaiNguPhapTest.

it('các ý trong tên bài: bỏ mã bài, chỗ dẫn sang bài khác, ghi chú soạn bài, dấu thừa ở cuối; tên không có mã thì giữ', function (string $ten, array $y) {
    expect(MucLucNguPhap::cacY($ten))->toBe($y);
})->with([
    ['K01A · Sie or du? · Verb position · Two verbs you need now', ['Sie or du?', 'Verb position', 'Two verbs you need now']],
    ['K13B · weil — the verb goes to the end (repeat from K12) · weil + Perfekt …', ['weil — the verb goes to the end', 'weil + Perfekt']],
    ['K29A · Revision — the Konjunktiv II from K20 · Regular verbs (weak):', ['Revision — the Konjunktiv II', 'Regular verbs (weak)']],
    ['K33A · The Partizip II before a noun [book extension] · Longer attributes [recognise]', ['The Partizip II before a noun', 'Longer attributes']],
    ['K16B · Pay slip words · · Notice', ['Pay slip words', 'Notice']],
    ['Genus: der, die, das', ['Genus: der, die, das']],
    ['K01 · Hallo! · Hello!', ['Hallo!', 'Hello!']],
    ['', []],
]);

it('tên gọn: ý đầu là tên, các ý sau là phần phụ; bài có tên đặt riêng; tên tiếng Đức có tên phụ giữ cả hai', function () {
    $g = MucLucNguPhap::tenGon(['chinh' => 'K01A · Sie or du? · Verb position', 'duc' => false, 'phu' => null]);
    expect($g)->toBe(['chinh' => 'Sie or du?', 'phu' => 'Verb position', 'duc' => false, 'y' => ['Sie or du?', 'Verb position']]);

    $g = MucLucNguPhap::tenGon(['chinh' => 'K65B · Die Formen · Reflexive Verben mit Akkusativ', 'duc' => false, 'phu' => null], 'lw-k65b-grammatik');
    expect($g['chinh'])->toBe('Reflexive Verben')->and($g['duc'])->toBeTrue()->and($g['phu'])->toBe('Die Formen · Reflexive Verben mit Akkusativ');

    $g = MucLucNguPhap::tenGon(['chinh' => 'Plural', 'duc' => true, 'phu' => 'Số nhiều']);
    expect([$g['chinh'], $g['phu'], $g['duc'], $g['y']])->toBe(['Plural', 'Số nhiều', true, ['Plural', 'Số nhiều']]);

    // Tên chỉ có mã, không còn ý nào: giữ nguyên tên, không để trống
    expect(MucLucNguPhap::tenGon(['chinh' => 'K01A · ', 'duc' => false, 'phu' => null])['chinh'])->toBe('K01A · ');
});

it('chữ để so: thường, không dấu, mọi loại gạch như nhau', function () {
    expect(MucLucNguPhap::khongDau('  Präteritum — ĐỘNG  TỪ … groß '))->toBe('prateritum - dong tu gross');
});

it('chữ tìm: gộp khoảng trắng, cắt ở độ dài tối đa; không phải chữ thì rỗng', function () {
    expect(MucLucNguPhap::donChuTim("  der \n die  "))->toBe('der die')
        ->and(mb_strlen(MucLucNguPhap::donChuTim(str_repeat('ä', 200))))->toBe(MucLucNguPhap::TIM_TOI_DA)
        ->and(MucLucNguPhap::donChuTim(['a']))->toBe('')->and(MucLucNguPhap::donChuTim(null))->toBe('');
});

it('mẫu của mỗi chủ đề là biểu thức hợp lệ, khớp ý của nó và không khớp ý khác chủ đề', function (string $ma, array $khop, array $khong) {
    $mau = MucLucNguPhap::CHU_DE[$ma];
    foreach ($khop as $y) {
        expect(preg_match($mau, MucLucNguPhap::khongDau($y)))->toBe(1, "{$ma} phải khớp „{$y}“");
    }
    foreach ($khong as $y) {
        expect(preg_match($mau, MucLucNguPhap::khongDau($y)))->toBe(0, "{$ma} không được khớp „{$y}“");
    }
})->with([
    ['artikel', ['Three genders', 'Genitiv ohne Artikel', 'Mạo từ xác định'], ['The dative pronouns']],
    ['kasus', ['The accusative case (Akkusativ)', 'Das Genitivattribut', 'Two questions — two cases'], ['falls — "in case", "if"']],
    ['wortstellung', ['Verb position', 'Das Vorfeld bewusst besetzen', 'Order of the objects'], ['Position verbs: Wo? and Wohin?']],
    ['nebensatz', ['The dass-clause', 'Relativsätze mit was', 'obwohl — subordinate clause'], ['Word order']],
    ['vergangenheit', ['The Perfekt at work', 'als — one past event (a single time)', 'Präteritum or Perfekt?'], ['The perfect infinitive', 'Partizip I']],
    ['adjektiv', ['Adjective endings — the complete overview', 'Without an article — typical in ads'], ['Sending a card', 'Verbs with stem ending in -t or -d']],
    ['praeposition', ['mit + dative = by (vehicle)', 'um – am – von … bis', 'Präpositionen mit Genitiv'], ['What the flat has: haben + accusative']],
    ['konjunktiv', ['Unreal wenn-clauses', 'als ob + Konjunktiv II', 'Irreale Bedingung', 'Wishes'], ['Passive Präteritum: wurde + Partizip II']],
    // Tên bài tiếng Việt của A1, A2 (docs/viec-moi-tieng.md)
    ['kasus', ['Động từ đi với cách 3', 'Hai câu hỏi — hai cách', 'Tổng quan mạo từ và các cách'], ['Khuyên người khác: ba cách', 'So sánh các cách đi lại']],
    ['wortstellung', ['Vị trí của động từ', 'nicht đứng ở đâu?', 'Thứ tự các tân ngữ'], ['Động từ chỉ vị trí']],
    ['nebensatz', ['Mệnh đề quan hệ (Nominativ)'], ['Câu mệnh lệnh']],
    ['adjektiv', ['Tính từ đứng trước danh từ', 'Sau ein / kein / mein — cách 1 và cách 4', 'So sánh hơn trước danh từ'], ['sein + tính từ']],
    ['praeposition', ['seit + cách 3 = từ (lúc nào đến nay)', 'Giới từ đi với cách 4', 'Dạng rút gọn'], ['Căn hộ có gì: haben + cách 4']],
    ['konjunktiv', ['Mệnh đề wenn không có thật'], ['Mệnh đề wenn']],
    // Tên bài tiếng Việt của B1
    ['artikel', ['Danh từ giống đực'], ['bevor và während — hai thì không nhất thiết giống nhau', 'So sánh: giống và khác']],
    ['wortstellung', ['Khung câu — ôn tập', 'Từ nối và trật tự từ — tổng quan'], ['Tóm tắt ba từ nối']],
    ['nebensatz', ['Đại từ quan hệ — bảng đầy đủ (Nom, Akk, Dat)'], ['Đại từ sở hữu']],
    ['adjektiv', ['Partizip II trước danh từ', 'Tính từ dùng như danh từ'], ['Danh từ từ động từ']],
    ['konjunktiv', ['Mong ước', 'Điều kiện không có thật ở quá khứ'], ['Mong ước và kế hoạch của tôi']],
]);
