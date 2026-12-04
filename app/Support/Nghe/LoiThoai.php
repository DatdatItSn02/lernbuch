<?php

namespace App\Support\Nghe;

use Illuminate\Validation\ValidationException;
use Normalizer;

/**
 * Lời thoại của bài nghe (G5 tuần 3) thành từng câu. Nhận SRT, WebVTT, lời thoại chép từ YouTube (mốc phút:giây) và chữ thường.
 *
 * - SRT, WebVTT, YouTube dạng mốc đứng riêng một dòng: các mảnh liền nhau được gộp tới khi gặp dấu hết câu, hoặc đủ 10 giây,
 *   hoặc đủ 160 ký tự.
 * - YouTube dạng mốc và chữ cùng một dòng ("0:05 Guten Tag."): mỗi dòng là một câu, không gộp. Đây cũng là dạng xuat() dựng
 *   lại để sửa, nên doc(xuat(x)) ra lại đúng các câu của x.
 * - Chữ thường: tách câu sau . ! ? … khi theo sau là chữ hoa, và ở mỗi dòng; không có mốc.
 */
final class LoiThoai
{
    public const LOI_THOAI_TOI_DA = 30000;

    public const CAU_TOI_DA = 300;

    public const CAU_DAI_TOI_DA = 400;

    public const GOP_MS = 10000;

    public const GOP_KY_TU = 160;

    private const MOC = '(?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3}';

    private const MOC_YT = '(?:\d{1,2}:)?\d{1,2}:\d{2}';

    /** Chữ viết tắt hay gặp ở cuối một mảnh (như lib/nguPhap.ts): không tách câu ở đó. */
    private const VIET_TAT = '/(?:^|\s)(?:z\.\s?B|usw|bzw|vgl|Nr|ca|d\.\s?h|S|Hr|Fr|u\.\s?a|etc|Dr|Prof|sog)\.$/u';

    /**
     * @return array{timed: bool, cau: list<array{start_ms: int|null, end_ms: int|null, text: string}>}
     */
    public static function doc(string $van): array
    {
        $van = self::chuan($van);

        if (mb_strlen($van) > self::LOI_THOAI_TOI_DA) {
            self::loi('nghe_loi_thoai_dai');
        }

        $dong = explode("\n", $van);

        if (preg_grep('/^\s*'.self::MOC.'\s*-->\s*'.self::MOC.'/', $dong) !== []) {
            [$manh, $gop] = [self::docCue($dong), true];
        } elseif (preg_grep('/^\s*'.self::MOC_YT.'(\s|$)/', $dong) !== []) {
            [$manh, $gop] = self::docYouTube($dong);
        } else {
            return self::ketQua(false, self::docChu($dong));
        }

        $manh = array_values(array_filter(array_map(fn (array $m) => ['text' => self::sach($m['text'])] + $m, $manh), fn (array $m) => $m['text'] !== ''));

        return self::ketQua(true, $gop ? self::gop($manh) : $manh);
    }

    /**
     * Chữ để sửa: có mốc thì mỗi câu một dòng "m:ss chữ" (từ một giờ thì h:mm:ss), không mốc thì mỗi câu một dòng.
     *
     * @param  iterable<array{start_ms?: int|null, text: string}|object>  $cau
     */
    public static function xuat(iterable $cau, bool $timed): string
    {
        $ra = [];

        foreach ($cau as $c) {
            $c = (array) $c;
            $chu = (string) $c['text'];
            $ra[] = $timed && $c['start_ms'] !== null ? self::moc((int) $c['start_ms']).' '.$chu : $chu;
        }

        return implode("\n", $ra);
    }

    public static function moc(int $ms): string
    {
        $giay = intdiv($ms, 1000);
        $gio = intdiv($giay, 3600);
        $phut = intdiv($giay % 3600, 60);
        $s = $giay % 60;

        return $gio > 0 ? sprintf('%d:%02d:%02d', $gio, $phut, $s) : sprintf('%d:%02d', $phut, $s);
    }

    // ---------------------------------------------------------------- đọc

    private static function chuan(string $van): string
    {
        $nfc = class_exists(Normalizer::class) ? Normalizer::normalize($van, Normalizer::FORM_C) : $van;
        $van = str_replace(["\r\n", "\r", "\t"], ["\n", "\n", ' '], $nfc === false ? $van : $nfc);

        return (string) preg_replace('/(?!\n)\p{Cc}|\p{Cf}/u', '', $van);
    }

    /** "01:02:03,450" hay "02:03.450" hay "2:03" → mili giây. */
    private static function ms(string $moc): int
    {
        $phan = preg_split('/[.,]/', $moc, 2);
        $so = array_map('intval', explode(':', $phan[0]));
        $giay = array_reduce($so, fn (int $t, int $x) => $t * 60 + $x, 0);
        $le = isset($phan[1]) ? (int) str_pad(substr($phan[1], 0, 3), 3, '0') : 0;

        return $giay * 1000 + $le;
    }

    /**
     * @param  list<string>  $dong
     * @return list<array{start_ms: int|null, end_ms: int|null, text: string}>
     */
    private static function docCue(array $dong): array
    {
        $manh = [];
        $dang = null;
        $truoc = -1;

        foreach ($dong as $i => $d) {
            if (preg_match('/^\s*('.self::MOC.')\s*-->\s*('.self::MOC.')/', $d, $m) === 1) {
                // Mốc lùi: bỏ dòng mốc, chữ sau nó nối vào câu trước
                if (self::ms($m[1]) < $truoc) {
                    if ($dang === null && $manh !== []) {
                        $dang = array_pop($manh);
                    }

                    continue;
                }

                if ($dang !== null) {
                    $manh[] = $dang;
                }

                $truoc = self::ms($m[1]);
                $dang = ['start_ms' => $truoc, 'end_ms' => max($truoc, self::ms($m[2])), 'text' => ''];

                continue;
            }

            $d = trim($d);

            // Dòng trống kết thúc một đoạn; số thứ tự của SRT (dòng chỉ có số, ngay trước dòng mốc) bỏ qua
            if ($d === '' || (ctype_digit($d) && preg_match('/^\s*'.self::MOC.'\s*-->/', $dong[$i + 1] ?? '') === 1)) {
                if ($d === '' && $dang !== null) {
                    $manh[] = $dang;
                    $dang = null;
                }

                continue;
            }

            // Chữ ngoài một đoạn (sau mốc lùi, dòng mốc sai dạng): nối vào đoạn trước
            if ($dang === null && $manh !== []) {
                $dang = array_pop($manh);
            }

            if ($dang !== null) {
                $dang['text'] = trim($dang['text'].' '.$d);
            }
        }

        if ($dang !== null) {
            $manh[] = $dang;
        }

        return $manh;
    }

    /**
     * @param  list<string>  $dong
     * @return array{0: list<array{start_ms: int|null, end_ms: int|null, text: string}>, 1: bool}  mảnh, có gộp không
     */
    private static function docYouTube(array $dong): array
    {
        $manh = [];
        $mocRieng = false;
        $truoc = -1;

        foreach ($dong as $d) {
            $d = trim($d);

            if ($d === '') {
                continue;
            }

            if (preg_match('/^('.self::MOC_YT.')(?:\s+(\S.*))?$/u', $d, $m) === 1 && self::ms($m[1]) >= $truoc) {
                $truoc = self::ms($m[1]);
                $manh[] = ['start_ms' => $truoc, 'end_ms' => null, 'text' => $m[2] ?? ''];
                $mocRieng = $mocRieng || ! isset($m[2]);

                continue;
            }

            if ($manh === []) {
                $manh[] = ['start_ms' => 0, 'end_ms' => null, 'text' => ''];
            }

            $cuoi = count($manh) - 1;
            $manh[$cuoi]['text'] = trim($manh[$cuoi]['text'].' '.$d);
        }

        for ($i = 0; $i < count($manh) - 1; $i++) {
            $manh[$i]['end_ms'] = $manh[$i + 1]['start_ms'];
        }

        return [$manh, $mocRieng];
    }

    /**
     * @param  list<string>  $dong
     * @return list<array{start_ms: null, end_ms: null, text: string}>
     */
    private static function docChu(array $dong): array
    {
        $ra = [];

        foreach ($dong as $d) {
            $noi = '';

            foreach (preg_split('/(?<=[.!?…])\s+(?=\p{Lu}|[„"»])/u', self::sach($d)) ?: [] as $cau) {
                $noi = trim($noi === '' ? $cau : $noi.' '.$cau);

                // Chữ viết tắt (z.B., usw., Nr.) không phải hết câu: nối với phần sau
                if ($noi === '' || preg_match(self::VIET_TAT, $noi) === 1) {
                    continue;
                }

                $ra[] = ['start_ms' => null, 'end_ms' => null, 'text' => $noi];
                $noi = '';
            }

            if ($noi !== '') {
                $ra[] = ['start_ms' => null, 'end_ms' => null, 'text' => $noi];
            }
        }

        return $ra;
    }

    /** Bỏ thẻ <…>, chú thích [Musik], dấu >> ; gộp khoảng trắng. */
    private static function sach(string $chu): string
    {
        $chu = (string) preg_replace('/<[^>]*>/u', '', $chu);
        $chu = (string) preg_replace('/\[[^\]]*\]/u', ' ', $chu);
        $chu = (string) preg_replace('/(^|\s)>>+/u', ' ', $chu);
        $chu = (string) preg_replace('/\s+/u', ' ', $chu);

        return trim((string) preg_replace('/\s+([,.!?;:…])/u', '$1', $chu));
    }

    /**
     * Gộp mảnh tới hết câu, 10 giây hoặc 160 ký tự.
     *
     * @param  list<array{start_ms: int|null, end_ms: int|null, text: string}>  $manh
     * @return list<array{start_ms: int|null, end_ms: int|null, text: string}>
     */
    private static function gop(array $manh): array
    {
        $ra = [];
        $dang = null;

        foreach ($manh as $m) {
            $dang = $dang === null ? $m : ['start_ms' => $dang['start_ms'], 'end_ms' => $m['end_ms'], 'text' => $dang['text'].' '.$m['text']];
            $du = $dang['end_ms'] !== null && $dang['start_ms'] !== null && $dang['end_ms'] - $dang['start_ms'] >= self::GOP_MS;

            if ($du || mb_strlen($dang['text']) >= self::GOP_KY_TU || preg_match('/[.!?…]["“”»«\')]*$/u', $dang['text']) === 1) {
                $ra[] = $dang;
                $dang = null;
            }
        }

        if ($dang !== null) {
            $ra[] = $dang;
        }

        return $ra;
    }

    /**
     * Cắt câu quá dài, kiểm số câu.
     *
     * @param  list<array{start_ms: int|null, end_ms: int|null, text: string}>  $cau
     * @return array{timed: bool, cau: list<array{start_ms: int|null, end_ms: int|null, text: string}>}
     */
    private static function ketQua(bool $timed, array $cau): array
    {
        $ra = [];

        foreach ($cau as $c) {
            foreach (self::cat($c) as $phan) {
                $ra[] = $phan;
            }
        }

        if ($ra === []) {
            self::loi('nghe_loi_thoai_trong');
        }

        if (count($ra) > self::CAU_TOI_DA) {
            self::loi('nghe_loi_thoai_dai');
        }

        return ['timed' => $timed, 'cau' => $ra];
    }

    /**
     * Câu dài hơn 400 ký tự: cắt ở khoảng trắng gần nhất trước ký tự 400; mốc chia theo số ký tự.
     *
     * @param  array{start_ms: int|null, end_ms: int|null, text: string}  $c
     * @return list<array{start_ms: int|null, end_ms: int|null, text: string}>
     */
    private static function cat(array $c): array
    {
        $ra = [];

        while (mb_strlen($c['text']) > self::CAU_DAI_TOI_DA) {
            $tong = mb_strlen($c['text']);
            $cho = mb_strrpos(mb_substr($c['text'], 0, self::CAU_DAI_TOI_DA + 1), ' ');
            $cho = $cho === false || $cho === 0 ? self::CAU_DAI_TOI_DA : $cho;
            $giua = $c['start_ms'] !== null && $c['end_ms'] !== null
                ? $c['start_ms'] + intdiv(($c['end_ms'] - $c['start_ms']) * $cho, $tong)
                : $c['start_ms'];
            $ra[] = ['start_ms' => $c['start_ms'], 'end_ms' => $c['end_ms'] !== null ? $giua : null, 'text' => rtrim(mb_substr($c['text'], 0, $cho))];
            $c = ['start_ms' => $giua, 'end_ms' => $c['end_ms'], 'text' => ltrim(mb_substr($c['text'], $cho))];
        }

        if ($c['text'] !== '') {
            $ra[] = $c;
        }

        return $ra;
    }

    private static function loi(string $ma): never
    {
        throw ValidationException::withMessages(['transcript' => __('api.'.$ma)]);
    }
}
