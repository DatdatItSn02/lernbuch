<?php

namespace App\Support\Hoc;

use Illuminate\Support\Facades\DB;

/**
 * Công tắc lịch ôn của cả hệ thống (G3 tuần 4): dòng settings hoc.lich_on, {"lich":"fsrs","tu":<Unix>} hoặc {"lich":"6muc"};
 * chưa có dòng là 6 mức. Lượt chấm có giờ chấm từ `tu` trở đi tính bằng FSRS, lượt trước đó (hoặc khi đang tắt) bằng LapLich.
 * Bật, tắt bằng lệnh app:chuyen-fsrs (workflow chuyen-fsrs), không có nút trong quản trị.
 */
final class LichOn
{
    public const TEN = 'hoc.lich_on';

    /** Giây bật FSRS, hoặc null khi đang dùng 6 mức. Không nhớ đệm: mỗi request gọi một lần rồi truyền xuống. */
    public static function fsrsTu(): ?int
    {
        $v = json_decode((string) DB::table('settings')->where('name', self::TEN)->value('value'), true);

        return is_array($v) && ($v['lich'] ?? null) === 'fsrs' && is_int($v['tu'] ?? null) ? $v['tu'] : null;
    }

    /** Bật FSRS từ $luc; đang bật thì giữ mốc cũ. Trả mốc đang dùng. */
    public static function bat(int $luc, ?int $nguoi): int
    {
        $tu = self::fsrsTu();

        if ($tu !== null) {
            return $tu;
        }

        self::ghi(['lich' => 'fsrs', 'tu' => $luc], $nguoi);

        return $luc;
    }

    public static function tat(?int $nguoi): void
    {
        self::ghi(['lich' => '6muc'], $nguoi);
    }

    /** @param  array<string, mixed>  $giaTri */
    private static function ghi(array $giaTri, ?int $nguoi): void
    {
        DB::table('settings')->upsert(
            [['name' => self::TEN, 'value' => json_encode($giaTri), 'is_secret' => 0, 'updated_at' => now()->getTimestamp(), 'updated_by' => $nguoi]],
            ['name'],
            ['value', 'updated_at', 'updated_by'],
        );
    }
}
