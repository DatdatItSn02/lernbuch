<?php

namespace App\Support\Viet;

use InvalidArgumentException;

/**
 * Chấm theo bảng tiêu chí của chứng chỉ (Đức–Anh đợt 5, docs/viec-de-en-dot-5.md B1). AI chỉ chọn bậc (0 đến N) cho mỗi tiêu
 * chí; lớp này đổi bậc thành mức và điểm (có nửa điểm), nhân hệ số, áp luật 0 điểm. Lớp thuần: không dùng Laravel.
 *
 * Một tiêu chí: {code, name, per_point?: bool, levels: [{band, points, desc}]} với levels xếp từ cao xuống thấp; bậc N là mức
 * đầu, bậc 0 là mức cuối (N = số mức − 1).
 */
final class BangTieuChi
{
    /** Mã tiêu chí "đạt yêu cầu đề": ở bậc 0 coi như lạc đề (quyết định 4). */
    public const DAT_DE = 'fulfillment';

    /**
     * Mỗi tiêu chí một mục chấm; tiêu chí per_point nhân ra theo từng ý của đề.
     *
     * @param  list<array<string, mixed>>  $tieuChi
     * @param  list<string>  $cacY
     * @return list<array{code: string, name: string, levels: list<array{band: string, points: float, desc: string}>}>
     */
    public static function cacMuc(array $tieuChi, array $cacY): array
    {
        $ra = [];

        foreach ($tieuChi as $c) {
            $muc = array_map(fn ($m) => [
                'band' => (string) ($m['band'] ?? ''), 'points' => (float) ($m['points'] ?? 0), 'desc' => (string) ($m['desc'] ?? ''),
            ], is_array($c['levels'] ?? null) ? array_values($c['levels']) : []);
            $ma = (string) ($c['code'] ?? '');

            if (($c['per_point'] ?? false) === true) {
                foreach ($cacY as $i => $y) {
                    $ra[] = ['code' => $ma.'_'.($i + 1), 'name' => mb_substr(trim($y), 0, 60), 'levels' => $muc];
                }

                continue;
            }

            $ra[] = ['code' => $ma, 'name' => (string) ($c['name'] ?? $ma), 'levels' => $muc];
        }

        return $ra;
    }

    /**
     * Dòng gửi AI (loại write): "mã | tên | tối đa N | N = mô tả mức cao nhất; …; 0 = mô tả mức thấp nhất".
     *
     * @param  list<array{code: string, name: string, levels: list<array{band: string, points: float, desc: string}>}>  $muc
     */
    public static function dongAi(array $muc): string
    {
        $sach = fn (string $s) => trim((string) preg_replace('/[|\r\n]+/u', ' ', $s));
        $dong = [];

        foreach ($muc as $m) {
            $n = count($m['levels']) - 1;
            $moTa = [];

            foreach ($m['levels'] as $i => $l) {
                $moTa[] = ($n - $i).' = '.$sach($l['desc'] !== '' ? $l['desc'] : $l['band']);
            }

            $dong[] = strtolower($m['code']).' | '.$sach($m['name']).' | tối đa '.$n.' | '.implode('; ', $moTa);
        }

        return implode("\n", $dong);
    }

    /**
     * Tính điểm từ bậc AI chọn.
     *
     * @param  array{multiplier?: int, max_points: int, zero_rule?: array<string, mixed>|null, rules?: array<string, mixed>|null}  $bang
     * @param  list<array{code: string, name: string, levels: list<array{band: string, points: float, desc: string}>}>  $muc
     * @param  array<string, int>  $bacAi  mã (viết thường) → bậc
     * @return array{criteria: list<array{code: string, name: string, band: string, score: float, max: float}>, total: float, max: int, zero: bool}
     */
    public static function tinh(array $bang, array $muc, array $bacAi, int $soTu): array
    {
        $he = max(1, (int) ($bang['multiplier'] ?? 1));
        $toiThieu = $bang['rules']['min_words'] ?? null;
        $ngan = is_int($toiThieu) && $soTu < $toiThieu;
        $ra = [];

        foreach ($muc as $m) {
            $ma = strtolower($m['code']);

            if (! array_key_exists($ma, $bacAi)) {
                throw new InvalidArgumentException("Thiếu điểm của tiêu chí {$m['code']}.");
            }

            $n = count($m['levels']) - 1;
            $bac = max(0, min($n, (int) $bacAi[$ma]));

            if ($ngan && $m['code'] === self::DAT_DE) {
                $bac = 0;
            }

            $l = $m['levels'][$n - $bac];
            $ra[] = [
                'code' => $m['code'], 'name' => $m['name'], 'band' => $l['band'], 'bac' => $bac,
                'score' => round($l['points'] * $he, 1), 'max' => round(($m['levels'][0]['points'] ?? 0) * $he, 1),
            ];
        }

        $zero = self::khongDiem($bang['zero_rule'] ?? null, $ra);
        $tong = $zero ? 0.0 : min((float) $bang['max_points'], round(array_sum(array_column($ra, 'score')), 1));

        return [
            'criteria' => array_map(fn (array $c) => ['code' => $c['code'], 'name' => $c['name'], 'band' => $c['band'], 'score' => $c['score'], 'max' => $c['max']], $ra),
            'total' => $tong, 'max' => (int) $bang['max_points'], 'zero' => $zero,
        ];
    }

    /**
     * Luật 0 điểm, bốn dạng của dữ liệu; off_topic theo quy ước tiêu chí fulfillment ở bậc 0.
     *
     * @param  array<string, mixed>|null  $z
     * @param  list<array{code: string, band: string, bac: int, score: float}>  $ra
     */
    private static function khongDiem(?array $z, array $ra): bool
    {
        if ($z === null || $z === [] || $ra === []) {
            return false;
        }

        $band = array_column($ra, 'band');

        if (isset($z['criterion_id'], $z['band'])) {
            foreach ($ra as $c) {
                if ($c['code'] === $z['criterion_id'] && $c['band'] === (string) $z['band']) {
                    return true;
                }
            }
        }

        if (isset($z['any_criterion_band']) && in_array((string) $z['any_criterion_band'], $band, true)) {
            return true;
        }

        if (isset($z['all_criteria_band']) && array_unique($band) === [(string) $z['all_criteria_band']]) {
            return true;
        }

        if (array_key_exists('all_criteria_points', $z) && (int) $z['all_criteria_points'] === 0 && array_sum(array_column($ra, 'score')) == 0) {
            return true;
        }

        if (($z['off_topic'] ?? false) === true) {
            foreach ($ra as $c) {
                if ($c['code'] === self::DAT_DE && $c['bac'] === 0) {
                    return true;
                }
            }
        }

        return false;
    }
}
