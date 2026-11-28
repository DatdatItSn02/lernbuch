<?php

namespace App\Support\HoTro;

use App\Models\Page;
use App\Support\NhatKy;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Câu hỏi thường gặp: một trang pages cho mỗi ngôn ngữ (slug faq.<mã>), body là JSON [{"q", "a"}]. App lấy theo ngôn ngữ
 * giao diện, thiếu thì lùi về faq.vi. Quản trị sửa ở trang Trợ giúp (content.edit).
 */
final class TroGiup
{
    public const SLUG_MAC_DINH = 'faq.vi';

    public const TOI_THIEU = 1;

    public const TOI_DA = 40;

    public const HOI_TOI_DA = 200;

    public const DAP_TOI_DA = 1500;

    /** Thêm faq.vi từ FaqMau khi chưa có (chạy lại không nhân đôi, không ghi đè bản đã sửa). */
    public static function napMau(): void
    {
        if (DB::table('pages')->where('slug', self::SLUG_MAC_DINH)->exists()) {
            return;
        }

        $bay = now()->getTimestamp();
        DB::table('pages')->insert([
            'slug' => self::SLUG_MAC_DINH, 'kind' => 'help', 'title' => 'Câu hỏi thường gặp',
            'body' => (string) json_encode(FaqMau::CAU, JSON_UNESCAPED_UNICODE), 'version' => '1', 'status' => 'published',
            'published_at' => $bay, 'created_at' => $bay, 'updated_at' => $bay,
        ]);
    }

    /** @return list<array{q: string, a: string}> */
    public static function cacCau(Page $p): array
    {
        $ds = json_decode($p->body, true);
        $ra = [];

        foreach (is_array($ds) ? $ds : [] as $c) {
            if (is_array($c) && is_string($c['q'] ?? null) && is_string($c['a'] ?? null)) {
                $ra[] = ['q' => $c['q'], 'a' => $c['a']];
            }
        }

        return $ra;
    }

    /** Trang đã xuất bản theo ngôn ngữ, thiếu thì faq.vi; không có thì null. */
    public static function trang(string $ngonNgu): ?Page
    {
        foreach (array_unique(['faq.'.$ngonNgu, self::SLUG_MAC_DINH]) as $slug) {
            $p = Page::query()->where('slug', $slug)->where('status', 'published')->whereNull('deleted_at')->first();

            if ($p !== null) {
                return $p;
            }
        }

        return null;
    }

    /** @return array{title: string, items: list<array{q: string, a: string}>, updated_at: int|null}|null */
    public static function choApp(string $ngonNgu): ?array
    {
        $p = self::trang($ngonNgu);

        return $p === null ? null : ['title' => $p->title, 'items' => self::cacCau($p), 'updated_at' => $p->updated_at];
    }

    /**
     * Lưu danh sách câu của faq.vi (quản trị). Ném InvalidArgumentException khi số câu hay độ dài sai.
     *
     * @param  list<array{q: string, a: string}>  $cau
     */
    public static function luu(array $cau, ?int $nguoiSua): void
    {
        $sach = [];

        foreach ($cau as $c) {
            $q = trim((string) ($c['q'] ?? ''));
            $a = trim((string) ($c['a'] ?? ''));

            if ($q === '' || $a === '' || mb_strlen($q) > self::HOI_TOI_DA || mb_strlen($a) > self::DAP_TOI_DA) {
                throw new InvalidArgumentException('Mỗi câu cần có câu hỏi (tối đa 200 ký tự) và trả lời (tối đa 1.500 ký tự).');
            }

            $sach[] = ['q' => $q, 'a' => $a];
        }

        if (count($sach) < self::TOI_THIEU || count($sach) > self::TOI_DA) {
            throw new InvalidArgumentException('Cần từ 1 đến 40 câu.');
        }

        self::napMau();
        $p = Page::query()->where('slug', self::SLUG_MAC_DINH)->firstOrFail();
        $truoc = count(self::cacCau($p));
        $p->forceFill(['body' => (string) json_encode($sach, JSON_UNESCAPED_UNICODE), 'updated_by' => $nguoiSua])->save();
        NhatKy::ghi('tro_giup.sua', $p, ['so_cau' => $truoc], ['so_cau' => count($sach)]);
    }
}
