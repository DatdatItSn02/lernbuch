<?php

namespace App\Support\Ai;

use App\Models\User;
use App\Support\DichMay\KhoBanDich;
use App\Support\NoiDung;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Giải thích từ: AI viết một lần, máy chủ lưu lại cho mọi người (người dùng 26/12/2026, docs/viec-giai-thich-chung.md).
 * - Một bản cho một thẻ và một tiếng giao diện (bảng card_ai_explanations). Đã có thì trả ngay: không hỏi AI, không trừ lượt, không
 *   qua cổng AI, nên người chưa bật AI hay đã hết lượt cũng xem được. Chưa có thì đi tám chặng của HoiAi như mọi chức năng khác rồi lưu.
 * - Danh sách từ nào cũng biết trước từ nào đã có bản lưu (ai_explained của NoiDung::tomTat), để app ghi "Miễn phí" mà không sai: dấu
 *   này và lay() cùng một luật conHieuLuc().
 * - Nhiều người cùng đọc một bản, nên AI viết theo cấp của thẻ, không theo trình độ của người bấm.
 * - Thẻ đổi từ hay nghĩa thì bản chưa duyệt hết hiệu lực (lần bấm sau viết lại); bản quản trị đã duyệt thì giữ.
 * - Không ghi ai đã bấm.
 * - Không còn câu ví dụ (người dùng 01/01/2027: thẻ đã có ví dụ riêng). Bản lưu trước ngày đó còn câu ví dụ trong content, không trả ra.
 */
final class GiaiThichTu
{
    /** Hai người cùng bấm một từ chưa có bản nào: người sau chờ người trước chừng này giây, rồi dùng luôn bản vừa viết. */
    public const CHO_GIAY = 20;

    private const GIU_KHOA_GIAY = 60;

    /** App đang chạy trên máy người học còn đọc khoá này: danh sách rỗng thì khối "Thêm ví dụ" không hiện. Bỏ khi giao diện thôi đọc nó. */
    private const KHONG_VI_DU = ['examples' => []];

    /** Dấu của những gì đã gửi AI: từ và nghĩa. */
    public static function khoaNguon(string $tu, string $nghia): string
    {
        return KhoBanDich::khoa($tu."\n".$nghia);
    }

    /**
     * Bản đang dùng được của một thẻ theo tiếng giao diện: đã duyệt, hoặc còn khớp với từ và nghĩa hiện có. Không có thì null.
     *
     * @param  array<string, string>  $nghia  tiếng => nghĩa của thẻ
     * @return array{id: int, meaning: string, usage: string, common_mistakes: list<string>, examples: list<never>, reviewed: bool}|null
     */
    public static function lay(int $the, string $tu, array $nghia): ?array
    {
        $d = DB::table('card_ai_explanations')->where('card_id', $the)->where('lang', App::getLocale())->first(['id', 'content', 'src_hash', 'reviewed_at']);

        if ($d === null || ! self::conHieuLuc($d, $tu, $nghia)) {
            return null;
        }

        // Đọc lại theo khuôn: MySQL xếp lại khoá của cột JSON, và bản hỏng thì coi như chưa có
        /** @var array{meaning: string, usage: string, common_mistakes: list<string>}|null $noiDung */
        $noiDung = KhuonAi::doc('word', (string) $d->content);

        return $noiDung === null ? null : ['id' => (int) $d->id, ...$noiDung, ...self::KHONG_VI_DU, 'reviewed' => $d->reviewed_at !== null];
    }

    /**
     * Thẻ nào trong danh sách đã có bản dùng được theo tiếng giao diện (một truy vấn).
     *
     * @param  array<int, array{front: string, meanings: array<string, string>}>  $the  mã thẻ => từ và nghĩa
     * @return array<int, true>
     */
    public static function coSan(array $the): array
    {
        if ($the === []) {
            return [];
        }

        $ra = [];

        foreach (DB::table('card_ai_explanations')->where('lang', App::getLocale())->whereIn('card_id', array_keys($the))->get(['card_id', 'src_hash', 'reviewed_at']) as $d) {
            $t = $the[(int) $d->card_id];

            if (self::conHieuLuc($d, $t['front'], $t['meanings'])) {
                $ra[(int) $d->card_id] = true;
            }
        }

        return $ra;
    }

    /**
     * Người học bấm "Giải thích từ này".
     *
     * @param  stdClass  $the  dòng cards mà người này được xem, không phải thẻ tự viết
     * @return array{data: array<string, mixed>, meta: array{cached: bool, limit: int, used: int, remaining: int, reset_at: int}}
     */
    public static function hoi(User $user, stdClass $the): array
    {
        $id = (int) $the->id;
        $tu = (string) $the->front;
        $nghia = NoiDung::nghia([$id])[$id] ?? [];

        if (($co = self::traBanDaLuu($user, $id, $tu, $nghia)) !== null) {
            return $co;
        }

        $khoa = Cache::lock('ai:giai-thich:'.App::getLocale().':'.$id, self::GIU_KHOA_GIAY);
        $giu = false;

        try {
            $giu = $khoa->get();

            if (! $giu) {
                try {
                    $giu = (bool) $khoa->block(self::CHO_GIAY);
                } catch (LockTimeoutException) {
                    // Người trước hỏi quá lâu: đi tiếp như thường, bản ghi sau đè bản ghi trước
                }

                if (($co = self::traBanDaLuu($user, $id, $tu, $nghia)) !== null) {
                    return $co;
                }
            }

            $chuNghia = NoiDung::nghiaChinh($nghia);
            $kq = HoiAi::hoiKem($user, 'word', [
                'word' => $tu,
                'meaning' => $chuNghia !== '' ? $chuNghia : '?',
                'level' => self::trinhDo($the),
            ], $tu, 'card', $id);
            self::luu($id, $tu, $nghia, $kq);

            return ['data' => self::lay($id, $tu, $nghia) ?? [...$kq['data'], ...self::KHONG_VI_DU], 'meta' => $kq['meta']];
        } finally {
            if ($giu) {
                $khoa->release();
            }
        }
    }

    /** Trình độ ghi vào prompt: cấp của thẻ, chưa xếp cấp thì A1. */
    private static function trinhDo(stdClass $the): string
    {
        return NoiDung::CAP[(int) ($the->level ?? 1)] ?? 'A1';
    }

    /** @param array<string, string> $nghia */
    private static function conHieuLuc(stdClass $d, string $tu, array $nghia): bool
    {
        return $d->reviewed_at !== null || (string) $d->src_hash === self::khoaNguon($tu, NoiDung::nghiaChinh($nghia));
    }

    /**
     * Gọi hai lần có thể ra hai kết quả: trong lúc chờ khoá, người khác vừa lưu một bản.
     *
     * @phpstan-impure
     *
     * @param  array<string, string>  $nghia
     * @return array{data: array<string, mixed>, meta: array{cached: bool, limit: int, used: int, remaining: int, reset_at: int}}|null
     */
    private static function traBanDaLuu(User $user, int $id, string $tu, array $nghia): ?array
    {
        $co = self::lay($id, $tu, $nghia);

        return $co === null ? null : ['data' => $co, 'meta' => HanMucAi::meta(HanMucAi::trangThai($user, CaiDatAi::tatCa()), true)];
    }

    /**
     * Ghi bản mới, đè bản cũ đã hết hiệu lực của cùng thẻ và tiếng.
     *
     * @param  array<string, string>  $nghia
     * @param  array{data: array<string, mixed>, request_id: int, hash: string|null}  $kq
     */
    private static function luu(int $id, string $tu, array $nghia, array $kq): void
    {
        $bay = now()->getTimestamp();
        $luot = DB::table('ai_requests')->where('id', $kq['request_id'])->first(['prompt_id', 'model']);

        DB::table('card_ai_explanations')->upsert([[
            'card_id' => $id,
            'lang' => App::getLocale(),
            'content' => json_encode($kq['data'], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
            'src_hash' => self::khoaNguon($tu, NoiDung::nghiaChinh($nghia)),
            'cache_hash' => $kq['hash'],
            'prompt_id' => $luot?->prompt_id,
            'model' => $luot?->model,
            'reviewed_at' => null,
            'reviewed_by' => null,
            'created_at' => $bay,
            'created_by' => null,
            'updated_at' => $bay,
            'updated_by' => null,
        ]], ['card_id', 'lang'], ['content', 'src_hash', 'cache_hash', 'prompt_id', 'model', 'reviewed_at', 'reviewed_by', 'created_at', 'created_by', 'updated_at', 'updated_by']);
    }
}
