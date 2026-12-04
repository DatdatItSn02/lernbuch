<?php

namespace App\Support\Nghe;

use App\Models\User;
use App\Support\Ai\HoiAi;
use App\Support\Ai\TrinhDoAi;
use App\Support\Ai\TuChoiAi;
use App\Support\Hoc\BoThe;
use App\Support\Hoc\TheRieng;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use stdClass;

/**
 * AI rút từ của một bài nghe (G5 tuần 4, phần D; docs/viec-g5-tuan-4.md mục 1D): từ mới, động từ tách, động từ + giới từ,
 * cụm cố định, câu mẫu. Đi qua HoiAi (cổng AI, lượt ai_daily, bộ nhớ AI theo lời thoại). Người học chọn mục rồi lưu vào một
 * bộ thẻ riêng; thẻ mang dấu extra.origin = "ai" (nhãn "AI, chưa duyệt") tới khi người học sửa thẻ.
 * Nhật ký AI chỉ ghi "bài nghe #mã", không bao giờ ghi lời thoại.
 */
final class RutTu
{
    public const KY_TU_TOI_DA = 6000;

    public const CAU_TOI_THIEU = 3;

    public const LUU_TOI_DA = 30;

    /** @return array{0: string, 1: bool} văn bản, có bị cắt không */
    public static function vanBan(int $clipId): array
    {
        $chu = '';

        foreach (BaiNghe::cacCau($clipId) as $c) {
            $them = ($chu === '' ? '' : ' ').(string) $c['text'];

            if (mb_strlen($chu.$them) > self::KY_TU_TOI_DA) {
                return [$chu, true];
            }

            $chu .= $them;
        }

        return [$chu, false];
    }

    /**
     * @return array{items: list<array{i: int, de: string, type: string, article: string, forms: string, vi: string, example_de: string, example_vi: string, have: bool}>, truncated: bool, meta: array<string, mixed>}
     */
    public static function goiY(User $user, stdClass $bai): array
    {
        if (count(BaiNghe::cacCau((int) $bai->id)) < self::CAU_TOI_THIEU) {
            throw new TuChoiAi('rut_tu_ngan', 422);
        }

        [$chu, $cat] = self::vanBan((int) $bai->id);
        $cap = $bai->level !== null ? (int) $bai->level : null;
        $kq = HoiAi::hoi($user, 'extract', ['text' => $chu, 'level' => TrinhDoAi::cua($user, $cap)], 'bài nghe #'.$bai->id, 'listening_clip', (int) $bai->id);
        $gon = self::gon($chu);
        $daCo = DB::table('cards')->where('owner_user_id', $user->id)->whereNull('deleted_at')->pluck('front')
            ->map(fn ($f) => mb_strtolower((string) $f, 'UTF-8'))->flip();
        $ra = [];
        $thay = [];

        /** @var list<array<string, mixed>> $muc */
        $muc = $kq['data']['items'] ?? [];

        foreach ($muc as $i => $m) {
            $de = TheRieng::sach($m['de'] ?? null);

            if ($de === null || isset($thay[mb_strtolower($de, 'UTF-8')])) {
                continue;
            }

            $thay[mb_strtolower($de, 'UTF-8')] = true;
            $article = in_array($m['article'] ?? '', ['der', 'die', 'das'], true) ? (string) $m['article'] : '';
            $viDu = TheRieng::sach($m['example_de'] ?? null);
            $coViDu = $viDu !== null && str_contains($gon, self::gon($viDu));
            $front = TheRieng::ghepMaoTu($de, $article !== '' ? $article : null);
            $ra[] = [
                'i' => (int) $i, 'de' => $de, 'type' => (string) ($m['type'] ?? 'word'), 'article' => $article,
                'forms' => (string) (TheRieng::sach($m['forms'] ?? null) ?? ''), 'vi' => (string) (TheRieng::sach($m['vi'] ?? null) ?? ''),
                'example_de' => $coViDu ? (string) $viDu : '', 'example_vi' => $coViDu ? (string) (TheRieng::sach($m['example_vi'] ?? null) ?? '') : '',
                'have' => isset($daCo[mb_strtolower($front, 'UTF-8')]),
            ];
        }

        return ['items' => $ra, 'truncated' => $cat, 'meta' => $kq['meta']];
    }

    /**
     * Lưu các mục đã chọn vào bộ mới ($boId null) hoặc bộ có sẵn. Gợi ý lấy lại từ bộ nhớ AI (không trừ lượt).
     *
     * @param  list<array{i: int, de: string}>  $chon
     * @return array{deck_id: int, slug: string, saved: int, skipped: int}
     */
    public static function luu(User $user, stdClass $bai, array $chon, ?int $boId, ?string $tenBo, string $tieng): array
    {
        $goiY = collect(self::goiY($user, $bai)['items'])->keyBy('i');
        $muc = [];

        foreach ($chon as $k => $c) {
            $g = $goiY->get($c['i']) ?? throw ValidationException::withMessages(["items.{$k}.i" => __('validation.exists', ['attribute' => 'i'])]);

            if ($g['de'] !== $c['de']) {
                throw new TuChoiAi('rut_tu_doi', 409);
            }

            $muc[$c['i']] = $g;
        }

        return DB::transaction(function () use ($user, $bai, $muc, $boId, $tenBo, $tieng): array {
            $bo = $boId === null
                ? BoThe::tao($user, mb_substr($tenBo ?? 'Bài nghe: '.$bai->title, 0, BoThe::TEN_TOI_DA), null)
                : BoThe::lay($user, $boId);
            $luu = 0;
            $boQua = 0;

            foreach ($muc as $g) {
                if ($g['have']) {
                    $boQua++;

                    continue;
                }

                $id = TheRieng::tao($user, $bo, [
                    'front' => $g['de'], 'article' => $g['article'] !== '' ? $g['article'] : null, 'forms' => $g['forms'] !== '' ? $g['forms'] : null,
                    'meaning' => $g['vi'], 'example' => $g['example_de'] !== '' ? $g['example_de'] : null,
                    'example_meaning' => $g['example_vi'] !== '' ? $g['example_vi'] : null,
                ], $tieng);
                DB::table('cards')->where('id', $id)->update(['extra' => json_encode(['origin' => 'ai', 'clip_id' => (int) $bai->id])]);
                $luu++;
            }

            return ['deck_id' => (int) $bo->id, 'slug' => BoThe::slug((int) $bo->id), 'saved' => $luu, 'skipped' => $boQua];
        });
    }

    /** Có phải thẻ AI chưa duyệt (extra.origin = ai). */
    public static function laThe(mixed $extra): bool
    {
        $j = is_string($extra) ? json_decode($extra, true) : null;

        return is_array($j) && ($j['origin'] ?? null) === 'ai';
    }

    private static function gon(string $chu): string
    {
        return mb_strtolower(trim((string) preg_replace('/\s+/u', ' ', $chu)), 'UTF-8');
    }
}
