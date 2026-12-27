<?php

namespace App\Support\Goi;

use App\Support\TrangChu;

/**
 * Trang giá công khai: giá mỗi tháng, "Tiết kiệm n%", kỳ chọn sẵn và các điều ghi trên thẻ của mỗi gói. Ba phép tính đầu cùng cách
 * với resources/js/app/lib/giaGoi.ts (màn Gói của app).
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
     * Kỳ chọn sẵn trên trang giá, cùng luật với kyMacDinh của giaGoi.ts: ba kỳ trở lên thì kỳ có giá mỗi tháng thấp thứ hai, hai kỳ thì
     * kỳ rẻ hơn mỗi tháng, một kỳ (hay chỉ có trọn đời) thì kỳ đầu; null khi chưa bán.
     *
     * @param  list<array{code: string, price: int, period_unit: string, period_count: int}>  $ds
     */
    public static function kyMacDinh(array $ds): ?string
    {
        $xep = array_values(array_filter($ds, fn (array $g) => (self::soThang($g) ?? 0) > 0));
        usort($xep, fn (array $a, array $b) => $a['price'] / self::soThang($a) <=> $b['price'] / self::soThang($b));

        return $xep === [] ? ($ds[0]['code'] ?? null) : $xep[count($xep) >= 3 ? 1 : 0]['code'];
    }

    /**
     * Các cấp một gói mở, thành chữ: [1] là "A1", [1, 2, 3, 4] là "A1 đến B2" ($den là chữ nối của tiếng giao diện), các cấp không
     * liền nhau thì kể từng cấp; không cấp nào thì rỗng. Cùng luật với khoangCap của lib/goi.ts.
     *
     * @param  list<int>  $cac
     */
    public static function khoangCap(array $cac, string $den): string
    {
        $cac = array_values(array_unique(array_filter($cac, fn (int $c) => TrangChu::tenCap($c) !== '')));
        sort($cac);

        if (count($cac) < 2 || count($cac) - 1 !== $cac[count($cac) - 1] - $cac[0]) {
            return implode(', ', array_map(TrangChu::tenCap(...), $cac));
        }

        return TrangChu::tenCap($cac[0]).' '.$den.' '.TrangChu::tenCap($cac[count($cac) - 1]);
    }

    /**
     * Các điều hiện trên thẻ của một gói ở trang giá, hai gói cùng thứ tự: nội dung, hỏi AI, đề thi thử, bộ thẻ tự tạo, học khi mất
     * mạng. Mỗi điều là [mã, số]; số âm là không giới hạn; mục gói không có (0) thì bỏ.
     *
     * @param  array<string, mixed>  $quyen
     * @return list<array{0: string, 1: int}>
     */
    public static function cacDieu(array $quyen, bool $premium): array
    {
        $so = fn (string $k): int => is_numeric($quyen[$k] ?? null) ? (int) $quyen[$k] : 0;
        $cap = is_array($quyen['levels'] ?? null) && $quyen['levels'] !== [] ? (int) max($quyen['levels']) : 0;
        $ds = [$premium ? ['noiDung', $cap ?: 6] : ['noiDungFree', 0]];

        foreach (['ai' => 'ai_daily', 'de' => 'exam_prep', 'boThe' => 'custom_decks'] as $ma => $khoa) {
            if ($so($khoa) !== 0) {
                $ds[] = [$ma, $so($khoa)];
            }
        }

        if (($quyen['offline'] ?? false) === true) {
            $ds[] = ['offline', 0];
        }

        return $ds;
    }
}
