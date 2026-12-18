<?php

namespace App\Support\Noi;

use InvalidArgumentException;

/**
 * Tự chấm bộ đề nói theo bảng điểm kỳ thi (Đức–Anh đợt 8, docs/viec-de-en-dot-8.md quyết định 5, mục 4.1). Tiêu chí:
 * [{code, part (số hoặc null là cả bài), name, levels: [{band, points}]}]; bậc 0 là mức cao nhất. Lớp thuần.
 */
final class TuChamNoi
{
    /**
     * Nhóm theo phần, phần tăng dần, nhóm "cả bài" (part null) cuối.
     *
     * @param  list<array<string, mixed>>  $criteria
     * @return list<array{part: int|null, criteria: list<array<string, mixed>>}>
     */
    public static function nhom(array $criteria): array
    {
        $theo = [];

        foreach ($criteria as $c) {
            $theo[$c['part'] === null ? 'all' : (int) $c['part']][] = $c;
        }

        $so = array_filter(array_keys($theo), 'is_int');
        sort($so);
        $ra = array_map(fn (int $p) => ['part' => $p, 'criteria' => $theo[$p]], $so);

        if (isset($theo['all'])) {
            $ra[] = ['part' => null, 'criteria' => $theo['all']];
        }

        return $ra;
    }

    /**
     * Điểm một nhóm. Thiếu, thừa mã hay bậc ngoài khoảng thì lỗi.
     *
     * @param  list<array<string, mixed>>  $criteria
     * @param  array<string, mixed>  $ratings
     * @return array{rating: array<string, int>, score: float}
     */
    public static function tinh(array $criteria, ?int $part, array $ratings): array
    {
        $cua = array_values(array_filter($criteria, fn (array $c) => ($c['part'] === null ? null : (int) $c['part']) === $part));

        if ($cua === []) {
            throw new InvalidArgumentException('Nhóm không có tiêu chí.');
        }

        $ma = array_column($cua, 'code');

        if (array_diff(array_keys($ratings), $ma) !== [] || array_diff($ma, array_keys($ratings)) !== []) {
            throw new InvalidArgumentException('Thiếu hoặc thừa tiêu chí.');
        }

        $rating = [];
        $diem = 0.0;

        foreach ($cua as $c) {
            $bac = $ratings[$c['code']];

            if (! is_int($bac) || $bac < 0 || $bac >= count($c['levels'])) {
                throw new InvalidArgumentException("Bậc của {$c['code']} sai.");
            }

            $rating[$c['code']] = $bac;
            $diem += (float) $c['levels'][$bac]['points'];
        }

        return ['rating' => $rating, 'score' => round($diem, 1)];
    }

    /**
     * Tổng tự chấm của một bộ. $diemNhom: khoá p<n> hoặc all → điểm.
     *
     * @param  list<array<string, mixed>>  $criteria
     * @param  array<string, float>  $diemNhom
     * @return array{raw: float, raw_max: int, scaled: float, scaled_max: int, rated: int, groups: int, complete: bool}
     */
    public static function tong(array $criteria, int $rawMax, int $scaledMax, array $diemNhom): array
    {
        $nhom = self::nhom($criteria);
        $tho = 0.0;
        $daCham = 0;

        foreach ($nhom as $n) {
            $khoa = $n['part'] === null ? 'all' : 'p'.$n['part'];

            if (isset($diemNhom[$khoa])) {
                $tho += $diemNhom[$khoa];
                $daCham++;
            }
        }

        return ['raw' => round($tho, 1), 'raw_max' => $rawMax, 'scaled' => $rawMax > 0 ? round($tho * $scaledMax / $rawMax, 1) : 0.0,
            'scaled_max' => $scaledMax, 'rated' => $daCham, 'groups' => count($nhom), 'complete' => $daCham === count($nhom) && $nhom !== []];
    }
}
