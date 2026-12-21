<?php

namespace App\Support\Goi;

/**
 * Giao diện L, đợt 17a: giá mỗi tháng, "Tiết kiệm n%" và các điều Premium thêm so với Free cho trang giá công khai.
 * Cùng cách tính với resources/js/app/lib/giaGoi.ts (màn Gói của app).
 */
final class GiaGoi
{
    /** @param  array{period_unit: string, period_count: int}  $g */
    public static function soThang(array $g): ?float
    {
        return match ($g['period_unit']) {
            'month' => (float) $g['period_count'],
            'year' => (float) $g['period_count'] * 12,
            'day' => $g['period_count'] / 30,
            default => null,
        };
    }

    /** Giá mỗi tháng làm tròn tới nghìn đồng; null với trọn đời. @param  array{price: int, period_unit: string, period_count: int}  $g */
    public static function giaThang(array $g): ?int
    {
        $th = self::soThang($g);

        return $th === null || $th <= 0 ? null : (int) (round($g['price'] / $th / 1000) * 1000);
    }

    /**
     * Phần trăm tiết kiệm so với giá mỗi tháng của kỳ ngắn nhất; null khi dưới 5% hay không so được.
     *
     * @param  array{code: string, price: int, period_unit: string, period_count: int}  $g
     * @param  list<array{code: string, price: int, period_unit: string, period_count: int}>  $ds
     */
    public static function tietKiem(array $g, array $ds): ?int
    {
        $coThang = array_values(array_filter($ds, fn ($x) => (self::soThang($x) ?? 0) > 0));
        $th = self::soThang($g);

        if (count($coThang) < 2 || $th === null || $th <= 0) {
            return null;
        }

        usort($coThang, fn ($a, $b) => self::soThang($a) <=> self::soThang($b));
        $ngan = $coThang[0];

        if ($ngan['code'] === $g['code']) {
            return null;
        }

        $pt = (int) round((1 - ($g['price'] / $th) / ($ngan['price'] / self::soThang($ngan))) * 100);

        return $pt >= 5 ? $pt : null;
    }

    /**
     * Tối đa năm điều Premium hơn Free (mục hai gói bằng nhau thì bỏ): loại và số cần để ghi chữ.
     *
     * @param  array<string, mixed>  $free
     * @param  array<string, mixed>  $prem
     * @return list<array<string, mixed>>
     */
    public static function namDieu(array $free, array $prem): array
    {
        $so = fn (array $q, string $k): int => is_numeric($q[$k] ?? null) ? (int) $q[$k] : 0;
        $cap = fn (array $q): int => is_array($q['levels'] ?? null) && $q['levels'] !== [] ? (int) max($q['levels']) : 0;
        $cheDo = fn (array $q): int => is_array($q['modes'] ?? null) ? count($q['modes']) : 0;
        $ds = [];

        if ($cap($prem) > $cap($free)) {
            $ds[] = ['loai' => 'noiDung', 'cap' => $cap($prem)];
        }
        if ($cheDo($prem) > $cheDo($free)) {
            $ds[] = ['loai' => 'modes', 'prem' => $cheDo($prem), 'free' => $cheDo($free)];
        }
        if (($prem['offline'] ?? false) === true && ($free['offline'] ?? false) !== true) {
            $ds[] = ['loai' => 'offline'];
        }
        $ba = ['custom_decks', 'dictation_links', 'exam_prep'];
        if (array_filter($ba, fn ($k) => $so($prem, $k) >= 0) === [] && array_filter($ba, fn ($k) => $so($free, $k) >= 0) !== []) {
            $ds[] = ['loai' => 'gioiHan', 'free' => array_map(fn ($k) => $so($free, $k), $ba)];
        }
        $ai = $so($prem, 'ai_daily');
        if ($ai !== $so($free, 'ai_daily') && ($ai < 0 || $ai > $so($free, 'ai_daily'))) {
            $ds[] = ['loai' => 'ai', 'prem' => $ai, 'free' => $so($free, 'ai_daily')];
        }

        return $ds;
    }
}
