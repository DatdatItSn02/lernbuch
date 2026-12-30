<?php

namespace App\Support\CongKhai;

/**
 * Dọn chữ của bài ngữ pháp cho người đọc trang công khai (27/12/2026, docs/viec-trang-cong-khai.md). Bài soạn cho người đang đi theo
 * khoá học nên có mã chương ("see K20") và ghi chú soạn bài ("[book extension]"); người mới vào từ trang tìm kiếm không hiểu hai thứ đó.
 * Trong tên và tiêu đề thì bỏ, trong thân bài thì mã chương thành link tới bài của chương ấy.
 */
final class ThanBai
{
    /** Ghi chú soạn bài, bản gốc và bản dịch tiếng Việt (database/data/ban-dich/vi). */
    private const GHI_CHU = 'book extension|recognise|phần mở rộng|chỉ cần hiểu';

    /** Tên bài, tiêu đề phần: bỏ ghi chú soạn bài, chỗ dẫn sang chương khác ("(K22B)", "from K20") và dấu câu thừa ở cuối. */
    public static function boMa(string $ten): string
    {
        $ten = (string) preg_replace(['/\s*\[[^\]]*\]/u', '/\s*\([^()]*\bK\d{2}[^()]*\)/u', '/\s+from K\d{2}[A-Z]?\b/u', '/[\s:…·]+$/u'], '', $ten);

        return trim((string) preg_replace('/\s{2,}/u', ' ', $ten));
    }

    /** Thân bài markdown: bỏ ghi chú soạn bài, kể cả khi nó đứng một mình ở đầu đoạn ("[book extension]. In notices …"). */
    public static function boGhiChu(string $md): string
    {
        return (string) preg_replace(['/^\[(?:'.self::GHI_CHU.')\]\.?[ \t]*/mu', '/[ \t]*\[(?:'.self::GHI_CHU.')\]/u'], '', $md);
    }

    /**
     * Mã chương trong HTML đã dựng: "K20" thành "Kapitel 20" có link tới bài đầu của chương, "K29B" tới đúng bài B; chương không có bài
     * công khai thì chỉ còn chữ. Chữ nằm trong thẻ (địa chỉ, thuộc tính) giữ nguyên.
     *
     * @param  array<string, string>  $dich  "20", "20b" => địa chỉ bài (cacBaiTheoChuong)
     */
    public static function linkChuong(string $html, array $dich): string
    {
        return (string) preg_replace_callback('/<[^>]+>|\bK(\d{2})([A-Z]?)\b/u', function (array $m) use ($dich): string {
            if (! isset($m[1])) {
                return $m[0];
            }

            $chu = '<span lang="de">Kapitel '.(int) $m[1].'</span>';
            $url = $dich[$m[1].strtolower($m[2])] ?? $dich[$m[1]] ?? null;

            return $url === null ? $chu : '<a href="'.e($url).'">'.$chu.'</a>';
        }, $html);
    }

    /** Bảng có bề rộng đoán (beRongBang) từ chừng này trở lên thì có thể không vừa màn điện thoại 320px. */
    private const VUA_MAN = 270;

    /**
     * Bọc mỗi bảng của HTML đã dựng trong khung. Bảng có thể rộng hơn màn điện thoại thì ở đó mỗi hàng thành một khối, nhãn cột đứng trước
     * chữ (data-xep, data-nhan: cong-khai.css), không cuộn ngang; trang không có script nên phải đoán trước từ chữ trong bảng.
     */
    public static function bocBang(string $html): string
    {
        return (string) preg_replace_callback('~<table>.*?</table>~s', fn (array $m): string => self::beRongBang($m[0]) >= self::VUA_MAN
            ? '<div class="lb-ck-bang" data-xep>'.self::ghiNhanCot($m[0]).'</div>'
            : '<div class="lb-ck-bang">'.$m[0].'</div>', $html);
    }

    /** Ghi tên cột vào từng ô của thân bảng, trừ ô đầu hàng (nó là tên của khối). */
    private static function ghiNhanCot(string $bang): string
    {
        if (! preg_match('~<thead>(.*?)</thead>~s', $bang, $dau)) {
            return $bang;
        }

        preg_match_all('~<th[^>]*>(.*?)</th>~s', $dau[1], $o);
        $cot = array_map(fn (string $x): string => trim(html_entity_decode(strip_tags($x), ENT_QUOTES | ENT_HTML5)), $o[1]);

        return (string) preg_replace_callback('~(<tbody>.*?</tbody>)~s', fn (array $t): string => (string) preg_replace_callback('~<tr>(.*?)</tr>~s', function (array $h) use ($cot): string {
            $i = -1;

            return '<tr>'.preg_replace_callback('~<t([dh])((?:\s[^>]*)?)>~', function (array $x) use ($cot, &$i): string {
                $i++;

                return $i === 0 || ($cot[$i] ?? '') === '' ? $x[0] : '<t'.$x[1].$x[2].' data-nhan="'.e($cot[$i]).'">';
            }, $h[1]).'</tr>';
        }, $t[1]), $bang);
    }

    /** Bề rộng nhỏ nhất của bảng, đoán theo px: từ dài nhất của mỗi cột (8px một chữ) cộng khoảng cách giữa các cột. */
    public static function beRongBang(string $bang): int
    {
        $cot = [];
        preg_match_all('~<tr[^>]*>(.*?)</tr>~s', $bang, $hang);

        foreach ($hang[1] as $h) {
            preg_match_all('~<t[hd][^>]*>(.*?)</t[hd]>~s', $h, $o);

            foreach ($o[1] as $i => $x) {
                $tu = preg_split('/\s+/u', trim(html_entity_decode(strip_tags($x), ENT_QUOTES | ENT_HTML5))) ?: [''];
                $cot[$i] = max($cot[$i] ?? 0, ...array_map(mb_strlen(...), $tu));
            }
        }

        return array_sum($cot) * 8 + max(0, count($cot) - 1) * 12;
    }

    /**
     * Từ mã bài của khoá học (lw-k20b-grammatik) ra bảng tra cho linkChuong: "20b" => địa chỉ, và "20" => bài đầu tiên của chương.
     *
     * @param  iterable<string>  $slug
     * @param  callable(string): string  $duong  slug => địa chỉ
     * @return array<string, string>
     */
    public static function cacBaiTheoChuong(iterable $slug, callable $duong): array
    {
        $ra = [];

        foreach (collect($slug)->sort() as $s) {
            if (preg_match('/^lw-k(\d{2})([a-z])-/', $s, $m) === 1) {
                $ra[$m[1].$m[2]] = $duong($s);
                $ra[$m[1]] ??= $ra[$m[1].$m[2]];
            }
        }

        return $ra;
    }
}
