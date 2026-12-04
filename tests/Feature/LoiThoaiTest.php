<?php

use App\Support\Nghe\LoiThoai;
use Illuminate\Validation\ValidationException;

// G5 tuần 3, mục tự kiểm 1: đọc lời thoại bốn dạng thành câu và mốc; gộp mảnh; cắt câu dài; giới hạn; dựng lại để sửa.

/** @return list<array{0: int|null, 1: int|null, 2: string}> */
function cauGon(string $van): array
{
    return array_map(fn (array $c) => [$c['start_ms'], $c['end_ms'], $c['text']], LoiThoai::doc($van)['cau']);
}

function loiCua(string $van): string
{
    try {
        LoiThoai::doc($van);
    } catch (ValidationException $e) {
        return (string) array_key_first($e->errors()).': '.collect($e->errors())->flatten()->first();
    }

    return 'không lỗi';
}

it('SRT: bỏ số thứ tự, thẻ <i>, [Musik], >>; gộp tới hết câu', function () {
    $srt = "1\n00:00:01,000 --> 00:00:03,000\nGuten Tag,\n\n2\n00:00:03,000 --> 00:00:05,500\nwie geht es <i>Ihnen</i>?\n\n3\n00:00:06,000 --> 00:00:08,000\n[Musik] >> Danke gut.\n";

    expect(LoiThoai::doc($srt)['timed'])->toBeTrue()
        ->and(cauGon($srt))->toBe([[1000, 5500, 'Guten Tag, wie geht es Ihnen?'], [6000, 8000, 'Danke gut.']]);
});

it('WebVTT: dòng WEBVTT, cài đặt sau mốc, mốc không có giờ', function () {
    $vtt = "WEBVTT\n\n00:01.000 --> 00:04.000 align:start\nIch heiße Anna\n\n00:04.000 --> 00:09.000\nund wohne in Berlin.\n\n01:00:00.000 --> 01:00:02.500\nEnde.";

    expect(cauGon($vtt))->toBe([[1000, 9000, 'Ich heiße Anna und wohne in Berlin.'], [3600000, 3602500, 'Ende.']]);
});

it('YouTube mốc riêng dòng: gộp tới hết câu; mốc cuối của câu là mốc đầu câu sau', function () {
    $yt = "0:00\nHallo zusammen\n0:03\nheute lernen wir.\n0:07\nLos geht's!";

    expect(cauGon($yt))->toBe([[0, 7000, 'Hallo zusammen heute lernen wir.'], [7000, null, "Los geht's!"]]);
});

it('YouTube mốc và chữ cùng dòng: mỗi dòng một câu, có giờ', function () {
    expect(cauGon("0:05 Guten Tag.\n0:08 Wie geht's\n1:02:03 Tschüss."))
        ->toBe([[5000, 8000, 'Guten Tag.'], [8000, 3723000, "Wie geht's"], [3723000, null, 'Tschüss.']]);
});

it('chữ thường: tách câu ở dấu hết câu trước chữ hoa và ở mỗi dòng; chữ viết tắt không tách; không có mốc', function () {
    $r = LoiThoai::doc("Ich trinke Kaffee. Er trinkt Tee! Wir essen z.B. Brot.\n\nNeue Zeile ohne Punkt");

    expect($r['timed'])->toBeFalse()
        ->and(cauGon("Ich trinke Kaffee. Er trinkt Tee! Wir essen z.B. Brot.\n\nNeue Zeile ohne Punkt"))->toBe([
            [null, null, 'Ich trinke Kaffee.'], [null, null, 'Er trinkt Tee!'], [null, null, 'Wir essen z.B. Brot.'], [null, null, 'Neue Zeile ohne Punkt'],
        ]);
});

it('gộp mảnh: đủ 10 giây, hoặc đủ 160 ký tự thì ngắt dù chưa hết câu', function () {
    expect(cauGon("0:00\na\n0:04\nb\n0:08\nc\n0:12\nd e f."))->toBe([[0, 12000, 'a b c'], [12000, null, 'd e f.']]);

    $dai = str_repeat('wort ', 33).'x'; // 166 ký tự, không có dấu chấm
    expect(cauGon("0:00\n{$dai}\n0:01\nnoch.")[0][2])->toBe($dai);
});

it('câu dài hơn 400 ký tự bị cắt ở khoảng trắng, mốc chia theo số ký tự', function () {
    $c = cauGon('0:00 '.str_repeat('Wort ', 180)."Ende.\n0:50 Next.");

    expect(array_map(fn ($x) => mb_strlen($x[2]), $c))->toBe([399, 399, 105, 5])
        ->and($c[0][0])->toBe(0)->and($c[1][0])->toBe($c[0][1])->and($c[2][1])->toBe(50000)->and($c[3][0])->toBe(50000);
});

it('giới hạn: trống, toàn khoảng trắng, quá 30.000 ký tự, quá 300 câu đều lỗi ở ô transcript', function () {
    expect(loiCua(''))->toBe('transcript: '.__('api.nghe_loi_thoai_trong'))
        ->and(loiCua("   \n\t \n"))->toBe('transcript: '.__('api.nghe_loi_thoai_trong'))
        ->and(loiCua('[Musik]'))->toBe('transcript: '.__('api.nghe_loi_thoai_trong'))
        ->and(loiCua(str_repeat('a', 30001)))->toBe('transcript: '.__('api.nghe_loi_thoai_dai'))
        ->and(loiCua(implode("\n", array_map(fn ($i) => "Satz {$i}.", range(1, 301)))))->toBe('transcript: '.__('api.nghe_loi_thoai_dai'))
        ->and(loiCua(implode("\n", array_map(fn ($i) => "Satz {$i}.", range(1, 300)))))->toBe('không lỗi');
});

it('mốc lùi, mốc sai dạng: không lỗi, chữ nối vào câu trước', function () {
    expect(cauGon("00:00:05,000 --> 00:00:07,000\nA eins.\n\n00:00:02,000 --> 00:00:03,000\nB zwei.\n\n99:99 --> kaputt\nC drei."))
        ->toBe([[5000, 7000, 'A eins. B zwei. 99:99 --> kaputt C drei.']]);
});

it('ký tự điều khiển bị bỏ; xuat rồi doc lại ra cùng câu và cùng mốc (giây)', function () {
    expect(cauGon("Hal\u{200B}lo\u{0007} Welt."))->toBe([[null, null, 'Hallo Welt.']]);

    foreach (["0:00\nHallo zusammen\n0:03\nheute lernen wir.\n0:07\nLos geht's!", LOI_THOAI_MAU, "Eins. Zwei.\nDrei", '1:02:03 Spät.'] as $van) {
        $r = LoiThoai::doc($van);
        $x = LoiThoai::xuat($r['cau'], $r['timed']);
        $lai = LoiThoai::doc($x);

        expect(array_column($lai['cau'], 'text'))->toBe(array_column($r['cau'], 'text'))
            ->and(array_column($lai['cau'], 'start_ms'))->toBe(array_column($r['cau'], 'start_ms'))
            ->and(LoiThoai::xuat($lai['cau'], $lai['timed']))->toBe($x);
    }

    expect(LoiThoai::moc(3723000))->toBe('1:02:03')->and(LoiThoai::moc(65400))->toBe('1:05');
});
