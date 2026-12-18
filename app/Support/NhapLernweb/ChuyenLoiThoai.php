<?php

namespace App\Support\NhapLernweb;

/**
 * Tách thân markdown của khối hội thoại, lời thoại khoá học (bảng `| Wer | Deutsch | English |` hoặc `| Wer | Deutsch |`)
 * thành lượt lời và câu của bài nghe (Đức–Anh đợt 7a, docs/viec-de-en-dot-7a.md mục 3). Lớp thuần, không đụng database.
 */
final class ChuyenLoiThoai
{
    /** Cột text của listening_segments. */
    public const CAU_TOI_DA = 400;

    public const NGUOI_NOI_TOI_DA = 60;

    /**
     * Dòng không bắt đầu bằng `|` thì bỏ và đóng bảng đang mở; dòng `|` đầu của bảng là tiêu đề; dòng kẻ bỏ qua.
     *
     * @return array{luot: list<array{speaker: string, de: string, en: string|null}>, loi: list<string>}
     */
    public static function luot(?string $md): array
    {
        $luot = [];
        $loi = [];
        $trongBang = false;

        foreach (preg_split('/\R/u', (string) $md) ?: [] as $so => $dong) {
            $dong = trim($dong);

            if (! str_starts_with($dong, '|')) {
                $trongBang = false;

                continue;
            }

            if (! $trongBang) {
                $trongBang = true;

                continue;
            }

            if (preg_match('/^[\s|:\-]+$/u', $dong) === 1) {
                continue;
            }

            $o = array_map('trim', explode('|', trim(substr($dong, 1, str_ends_with($dong, '|') ? -1 : null))));

            if (count($o) < 2) {
                $loi[] = 'dòng '.($so + 1).': bảng chỉ có một ô.';

                continue;
            }

            $de = self::gon((string) preg_replace('/\*\([^)]*\)\*\s*/u', '', $o[1]));

            if ($de === '') {
                continue;
            }

            $en = isset($o[2]) ? self::gon($o[2]) : '';
            $luot[] = [
                'speaker' => mb_substr(self::gon($o[0]), 0, self::NGUOI_NOI_TOI_DA),
                'de' => $de,
                'en' => $en === '' ? null : mb_substr($en, 0, self::CAU_TOI_DA),
            ];
        }

        if ($luot === [] && $loi === []) {
            $loi[] = 'không có lượt lời nào.';
        }

        return ['luot' => $luot, 'loi' => $loi];
    }

    /**
     * Câu của bài nghe: lượt dài quá 400 ký tự tách ở cuối câu (bản dịch gắn vào mảnh đầu).
     *
     * @param  list<array{speaker: string, de: string, en: string|null}>  $luot
     * @return list<array{speaker: string, text: string, translation: string|null}>
     */
    public static function cau(array $luot): array
    {
        $ra = [];

        foreach ($luot as $l) {
            foreach (self::tach($l['de']) as $i => $manh) {
                $ra[] = ['speaker' => $l['speaker'], 'text' => $manh, 'translation' => $i === 0 ? $l['en'] : null];
            }
        }

        return $ra;
    }

    /** @param  list<array{speaker: string, de: string, en: string|null}>  $luot */
    public static function soTach(array $luot): int
    {
        return count(array_filter($luot, fn (array $l) => mb_strlen($l['de']) > self::CAU_TOI_DA));
    }

    /** @return list<string> */
    public static function tach(string $chu): array
    {
        if (mb_strlen($chu) <= self::CAU_TOI_DA) {
            return [$chu];
        }

        $ra = [];
        $gom = '';

        foreach (preg_split('/(?<=[.!?…])\s+/u', $chu) ?: [] as $cau) {
            // Một câu đơn vẫn dài quá: cắt ở khoảng trắng cuối cùng trước giới hạn
            while (mb_strlen($cau) > self::CAU_TOI_DA) {
                if ($gom !== '') {
                    $ra[] = $gom;
                    $gom = '';
                }

                $dau = mb_substr($cau, 0, self::CAU_TOI_DA);
                $cho = mb_strrpos($dau, ' ');
                $cho = $cho === false || $cho === 0 ? self::CAU_TOI_DA : $cho;
                $ra[] = rtrim(mb_substr($cau, 0, $cho));
                $cau = ltrim(mb_substr($cau, $cho));
            }

            if ($gom !== '' && mb_strlen($gom) + 1 + mb_strlen($cau) > self::CAU_TOI_DA) {
                $ra[] = $gom;
                $gom = $cau;
            } else {
                $gom = trim($gom.' '.$cau);
            }
        }

        if ($gom !== '') {
            $ra[] = $gom;
        }

        return $ra;
    }

    private static function gon(string $s): string
    {
        return trim((string) preg_replace('/\s+/u', ' ', str_replace('*', '', $s)));
    }
}
