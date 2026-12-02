<?php

use App\Support\Hoc\Fsrs;

// G3 tuần 4, mục tự kiểm 1: lịch ôn FSRS-6 tính đúng mọi dòng của bảng ca thử chung tests/chung/fsrs.json
// (Vitest chạy đúng bảng này với bản TypeScript: fsrs.test.ts, srs.test.ts; bảng sinh bằng tools/hoc/sinh_ca_fsrs.py).

/** @return array<string, mixed> */
function bangFsrs(): array
{
    return json_decode((string) file_get_contents(dirname(__DIR__).'/chung/fsrs.json'), true, flags: JSON_THROW_ON_ERROR);
}

function gioFsrs(int $luc, string $tz): string
{
    return (new DateTimeImmutable('@'.$luc))->setTimezone(new DateTimeZone($tz))->format('Y-m-d\TH:i:s');
}

it('hằng số, S và D của thẻ mới khớp bảng', function () {
    $b = bangFsrs();

    expect(Fsrs::W)->toBe($b['hang']['w'])
        ->and([Fsrs::S_MIN, Fsrs::S_MAX, Fsrs::D_MIN, Fsrs::D_MAX, Fsrs::NGAY_TOI_DA, Fsrs::QUEN_TOI_DA])
        ->toEqual([$b['hang']['s_min'], $b['hang']['s_max'], $b['hang']['d_min'], $b['hang']['d_max'], $b['hang']['ngay_toi_da'], $b['hang']['quen_toi_da']])
        ->and(array_map(Fsrs::s0(...), [1, 2, 3, 4]))->toEqual($b['dau']['s0'])
        ->and(array_map(Fsrs::d0(...), [1, 2, 3, 4]))->toEqual($b['dau']['d0']);
});

it('xác suất nhớ, khoảng ôn, mức, chuyển từ mức', function () {
    $b = bangFsrs();

    foreach ($b['nho'] as [$t, $s, $r]) {
        expect(abs(Fsrs::nho($t, (float) $s) - $r))->toBeLessThan(1e-6);
    }

    foreach ($b['muc'] as [$s, $n, $m]) {
        expect([Fsrs::khoangNgay((float) $s), Fsrs::muc((float) $s)])->toBe([$n, $m]);
    }

    foreach ($b['tu_muc'] as [$box, $lapses, $s, $d]) {
        expect(Fsrs::tuMuc($box, $lapses))->toEqual([(float) $s, (float) $d]);
    }
});

it('mọi bước công thức của bảng', function () {
    $sai = [];

    foreach (bangFsrs()['buoc'] as $dong) {
        [$s, $d, $t, $c, $s2, $d2] = $dong;
        $kq = Fsrs::buoc((float) $s, (float) $d, $t, $c);

        if ($kq !== [(float) $s2, (float) $d2]) {
            $sai[] = [...$dong, ...$kq];
        }
    }

    expect($sai)->toBe([]);
});

it('dòng thời gian theo ngày giờ', function (array $x) {
    $tt = ['box' => $x['dau']['box'], 'stability' => $x['dau']['s'], 'difficulty' => $x['dau']['d'], 'lapses' => $x['dau']['lapses'],
        'last_seen_at' => $x['dau']['last'] === null ? null : (new DateTimeImmutable($x['dau']['last']))->getTimestamp()];

    foreach ($x['luot'] as $l) {
        $luc = (new DateTimeImmutable($l['luc']))->getTimestamp();
        expect(gioFsrs($luc, $x['mui_gio']))->toBe($l['luc_dia_phuong'])
            ->and(Fsrs::ngayDaQua($tt['box'] > 0 ? $tt['last_seen_at'] : null, $luc, $x['mui_gio']))->toBe($l['t']);

        $kq = Fsrs::cham($tt, $l['cham'], $luc, $x['mui_gio']);
        expect([$kq['muc'], $kq['so_ngay'], gioFsrs($kq['han'], $x['mui_gio']), $kq['quen'], $kq['stability'], $kq['difficulty']])
            ->toEqual([$l['muc'], $l['so_ngay'], $l['han'], $l['quen'], (float) $l['s'], (float) $l['d']]);

        $tt = ['box' => $kq['muc'], 'stability' => $kq['stability'], 'difficulty' => $kq['difficulty'],
            'lapses' => $tt['lapses'] + ($kq['quen'] ? 1 : 0), 'last_seen_at' => $luc];
    }
})->with(fn () => collect(bangFsrs()['dong'])->mapWithKeys(fn (array $x) => [$x['ten'] => [$x]])->all());

it('doc: một cột null thì cả hai null; giá trị đọc ra được làm tròn và kẹp', function () {
    expect(Fsrs::doc(null, 5.1))->toBe([null, null])
        ->and(Fsrs::doc(2.3, null))->toBe([null, null])
        ->and(Fsrs::doc('2.30999994', '6.40999985'))->toBe([2.31, 6.41])
        ->and(Fsrs::doc(0.0, 0.2))->toBe([0.01, 1.0])
        ->and(Fsrs::doc(12000, 11))->toBe([9999.99, 10.0]);
});

it('mức hay cách chấm ngoài khoảng thì báo lỗi', function () {
    $tt = ['box' => 1, 'stability' => 1.0, 'difficulty' => 5.0, 'lapses' => 0, 'last_seen_at' => null];

    expect(fn () => Fsrs::buoc(1.0, 5.0, 1, 4))->toThrow(InvalidArgumentException::class)
        ->and(fn () => Fsrs::buoc(1.0, 5.0, 1, -1))->toThrow(InvalidArgumentException::class)
        ->and(fn () => Fsrs::tuMuc(0, 0))->toThrow(InvalidArgumentException::class)
        ->and(fn () => Fsrs::tuMuc(6, 0))->toThrow(InvalidArgumentException::class)
        ->and(fn () => Fsrs::cham([...$tt, 'box' => 6], 2, 1_765_000_000, 'UTC'))->toThrow(InvalidArgumentException::class)
        ->and(fn () => Fsrs::cham($tt, 5, 1_765_000_000, 'UTC'))->toThrow(InvalidArgumentException::class);
});
