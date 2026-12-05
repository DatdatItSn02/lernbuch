<?php

namespace App\Support\LoTrinh;

use App\Models\PathModule;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Khung đề xuất 54 module và 5 nhánh (database/du-lieu/khung-lo-trinh.json, đề xuất của một AI khác, chưa ai duyệt).
 * Nhập chỉ thêm module nháp cho mã chưa có (kể cả mã của module đã xoá mềm); không sửa, không xuất bản module đã có.
 */
final class KhungDeXuat
{
    public const TEP = 'database/du-lieu/khung-lo-trinh.json';

    /**
     * Đọc và kiểm file khung.
     *
     * @return list<array{code: string, level: int, sort: int, title_en: string, title_vi: string|null, tracks: list<string>}>
     *
     * @throws RuntimeException file thiếu hay hỏng
     */
    public static function doc(?string $tep = null): array
    {
        $duong = base_path($tep ?? self::TEP);
        $d = is_file($duong) ? json_decode((string) file_get_contents($duong), true) : null;

        if (! is_array($d) || ! is_array($d['modules'] ?? null) || $d['modules'] === []) {
            throw new RuntimeException('File khung lộ trình thiếu hoặc hỏng.');
        }

        $ra = [];

        foreach ($d['modules'] as $m) {
            $ma = is_array($m) ? ($m['code'] ?? null) : null;
            $nhanh = is_array($m['tracks'] ?? null) ? array_values(array_intersect($m['tracks'], array_keys(LoTrinh::NHANH))) : [];

            if (! is_string($ma) || preg_match('/^[A-Z0-9-]{1,16}$/', $ma) !== 1 || ! isset(LoTrinh::CAP[$m['level'] ?? -1])
                || ! is_string($m['title_en'] ?? null) || $m['title_en'] === '' || $nhanh === []) {
                throw new RuntimeException('File khung lộ trình có dòng hỏng.');
            }

            $ra[] = [
                'code' => $ma, 'level' => (int) $m['level'], 'sort' => (int) ($m['sort'] ?? 0), 'title_en' => $m['title_en'],
                'title_vi' => is_string($m['title_vi'] ?? null) ? $m['title_vi'] : null, 'tracks' => $nhanh,
            ];
        }

        return $ra;
    }

    /** Thêm module nháp cho các mã chưa có; trả số module đã thêm. */
    public static function nhap(?string $tep = null): int
    {
        $khung = self::doc($tep);
        $daCo = DB::table('path_modules')->where('lang', NoiDung::LANG)->pluck('code')->all();
        $them = 0;

        DB::transaction(function () use ($khung, $daCo, &$them): void {
            foreach ($khung as $m) {
                if (in_array($m['code'], $daCo, true)) {
                    continue;
                }

                PathModule::query()->create([...$m, 'status' => 'draft']);
                $them++;
            }
        });

        return $them;
    }
}
