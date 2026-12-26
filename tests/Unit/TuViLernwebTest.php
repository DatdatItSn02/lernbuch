<?php

use App\Support\MeoGiong;
use App\Support\NhapLernweb\DocTuVi;

// Hoàn thiện A1, A2 chặng 3 (docs/viec-hoan-thien-a1-a2.md): đọc và kiểm file nghĩa Việt, câu ví dụ, mẹo giống từ của gói tu-vi.

/** Ghi các dòng vào một thư mục tạm có tu-a1.jsonl; dòng là mảng (mã hoá JSON) hay chuỗi để nguyên. @param  list<array<string, mixed>|string>  $dong */
function thuMucTuVi(array $dong, string $tep = 'tu-a1.jsonl'): string
{
    $thuMuc = sys_get_temp_dir().'/tuvi-'.uniqid();
    mkdir($thuMuc);
    file_put_contents("{$thuMuc}/{$tep}", implode("\n", array_map(fn ($d) => is_string($d) ? $d : json_encode($d, JSON_UNESCAPED_UNICODE), $dong))."\n");

    return $thuMuc;
}

it('mẹo giống từ: đọc đúng năm loại, bỏ khoá lạ', function (array $vao, array $ra) {
    expect(MeoGiong::doc($vao))->toBe($ra);
})->with([
    'từ ghép' => [['kind' => 'compound', 'first' => ' Haus ', 'last' => 'Nummer', 'la' => 1], ['kind' => 'compound', 'first' => 'Haus', 'last' => 'Nummer']],
    'đuôi' => [['kind' => 'ending', 'ending' => '-ung'], ['kind' => 'ending', 'ending' => '-ung']],
    'đuôi có ngoại lệ' => [['kind' => 'ending', 'ending' => '-ment', 'often' => true], ['kind' => 'ending', 'ending' => '-ment', 'often' => true]],
    'often không phải true thì bỏ' => [['kind' => 'ending', 'ending' => '-ment', 'often' => 1], ['kind' => 'ending', 'ending' => '-ment']],
    'nhóm' => [['kind' => 'group', 'group' => 'time'], ['kind' => 'group', 'group' => 'time']],
    'ngoại lệ' => [['usual' => 'die', 'kind' => 'exception', 'ending' => '-e'], ['kind' => 'exception', 'ending' => '-e', 'usual' => 'die']],
    'người' => [['kind' => 'person', 'first' => 'x'], ['kind' => 'person']],
]);

it('mẹo giống từ: dữ liệu sai dạng thì null', function (mixed $vao) {
    expect(MeoGiong::doc($vao))->toBeNull();
})->with([
    'không phải mảng' => ['-ung'], 'null' => [null], 'không có kind' => [['ending' => '-ung']], 'loại lạ' => [['kind' => 'khac']],
    'từ ghép thiếu nửa sau' => [['kind' => 'compound', 'first' => 'Haus']], 'từ ghép có chữ trống' => [['kind' => 'compound', 'first' => ' ', 'last' => 'Nummer']],
    'từ ghép quá dài' => [['kind' => 'compound', 'first' => str_repeat('a', 61), 'last' => 'Nummer']],
    'đuôi thiếu dấu gạch' => [['kind' => 'ending', 'ending' => 'ung']], 'đuôi chữ hoa' => [['kind' => 'ending', 'ending' => '-UNG']],
    'đuôi có thẻ HTML' => [['kind' => 'ending', 'ending' => '-<b>']], 'nhóm lạ' => [['kind' => 'group', 'group' => 'tiere']],
    'ngoại lệ thiếu giống thường gặp' => [['kind' => 'exception', 'ending' => '-e']], 'giống lạ' => [['kind' => 'exception', 'ending' => '-e', 'usual' => 'den']],
]);

it('cuaExtra: nhận chuỗi JSON hay mảng; không có, hỏng thì null', function () {
    expect(MeoGiong::cuaExtra('{"ipa":"x","gender_tip":{"kind":"person"}}'))->toBe(['kind' => 'person'])
        ->and(MeoGiong::cuaExtra(['gender_tip' => ['kind' => 'group', 'group' => 'ge']]))->toBe(['kind' => 'group', 'group' => 'ge'])
        ->and(MeoGiong::cuaExtra('{"ipa":"x"}'))->toBeNull()->and(MeoGiong::cuaExtra('{hỏng'))->toBeNull()
        ->and(MeoGiong::cuaExtra(null))->toBeNull()->and(MeoGiong::cuaExtra('{"gender_tip":"chữ"}'))->toBeNull();
});

it('file thật database/data/lernweb-vi: không lỗi, đủ số dòng, câu, mẹo ghi ở config', function () {
    [$dong, $loi] = DocTuVi::doc(__DIR__.'/../../database/data/lernweb-vi');
    $mong = (require __DIR__.'/../../config/lernweb.php')['mong_doi']['tu-vi'];

    expect($loi)->toBe([])
        ->and([
            'dong' => count($dong),
            'cau' => count(array_filter($dong, fn ($d) => $d['vd'] !== null)),
            'cau_co_san' => array_sum(array_map(fn ($d) => count($d['cau']), $dong)),
            'meo' => count(array_filter($dong, fn ($d) => $d['meo'] !== null)),
        ])->toBe(array_intersect_key($mong, ['dong' => 0, 'cau' => 0, 'cau_co_san' => 0, 'meo' => 0]));

    foreach ($dong as $k => $d) {
        // Nghĩa ngắn như từ điển, không lẫn thẻ HTML; mẹo của từ ghép ghép lại đúng từ, đuôi có thật ở cuối từ
        expect(mb_strlen($d['vi']))->toBeLessThanOrEqual(80, $k)->and($d['vi'].($d['vd']['vi'] ?? '').implode('', array_column($d['cau'], 'vi')))->not->toMatch('/[<>{}]/', $k)
            // Bản tiếng Anh không lẫn chữ riêng của tiếng Việt, bản tiếng Việt không bỏ quên nguyên câu Đức
            ->and($d['vd']['en'] ?? '')->not->toMatch('/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/iu', $k);

        foreach ([...($d['vd'] !== null ? [$d['vd']] : []), ...$d['cau']] as $c) {
            expect($c['vi'])->not->toBe($c['de'], $k);
        }

        $tu = mb_strtolower(preg_replace('/^(der|die|das) /', '', $d['de']) ?? '');
        $meo = $d['meo'];

        if (isset($meo['last'])) {
            expect($tu)->toEndWith(mb_strtolower((string) $meo['last']), $k)->and($tu)->toStartWith(mb_strtolower(mb_substr((string) $meo['first'], 0, 2)), $k);
        } elseif (isset($meo['ending'])) {
            // Mẹo -ent nói chung cho người có đuôi -ent, -ant, -ist
            expect($tu)->toMatch($meo['ending'] === '-ent' ? '/(ent|ant|ist)$/' : '/'.substr((string) $meo['ending'], 1).'$/u', $k);
        }
    }
});

it('đọc nhiều file, cắt khoảng trắng, vd, cau và meo tuỳ chọn; thẻ mẫu giới từ lw-g-…', function () {
    $thuMuc = thuMucTuVi([
        ['k' => 'lw-v-00003-1', 'de' => ' der Name ', 'vi' => ' tên ', 'vd' => ['de' => 'Wie ist Ihr Name? ', 'en' => " What's your name? ", 'vi' => ' Tên anh là gì?']],
        ['k' => 'lw-g-0001', 'de' => 'warten auf + Akk.', 'vi' => 'chờ', 'cau' => [['de' => 'Ich warte auf dich. ', 'vi' => ' Mình chờ bạn.']]],
    ]);
    file_put_contents("{$thuMuc}/tu-a2.jsonl", '{"k":"lw-x-00001-1","de":"die Heizung","vi":"lò sưởi","meo":{"kind":"ending","ending":"-ung"}}'."\n\n");
    file_put_contents("{$thuMuc}/khac.jsonl", "hỏng\n");

    expect(DocTuVi::doc($thuMuc))->toBe([[
        'lw-v-00003-1' => ['de' => 'der Name', 'vi' => 'tên', 'vd' => ['de' => 'Wie ist Ihr Name?', 'vi' => 'Tên anh là gì?', 'en' => "What's your name?"], 'cau' => [], 'meo' => null],
        'lw-g-0001' => ['de' => 'warten auf + Akk.', 'vi' => 'chờ', 'vd' => null, 'cau' => [['de' => 'Ich warte auf dich.', 'vi' => 'Mình chờ bạn.']], 'meo' => null],
        'lw-x-00001-1' => ['de' => 'die Heizung', 'vi' => 'lò sưởi', 'vd' => null, 'cau' => [], 'meo' => ['kind' => 'ending', 'ending' => '-ung']],
    ], []]);
});

it('dòng sai: báo tên file, số dòng, lý do; dòng đó không vào kết quả', function (array|string $dong, string $loi) {
    [$ra, $ds] = DocTuVi::doc(thuMucTuVi([['k' => 'lw-v-00001-1', 'de' => 'Hallo!', 'vi' => 'xin chào'], $dong]));

    expect(array_keys($ra))->toBe(['lw-v-00001-1'])->and($ds)->toHaveCount(1)->and($ds[0])->toStartWith('tu-a1.jsonl dòng 2')->toContain($loi);
})->with([
    'JSON hỏng' => ['{"k": "lw-v', 'không đọc được JSON'],
    'mã sai' => [['k' => 'lw-g-00001-1', 'de' => 'x', 'vi' => 'y'], 'k không phải mã thẻ từ'],
    'mã trùng' => [['k' => 'lw-v-00001-1', 'de' => 'Hallo!', 'vi' => 'chào'], 'mã thẻ trùng'],
    'thiếu mặt trước' => [['k' => 'lw-v-00002-1', 'vi' => 'y'], 'thiếu de'],
    'nghĩa trống' => [['k' => 'lw-v-00002-1', 'de' => 'x', 'vi' => '  '], 'vi trống'],
    'nghĩa quá dài' => [['k' => 'lw-v-00002-1', 'de' => 'x', 'vi' => str_repeat('a', 501)], 'vi trống hay quá 500 ký tự'],
    'câu thiếu bản dịch' => [['k' => 'lw-v-00002-1', 'de' => 'x', 'vi' => 'y', 'vd' => ['de' => 'Satz.']], 'vd phải có de và vi'],
    'câu có bản tiếng Anh trống' => [['k' => 'lw-v-00002-1', 'de' => 'x', 'vi' => 'y', 'vd' => ['de' => 'Satz.', 'en' => ' ', 'vi' => 'Câu.']], 'vd phải có de và vi (en tuỳ chọn)'],
    'cau không phải danh sách' => [['k' => 'lw-v-00002-1', 'de' => 'x', 'vi' => 'y', 'cau' => ['de' => 'Satz.', 'vi' => 'Câu.']], 'cau phải là danh sách {de, vi}'],
    'cau thiếu bản dịch' => [['k' => 'lw-v-00002-1', 'de' => 'x', 'vi' => 'y', 'cau' => [['de' => 'Satz.']]], 'cau phải là danh sách {de, vi}'],
    'cau không nhận tiếng Anh' => [['k' => 'lw-v-00002-1', 'de' => 'x', 'vi' => 'y', 'cau' => [['de' => 'Satz.', 'en' => 'Sentence.', 'vi' => 'Câu.']]], 'cau phải là danh sách {de, vi}'],
    'câu không phải mảng' => [['k' => 'lw-v-00002-1', 'de' => 'x', 'vi' => 'y', 'vd' => 'Satz.'], 'vd phải có de và vi'],
    'mẹo sai dạng' => [['k' => 'lw-v-00002-1', 'de' => 'die Tafel', 'vi' => 'y', 'meo' => ['kind' => 'khac']], 'meo sai dạng'],
    'mẹo ở từ không có mạo từ' => [['k' => 'lw-v-00002-1', 'de' => 'sprechen', 'vi' => 'y', 'meo' => ['kind' => 'person']], 'chỉ dùng cho danh từ có mạo từ'],
    'ngoại lệ trùng giống thường' => [['k' => 'lw-v-00002-1', 'de' => 'die Lampe', 'vi' => 'y', 'meo' => ['kind' => 'exception', 'ending' => '-e', 'usual' => 'die']], 'vốn là die'],
    'khoá lạ' => [['k' => 'lw-v-00002-1', 'de' => 'x', 'vi' => 'y', 'anh' => 'z'], 'khoá lạ anh'],
]);

it('thư mục không có file tu-*.jsonl thì ném lỗi có tên thư mục', function () {
    $thuMuc = thuMucTuVi([], 'khac.jsonl');
    DocTuVi::doc($thuMuc);
})->throws(RuntimeException::class, 'Không thấy file tu-*.jsonl');
