<?php

namespace App\Support\Nghe;

/**
 * Tách câu cho phụ đề bị cắt ngang (G5 tuần 4). Bản PHP của tools/nghe/tach_cau.py: hai bản phải cùng qua
 * tools/nghe/tach_cau_mau.json, sửa một bên thì sửa bên kia. Mô tả thuật toán: docs/tach-cau-phu-de.md.
 *
 * Vào: các mảnh {start_ms, end_ms|null, text} theo thứ tự thời gian. Ra: các câu {start_ms, end_ms, text}.
 * Chỉ dùng số nguyên (intdiv) và độ dài tính theo ký tự Unicode (mb_strlen) để ra đúng như bản Python.
 */
final class TachCau
{
    public const NGHI_MS = 1200;

    public const MS_MOI_KY_TU = 200;

    public const DAI_TOI_DA = 180;

    public const DAI_KHONG_DAU = 100;

    public const MS_TOI_DA = 15000;

    public const NGAN_KY_TU = 12;

    public const NGAN_MS = 1000;

    public const DEM_CUOI_MS = 600;

    public const TI_LE_DAU = 60;

    private const KET = '[.!?…]+';

    private const DONG = '["\'“”’»«)\]]*';

    private const VIET_TAT = ['z', 'b', 'z.b', 'usw', 'bzw', 'vgl', 'nr', 'ca', 'd.h', 'd', 'h', 's', 'hr', 'fr', 'u.a', 'u', 'a',
        'etc', 'dr', 'prof', 'sog', 'mr', 'mrs', 'ms', 'vs', 'e.g', 'i.e', 'st', 'inkl', 'ggf', 'evtl', 'str', 'tel'];

    private const LIEN_TU = ['and', 'but', 'or', 'so', 'because', 'that', 'which', 'when', 'if',
        'und', 'aber', 'oder', 'denn', 'weil', 'dass', 'wenn', 'als', 'ob', 'sondern', 'damit', 'obwohl'];

    /**
     * @param  list<array{start_ms: int, end_ms?: int|null, text: string}>  $manh
     * @return list<array{start_ms: int, end_ms: int, text: string}>
     */
    public static function tach(array $manh, string $ngonNgu = ''): array
    {
        $tu = self::thanhTu($manh);

        if ($tu === []) {
            return [];
        }

        $coDau = self::coDauCau($tu);
        $daiMax = $coDau ? self::DAI_TOI_DA : self::DAI_KHONG_DAU;
        $cau = [];
        $hien = [];
        $n = count($tu);

        foreach ($tu as $i => $x) {
            if ($hien !== [] && ($x[3] || $x[1] - $hien[count($hien) - 1][2] >= ($coDau ? self::NGHI_MS * 3 : self::NGHI_MS))) {
                $cau[] = $hien;
                $hien = [];
            }

            $hien[] = $x;

            if ($coDau && self::hetCau($x[0], $i + 1 < $n ? $tu[$i + 1][0] : '', $ngonNgu)) {
                $cau[] = $hien;
                $hien = [];
            }
        }

        if ($hien !== []) {
            $cau[] = $hien;
        }

        $chia = [];

        foreach ($cau as $c) {
            foreach (self::chiaDai($c, $daiMax) as $p) {
                $chia[] = $p;
            }
        }

        $cau = self::gopNgan($chia, $daiMax);
        $ra = [];

        foreach ($cau as $i => $c) {
            $het = $c[count($c) - 1][2] + self::DEM_CUOI_MS;

            if (isset($cau[$i + 1])) {
                $het = min($het, $cau[$i + 1][0][1]);
            }

            $ra[] = ['start_ms' => $c[0][1], 'end_ms' => max($het, $c[0][1]), 'text' => implode(' ', array_column($c, 0))];
        }

        return $ra;
    }

    /** Như LoiThoai::sach nhưng giữ dấu >> (đổi người nói) để làm mốc ngắt. */
    public static function sach(string $chu): string
    {
        $chu = (string) preg_replace('/<[^>]*>/u', '', $chu);
        $chu = (string) preg_replace('/\[[^\]]*\]|♪+/u', ' ', $chu);
        $chu = (string) preg_replace('/\s+/u', ' ', $chu);

        return trim((string) preg_replace('/\s+([,.!?;:…])/u', '$1', $chu));
    }

    public static function hetCau(string $chu, string $sau, string $ngonNgu): bool
    {
        if (preg_match('/('.self::KET.')'.self::DONG.'$/u', $chu, $m) !== 1) {
            return false;
        }

        if ($m[1] !== '.') {
            return true;
        }

        $bo = (string) preg_replace('/'.self::DONG.'$/u', '', $chu);
        $than = mb_strtolower((string) preg_replace('/^[("\'„“«]+/u', '', mb_substr($bo, 0, mb_strlen($bo) - 1)), 'UTF-8');

        if (in_array($than, self::VIET_TAT, true)) {
            return false;
        }

        // "am 3. Mai", "im 19. Jahrhundert"
        if ($ngonNgu === 'de' && preg_match('/^\d{1,2}$/u', $than) === 1 && $sau !== '') {
            return false;
        }

        // "ca. drei", "usw. und"
        return ! ($sau !== '' && preg_match('/^\p{Ll}/u', $sau) === 1);
    }

    /**
     * Mỗi từ: [chữ, bắt đầu, kết thúc, đổi người nói]. Giờ của từ chia theo số ký tự trong mảnh.
     *
     * @param  list<array{start_ms: int, end_ms?: int|null, text: string}>  $manh
     * @return list<array{0: string, 1: int, 2: int, 3: bool}>
     */
    private static function thanhTu(array $manh): array
    {
        $tu = [];
        $truoc = 0;
        $n = count($manh);

        foreach ($manh as $i => $m) {
            $dau = $truoc = max((int) $m['start_ms'], $truoc);
            $sau = $i + 1 < $n ? max((int) $manh[$i + 1]['start_ms'], $dau) : null;
            $het = $m['end_ms'] ?? null;
            $het = $het !== null ? (int) $het : ($sau ?? $dau + 4000);

            if ($sau !== null && $sau > $dau) {
                $het = min($het, $sau);
            }

            $het = max($het, $dau + 1);
            $cac = array_values(array_filter(explode(' ', self::sach((string) $m['text'])), fn (string $x) => $x !== ''));
            $chu = [];
            $doi = false;

            foreach ($cac as $k => $x) {
                if (str_starts_with($x, '>>')) {
                    $doi = true;
                    $x = ltrim($x, '>');
                } elseif (in_array($x, ['-', '–', '—'], true) && ($k === 0 || preg_match('/'.self::KET.self::DONG.'$/u', $cac[$k - 1]) === 1)) {
                    $doi = true;
                    $x = '';
                }

                if ($x !== '') {
                    $chu[] = [$x, $doi];
                    $doi = false;
                }
            }

            $tong = array_sum(array_map(fn (array $c) => mb_strlen($c[0]) + 1, $chu));

            if ($tong === 0) {
                continue;
            }

            // Nói xong sớm thì phần sau của mảnh là khoảng lặng
            $noi = min($het - $dau, $tong * self::MS_MOI_KY_TU);
            $da = 0;

            foreach ($chu as [$x, $d]) {
                $a = $dau + intdiv($noi * $da, $tong);
                $da += mb_strlen($x) + 1;
                $tu[] = [$x, $a, $dau + intdiv($noi * $da, $tong), $d];
            }
        }

        return $tu;
    }

    /** @param list<array{0: string, 1: int, 2: int, 3: bool}> $tu */
    private static function coDauCau(array $tu): bool
    {
        $dem = count(array_filter($tu, fn (array $x) => preg_match('/'.self::KET.self::DONG.'$/u', $x[0]) === 1));

        return $dem * self::TI_LE_DAU >= count($tu);
    }

    /** @param list<array{0: string, 1: int, 2: int, 3: bool}> $c */
    private static function dai(array $c): int
    {
        return array_sum(array_map(fn (array $x) => mb_strlen($x[0]) + 1, $c)) - 1;
    }

    /**
     * Câu quá dài: tách gần giữa nhất, ưu tiên sau dấu phẩy, chỗ có khoảng lặng, trước liên từ.
     *
     * @param  list<array{0: string, 1: int, 2: int, 3: bool}>  $c
     * @return list<list<array{0: string, 1: int, 2: int, 3: bool}>>
     */
    private static function chiaDai(array $c, int $daiMax): array
    {
        $n = count($c);

        if ((self::dai($c) <= $daiMax && $c[$n - 1][2] - $c[0][1] <= self::MS_TOI_DA) || $n < 6) {
            return [$c];
        }

        $giua = intdiv(self::dai($c), 2);
        $tot = null;
        $d = 0;

        for ($i = 0; $i < $n - 1; $i++) {
            $d += mb_strlen($c[$i][0]) + 1;

            if ($i < 2 || $i > $n - 4) {
                continue;
            }

            $diem = abs($d - $giua);

            if (preg_match('/[,;:—–]$/u', $c[$i][0]) === 1) {
                $diem -= 60;
            } elseif ($c[$i + 1][1] - $c[$i][2] >= 300) {
                $diem -= 40;
            } elseif (in_array(mb_strtolower($c[$i + 1][0], 'UTF-8'), self::LIEN_TU, true)) {
                $diem -= 30;
            }

            if ($tot === null || $diem < $tot[0]) {
                $tot = [$diem, $i + 1];
            }
        }

        $k = $tot === null ? intdiv($n, 2) : $tot[1];

        return [...self::chiaDai(array_slice($c, 0, $k), $daiMax), ...self::chiaDai(array_slice($c, $k), $daiMax)];
    }

    /**
     * Mảnh quá ngắn ("Ja.", "oder?", "Oh,") gộp vào câu bên cạnh: ưu tiên câu dang dở, rồi câu cùng người nói.
     *
     * @param  list<list<array{0: string, 1: int, 2: int, 3: bool}>>  $cau
     * @return list<list<array{0: string, 1: int, 2: int, 3: bool}>>
     */
    private static function gopNgan(array $cau, int $daiMax): array
    {
        $ngan = fn (array $c): bool => self::dai($c) < self::NGAN_KY_TU || $c[count($c) - 1][2] - $c[0][1] < self::NGAN_MS;
        $doDang = fn (array $c): bool => preg_match('/'.self::KET.self::DONG.'$/u', $c[count($c) - 1][0]) !== 1;
        $gan = fn (array $a, array $b): bool => $b[0][1] - $a[count($a) - 1][2] < self::NGHI_MS && self::dai($a) + self::dai($b) + 1 <= $daiMax;
        $ra = [];
        $n = count($cau);

        for ($i = 0; $i < $n; $i++) {
            $c = $cau[$i];
            $sau = $cau[$i + 1] ?? null;
            $cuoi = count($ra) - 1;
            $lui = $ra !== [] && $gan($ra[$cuoi], $c);
            $toi = $sau !== null && $gan($c, $sau);

            if (! $ngan($c) || ! ($lui || $toi)) {
                $ra[] = $c;
            } elseif ($lui && $doDang($ra[$cuoi])) {
                $ra[$cuoi] = [...$ra[$cuoi], ...$c];
            } elseif ($toi && ($doDang($c) || ! $sau[0][3])) {
                $cau[$i + 1] = [...$c, ...$sau];
            } elseif ($lui) {
                $ra[$cuoi] = [...$ra[$cuoi], ...$c];
            } else {
                $cau[$i + 1] = [...$c, ...(array) $sau];
            }
        }

        return $ra;
    }
}
