<?php

namespace App\Support;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/** Số liệu của trang chủ: nội dung đang xuất bản, đếm từ database, nhớ đệm một giờ (không viết cứng số). */
final class TrangChu
{
    /** Đổi dạng số liệu thì đổi khoá (.v2 đợt 15, .v3 27/12/2026): nhớ đệm dạng cũ còn trên máy chủ tới một giờ sau deploy. */
    public const KHOA_NHO = 'trang-chu.so-lieu.v3';

    public const MAC_DINH = ['the' => 0, 'bai' => 0, 'cau' => 0, 'nghe' => 0, 'doc' => 0, 'viet' => 0, 'noi' => 0, 'chuong' => 0, 'capCao' => 0, 'caps' => [], 'dau' => ''];

    /** Tên cấp theo course_chapters.level (1–6). */
    public const CAP = [1 => 'A1', 2 => 'A2', 3 => 'B1', 4 => 'B2', 5 => 'C1', 6 => 'C2'];

    /**
     * the, bai, cau: thẻ chung, bài ngữ pháp, câu bài tập. Đợt 15 thêm: nghe, doc, viet, noi (bài nghe của thư viện, bài đọc,
     * đề viết, câu nói đọc theo), chuong (chương khoá học), capCao (cấp cao nhất có chương, 0 khi không có), caps (các cấp có
     * chương, tăng dần), dau (tên Đức của chương đầu tiên, rỗng khi chưa có chương).
     *
     * @return array{the: int, bai: int, cau: int, nghe: int, doc: int, viet: int, noi: int, chuong: int, capCao: int, caps: list<int>, dau: string}
     */
    public static function soLieu(): array
    {
        /** @var mixed $so nhớ đệm có thể là dạng cũ hay hỏng */
        $so = Cache::remember(self::KHOA_NHO, 3600, function (): array {
            $dem = fn (string $bang): Builder => DB::table($bang)->whereNull('deleted_at')->where('status', 'published');

            $caps = array_values(array_map('intval', $dem('course_chapters')->distinct()->orderBy('level')->pluck('level')->all()));

            return [
                'the' => $dem('cards')->whereNull('owner_user_id')->count(),
                'bai' => $dem('grammar_lessons')->count(),
                'cau' => $dem('exercises')->count(),
                'nghe' => $dem('listening_clips')->whereNull('owner_user_id')->count(),
                'doc' => $dem('reading_texts')->count(),
                'viet' => $dem('writing_tasks')->count(),
                'noi' => $dem('speaking_sentences')->count(),
                'chuong' => $dem('course_chapters')->count(),
                'capCao' => $caps === [] ? 0 : (int) end($caps),
                'caps' => $caps,
                'dau' => (string) ($dem('course_chapters')->orderBy('level')->orderBy('sort')->orderBy('id')->value('title_de') ?? ''),
            ];
        });

        // Nhớ đệm thiếu khoá (dạng cũ, hay bị sửa tay) thì lấy số 0 thay vì làm trang chủ lỗi
        /** @var array{the: int, bai: int, cau: int, nghe: int, doc: int, viet: int, noi: int, chuong: int, capCao: int, caps: list<int>, dau: string} */
        return array_replace(self::MAC_DINH, is_array($so) ? array_intersect_key($so, self::MAC_DINH) : []);
    }

    /** @var array<string, array{focus: array{int, int}, mau: string, rong: int, cao: int}>|null */
    private static ?array $bia = null;

    /**
     * Ảnh bìa trong public/anh/bia/bia.json (điểm giữ, màu trung bình, cỡ gốc); null khi không có.
     *
     * @return array{focus: array{int, int}, mau: string, rong: int, cao: int}|null
     */
    public static function bia(string $ten): ?array
    {
        if (self::$bia === null) {
            self::$bia = [];
            $ds = json_decode((string) @file_get_contents(public_path('anh/bia/bia.json')), true);

            foreach (is_array($ds) ? $ds : [] as $m) {
                if (is_array($m) && isset($m['ten'])) {
                    $f = (array) ($m['focus'] ?? [50, 50]);
                    self::$bia[(string) $m['ten']] = [
                        'focus' => [(int) ($f[0] ?? 50), (int) ($f[1] ?? 50)],
                        'mau' => (string) ($m['mau'] ?? '#22262f'),
                        'rong' => (int) ($m['rong'] ?? 1200),
                        'cao' => (int) ($m['cao'] ?? 800),
                    ];
                }
            }
        }

        return self::$bia[$ten] ?? null;
    }

    /** "C2" cho 6; chuỗi rỗng khi ngoài thang. */
    public static function tenCap(int $cap): string
    {
        return self::CAP[$cap] ?? '';
    }
}
