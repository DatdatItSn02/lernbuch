<?php

namespace App\Support\CongKhai;

/**
 * Bản PHP của các hàm chữ ở resources/js/app/lib/nguPhap.ts (tachTieng, tieuDePhan, tieuDeNho, tachTenBai, tenBai) để trang
 * công khai vẽ bài ngữ pháp giống app. Bản TypeScript là bản gốc; hai bản cùng chạy bảng ca tests/chung/ngu-phap-chu.json.
 */
final class ChuNguPhap
{
    private const CJK = '/[\x{3000}-\x{9fff}\x{ff00}-\x{ffef}]/u';

    private const CJK_DOAN = '/[\x{3000}-\x{9fff}\x{ff00}-\x{ffef}][\x{3000}-\x{9fff}\x{ff00}-\x{ffef}\s\x{00b7}\x{ff0c}\x{3002}\x{ff1b}\x{ff1a}\x{3001}\x{ff08}\x{ff09}()0-9-]*/u';

    private const VI = '/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/iu';

    /** Bỏ khoảng trắng hai đầu như String.prototype.trim (cả khoảng trắng Unicode). */
    private static function cat(string $chu): string
    {
        return (string) preg_replace('/^[\s\x{feff}]+|[\s\x{feff}]+$/u', '', $chu);
    }

    /**
     * Một chuỗi nhiều thứ tiếng thành từng thứ tiếng (khoá vi, en, zh); chỉ một thứ tiếng thì ['main' => chuỗi].
     *
     * @return array<string, string>
     */
    public static function tachTieng(string $chu): array
    {
        $dong = array_values(array_filter(array_map(self::cat(...), explode("\n", $chu)), fn (string $d) => $d !== ''));
        $coHan = fn (string $d) => preg_match(self::CJK, $d) === 1;

        if (count($dong) > 1 && array_filter($dong, $coHan) !== []) {
            $ra = [];

            foreach ($dong as $d) {
                $k = $coHan($d) ? 'zh' : (preg_match(self::VI, $d) === 1 ? 'vi' : 'en');
                $ra[$k] = isset($ra[$k]) ? "{$ra[$k]} {$d}" : $d;
            }

            return $ra;
        }

        if ($coHan($chu)) {
            preg_match_all(self::CJK_DOAN, $chu, $m);
            $zh = self::cat(implode(' ', $m[0]));
            $latin = (string) preg_replace(self::CJK_DOAN, ' ', $chu);
            $latin = (string) preg_replace('/\(\s*\)/u', '', $latin);
            $latin = (string) preg_replace('/\s{2,}/u', ' ', $latin);
            $latin = (string) preg_replace('/[\s+·-]+$/u', '', $latin);
            $latin = self::cat($latin);

            return $latin !== '' ? ['en' => $latin, 'zh' => $zh] : ['zh' => $zh];
        }

        return ['main' => $chu];
    }

    /** Tiêu đề phần: bỏ số trang ("– S. 12") và chỗ dẫn sang bài khác ("(→ …)"). */
    public static function tieuDePhan(string $chu): string
    {
        $chu = (string) preg_replace('/\s*[–-]\s*S\.\s*[\d, –-]+\s*$/u', '', $chu);
        $chu = (string) preg_replace('/\s*\(→[^)]*\)\s*/u', ' ', $chu);
        $chu = (string) preg_replace('/\s{2,}/u', ' ', $chu);

        return self::cat($chu);
    }

    /** Tiêu đề nhỏ: bỏ cấp ở cuối ("(A1)"). */
    public static function tieuDeNho(string $chu): string
    {
        return (string) preg_replace('/\s*\((?:A1|A2|B1|B2)\)\s*$/u', '', $chu);
    }

    /** @return array{duc: string, viet: string|null} */
    public static function tachTenBai(string $ten): array
    {
        $phan = explode('  ·  ', $ten);
        $duc = array_shift($phan);

        return ['duc' => $duc, 'viet' => $phan !== [] ? implode('  ·  ', $phan) : null];
    }

    /**
     * Tên hiện của bài: dòng chính, dòng chính là tên Đức không, dòng phụ.
     *
     * @param  array<string, mixed>  $b  title, title_de?, title_local?
     * @return array{chinh: string, duc: bool, phu: string|null}
     */
    public static function tenBai(array $b): array
    {
        $de = $b['title_de'] ?? null;
        $local = $b['title_local'] ?? null;

        if (is_string($de) && $de !== '') {
            return ['chinh' => $de, 'duc' => true, 'phu' => is_string($local) && $local !== '' ? $local : null];
        }

        if (is_string($local) && $local !== '') {
            return ['chinh' => $local, 'duc' => false, 'phu' => null];
        }

        $title = (string) ($b['title'] ?? '');
        $ten = self::tachTenBai($title);

        return $ten['viet'] !== null && $ten['viet'] !== '' ? ['chinh' => $ten['duc'], 'duc' => true, 'phu' => $ten['viet']] : ['chinh' => $title, 'duc' => false, 'phu' => null];
    }

    /**
     * Chọn một thứ tiếng của chuỗi nhiều tiếng (khối có L, hay kết quả tachTieng): tiếng của trang, rồi en, vi, zh.
     * lang là null khi chỉ có một chuỗi (main).
     *
     * @param  array<string, mixed>  $o
     * @return array{lang: string|null, text: string}|null
     */
    public static function chonTieng(array $o, string $tieng): ?array
    {
        if (isset($o['main']) && is_string($o['main'])) {
            return ['lang' => null, 'text' => $o['main']];
        }

        foreach (array_unique([$tieng, 'en', 'vi', 'zh']) as $l) {
            if (is_string($o[$l] ?? null) && $o[$l] !== '') {
                return ['lang' => $l, 'text' => $o[$l]];
            }
        }

        return null;
    }

    /** Các dòng của một đoạn (trang công khai chỉ tách theo xuống dòng, không tách câu như app). @return list<string> */
    public static function cacDong(string $chu): array
    {
        return array_values(array_filter(array_map(self::cat(...), explode("\n", $chu)), fn (string $d) => $d !== ''));
    }
}
