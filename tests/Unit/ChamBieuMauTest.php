<?php

use App\Support\Viet\ChamBieuMau;

// Đức–Anh đợt 5 (docs/viec-de-en-dot-5.md B1): chấm biểu mẫu theo nhãn ô, chấm viết lại câu theo từ khoá và ô tự kiểm.

it('chuẩn hoá theo nhãn ô', function (string $nhan, string $a, string $b) {
    expect(ChamBieuMau::chuan($nhan, $a))->toBe(ChamBieuMau::chuan($nhan, $b));
})->with([
    'ngày chấm' => ['Geburtsdatum', '5.3.2027', '05.03.2027'],
    'ngày gạch chéo' => ['Geburtsdatum', '5/3/2027', '5.3.2027'],
    'ngày chữ' => ['Anreisedatum', '5. März 2027', '5.3.2027'],
    'ngày ISO' => ['Geburtsdatum', '2027-03-05', '5.3.2027'],
    'điện thoại' => ['Telefonnummer', '+49 (0)30 123-45', '030 12345'],
    'số người' => ['Anzahl der Personen insgesamt', 'drei', '3'],
    'giờ' => ['Wochentag und Uhrzeit', 'Montag, um 18.30 Uhr', 'montags 18:30'],
    'giờ thiếu phút' => ['Wochentag und Uhrzeit', 'Montag 18 Uhr', 'Montag, 18:00'],
    'bữa sáng' => ['Frühstück (ja/nein)', 'ja, mit Frühstück', 'Ja'],
    'thứ' => ['Wochentag', 'dienstags', 'am Dienstag'],
    'đường' => ['Straße und Hausnummer', 'Hauptstr.12', 'Hauptstraße 12'],
    'chữ thường' => ['Vorname', '  ANNA ', 'anna'],
]);

it('khác nhau thì không bằng', function () {
    expect(ChamBieuMau::chuan('Geburtsdatum', '5.3.2027'))->not->toBe(ChamBieuMau::chuan('Geburtsdatum', '3.5.2027'))
        ->and(ChamBieuMau::chuan('Vorname', 'Anna'))->not->toBe(ChamBieuMau::chuan('Vorname', 'Anne'));
});

it('chấm biểu mẫu: đúng, sai, bỏ trống, accept', function () {
    $o = [['id' => '1', 'label' => 'Vorname', 'key' => 'Anna'], ['id' => '2', 'label' => 'Geburtsdatum', 'key' => '5.3.2027'],
        ['id' => '3', 'label' => 'Kurs', 'key' => 'Yoga', 'accept' => ['Yogakurs']], ['id' => '4', 'label' => 'Wohnort', 'key' => 'Wien']];
    $kq = ChamBieuMau::cham($o, ['1' => 'anna', '2' => '05.03.2027', '3' => 'Yogakurs', '4' => '']);

    expect($kq['score'])->toBe(3)->and($kq['max'])->toBe(4)
        ->and(array_column($kq['fields'], 'correct'))->toBe([true, true, true, false])
        ->and($kq['fields'][3])->toMatchArray(['value' => '', 'key' => 'Wien']);
});

it('viết lại câu: đủ điểm, thiếu từ khoá thì 0, ô tự kiểm lạ không tính', function () {
    $c = [['id' => '1', 'sentence' => 'Er kam spät.', 'keyword' => 'Verspätung', 'sample' => 'Er kam mit Verspätung.', 'checks' => [['id' => 'meaning', 'desc' => ''], ['id' => 'form', 'desc' => '']]],
        ['id' => '2', 'sentence' => 'Sie half.', 'keyword' => 'Hilfe', 'sample' => 'Sie leistete Hilfe.', 'checks' => [['id' => 'meaning', 'desc' => ''], ['id' => 'form', 'desc' => '']]]];
    $kq = ChamBieuMau::chamVietLai($c, [
        '1' => ['answer' => 'Er kam mit VERSPÄTUNG.', 'checks' => ['meaning', 'form', 'meaning', 'la']],
        '2' => ['answer' => 'Sie hat geholfen.', 'checks' => ['meaning', 'form']],
    ]);

    expect($kq)->toMatchArray(['score' => 2, 'max' => 4])
        ->and($kq['items'][0])->toMatchArray(['keyword_ok' => true, 'score' => 2])
        ->and($kq['items'][1])->toMatchArray(['keyword_ok' => false, 'score' => 0, 'sample' => 'Sie leistete Hilfe.']);
});
