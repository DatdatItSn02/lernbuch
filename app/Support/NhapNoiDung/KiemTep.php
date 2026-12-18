<?php

namespace App\Support\NhapNoiDung;

use stdClass;

/**
 * Trình kiểm tra file nhập lernbuch-import phiên bản 1, cùng luật với import/validate_import.py: khuôn (schema), khoá
 * trùng (R1), tham chiếu (R2), giống của danh từ (R3), nguồn chưa có quyền không được chép nguyên văn (R4), bài tập chấm
 * được (R5), và ba cảnh báo. Hai bản chạy chung ca thử ở tests/chung/nhap-kiem-tra.json để không lệch nhau.
 */
final class KiemTep
{
    public const TOI_DA_BYTE = 2 * 1024 * 1024;

    public const THE_LON = 300;

    private const GIONG_MAO_TU = ['der' => ['m'], 'das' => ['n'], 'die' => ['f', 'pl']];

    /**
     * Đọc chữ của file: quá lớn thì too_big, không phải JSON hoặc gốc không phải object thì json.
     *
     * @return array{data: stdClass|null, errors: list<array{kind: string, code: string, path: string, message: string}>}
     */
    public static function doc(string $chu): array
    {
        if (strlen($chu) > self::TOI_DA_BYTE) {
            return ['data' => null, 'errors' => [self::muc('error', 'too_big', '(gốc)', 'File lớn quá: tối đa 2 MB; hãy chia nhỏ (mỗi file một chương, khoảng 300 thẻ)')]];
        }

        $data = json_decode(preg_replace('/^\xEF\xBB\xBF/', '', $chu) ?? $chu, false);

        if (! $data instanceof stdClass) {
            return ['data' => null, 'errors' => [self::muc('error', 'json', '(gốc)', 'Không đọc được file JSON: '.(json_last_error() !== JSON_ERROR_NONE ? json_last_error_msg() : 'gốc của file phải là một object {…}'))]];
        }

        return ['data' => $data, 'errors' => []];
    }

    /** @return array{errors: list<array{kind: string, code: string, path: string, message: string}>, warnings: list<array{kind: string, code: string, path: string, message: string}>} */
    public static function kiem(stdClass $data): array
    {
        $goc = KhuonTep::napSchema();
        $loi = array_map(fn ($l) => self::muc('error', 'schema', $l['path'], $l['message']), KhuonTep::kiem($data, $goc, $goc));
        usort($loi, fn ($a, $b) => strcmp($a['path'], $b['path']));

        // Cấu trúc sai thì dừng: các quy tắc sau giả định đúng cấu trúc
        if ($loi !== []) {
            return ['errors' => $loi, 'warnings' => []];
        }

        $canh = [];
        $ds = fn (string $ten): array => is_array($data->{$ten} ?? null) ? $data->{$ten} : [];
        [$chuDe, $the, $nguPhap, $baiTap, $dongTu] = [$ds('topics'), $ds('cards'), $ds('grammar'), $ds('exercises'), $ds('verbs')];

        // R1: khoá không trùng trong từng danh sách
        foreach ([['topics', $chuDe, 'key'], ['cards', $the, 'key'], ['grammar', $nguPhap, 'key'], ['exercises', $baiTap, 'key'], ['verbs', $dongTu, 'infinitive']] as [$ten, $cac, $truong]) {
            $da = [];

            foreach ($cac as $i => $x) {
                $k = (string) $x->{$truong};

                if (isset($da[$k])) {
                    $loi[] = self::muc('error', 'dup_key', "{$ten}/{$i}/{$truong}", "khoá '{$k}' trùng với {$ten}/{$da[$k]}");
                } else {
                    $da[$k] = $i;
                }
            }
        }

        // R2: tham chiếu phải có trong file, hoặc bắt đầu bằng @ (mục đã có trên web, kiểm lúc chạy thử)
        $khoaChuDe = array_flip(array_map(fn ($t) => (string) $t->key, $chuDe));
        $khoaBai = array_flip(array_map(fn ($g) => (string) $g->key, $nguPhap));
        $thamChieu = function (mixed $v, array $kho, string $duong, string $cai) use (&$loi): void {
            if ($v === null || str_starts_with((string) $v, '@')) {
                return;
            }

            if (! isset($kho[(string) $v])) {
                $loi[] = self::muc('error', 'missing_ref', $duong, "{$cai} '{$v}' không có trong file");
            }
        };

        foreach ($chuDe as $i => $t) {
            $thamChieu($t->parent ?? null, $khoaChuDe, "topics/{$i}/parent", 'chủ đề cha');

            if (($t->parent ?? null) === $t->key) {
                $loi[] = self::muc('error', 'missing_ref', "topics/{$i}/parent", 'chủ đề không thể là cha của chính nó');
            }
        }

        foreach ($the as $i => $c) {
            $thamChieu($c->topic, $khoaChuDe, "cards/{$i}/topic", 'chủ đề');
        }

        foreach ($baiTap as $i => $x) {
            $thamChieu($x->grammar ?? null, $khoaBai, "exercises/{$i}/grammar", 'bài ngữ pháp');
        }

        // R3: danh từ phải có giống, và khớp với mạo từ ở mặt trước
        foreach ($the as $i => $c) {
            $front = (string) $c->front;
            $dau = mb_strtolower(explode(' ', $front, 2)[0]);
            $maoTu = isset(self::GIONG_MAO_TU[$dau]) && str_contains($front, ' ') ? $dau : null;

            if (($c->pos ?? null) === 'noun' && ! property_exists($c, 'gender')) {
                $loi[] = self::muc('error', 'gender', "cards/{$i}/gender", 'danh từ thiếu giống (m, f, n, pl)');
            }

            if ($maoTu !== null && property_exists($c, 'gender') && ! in_array($c->gender, self::GIONG_MAO_TU[$maoTu], true)) {
                $loi[] = self::muc('error', 'gender', "cards/{$i}/gender", "'{$front}' dùng '{$maoTu}' nhưng giống ghi '{$c->gender}'");
            }
        }

        // R6 (việc từ, nghe, đọc D1): lời giải thích có ít nhất một tiếng, tiếng đó phải có nghĩa
        foreach ($the as $i => $c) {
            if (! isset($c->explain) || ! $c->explain instanceof stdClass) {
                continue;
            }

            $tieng = array_keys(get_object_vars($c->explain));

            if ($tieng === []) {
                $loi[] = self::muc('error', 'explain', "cards/{$i}/explain", 'lời giải thích cần ít nhất một tiếng (vi hoặc en)');
            }

            foreach ($tieng as $l) {
                if (! isset($c->meanings->{$l}) || $c->meanings->{$l} === []) {
                    $loi[] = self::muc('error', 'explain', "cards/{$i}/explain/{$l}", "có lời giải thích tiếng {$l} nhưng meanings không có tiếng {$l}");
                }
            }
        }

        // R7 (Đức–Anh đợt 1b): tiếng gốc của file (base_lang, mặc định vi) phải có ở mọi mục; tiếng kia không bắt buộc
        $goc = (string) ($data->base_lang ?? 'vi');
        $can = function (stdClass $o, string $truong, string $duong, string $cai) use (&$loi, $goc): void {
            $v = $o->{$truong} ?? null;

            if ($v === null || (is_string($v) && trim($v) === '') || $v === []) {
                $loi[] = self::muc('error', 'base_lang', $duong, "file tiếng gốc {$goc}: thiếu {$cai}");
            }
        };

        foreach ($chuDe as $i => $t) {
            $can($t, "title_{$goc}", "topics/{$i}/title_{$goc}", 'tên chủ đề');
        }

        foreach ($the as $i => $c) {
            $can($c->meanings, $goc, "cards/{$i}/meanings/{$goc}", 'nghĩa');

            foreach ($c->examples as $j => $vd) {
                $can($vd, $goc, "cards/{$i}/examples/{$j}/{$goc}", 'bản dịch câu ví dụ');
            }
        }

        foreach ($nguPhap as $i => $g) {
            $can($g, "title_{$goc}", "grammar/{$i}/title_{$goc}", 'tên bài');

            foreach ($g->blocks as $j => $k) {
                if ($k->type === 'example') {
                    $can($k, $goc, "grammar/{$i}/blocks/{$j}/{$goc}", 'bản dịch câu ví dụ');
                }
            }
        }

        foreach ($dongTu as $i => $v) {
            $can($v, "meanings_{$goc}", "verbs/{$i}/meanings_{$goc}", 'nghĩa');
        }

        // R4: nguồn chưa có quyền thì không được chép nguyên văn
        if (in_array($data->source->license, ['unknown', 'forbidden'], true)) {
            $khongChep = function (stdClass $o, string $duong) use (&$loi): void {
                if (($o->origin ?? null) === 'source') {
                    $loi[] = self::muc('error', 'license', $duong, 'nguồn chưa có quyền dùng (license unknown/forbidden) nên không được chép nguyên văn; hãy viết mới');
                }
            };

            foreach ($the as $i => $c) {
                $khongChep($c, "cards/{$i}");

                foreach ($c->examples as $j => $vd) {
                    $khongChep($vd, "cards/{$i}/examples/{$j}");
                }
            }

            foreach ($nguPhap as $i => $g) {
                $khongChep($g, "grammar/{$i}");
            }

            foreach ($baiTap as $i => $x) {
                $khongChep($x, "exercises/{$i}");
            }
        }

        // R5: bài tập phải chấm được
        foreach ($baiTap as $i => $x) {
            if ($x->type === 'choice') {
                if (! property_exists($x, 'choices')) {
                    $loi[] = self::muc('error', 'choice', "exercises/{$i}", 'bài chọn đáp án thiếu choices');
                } else {
                    $thieu = array_values(array_filter($x->answers, fn ($a) => ! in_array($a, $x->choices, true)));

                    if ($thieu !== []) {
                        $loi[] = self::muc('error', 'choice', "exercises/{$i}/answers", 'đáp án không nằm trong lựa chọn: '.json_encode($thieu, JSON_UNESCAPED_UNICODE));
                    }
                }
            }

            if ($x->type === 'gap' && ! str_contains((string) $x->prompt, '___')) {
                $loi[] = self::muc('error', 'gap', "exercises/{$i}/prompt", 'bài điền từ phải có chỗ trống ___');
            }
        }

        // Cảnh báo: không chặn lượt nhập nhưng hiện cho biên tập viên xem
        $matTruoc = [];

        foreach ($the as $i => $c) {
            $tu = explode(' ', (string) $c->front);
            $lemma = mb_strtolower((string) (($c->lemma ?? '') ?: end($tu)));
            $goc4 = mb_substr($lemma, 0, 4);

            foreach ($c->examples as $j => $vd) {
                if ($goc4 !== '' && ! str_contains(mb_strtolower((string) $vd->de), $goc4)) {
                    $canh[] = self::muc('warning', 'example_lemma', "cards/{$i}/examples/{$j}", "câu ví dụ có vẻ không chứa từ '{$lemma}'");
                }
            }

            $f = mb_strtolower((string) preg_replace('/^\s+|\s+$/u', '', (string) $c->front));

            if (isset($matTruoc[$f])) {
                $canh[] = self::muc('warning', 'dup_front', "cards/{$i}/front", "mặt trước trùng với cards/{$matTruoc[$f]}");
            } else {
                $matTruoc[$f] = $i;
            }
        }

        if (count($the) > self::THE_LON) {
            $canh[] = self::muc('warning', 'big_file', 'cards', count($the).' thẻ; nên chia file dưới '.self::THE_LON.' thẻ');
        }

        return ['errors' => $loi, 'warnings' => $canh];
    }

    /** @return array{kind: string, code: string, path: string, message: string} */
    public static function muc(string $loai, string $ma, string $duong, string $chu): array
    {
        return ['kind' => $loai, 'code' => $ma, 'path' => $duong, 'message' => $chu];
    }
}
