<?php

namespace App\Support\De;

/**
 * Quy đổi điểm đề luyện theo chứng chỉ (Đức–Anh đợt 8, docs/viec-de-en-dot-8.md quyết định 2): điểm thô nhân hệ số, làm tròn,
 * không vượt thang; có ngưỡng thì đạt khi quy đổi ≥ ngưỡng, không có ngưỡng thì không kết luận (passed null).
 */
final class QuyDoiDiem
{
    /**
     * @param  array<string, mixed>|null  $scoring  {raw_max, scaled_max, factor, pass_points}
     * @return array{raw: int, raw_max: int, scaled: int, scaled_max: int, pass_points: int|null, passed: bool|null}|null
     */
    public static function tinh(?array $scoring, int $diem): ?array
    {
        if ($scoring === null || ! is_numeric($scoring['raw_max'] ?? null)) {
            return null;
        }

        $rawMax = (int) $scoring['raw_max'];
        $heSo = is_numeric($scoring['factor'] ?? null) ? (float) $scoring['factor'] : 1.0;
        $thang = is_numeric($scoring['scaled_max'] ?? null) ? (int) $scoring['scaled_max'] : (int) round($rawMax * $heSo);
        $nguong = is_numeric($scoring['pass_points'] ?? null) ? (int) $scoring['pass_points'] : null;
        $quyDoi = max(0, min($thang, (int) round($diem * $heSo)));

        return ['raw' => $diem, 'raw_max' => $rawMax, 'scaled' => $quyDoi, 'scaled_max' => $thang, 'pass_points' => $nguong,
            'passed' => $nguong === null ? null : $quyDoi >= $nguong];
    }
}
