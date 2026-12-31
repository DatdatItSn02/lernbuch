<?php

namespace App\Support\NhapLernweb;

use App\Support\LuyenTap\ChamBaiTap;

/**
 * Một nhóm bài tập của gói khoá học thành các dòng exercises (Đức–Anh đợt 2, docs/viec-de-en-dot-2.md mục C4).
 * Hàm thuần, không đụng database. Dạng câu: mc (cả tf, match, order theo lựa chọn chung), fill (gap, transform, order
 * không tách được mảnh; có extra.self khi máy không chấm chắc), order (mảnh cách nhau " / "), open (write, say).
 */
final class ChuyenBaiTap
{
    /** type => các mode được nhận. */
    public const DANG = [
        'mc' => ['option_id'],
        'tf' => ['boolean_label'],
        'match' => ['group_option_id'],
        'order' => ['group_option_id', 'manual_review'],
        'gap' => ['exact_candidates_with_manual_fallback', 'slot_tuple'],
        'transform' => ['manual_review'],
        'write' => ['open_response'],
        'say' => ['open_response'],
    ];

    public const GOI_Y_NHIEU_CHO = 'Schreiben Sie die fehlenden Wörter der Reihe nach. — Type the missing words in order, separated by spaces.';

    /**
     * @param  array<string, mixed>  $g  một nhóm (exercises[] của khối)
     * @return array{cau: list<array<string, mixed>>, loi: list<string>, canh: list<string>}
     */
    public static function nhom(array $g): array
    {
        $ra = ['cau' => [], 'loi' => [], 'canh' => []];
        $ma = (string) ($g['group_id'] ?? '?');
        $loai = (string) ($g['type'] ?? '');

        if (! isset(self::DANG[$loai])) {
            $ra['loi'][] = "{$ma}: dạng bài \"{$loai}\" lạ.";

            return $ra;
        }

        $luaChonChung = [];

        foreach (is_array($g['group_options'] ?? null) ? $g['group_options'] : [] as $o) {
            if (is_array($o) && isset($o['id'], $o['text'])) {
                $luaChonChung[(string) $o['id']] = ChuyenVanBan::tron((string) $o['text']);
            }
        }

        $loiDan = (string) ($g['prompt'] ?? '');
        $loiDan = ChuyenVanBan::tron($luaChonChung !== [] ? ChuyenVanBan::catDuoiLuaChon($loiDan) : $loiDan);
        $ctx = is_string($g['context_markdown'] ?? null) && trim($g['context_markdown']) !== '' ? trim($g['context_markdown']) : null;
        $chung = array_filter(['instr' => $loiDan !== '' ? $loiDan : null, 'grp' => is_string($g['id'] ?? null) ? $g['id'] : null, 'ctx' => $ctx],
            fn ($v) => $v !== null);

        foreach (is_array($g['items'] ?? null) ? $g['items'] : [] as $i) {
            if (! is_array($i) || ! is_string($i['item_id'] ?? null)) {
                $ra['loi'][] = "{$ma}: câu không có item_id.";

                continue;
            }

            $kq = self::cau($loai, $i, $luaChonChung);

            if (is_string($kq)) {
                $ra['loi'][] = "{$i['item_id']}: {$kq}";

                continue;
            }

            if (isset($kq['canh'])) {
                $ra['canh'][] = "{$i['item_id']}: {$kq['canh']}";
                unset($kq['canh']);
            }

            if (is_string($i['giai_thich'] ?? null) && trim($i['giai_thich']) !== '') {
                $kq['explanation'] = trim($i['giai_thich']);
            }

            $sig = 'lw:'.$i['item_id'];

            if (strlen($sig) > 64) {
                $ra['loi'][] = "{$i['item_id']}: mã câu dài quá 64 ký tự.";

                continue;
            }

            if (mb_strlen((string) ($kq['hint'] ?? '')) > 500) {
                $ra['loi'][] = "{$i['item_id']}: gợi ý dài quá 500 ký tự.";

                continue;
            }

            $kq['extra'] = array_filter([...$chung, ...$kq['extra']], fn ($v) => $v !== null && $v !== false && $v !== []);
            $ra['cau'][] = ['sig' => $sig, ...$kq];
        }

        return $ra;
    }

    /**
     * @param  array<string, mixed>  $i
     * @param  array<string, string>  $luaChonChung
     * @return array<string, mixed>|string dòng câu, hoặc lý do lỗi
     */
    private static function cau(string $loai, array $i, array $luaChonChung): array|string
    {
        $sp = is_array($i['answer_spec'] ?? null) ? $i['answer_spec'] : [];
        $mode = (string) ($sp['mode'] ?? '');

        if (! in_array($mode, self::DANG[$loai], true)) {
            return "cách chấm \"{$mode}\" lạ với dạng {$loai}.";
        }

        $q = is_string($i['q'] ?? null) ? $i['q'] : '';
        $dong = fn (string $kind, string $de, array $dapAn, ?array $luaChon = null, array $extra = [], ?string $goiY = null, ?string $giai = null) => [
            'kind' => $kind, 'prompt' => $de, 'answers' => array_values($dapAn), 'choices' => $luaChon !== null ? array_values($luaChon) : null,
            'hint' => $goiY, 'explanation' => $giai, 'extra' => $extra,
        ];

        if ($mode === 'option_id') {
            $luaChon = [];

            foreach (is_array($i['options'] ?? null) ? $i['options'] : [] as $o) {
                if (is_array($o) && isset($o['id'], $o['text'])) {
                    $luaChon[(string) $o['id']] = ChuyenVanBan::tron((string) $o['text']);
                }
            }

            $dung = (string) ($sp['correct_option_id'] ?? '');

            if (count($luaChon) < 2 || ! isset($luaChon[$dung])) {
                return 'trắc nghiệm thiếu lựa chọn hoặc đáp án không có trong lựa chọn.';
            }

            $de = ChuyenVanBan::chuCau(is_string($i['question_stem'] ?? null) && $i['question_stem'] !== '' ? $i['question_stem'] : $q);
            $giai = is_string($sp['explanation_de'] ?? null) && $sp['explanation_de'] !== '' ? ChuyenVanBan::tron($sp['explanation_de']) : null;

            return $de === '' ? 'câu không có đề.' : $dong('mc', $de, [$luaChon[$dung]], $luaChon, ['fixed' => true], null, $giai);
        }

        if ($q === '') {
            return 'câu không có đề.';
        }

        // "Model answer." chỉ là chữ giữ chỗ: để trống, màn làm bài hiện lời dặn
        $de = $mode === 'open_response' && ChuyenVanBan::tron($q) === 'Model answer.' ? '' : ChuyenVanBan::chuCau($q);

        if ($mode === 'boolean_label') {
            $nhan = (string) ($sp['correct_label'] ?? '');

            return in_array($nhan, ['richtig', 'falsch'], true) ? $dong('mc', $de, [$nhan], ['richtig', 'falsch'], ['fixed' => true]) : 'đúng/sai không có nhãn richtig hoặc falsch.';
        }

        if ($mode === 'group_option_id') {
            $dung = (string) ($sp['correct_option_id'] ?? '');

            if ($luaChonChung === []) {
                return 'nhóm không có lựa chọn chung (group_options).';
            }

            return isset($luaChonChung[$dung]) ? $dong('mc', $de, [$luaChonChung[$dung]], $luaChonChung, ['fixed' => true]) : 'đáp án không có trong lựa chọn chung.';
        }

        if ($mode === 'exact_candidates_with_manual_fallback') {
            $dapAn = self::dsChu($sp['candidates'] ?? null);

            return $dapAn === [] ? 'điền từ không có đáp án (candidates).'
                : $dong('fill', $de, $dapAn, null, ['case_sensitive' => true, 'self' => isset($sp['on_unlisted'])]);
        }

        if ($mode === 'slot_tuple') {
            $dapAn = [];

            foreach (is_array($sp['accepted_tuples'] ?? null) ? $sp['accepted_tuples'] : [] as $bo) {
                $chu = implode(' ', self::dsChu($bo));

                if ($chu !== '') {
                    $dapAn[] = $chu;
                }
            }

            return $dapAn === [] ? 'điền nhiều chỗ không có đáp án (accepted_tuples).'
                : $dong('fill', $de, $dapAn, null, ['case_sensitive' => true, 'self' => true], self::GOI_Y_NHIEU_CHO);
        }

        if ($mode === 'open_response') {
            $mau = is_string($sp['model_answer'] ?? null) ? trim($sp['model_answer']) : '';

            return $mau === '' ? 'câu mở không có bài mẫu (model_answer).'
                : $dong('open', $de, [$mau], null, ['mode' => $loai === 'say' ? 'say' : 'write', 'example' => (bool) ($sp['example_only'] ?? false)]);
        }

        // manual_review: transform và order
        $mau = self::dsChu($sp['model_variants'] ?? null);

        if ($mau === []) {
            return 'không có đáp án mẫu (model_variants).';
        }

        if ($loai === 'order' && str_contains($q, ' / ')) {
            $goiY = null;
            $q2 = $q;

            if (preg_match('/^(.*?)\s*(\([^()]*\))\s*$/us', $q, $m) === 1) {
                $q2 = $m[1];
                $goiY = trim($m[2], '() ');
            }

            $manh = array_values(array_filter(array_map(fn ($x) => ChuyenVanBan::tron($x), explode(' / ', $q2)), fn ($x) => $x !== ''));
            $dapAn = array_map(fn ($a) => (string) preg_replace('/[.!?]+$/u', '', $a), $mau);
            $tu = fn (string $s) => self::tuXep(ChamBaiTap::fold($s));
            $khop = false;

            foreach ($dapAn as $a) {
                $khop = $khop || $tu(implode(' ', $manh)) === $tu($a);
            }

            if ($khop) {
                return $dong('order', '', $dapAn, null, ['tokens' => $manh], $goiY !== '' ? $goiY : null);
            }

            return $dong('fill', $de, $mau, null, ['case_sensitive' => true, 'self' => true]) + ['canh' => 'mảnh câu không khớp đáp án, đổi thành điền có tự chấm.'];
        }

        return $dong('fill', $de, $mau, null, ['case_sensitive' => true, 'self' => true]);
    }

    /** Các từ của chuỗi đã fold, xếp theo thứ tự chữ cái. */
    private static function tuXep(string $s): string
    {
        $tu = $s === '' ? [] : explode(' ', $s);
        sort($tu, SORT_STRING);

        return implode(' ', $tu);
    }

    /** @return list<string> */
    private static function dsChu(mixed $v): array
    {
        if (! is_array($v)) {
            return [];
        }

        $ra = [];

        foreach ($v as $x) {
            if (is_string($x) || is_int($x) || is_float($x)) {
                $x = ChuyenVanBan::tron((string) $x);

                if ($x !== '') {
                    $ra[] = $x;
                }
            }
        }

        return array_values(array_unique($ra));
    }
}
