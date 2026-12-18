<?php

namespace App\Support\NhapLernweb;

/**
 * Chuyển các file của gói Nói 5.2 thành dòng speaking_sentences, rubrics (skill speak), speaking_tasks (kind long),
 * speaking_sets, speaking_parts (Đức–Anh đợt 6, docs/viec-de-en-dot-6.md mục 1.4 và 4). Lớp thuần: không dùng Laravel, không
 * đụng database. Cột status, published_at, source_id, rubric_id, set_id (đổi từ mã) do GoiNoi thêm.
 */
final class ChuyenDuLieuNoi
{
    public const CAP = ChuyenDeViet::CAP;

    public const KIEU_PHAN = ['self_introduction', 'information_exchange', 'request_response', 'personal_questions', 'personal_monologue',
        'joint_planning', 'presentation', 'feedback_and_questions', 'discussion'];

    public const CAU_TOI_DA = 300;

    /** Khối đề: trường mảng chuỗi → nhãn, đúng thứ tự vẽ. */
    private const DS_DE = ['themes_de' => 'themes', 'cue_cards_de' => 'cards', 'additional_theme_cards' => 'extra', 'partner_cards_de' => 'partner_cards',
        'role_cards_de' => 'roles'];

    /** Khối mẫu: trường hội thoại có thẻ → nhãn. */
    private const HOI_THOAI = ['model_dialogues' => 'dialogue', 'additional_theme_dialogues' => 'extra', 'partner_model_dialogues' => 'partner_cards'];

    /** Mã nhóm câu: cấp và chủ đề, ký tự ngoài a-z0-9 thành "-". */
    public static function nhom(string $cap, string $chuDe): string
    {
        return strtolower($cap).'-'.trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower($chuDe)), '-');
    }

    /**
     * @param  array<string, mixed>  $r
     * @return array{dong: array<string, mixed>|null, loi: list<string>}
     */
    public static function cau(array $r, int $viTri): array
    {
        $ma = is_string($r['id'] ?? null) ? trim($r['id']) : '';
        $loi = [];
        $cap = self::CAP[$r['level'] ?? ''] ?? null;
        $chu = trim((string) ($r['text_de'] ?? ''));
        $nghia = trim((string) ($r['translation_en'] ?? ''));
        $chuDe = trim((string) ($r['topic_en'] ?? ''));

        if (preg_match('/^[A-Z0-9-]{3,24}$/', $ma) !== 1) {
            return ['dong' => null, 'loi' => ['Câu có mã "'.mb_substr($ma, 0, 30).'" sai mẫu.']];
        }

        if ($cap === null) {
            $loi[] = "{$ma}: cấp lạ.";
        }

        if ($chu === '' || $nghia === '' || $chuDe === '') {
            $loi[] = "{$ma}: thiếu câu, nghĩa hoặc chủ đề.";
        }

        if (mb_strlen($chu) > self::CAU_TOI_DA || mb_strlen($nghia) > 400) {
            $loi[] = "{$ma}: câu quá ".self::CAU_TOI_DA.' ký tự.';
        }

        if ($loi !== []) {
            return ['dong' => null, 'loi' => $loi];
        }

        $nhom = self::nhom((string) $r['level'], $chuDe);
        $nguPhap = trim((string) ($r['grammar_en_de'] ?? ''));
        $ho = trim((string) ($r['family_id'] ?? ''));

        return ['dong' => [
            'code' => $ma, 'lang' => 'de', 'level' => $cap, 'group_key' => mb_substr($nhom, 0, 40), 'topic' => mb_substr($chuDe, 0, 60),
            'grammar' => $nguPhap === '' ? null : mb_substr($nguPhap, 0, 60), 'family' => $ho === '' ? null : mb_substr($ho, 0, 16),
            'text' => $chu, 'meaning_en' => $nghia, 'access_tier' => 2, 'sort' => $viTri,
        ], 'loi' => []];
    }

    /**
     * Bảng tiêu chí nói dài (skill speak): tiêu chí [{code, name, max, desc}], không có mức.
     *
     * @param  array<string, mixed>  $r
     * @return array{dong: array<string, mixed>|null, loi: list<string>}
     */
    public static function bang(array $r): array
    {
        $ma = is_string($r['id'] ?? null) ? trim($r['id']) : '';

        if (preg_match('/^[A-Z0-9-]{2,24}$/', $ma) !== 1) {
            return ['dong' => null, 'loi' => ['Bảng tiêu chí có mã "'.mb_substr($ma, 0, 30).'" sai mẫu.']];
        }

        $tc = [];
        $loi = [];

        foreach (is_array($r['criteria'] ?? null) ? $r['criteria'] : [] as $c) {
            $code = strtolower(trim((string) ($c['id'] ?? '')));

            if (preg_match('/^[a-z][a-z0-9_]{0,19}$/', $code) !== 1 || ! is_int($c['max'] ?? null) || $c['max'] < 1) {
                $loi[] = "{$ma}: tiêu chí \"{$code}\" sai mã hoặc điểm.";

                continue;
            }

            $tc[] = ['code' => $code, 'name' => mb_substr(trim((string) ($c['label_en'] ?? $code)), 0, 60), 'max' => $c['max'],
                'desc' => mb_substr(trim((string) ($c['description'] ?? '')), 0, 400)];
        }

        if ($tc === []) {
            $loi[] = "{$ma}: không có tiêu chí.";
        }

        $tong = array_sum(array_column($tc, 'max'));

        if ($loi === [] && is_int($r['max_score'] ?? null) && $r['max_score'] !== $tong) {
            $loi[] = "{$ma}: tổng điểm tiêu chí {$tong} khác max_score.";
        }

        $luat = array_filter([
            'level_expectation' => is_string($r['level_expectation_en'] ?? null) ? trim($r['level_expectation_en']) : null,
            'unassessed' => is_array($r['unassessed'] ?? null) ? array_values(array_map('strval', $r['unassessed'])) : null,
        ], fn ($v) => $v !== null && $v !== '' && $v !== []);

        return ['dong' => $loi === [] ? [
            'code' => $ma, 'skill' => 'speak', 'certificate' => mb_substr(trim((string) ($r['scale'] ?? 'Lernweb')), 0, 120), 'part' => null,
            'criteria' => json_encode($tc, JSON_UNESCAPED_UNICODE), 'max_points' => $tong, 'multiplier' => 1, 'zero_rule' => null,
            'rules' => $luat === [] ? null : json_encode($luat, JSON_UNESCAPED_UNICODE), 'source_url' => null,
        ] : null, 'loi' => $loi];
    }

    /**
     * Đề nói dài. $bang: mã bảng tiêu chí có trong file (để kiểm); rubric_code, set_code đổi thành id ở GoiNoi.
     *
     * @param  array<string, mixed>  $t
     * @param  array<string, true>  $bang
     * @return array{dong: array<string, mixed>|null, loi: list<string>}
     */
    public static function deDai(array $t, ?string $mau, array $bang, int $viTri): array
    {
        $ma = is_string($t['id'] ?? null) ? trim($t['id']) : '';

        if (preg_match('/^[A-Z0-9-]{3,31}$/', $ma) !== 1) {
            return ['dong' => null, 'loi' => ['Đề nói dài có mã "'.mb_substr($ma, 0, 30).'" sai mẫu.']];
        }

        $loi = [];
        $cap = self::CAP[$t['level'] ?? ''] ?? null;
        $giay = is_array($t['target_seconds'] ?? null) ? array_values($t['target_seconds']) : [];
        $tieuDe = trim((string) ($t['title_de'] ?? ''));
        $de = trim((string) ($t['instructions_de'] ?? ''));
        $bangMa = (string) ($t['rubric_id'] ?? '');

        if ($cap === null) {
            $loi[] = "{$ma}: cấp lạ.";
        }

        if ($tieuDe === '' || $de === '') {
            $loi[] = "{$ma}: thiếu tên hoặc đề.";
        }

        if (count($giay) !== 2 || ! is_int($giay[0]) || ! is_int($giay[1]) || $giay[0] < 1 || $giay[1] < $giay[0]) {
            $loi[] = "{$ma}: thời lượng gợi ý sai.";
        }

        if (! isset($bang[$bangMa])) {
            $loi[] = "{$ma}: không thấy bảng tiêu chí {$bangMa}.";
        }

        if ($mau === null || trim($mau) === '') {
            $loi[] = "{$ma}: không có bài mẫu.";
        }

        if ($loi !== []) {
            return ['dong' => null, 'loi' => $loi];
        }

        $y = array_values(array_filter(array_map(fn ($c) => trim((string) $c), is_array($t['cue_cards_de'] ?? null) ? $t['cue_cards_de'] : []), fn ($c) => $c !== ''));

        return ['dong' => [
            'code' => 'sprechen-'.strtolower($ma), 'lang' => 'de', 'title' => mb_substr($tieuDe, 0, 160), 'prompt' => $de,
            'points' => $y === [] ? null : json_encode(array_slice($y, 0, 6), JSON_UNESCAPED_UNICODE), 'max_seconds' => 30, 'kind' => 'long',
            'min_seconds' => $giay[0], 'long_seconds' => $giay[1], 'min_words' => max(1, (int) ($t['min_transcript_words'] ?? 1)),
            'sample' => trim((string) $mau), 'level' => $cap, 'access_tier' => 2, 'sort' => $cap * 1000 + $viTri,
            'rubric_code' => $bangMa, 'set_code' => is_string($t['parent_exam_id'] ?? null) ? strtolower($t['parent_exam_id']) : null,
        ], 'loi' => []];
    }

    /**
     * Bộ đề và các phần. $m là bản ghi cùng mã trong file bài mẫu (null thì lỗi).
     *
     * @param  array<string, mixed>  $e
     * @param  array<string, mixed>|null  $m
     * @return array{dong: array<string, mixed>|null, phan: list<array<string, mixed>>, loi: list<string>}
     */
    public static function boDe(array $e, ?array $m, int $viTri): array
    {
        $ma = is_string($e['id'] ?? null) ? trim($e['id']) : '';

        if (preg_match('/^[A-Z0-9-]{3,24}$/', $ma) !== 1) {
            return ['dong' => null, 'phan' => [], 'loi' => ['Bộ đề nói có mã "'.mb_substr($ma, 0, 30).'" sai mẫu.']];
        }

        $loi = [];
        $cap = self::CAP[$e['level'] ?? ''] ?? null;
        $cacPhan = is_array($e['parts'] ?? null) ? array_values($e['parts']) : [];
        $cacMau = is_array($m['parts'] ?? null) ? array_values($m['parts']) : [];

        if ($cap === null) {
            $loi[] = "{$ma}: cấp lạ.";
        }

        if ($m === null) {
            $loi[] = "{$ma}: không có bài mẫu.";
        } elseif (count($cacPhan) !== count($cacMau)) {
            $loi[] = "{$ma}: số phần của đề và bài mẫu khác nhau.";
        }

        if ($cacPhan === []) {
            $loi[] = "{$ma}: không có phần nào.";
        }

        $phan = [];

        foreach ($cacPhan as $i => $p) {
            $mp = $cacMau[$i] ?? [];
            $so = $p['part'] ?? null;
            $kieu = (string) ($p['type'] ?? '');
            $ten = "{$ma} phần ".(is_int($so) ? $so : '?');

            if (! is_int($so) || $so < 1 || $so > 9) {
                $loi[] = "{$ten}: số phần sai.";

                continue;
            }

            if (! in_array($kieu, self::KIEU_PHAN, true)) {
                $loi[] = "{$ten}: kiểu phần lạ \"".mb_substr($kieu, 0, 30).'".';

                continue;
            }

            if ($m !== null && (($mp['part'] ?? null) !== $so || ($mp['type'] ?? null) !== $kieu)) {
                $loi[] = "{$ten}: phần của bài mẫu lệch số hoặc kiểu.";

                continue;
            }

            [$khoiDe, $loiDe] = self::khoiDe($p);
            [$khoiMau, $loiMau] = self::khoiMau($mp, true);
            array_push($loi, ...array_map(fn (string $l) => "{$ten}: {$l}", [...$loiDe, ...$loiMau]));

            if ($khoiDe === []) {
                $loi[] = "{$ten}: không có khối đề nào.";
            }

            $phan[] = [
                'part' => $so, 'type' => $kieu, 'title' => mb_substr(trim((string) ($p['title_de'] ?? '')), 0, 160),
                'instructions' => trim((string) ($p['instructions_de'] ?? '')),
                'target_minutes' => is_int($p['target_minutes'] ?? null) ? $p['target_minutes'] : null,
                'content' => json_encode($khoiDe, JSON_UNESCAPED_UNICODE), 'sample' => $khoiMau === [] ? null : json_encode($khoiMau, JSON_UNESCAPED_UNICODE),
            ];
        }

        if ($loi !== [] || $cap === null) {
            return ['dong' => null, 'phan' => [], 'loi' => $loi];
        }

        $gio = is_array($e['time'] ?? null) ? $e['time'] : [];
        $meta = array_filter([
            'prep_minutes' => is_int($gio['preparation_minutes'] ?? null) ? $gio['preparation_minutes'] : null,
            'exam_minutes' => is_int($gio['exam_minutes'] ?? null) ? $gio['exam_minutes'] : null,
            'mode' => is_string($gio['mode'] ?? null) ? $gio['mode'] : null,
            'format' => is_string($e['format_version'] ?? null) ? $e['format_version'] : null,
        ], fn ($v) => $v !== null);

        return ['dong' => [
            'code' => strtolower($ma), 'lang' => 'de', 'title' => mb_substr(trim((string) ($e['title_de'] ?? $ma)), 0, 160),
            'certificate' => mb_substr(trim((string) ($e['certificate'] ?? '')), 0, 120), 'level' => $cap,
            'meta' => $meta === [] ? null : json_encode($meta, JSON_UNESCAPED_UNICODE), 'access_tier' => 2, 'sort' => $cap * 1000 + $viTri,
            // Đức–Anh đợt 8: mã bảng điểm kỳ thi (GoiNoi đổi thành rubric_id)
            'rubric_code' => is_string($e['rubric_id'] ?? null) && trim($e['rubric_id']) !== '' ? trim($e['rubric_id']) : null,
        ], 'phan' => $phan, 'loi' => []];
    }

    /** Đức–Anh đợt 8: điểm từng phần của Sprechen Goethe A1 (15 điểm thô, quy đổi 25); file không có dòng điểm cho A1. */
    public const DIEM_PHAN_A1 = [1 => 3, 2 => 6, 3 => 6];

    /**
     * Bảng điểm kỳ thi nói (Đức–Anh đợt 8, mục 4.1, quyết định 4, 6, 7) thành dòng rubrics skill speak_exam. Tiêu chí:
     * [{code, part, name, levels: [{band, points}]}]; điểm quy đổi = thô × scaled_max / max_points.
     *
     * @param  array<string, mixed>  $r
     * @return array{dong: array<string, mixed>|null, loi: list<string>, canh_bao: list<string>}
     */
    public static function bangThi(array $r): array
    {
        $ma = is_string($r['id'] ?? null) ? trim($r['id']) : '';

        if (preg_match('/^[A-Za-z0-9.-]{2,24}$/', $ma) !== 1) {
            return ['dong' => null, 'loi' => ['Bảng điểm thi nói có mã "'.mb_substr($ma, 0, 30).'" sai mẫu.'], 'canh_bao' => []];
        }

        $cap = (string) ($r['level'] ?? '');
        $thang = (int) ($r['official_max_points'] ?? 0);
        $heSo = is_numeric($r['raw_multiplier'] ?? null) ? (float) $r['raw_multiplier'] : 1.0;
        $dong = is_array($r['point_rows'] ?? null) ? array_values($r['point_rows']) : [];
        $loi = [];
        $tc = [];
        $dem = [];
        $dung = false;

        if ($dong === [] && $cap === 'A1') {
            $dung = true;

            foreach (self::DIEM_PHAN_A1 as $p => $d) {
                $tc[] = ['code' => "p{$p}_1", 'part' => $p, 'name' => 'Teil '.$p,
                    'levels' => [['band' => 'A', 'points' => $d], ['band' => 'B', 'points' => $d / 2], ['band' => 'C', 'points' => 0]]];
            }
        }

        foreach ($dong as $d) {
            $phan = $d['part'] ?? null;

            if ($phan !== 'all' && (! is_int($phan) || $phan < 1 || $phan > 9)) {
                $loi[] = "{$ma}: dòng có phần sai.";

                continue;
            }

            $luoi = $d['points_A_to_E'] ?? null;

            if ($luoi === null) {
                $toiDa = $d['max_points'] ?? null;

                if (! is_numeric($toiDa) || $toiDa <= 0) {
                    $loi[] = "{$ma}: dòng không có lưới điểm cũng không có điểm tối đa.";

                    continue;
                }

                $luoi = [$toiDa, $toiDa * 0.75, $toiDa * 0.5, $toiDa * 0.25, 0];
            }

            $so = is_array($luoi) ? array_values($luoi) : [];
            $giam = count($so) === 5 && count(array_filter($so, 'is_numeric')) === 5 && (float) $so[4] === 0.0;

            for ($i = 1; $giam && $i < 5; $i++) {
                $giam = (float) $so[$i] <= (float) $so[$i - 1];
            }

            if (! $giam) {
                $loi[] = "{$ma}: lưới điểm phải có 5 số giảm dần, số cuối là 0.";

                continue;
            }

            $khoa = $phan === 'all' ? 'all' : 'p'.$phan;
            $dem[$khoa] = ($dem[$khoa] ?? 0) + 1;
            $tc[] = ['code' => $khoa.'_'.$dem[$khoa], 'part' => $phan === 'all' ? null : $phan,
                'name' => mb_substr(trim((string) ($d['criterion'] ?? $khoa)), 0, 60),
                'levels' => array_map(fn ($p, $b) => ['band' => $b, 'points' => $p + 0], $so, ['A', 'B', 'C', 'D', 'E'])];
        }

        $tho = array_sum(array_map(fn (array $c) => (float) $c['levels'][0]['points'], $tc));

        if ($tc === [] && $loi === []) {
            return ['dong' => null, 'loi' => [], 'canh_bao' => ["{$ma}: không có dòng điểm, bộ đề cấp {$cap} không có tự chấm."]];
        }

        if ($loi === [] && abs($tho - round($tho)) > 0.001) {
            $loi[] = "{$ma}: tổng điểm thô không nguyên.";
        }

        if ($loi === [] && ! $dung && abs($tho * $heSo - $thang) > 0.01) {
            $loi[] = "{$ma}: tổng điểm thô nhân hệ số khác official_max_points.";
        }

        $luat = array_filter([
            'scaled_max' => $thang,
            'guide' => is_string($r['grade_description_en'] ?? null) ? trim($r['grade_description_en']) : null,
            'pass_rule' => is_string($r['official_pass_rule_en'] ?? null) ? trim($r['official_pass_rule_en']) : null,
            'status' => is_string($r['scoring_status'] ?? null) ? $r['scoring_status'] : null,
        ], fn ($v) => $v !== null && $v !== '');

        if ($dung && is_string($r['official_a1_rule_en'] ?? null)) {
            $luat['guide'] = trim($r['official_a1_rule_en']);
        }

        return ['dong' => $loi === [] ? [
            'code' => $ma, 'skill' => 'speak_exam', 'certificate' => mb_substr(trim((string) ($r['provider'] ?? '')).' '.$cap.' Sprechen', 0, 120),
            'part' => null, 'criteria' => json_encode($tc, JSON_UNESCAPED_UNICODE), 'max_points' => (int) round($tho), 'multiplier' => 1,
            'zero_rule' => null, 'rules' => json_encode($luat, JSON_UNESCAPED_UNICODE),
            'source_url' => is_string($r['source_url'] ?? null) ? mb_substr($r['source_url'], 0, 500) : null,
        ] : null, 'loi' => $loi, 'canh_bao' => []];
    }

    /**
     * Khối đề của một phần (mục 1.4); gọi đệ quy cho options.
     *
     * @param  array<string, mixed>  $p
     * @return array{0: list<array<string, mixed>>, 1: list<string>}
     */
    public static function khoiDe(array $p): array
    {
        $b = [];
        $loi = [];

        if (($t = self::chu($p['scenario_de'] ?? null)) !== null) {
            $b[] = ['k' => 'text', 'l' => 'scenario', 't' => $t];
        }

        foreach (self::DS_DE as $truong => $nhan) {
            if (($ds = self::dsChu($p[$truong] ?? null)) !== []) {
                $b[] = ['k' => 'list', 'l' => $nhan, 'i' => $ds];
            }
        }

        $vt = $p['position_cards_de'] ?? null;

        if (is_array($vt) && ($pro = self::chu($vt['pro'] ?? null)) !== null && ($contra = self::chu($vt['contra'] ?? null)) !== null) {
            $b[] = ['k' => 'list', 'l' => 'positions', 'i' => ['Pro: '.$pro, 'Contra: '.$contra]];
        }

        $hoi = array_values(array_filter(array_map(fn ($f) => is_array($f) ? self::chu($f['question_de'] ?? null) : null, self::ds($p['follow_up'] ?? null))));

        if ($hoi !== []) {
            $b[] = ['k' => 'list', 'l' => 'follow_up', 'i' => $hoi];
        }

        foreach (self::cacNhom($p) as [$nhan, $o]) {
            [$con, $loiCon] = self::khoiDe($o);
            array_push($loi, ...$loiCon);
            $b[] = ['k' => 'group', 'l' => $nhan, 'title' => self::chu($o['title_de'] ?? null) ?? '', 'b' => $con];
        }

        return [$b, $loi];
    }

    /**
     * Khối bài mẫu của một phần (mục 1.4); $dau: cấp phần (mới lấy assessment_note_de).
     *
     * @param  array<string, mixed>  $p
     * @return array{0: list<array<string, mixed>>, 1: list<string>}
     */
    public static function khoiMau(array $p, bool $dau): array
    {
        $b = [];
        $loi = [];

        if (($t = self::chu($p['model_answer_de'] ?? null)) !== null) {
            $b[] = ['k' => 'text', 'l' => 'answer', 't' => $t];
        }

        if (self::ds($p['model_dialogue'] ?? null) !== []) {
            [$luot, $loiLuot] = self::luot($p['model_dialogue']);
            array_push($loi, ...$loiLuot);
            $b[] = ['k' => 'dialogue', 'l' => 'dialogue', 'turns' => $luot];
        }

        foreach (self::HOI_THOAI as $truong => $nhan) {
            foreach (self::ds($p[$truong] ?? null) as $d) {
                [$luot, $loiLuot] = self::luot(is_array($d) ? ($d['turns'] ?? null) : null);
                array_push($loi, ...$loiLuot);
                $b[] = ['k' => 'dialogue', 'l' => $nhan, 'title' => is_array($d) ? (self::chu($d['card_de'] ?? null) ?? '') : '', 'turns' => $luot];
            }
        }

        if (($qa = self::hoiDap($p['follow_up'] ?? null)) !== []) {
            $b[] = ['k' => 'qa', 'l' => 'follow_up', 'i' => $qa];
        }

        $pf = $p['partner_feedback'] ?? null;

        if (($qa = self::hoiDap(is_array($pf) && ! array_is_list($pf) ? [$pf] : $pf)) !== []) {
            $b[] = ['k' => 'qa', 'l' => 'feedback', 'i' => $qa];
        }

        foreach (self::cacNhom($p) as [$nhan, $o]) {
            [$con, $loiCon] = self::khoiMau($o, false);
            array_push($loi, ...$loiCon);
            $b[] = ['k' => 'group', 'l' => $nhan, 'title' => self::chu($o['title_de'] ?? null) ?? '', 'b' => $con];
        }

        if (($t = self::chu($p['model_length_note'] ?? null)) !== null) {
            $b[] = ['k' => 'text', 'l' => 'length_note', 't' => $t];
        }

        if ($dau && ($t = self::chu($p['assessment_note_de'] ?? null)) !== null) {
            $b[] = ['k' => 'text', 'l' => 'note', 't' => $t];
        }

        return [$b, $loi];
    }

    /**
     * Đếm khối (cả khối trong nhóm), mục danh sách, lượt thoại, cặp hỏi đáp.
     *
     * @param  list<array<string, mixed>>  $khoi
     * @return array{khoi: int, muc: int, luot: int, cap: int}
     */
    public static function dem(array $khoi): array
    {
        $d = ['khoi' => 0, 'muc' => 0, 'luot' => 0, 'cap' => 0];

        foreach ($khoi as $k) {
            $d['khoi']++;
            $d['muc'] += $k['k'] === 'list' ? count($k['i']) : 0;
            $d['luot'] += $k['k'] === 'dialogue' ? count($k['turns']) : 0;
            $d['cap'] += $k['k'] === 'qa' ? count($k['i']) : 0;

            if ($k['k'] === 'group') {
                foreach (self::dem($k['b']) as $ten => $so) {
                    $d[$ten] += $so;
                }
            }
        }

        return $d;
    }

    /**
     * options → nhóm "option"; partner_options hoặc partner_option → nhóm "partner_option".
     *
     * @param  array<string, mixed>  $p
     * @return list<array{0: string, 1: array<string, mixed>}>
     */
    private static function cacNhom(array $p): array
    {
        $ra = [];

        foreach (self::ds($p['options'] ?? null) as $o) {
            if (is_array($o)) {
                $ra[] = ['option', $o];
            }
        }

        $ban = self::ds($p['partner_options'] ?? null);

        if ($ban === [] && is_array($p['partner_option'] ?? null)) {
            $ban = [$p['partner_option']];
        }

        foreach ($ban as $o) {
            if (is_array($o)) {
                $ra[] = ['partner_option', $o];
            }
        }

        return $ra;
    }

    /** @return array{0: list<array{s: string, t: string}>, 1: list<string>} */
    private static function luot(mixed $ds): array
    {
        $ra = [];
        $loi = [];

        foreach (self::ds($ds) as $l) {
            $s = is_array($l) ? self::chu($l['speaker'] ?? null) : null;
            $t = is_array($l) ? self::chu($l['text_de'] ?? null) : null;

            if ($s === null || $t === null) {
                $loi[] = 'lượt thoại thiếu người nói hoặc lời.';

                continue;
            }

            $ra[] = ['s' => mb_substr($s, 0, 20), 't' => $t];
        }

        return [$ra, $loi];
    }

    /** @return list<array{q: string, a: string}> */
    private static function hoiDap(mixed $ds): array
    {
        $ra = [];

        foreach (self::ds($ds) as $f) {
            $q = is_array($f) ? self::chu($f['question_de'] ?? null) : null;
            $a = is_array($f) ? self::chu($f['model_answer_de'] ?? null) : null;

            if ($q !== null && $a !== null) {
                $ra[] = ['q' => $q, 'a' => $a];
            }
        }

        return $ra;
    }

    /** @return list<mixed> */
    private static function ds(mixed $v): array
    {
        return is_array($v) && array_is_list($v) ? $v : [];
    }

    /** @return list<string> */
    private static function dsChu(mixed $v): array
    {
        return array_values(array_filter(array_map(fn ($x) => self::chu($x), self::ds($v)), fn ($x) => $x !== null));
    }

    private static function chu(mixed $v): ?string
    {
        if (! is_string($v)) {
            return null;
        }

        $v = trim($v);

        return $v === '' ? null : $v;
    }
}
