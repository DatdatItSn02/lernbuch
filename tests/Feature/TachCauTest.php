<?php

use App\Support\Nghe\TachCau;

// G5 tuần 4, mục tự kiểm 1: tách câu cho phụ đề bị cắt ngang. Bản PHP phải ra y hệt bản Python (tools/nghe/tach_cau.py)
// trên cùng bộ mẫu tools/nghe/tach_cau_mau.json (chữ tự soạn).

/** @return list<array{ten: string, ngon_ngu: string, manh: list<array<string, mixed>>, cau: list<array<string, mixed>>}> */
function mauTachCau(): array
{
    return json_decode((string) file_get_contents(base_path('tools/nghe/tach_cau_mau.json')), true);
}

it('ra y hệt bản Python trên mọi trường hợp của bộ mẫu', function () {
    $mau = mauTachCau();
    expect(count($mau))->toBeGreaterThanOrEqual(13);

    foreach ($mau as $r) {
        expect(TachCau::tach($r['manh'], $r['ngon_ngu']))->toBe($r['cau'], $r['ten']);
    }
});

it('bất biến: không mất chữ, mốc không lùi, câu không chồng lên câu sau', function () {
    foreach (mauTachCau() as $r) {
        $ra = TachCau::tach($r['manh'], $r['ngon_ngu']);
        $goc = implode(' ', array_map(fn (array $m) => TachCau::sach((string) $m['text']), $r['manh']));
        $goc = trim((string) preg_replace('/\s+/u', ' ', (string) preg_replace('/>>|(^|(?<=[.!?…]) )[-–—] /u', ' ', $goc)));

        expect(implode(' ', array_column($ra, 'text')))->toBe($goc, $r['ten']);

        foreach ($ra as $i => $c) {
            expect($c['start_ms'])->toBeLessThanOrEqual($c['end_ms']);

            if (isset($ra[$i + 1])) {
                expect($c['end_ms'])->toBeLessThanOrEqual($ra[$i + 1]['start_ms']);
            }
        }
    }
});

it('câu hết giữa mảnh được tách, câu sau bắt đầu giữa mảnh', function () {
    $ra = TachCau::tach([['start_ms' => 0, 'end_ms' => 4000, 'text' => 'Ich wohne in'], ['start_ms' => 4000, 'end_ms' => 8000, 'text' => 'Berlin. Wo wohnst du jetzt?']], 'de');

    expect(array_column($ra, 'text'))->toBe(['Ich wohne in Berlin.', 'Wo wohnst du jetzt?'])
        ->and($ra[1]['start_ms'])->toBeGreaterThan(4000)->toBeLessThan(8000);
});

it('không ngắt ở chữ viết tắt và số thứ tự tiếng Đức; ngắt ở số tiếng Anh, dấu chấm than sau nháy', function () {
    expect(TachCau::tach([['start_ms' => 0, 'end_ms' => 6000, 'text' => 'Das kostet ca. 3 Euro, z. B. im Supermarkt. Danke.']], 'de'))->toHaveCount(1)
        ->and(TachCau::hetCau('ca.', '3', 'de'))->toBeFalse()
        ->and(TachCau::hetCau('3.', 'Mai', 'de'))->toBeFalse()
        ->and(TachCau::hetCau('3.', 'Then', 'en'))->toBeTrue()
        ->and(TachCau::hetCau('gut!"', 'Dann', 'de'))->toBeTrue()
        ->and(TachCau::hetCau('„Dr.', 'Meier', 'de'))->toBeFalse()
        ->and(TachCau::hetCau('gut,', 'dann', 'de'))->toBeFalse()
        ->and(TachCau::hetCau('Ende.', 'über', 'de'))->toBeFalse();
});

it('phụ đề không có dấu câu: câu không dài quá giới hạn', function () {
    $manh = array_map(fn (int $i) => ['start_ms' => $i * 3000, 'end_ms' => $i * 3000 + 3000, 'text' => 'wir gehen heute in die stadt und kaufen ein'], range(0, 39));
    $ra = TachCau::tach($manh, 'de');

    expect(count($ra))->toBeGreaterThan(10)
        ->and(max(array_map(fn (array $c) => mb_strlen($c['text']), $ra)))->toBeLessThanOrEqual(TachCau::DAI_KHONG_DAU);
});

it('đầu vào hỏng: rỗng, chỉ chú thích, mốc lùi không làm hỏng thứ tự; thiếu mốc thì lỗi', function () {
    expect(TachCau::tach([], 'de'))->toBe([])
        ->and(TachCau::tach([['start_ms' => 0, 'end_ms' => 1000, 'text' => ''], ['start_ms' => 1000, 'end_ms' => 2000, 'text' => '[Musik] >>']], 'de'))->toBe([]);

    $ra = TachCau::tach([['start_ms' => 9000, 'end_ms' => 1000, 'text' => 'Ende vor Anfang.'], ['start_ms' => 2000, 'end_ms' => null, 'text' => 'Zweiter Satz kommt.']], 'de');
    $moc = array_column($ra, 'start_ms');
    $xep = $moc;
    sort($xep);
    expect($moc)->toBe($xep);

    expect(fn () => TachCau::tach([['text' => 'thiếu mốc']], 'de'))->toThrow(ErrorException::class);
});
