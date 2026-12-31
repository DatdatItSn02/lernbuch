<?php

namespace App\Support\NhapLernweb;

/**
 * Chuyển một bài của lesen.json (gói Đọc V3) thành dòng reading_texts và các dòng reading_questions (Đức–Anh đợt 4,
 * docs/viec-de-en-dot-4.md mục 4). Lớp thuần: không dùng Laravel, không đụng database (chạy được bằng PHP trần để đếm trên dữ
 * liệu thật). Cột status, published_at, source_id, text_id do GoiDoc thêm.
 */
final class ChuyenBaiDoc
{
    public const CAP = ['A1' => 1, 'A2' => 2, 'B1' => 3, 'B2' => 4];

    public const THAN_IT = 200;

    public const THAN_NHIEU = 20000;

    public const DAN_CHUNG_TOI_DA = 700;

    /** Số câu đóng một bài quá mức này thì cảnh báo (BaiDoc::TRA_LOI_TOI_DA). */
    public const CAU_DONG_TOI_DA = 40;

    private const TFN = ['R' => 'richtig', 'F' => 'falsch', 'N' => 'nicht'];

    /**
     * @param  array<string, mixed>  $b
     * @return array{bai: array<string, mixed>|null, cau: list<array<string, mixed>>, loi: list<string>, canh: list<string>}
     */
    public static function bai(array $b): array
    {
        $ma = is_string($b['id'] ?? null) ? $b['id'] : '';
        $loi = [];
        $canh = [];
        $ten = "Bài {$ma}";

        if (preg_match('/^[ab][12]-\d\d$/', $ma) !== 1) {
            return ['bai' => null, 'cau' => [], 'loi' => ['Bài thứ ? có id "'.mb_substr($ma, 0, 20).'" sai mẫu.'], 'canh' => []];
        }

        $tieuDe = trim((string) ($b['title'] ?? ''));

        if ($tieuDe === '' || mb_strlen($tieuDe) > 160) {
            $loi[] = "{$ten}: tiêu đề trống hoặc dài quá 160 ký tự.";
        }

        $cap = self::CAP[mb_substr(trim((string) ($b['level'] ?? '')), 0, 2)] ?? null;

        if ($cap === null) {
            $loi[] = "{$ten}: cấp lạ \"".mb_substr((string) ($b['level'] ?? ''), 0, 10).'".';
        }

        $doan = array_values(array_map(fn ($d) => trim((string) $d), is_array($b['paragraphs'] ?? null) ? $b['paragraphs'] : []));
        $than = implode("\n\n", $doan);

        if (mb_strlen($than) < self::THAN_IT || mb_strlen($than) > self::THAN_NHIEU) {
            $loi[] = "{$ten}: thân bài cần ".self::THAN_IT.' đến '.self::THAN_NHIEU.' ký tự.';
        }

        // Đoạn để tìm câu chứng minh: bỏ "## " của tiêu đề phụ
        $doanTim = array_map(fn (string $d) => str_starts_with($d, '## ') ? substr($d, 3) : $d, $doan);
        $tu = is_array($b['glossary'] ?? null) ? array_values($b['glossary']) : [];
        $trongTam = array_flip(array_filter(is_array($b['focus_vocab'] ?? null) ? $b['focus_vocab'] : [], 'is_int'));
        $bang = [];

        foreach ($b['focus_vocab'] ?? [] as $i) {
            if (! is_int($i) || $i < 0 || $i >= count($tu)) {
                $loi[] = "{$ten}: focus_vocab ngoài bảng từ.";

                break;
            }
        }

        foreach ($tu as $i => $g) {
            $de = is_array($g) ? trim((string) ($g['de'] ?? '')) : '';
            $en = is_array($g) ? trim((string) ($g['en'] ?? '')) : '';

            if ($de === '' || $en === '') {
                $loi[] = "{$ten}: mục từ thứ ".($i + 1).' thiếu de hoặc en.';

                continue;
            }

            $def = is_string($g['def'] ?? null) && trim($g['def']) !== '' ? trim($g['def']) : null;
            $bang[] = ['de' => $de, 'en' => $en, ...($def !== null ? ['def' => $def] : []), ...(isset($trongTam[$i]) ? ['focus' => true] : [])];
        }

        $cau = [];
        $maCau = [];
        $danChung = function (?string $ev, string $maC) use (&$loi, $doanTim): ?string {
            if ($ev === null || trim($ev) === '') {
                return null;
            }

            if (mb_strlen($ev) > self::DAN_CHUNG_TOI_DA) {
                $loi[] = "{$maC}: câu chứng minh dài quá ".self::DAN_CHUNG_TOI_DA.' ký tự.';

                return null;
            }

            $n = array_sum(array_map(fn (string $d) => substr_count($d, $ev), $doanTim));

            if ($n !== 1) {
                $loi[] = "{$maC}: câu chứng minh khớp {$n} chỗ trong bài (cần đúng một).";
            }

            return $ev;
        };

        foreach (is_array($b['exercises'] ?? null) ? array_values($b['exercises']) : [] as $vt => $e) {
            $c = is_array($e) ? self::cau($e, $vt, $danChung, $loi) : null;

            if ($c === null) {
                $loi[] = "{$ten}: câu thứ ".($vt + 1).' có dạng lạ hoặc thiếu trường.';

                continue;
            }

            $cau[] = $c;
        }

        foreach (is_array($b['vocab'] ?? null) ? array_values($b['vocab']) : [] as $vt => $v) {
            $c = is_array($v) ? self::cauTu($v, $vt, $tu, $loi) : null;

            if ($c !== null) {
                $cau[] = $c;
            }
        }

        foreach ($cau as $c) {
            if ($c['code'] === '' || isset($maCau[$c['code']])) {
                $loi[] = "{$ten}: mã câu \"{$c['code']}\" trống hoặc trùng.";
            }

            $maCau[$c['code']] = true;
        }

        $dong = count(array_filter($cau, fn (array $c) => $c['type'] !== 'open'));

        if ($dong > self::CAU_DONG_TOI_DA) {
            $canh[] = "{$ten}: {$dong} câu đóng, nhiều hơn ".self::CAU_DONG_TOI_DA.' (người học không nộp được một lần).';
        }

        $nhom = self::CAP[strtoupper(substr($ma, 0, 2))] ?? 9;

        return [
            'bai' => $loi === [] ? [
                // Các bài B2 là phỏng vấn, phóng sự, hướng dẫn, không phải truyện (31/12/2026)
                'code' => 'lesen-'.$ma, 'lang' => 'de', 'kind' => $nhom === self::CAP['B2'] ? 'article' : 'story', 'title' => $tieuDe, 'intro' => null, 'body' => $than,
                'word_count' => min(65535, max(0, (int) ($b['words'] ?? 0))), 'level' => $cap,
                'objective' => is_string($b['objective_en'] ?? null) && trim($b['objective_en']) !== '' ? mb_substr(trim($b['objective_en']), 0, 200) : null,
                'minutes' => is_int($b['minutes'] ?? null) && $b['minutes'] > 0 && $b['minutes'] < 256 ? $b['minutes'] : null,
                'glossary' => $bang === [] ? null : json_encode($bang, JSON_UNESCAPED_UNICODE),
                'access_tier' => 2, 'source_url' => null, 'sort' => $nhom * 100 + (int) ($b['n'] ?? 0),
            ] : null,
            'cau' => $loi === [] ? $cau : [],
            'loi' => $loi,
            'canh' => $canh,
        ];
    }

    /**
     * @param  array<string, mixed>  $e
     * @param  callable(?string, string): ?string  $danChung
     * @param  list<string>  $loi
     * @return array<string, mixed>|null
     */
    private static function cau(array $e, int $vt, callable $danChung, array &$loi): ?array
    {
        $maC = is_string($e['id'] ?? null) ? $e['id'] : '';
        $chu = fn (string $k) => is_string($e[$k] ?? null) ? trim($e[$k]) : '';
        $goc = ['code' => $maC, 'kind' => 'detail', 'answer' => '', 'distractors' => [], 'items' => null, 'evidence' => null, 'extra' => null, 'sort' => $vt + 1];

        switch ($e['type'] ?? null) {
            case 'tf3':
                $a = self::TFN[$e['a'] ?? ''] ?? null;

                if ($a === null) {
                    return null;
                }

                $ghiChu = $a === 'nicht' && $chu('reason_en') !== '' ? ['note' => $chu('reason_en')] : null;

                return [...$goc, 'type' => 'tfn', 'question' => $chu('q'), 'answer' => $a, 'evidence' => $danChung($e['ev'] ?? null, $maC), 'extra' => $ghiChu];
            case 'mc':
                $lc = is_array($e['options'] ?? null) ? array_values(array_map('strval', $e['options'])) : [];
                $a = $e['a'] ?? null;

                if (! is_int($a) || ! isset($lc[$a])) {
                    $loi[] = "{$maC}: đáp án ngoài các lựa chọn.";

                    return [...$goc, 'type' => 'choice', 'question' => $chu('q')];
                }

                return [...$goc, 'type' => 'choice', 'question' => $chu('q'), 'answer' => $lc[$a],
                    'distractors' => array_values(array_diff_key($lc, [$a => true])), 'evidence' => $danChung($e['ev'] ?? null, $maC)];
            case 'cloze':
                $a = $chu('a');
                $thuong = mb_strtolower($a);
                $khac = [];

                foreach (is_array($e['accepted'] ?? null) ? $e['accepted'] : [] as $x) {
                    $x = trim((string) $x);

                    if ($x !== '' && mb_strtolower($x) !== $thuong && ! in_array(mb_strtolower($x), array_map('mb_strtolower', $khac), true)) {
                        $khac[] = $x;
                    }
                }

                return [...$goc, 'type' => 'gap', 'question' => $chu('s'), 'answer' => $a, 'items' => $khac === [] ? null : $khac,
                    'evidence' => $danChung($e['ev'] ?? null, $maC)];
            case 'order':
                $muc = is_array($e['items'] ?? null) ? $e['items'] : [];

                return [...$goc, 'type' => 'order', 'question' => $chu('prompt'),
                    'items' => array_map(fn ($i) => trim((string) (is_array($i) ? ($i['t'] ?? '') : '')), $muc),
                    'extra' => ['ev' => array_map(fn ($i) => $danChung(is_array($i) ? ($i['ev'] ?? null) : null, $maC), $muc)]];
            case 'match':
                $cap = is_array($e['pairs'] ?? null) ? $e['pairs'] : [];

                return [...$goc, 'type' => 'match', 'question' => $chu('prompt'), 'extra' => [
                    'pairs' => array_map(fn ($p) => [trim((string) (is_array($p) ? ($p['l'] ?? '') : '')), trim((string) (is_array($p) ? ($p['r'] ?? '') : ''))], $cap),
                    'ev' => array_map(fn ($p) => $danChung(is_array($p) ? ($p['ev'] ?? null) : null, $maC), $cap),
                ]];
            case 'think':
                return [...$goc, 'type' => 'open', 'question' => $chu('q'), 'extra' => [
                    'sample_de' => $chu('model_de'), 'sample_en' => $chu('model_en') !== '' ? $chu('model_en') : null,
                    'criteria' => array_values(array_map(fn ($x) => trim((string) $x), is_array($e['criteria_de'] ?? null) ? $e['criteria_de'] : [])),
                ]];
            default:
                return null;
        }
    }

    /**
     * Câu trắc nghiệm từ của bài: choice, kind vocab, sort 100 + vị trí.
     *
     * @param  array<string, mixed>  $v
     * @param  list<mixed>  $tu
     * @param  list<string>  $loi
     * @return array<string, mixed>|null
     */
    private static function cauTu(array $v, int $vt, array $tu, array &$loi): ?array
    {
        $maC = is_string($v['id'] ?? null) ? $v['id'] : '';
        $lc = is_array($v['options'] ?? null) ? array_values(array_map(fn ($x) => trim((string) $x), $v['options'])) : [];
        $a = $v['a'] ?? null;
        $gi = $v['glossary_index'] ?? null;

        if (! is_int($a) || ! isset($lc[$a]) || ! is_int($gi) || $gi < 0 || $gi >= count($tu)) {
            $loi[] = "{$maC}: đáp án hoặc glossary_index ngoài khoảng.";

            return null;
        }

        return [
            'code' => $maC, 'kind' => 'vocab', 'type' => 'choice', 'question' => trim((string) ($v['de'] ?? '')), 'answer' => $lc[$a],
            'distractors' => array_values(array_diff_key($lc, [$a => true])), 'items' => null, 'evidence' => null,
            'extra' => ($v['type'] ?? null) === 'vocab' ? ['opt_lang' => 'en'] : null, 'sort' => 100 + $vt + 1,
        ];
    }
}
