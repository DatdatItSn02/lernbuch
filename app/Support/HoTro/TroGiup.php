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

    /** Các bản soạn sẵn theo tiếng: câu và tiêu đề. */
    public const BAN = ['vi' => 'Câu hỏi thường gặp', 'en' => 'Frequently asked questions'];

    public const TOI_THIEU = 1;

    public const TOI_DA = 40;

    public const HOI_TOI_DA = 200;

    public const DAP_TOI_DA = 1500;

    /** Thêm faq.vi, faq.en từ FaqMau khi chưa có (chạy lại không nhân đôi, không ghi đè bản đã sửa). */
    public static function napMau(): void
    {
        $bay = now()->getTimestamp();

        foreach (self::BAN as $ma => $tieuDe) {
            if (DB::table('pages')->where('slug', 'faq.'.$ma)->exists()) {
                continue;
            }

            DB::table('pages')->insert([
                'slug' => 'faq.'.$ma, 'kind' => 'help', 'title' => $tieuDe,
                'body' => (string) json_encode($ma === 'en' ? FaqMau::CAU_EN : FaqMau::CAU, JSON_UNESCAPED_UNICODE), 'version' => '1', 'status' => 'published',
                'published_at' => $bay, 'created_at' => $bay, 'updated_at' => $bay,
            ]);
        }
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

    /** Trang của đúng một tiếng (quản trị sửa), không lùi về faq.vi. */
    public static function cuaTieng(string $ngonNgu): ?Page
    {
        return Page::query()->where('slug', 'faq.'.$ngonNgu)->whereNull('deleted_at')->first();
    }

    /**
     * Lưu danh sách câu của một bản tiếng (quản trị). Ném InvalidArgumentException khi tiếng lạ, số câu hay độ dài sai.
     *
     * @param  list<array{q: string, a: string}>  $cau
     */
    public static function luu(array $cau, ?int $nguoiSua, string $ngonNgu = 'vi'): void
    {
        if (! array_key_exists($ngonNgu, self::BAN)) {
            throw new InvalidArgumentException('Bản tiếng không hợp lệ.');
        }

        $sach = [];

        foreach ($cau as $c) {
            $q = trim($c['q']);
            $a = trim($c['a']);

            if ($q === '' || $a === '' || mb_strlen($q) > self::HOI_TOI_DA || mb_strlen($a) > self::DAP_TOI_DA) {
                throw new InvalidArgumentException('Mỗi câu cần có câu hỏi (tối đa 200 ký tự) và trả lời (tối đa 1.500 ký tự).');
            }

            $sach[] = ['q' => $q, 'a' => $a];
        }

        if (count($sach) < self::TOI_THIEU || count($sach) > self::TOI_DA) {
            throw new InvalidArgumentException('Cần từ 1 đến 40 câu.');
        }

        self::napMau();
        $p = Page::query()->where('slug', 'faq.'.$ngonNgu)->firstOrFail();
        $truoc = count(self::cacCau($p));
        $p->forceFill(['body' => (string) json_encode($sach, JSON_UNESCAPED_UNICODE), 'updated_by' => $nguoiSua])->save();
        NhatKy::ghi('tro_giup.sua', $p, ['ngon_ngu' => $ngonNgu, 'so_cau' => $truoc], ['ngon_ngu' => $ngonNgu, 'so_cau' => count($sach)]);
    }
}
