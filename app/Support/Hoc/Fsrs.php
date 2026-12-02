<?php

namespace App\Support\Hoc;

use InvalidArgumentException;

/**
 * Lịch ôn FSRS-6 (G3 tuần 4). Chép đúng thứ tự phép tính của bản tham chiếu tools/hoc/sinh_ca_fsrs.py; app học tính y hệt
 * ở resources/js/app/lib/fsrs.ts và srs.ts (chamThe). tests/chung/fsrs.json là bảng ca thử chung của ba bên.
 *
 * - Không có bước học theo phút: chấm Quên thì ôn lại sau 10 phút như lịch 6 mức.
 * - Số ngày đã qua tính theo ngày lịch của người học; 0 ngày (cùng ngày) dùng công thức trong ngày.
 * - Giữ nhớ mong muốn cố định 0,9 nên khoảng ôn bằng S (làm tròn, 1 tới 365 ngày). S, D làm tròn 2 chữ số sau mỗi bước.
 * - Mức hiển thị (box) suy từ S: 1 ngày → 1, dưới 7 → 2, dưới 14 → 3, dưới 30 → 4, còn lại 5.
 * - Thẻ đã học theo 6 mức, chưa có S, D: S là khoảng ôn của mức, D là thẻ chấm Tốt rồi quên `lapses` lần (tối đa 8).
 */
final class Fsrs
{
    public const W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796,
        1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];

    public const S_MIN = 0.01;

    public const S_MAX = 9999.99;

    public const D_MIN = 1.0;

    public const D_MAX = 10.0;

    public const NGAY_TOI_DA = 365;

    public const QUEN_TOI_DA = 8;

    /** Làm tròn 2 chữ số, .5 lên (cùng phép tính ở TypeScript: Math.floor(x * 100 + 0.5) / 100). */
    public static function tron(float $x): float
    {
        return floor($x * 100 + 0.5) / 100;
    }

    private static function kepS(float $s): float
    {
        return min(self::S_MAX, max(self::S_MIN, self::tron($s)));
    }

    private static function kepD(float $d): float
    {
        return min(self::D_MAX, max(self::D_MIN, self::tron($d)));
    }

    private static function decay(): float
    {
        return -self::W[20];
    }

    private static function factor(): float
    {
        return 0.9 ** (1 / self::decay()) - 1;
    }

    public static function s0(int $g): float
    {
        return self::kepS(self::W[$g - 1]);
    }

    private static function d0Tho(int $g): float
    {
        return self::W[4] - exp(self::W[5] * ($g - 1)) + 1;
    }

    public static function d0(int $g): float
    {
        return self::kepD(self::d0Tho($g));
    }

    /** Xác suất còn nhớ sau $t ngày (t = S thì đúng 0,9). */
    public static function nho(int $t, float $s): float
    {
        return (1 + self::factor() * $t / $s) ** self::decay();
    }

    public static function dSau(float $d, int $g): float
    {
        $d2 = $d + (10 - $d) * (-self::W[6] * ($g - 3)) / 9;

        return self::kepD(self::W[7] * self::d0Tho(4) + (1 - self::W[7]) * $d2);
    }

    public static function sTrongNgay(float $s, int $g): float
    {
        $tang = exp(self::W[17] * ($g - 3 + self::W[18])) * $s ** -self::W[19];

        if ($g >= 2) {
            $tang = max($tang, 1.0);
        }

        return self::kepS($s * $tang);
    }

    public static function sNho(float $d, float $s, float $r, int $g): float
    {
        $heSo = ($g === 2 ? self::W[15] : 1.0) * ($g === 4 ? self::W[16] : 1.0);

        return self::kepS($s * (1 + exp(self::W[8]) * (11 - $d) * $s ** -self::W[9] * (exp((1 - $r) * self::W[10]) - 1) * $heSo));
    }

    public static function sQuen(float $d, float $s, float $r): float
    {
        $dai = self::W[11] * $d ** -self::W[12] * (($s + 1) ** self::W[13] - 1) * exp((1 - $r) * self::W[14]);
        $ngan = $s / exp(self::W[17] * self::W[18]);

        return self::kepS(min($dai, $ngan));
    }

    /** Khoảng ôn (ngày) giữ nhớ 0,9: bằng S, làm tròn, từ 1 tới 365. */
    public static function khoangNgay(float $s): int
    {
        return (int) min(self::NGAY_TOI_DA, max(1, floor($s + 0.5)));
    }

    /** Mức hiển thị 1–5 suy từ S. */
    public static function muc(float $s): int
    {
        $n = self::khoangNgay($s);

        return match (true) {
            $n <= 1 => 1,
            $n < 7 => 2,
            $n < 14 => 3,
            $n < 30 => 4,
            default => 5,
        };
    }

    /**
     * Thẻ đã học theo lịch 6 mức, chưa có S, D.
     *
     * @return array{0: float, 1: float}
     */
    public static function tuMuc(int $box, int $lapses): array
    {
        if ($box < 1 || $box > LapLich::MUC_TOI_DA) {
            throw new InvalidArgumentException("Mức không hợp lệ: {$box}");
        }

        $d = self::d0(3);

        for ($i = 0; $i < min($lapses, self::QUEN_TOI_DA); $i++) {
            $d = self::dSau($d, 1);
        }

        return [(float) LapLich::NGAY_THEO_MUC[$box], $d];
    }

    /**
     * Một lượt chấm: S, D mới. $s null là thẻ mới; $t là số ngày lịch đã qua; $cham 0 Quên … 3 Dễ.
     *
     * @return array{0: float, 1: float}
     */
    public static function buoc(?float $s, ?float $d, int $t, int $cham): array
    {
        if ($cham < LapLich::QUEN || $cham > LapLich::DE) {
            throw new InvalidArgumentException("Cách chấm không hợp lệ: {$cham}");
        }

        $g = $cham + 1;

        if ($s === null || $d === null) {
            return [self::s0($g), self::d0($g)];
        }

        $s2 = match (true) {
            $t < 1 => self::sTrongNgay($s, $g),
            $g === 1 => self::sQuen($d, $s, self::nho($t, $s)),
            default => self::sNho($d, $s, self::nho($t, $s), $g),
        };

        return [$s2, self::dSau($d, $g)];
    }

    /** Số ngày lịch (theo múi giờ người học) từ $truoc tới $luc; chưa có lượt trước thì 0. */
    public static function ngayDaQua(?int $truoc, int $luc, string $tz): int
    {
        if ($truoc === null) {
            return 0;
        }

        return max(0, (int) round((LapLich::dauNgay($luc, $tz) - LapLich::dauNgay($truoc, $tz)) / 86400));
    }

    /**
     * Giá trị đọc từ hai cột stability, difficulty: một trong hai null thì cả hai null; còn lại làm tròn và kẹp như khi tính.
     *
     * @return array{0: float|null, 1: float|null}
     */
    public static function doc(mixed $s, mixed $d): array
    {
        if ($s === null || $d === null || ! is_numeric($s) || ! is_numeric($d)) {
            return [null, null];
        }

        return [self::kepS((float) $s), self::kepD((float) $d)];
    }

    /**
     * Chấm một thẻ lúc $luc (Unix) ở múi giờ $tz. $tt: box, stability, difficulty (null là chưa có), lapses, last_seen_at.
     *
     * @param  array{box: int, stability: float|null, difficulty: float|null, lapses: int, last_seen_at: int|null}  $tt
     * @return array{muc: int, han: int, quen: bool, so_ngay: int|null, stability: float, difficulty: float}
     */
    public static function cham(array $tt, int $cham, int $luc, string $tz): array
    {
        $box = $tt['box'];

        if ($box < 0 || $box > LapLich::MUC_TOI_DA) {
            throw new InvalidArgumentException("Mức không hợp lệ: {$box}");
        }

        [$s, $d] = [$tt['stability'], $tt['difficulty']];

        if ($box === 0) {
            $s = $d = null;
        } elseif ($s === null || $d === null) {
            [$s, $d] = self::tuMuc($box, $tt['lapses']);
        }

        $t = $box > 0 ? self::ngayDaQua($tt['last_seen_at'], $luc, $tz) : 0;
        [$s2, $d2] = self::buoc($s, $d, $t, $cham);
        $n = self::khoangNgay($s2);
        $han = $cham === LapLich::QUEN ? $luc + LapLich::HOC_LAI_GIAY : LapLich::dauNgay(LapLich::dauNgay($luc, $tz) + $n * 86400 + 43200, $tz);

        return [
            'muc' => self::muc($s2),
            'han' => $han,
            'quen' => $cham === LapLich::QUEN && $box >= 1,
            'so_ngay' => $cham === LapLich::QUEN ? null : $n,
            'stability' => $s2,
            'difficulty' => $d2,
        ];
    }
}
