<?php

use App\Support\NhapNoiDung\KhuonTep;
use App\Support\NhapNoiDung\KiemTep;

// Mục tự kiểm 16 (trình kiểm tra): bản PHP cho cùng kết quả với import/validate_import.py trên 24 ca dùng chung.

/** Thao tác của tests/chung/nhap-kiem-tra.json trên cây đối tượng: dat, xoa, chep (như ap_dung bên Python). */
function apDungSua(stdClass $data, array $sua): stdClass
{
    $d = json_decode((string) json_encode($data), false);

    foreach ($sua as $s) {
        $phan = explode('/', $s['duong']);
        $cuoi = array_pop($phan);
        $o = &$d;

        foreach ($phan as $k) {
            if (is_array($o)) {
                $o = &$o[(int) $k];
            } else {
                $o = &$o->{$k};
            }
        }

        $giaTri = array_key_exists('gia_tri', $s) ? json_decode((string) json_encode($s['gia_tri']), false) : null;

        if ($s['op'] === 'dat' && is_array($o)) {
            $o[(int) $cuoi] = $giaTri;
        } elseif ($s['op'] === 'dat') {
            $o->{$cuoi} = $giaTri;
        } elseif ($s['op'] === 'xoa') {
            if (is_array($o)) {
                array_splice($o, (int) $cuoi, 1);
            } else {
                unset($o->{$cuoi});
            }
        } else {
            $x = json_decode((string) json_encode($o[(int) $cuoi]), false);

            foreach ($s['doi'] ?? [] as $k => $v) {
                $x->{$k} = $v;
            }

            $o[] = $x;
        }

        unset($o);
    }

    return $d;
}

/** @return list<array{string, string}> */
function capLoi(array $ds): array
{
    $cap = array_values(array_unique(array_map(fn ($i) => $i['code']."\0".$i['path'], $ds)));
    sort($cap, SORT_STRING);

    return array_map(fn ($c) => explode("\0", $c), $cap);
}

it('43 ca dùng chung (15 ca tiếng gốc của Đức–Anh đợt 1b): cùng tập [mã, đường dẫn] ở lỗi và cảnh báo như bản Python', function () {
    $ca = json_decode((string) file_get_contents(base_path('tests/chung/nhap-kiem-tra.json')), true);
    expect($ca)->toHaveCount(43);

    foreach ($ca as $c) {
        if (isset($c['tho'])) {
            $doc = KiemTep::doc($c['tho']);
            expect($doc['data'])->toBeNull()->and(capLoi($doc['errors']))->toBe($c['loi'], $c['ten']);

            continue;
        }

        $kq = KiemTep::kiem(apDungSua(fileMauNhap(mau: $c['mau'] ?? 'vi'), $c['sua']));
        expect(capLoi($kq['errors']))->toBe($c['loi'], $c['ten'])
            ->and(capLoi($kq['warnings']))->toBe($c['canh_bao'], $c['ten']);

        foreach ([...$kq['errors'], ...$kq['warnings']] as $l) {
            expect($l['message'])->not->toBe('', $c['ten']);
        }
    }
});

it('file mẫu đạt, không cảnh báo; đọc được cả file có BOM', function () {
    $chu = (string) file_get_contents(base_path('import/vi-du-a1-essen.lernbuch.json'));
    $doc = KiemTep::doc("\xEF\xBB\xBF".$chu);

    expect($doc['errors'])->toBe([])
        ->and(KiemTep::kiem($doc['data']))->toBe(['errors' => [], 'warnings' => []]);
});

it('file quá 2 MB là too_big; gốc là mảng hay chữ thường là json', function () {
    expect(capLoi(KiemTep::doc(str_repeat(' ', KiemTep::TOI_DA_BYTE + 1))['errors']))->toBe([['too_big', '(gốc)']])
        ->and(KiemTep::doc(str_repeat(' ', KiemTep::TOI_DA_BYTE))['errors'][0]['code'])->toBe('json')
        ->and(capLoi(KiemTep::doc('[1, 2]')['errors']))->toBe([['json', '(gốc)']])
        ->and(capLoi(KiemTep::doc('"chữ"')['errors']))->toBe([['json', '(gốc)']]);
});

it('hơn 300 thẻ thì cảnh báo big_file, không phải lỗi', function () {
    $d = fileMauNhap();
    $mau = $d->cards[0];
    $d->cards = [];

    for ($i = 0; $i < 301; $i++) {
        $c = clone $mau;
        $c->key = 'de-apfel-'.$i;
        $c->front = 'der Apfel'.$i;
        $c->lemma = 'Apfel';
        $d->cards[] = $c;
    }

    $kq = KiemTep::kiem($d);
    expect($kq['errors'])->toBe([])->and(array_column($kq['warnings'], 'code'))->toBe(['big_file']);
});

it('schema có từ khoá lạ thì KhuonTep ném lỗi, không lặng lẽ bỏ qua', function () {
    $goc = json_decode('{"type": "object", "patternProperties": {"^x": {"type": "string"}}}', false);

    expect(fn () => KhuonTep::kiem(new stdClass, $goc, $goc))->toThrow(LogicException::class, 'patternProperties');
});

it('số nguyên nhận cả 1.0, true không phải 1; thiếu và thừa trường báo ở object chứa nó', function () {
    $goc = json_decode('{"type": "object", "additionalProperties": false, "required": ["a"], "properties": {"a": {"const": 1}, "b": {"type": "integer"}}}', false);

    expect(KhuonTep::kiem(json_decode('{"a": 1.0, "b": 2.0}', false), $goc, $goc))->toBe([])
        ->and(array_column(KhuonTep::kiem(json_decode('{"a": true}', false), $goc, $goc), 'path'))->toBe(['a'])
        ->and(array_column(KhuonTep::kiem(json_decode('{"c": 1}', false), $goc, $goc), 'path'))->toBe(['(gốc)', '(gốc)']);
});
