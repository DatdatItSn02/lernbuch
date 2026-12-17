<?php

namespace App\Support\NhapLernweb;

use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Gói tu-vung (Đức–Anh đợt 1, docs/viec-de-en-dot-1.md phần C): 8.495 từ của raw_v7/vocabulary_forms.json thành cây chủ đề
 * cấp → chương → bài (và gói từ thêm theo cấp) và thẻ vocab nghĩa tiếng Anh. Chạy lại không nhân đôi: khoá theo form_id.
 */
final class GoiTuVung
{
    private const LO = 500;

    private const NGUON = 'lernweb-kurs';

    private const NGUON_IPA = 'wiktionary-de';

    private const CAP = ['A1' => 1, 'A2' => 2, 'B1' => 3, 'B2' => 4, 'C1' => 5, 'C2' => 6];

    /** Loại từ của dữ liệu → loại từ Lernbuch (như AnhXa::the). Loại không có ở đây và không ở KHAC thì là "lạ". */
    private const LOAI_TU = [
        'noun_or_nominalized' => 'noun', 'noun' => 'noun', 'proper_noun' => 'noun', 'language_name' => 'noun',
        'nominalized_adjective' => 'noun', 'abbreviation' => 'noun', 'verb' => 'verb', 'adjective_or_adverb' => 'adj',
        'adjective' => 'adj', 'adverb' => 'adv', 'interrogative_adverb' => 'adv', 'adverb_or_conjunction' => 'adv',
        'expression' => 'phrase', 'verb_phrase' => 'phrase', 'greeting' => 'phrase', 'farewell' => 'phrase', 'formula' => 'phrase',
        'discourse_marker' => 'phrase',
    ];

    /** Loại từ có trong dữ liệu, ghi thành other mà không cảnh báo. */
    private const KHAC = [
        'preposition', 'conjunction', 'numeral', 'pronoun', 'particle', 'determiner_or_pronoun', 'possessive_determiner',
        'interrogative_pronoun', 'personal_pronoun_dative', 'response_particle', 'interjection', 'conjunction_or_preposition',
    ];

    private const GIONG = ['der' => 'm', 'die' => 'f', 'das' => 'n'];

    private BaoCao $bc;

    private string $raw;

    private int $bay;

    /** @var array<string, array{level: string, title_de: string, title_en: string, bai: array<string, string>}> mã chương → thông tin */
    private array $chuong = [];

    /** @param  array{ghi: bool, ban_nhap: bool, nguon_ma: string|null}  $tuyChon */
    public function __construct(private readonly string $thuMuc, private readonly array $tuyChon) {}

    public function chay(): BaoCao
    {
        $this->raw = NhapLernweb::thuMucRaw($this->thuMuc);
        $this->bc = new BaoCao('tu-vung', $this->raw);
        $this->bay = time();
        $ghi = $this->tuyChon['ghi'];

        $maNguon = $this->tuyChon['nguon_ma'] ?? self::NGUON;
        // Xem trước nguồn, chưa ghi: file hỏng thì không để lại nguồn nào
        $nguon = NguonMacDinh::bao($maNguon, false) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\" (Quản trị → Nguồn).");
        $ipa = NguonMacDinh::bao(self::NGUON_IPA, false);

        foreach ([$nguon, $ipa] as $n) {
            if ($n !== null) {
                $this->bc->nguon[] = "{$n['code']} (".($n['tao_moi'] ? ($ghi ? 'vừa tạo' : 'sẽ tạo') : 'đã có').", quyền dùng {$n['commercial_use']})";
            }
        }

        $xuatBan = ! $this->tuyChon['ban_nhap'] && NguonMacDinh::duocXuatBan($nguon['commercial_use']);

        if (! $this->tuyChon['ban_nhap'] && ! $xuatBan) {
            $this->bc->canhBao[] = "Nguồn {$nguon['code']} có quyền dùng \"{$nguon['commercial_use']}\": ghi nháp, không xuất bản.";
        }

        $this->napChuong();
        [$the, $chuDe] = $this->docThe();

        if ($this->bc->coLoi() || ! $ghi) {
            return $this->bc;
        }

        $nguon = NguonMacDinh::bao($maNguon, true) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\".");
        NguonMacDinh::bao(self::NGUON_IPA, true);
        $chuDeId = $this->ghiChuDe($chuDe, $xuatBan);
        $this->ghiThe($the, $chuDeId, (int) $nguon['id'], $xuatBan);
        $this->demLaiChuDe(array_values($chuDeId));

        DB::table('audit_logs')->insert([
            'actor_id' => null, 'action' => 'noi_dung.nhap_lernweb',
            'changes' => json_encode(['after' => ['goi' => 'tu-vung', 'ghi' => $this->bc->ghi]], JSON_UNESCAPED_UNICODE),
            'created_at' => $this->bay,
        ]);
        $this->bc->daGhiVao = true;

        return $this->bc;
    }

    /** Đọc meta và tiêu đề bài (K01A · …) của mọi file chương. */
    private function napChuong(): void
    {
        foreach (glob($this->raw.'/chapters/K*.json') ?: [] as $tep) {
            $d = json_decode((string) file_get_contents($tep), true);
            $meta = is_array($d) ? ($d['meta'] ?? null) : null;

            if (! is_array($meta) || ! is_string($meta['id'] ?? null)) {
                $this->bc->loi[] = 'File chương '.basename($tep).' không có meta.id.';

                continue;
            }

            $bai = [];

            foreach ($d['sections'] ?? [] as $s) {
                $t = (string) ($s['title'] ?? '');

                if (preg_match('/^('.preg_quote($meta['id'], '/').'[A-Z]) · (.+)$/u', $t, $m) === 1) {
                    $bai[$m[1]] = trim($m[2]);
                }
            }

            $this->chuong[$meta['id']] = [
                'level' => substr((string) ($meta['level'] ?? ''), 0, 2), 'title_de' => (string) ($meta['title_de'] ?? $meta['id']),
                'title_en' => (string) ($meta['title_en'] ?? ''), 'bai' => $bai,
            ];
        }

        ksort($this->chuong);
    }

    /**
     * Đọc, kiểm từng bản ghi; dựng dữ liệu thẻ và các chủ đề nhỏ cần có.
     *
     * @return array{0: list<array<string, mixed>>, 1: array<string, array<string, mixed>>}
     */
    private function docThe(): array
    {
        $the = [];
        $chuDe = [];
        $daGap = [];
        $thuTuThem = [];
        $viTri = 0;

        foreach (NhapLernweb::docTungBanGhi($this->raw.'/vocabulary_forms.json') as $r) {
            $viTri++;

            if ($r === null) {
                $this->bc->loi[] = "Bản ghi thứ {$viTri}: không đọc được JSON.";

                continue;
            }

            $this->bc->dem('doc');
            $ma = is_string($r['form_id'] ?? null) ? $r['form_id'] : '';
            $loi = fn (string $chu) => $this->bc->loi[] = ($ma !== '' ? $ma : "Bản ghi thứ {$viTri}").": {$chu}";

            if (preg_match('/^(vocab|vocab_extra)\.(\d+)\.(\d+)$/', $ma, $m) !== 1) {
                $loi('thiếu form_id hoặc form_id sai dạng.');

                continue;
            }

            if (isset($daGap[$ma])) {
                $loi('form_id trùng.');

                continue;
            }

            $daGap[$ma] = true;
            $them = $m[1] === 'vocab_extra';
            $cap = self::CAP[(string) ($r['level'] ?? '')] ?? null;
            $hien = trim((string) ($r['display_de'] ?? ''));
            $nghia = trim((string) ($r['english'] ?? ''));

            if ($cap === null || $hien === '' || $nghia === '') {
                $loi('thiếu level, display_de hoặc english.');

                continue;
            }

            $maoTu = is_string($r['article'] ?? null) && $r['article'] !== '' ? $r['article'] : null;
            $goc = trim((string) ($r['lemma'] ?? ''));
            $truoc = $maoTu !== null && $goc !== '' ? "{$maoTu} {$goc}" : $hien;
            $viDu = trim((string) ($r['example_de'] ?? ''));

            if (mb_strlen($truoc) > 500 || mb_strlen($nghia) > 500 || mb_strlen($viDu) > 600) {
                $loi('chữ quá dài (mặt trước, nghĩa tối đa 500; câu ví dụ tối đa 600).');

                continue;
            }

            // Chủ đề nhỏ của thẻ
            if ($them) {
                $tenChuDe = trim((string) ($r['lesson_or_theme'] ?? ''));
                $capChu = strtolower((string) $r['level']);
                $thuTuThem[$capChu] ??= [];

                if (! isset($thuTuThem[$capChu][$tenChuDe])) {
                    $thuTuThem[$capChu][$tenChuDe] = count($thuTuThem[$capChu]) + 1;
                }

                $so = sprintf('%02d', $thuTuThem[$capChu][$tenChuDe]);
                $maChuDe = "lw-x-{$capChu}-{$so}";
                $chuDe[$maChuDe] ??= ['ten' => $tenChuDe, 'cha' => "lw-x-{$capChu}", 'cap' => (string) $r['level'], 'sort' => (int) $so,
                    'slug' => "lw-x-{$capChu}-".(Str::slug($tenChuDe) ?: $so)];
                $baiMa = null;
            } else {
                $baiMa = (string) ($r['lesson_or_theme'] ?? '');
                $chuongMa = (string) ($r['chapter_or_level'] ?? '');
                $ch = $this->chuong[$chuongMa] ?? null;

                if ($ch === null || ! isset($ch['bai'][$baiMa])) {
                    $loi("thiếu file chương {$chuongMa} hoặc phần {$baiMa} trong file chương.");

                    continue;
                }

                $maChuDe = 'lw-'.strtolower($baiMa);
                $tenBai = $ch['bai'][$baiMa];
                $chuDe[$maChuDe] ??= ['ten' => $tenBai, 'cha' => 'lw-'.strtolower($chuongMa), 'cap' => $ch['level'],
                    'sort' => ord(substr($baiMa, -1)) - 64, 'slug' => 'lw-'.strtolower($baiMa).'-'.(Str::slug(explode(' — ', $tenBai)[0]) ?: 'bai')];
            }

            $loaiGoc = (string) ($r['pos'] ?? '');
            $loai = self::LOAI_TU[$loaiGoc] ?? 'other';

            if (! isset(self::LOAI_TU[$loaiGoc]) && ! in_array($loaiGoc, self::KHAC, true)) {
                $this->bc->canhBao[] = "{$ma}: loại từ lạ \"{$loaiGoc}\", ghi là other.";
            }

            $soNhieu = is_string($r['plural_display'] ?? null) && $r['plural_display'] !== '' ? $r['plural_display'] : null;
            $extra = array_filter([
                'ipa' => is_string($r['ipa'] ?? null) && trim($r['ipa']) !== '' ? Str::limit(trim($r['ipa'], " /[]\t"), 120, '') : null,
                'collocations' => self::dsChu($r['combination_display_de'] ?? null, 6, 120),
                'patterns' => self::mauGioiTu($r['preposition_patterns'] ?? null),
                'register' => is_string($r['register'] ?? null) && $r['register'] !== '' ? $r['register'] : null,
                'article_variants' => self::dsChu($r['article_variants'] ?? null, 4, 10),
                'ipa_source' => is_string($r['ipa_status'] ?? null) && $r['ipa_status'] !== '' ? $r['ipa_status'] : null,
            ], fn ($v) => $v !== null && $v !== []);
            ksort($extra);

            $this->bc->dem('cap '.$r['level']);
            $the[] = [
                'card_key' => 'lw-'.($them ? 'x' : 'v')."-{$m[2]}-{$m[3]}", 'chu_de' => $maChuDe,
                'front' => $truoc, 'article' => $maoTu, 'gender' => $soNhieu === '(Pl.)' ? 'p' : (self::GIONG[$maoTu] ?? null),
                'forms' => $soNhieu === '(Pl.)' ? null : $soNhieu, 'pos' => $loai, 'level' => $cap, 'lektion' => $baiMa,
                'source_topic' => (string) ($r['chapter_or_level'] ?? ''), 'extra' => $extra,
                'nghia' => $nghia, 'vi_du' => $viDu !== '' ? $viDu : null,
                'vi_du_en' => is_string($r['example_en'] ?? null) && trim($r['example_en']) !== '' ? trim($r['example_en']) : null,
                'goc' => mb_strtolower($goc !== '' ? $goc : $hien),
            ];
        }

        if ($the === [] && ! $this->bc->coLoi()) {
            $this->bc->loi[] = 'Không có bản ghi nào trong vocabulary_forms.json.';
        }

        $this->bc->dem('chu_de_nho', count($chuDe));

        return [$the, $chuDe];
    }

    /**
     * @param  array<string, array<string, mixed>>  $nho
     * @return array<string, int> mã chủ đề nhỏ → id
     */
    private function ghiChuDe(array $nho, bool $xuatBan): array
    {
        $capDung = [];
        $vua = [];

        foreach ($nho as $c) {
            $capDung[$c['cap']] = true;

            if (! isset($vua[$c['cha']])) {
                if (str_starts_with($c['cha'], 'lw-x-')) {
                    $vua[$c['cha']] = ['ten' => 'Extra vocabulary '.$c['cap'], 'cap' => $c['cap'], 'sort' => 1000, 'slug' => $c['cha']];
                } else {
                    $ma = strtoupper(substr($c['cha'], 3));
                    $ch = $this->chuong[$ma];
                    $vua[$c['cha']] = ['ten' => $ch['title_de'].($ch['title_en'] !== '' ? ' · '.$ch['title_en'] : ''), 'cap' => $c['cap'],
                        'sort' => (int) substr($ma, 1), 'slug' => $c['cha'].'-'.(Str::slug($ch['title_de']) ?: 'chuong')];
                }
            }
        }

        $nhom = [];
        foreach (array_keys(self::CAP) as $i => $cap) {
            if (isset($capDung[$cap])) {
                $nhom['lw-'.strtolower($cap)] = ['ten' => $cap, 'sort' => $i + 1, 'slug' => 'lw-'.strtolower($cap)];
            }
        }

        $this->upsertChuDe(1, $nhom, fn () => null, null, $xuatBan);
        $id = $this->idChuDe();
        $this->upsertChuDe(2, $vua, fn (array $c) => $id['lw-'.strtolower($c['cap'])], null, $xuatBan);
        $id = $this->idChuDe();
        $this->upsertChuDe(3, $nho, fn (array $c) => $id[$c['cha']], 'vocab', $xuatBan);
        $id = $this->idChuDe();

        return array_intersect_key($id, $nho);
    }

    /**
     * @param  array<string, array<string, mixed>>  $ds  mã → {ten, sort, slug}
     * @param  callable(array<string, mixed>): ?int  $cha
     */
    private function upsertChuDe(int $tang, array $ds, callable $cha, ?string $loai, bool $xuatBan): void
    {
        if ($ds === []) {
            return;
        }

        $cu = DB::table('topics')->where('lang', NoiDung::LANG)->whereIn('code', array_keys($ds))
            ->get(['code', 'parent_id', 'slug', 'name_vi', 'name_en', 'sort', 'status', 'deleted_at'])->keyBy('code');
        $hang = [];
        $tao = $sua = $giu = 0;

        foreach ($ds as $ma => $c) {
            $ten = Str::limit((string) $c['ten'], 160, '');
            $d = $cu[$ma] ?? null;
            $trangThai = $xuatBan || ($d !== null && $d->status === 'published') ? 'published' : 'draft';
            $moi = ['parent_id' => $cha($c), 'slug' => Str::limit((string) $c['slug'], 160, ''), 'name_vi' => $ten, 'name_en' => $ten,
                'sort' => (int) $c['sort'], 'status' => $trangThai];

            if ($d !== null && $d->deleted_at === null && (int) $d->parent_id === (int) $moi['parent_id'] && $d->slug === $moi['slug']
                && $d->name_vi === $ten && $d->name_en === $ten && (int) $d->sort === $moi['sort'] && $d->status === $trangThai) {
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

        $this->bc->ghiNhan('chu_de_tang_'.$tang, $tao, $sua, $giu);
    }

    /** @return array<string, int> */
    private function idChuDe(): array
    {
        return DB::table('topics')->where('lang', NoiDung::LANG)->where('code', 'like', 'lw-%')->pluck('id', 'code')
            ->map(fn ($v) => (int) $v)->all();
    }

    /**
     * @param  list<array<string, mixed>>  $the
     * @param  array<string, int>  $chuDeId
     */
    private function ghiThe(array $the, array $chuDeId, int $nguonId, bool $xuatBan): void
    {
        $khoa = [];

        foreach (array_chunk($the, self::LO) as $lo) {
            DB::transaction(fn () => $this->ghiLo($lo, $chuDeId, $nguonId, $xuatBan));
            array_push($khoa, ...array_column($lo, 'card_key'));
        }

        $khoa = array_flip($khoa);
        $conLai = 0;

        foreach (DB::table('cards')->where('lang', NoiDung::LANG)->whereNull('owner_user_id')->where('collection', 'vocab')
            ->where('card_key', 'like', 'lw-%')->whereNull('deleted_at')->pluck('card_key') as $k) {
            $conLai += isset($khoa[(string) $k]) ? 0 : 1;
        }

        if ($conLai > 0) {
            $this->bc->canhBao[] = "{$conLai} thẻ lw-* trong database không còn trong file (giữ nguyên, không ẩn).";
        }
    }

    /**
     * @param  list<array<string, mixed>>  $lo
     * @param  array<string, int>  $chuDeId
     */
    private function ghiLo(array $lo, array $chuDeId, int $nguonId, bool $xuatBan): void
    {
        $cu = DB::table('cards')->where('lang', NoiDung::LANG)->whereNull('owner_user_id')->where('collection', 'vocab')
            ->whereIn('card_key', array_column($lo, 'card_key'))
            ->get(['id', 'card_key', 'front', 'article', 'gender', 'pos', 'forms', 'level', 'level_min', 'level_max', 'lektion', 'source_topic', 'topic_id', 'extra',
                'status', 'source_id', 'version', 'published_at', 'deleted_at'])->keyBy('card_key');
        $idCu = $cu->pluck('id')->map(fn ($v) => (int) $v)->all();
        $nghiaCu = DB::table('card_translations')->whereIn('card_id', $idCu)->where('lang', 'en')->pluck('meaning', 'card_id')->all();
        $viDuCu = DB::table('card_examples')->whereIn('card_id', $idCu)->where('sort', 0)->get(['card_id', 'sentence', 'translations'])->keyBy('card_id');
        $tao = $sua = $giu = 0;
        $doi = [];

        foreach ($lo as $x) {
            $d = $cu[$x['card_key']] ?? null;
            $trangThai = $xuatBan || ($d !== null && $d->status === 'published') ? 'published' : 'draft';
            $cot = [
                'front' => $x['front'], 'article' => $x['article'], 'gender' => $x['gender'], 'pos' => $x['pos'], 'forms' => $x['forms'],
                'level' => $x['level'], 'level_min' => $x['level'], 'level_max' => $x['level'], 'lektion' => $x['lektion'],
                'source_topic' => $x['source_topic'], 'topic_id' => $chuDeId[$x['chu_de']], 'extra' => $x['extra'] !== [] ? $x['extra'] : null,
                'status' => $trangThai, 'source_id' => $nguonId,
            ];

            if ($d !== null && $d->deleted_at === null && $this->giongCu($d, $cot, $nghiaCu[(int) $d->id] ?? null, $viDuCu[(int) $d->id] ?? null, $x)) {
                $giu++;

                continue;
            }

            $d === null ? $tao++ : $sua++;
            $doi[] = [
                'lang' => NoiDung::LANG, 'collection' => 'vocab', 'card_key' => $x['card_key'], 'owner_user_id' => null, ...$cot,
                'extra' => $cot['extra'] !== null ? json_encode($cot['extra'], JSON_UNESCAPED_UNICODE) : null,
                'search_text' => Str::limit(NoiDung::chuTim($x['front'], $x['forms'], ['en' => $x['nghia']]), 1500, ''),
                'version' => $d !== null ? (int) $d->version + 1 : 1,
                'published_at' => $trangThai === 'published' ? ($d !== null && $d->published_at !== null ? (int) $d->published_at : $this->bay) : null,
                'deleted_at' => null, 'created_at' => $this->bay, 'updated_at' => $this->bay, '_x' => $x,
            ];
        }

        $this->bc->ghiNhan('the', $tao, $sua, $giu);

        if ($doi === []) {
            return;
        }

        $hang = array_map(fn ($h) => array_diff_key($h, ['_x' => 0]), $doi);
        DB::table('cards')->upsert($hang, ['lang', 'collection', 'card_key'],
            array_values(array_diff(array_keys($hang[0]), ['lang', 'collection', 'card_key', 'owner_user_id', 'created_at'])));

        $id = DB::table('cards')->where('lang', NoiDung::LANG)->whereNull('owner_user_id')->where('collection', 'vocab')
            ->whereIn('card_key', array_column($hang, 'card_key'))->pluck('id', 'card_key')->map(fn ($v) => (int) $v)->all();
        $ids = array_values($id);
        DB::table('card_translations')->whereIn('card_id', $ids)->where('lang', 'en')->delete();
        DB::table('card_examples')->whereIn('card_id', $ids)->where('sort', 0)->delete();
        DB::table('word_forms')->whereIn('card_id', $ids)->where('kind', 'lemma')->delete();
        $nghia = $viDu = $dang = [];

        foreach ($doi as $h) {
            $x = $h['_x'];
            $cardId = $id[$x['card_key']];
            $nghia[] = ['card_id' => $cardId, 'lang' => 'en', 'meaning' => $x['nghia'], 'is_verified' => 0, 'source_id' => $nguonId, 'updated_at' => $this->bay];

            if ($x['vi_du'] !== null) {
                $viDu[] = ['card_id' => $cardId, 'sort' => 0, 'sentence' => $x['vi_du'],
                    'translations' => $x['vi_du_en'] !== null ? json_encode(['en' => $x['vi_du_en']], JSON_UNESCAPED_UNICODE) : null,
                    'is_manual' => 0, 'source_id' => $nguonId, 'created_at' => $this->bay, 'updated_at' => $this->bay];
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
     * @param  array<string, mixed>  $cot
     * @param  array<string, mixed>  $x
     */
    private function giongCu(object $d, array $cot, ?string $nghia, ?object $viDu, array $x): bool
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

        $dichCu = $viDu !== null && is_string($viDu->translations) ? json_decode($viDu->translations, true) : null;

        return $nghia === $x['nghia'] && ($viDu?->sentence) === $x['vi_du'] && (is_array($dichCu) ? ($dichCu['en'] ?? null) : null) === $x['vi_du_en'];
    }

    /** @param  list<int>  $ids */
    private function demLaiChuDe(array $ids): void
    {
        $dem = DB::table('cards')->whereIn('topic_id', $ids)->whereNull('owner_user_id')->where('status', 'published')->whereNull('deleted_at')
            ->groupBy('topic_id')->selectRaw('topic_id, COUNT(*) AS n')->pluck('n', 'topic_id')->all();

        foreach ($ids as $id) {
            DB::table('topics')->where('id', $id)->update(['card_count' => (int) ($dem[$id] ?? 0)]);
        }
    }

    /** @return list<string> */
    private static function dsChu(mixed $ds, int $toiDa, int $dai): array
    {
        if (! is_array($ds)) {
            return [];
        }

        $ra = array_values(array_filter(array_map(fn ($v) => is_string($v) ? Str::limit(trim($v), $dai, '') : '', $ds), fn (string $v) => $v !== ''));

        return array_slice(array_values(array_unique($ra)), 0, $toiDa);
    }

    /** @return list<array<string, string>> */
    private static function mauGioiTu(mixed $ds): array
    {
        if (! is_array($ds)) {
            return [];
        }

        $ra = [];

        foreach ($ds as $p) {
            if (! is_array($p) || ! is_string($p['pattern_de'] ?? null) || trim($p['pattern_de']) === '') {
                continue;
            }

            $ra[] = array_filter([
                'pattern' => Str::limit(trim($p['pattern_de']), 160, ''),
                'question' => is_string($p['question_de'] ?? null) ? Str::limit(trim($p['question_de']), 160, '') : null,
                'meaning' => is_string($p['meaning_en'] ?? null) ? Str::limit(trim($p['meaning_en']), 160, '') : null,
                'example' => is_string($p['example_de'] ?? null) ? Str::limit(trim($p['example_de']), 300, '') : null,
            ], fn ($v) => $v !== null && $v !== '');
        }

        return array_slice($ra, 0, 6);
    }
}
