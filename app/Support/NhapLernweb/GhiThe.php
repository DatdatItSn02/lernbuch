<?php

namespace App\Support\NhapLernweb;

use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Ghi chủ đề và thẻ của các gói từ Lernweb (Đức–Anh đợt 10, docs/viec-de-en-dot-10.md mục 3): tách từ GoiTuVung để gói tu-chu-de
 * và cum-tu dùng chung. Thẻ là mảng do bộ đọc dựng: card_key, chu_de, front, article, gender, forms, pos, level, lektion,
 * source_topic, extra, nghia, vi_du (danh sách {de, en}), goc; tuỳ chọn note (có khoá thì ghi cột note) và giu_extra (khoá extra
 * của gói khác, giữ nguyên giá trị đang có ở thẻ). Chạy lại không nhân đôi, thẻ không đổi thì không ghi.
 */
final class GhiThe
{
    public const LO = 500;

    public const CAP = ['A1' => 1, 'A2' => 2, 'B1' => 3, 'B2' => 4, 'C1' => 5, 'C2' => 6];

    /** Loại từ của dữ liệu → loại từ Lernbuch (như AnhXa::the). Loại không có ở đây và không ở KHAC thì là "lạ". */
    public const LOAI_TU = [
        'noun_or_nominalized' => 'noun', 'noun' => 'noun', 'proper_noun' => 'noun', 'language_name' => 'noun',
        'nominalized_adjective' => 'noun', 'abbreviation' => 'noun', 'verb' => 'verb', 'adjective_or_adverb' => 'adj',
        'adjective' => 'adj', 'adverb' => 'adv', 'interrogative_adverb' => 'adv', 'adverb_or_conjunction' => 'adv',
        'expression' => 'phrase', 'verb_phrase' => 'phrase', 'greeting' => 'phrase', 'farewell' => 'phrase', 'formula' => 'phrase',
        'discourse_marker' => 'phrase',
        // Wortschatz V6 (đợt 10)
        'noun_or_nominal_phrase' => 'noun',
    ];

    /** Loại từ có trong dữ liệu, ghi thành other mà không cảnh báo. */
    public const KHAC = [
        'preposition', 'conjunction', 'numeral', 'pronoun', 'particle', 'determiner_or_pronoun', 'possessive_determiner',
        'interrogative_pronoun', 'personal_pronoun_dative', 'response_particle', 'interjection', 'conjunction_or_preposition',
        'combining_form',
    ];

    public const GIONG = ['der' => 'm', 'die' => 'f', 'das' => 'n'];

    /** Số câu ví dụ tự nhập tối đa mỗi thẻ. */
    public const VI_DU = 5;

    private ?TenTiengViet $tenViet = null;

    public function __construct(
        private readonly BaoCao $bc,
        private readonly int $bay,
        private readonly string $boThe = 'vocab',
        private readonly string $tienToKhoa = 'lw-',
        // Đức–Anh đợt 11: gói ghi hai bộ thẻ thì tên mục báo cáo thêm hậu tố (the_cau, chu_de_tang_1_mau…)
        private readonly string $hauTo = '',
    ) {}

    /**
     * @param  array<string, array<string, mixed>>  $ds  mã → {ten, sort, slug}
     * @param  callable(array<string, mixed>): ?int  $cha
     */
    public function chuDe(int $tang, array $ds, callable $cha, ?string $loai, bool $xuatBan): void
    {
        if ($ds === []) {
            return;
        }

        $cu = DB::table('topics')->where('lang', NoiDung::LANG)->whereIn('code', array_keys($ds))
            ->get(['code', 'parent_id', 'slug', 'name_vi', 'name_en', 'sort', 'status', 'deleted_at'])->keyBy('code');
        $hang = [];
        $tao = $sua = $giu = 0;
        $viet = $this->tenViet ??= TenTiengViet::doc();

        foreach ($ds as $ma => $c) {
            $ten = Str::limit((string) $c['ten'], 160, '');
            $tenVi = Str::limit($viet->ten((string) $c['ten']), 160, '');
            $d = $cu[$ma] ?? null;
            $trangThai = $xuatBan || ($d !== null && $d->status === 'published') ? 'published' : 'draft';
            $moi = ['parent_id' => $cha($c), 'slug' => Str::limit((string) $c['slug'], 160, ''), 'name_vi' => $tenVi, 'name_en' => $ten,
                'sort' => (int) $c['sort'], 'status' => $trangThai];

            if ($d !== null && $d->deleted_at === null && (int) $d->parent_id === (int) $moi['parent_id'] && $d->slug === $moi['slug']
                && $d->name_vi === $tenVi && $d->name_en === $ten && (int) $d->sort === $moi['sort'] && $d->status === $trangThai) {
                $giu++;

                continue;
            }

            $d === null ? $tao++ : $sua++;
            $hang[] = ['lang' => NoiDung::LANG, 'code' => $ma, 'depth' => $tang, 'collection' => $loai, ...$moi, 'icon' => null,
                'card_count' => 0, 'deleted_at' => null, 'created_at' => $this->bay, 'updated_at' => $this->bay];
        }

        if ($hang !== []) {
            DB::table('topics')->upsert($hang, ['lang', 'code'],
                ['parent_id', 'depth', 'collection', 'slug', 'name_vi', 'name_en', 'sort', 'status', 'deleted_at', 'updated_at']);
        }

        $this->bc->ghiNhan('chu_de_tang_'.$tang.$this->hauTo, $tao, $sua, $giu);
    }

    /** @return array<string, int> mã chủ đề → id, mọi chủ đề có mã bắt đầu bằng tiền tố của lớp */
    public function idChuDe(): array
    {
        return DB::table('topics')->where('lang', NoiDung::LANG)->where('code', 'like', $this->tienToKhoa.'%')->pluck('id', 'code')
            ->map(fn ($v) => (int) $v)->all();
    }

    /**
     * @param  list<array<string, mixed>>  $the
     * @param  array<string, int>  $chuDeId
     * @param  list<string>  $tienTo  tiền tố card_key của gói, để cảnh báo thẻ trong database không còn trong file
     */
    public function ghiThe(array $the, array $chuDeId, int $nguonId, bool $xuatBan, array $tienTo): void
    {
        $khoa = [];

        foreach (array_chunk($the, self::LO) as $lo) {
            DB::transaction(fn () => $this->ghiLo($lo, $chuDeId, $nguonId, $xuatBan));
            array_push($khoa, ...array_column($lo, 'card_key'));
        }

        $khoa = array_flip($khoa);
        $conLai = 0;

        foreach ($tienTo as $tien) {
            foreach (DB::table('cards')->where('lang', NoiDung::LANG)->whereNull('owner_user_id')->where('collection', $this->boThe)
                ->where('card_key', 'like', $tien.'%')->whereNull('deleted_at')->pluck('card_key') as $k) {
                $conLai += isset($khoa[(string) $k]) ? 0 : 1;
            }
        }

        if ($conLai > 0) {
            $this->bc->canhBao[] = "{$conLai} thẻ ".implode('*, ', $tienTo).'* trong database không còn trong file (giữ nguyên, không ẩn).';
        }
    }

    /**
     * @param  list<array<string, mixed>>  $lo
     * @param  array<string, int>  $chuDeId
     */
    private function ghiLo(array $lo, array $chuDeId, int $nguonId, bool $xuatBan): void
    {
        $cu = DB::table('cards')->where('lang', NoiDung::LANG)->whereNull('owner_user_id')->where('collection', $this->boThe)
            ->whereIn('card_key', array_column($lo, 'card_key'))
            ->get(['id', 'card_key', 'front', 'article', 'gender', 'pos', 'forms', 'level', 'level_min', 'level_max', 'lektion', 'source_topic', 'topic_id', 'extra',
                'note', 'status', 'source_id', 'version', 'published_at', 'deleted_at'])->keyBy('card_key');
        $idCu = $cu->pluck('id')->map(fn ($v) => (int) $v)->all();
        // Nghĩa các tiếng khác (tiếng Việt do gói tu-vi hay người quản trị ghi) không thuộc gói này: chỉ dùng để tính lại chữ để tìm
        $nghiaCu = $nghiaKhac = [];

        foreach (DB::table('card_translations')->whereIn('card_id', $idCu)->orderBy('lang')->get(['card_id', 'lang', 'meaning']) as $n) {
            if ((string) $n->lang === 'en') {
                $nghiaCu[(int) $n->card_id] = (string) $n->meaning;
            } else {
                $nghiaKhac[(int) $n->card_id][(string) $n->lang] = (string) $n->meaning;
            }
        }

        // Câu viết tay và câu của gói tu-vi giữ nguyên chỗ; bản dịch tiếng khác của câu tự nhập thì mang sang khi ghi lại câu đó
        $nguonTuVi = (int) DB::table('content_sources')->where('code', GoiTuVi::NGUON)->value('id');
        $viDuCu = [];
        $dichKhac = [];
        $soThuCong = [];

        foreach (DB::table('card_examples')->whereIn('card_id', $idCu)->orderBy('sort')->get(['card_id', 'sort', 'sentence', 'translations', 'is_manual', 'source_id']) as $v) {
            if ((int) $v->is_manual === 1 || ($nguonTuVi > 0 && (int) $v->source_id === $nguonTuVi)) {
                $soThuCong[(int) $v->card_id][] = (int) $v->sort;

                continue;
            }

            $dich = is_string($v->translations) ? json_decode($v->translations, true) : null;
            $dich = is_array($dich) ? $dich : [];
            $viDuCu[(int) $v->card_id][] = ['de' => (string) $v->sentence, 'en' => is_string($dich['en'] ?? null) ? $dich['en'] : null];
            $dichKhac[(int) $v->card_id][(string) $v->sentence] = array_diff_key($dich, ['en' => 0]);
        }

        $tao = $sua = $giu = 0;
        $doi = [];

        foreach ($lo as $x) {
            $d = $cu[$x['card_key']] ?? null;
            $trangThai = $xuatBan || ($d !== null && $d->status === 'published') ? 'published' : 'draft';
            $extra = $this->extraMoi($x, $d);
            $cot = [
                'front' => $x['front'], 'article' => $x['article'], 'gender' => $x['gender'], 'pos' => $x['pos'], 'forms' => $x['forms'],
                'level' => $x['level'], 'level_min' => $x['level'], 'level_max' => $x['level'], 'lektion' => $x['lektion'],
                'source_topic' => $x['source_topic'], 'topic_id' => $chuDeId[$x['chu_de']], 'extra' => $extra !== [] ? $extra : null,
                'status' => $trangThai, 'source_id' => $nguonId,
            ];

            if (array_key_exists('note', $x)) {
                $cot['note'] = $x['note'];
            }

            if ($d !== null && $d->deleted_at === null && self::giongCu($d, $cot, $nghiaCu[(int) $d->id] ?? null, $viDuCu[(int) $d->id] ?? [], $x)) {
                $giu++;

                continue;
            }

            $d === null ? $tao++ : $sua++;
            $doi[] = [
                'lang' => NoiDung::LANG, 'collection' => $this->boThe, 'card_key' => $x['card_key'], 'owner_user_id' => null, ...$cot,
                'extra' => $cot['extra'] !== null ? json_encode($cot['extra'], JSON_UNESCAPED_UNICODE) : null,
                'search_text' => Str::limit(NoiDung::chuTim($x['front'], $x['forms'], ['en' => $x['nghia'], ...($d !== null ? $nghiaKhac[(int) $d->id] ?? [] : [])]), 1500, ''),
                'version' => $d !== null ? (int) $d->version + 1 : 1,
                'published_at' => $trangThai === 'published' ? ($d !== null && $d->published_at !== null ? (int) $d->published_at : $this->bay) : null,
                'deleted_at' => null, 'created_at' => $this->bay, 'updated_at' => $this->bay, '_x' => $x,
            ];
        }

        $this->bc->ghiNhan('the'.$this->hauTo, $tao, $sua, $giu);

        if ($doi === []) {
            return;
        }

        // Mỗi lần upsert cùng một tập cột: thẻ có note và thẻ không có note ghi riêng
        foreach ([true, false] as $coNote) {
            $nhom = array_values(array_filter($doi, fn ($h) => array_key_exists('note', $h) === $coNote));

            if ($nhom === []) {
                continue;
            }

            $hang = array_map(fn ($h) => array_diff_key($h, ['_x' => 0]), $nhom);
            DB::table('cards')->upsert($hang, ['lang', 'collection', 'card_key'],
                array_values(array_diff(array_keys($hang[0]), ['lang', 'collection', 'card_key', 'owner_user_id', 'created_at'])));
        }

        $id = DB::table('cards')->where('lang', NoiDung::LANG)->whereNull('owner_user_id')->where('collection', $this->boThe)
            ->whereIn('card_key', array_column($doi, 'card_key'))->pluck('id', 'card_key')->map(fn ($v) => (int) $v)->all();
        $ids = array_values($id);
        DB::table('card_translations')->whereIn('card_id', $ids)->where('lang', 'en')->delete();
        DB::table('card_examples')->whereIn('card_id', $ids)->where('is_manual', 0)
            ->where(fn ($q) => $q->whereNull('source_id')->orWhere('source_id', '<>', $nguonTuVi))->delete();
        DB::table('word_forms')->whereIn('card_id', $ids)->where('kind', 'lemma')->delete();
        $nghia = $viDu = $dang = [];

        foreach ($doi as $h) {
            $x = $h['_x'];
            $cardId = $id[$x['card_key']];
            $nghia[] = ['card_id' => $cardId, 'lang' => 'en', 'meaning' => $x['nghia'], 'is_verified' => 0, 'source_id' => $nguonId, 'updated_at' => $this->bay];
            // Câu tự nhập lấy các số thứ tự còn trống (câu viết tay và câu của gói tu-vi giữ chỗ của nó)
            $daDung = array_flip($soThuCong[$cardId] ?? []);
            $so = 0;

            foreach ($x['vi_du'] as $v) {
                while (isset($daDung[$so])) {
                    $so++;
                }

                $dich = [...($v['en'] !== null ? ['en' => $v['en']] : []), ...($dichKhac[$cardId][$v['de']] ?? [])];
                $viDu[] = ['card_id' => $cardId, 'sort' => $so, 'sentence' => $v['de'],
                    'translations' => $dich !== [] ? json_encode($dich, JSON_UNESCAPED_UNICODE) : null,
                    'is_manual' => 0, 'source_id' => $nguonId, 'created_at' => $this->bay, 'updated_at' => $this->bay];
                $so++;
            }

            $dang[] = ['lang' => NoiDung::LANG, 'form' => Str::limit($x['goc'], 120, ''), 'card_id' => $cardId, 'kind' => 'lemma'];
        }

        DB::table('card_translations')->insert($nghia);

        if ($viDu !== []) {
            DB::table('card_examples')->insert($viDu);
        }

        DB::table('word_forms')->insertOrIgnore($dang);
    }

    /**
     * extra của bộ đọc cộng các khoá giu_extra đang có ở thẻ cũ, xếp theo khoá.
     *
     * @param  array<string, mixed>  $x
     * @return array<string, mixed>
     */
    private function extraMoi(array $x, ?object $d): array
    {
        $extra = $x['extra'];
        $giu = $x['giu_extra'] ?? [];

        if ($giu !== [] && $d !== null && is_string($d->extra)) {
            $cu = json_decode($d->extra, true);

            foreach ($giu as $k) {
                if (is_array($cu) && array_key_exists($k, $cu) && ! array_key_exists($k, $extra)) {
                    $extra[$k] = $cu[$k];
                }
            }
        }

        ksort($extra);

        return $extra;
    }

    /**
     * @param  array<string, mixed>  $cot
     * @param  list<array{de: string, en: string|null}>  $viDuCu
     * @param  array<string, mixed>  $x
     */
    private static function giongCu(object $d, array $cot, ?string $nghia, array $viDuCu, array $x): bool
    {
        foreach ($cot as $k => $v) {
            $cu = $d->{$k};

            if ($k === 'extra') {
                $cu = is_string($cu) ? json_decode($cu, true) : null;
                $cu = is_array($cu) ? $cu : null;

                if (is_array($cu)) {
                    ksort($cu);
                }

                if ($cu != $v) {
                    return false;
                }

                continue;
            }

            if ((string) ($cu ?? '') !== (string) ($v ?? '')) {
                return false;
            }
        }

        return $nghia === $x['nghia'] && $viDuCu === $x['vi_du'];
    }

    /** @param  list<int>  $ids */
    public function demLaiChuDe(array $ids): void
    {
        $dem = DB::table('cards')->whereIn('topic_id', $ids)->whereNull('owner_user_id')->where('status', 'published')->whereNull('deleted_at')
            ->groupBy('topic_id')->selectRaw('topic_id, COUNT(*) AS n')->pluck('n', 'topic_id')->all();

        foreach ($ids as $id) {
            DB::table('topics')->where('id', $id)->update(['card_count' => (int) ($dem[$id] ?? 0)]);
        }
    }

    /** @return list<string> */
    public static function dsChu(mixed $ds, int $toiDa, int $dai): array
    {
        if (! is_array($ds)) {
            return [];
        }

        $ra = array_values(array_filter(array_map(fn ($v) => is_string($v) ? Str::limit(trim($v), $dai, '') : '', $ds), fn (string $v) => $v !== ''));

        return array_slice(array_values(array_unique($ra)), 0, $toiDa);
    }

    /**
     * Câu ví dụ của một nghĩa: tối đa VI_DU câu, bỏ câu rỗng hay quá 600 ký tự (đếm vào $quaDai).
     *
     * @return list<array{de: string, en: string|null}>
     */
    public static function viDu(mixed $ds, int &$quaDai = 0): array
    {
        $ra = [];

        foreach (is_array($ds) ? $ds : [] as $v) {
            $de = is_array($v) && is_string($v['de'] ?? null) ? trim($v['de']) : '';
            $en = is_array($v) && is_string($v['en'] ?? null) && trim($v['en']) !== '' ? trim($v['en']) : null;

            if ($de === '') {
                continue;
            }

            if (mb_strlen($de) > 600 || ($en !== null && mb_strlen($en) > 600)) {
                $quaDai++;

                continue;
            }

            $ra[] = ['de' => $de, 'en' => $en];
        }

        return array_slice($ra, 0, self::VI_DU);
    }

    /** Ghi chú dùng từ: nối bằng " · ", tối đa 500 ký tự, rỗng thì null. */
    public static function ghiChu(mixed $ds): ?string
    {
        $chu = implode(' · ', self::dsChu($ds, 20, 500));

        return $chu !== '' ? Str::limit($chu, 500, '') : null;
    }

    /** IPA gọn: bỏ khoảng trắng, "/" và ngoặc vuông ở hai đầu, tối đa 120 ký tự. */
    public static function ipa(mixed $v): ?string
    {
        if (! is_string($v) || trim($v) === '') {
            return null;
        }

        $ipa = Str::limit(trim($v, " /[]\t"), 120, '');

        return $ipa !== '' ? $ipa : null;
    }

    /**
     * Số nhiều theo plural_status (Wortschatz V6): [gender đè (p) hoặc null, forms].
     *
     * @return array{0: string|null, 1: string|null}
     */
    public static function soNhieu(?string $trangThai, mixed $soNhieu): array
    {
        $chu = is_string($soNhieu) && trim($soNhieu) !== '' ? Str::limit(trim($soNhieu), 120, '') : null;

        return match ($trangThai) {
            'plural_entry' => ['p', null],
            'normally_singular' => [null, '–'],
            'full_form' => [null, $chu],
            default => [null, null],
        };
    }
}
