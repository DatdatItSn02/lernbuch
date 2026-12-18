<?php

namespace App\Support\NhapLernweb;

/**
 * Chữ của gói khoá học (Đức–Anh đợt 2, docs/viec-de-en-dot-2.md mục C): tách tiêu đề, làm sạch chữ của câu bài tập,
 * nối dòng markdown, chuyển khối Grammatik thành khối bài ngữ pháp (h2 + md). Hàm thuần, không đụng database.
 */
final class ChuyenVanBan
{
    /** Đề câu bài tập: ***x*** thành **x**, *x* bỏ dấu nghiêng (app chỉ vẽ đậm), dãy gạch dưới thành ____. */
    public static function chuCau(string $s): string
    {
        $s = (string) preg_replace('/\*\*\*([^*\n]+?)\*\*\*/u', '**$1**', $s);
        $s = (string) preg_replace('/(?<!\*)\*(?![\s*])([^*\n]+?)(?<![\s*])\*(?!\*)/u', '$1', $s);
        $s = (string) preg_replace('/_{2,}/u', '____', $s);

        return trim($s);
    }

    /** Chữ trơn (lựa chọn, đáp án, mảnh câu, lời dặn): bỏ mọi dấu *, gộp khoảng trắng. */
    public static function tron(string $s): string
    {
        return trim((string) preg_replace('/\s+/u', ' ', str_replace('*', '', $s)));
    }

    /**
     * Nối các dòng markdown, bỏ dòng trống ở đầu và cuối; trống hết thì null.
     *
     * @param  mixed  $dong  danh sách dòng
     */
    public static function md(mixed $dong): ?string
    {
        if (! is_array($dong)) {
            return null;
        }

        $chu = trim(implode("\n", array_map(fn ($d) => rtrim((string) (is_scalar($d) ? $d : '')), $dong)), "\n");

        return trim($chu) === '' ? null : $chu;
    }

    /**
     * "Übungen · Exercises" thành ["Übungen", "Exercises"]; không có " · " thì phần sau là null.
     *
     * @return array{0: string, 1: string|null}
     */
    public static function tachTieuDe(string $t, string $dau = ' · '): array
    {
        $i = mb_strpos($t, $dau);

        if ($i === false) {
            return [trim($t), null];
        }

        $sau = trim(mb_substr($t, $i + mb_strlen($dau)));

        return [trim(mb_substr($t, 0, $i)), $sau !== '' ? $sau : null];
    }

    /** Lời dặn của nhóm có danh sách lựa chọn: bỏ đuôi "(a: … | b: …)" hoặc "(a) …". */
    public static function catDuoiLuaChon(string $s): string
    {
        return trim((string) preg_replace('/\s*\(a[:)] .*\)\s*$/us', '', $s));
    }

    /**
     * Khối Grammatik: phần dẫn trước điểm 1 thành một khối md; mỗi điểm "**1. Tên.** chữ…" thành h2 + md.
     *
     * @param  list<string>  $dong
     * @return array{khoi: list<array{t: string, x: string}>, diem: list<string>}
     */
    public static function khoiNguPhap(array $dong): array
    {
        $khoi = [];
        $diem = [];
        $gom = [];
        $xa = function () use (&$gom, &$khoi): void {
            $x = self::md($gom);

            if ($x !== null) {
                $khoi[] = ['t' => 'md', 'x' => $x];
            }

            $gom = [];
        };

        foreach ($dong as $d) {
            $d = (string) $d;

            if (preg_match('/^\*\*(\d+)\. (.+?)\*\*\s*(.*)$/u', $d, $m) === 1) {
                $xa();
                $ten = rtrim(trim(str_replace('*', '', $m[2])), '.');
                $diem[] = $ten;
                $khoi[] = ['t' => 'h2', 'x' => $ten];
                $gom = $m[3] !== '' ? [$m[3]] : [];

                continue;
            }

            $gom[] = $d;
        }

        $xa();

        return ['khoi' => $khoi, 'diem' => $diem];
    }

    /**
     * Tên bài ngữ pháp: "K01A · điểm 1 · điểm 2…", quá 200 ký tự thì bỏ bớt điểm cuối và thêm " …".
     *
     * @param  list<string>  $diem
     */
    public static function tenBaiNguPhap(string $maBai, array $diem): string
    {
        $ds = $diem;

        while (true) {
            $ten = $maBai.($ds !== [] ? ' · '.implode(' · ', $ds) : '').(count($ds) < count($diem) ? ' …' : '');

            if (mb_strlen($ten) <= 200 || $ds === []) {
                return mb_substr($ten, 0, 200);
            }

            array_pop($ds);
        }
    }
}
