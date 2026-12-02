<?php

namespace App\Support\DichMay;

use App\Support\LuyenTap\BaiTap;
use App\Support\LuyenTap\NguPhap;
use App\Support\NoiDung;
use Generator;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Gom các chuỗi nội dung chỉ có tiếng Việt của nội dung đang xuất bản, theo thứ tự dịch (docs/viec-g3-tuan-3.md, mục 1.4).
 * Phần đã có sẵn tiếng Anh (khối có L, nghĩa thẻ, câu ví dụ, động từ) không bao giờ vào đây.
 */
final class NguonDich
{
    /** Các loại chuỗi, theo thứ tự dịch; nhãn tiếng Việt cho trang quản trị. */
    public const LOAI = [
        'grammar_text' => 'Bài ngữ pháp: đoạn văn, tiêu đề',
        'grammar_cell' => 'Bài ngữ pháp: ô bảng',
        'ex_explanation' => 'Câu bài tập: giải thích',
        'ex_label' => 'Câu bài tập: nhãn dạng câu',
        'ex_instr' => 'Câu bài tập: lời dặn',
        'set_title' => 'Bộ bài: tên',
        'set_group' => 'Bộ bài: tên nhóm',
        'set_note' => 'Bộ bài: ghi chú',
        'ex_hint' => 'Câu bài tập: gợi ý',
        'ex_prompt' => 'Câu bài tập: đề (phần trong ngoặc)',
        'card_tip' => 'Thẻ từ: mẹo',
        'card_note' => 'Thẻ từ: ghi chú',
        'tao_tay' => 'Tạo tay',
    ];

    /** Khối bài ngữ pháp có chữ trong trường x. */
    public const KHOI_CO_X = ['h2', 'h3', 'p', 'li', 'tip', 'recap', 'note'];

    /**
     * Đổi từng chuỗi của một khối bài ngữ pháp qua $doi(chuỗi, kind) (kind: grammar_text, grammar_cell) và trả khối mới.
     * Khối ex có L (đã có bản dịch theo thứ tiếng) giữ nguyên; tr chỉ đổi khi khối không có L.
     *
     * @param  array<string, mixed>  $k
     * @param  callable(string, string): string  $doi
     * @return array<string, mixed>
     */
    public static function doiKhoi(array $k, callable $doi): array
    {
        $t = $k['t'] ?? null;

        if (in_array($t, self::KHOI_CO_X, true) && is_string($k['x'] ?? null)) {
            $k['x'] = $doi($k['x'], 'grammar_text');
        } elseif ($t === 'kv') {
            foreach (['k', 'x'] as $truong) {
                if (is_string($k[$truong] ?? null)) {
                    $k[$truong] = $doi($k[$truong], 'grammar_text');
                }
            }
        } elseif ($t === 'ex' && ! isset($k['L']) && is_string($k['tr'] ?? null)) {
            $k['tr'] = $doi($k['tr'], 'grammar_text');
        } elseif ($t === 'tbl' && is_array($k['rows'] ?? null)) {
            foreach ($k['rows'] as $i => $hang) {
                foreach (is_array($hang) ? $hang : [] as $j => $o) {
                    if (is_array($o) && is_string($o[0] ?? null)) {
                        $k['rows'][$i][$j][0] = $doi($o[0], 'grammar_cell');
                    }
                }
            }
        }

        return $k;
    }

    /** Đề bài chỉ có tiếng Việt trong ngoặc đơn: bỏ hết các đoạn (...) thì phần còn lại không còn chữ Việt. */
    public static function deTrongNgoac(string $de): bool
    {
        return KhoBanDich::laTiengViet($de) && ! KhoBanDich::laTiengViet(self::boNgoac($de));
    }

    /** Chuỗi đã bỏ mọi đoạn trong ngoặc đơn (kể cả ngoặc lồng). */
    public static function boNgoac(string $chu): string
    {
        do {
            $truoc = $chu;
            $chu = (string) preg_replace('/\([^()]*\)/u', '', $chu);
        } while ($chu !== $truoc);

        return $chu;
    }

    /**
     * Mọi chuỗi tiếng Việt của nội dung đang xuất bản, theo thứ tự LOAI (chưa bỏ trùng).
     *
     * @return Generator<int, array{kind: string, ref: string, text: string}>
     */
    public static function tatCa(?string $loai = null): Generator
    {
        $cac = $loai !== null ? [$loai] : array_keys(self::LOAI);

        foreach ($cac as $kind) {
            yield from match ($kind) {
                'grammar_text', 'grammar_cell' => self::cuaBai($kind),
                'ex_explanation' => self::cuaCau('explanation', $kind),
                'ex_hint' => self::cuaCau('hint', $kind),
                'ex_prompt' => self::cuaCau('prompt', $kind),
                'ex_label' => self::cuaCau('extra', $kind, 'label'),
                'ex_instr' => self::cuaCau('extra', $kind, 'instr'),
                'set_title' => self::cuaBo('title', $kind, 'title_en'),
                'set_group' => self::cuaBo('group_name', $kind, 'group_name_en'),
                'set_note' => self::cuaBo('description', $kind),
                'card_tip' => self::cuaThe('tip', $kind),
                'card_note' => self::cuaThe('note', $kind),
                default => [],
            };
        }
    }

    /**
     * Chuỗi còn phải dịch sang $lang: bỏ trùng theo khoá, bỏ chuỗi đã có dòng trong content_translations (duyệt hay chưa).
     *
     * @return list<array{kind: string, ref: string, text: string, khoa: string}>
     */
    public static function canDich(string $lang, ?string $loai = null): array
    {
        $da = array_flip(DB::table('content_translations')->where('lang', $lang)->pluck('src_hash')->map(fn ($h) => (string) $h)->all());
        $ra = [];

        foreach (self::tatCa($loai) as $c) {
            $khoa = KhoBanDich::khoa($c['text']);

            if (isset($da[$khoa])) {
                continue;
            }

            $da[$khoa] = true;
            $ra[] = $c + ['khoa' => $khoa];
        }

        return $ra;
    }

    /** @return Generator<int, array{kind: string, ref: string, text: string}> */
    private static function cuaBai(string $kind): Generator
    {
        foreach (NguPhap::cacBai()->orderBy('sort')->orderBy('id')->get(['slug', 'blocks']) as $b) {
            $khoi = json_decode((string) $b->blocks, true);
            $gap = [];

            foreach (is_array($khoi) ? $khoi : [] as $k) {
                if (is_array($k)) {
                    self::doiKhoi($k, function (string $chu, string $loai) use (&$gap): string {
                        $gap[] = [$loai, $chu];

                        return $chu;
                    });
                }
            }

            foreach ($gap as [$loai, $chu]) {
                if ($loai === $kind && KhoBanDich::laTiengViet($chu)) {
                    yield ['kind' => $kind, 'ref' => (string) $b->slug, 'text' => $chu];
                }
            }
        }
    }

    /** Bộ bài người dùng tiếng khác thấy được: đang xuất bản, không phải bộ chỉ cho người học qua tiếng Việt. */
    private static function cacBo(): Builder
    {
        return DB::table('exercise_sets')->where('exercise_sets.lang', NoiDung::LANG)->where('exercise_sets.base_lang', BaiTap::BASE_LANG)
            ->where('exercise_sets.status', 'published')->whereNull('exercise_sets.deleted_at')
            ->where(fn (Builder $w) => $w->whereNull('exercise_sets.needs_base_lang')->orWhere('exercise_sets.needs_base_lang', '<>', BaiTap::BASE_LANG));
    }

    /** @return Generator<int, array{kind: string, ref: string, text: string}> */
    private static function cuaCau(string $cot, string $kind, ?string $khoaExtra = null): Generator
    {
        $q = self::cacBo()->join('exercises', 'exercises.set_id', '=', 'exercise_sets.id')
            ->where('exercises.status', 'published')->whereNull('exercises.deleted_at')->whereNotNull('exercises.'.$cot)
            ->orderBy('exercise_sets.sort')->orderBy('exercise_sets.id')->orderBy('exercises.sort')->orderBy('exercises.id');

        foreach ($q->select(['exercise_sets.slug', 'exercises.'.$cot.' as chu'])->cursor() as $e) {
            $chu = (string) $e->chu;

            if ($khoaExtra !== null) {
                $x = json_decode($chu, true);
                $chu = is_array($x) && is_string($x[$khoaExtra] ?? null) ? $x[$khoaExtra] : '';
            }

            $hop = $kind === 'ex_prompt' ? self::deTrongNgoac($chu) : KhoBanDich::laTiengViet($chu);

            if ($hop) {
                yield ['kind' => $kind, 'ref' => (string) $e->slug, 'text' => $chu];
            }
        }
    }

    /** @return Generator<int, array{kind: string, ref: string, text: string}> */
    private static function cuaBo(string $cot, string $kind, ?string $cotAnh = null): Generator
    {
        $q = self::cacBo()->whereNotNull($cot)->orderBy('sort')->orderBy('id');

        if ($cotAnh !== null) {
            $q->where(fn (Builder $w) => $w->whereNull($cotAnh)->orWhere($cotAnh, ''));
        }

        foreach ($q->get(['slug', $cot]) as $b) {
            $chu = (string) $b->{$cot};

            if (KhoBanDich::laTiengViet($chu)) {
                yield ['kind' => $kind, 'ref' => (string) $b->slug, 'text' => $chu];
            }
        }
    }

    /** @return Generator<int, array{kind: string, ref: string, text: string}> */
    private static function cuaThe(string $cot, string $kind): Generator
    {
        $q = DB::table('cards')->where('lang', NoiDung::LANG)->whereNull('owner_user_id')->where('status', 'published')
            ->whereNull('deleted_at')->whereNotNull($cot)->orderBy('id');

        foreach ($q->select(['card_key', $cot.' as chu'])->cursor() as $t) {
            $chu = (string) $t->chu;

            if (KhoBanDich::laTiengViet($chu)) {
                yield ['kind' => $kind, 'ref' => (string) $t->card_key, 'text' => $chu];
            }
        }
    }
}
