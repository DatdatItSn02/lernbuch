<?php

namespace App\Support\QuanTri;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Sổ giấy phép (G3 tuần 8): mỗi nguồn nội dung kèm giấy phép, quyền dùng để bán và số mục đang dùng nguồn đó.
 * Trang Nguồn hiện các số này; nút "Tải sổ giấy phép (CSV)" xuất toàn bộ để lưu hoặc gửi người duyệt.
 */
final class SoGiayPhep
{
    public const COT = ['code', 'name', 'license', 'commercial_use', 'attribution', 'url', 'so_the', 'so_bai', 'so_vi_du'];

    /** Ba truy vấn con đếm mục theo nguồn, dùng ở bảng của trang Nguồn và ở CSV. @return array<string, Builder> */
    public static function demCon(): array
    {
        return [
            'so_the' => DB::table('cards')->selectRaw('COUNT(*)')->whereColumn('cards.source_id', 'content_sources.id')->whereNull('cards.deleted_at'),
            'so_bai' => DB::table('grammar_lessons')->selectRaw('COUNT(*)')->whereColumn('grammar_lessons.source_id', 'content_sources.id')->whereNull('grammar_lessons.deleted_at'),
            'so_vi_du' => DB::table('card_examples')->selectRaw('COUNT(*)')->whereColumn('card_examples.source_id', 'content_sources.id'),
        ];
    }

    /** @return Collection<int, stdClass> */
    public static function dong(): Collection
    {
        return DB::table('content_sources')->whereNull('deleted_at')->orderBy('code')
            ->select(['code', 'name', 'license', 'commercial_use', 'attribution', 'url'])->addSelect(self::demCon())->get();
    }

    /** CSV UTF-8 có BOM (Excel mở đúng chữ có dấu), dấu phẩy ngăn cột, ô có dấu phẩy, nháy, xuống dòng thì bọc nháy kép. */
    public static function csv(): string
    {
        $ra = "\u{FEFF}".implode(',', self::COT)."\r\n";

        foreach (self::dong() as $d) {
            $ra .= implode(',', array_map(fn (string $cot) => self::o($d->{$cot} ?? ''), self::COT))."\r\n";
        }

        return $ra;
    }

    public static function tenFile(): string
    {
        return 'so-giay-phep-'.now()->format('Ymd').'.csv';
    }

    private static function o(mixed $v): string
    {
        $chu = (string) $v;

        return preg_match('/[",\r\n]/', $chu) === 1 ? '"'.str_replace('"', '""', $chu).'"' : $chu;
    }
}
