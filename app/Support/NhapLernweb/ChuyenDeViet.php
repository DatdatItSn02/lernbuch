<?php

namespace App\Support\NhapLernweb;

/**
 * Chuyển file Lernweb_Schreiben (gói Viết 4.2) thành dòng rubrics, writing_tasks, exercise_sets, exercises (Đức–Anh đợt 5,
 * docs/viec-de-en-dot-5.md mục 4). Lớp thuần: không dùng Laravel, không đụng database. Cột status, published_at, source_id,
 * rubric_id (đổi từ mã), set_id do GoiViet thêm.
 */
final class ChuyenDeViet
{
    public const CAP = ['A1' => 1, 'A2' => 2, 'B1' => 3, 'B2' => 4, 'C1' => 5, 'C2' => 6];

    /** Số từ gợi ý theo cấp khi đề không ghi. */
    public const SO_TU_CAP = [1 => 30, 2 => 40, 3 => 80, 4 => 150, 5 => 230, 6 => 350];

    public const KIEU = ['ai_rubric' => 'free', 'local_structured_key' => 'form', 'self_review_with_reference_examples' => 'rewrite'];

    /** Câu mỗi phiên của bộ dịch. */
    public const PHIEN = 10;

    /**
     * @param  array<string, mixed>  $r
     * @return array{dong: array<string, mixed>|null, loi: list<string>}
     */
    public static function bang(array $r): array
    {
        $ma = is_string($r['id'] ?? null) ? trim($r['id']) : '';
        $loi = [];
        $tc = [];

        if (preg_match('/^[A-Z0-9-]{2,24}$/', $ma) !== 1) {
            return ['dong' => null, 'loi' => ['Bảng tiêu chí có mã "'.mb_substr($ma, 0, 30).'" sai mẫu.']];
        }

        foreach (is_array($r['criteria'] ?? null) ? $r['criteria'] : [] as $c) {
            $muc = [];

            foreach (is_array($c['bands'] ?? null) ? $c['bands'] : [] as $b) {
                if (! is_int($b['points'] ?? null) && ! is_float($b['points'] ?? null)) {
                    $loi[] = "{$ma}: mức có điểm không phải số.";

                    continue;
                }

                $muc[] = ['band' => (string) ($b['band'] ?? ''), 'points' => $b['points'], 'desc' => trim((string) ($b['descriptor_en'] ?? ''))];
            }

            usort($muc, fn (array $a, array $b) => $b['points'] <=> $a['points']);

            if (count($muc) < 2) {
                $loi[] = "{$ma}: tiêu chí ".($c['id'] ?? '?').' có dưới 2 mức.';
            }

            $tc[] = [
                'code' => strtolower((string) ($c['id'] ?? '')), 'name' => trim((string) ($c['name_de'] ?? '')),
                ...(($c['repeat_per_required_content'] ?? false) === true ? ['per_point' => true] : []),
                'levels' => $muc,
            ];
        }

        if ($tc === []) {
            $loi[] = "{$ma}: không có tiêu chí.";
        }

        $luat = array_filter([
            'min_words' => is_int($r['eligibility_rules']['word_count_below'] ?? null) ? $r['eligibility_rules']['word_count_below'] : null,
            'thresholds' => is_array($r['level_thresholds'] ?? null) ? $r['level_thresholds'] : null,
        ], fn ($v) => $v !== null);

        return [
            'dong' => $loi === [] ? [
                'code' => $ma, 'skill' => 'write', 'certificate' => mb_substr(trim((string) ($r['certificate'] ?? '')), 0, 120),
                'part' => is_int($r['part'] ?? null) ? $r['part'] : null, 'criteria' => json_encode($tc, JSON_UNESCAPED_UNICODE),
                'max_points' => (int) ($r['max_points'] ?? 0), 'multiplier' => max(1, (int) ($r['score_multiplier'] ?? 1)),
                'zero_rule' => is_array($r['zero_rule'] ?? null) ? json_encode($r['zero_rule'], JSON_UNESCAPED_UNICODE) : null,
                'rules' => $luat === [] ? null : json_encode($luat, JSON_UNESCAPED_UNICODE),
                'source_url' => is_string($r['source_url'] ?? null) ? mb_substr($r['source_url'], 0, 500) : null,
            ] : null,
            'loi' => $loi,
        ];
    }

    /**
     * @param  array<string, mixed>  $t
     * @param  array<string, array<string, mixed>>  $bang  mã bảng → dòng đã chuyển (để lấy tiêu chí, điểm)
     * @return array{dong: array<string, mixed>|null, loi: list<string>}
     */
    public static function de(array $t, ?string $mau, array $bang, int $viTri): array
    {
        $ma = is_string($t['id'] ?? null) ? trim($t['id']) : '';
        $loi = [];
        $ten = "Đề {$ma}";
        $kieu = self::KIEU[$t['runtime_grading_mode'] ?? ''] ?? null;
        $cap = self::CAP[(string) ($t['level'] ?? '')] ?? null;
        $tieuDe = trim((string) ($t['title'] ?? ''));
        $de = trim((string) ($t['prompt_de'] ?? ''));
        $b = $bang[(string) ($t['rubric_id'] ?? '')] ?? null;

        if (preg_match('/^[A-Z0-9-]{3,30}$/', $ma) !== 1) {
            return ['dong' => null, 'loi' => ['Đề có mã "'.mb_substr($ma, 0, 30).'" sai mẫu.']];
        }

        foreach ([
            [$kieu === null, 'kiểu chấm lạ'], [$cap === null, 'cấp lạ'], [$tieuDe === '' || mb_strlen($tieuDe) > 160, 'tiêu đề trống hoặc dài quá 160'],
            [$de === '' || mb_strlen($de) > 2000, 'đề trống hoặc dài quá 2.000'], [$b === null, 'không thấy bảng tiêu chí '.($t['rubric_id'] ?? '?')],
            [$mau !== null && mb_strlen($mau) > 4000, 'bài mẫu dài quá 4.000'],
        ] as [$sai, $chu]) {
            if ($sai) {
                $loi[] = "{$ten}: {$chu}.";
            }
        }

        $y = array_values(array_filter(array_map(fn ($x) => trim((string) $x), is_array($t['required_content_de'] ?? null) ? $t['required_content_de'] : []), fn ($x) => $x !== ''));

        if ($kieu === 'free' && count($y) > 6) {
            $loi[] = "{$ten}: hơn 6 ý.";
        }

        $o = self::cacO($kieu, is_array($t['items'] ?? null) ? $t['items'] : []);

        if (in_array($kieu, ['form', 'rewrite'], true) && $o === []) {
            $loi[] = "{$ten}: đề {$kieu} không có items.";
        }

        if ($loi !== [] || $b === null || $cap === null) {
            return ['dong' => null, 'loi' => $loi];
        }

        [$min, $max] = self::soTu($kieu, $t['word_target'] ?? null, $cap);
        $tc = json_decode((string) $b['criteria'], true) ?: [];
        $he = (int) $b['multiplier'];
        $tieuChi = $kieu === 'free'
            ? array_map(fn (array $c) => ['code' => $c['code'], 'name' => mb_substr($c['name'] !== '' ? $c['name'] : $c['code'], 0, 60),
                'max' => (int) ceil(($c['levels'][0]['points'] ?? 0) * $he), 'desc' => ''], $tc)
            : [['code' => 'points', 'name' => 'Punkte', 'max' => (int) $b['max_points'], 'desc' => '']];

        return [
            'dong' => [
                'code' => 'schreiben-'.strtolower($ma), 'lang' => 'de', 'kind' => $kieu, 'title' => $tieuDe, 'prompt' => $de,
                'prompt_note' => mb_substr(trim((string) ($t['certificate'] ?? '').' · '.(string) ($t['task_type'] ?? ''), ' ·'), 0, 1000),
                'points' => $kieu === 'free' && $y !== [] ? json_encode($y, JSON_UNESCAPED_UNICODE) : null,
                'min_words' => $min, 'max_words' => $max, 'criteria' => json_encode($tieuChi, JSON_UNESCAPED_UNICODE),
                'sample' => $kieu === 'rewrite' || $mau === null || trim($mau) === '' ? null : trim($mau),
                'items' => $o === [] ? null : json_encode($o, JSON_UNESCAPED_UNICODE),
                'rubric_code' => (string) $t['rubric_id'], 'level' => $cap, 'access_tier' => 2, 'sort' => $cap * 1000 + $viTri,
            ],
            'loi' => [],
        ];
    }

    /**
     * Bộ đề viết (mock_sets) thành đề luyện (Đức–Anh đợt 8, docs/viec-de-en-dot-8.md mục 3.1). $diemDe: mã đề gốc → điểm tối
     * đa của bảng tiêu chí. Phần: [{sort, skill, task_code, points}].
     *
     * @param  array<string, mixed>  $m
     * @param  array<string, int>  $diemDe
     * @return array{dong: array<string, mixed>|null, phan: list<array<string, mixed>>, loi: list<string>}
     */
    public static function boDe(array $m, array $diemDe, int $viTri): array
    {
        $ma = is_string($m['id'] ?? null) ? trim($m['id']) : '';

        if (preg_match('/^[A-Z0-9-]{3,31}$/', $ma) !== 1) {
            return ['dong' => null, 'phan' => [], 'loi' => ['Bộ đề viết có mã "'.mb_substr($ma, 0, 30).'" sai mẫu.']];
        }

        $loi = [];
        $cap = self::CAP[(string) ($m['level'] ?? '')] ?? null;
        $chungChi = trim((string) ($m['certificate'] ?? ''));
        $de = is_array($m['task_ids'] ?? null) ? array_values($m['task_ids']) : [];
        $phut = $m['duration_minutes'] ?? null;
        $tho = $m['max_raw_points'] ?? null;
        $bc = is_array($m['reporting_score'] ?? null) ? $m['reporting_score'] : [];

        if ($cap === null) {
            $loi[] = "{$ma}: cấp lạ.";
        }

        if ($chungChi === '') {
            $loi[] = "{$ma}: thiếu certificate.";
        }

        if ($de === [] || count($de) > 12) {
            $loi[] = "{$ma}: cần 1 đến 12 đề.";
        }

        if (! is_int($phut) || $phut < 5 || $phut > 240) {
            $loi[] = "{$ma}: duration_minutes ngoài 5 đến 240.";
        }

        $phan = [];

        foreach ($de as $i => $t) {
            if (! is_string($t) || ! isset($diemDe[$t])) {
                $loi[] = "{$ma}: không thấy đề ".(is_string($t) ? $t : '?').'.';

                continue;
            }

            $phan[] = ['sort' => $i + 1, 'skill' => 'write', 'task_code' => 'schreiben-'.strtolower($t), 'points' => $diemDe[$t]];
        }

        if ($loi === [] && (! is_int($tho) || $tho !== array_sum(array_column($phan, 'points')))) {
            $loi[] = "{$ma}: max_raw_points khác tổng điểm các phần.";
        }

        if ($loi !== [] || $cap === null) {
            return ['dong' => null, 'phan' => [], 'loi' => $loi];
        }

        $heSo = $bc['factor'] ?? $bc['factor_for_overall_exam'] ?? 1;
        $heSo = is_numeric($heSo) ? $heSo + 0 : 1;
        $nguong = $bc['module_pass_points'] ?? $m['module_pass_points'] ?? $bc['standalone_pass_threshold'] ?? null;
        $scoring = ['raw_max' => $tho, 'scaled_max' => is_numeric($bc['scaled_max'] ?? null) ? (int) $bc['scaled_max'] : (int) round($tho * $heSo),
            'factor' => $heSo, 'pass_points' => is_numeric($nguong) ? (int) $nguong : null];

        return ['dong' => [
            'code' => 'schreiben-'.strtolower($ma), 'lang' => 'de', 'title' => mb_substr($chungChi.' · Schreiben '.substr($ma, -2), 0, 160), 'intro' => null,
            'level' => $cap, 'minutes' => $phut, 'pass_percent' => 60, 'certificate' => mb_substr($chungChi, 0, 120),
            'scoring' => json_encode($scoring), 'access_tier' => 2, 'sort' => $cap * 1000 + $viTri,
        ], 'phan' => $phan, 'loi' => []];
    }

    /**
     * Câu dịch thành bộ theo (cấp, chủ đề), theo thứ tự xuất hiện.
     *
     * @param  list<array<string, mixed>>  $cacCau
     * @return array{bo: list<array<string, mixed>>, cau: list<array<string, mixed>>, loi: list<string>}
     */
    public static function boDich(array $cacCau): array
    {
        $nhom = [];
        $loi = [];
        $ma = [];

        foreach ($cacCau as $c) {
            $id = is_string($c['id'] ?? null) ? $c['id'] : '';
            $cap = self::CAP[(string) ($c['level'] ?? '')] ?? null;
            $dap = array_values(array_filter(array_map(fn ($x) => trim((string) $x), is_array($c['accepted_answers_de'] ?? null) ? $c['accepted_answers_de'] : []), fn ($x) => $x !== ''));
            $de = trim((string) ($c['prompt_en'] ?? ''));

            if ($id === '' || isset($ma[$id]) || $cap === null || $dap === [] || $de === '' || mb_strlen($de) > 500) {
                $loi[] = 'Câu dịch "'.mb_substr($id, 0, 20).'": mã trống hoặc trùng, cấp lạ, thiếu đề hay đáp án.';

                continue;
            }

            $ma[$id] = true;
            $nhom[$cap.'|'.(string) ($c['topic'] ?? '')][] = ['id' => $id, 'prompt' => $de, 'answers' => $dap];
        }

        $bo = [];
        $cau = [];
        $soTheoCap = [];

        foreach ($nhom as $khoa => $ds) {
            [$cap, $chuDe] = explode('|', $khoa, 2);
            $cap = (int) $cap;
            $so = $soTheoCap[$cap] = ($soTheoCap[$cap] ?? 0) + 1;
            $tenCap = (string) array_search($cap, self::CAP, true);
            $slug = sprintf('lw-tr-%s-%02d', strtolower($tenCap), $so);
            // Dữ liệu gốc ghi chủ đề bằng mã ("daily_actions"): người học thấy tên đọc được ("Daily actions")
            $doc = str_replace('_', ' ', trim($chuDe));
            $ten = mb_substr($doc !== '' ? mb_strtoupper(mb_substr($doc, 0, 1)).mb_substr($doc, 1) : "Übersetzen {$tenCap} {$so}", 0, 200);
            $bo[] = [
                'slug' => $slug, 'title' => $ten, 'title_en' => $ten, 'level' => $cap, 'group_name' => "Dịch sang tiếng Đức · {$tenCap}",
                'group_name_en' => "Translate into German · {$tenCap}", 'item_count' => count($ds), 'sort' => 200000 + $cap * 100 + $so,
            ];

            foreach ($ds as $i => $c) {
                $cau[] = ['sig' => 'lw:'.$c['id'], 'bo' => $slug, 'prompt' => $c['prompt'], 'answers' => $c['answers'], 'sort' => $i];
            }
        }

        return ['bo' => $bo, 'cau' => $cau, 'loi' => $loi];
    }

    /** @return array{0: int, 1: int|null} số từ gợi ý, tối đa */
    private static function soTu(string $kieu, mixed $muc, int $cap): array
    {
        if ($kieu !== 'free') {
            return [10, null];
        }

        if (is_array($muc) && is_int($muc['approx'] ?? null)) {
            return [$muc['approx'], null];
        }

        if (is_array($muc) && is_int($muc['min'] ?? null)) {
            return [$muc['min'], is_int($muc['max'] ?? null) ? $muc['max'] : null];
        }

        return [self::SO_TU_CAP[$cap], null];
    }

    /**
     * @param  array<mixed>  $items
     * @return list<array<string, mixed>>
     */
    private static function cacO(?string $kieu, array $items): array
    {
        if ($kieu === 'form') {
            return array_values(array_map(fn ($o) => [
                'id' => (string) ($o['id'] ?? ''), 'label' => trim((string) ($o['field_de'] ?? '')), 'key' => trim((string) ($o['answer_key_de'] ?? '')),
            ], array_filter($items, 'is_array')));
        }

        if ($kieu === 'rewrite') {
            return array_values(array_map(fn ($o) => [
                'id' => (string) ($o['id'] ?? ''), 'sentence' => trim((string) ($o['sentence_de'] ?? '')), 'keyword' => trim((string) ($o['keyword_de'] ?? '')),
                'sample' => trim((string) ($o['sample_de'] ?? '')),
                'checks' => array_values(array_map(fn ($c) => ['id' => (string) ($c['id'] ?? ''), 'desc' => trim((string) ($c['description_en'] ?? ''))],
                    array_filter(is_array($o['grading_checks'] ?? null) ? $o['grading_checks'] : [], 'is_array'))),
            ], array_filter($items, 'is_array')));
        }

        return [];
    }
}
