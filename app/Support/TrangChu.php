<?php

namespace App\Support;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/** Số liệu của trang chủ: nội dung đang xuất bản, đếm từ database, nhớ đệm một giờ (không viết cứng số). */
final class TrangChu
{
    /** Đợt 15 đổi khoá (thêm .v2): nhớ đệm dạng cũ chỉ có the, bai, cau còn trên máy chủ tới một giờ sau deploy. */
    public const KHOA_NHO = 'trang-chu.so-lieu.v2';

    public const MAC_DINH = ['the' => 0, 'bai' => 0, 'cau' => 0, 'nghe' => 0, 'doc' => 0, 'viet' => 0, 'noi' => 0, 'chuong' => 0, 'capCao' => 0, 'caps' => [], 'chuongDau' => []];

    /** Tên cấp theo course_chapters.level (1–6). */
    public const CAP = [1 => 'A1', 2 => 'A2', 3 => 'B1', 4 => 'B2', 5 => 'C1', 6 => 'C2'];

    /** Số chương đầu hiện ở dải ảnh của trang chủ (giao diện L, đợt 15). */
    public const SO_CHUONG_DAU = 12;

    /**
     * the, bai, cau: thẻ chung, bài ngữ pháp, câu bài tập. Đợt 15 thêm: nghe, doc, viet, noi (bài nghe của thư viện, bài đọc,
     * đề viết, câu nói đọc theo), chuong (chương khoá học), capCao (cấp cao nhất có chương, 0 khi không có), caps (các cấp có
     * chương, tăng dần), chuongDau (12 chương đầu của cấp thấp nhất: mã, tên Đức, có ảnh bìa hay không).
     *
     * @return array{the: int, bai: int, cau: int, nghe: int, doc: int, viet: int, noi: int, chuong: int, capCao: int, caps: list<int>, chuongDau: list<array{code: string, title: string, anh: bool}>}
     */
    public static function soLieu(): array
    {
        /** @var mixed $so nhớ đệm có thể là dạng cũ hay hỏng */
        $so = Cache::remember(self::KHOA_NHO, 3600, function (): array {
            $dem = fn (string $bang): Builder => DB::table($bang)->whereNull('deleted_at')->where('status', 'published');

            $caps = array_values(array_map('intval', $dem('course_chapters')->distinct()->orderBy('level')->pluck('level')->all()));
            $chuongDau = [];

            if ($caps !== []) {
                $chuongDau = $dem('course_chapters')->where('level', $caps[0])->orderBy('sort')->orderBy('id')
                    ->limit(self::SO_CHUONG_DAU)->get(['code', 'title_de'])
                    ->map(fn (object $c): array => [
                        'code' => (string) $c->code,
                        'title' => (string) $c->title_de,
                        'anh' => is_file(public_path('anh/bia/'.strtolower((string) $c->code).'-600.jpg')),
                    ])->values()->all();
            }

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
                'chuongDau' => $chuongDau,
            ];
        });

        // Nhớ đệm thiếu khoá (dạng cũ, hay bị sửa tay) thì lấy số 0 thay vì làm trang chủ lỗi
        /** @var array{the: int, bai: int, cau: int, nghe: int, doc: int, viet: int, noi: int, chuong: int, capCao: int, caps: list<int>, chuongDau: list<array{code: string, title: string, anh: bool}>} */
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
