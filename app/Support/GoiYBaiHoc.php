<?php

namespace App\Support;

use Illuminate\Support\Facades\App;

/**
 * Gợi ý kèm bài học (docs/viec-giai-thich.md đợt 2): thẻ tóm tắt ngữ pháp, điều cần tìm khi đọc, dàn ý nói và viết, chỗ xem lại ngữ liệu
 * của câu hỏi, câu điền tự luyện. Dữ liệu ở database/data/goi-y-bai-hoc/*.json, đọc thẳng từ mã nguồn (không có bảng, không phải nhập).
 * Chữ giải thích là {en, vi, …}: lấy theo tiếng giao diện, không có thì tiếng Anh.
 */
final class GoiYBaiHoc
{
    /** @var array<string, array<array-key, mixed>> */
    private static array $nho = [];

    /** @return array{cards?: list<array{title: string, rule: string, examples: list<array{de: string, gloss: string}>}>} */
    public static function nguPhap(string $slug): array
    {
        $the = self::tep('ngu-phap')[$slug] ?? null;

        return is_array($the) ? ['cards' => self::dich($the)] : [];
    }

    /** @return array{focus?: string} điều cần tìm khi đọc */
    public static function doc(?string $ma): array
    {
        $chu = $ma !== null ? (self::tep('doc')[$ma] ?? null) : null;

        return is_array($chu) ? ['focus' => self::dich($chu)] : [];
    }

    /** @return array{plan?: array{text: string, example?: string}} */
    public static function noi(?string $ma): array
    {
        return self::danY('noi', $ma);
    }

    /** @return array{plan?: array{text: string, example?: string}} */
    public static function viet(?string $ma): array
    {
        return self::danY('viet', $ma);
    }

    /**
     * Việc nói, viết sau hội thoại đời thường: you là người nói mà người học đóng vai, write là việc viết, example là câu mẫu.
     *
     * @return array{talk?: array{you: string, write: string, example: string}}
     */
    public static function nghe(?string $ma): array
    {
        $y = $ma !== null ? (self::tep('nghe')[$ma] ?? null) : null;

        return is_array($y) ? ['talk' => self::dich($y)] : [];
    }

    /** @return array{plan?: array{text: string, example?: string}} */
    private static function danY(string $tep, ?string $ma): array
    {
        $y = $ma !== null ? (self::tep($tep)[$ma] ?? null) : null;

        return is_array($y) ? ['plan' => self::dich($y)] : [];
    }

    /**
     * Khối hội thoại, bài đọc của khoá học mà câu này hỏi về. $sig: lw:K20.S01.B04.Ü7.02 → nhóm K20.S01.B04.Ü7.
     *
     * @return array{refs?: array{dialog?: string, text?: string}}
     */
    public static function nguLieu(?string $sig): array
    {
        if ($sig === null || ! str_starts_with($sig, 'lw:') || ($cham = strrpos($sig, '.')) === false) {
            return [];
        }

        $r = self::tep('ngu-lieu')[substr($sig, 3, $cham - 3)] ?? null;

        return is_array($r) ? ['refs' => $r] : [];
    }

    /**
     * Câu điền tự luyện, làm trên máy, không ghi kết quả. $cap: cấp muốn lấy; cấp nào cũng không có câu thì lấy A1.
     *
     * @param  list<int>  $cap
     * @return list<array{id: string, level: string, sentence: string, options: list<string>, correct: int, feedback: string}>
     */
    public static function dienCau(array $cap): array
    {
        $ten = array_map(fn (int $c) => NoiDung::CAP[$c] ?? '', $cap);
        $lay = fn (array $cac) => array_values(array_filter(self::tep('dien-cau'), fn ($c) => is_array($c) && in_array($c['level'], $cac, true)));
        $ds = $lay($ten);

        return self::dich($ds !== [] ? $ds : $lay(['A1']));
    }

    /** Thay mọi nút {en, vi, …} bằng chữ của tiếng giao diện. */
    private static function dich(mixed $v): mixed
    {
        if (! is_array($v)) {
            return $v;
        }

        if (is_string($v['en'] ?? null)) {
            $chu = $v[App::getLocale()] ?? null;

            return is_string($chu) && $chu !== '' ? $chu : $v['en'];
        }

        return array_map(self::dich(...), $v);
    }

    /** @return array<array-key, mixed> */
    private static function tep(string $ten): array
    {
        if (! isset(self::$nho[$ten])) {
            $d = json_decode((string) @file_get_contents(database_path("data/goi-y-bai-hoc/{$ten}.json")), true);
            self::$nho[$ten] = is_array($d) ? $d : [];
        }

        return self::$nho[$ten];
    }
}
