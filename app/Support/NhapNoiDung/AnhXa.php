<?php

namespace App\Support\NhapNoiDung;

use App\Support\NhapLernbuch\BoNhapLernbuch;
use App\Support\NoiDung;
use stdClass;

/**
 * Đổi một mục của file lernbuch-import thành dòng sẽ ghi (hàm thuần, không đọc database). Tham chiếu giữa các mục ghi bằng
 * khoá, có tiền tố "_" (vd "_chu_de" là mã chủ đề nhỏ), vì lúc chạy thử dòng đích có thể chưa có id; GhiNhap đổi sang id.
 */
final class AnhXa
{
    public const CAP = ['A1' => 1, 'A2' => 2, 'B1' => 3, 'B2' => 4, 'C1' => 5, 'C2' => 6];

    public const NHOM_MOI = ['code' => 'n-moi', 'slug' => 'noi-dung-moi', 'name_vi' => 'Nội dung mới'];

    private const LOAI_TU = ['noun', 'verb', 'adj', 'adv', 'phrase'];

    /** Tên loại từ kiểu Lernbuch cũ, để dùng lại BoNhapLernbuch::cacDang (số nhiều, dạng chia). */
    private const LOAI_TU_CU = ['noun' => 'Noun', 'verb' => 'Verb', 'adj' => 'Adj', 'adv' => 'Adv.', 'phrase' => 'Phrase'];

    /** Mã chủ đề vừa của một chủ đề gốc trong file. */
    public static function maChuDe(string $khoa): string
    {
        return 'n'.sprintf('%08x', crc32($khoa));
    }

    /** Mã chủ đề nhỏ: chủ đề trong file + loại thẻ. */
    public static function maChuDeNho(string $khoa, string $loai): string
    {
        return self::maChuDe($khoa).'.'.BoNhapLernbuch::DUOI_LOAI[$loai];
    }

    /**
     * @return array{dong: array<string, mixed>, con: array{dich: array<string, string>, vi_du: list<array{sentence: string, translations: array<string, string>, is_manual: int}>, dang: list<array{string, string}>, giai: array<string, string>}}
     */
    public static function the(stdClass $c, string $maChuDeNho, string $goc = 'vi'): array
    {
        $front = (string) $c->front;
        $dau = mb_strtolower(explode(' ', $front, 2)[0]);
        $maoTu = in_array($dau, ['der', 'die', 'das'], true) && str_contains($front, ' ') ? $dau : null;
        $pos = isset($c->pos) ? (in_array($c->pos, self::LOAI_TU, true) ? (string) $c->pos : 'other') : null;
        $forms = null;

        if (isset($c->forms) && $c->forms instanceof stdClass && get_object_vars($c->forms) !== []) {
            $forms = implode(' · ', array_map('strval', array_values(get_object_vars($c->forms))));
        } elseif (isset($c->plural)) {
            $forms = (string) $c->plural;
        }

        if ($pos === 'noun' && isset($c->plural)) {
            $forms = (string) $c->plural;
        }

        $extra = array_filter([
            'lemma' => $c->lemma ?? null,
            'tags' => isset($c->tags) && $c->tags !== [] ? array_values($c->tags) : null,
            'source_ref' => $c->source_ref ?? null,
            'origin' => $c->origin ?? null,
        ], fn ($v) => $v !== null);
        $dich = array_filter([
            'vi' => implode('; ', $c->meanings->vi ?? []),
            'en' => implode('; ', $c->meanings->en ?? []),
        ], fn ($v) => $v !== '');
        $viDu = array_map(fn (stdClass $v) => [
            'sentence' => (string) $v->de,
            // Đức–Anh đợt 1b: tiếng nào có trong file thì ghi tiếng đó
            'translations' => self::cacTieng($v),
            'is_manual' => $v->origin === 'written' ? 1 : 0,
        ], array_values($c->examples));
        $dang = BoNhapLernbuch::cacDang((string) $c->collection, $front, $forms, $pos !== null ? (self::LOAI_TU_CU[$pos] ?? 'Other') : null);

        if (isset($c->lemma) && $c->lemma !== '') {
            $l = mb_strtolower(NoiDung::catDauCau((string) $c->lemma));

            if (! in_array([$l, 'lemma'], $dang, true)) {
                $dang[] = [$l, 'lemma'];
            }
        }

        return [
            'dong' => [
                'collection' => (string) $c->collection, 'card_key' => (string) $c->key, '_chu_de' => $maChuDeNho,
                'front' => $front, 'article' => $maoTu, 'gender' => isset($c->gender) ? ($c->gender === 'pl' ? 'p' : (string) $c->gender) : null,
                'pos' => $pos, 'forms' => $forms, 'level' => self::CAP[(string) $c->level],
                'note' => self::theoGoc($c, 'note', $goc), 'extra' => $extra,
                // Đức–Anh đợt 1b: file tiếng Anh không có ghi chú thì không đụng ghi chú đang có của thẻ
                '_giu_note' => $goc !== 'vi' && self::theoGoc($c, 'note', $goc) === null,
                'search_text' => NoiDung::chuTim($front, $forms, $dich),
            ],
            // Việc từ, nghe, đọc D1: lời giải thích theo tiếng (card_translations.note); file không có thì không đụng
            'con' => ['dich' => $dich, 'vi_du' => $viDu, 'dang' => $dang, 'giai' => isset($c->explain) && $c->explain instanceof stdClass
                ? array_filter(array_map(fn ($v) => trim((string) $v), get_object_vars($c->explain)), fn (string $v) => $v !== '') : []],
        ];
    }

    /**
     * Khối của bài: text tách theo dòng trống (bỏ dấu ** vì app tự tô đậm thuật ngữ), example, table (ô [chữ, 1, 1]).
     *
     * @param  list<stdClass>  $khoi
     * @return list<array<string, mixed>>
     */
    public static function khoi(array $khoi, string $goc = 'vi'): array
    {
        $ra = [];

        foreach ($khoi as $k) {
            if ($k->type === 'text') {
                foreach (preg_split('/\R\s*\R/u', str_replace('**', '', (string) $k->md)) ?: [] as $doan) {
                    if (trim($doan) !== '') {
                        $ra[] = ['t' => 'p', 'x' => trim($doan)];
                    }
                }
            } elseif ($k->type === 'example') {
                $ra[] = ['t' => 'ex', 'x' => (string) $k->de, 'L' => self::cacTieng($k)];
            } else {
                $ra[] = ['t' => 'tbl', 'rows' => array_map(fn (array $hang) => array_map(fn ($o) => [(string) $o, 1, 1], $hang), $k->rows)];
            }
        }

        return $ra;
    }

    /** @return array<string, mixed> */
    public static function bai(stdClass $g, string $maChuong, int $thuTu, string $goc = 'vi'): array
    {
        return [
            'slug' => (string) $g->key, 'title' => (string) self::theoGoc($g, 'title', $goc), 'level' => self::CAP[(string) $g->level],
            'blocks' => self::khoi($g->blocks, $goc), '_chuong' => $maChuong, 'sort' => 90000 + $thuTu, 'base_lang' => $goc,
        ];
    }

    /**
     * Câu bài tập: choice → mc, gap → fill, order → order (mảnh câu xếp theo bảng chữ cái), translate → fill có nhãn.
     *
     * @return array<string, mixed>
     */
    public static function cau(stdClass $x, int $thuTu, string $goc = 'vi'): array
    {
        $de = str_replace('___', '____', (string) $x->prompt);
        $dapAn = array_map('strval', $x->answers);
        $extra = [];
        $kieu = ['choice' => 'mc', 'gap' => 'fill', 'order' => 'order', 'translate' => 'fill'][(string) $x->type];

        if ($x->type === 'order') {
            $dapAn = array_map(fn ($a) => (string) preg_replace('/[.!?]+$/u', '', trim($a)), $dapAn);
            $manh = preg_split('/\s+/u', $dapAn[0]) ?: [];
            sort($manh, SORT_STRING);
            $extra = ['label' => mb_substr($de, 0, 160), 'tokens' => $manh];
            $de = '';
        } elseif ($x->type === 'translate') {
            $extra = ['label' => $goc === 'en' ? 'Translate into German' : 'Dịch sang tiếng Đức'];
        }

        return [
            'sig' => (string) $x->key, 'kind' => $kieu, 'prompt' => $de, 'answers' => array_values($dapAn),
            'choices' => $x->type === 'choice' ? array_map('strval', $x->choices) : null,
            'explanation' => self::theoGoc($x, 'explain', $goc),
            'extra' => $extra !== [] ? $extra : null, '_bo' => (string) $x->set, 'sort' => $thuTu, '_goc' => $goc,
        ];
    }

    /** @return array<string, mixed> */
    public static function dongTu(stdClass $v): array
    {
        $p = $v->conjugation->praesens;
        $perf = (string) $v->conjugation->perfekt;

        return [
            'infinitive' => (string) $v->infinitive, 'level' => self::CAP[(string) $v->level],
            'meanings' => array_filter(['vi' => implode('; ', $v->meanings_vi ?? []), 'en' => implode('; ', $v->meanings_en ?? [])], fn (string $n) => $n !== ''),
            'form_du' => (string) $p->du, 'form_er' => (string) $p->er,
            'preterite' => (string) $v->conjugation->praeteritum, 'perfect' => $perf,
            'auxiliary' => match (true) {
                str_starts_with($perf, 'hat ') => 'haben',
                str_starts_with($perf, 'ist ') => 'sein',
                default => null,
            },
            'conjugation' => ['pres' => [(string) $p->ich, (string) $p->du, (string) $p->er, (string) $p->wir, (string) $p->ihr, (string) $p->sie]],
        ];
    }

    /**
     * Tên chủ đề (Đức–Anh đợt 1b): name_vi là cột bắt buộc nên file chỉ có tiếng Anh thì nhận bản tiếng Anh.
     *
     * @return array{name_vi: string, name_en: string|null}
     */
    public static function tenChuDe(stdClass $t): array
    {
        $vi = isset($t->title_vi) && trim((string) $t->title_vi) !== '' ? (string) $t->title_vi : null;
        $en = isset($t->title_en) && trim((string) $t->title_en) !== '' ? (string) $t->title_en : null;

        return ['name_vi' => (string) ($vi ?? $en), 'name_en' => $en];
    }

    /**
     * Bản dịch theo tiếng của một câu (vi, en), chỉ tiếng có trong file.
     *
     * @return array<string, string>
     */
    public static function cacTieng(stdClass $o): array
    {
        $ra = [];

        foreach (['vi', 'en'] as $l) {
            if (isset($o->{$l}) && trim((string) $o->{$l}) !== '') {
                $ra[$l] = (string) $o->{$l};
            }
        }

        return $ra;
    }

    /** Trường <ten>_<tiếng gốc>, không có thì trường của tiếng kia, không có nữa thì null. */
    private static function theoGoc(stdClass $o, string $ten, string $goc): ?string
    {
        foreach ([$goc, $goc === 'vi' ? 'en' : 'vi'] as $l) {
            $v = $o->{"{$ten}_{$l}"} ?? null;

            if (is_string($v) && trim($v) !== '') {
                return $v;
            }
        }

        return null;
    }
}
