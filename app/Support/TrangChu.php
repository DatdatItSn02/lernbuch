<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/** Số liệu của trang chủ: nội dung đang xuất bản, đếm từ database, nhớ đệm một giờ (không viết cứng số). */
final class TrangChu
{
    public const KHOA_NHO = 'trang-chu.so-lieu';

    /** @return array{the: int, bai: int, cau: int} */
    public static function soLieu(): array
    {
        /** @var array{the: int, bai: int, cau: int} */
        return Cache::remember(self::KHOA_NHO, 3600, function (): array {
            $dem = fn (string $bang) => DB::table($bang)->whereNull('deleted_at')->where('status', 'published');

            return [
                'the' => $dem('cards')->whereNull('owner_user_id')->count(),
                'bai' => $dem('grammar_lessons')->count(),
                'cau' => $dem('exercises')->count(),
            ];
        });
    }
}
