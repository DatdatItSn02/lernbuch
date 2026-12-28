<?php

use App\Support\BanDichAnh;
use App\Support\DichMay\KhoBanDich;
use App\Support\NhapLernweb\DocBanDich;

// docs/viec-moi-tieng.md bước 5: bản dịch theo mảnh của nội dung soạn bằng tiếng Anh. Lớp thuần, không đụng database.

/** @param  array<string, string>  $ban  chữ gốc → bản dịch */
function banDichMau(array $ban): BanDichAnh
{
    $ra = [];

    foreach ($ban as $goc => $dich) {
        $ra[KhoBanDich::khoa((string) $goc)] = ['text' => $dich, 'da_duyet' => false];
    }

    return new BanDichAnh($ra);
}

/** Ghi các file vào thư mục tạm <gốc>/vi. @param  array<string, list<array<string, mixed>|string>>  $tep */
function thuMucBanDich(array $tep): string
{
    $goc = sys_get_temp_dir().'/bandich-'.uniqid();
    mkdir("{$goc}/vi", 0777, true);

    foreach ($tep as $ten => $dong) {
        file_put_contents("{$goc}/vi/{$ten}.jsonl", implode("\n", array_map(fn ($d) => is_string($d) ? $d : json_encode($d, JSON_UNESCAPED_UNICODE), $dong))."\n");
    }

    return $goc;
}

it('md: đoạn, danh sách, khối trích, điểm có số, bảng; khung giữ nguyên, mảnh chưa dịch giữ nguyên văn', function () {
    $dich = banDichMau([
        'German has two ways to say "you".' => 'Tiếng Đức có hai cách nói "bạn".', 'Sie or du?' => 'Sie hay du?', 'Two verbs' => 'Hai động từ',
        '**Tipp:** Use **Sie**.' => '**Mẹo:** Dùng **Sie**.', 'I can greet.' => 'Tôi biết chào.', 'Use with' => 'Dùng với',
        '**du** | friends' => '**du** | bạn bè', 'Read it aloud.' => 'Đọc to lên.', 'Nice to meet you.' => 'Rất vui được gặp bạn.',
    ]);
    $goc = <<<'MD'
        **1. *Sie* or du?** German has two ways to say "you".

        | | Use with | Example |
        |---|---|---|
        | **du** | friends |
        | Kofi | Freut mich. | Nice to meet you. |

        > **Tipp:** Use **Sie**.
        - Ich kann grüßen. — *I can greet.*
        2. Read it aloud.
        **2. Two verbs.**
        Not translated yet.
        MD;

    expect($dich->md($goc))->toBe(<<<'MD'
        **1. Sie hay du?** Tiếng Đức có hai cách nói "bạn".

        |  | Dùng với | Example |
        |---|---|---|
        | **du** | bạn bè |
        | Kofi | Freut mich. | Rất vui được gặp bạn. |

        > **Mẹo:** Dùng **Sie**.
        - Ich kann grüßen. — *Tôi biết chào.*
        2. Đọc to lên.
        **2. Hai động từ.**
        Not translated yet.
        MD);
});

it('hội thoại: bản dịch theo cả câu Đức lẫn câu Anh; dấu * và chỉ dẫn không ảnh hưởng', function () {
    $dich = banDichMau([
        BanDichAnh::khoaCap('*(leise)* Wie geht es **Ihnen**?', 'How are you?') => 'Anh/chị khoẻ không ạ?',
        BanDichAnh::khoaCap("Wie geht's?", 'How are you?') => 'Bạn khoẻ không?',
    ]);

    expect(BanDichAnh::khoaCap('*(leise)* Wie geht es **Ihnen**?', ' How  are you? '))->toBe('Wie geht es Ihnen? | How are you?')
        ->and($dich->md("| Linh | Wie geht es Ihnen? | How are you? |\n| Kofi | Wie geht's? | How are you? |\n| Omar | Und dir? | And you? |"))
        ->toBe("| Linh | Wie geht es Ihnen? | Anh/chị khoẻ không ạ? |\n| Kofi | Wie geht's? | Bạn khoẻ không? |\n| Omar | Und dir? | And you? |")
        ->and($dich->cap("Wie geht's?", 'How are you?'))->toBe('Bạn khoẻ không?')
        ->and($dich->cap('Na?', 'How are you?'))->toBe('How are you?')->and($dich->cap('Na?', null))->toBeNull();
});

it('chu, cum: lời dặn hai tiếng chỉ đổi phần sau gạch cuối; tên ghép đổi từng phần; không có bản dịch nào thì nguyên văn', function () {
    $dich = banDichMau(['Complete.' => 'Điền vào chỗ trống.', 'Temperatures' => 'Nhiệt độ', 'Say "Ich heiße …" with your own name.' => 'Nói "Ich heiße …" với tên của bạn.']);

    expect($dich->chu('sein — oder haben? — Complete.'))->toBe('sein — oder haben? — Điền vào chỗ trống.')
        ->and($dich->chu('Say "Ich heiße …" with your own name.'))->toBe('Nói "Ich heiße …" với tên của bạn.')
        ->and($dich->chu('Ergänzen Sie.'))->toBe('Ergänzen Sie.')->and($dich->chu(null))->toBeNull()
        ->and($dich->cum('K11A · Weather with es · Temperatures'))->toBe('K11A · Weather with es · Nhiệt độ')
        ->and((new BanDichAnh([]))->md("| a | b |\n- c"))->toBe("| a | b |\n- c");
});

it('ghiChu: từng phần; ghi chú tiếng Đức có khoá riêng nên cùng chữ đó trong bài học không đổi theo; phanGhiChu gom đủ khoá', function () {
    $dich = banDichMau(['informal' => 'thân mật', BanDichAnh::khoaCap('zu Fuß gehen', BanDichAnh::GHI_CHU) => 'zu Fuß gehen = đi bộ']);

    expect($dich->ghiChu('informal · zu Fuß gehen · am Meer'))->toBe('thân mật · zu Fuß gehen = đi bộ · am Meer')
        ->and($dich->cum('zu Fuß gehen'))->toBe('zu Fuß gehen')->and($dich->md("| zu Fuß gehen |\n- zu Fuß gehen"))->toBe("| zu Fuß gehen |\n- zu Fuß gehen")
        ->and($dich->ghiChu(null))->toBeNull()->and((new BanDichAnh([]))->ghiChu('zu Fuß gehen'))->toBe('zu Fuß gehen')
        ->and(BanDichAnh::phanGhiChu('a · b'))->toBe(['a', 'b', 'a | note', 'b | note'])->and(BanDichAnh::phanGhiChu(null))->toBe([]);
});

it('manh: liệt kê đủ các mảnh cần tra, bỏ dòng kẻ, dòng trống và ô chỉ có số', function () {
    expect(BanDichAnh::manh("**1. Sie or du?** Two ways.\n\n|---|---|\n| 12 | twelve |\n- Hallo. — *Hello.*"))
        ->toBe(['Sie or du?', 'Two ways.', '12 | twelve', 'twelve', 'Hallo. — *Hello.*', 'Hello.'])
        ->and(BanDichAnh::manh('| Kofi | Gut. | Fine. |'))->toBe(['Kofi | Gut. | Fine.', 'Gut. | Fine.', 'Kofi', 'Gut.', 'Fine.']);
});

it('đọc file: gộp mọi file của tiếng, câu có de thì khoá theo cặp, dòng trùng cùng bản dịch thì bỏ qua', function () {
    [$ds, $loi] = DocBanDich::doc(thuMucBanDich([
        'khoa-k01' => [['en' => ' Hello! ', 'vi' => 'Xin chào! '], ['de' => 'Und **dir**?', 'en' => 'And you?', 'vi' => 'Còn bạn?']],
        'khoa-k02' => [['en' => 'Hello!', 'vi' => 'Xin chào!'], '', ['en' => 'a | b', 'vi' => 'a | c']],
    ]), 'vi');

    expect($loi)->toBe([])->and(array_column($ds, 'dich', 'goc'))->toBe(['Hello!' => 'Xin chào!', 'Und dir? | And you?' => 'Còn bạn?', 'a | b' => 'a | c'])
        ->and(array_column($ds, 'tep'))->toBe(['khoa-k01', 'khoa-k01', 'khoa-k02'])->and(array_key_first($ds))->toBe(KhoBanDich::khoa('Hello!'));
});

it('đọc file: dòng sai báo tên file, số dòng, lý do', function (array|string $dong, string $loi) {
    [, $ds] = DocBanDich::doc(thuMucBanDich(['k' => [['en' => 'Hello!', 'vi' => 'Xin chào!'], $dong]]), 'vi');

    expect($ds)->toHaveCount(1)->and($ds[0])->toStartWith('k.jsonl dòng 2: ')->toContain($loi);
})->with([
    'JSON hỏng' => ['{"en":', 'không đọc được JSON'],
    'thiếu bản dịch' => [['en' => 'Bye!'], 'thiếu vi'],
    'chữ gốc trống' => [['en' => ' ', 'vi' => 'x'], 'thiếu en'],
    'quá dài' => [['en' => 'x', 'vi' => str_repeat('a', 4001)], 'dài quá 4000'],
    'có xuống dòng' => [['en' => "a\nb", 'vi' => 'c'], 'có xuống dòng'],
    'khoá lạ' => [['en' => 'a', 'vi' => 'b', 'zh' => 'c'], 'khoá lạ zh'],
    'chưa dịch' => [['en' => 'Bye!', 'vi' => 'Bye!'], 'giống hệt chữ gốc'],
    'thiếu ô' => [['en' => 'a | b | c', 'vi' => 'a | b'], 'số ô của hàng khác'],
    'dấu * không đóng' => [['en' => 'Use **Sie**.', 'vi' => 'Dùng **Sie*.'], 'dấu * không khớp'],
    'hai bản dịch khác nhau' => [['en' => 'Hello!', 'vi' => 'Chào!'], 'đã có bản dịch khác ở k'],
]);

it('đọc file: không có file nào của tiếng thì ném lỗi', function () {
    DocBanDich::doc(thuMucBanDich([]), 'vi');
})->throws(RuntimeException::class, 'Không thấy file .jsonl nào');

it('file thật database/data/ban-dich: không lỗi, đủ số mảnh ghi ở config, bản tiếng Việt không bỏ quên chữ Anh dài', function () {
    [$ds, $loi] = DocBanDich::doc(__DIR__.'/../../database/data/ban-dich', 'vi');
    $mong = (require __DIR__.'/../../config/lernweb.php')['mong_doi']['ban-dich'];

    expect($loi)->toBe([])->and(count($ds))->toBe($mong['manh_vi']);

    foreach ($ds as $d) {
        expect($d['dich'])->not->toMatch('/[<>]{2}|\bTODO\b/', $d['goc']);
    }
});
