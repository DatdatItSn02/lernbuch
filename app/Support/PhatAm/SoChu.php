<?php

namespace App\Support\PhatAm;

/**
 * Bản dự phòng của chấm phát âm: so chữ trình duyệt nghe được với câu mẫu. Không có điểm số, chỉ biết từ nào nghe ra.
 * Hai bên đổi chữ thường, bỏ dấu câu, gộp khoảng trắng, ß thành ss (giữ ä, ö, ü).
 */
final class SoChu
{
    /** @return list<array{word: string, heard: bool}> */
    public static function so(string $cauMau, string $ngheDuoc): array
    {
        $nghe = self::cacTu($ngheDuoc);
        $vt = 0;
        $ra = [];

        foreach (preg_split('/\s+/u', trim($cauMau), -1, PREG_SPLIT_NO_EMPTY) ?: [] as $goc) {
            $sach = self::cacTu($goc);

            if ($sach === []) {
                continue;
            }

            $thay = false;

            // Một chữ của câu mẫu có thể tách thành nhiều từ sau khi bỏ dấu (vd "z.B."): coi là nghe ra khi thấy từ đầu tiên
            for ($i = $vt, $n = count($nghe); $i < $n; $i++) {
                if ($nghe[$i] === $sach[0]) {
                    $thay = true;
                    $vt = $i + 1;
                    break;
                }
            }

            $ra[] = ['word' => trim($goc, " \t.,!?;:\"'()«»„“”"), 'heard' => $thay];
        }

        return $ra;
    }

    /** Đức–Anh đợt 6: số từ nghe được xét tối đa khi so theo thứ tự. */
    public const NGHE_TOI_DA = 200;

    /**
     * Đức–Anh đợt 6 (câu đọc theo): so theo thứ tự bằng dãy con chung dài nhất, mỗi từ nghe được chỉ ghép một lần, nói thừa
     * không trừ. Cách tách và chuẩn chữ như so(); khác so() ở chỗ không ghép tham lam (câu có từ lặp không nhảy cóc).
     *
     * @return list<array{word: string, heard: bool}>
     */
    public static function soThuTu(string $cauMau, string $ngheDuoc): array
    {
        $nghe = array_slice(self::cacTu($ngheDuoc), 0, self::NGHE_TOI_DA);
        $mau = [];

        foreach (preg_split('/\s+/u', trim($cauMau), -1, PREG_SPLIT_NO_EMPTY) ?: [] as $goc) {
            $sach = self::cacTu($goc);

            if ($sach !== []) {
                $mau[] = ['word' => trim($goc, " \t.,!?;:\"'()«»„“”"), 'key' => $sach[0]];
            }
        }

        $a = count($mau);
        $b = count($nghe);
        $dp = array_fill(0, $a + 1, array_fill(0, $b + 1, 0));

        for ($i = 1; $i <= $a; $i++) {
            for ($j = 1; $j <= $b; $j++) {
                $dp[$i][$j] = $mau[$i - 1]['key'] === $nghe[$j - 1] ? $dp[$i - 1][$j - 1] + 1 : max($dp[$i - 1][$j], $dp[$i][$j - 1]);
            }
        }

        $khop = [];

        for ($i = $a, $j = $b; $i > 0 && $j > 0;) {
            if ($mau[$i - 1]['key'] === $nghe[$j - 1]) {
                $khop[$i - 1] = true;
                $i--;
                $j--;
            } elseif ($dp[$i - 1][$j] >= $dp[$i][$j - 1]) {
                $i--;
            } else {
                $j--;
            }
        }

        return array_map(fn (int $k, array $m) => ['word' => $m['word'], 'heard' => isset($khop[$k])], array_keys($mau), $mau);
    }

    public static function rong(string $ngheDuoc): bool
    {
        return self::cacTu($ngheDuoc) === [];
    }

    /** @return list<string> */
    private static function cacTu(string $chu): array
    {
        $chu = str_replace(['ß', 'ẞ'], 'ss', mb_strtolower($chu));
        $chu = (string) preg_replace('/[^\p{L}\p{M}\p{N}]+/u', ' ', $chu);

        return preg_split('/\s+/u', trim($chu), -1, PREG_SPLIT_NO_EMPTY) ?: [];
    }
}
