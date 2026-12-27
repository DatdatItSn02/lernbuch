<?php

namespace App\Support\NhapLernweb;

use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Gói cum-tu (Đức–Anh đợt 11, docs/viec-de-en-dot-11.md): raw_v7/phrase/lernweb_de_en.json thành
 * - câu giao tiếp: thẻ bộ comm dưới cây "Redemittel" (màn Giao tiếp);
 * - động từ: bảng verbs (dạng chia, nghĩa tiếng Anh, verbs.extra câu ví dụ, ghi chú, mẫu giới từ), nối thẻ từ qua nghĩa Wortschatz;
 * - mẫu đi với giới từ: extra.patterns của thẻ từ nối được, và thẻ vocab học riêng dưới cây "Wörter mit Präpositionen".
 * Mọi lỗi dữ liệu gom ở bước đọc; có lỗi thì không ghi gì. Chạy lại không nhân đôi.
 */
final class GoiCumTu
{
    private const NGUON = 'lernweb-phrasen';

    private const LOAI = ['Phrase' => 'phrase', 'Q & A' => 'qa', 'Pattern' => 'pattern'];

    /** Nhóm chủ đề vừa của câu giao tiếp theo tên topic; tên lạ vào lw-p9. */
    private const NHOM = [
        'lw-p1' => ['ten' => 'Alltag und Themen · Everyday topics', 'topic' => [
            'Greetings', 'People & Family', 'Time & Numbers', 'Shopping & Money', 'Weather & Nature', 'Animals', 'Food & Drink',
            'Clothes & Colours', 'Home & Furniture', 'City & Places', 'Transport & Travel', 'Jobs & Work', 'School & Learning',
            'Body & Health', 'Hobbies & Sports', 'Media & Technology', 'Feelings & Character', 'Geography & World', 'Cars & Repairs',
            'Inventions & Industry', 'Festivals & Events', 'Post & Communication', 'Daily Life', 'Common Verbs', 'Common Adjectives',
            'Adverbs & Useful Words', 'General Nouns',
        ]],
        'lw-p2' => ['ten' => 'Feste Wendungen · Fixed expressions', 'topic' => [
            'Fixed expressions', 'Greetings & letters', 'Noun / adjective phrases', 'Verb phrases', 'Set sentences',
        ]],
        'lw-p3' => ['ten' => 'Diskutieren und Schreiben · Discussion and writing', 'topic' => [
            'Advice & suggestions', 'Arguing & mediating', 'Asking & clarifying', 'Opinions & agreeing', 'Feelings & reactions',
            'Summarising & texts', 'Formal messages & letters', 'Presentations & charts', 'Media, Arts & Culture',
        ]],
        'lw-p9' => ['ten' => 'Weitere · More', 'topic' => []],
    ];

    /** word_class → [chữ trong mã, tên chủ đề vừa, chữ trong slug] */
    private const LOP = [
        'verb' => ['v', 'Verben mit Präpositionen · Verbs', 'verben'],
        'adjective' => ['a', 'Adjektive mit Präpositionen · Adjectives', 'adjektive'],
        'noun' => ['n', 'Nomen mit Präpositionen · Nouns', 'nomen'],
    ];

    private BaoCao $bc;

    private int $bay;

    /** @param  array{ghi: bool, ban_nhap: bool, nguon_ma: string|null}  $tuyChon */
    public function __construct(private readonly string $thuMuc, private readonly array $tuyChon) {}

    public function chay(): BaoCao
    {
        $raw = NhapLernweb::thuMucRaw($this->thuMuc);
        $tep = $raw.'/phrase/lernweb_de_en.json';

        if (! is_file($tep)) {
            throw new RuntimeException("Không thấy raw_v7/phrase/lernweb_de_en.json trong \"{$raw}\": chạy tools/lernweb/tach_wortschatz.py.");
        }

        $this->bc = new BaoCao('cum-tu', $tep);
        $this->bay = time();
        $ghi = $this->tuyChon['ghi'];

        $maNguon = $this->tuyChon['nguon_ma'] ?? self::NGUON;
        $nguon = NguonMacDinh::bao($maNguon, false) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\" (Quản trị → Nguồn).");
        $this->bc->nguon[] = "{$nguon['code']} (".($nguon['tao_moi'] ? ($ghi ? 'vừa tạo' : 'sẽ tạo') : 'đã có').", quyền dùng {$nguon['commercial_use']})";
        $xuatBan = ! $this->tuyChon['ban_nhap'] && NguonMacDinh::duocXuatBan($nguon['commercial_use']);

        if (! $this->tuyChon['ban_nhap'] && ! $xuatBan) {
            $this->bc->canhBao[] = "Nguồn {$nguon['code']} có quyền dùng \"{$nguon['commercial_use']}\": ghi nháp, không xuất bản.";
        }

        $d = json_decode((string) file_get_contents($tep), true);

        if (! is_array($d) || ! is_array($d['phrases'] ?? null) || ! is_array($d['verbs'] ?? null) || ! is_array($d['prepositional_patterns'] ?? null)) {
            $this->bc->loi[] = 'File không đọc được JSON hoặc thiếu phrases, verbs, prepositional_patterns.';

            return $this->bc;
        }

        $this->bc->nguon[] = 'Dữ liệu: phrase '.(is_scalar($d['schema_version'] ?? null) ? (string) $d['schema_version'] : '?');
        [$theCau, $chuDeCau] = $this->docCau($d['phrases']);
        $mau = $this->docMau($d['prepositional_patterns']);
        [$theMau, $chuDeMau] = $this->theMau($mau);
        $theMau = SuaTu::doc(config('lernweb.sua_tu'))->apDung($theMau, $this->bc);
        $theCuaNghia = $this->theCuaNghia($raw);
        $dongTu = $this->docDongTu($d['verbs'], $mau, $theCuaNghia);
        $ganMau = $this->ganMau($mau, $dongTu, $theCuaNghia);

        if ($this->bc->coLoi() || ! $ghi) {
            return $this->bc;
        }

        $nguon = NguonMacDinh::bao($maNguon, true) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\".");
        $nguonId = (int) $nguon['id'];

        $g = new GhiThe($this->bc, $this->bay, 'comm', 'lw-', '_cau');
        $chuDeId = $this->ghiCay($g, $chuDeCau, $xuatBan, 'comm');
        $g->ghiThe($theCau, $chuDeId, $nguonId, $xuatBan, ['lw-p-']);
        $g->demLaiChuDe(array_values($chuDeId));

        $g = new GhiThe($this->bc, $this->bay, 'vocab', 'lw-', '_mau');
        $chuDeId = $this->ghiCay($g, $chuDeMau, $xuatBan, 'vocab');
        $g->ghiThe($theMau, $chuDeId, $nguonId, $xuatBan, ['lw-g-']);
        $g->demLaiChuDe(array_values($chuDeId));

        DB::transaction(fn () => $this->ghiDongTu($dongTu, $nguonId, $xuatBan));
        DB::transaction(fn () => $this->ghiMauVaoThe($ganMau));

        DB::table('audit_logs')->insert([
            'actor_id' => null, 'action' => 'noi_dung.nhap_lernweb',
            'changes' => json_encode(['after' => ['goi' => 'cum-tu', 'ghi' => $this->bc->ghi]], JSON_UNESCAPED_UNICODE),
            'created_at' => $this->bay,
        ]);
        $this->bc->daGhiVao = true;

        return $this->bc;
    }

    /**
     * @param  array<int, mixed>  $ds
     * @return array{0: list<array<string, mixed>>, 1: array<int, array<string, array<string, mixed>>>}
     */
    private function docCau(array $ds): array
    {
        $the = [];
        $daGap = [];
        $theoChuDe = [];
        $nhomCua = [];

        foreach (self::NHOM as $ma => $n) {
            foreach ($n['topic'] as $t) {
                $nhomCua[$t] = $ma;
            }
        }

        $nho = [];
        $vua = [];

        foreach ($ds as $i => $p) {
            $id = is_array($p) && is_string($p['id'] ?? null) ? $p['id'] : '';
            $loi = fn (string $chu) => $this->bc->loi[] = ($id !== '' ? $id : 'phrases['.$i.']').": {$chu}";

            if (preg_match('/^P-(\d{4})$/', $id, $m) !== 1) {
                $loi('thiếu id hoặc id sai dạng (P-0001).');

                continue;
            }

            if (isset($daGap[$id])) {
                $loi('id trùng.');

                continue;
            }

            $daGap[$id] = true;
            $truoc = trim((string) ($p['phrase_de'] ?? ''));
            $nghia = trim((string) ($p['meaning_en'] ?? ''));
            $chuDe = trim((string) ($p['topic'] ?? ''));
            $loai = self::LOAI[(string) ($p['kind'] ?? '')] ?? null;

            if ($truoc === '' || $nghia === '' || $chuDe === '') {
                $loi('thiếu phrase_de, meaning_en hoặc topic.');

                continue;
            }

            if ($loai === null) {
                $loi('kind lạ "'.(is_string($p['kind'] ?? null) ? $p['kind'] : '?').'" (Phrase, Q & A, Pattern).');

                continue;
            }

            if (mb_strlen($truoc) > 500 || mb_strlen($nghia) > 500 || mb_strlen($chuDe) > 160) {
                $loi('chữ quá dài (phrase_de, meaning_en tối đa 500; topic tối đa 160).');

                continue;
            }

            if (! isset($theoChuDe[$chuDe])) {
                $theoChuDe[$chuDe] = sprintf('lw-p-%02d', count($theoChuDe) + 1);
                $maVua = $nhomCua[$chuDe] ?? 'lw-p9';

                if ($maVua === 'lw-p9') {
                    $this->bc->canhBao[] = "Chủ đề câu lạ \"{$chuDe}\": vào nhóm Weitere.";
                }

                $vua[$maVua] ??= ['ten' => self::NHOM[$maVua]['ten'], 'sort' => (int) substr($maVua, 4), 'slug' => $maVua.'-'.Str::slug(explode(' · ', self::NHOM[$maVua]['ten'])[0])];
                $nho[$theoChuDe[$chuDe]] = ['ten' => $chuDe, 'cha' => $maVua, 'sort' => count($theoChuDe), 'slug' => 'lw-p-'.(Str::slug($chuDe) ?: sprintf('%02d', count($theoChuDe)))];
            }

            $viDu = GhiThe::viDu([['de' => $p['example_or_reply_de'] ?? null, 'en' => $p['example_en'] ?? null]]);
            $this->bc->dem('cau');
            $this->bc->dem('kind '.$loai);
            $the[] = [
                'card_key' => 'lw-p-'.$m[1], 'chu_de' => $theoChuDe[$chuDe], 'front' => $truoc, 'article' => null, 'gender' => null, 'forms' => null,
                'pos' => 'phrase', 'level' => null, 'lektion' => null, 'source_topic' => $chuDe, 'extra' => ['kind' => $loai],
                'nghia' => $nghia, 'vi_du' => $viDu, 'note' => null, 'goc' => mb_strtolower($truoc),
            ];
        }

        $this->bc->dem('chu_de_cau', count($nho));

        return [$the, [1 => ['lw-p' => ['ten' => 'Redemittel · Phrases', 'sort' => 25, 'slug' => 'lw-redemittel']], 2 => $vua, 3 => $nho]];
    }

    /**
     * Mẫu đi với giới từ đã kiểm, theo id (thứ tự file).
     *
     * @param  array<int, mixed>  $ds
     * @return array<string, array<string, mixed>>
     */
    private function docMau(array $ds): array
    {
        $ra = [];

        foreach ($ds as $i => $p) {
            $id = is_array($p) && is_string($p['id'] ?? null) ? $p['id'] : '';
            $loi = fn (string $chu) => $this->bc->loi[] = ($id !== '' ? $id : 'prepositional_patterns['.$i.']').": {$chu}";

            if (preg_match('/^G-\d{4}$/', $id) !== 1) {
                $loi('thiếu id hoặc id sai dạng (G-0001).');

                continue;
            }

            if (isset($ra[$id])) {
                $loi('id trùng.');

                continue;
            }

            $mau = trim((string) ($p['pattern_de'] ?? ''));
            $nghia = trim((string) ($p['meaning_en'] ?? ''));
            $cap = GhiThe::CAP[(string) ($p['cefr'] ?? '')] ?? null;
            $lop = (string) ($p['word_class'] ?? '');

            if ($mau === '' || $nghia === '') {
                $loi('thiếu pattern_de hoặc meaning_en.');

                continue;
            }

            if ($cap === null) {
                $loi('cefr lạ (A1 đến C2).');

                continue;
            }

            if (! isset(self::LOP[$lop])) {
                $loi("word_class lạ \"{$lop}\" (verb, adjective, noun).");

                continue;
            }

            if (mb_strlen($mau) > 160 || mb_strlen($nghia) > 500) {
                $loi('chữ quá dài (pattern_de tối đa 160, meaning_en tối đa 500).');

                continue;
            }

            $chuoi = fn (string $k, int $dai) => is_string($p[$k] ?? null) && trim($p[$k]) !== '' ? Str::limit(trim($p[$k]), $dai, '') : null;
            $cum = (string) ($p['collocations_de'] ?? '');

            $this->bc->dem('mau');
            $this->bc->dem('mau '.$lop);
            $ra[$id] = [
                'so' => substr($id, 2), 'cap' => (string) $p['cefr'], 'lop' => $lop, 'nghia' => $nghia,
                'the' => array_filter([
                    'pattern' => $mau, 'question' => $chuoi('question_de', 160), 'meaning' => Str::limit($nghia, 160, ''), 'example' => $chuoi('example_de', 300),
                ], fn ($v) => $v !== null),
                'cum' => GhiThe::dsChu(explode(str_contains($cum, ';') ? ';' : ',', $cum), 6, 120),
                'cach' => GhiThe::dsChu($p['case_tags'] ?? null, 3, 10),
                'ghi_chu' => $chuoi('usage_note_en_de', 500),
                'vi_du' => GhiThe::viDu([
                    ['de' => $p['example_de'] ?? null, 'en' => $p['example_en'] ?? null],
                    ['de' => $p['additional_example_de'] ?? null, 'en' => $p['additional_example_en'] ?? null],
                ]),
                'dong_tu' => array_values(array_filter(is_array($p['related_verb_ids'] ?? null) ? $p['related_verb_ids'] : [], 'is_string')),
                // vài mẫu (tính từ, danh từ) tự trỏ tới nghĩa Wortschatz
                'nghia_id' => array_values(array_filter(is_array($p['lookup_sense_ids'] ?? null) ? $p['lookup_sense_ids'] : [], 'is_string')),
            ];
        }

        return $ra;
    }

    /**
     * Thẻ vocab học riêng cho từng mẫu và cây "Wörter mit Präpositionen".
     *
     * @param  array<string, array<string, mixed>>  $mau
     * @return array{0: list<array<string, mixed>>, 1: array<int, array<string, array<string, mixed>>>}
     */
    private function theMau(array $mau): array
    {
        $the = [];
        $vua = [];
        $nho = [];

        foreach ($mau as $m) {
            [$chu, $tenVua, $slugVua] = self::LOP[$m['lop']];
            $maVua = "lw-g-{$chu}";
            $maNho = $maVua.'-'.strtolower($m['cap']);
            $vua[$maVua] ??= ['ten' => $tenVua, 'sort' => ['verb' => 1, 'adjective' => 2, 'noun' => 3][$m['lop']], 'slug' => "lw-g-{$slugVua}"];
            $nho[$maNho] ??= ['ten' => $m['cap'], 'cha' => $maVua, 'sort' => GhiThe::CAP[$m['cap']], 'slug' => "lw-g-{$slugVua}-".strtolower($m['cap'])];

            $the[] = [
                'card_key' => 'lw-g-'.$m['so'], 'chu_de' => $maNho, 'front' => $m['the']['pattern'], 'article' => null, 'gender' => null, 'forms' => null,
                'pos' => 'phrase', 'level' => GhiThe::CAP[$m['cap']], 'lektion' => null, 'source_topic' => "{$m['lop']} · {$m['cap']}",
                'extra' => array_filter(['cases' => $m['cach'], 'collocations' => $m['cum'], 'patterns' => [$m['the']], 'word_class' => $m['lop']], fn ($v) => $v !== []),
                'nghia' => $m['nghia'], 'vi_du' => $m['vi_du'], 'note' => $m['ghi_chu'], 'goc' => mb_strtolower($m['the']['pattern']),
            ];
        }

        $this->bc->dem('chu_de_mau', count($nho));

        return [$the, [1 => ['lw-g' => ['ten' => 'Wörter mit Präpositionen · Words with prepositions', 'sort' => 30, 'slug' => 'lw-woerter-mit-praepositionen']], 2 => $vua, 3 => $nho]];
    }

    /**
     * Nghĩa Wortschatz → id thẻ từ đang có (thẻ khoá học trước, thẻ chủ đề sau). Không có thư mục wortschatz: rỗng.
     *
     * @return array<string, list<int>>
     */
    private function theCuaNghia(string $raw): array
    {
        $ws = NhapLernweb::thuMucWortschatz($raw);

        if ($ws === null) {
            $this->bc->canhBao[] = 'Không có raw_v7/wortschatz/: động từ và mẫu không nối được thẻ từ.';

            return [];
        }

        $khoa = [];

        foreach (NhapLernweb::docJsonl($ws.'/forms.jsonl') as $r) {
            if ($r !== null && preg_match('/^(vocab|vocab_extra)\.(\d+)\.(\d+)$/', (string) ($r['form_id'] ?? ''), $m) === 1) {
                foreach (is_array($r['sense_ids'] ?? null) ? $r['sense_ids'] : [] as $s) {
                    $khoa[(string) $s][] = 'lw-'.($m[1] === 'vocab_extra' ? 'x' : 'v')."-{$m[2]}-{$m[3]}";
                }
            }
        }

        foreach (NhapLernweb::docJsonl($ws.'/senses.jsonl') as $s) {
            if ($s !== null && ($s['route'] ?? null) === 'reference' && preg_match('/^sense_([0-9a-f]{20})$/', (string) ($s['sense_id'] ?? ''), $m) === 1) {
                $khoa[$m[0]][] = 'lw-s-'.$m[1];
            }
        }

        $id = [];

        foreach (array_chunk(array_values(array_unique(array_merge(...array_values($khoa ?: [[]])))), 1000) as $lo) {
            $id += DB::table('cards')->where('lang', NoiDung::LANG)->whereNull('owner_user_id')->where('collection', 'vocab')->whereNull('deleted_at')
                ->whereIn('card_key', $lo)->pluck('id', 'card_key')->map(fn ($v) => (int) $v)->all();
        }

        $ra = [];

        foreach ($khoa as $s => $ds) {
            $co = array_values(array_unique(array_filter(array_map(fn ($k) => $id[$k] ?? null, $ds))));

            if ($co !== []) {
                $ra[$s] = $co;
            }
        }

        return $ra;
    }

    /**
     * @param  array<int, mixed>  $ds
     * @param  array<string, array<string, mixed>>  $mau
     * @param  array<string, list<int>>  $theCuaNghia
     * @return array<string, array<string, mixed>> id động từ → dòng sẽ ghi
     */
    private function docDongTu(array $ds, array $mau, array $theCuaNghia): array
    {
        $ra = [];
        $ten = [];
        $banViet = DocDongTuVi::doc(config('lernweb.vi'));

        foreach ($ds as $i => $v) {
            $id = is_array($v) && is_string($v['id'] ?? null) ? $v['id'] : '';
            $loi = fn (string $chu) => $this->bc->loi[] = ($id !== '' ? $id : 'verbs['.$i.']').": {$chu}";

            if (preg_match('/^V-\d{4}$/', $id) !== 1) {
                $loi('thiếu id hoặc id sai dạng (V-0001).');

                continue;
            }

            if (isset($ra[$id])) {
                $loi('id trùng.');

                continue;
            }

            $inf = trim((string) ($v['infinitive_de'] ?? ''));
            $nghia = trim((string) ($v['meaning_en'] ?? ''));
            $cap = GhiThe::CAP[(string) ($v['cefr'] ?? '')] ?? null;

            if ($inf === '' || $nghia === '') {
                $loi('thiếu infinitive_de hoặc meaning_en.');

                continue;
            }

            if ($cap === null) {
                $loi('cefr lạ (A1 đến C2).');

                continue;
            }

            if (isset($ten[$inf])) {
                $loi("infinitive_de trùng với {$ten[$inf]}.");

                continue;
            }

            $ten[$inf] = $id;
            $dang = fn (string $k) => is_string($v[$k] ?? null) && trim($v[$k]) !== '' ? trim($v[$k]) : null;
            $cot = ['form_du' => $dang('present_du_de'), 'form_er' => $dang('present_er_sie_es_de'), 'preterite' => $dang('preterite_er_de'), 'perfect' => $dang('perfect_er_de')];
            $dai = ['form_du' => 80, 'form_er' => 80, 'preterite' => 80, 'perfect' => 120];

            if (mb_strlen($inf) > 80 || array_filter($cot, fn ($c, $k) => $c !== null && mb_strlen($c) > $dai[$k], ARRAY_FILTER_USE_BOTH) !== []) {
                $loi('chữ quá dài (nguyên mẫu, ba dạng tối đa 80; Perfekt tối đa 120).');

                continue;
            }

            $tienTo = $dang('separable_prefix_de');
            $phu = match (true) {
                $cot['perfect'] !== null && str_starts_with($cot['perfect'], 'hat ') => 'haben',
                $cot['perfect'] !== null && str_starts_with($cot['perfect'], 'ist ') => 'sein',
                default => null,
            };

            if ($phu === null) {
                $this->bc->canhBao[] = "{$id}: không đoán được trợ động từ từ Perfekt.";
            }

            $cacMau = [];

            foreach (is_array($v['pattern_ids'] ?? null) ? $v['pattern_ids'] : [] as $g) {
                if (isset($mau[$g])) {
                    $cacMau[] = $mau[$g]['the'];
                } else {
                    $this->bc->canhBao[] = "{$id}: mẫu {$g} không có trong file.";
                }
            }

            $vd = GhiThe::viDu([['de' => $v['example_de'] ?? null, 'en' => $v['example_en'] ?? null]]);
            $viet = ($banViet[$id]['de'] ?? null) === $inf ? $banViet[$id] : null;
            $ghiChu = $viet['note'] ?? $dang('grammar_note_en_de');

            if ($viet !== null && isset($vd[0]) && $vd[0]['de'] === $viet['vd']['de']) {
                $vd[0]['vi'] = $viet['vd']['vi'];
                $this->bc->dem('dong_tu_vi_du_vi');
            }

            $extra = array_filter(['example' => $vd[0] ?? null, 'note' => $ghiChu !== null ? Str::limit($ghiChu, 500, '') : null, 'patterns' => array_slice($cacMau, 0, 6)],
                fn ($x) => $x !== null && $x !== []);
            ksort($extra);
            $nghiaId = array_values(array_filter(is_array($v['lookup_sense_ids'] ?? null) ? $v['lookup_sense_ids'] : [], 'is_string'));
            $the = null;

            foreach ($nghiaId as $s) {
                if (isset($theCuaNghia[$s])) {
                    $the = $theCuaNghia[$s][0];

                    break;
                }
            }

            $batQuyTac = self::batQuyTac($inf, $tienTo, $cot['preterite']);
            $this->bc->dem('dong_tu');
            $this->bc->dem('dong_tu cap '.$v['cefr']);
            $this->bc->dem('dong_tu_vi', $viet !== null ? 1 : 0);
            $this->bc->dem('dong_tu_tach', $tienTo !== null ? 1 : 0);
            $this->bc->dem('dong_tu_bat_quy_tac', $batQuyTac ? 1 : 0);
            $this->bc->dem('dong_tu_sein', $phu === 'sein' ? 1 : 0);
            $this->bc->dem('dong_tu_co_ghi_chu', $ghiChu !== null ? 1 : 0);
            $this->bc->dem($the !== null ? 'dong_tu_noi_the' : 'dong_tu_chua_noi_the');

            $ra[$id] = [
                'infinitive' => $inf, 'level' => $cap, 'is_separable' => $tienTo !== null ? 1 : 0, 'prefix' => $tienTo, 'auxiliary' => $phu,
                'is_irregular' => $batQuyTac ? 1 : 0, ...$cot, 'meanings' => ['en' => Str::limit($nghia, 500, ''), ...($viet !== null ? ['vi' => $viet['vi']] : [])], 'extra' => $extra,
                'card_id' => $the, 'sense' => $nghiaId,
            ];
        }

        $this->bc->dem('dong_tu_noi_the', 0);
        $this->bc->dem('dong_tu_chua_noi_the', 0);

        return $ra;
    }

    /** Bất quy tắc khi Präteritum (chữ đầu) không phải thân + "te"/"ete" (bỏ "sich " và tiền tố tách). */
    public static function batQuyTac(string $inf, ?string $tienTo, ?string $preterite): bool
    {
        $goc = (string) preg_replace('/^sich\s+/u', '', $inf);

        if ($tienTo !== null && str_starts_with($goc, $tienTo)) {
            $goc = substr($goc, strlen($tienTo));
        }

        $than = str_ends_with($goc, 'en') ? substr($goc, 0, -2) : (str_ends_with($goc, 'n') ? substr($goc, 0, -1) : null);
        $dau = explode(' ', explode(' / ', trim((string) $preterite))[0])[0];

        return $than === null || $than === '' || ($dau !== $than.'te' && $dau !== $than.'ete');
    }

    /**
     * Thẻ từ → danh sách mẫu (thứ tự id mẫu, tối đa 6), qua nghĩa của chính mẫu và động từ liên quan → nghĩa → thẻ.
     *
     * @param  array<string, array<string, mixed>>  $mau
     * @param  array<string, array<string, mixed>>  $dongTu
     * @param  array<string, list<int>>  $theCuaNghia
     * @return array<int, list<array<string, string>>>
     */
    private function ganMau(array $mau, array $dongTu, array $theCuaNghia): array
    {
        $ra = [];
        $khong = 0;

        foreach ($mau as $m) {
            $the = [];
            $nghia = $m['nghia_id'];

            foreach ($m['dong_tu'] as $vid) {
                array_push($nghia, ...($dongTu[$vid]['sense'] ?? []));
            }

            foreach ($nghia as $s) {
                foreach ($theCuaNghia[$s] ?? [] as $id) {
                    $the[$id] = true;
                }
            }

            $khong += $the === [] ? 1 : 0;

            foreach (array_keys($the) as $id) {
                if (count($ra[$id] ?? []) < 6) {
                    $ra[$id][] = $m['the'];
                }
            }
        }

        $this->bc->dem('the_nhan_mau', count($ra));
        $this->bc->dem('mau_khong_noi_the', $khong);

        return $ra;
    }

    /**
     * @param  array<int, array<string, array<string, mixed>>>  $cay  tầng → mã → {ten, sort, slug, cha?}
     * @return array<string, int> mã chủ đề nhỏ → id
     */
    private function ghiCay(GhiThe $g, array $cay, bool $xuatBan, string $bo): array
    {
        $goc = (string) array_key_first($cay[1]);
        $g->chuDe(1, $cay[1], fn () => null, null, $xuatBan);
        $id = $g->idChuDe();
        $g->chuDe(2, $cay[2], fn () => $id[$goc], null, $xuatBan);
        $id = $g->idChuDe();
        $g->chuDe(3, $cay[3], fn (array $c) => $id[$c['cha']], $bo, $xuatBan);

        return array_intersect_key($g->idChuDe(), $cay[3]);
    }

    /** @param  array<string, array<string, mixed>>  $dongTu */
    private function ghiDongTu(array $dongTu, int $nguonId, bool $xuatBan): void
    {
        $cu = DB::table('verbs')->where('lang', NoiDung::LANG)->whereIn('infinitive', array_column($dongTu, 'infinitive'))->get()->keyBy('infinitive');
        $tao = $sua = $giu = $boSung = $daXoa = 0;
        $chuoi = fn (?array $x) => $x === null || $x === [] ? null : json_encode($x, JSON_UNESCAPED_UNICODE);
        $doc = fn ($v) => is_string($v) && is_array($x = json_decode($v, true)) ? $x : null;

        foreach ($dongTu as $v) {
            $d = $cu[$v['infinitive']] ?? null;
            $cot = array_diff_key($v, ['infinitive' => 0, 'sense' => 0]);

            if ($d === null) {
                DB::table('verbs')->insert([
                    'lang' => NoiDung::LANG, 'infinitive' => $v['infinitive'], ...$cot, 'meanings' => $chuoi($cot['meanings']), 'extra' => $chuoi($cot['extra']),
                    'status' => $xuatBan ? 'published' : 'draft', 'source_id' => $nguonId, 'created_at' => $this->bay, 'updated_at' => $this->bay,
                ]);
                $tao++;

                continue;
            }

            if ($d->deleted_at !== null) {
                $daXoa++;
                $this->bc->canhBao[] = "Động từ {$v['infinitive']} đã xoá mềm trong database: để yên.";

                continue;
            }

            $nghiaCu = $doc($d->meanings) ?? [];

            if ((int) $d->source_id === $nguonId) {
                // Dòng của gói này: theo file
                $moi = [...array_diff_key($cot, ['meanings' => 0, 'extra' => 0]), 'status' => $xuatBan || $d->status === 'published' ? 'published' : 'draft'];
                $nghiaMoi = $cot['meanings'];
                $extraMoi = $cot['extra'] !== [] ? $cot['extra'] : null;
            } else {
                // Dòng của nguồn khác: chỉ điền chỗ trống, thêm nghĩa en, vi khi chưa có
                $moi = [];
                foreach (['level', 'prefix', 'auxiliary', 'form_du', 'form_er', 'preterite', 'perfect', 'card_id'] as $k) {
                    if ($d->{$k} === null && $cot[$k] !== null) {
                        $moi[$k] = $cot[$k];
                    }
                }
                $nghiaMoi = [...$cot['meanings'], ...$nghiaCu];
                $extraMoi = $d->extra === null && $cot['extra'] !== [] ? $cot['extra'] : $doc($d->extra);
            }

            $khac = array_filter($moi, fn ($x, $k) => (string) ($d->{$k} ?? '') !== (string) ($x ?? ''), ARRAY_FILTER_USE_BOTH);

            if ($khac === [] && $nghiaCu == $nghiaMoi && $doc($d->extra) == $extraMoi) {
                $giu++;

                continue;
            }

            DB::table('verbs')->where('id', $d->id)->update([...$khac, 'meanings' => $chuoi($nghiaMoi), 'extra' => $chuoi($extraMoi), 'updated_at' => $this->bay]);
            $sua++;
            $boSung += (int) $d->source_id === $nguonId ? 0 : 1;
        }

        $this->bc->ghiNhan('dong_tu', $tao, $sua, $giu);
        $this->bc->dem('dong_tu_bo_sung', $boSung);
        $this->bc->dem('dong_tu_da_xoa', $daXoa);
    }

    /** @param  array<int, list<array<string, string>>>  $gan  id thẻ → mẫu */
    private function ghiMauVaoThe(array $gan): void
    {
        $sua = $giu = 0;

        foreach (array_chunk(array_keys($gan), 500) as $lo) {
            foreach (DB::table('cards')->whereIn('id', $lo)->get(['id', 'extra', 'version']) as $t) {
                $extra = is_string($t->extra) && is_array($x = json_decode($t->extra, true)) ? $x : [];

                if (($extra['patterns'] ?? null) == $gan[(int) $t->id]) {
                    $giu++;

                    continue;
                }

                $extra['patterns'] = $gan[(int) $t->id];
                ksort($extra);
                DB::table('cards')->where('id', $t->id)->update([
                    'extra' => json_encode($extra, JSON_UNESCAPED_UNICODE), 'version' => (int) $t->version + 1, 'updated_at' => $this->bay,
                ]);
                $sua++;
            }
        }

        $this->bc->ghiNhan('the_co_mau', 0, $sua, $giu);
    }
}
