<?php

namespace App\Support\Noi;

/**
 * Luật đạt của câu đọc theo (Đức–Anh đợt 6, quyết định 1): khớp × 2 > tổng, tổng là số từ của câu mẫu. Đúng một nửa là chưa
 * đạt. Trình duyệt: từ có heard. Azure: tổng bỏ từ nói thừa (inserted), khớp là từ không lỗi.
 */
final class DiemDocTheo
{
    /**
     * @param  list<array<string, mixed>>  $tu  trình duyệt: [{word, heard}]; Azure: [{word, score, error}]
     * @return array{matched: int, total: int, passed: bool, percent: int}
     */
    public static function tu(array $tu, string $nha): array
    {
        if ($nha === 'azure') {
            $tinh = array_values(array_filter($tu, fn (array $t) => ($t['error'] ?? 'none') !== 'inserted'));
            $khop = count(array_filter($tinh, fn (array $t) => ($t['error'] ?? 'none') === 'none'));
        } else {
            $tinh = $tu;
            $khop = count(array_filter($tu, fn (array $t) => ($t['heard'] ?? false) === true));
        }

        $tong = count($tinh);

        return ['matched' => $khop, 'total' => $tong, 'passed' => $tong > 0 && $khop * 2 > $tong, 'percent' => $tong > 0 ? (int) floor($khop * 100 / $tong) : 0];
    }
}
