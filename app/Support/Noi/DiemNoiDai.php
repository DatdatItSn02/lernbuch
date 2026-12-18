<?php

namespace App\Support\Noi;

use InvalidArgumentException;

/**
 * Điểm bài nói dài (Đức–Anh đợt 6, quyết định 4, 5): AI cho mỗi tiêu chí 0 đến 10, máy chủ quy ra điểm của tiêu chí
 * (round(score × max / 10)); bản chép cắt ở CAT ký tự tại khoảng trắng gần nhất.
 */
final class DiemNoiDai
{
    public const CAT = 3000;

    public const AI_TOI_DA = 10;

    /**
     * @param  list<array{code: string, name: string, max: int, desc?: string}>  $tieuChi
     * @param  array<string, array{score: int, comment: string}>  $diemAi  theo mã (chữ thường)
     * @return array{criteria: list<array{code: string, name: string, max: int, score: int, comment: string}>, total: int}
     */
    public static function tinh(array $tieuChi, array $diemAi): array
    {
        $ra = [];

        foreach ($tieuChi as $c) {
            $ai = $diemAi[strtolower($c['code'])] ?? throw new InvalidArgumentException("AI thiếu tiêu chí {$c['code']}");
            $bac = max(0, min(self::AI_TOI_DA, (int) $ai['score']));
            $ra[] = ['code' => $c['code'], 'name' => $c['name'], 'max' => (int) $c['max'], 'score' => (int) round($bac * (int) $c['max'] / self::AI_TOI_DA),
                'comment' => (string) $ai['comment']];
        }

        return ['criteria' => $ra, 'total' => array_sum(array_column($ra, 'score'))];
    }

    /** @return array{0: string, 1: bool} bản chép (đã cắt) và có bị cắt không */
    public static function cat(string $chep): array
    {
        if (mb_strlen($chep) <= self::CAT) {
            return [$chep, false];
        }

        $dau = mb_substr($chep, 0, self::CAT);
        $vt = mb_strrpos($dau, ' ');

        return [rtrim($vt !== false && $vt > self::CAT / 2 ? mb_substr($dau, 0, $vt) : $dau), true];
    }
}
