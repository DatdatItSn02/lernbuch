<?php

namespace App\Support\Viet;

/**
 * Chấm đề điền biểu mẫu và đề viết lại câu (Đức–Anh đợt 5, docs/viec-de-en-dot-5.md B1), không cần AI. Lớp thuần: không dùng
 * Laravel. Biểu mẫu nhận nhiều cách ghi ngày, giờ, số điện thoại, số người theo nhãn của ô.
 */
final class ChamBieuMau
{
    private const THANG = ['januar' => 1, 'jänner' => 1, 'februar' => 2, 'märz' => 3, 'april' => 4, 'mai' => 5, 'juni' => 6, 'juli' => 7,
        'august' => 8, 'september' => 9, 'oktober' => 10, 'november' => 11, 'dezember' => 12];

    private const SO = ['null' => 0, 'eins' => 1, 'ein' => 1, 'eine' => 1, 'zwei' => 2, 'drei' => 3, 'vier' => 4, 'fünf' => 5, 'sechs' => 6,
        'sieben' => 7, 'acht' => 8, 'neun' => 9, 'zehn' => 10, 'elf' => 11, 'zwölf' => 12];

    /** Chuẩn hoá chữ của một ô để so, theo nhãn ô. */
    public static function chuan(string $nhan, string $chu): string
    {
        $x = mb_strtolower(trim((string) preg_replace('/\s+/u', ' ', self::nfc($chu))));
        $n = mb_strtolower($nhan);

        if (str_contains($n, 'datum')) {
            return self::ngay($x);
        }

        if (str_contains($n, 'telefon')) {
            return (string) preg_replace('/^(?:\+49|0049)0?/', '0', (string) preg_replace('/[\s()\/.-]/u', '', $x));
        }

        if (str_contains($n, 'anzahl')) {
            $x = (string) preg_replace('/\s*(personen|person|leute)$/u', '', $x);

            return isset(self::SO[$x]) ? (string) self::SO[$x] : ((string) preg_replace('/^0+(?=\d)/', '', $x));
        }

        if (str_contains($n, 'uhrzeit')) {
            if (preg_match('/^(?:am\s+)?([a-zäöüß]+?)s?\s*,?\s*(?:um\s*)?(\d{1,2})(?:[.:](\d\d))?\s*(?:uhr)?$/u', $x, $m) === 1) {
                return $m[1].' '.(int) $m[2].':'.(($m[3] ?? '') !== '' ? $m[3] : '00');
            }

            if (preg_match('/^(?:um\s*)?(\d{1,2})(?:[.:](\d\d))?\s*(?:uhr)?$/u', $x, $m) === 1) {
                return (int) $m[1].':'.(($m[2] ?? '') !== '' ? $m[2] : '00');
            }

            return $x;
        }

        if (str_contains($n, 'frühstück')) {
            return preg_match('/^(?:ja[,.]?\s*)?(?:mit frühstück|ja)\.?$/u', $x) === 1 ? 'ja' : (preg_match('/^(?:nein[,.]?\s*)?(?:ohne frühstück|nein)\.?$/u', $x) === 1 ? 'nein' : $x);
        }

        if (str_contains($n, 'wochentag')) {
            return (string) preg_replace('/^(?:am )?([a-zäöüß]+?)s?$/u', '$1', $x);
        }

        if (str_contains($n, 'zimmerart')) {
            return (string) preg_replace(['/^(?:ein )?einzelzimmer$|^ez$/u', '/^(?:ein )?doppelzimmer$|^dz$/u'], ['einzelzimmer', 'doppelzimmer'], $x);
        }

        if (str_contains($n, 'straße')) {
            $x = str_replace(['strasse', 'str.'], ['straße', 'straße'], $x);

            return (string) preg_replace('/straße\s*(?=\d)/u', 'straße ', $x);
        }

        return $x;
    }

    /**
     * @param  list<array{id: string, label: string, key: string, accept?: list<string>}>  $items
     * @param  array<string, string>  $giaTri  mã ô → chữ người học
     * @return array{fields: list<array{id: string, label: string, value: string, correct: bool, key: string}>, score: int, max: int}
     */
    public static function cham(array $items, array $giaTri): array
    {
        $ra = [];

        foreach ($items as $o) {
            $v = trim((string) ($giaTri[$o['id']] ?? ''));
            $dung = $v !== '' && in_array(self::chuan($o['label'], $v),
                array_map(fn (string $k) => self::chuan($o['label'], $k), [$o['key'], ...($o['accept'] ?? [])]), true);
            $ra[] = ['id' => $o['id'], 'label' => $o['label'], 'value' => $v, 'correct' => $dung, 'key' => $o['key']];
        }

        return ['fields' => $ra, 'score' => count(array_filter($ra, fn (array $f) => $f['correct'])), 'max' => count($ra)];
    }

    /**
     * Viết lại câu: câu có từ khoá thì điểm là số ô tự kiểm hợp lệ đã đánh dấu; thiếu từ khoá thì 0.
     *
     * @param  list<array{id: string, sentence: string, keyword: string, sample: string, checks: list<array{id: string, desc: string}>}>  $items
     * @param  array<string, array{answer: string, checks: list<string>}>  $bai
     * @return array{items: list<array{id: string, answer: string, keyword_ok: bool, score: int, max: int, sample: string}>, score: int, max: int}
     */
    public static function chamVietLai(array $items, array $bai): array
    {
        $ra = [];

        foreach ($items as $c) {
            $tl = trim(self::nfc((string) ($bai[$c['id']]['answer'] ?? '')));
            $co = $tl !== '' && mb_stripos($tl, self::nfc($c['keyword'])) !== false;
            $hop = array_column($c['checks'], 'id');
            $danh = array_values(array_intersect($hop, array_unique($bai[$c['id']]['checks'] ?? [])));
            $ra[] = ['id' => $c['id'], 'answer' => $tl, 'keyword_ok' => $co, 'score' => $co ? count($danh) : 0, 'max' => count($hop), 'sample' => $c['sample']];
        }

        return ['items' => $ra, 'score' => array_sum(array_column($ra, 'score')), 'max' => array_sum(array_column($ra, 'max'))];
    }

    private static function ngay(string $x): string
    {
        if (preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})$/', $x, $m) === 1) {
            return (int) $m[3].'/'.(int) $m[2].'/'.$m[1];
        }

        $x = (string) preg_replace_callback('/\p{L}+/u', fn (array $m) => isset(self::THANG[$m[0]]) ? ' '.self::THANG[$m[0]].' ' : $m[0], $x);
        preg_match_all('/\d+/', $x, $so);
        $s = $so[0];

        if (count($s) >= 2 && count($s) <= 3 && (int) $s[0] >= 1 && (int) $s[0] <= 31 && (int) $s[1] >= 1 && (int) $s[1] <= 12 && preg_match('/[^\d\s.\/-]/u', $x) !== 1) {
            return (int) $s[0].'/'.(int) $s[1].'/'.($s[2] ?? '');
        }

        return $x;
    }

    private static function nfc(string $s): string
    {
        return class_exists(\Normalizer::class) ? (string) (\Normalizer::normalize($s, \Normalizer::FORM_C) ?: $s) : $s;
    }
}
