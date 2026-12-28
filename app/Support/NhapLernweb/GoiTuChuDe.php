<?php

namespace App\Support\NhapLernweb;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Gói tu-chu-de (Đức–Anh đợt 10, docs/viec-de-en-dot-10.md mục 5): các nghĩa route = reference của raw_v7/wortschatz/senses.jsonl
 * (từ theo chủ đề, không gắn bài, không có cấp) thành thẻ vocab dưới cây "Wortschatz nach Themen" → chủ đề → bộ sưu tập.
 * Bỏ nghĩa trùng (chữ Đức + nghĩa tiếng Anh) với từ khoá học hay với nghĩa trước. Chạy lại không nhân đôi: khoá theo sense_id.
 */
final class GoiTuChuDe
{
    private const NGUON = 'lernweb-wortschatz';

    private const NGUON_IPA = 'wiktionary-de';

    private const GOC = 'lw-t';

    private BaoCao $bc;

    private int $bay;

    /** @param  array{ghi: bool, ban_nhap: bool, nguon_ma: string|null}  $tuyChon */
    public function __construct(private readonly string $thuMuc, private readonly array $tuyChon) {}

    public function chay(): BaoCao
    {
        $raw = NhapLernweb::thuMucRaw($this->thuMuc);
        $ws = NhapLernweb::thuMucWortschatz($raw)
            ?? throw new RuntimeException("Không thấy raw_v7/wortschatz/ (forms.jsonl, senses.jsonl, meta.json) trong \"{$raw}\": chạy tools/lernweb/tach_wortschatz.py.");
        $this->bc = new BaoCao('tu-chu-de', $ws);
        $this->bay = time();
        $ghi = $this->tuyChon['ghi'];

        $maNguon = $this->tuyChon['nguon_ma'] ?? self::NGUON;
        $nguon = NguonMacDinh::bao($maNguon, false) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\" (Quản trị → Nguồn).");
        $ipa = NguonMacDinh::bao(self::NGUON_IPA, false);

        foreach ([$nguon, $ipa] as $n) {
            if ($n !== null) {
                $this->bc->nguon[] = "{$n['code']} (".($n['tao_moi'] ? ($ghi ? 'vừa tạo' : 'sẽ tạo') : 'đã có').", quyền dùng {$n['commercial_use']})";
            }
        }

        $this->bc->nguon[] = 'Dữ liệu: wortschatz V6 '.NhapLernweb::phienBanWortschatz($ws);
        $xuatBan = ! $this->tuyChon['ban_nhap'] && NguonMacDinh::duocXuatBan($nguon['commercial_use']);

        if (! $this->tuyChon['ban_nhap'] && ! $xuatBan) {
            $this->bc->canhBao[] = "Nguồn {$nguon['code']} có quyền dùng \"{$nguon['commercial_use']}\": ghi nháp, không xuất bản.";
        }

        $chuDeLon = $this->docMeta($ws);
        [$the, $vua, $nho] = $this->docThe($ws, $chuDeLon);

        if ($this->bc->coLoi() || ! $ghi) {
            return $this->bc;
        }

        $nguon = NguonMacDinh::bao($maNguon, true) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\".");
        NguonMacDinh::bao(self::NGUON_IPA, true);
        $g = new GhiThe($this->bc, $this->bay);

        $g->chuDe(1, [self::GOC => ['ten' => 'Wortschatz nach Themen · Vocabulary by topic', 'sort' => 20, 'slug' => 'lw-wortschatz-nach-themen']],
            fn () => null, null, $xuatBan);
        $id = $g->idChuDe();
        $g->chuDe(2, $vua, fn () => $id[self::GOC], null, $xuatBan);
        $id = $g->idChuDe();
        $g->chuDe(3, $nho, fn (array $c) => $id[$c['cha']], 'vocab', $xuatBan);
        $chuDeId = array_intersect_key($g->idChuDe(), $nho);

        $g->ghiThe($the, $chuDeId, (int) $nguon['id'], $xuatBan, ['lw-s-']);
        $g->demLaiChuDe(array_values($chuDeId));

        DB::table('audit_logs')->insert([
            'actor_id' => null, 'action' => 'noi_dung.nhap_lernweb',
            'changes' => json_encode(['after' => ['goi' => 'tu-chu-de', 'ghi' => $this->bc->ghi]], JSON_UNESCAPED_UNICODE),
            'created_at' => $this->bay,
        ]);
        $this->bc->daGhiVao = true;

        return $this->bc;
    }

    /** @return array<string, array{de: string, en: string}> mã chủ đề (T01) → tên */
    private function docMeta(string $ws): array
    {
        $meta = json_decode((string) file_get_contents($ws.'/meta.json'), true);
        $ra = [];

        foreach (is_array($meta) && is_array($meta['topics'] ?? null) ? $meta['topics'] : [] as $t) {
            if (is_array($t) && is_string($t['topic_id'] ?? null) && preg_match('/^T\d{2}$/', $t['topic_id']) === 1) {
                $ra[$t['topic_id']] = ['de' => trim((string) ($t['de'] ?? '')), 'en' => trim((string) ($t['en'] ?? ''))];
            }
        }

        if ($ra === []) {
            $this->bc->loi[] = 'meta.json không có danh sách topics (topic_id dạng T01).';
        }

        return $ra;
    }

    /**
     * @param  array<string, array{de: string, en: string}>  $chuDeLon
     * @return array{0: list<array<string, mixed>>, 1: array<string, array<string, mixed>>, 2: array<string, array<string, mixed>>}
     */
    private function docThe(string $ws, array $chuDeLon): array
    {
        $daCo = [];

        foreach (NhapLernweb::docJsonl($ws.'/forms.jsonl') as $so => $r) {
            if ($r === null) {
                $this->bc->loi[] = "forms.jsonl dòng {$so}: không đọc được JSON.";

                continue;
            }

            $daCo[self::khoaTrung($r['display_de'] ?? null, $r['english'] ?? null)] = true;
        }

        // Bộ mà dữ liệu gốc chỉ đặt tên tiếng Đức thì hiện thêm tên tiếng Anh
        $sua = SuaTu::doc(config('lernweb.sua_tu'));
        $the = [];
        $vua = [];
        $nho = [];
        $slug = [];
        $thuTu = [];
        $daGap = [];

        foreach (NhapLernweb::docJsonl($ws.'/senses.jsonl') as $so => $s) {
            if ($s === null) {
                $this->bc->loi[] = "senses.jsonl dòng {$so}: không đọc được JSON.";

                continue;
            }

            if (($s['route'] ?? null) !== 'reference') {
                continue;
            }

            $this->bc->dem('doc');
            $sid = is_string($s['sense_id'] ?? null) ? $s['sense_id'] : '';
            $loi = fn (string $chu) => $this->bc->loi[] = ($sid !== '' ? $sid : "senses.jsonl dòng {$so}").": {$chu}";

            if (preg_match('/^sense_([0-9a-f]{20})$/', $sid, $m) !== 1) {
                $loi('thiếu sense_id hoặc sense_id sai dạng.');

                continue;
            }

            if (isset($daGap[$sid])) {
                $loi('sense_id trùng.');

                continue;
            }

            $daGap[$sid] = true;
            $duc = trim((string) ($s['german'] ?? ''));
            $nghia = trim((string) ($s['english'] ?? ''));
            $chuDe = is_string($s['primary_topic_id'] ?? null) ? $s['primary_topic_id'] : '';
            $bst = is_array($s['source_collections'] ?? null) && is_string($s['source_collections'][0] ?? null) ? trim($s['source_collections'][0]) : '';

            if ($duc === '' || $nghia === '' || $bst === '') {
                $loi('thiếu german, english hoặc source_collections.');

                continue;
            }

            if (mb_strlen($duc) > 500 || mb_strlen($nghia) > 500 || mb_strlen($bst) > 160) {
                $loi('chữ quá dài (german, english tối đa 500; tên bộ tối đa 160).');

                continue;
            }

            if (! isset($chuDeLon[$chuDe])) {
                $loi("chủ đề \"{$chuDe}\" không có trong meta.json.");

                continue;
            }

            $khoa = self::khoaTrung($duc, $nghia);

            if (isset($daCo[$khoa])) {
                $this->bc->dem('bo_trung');

                continue;
            }

            $daCo[$khoa] = true;

            // Chủ đề vừa và nhỏ của thẻ
            $maVua = 'lw-'.strtolower($chuDe);
            $vua[$maVua] ??= ['ten' => $chuDeLon[$chuDe]['de'].' · '.$chuDeLon[$chuDe]['en'], 'sort' => (int) substr($chuDe, 1),
                'slug' => $maVua.'-'.(Str::slug($chuDeLon[$chuDe]['de']) ?: 'thema')];
            $bam = substr(sha1("{$chuDe}|{$bst}"), 0, 8);
            $maNho = 'lw-c-'.$bam;

            if (! isset($nho[$maNho])) {
                $thuTu[$chuDe] = ($thuTu[$chuDe] ?? 0) + 1;
                $sl = $maVua.'-'.(Str::slug($bst) ?: $bam);

                // Bộ cùng tên với chủ đề vừa (vd bộ "Wetter" trong chủ đề Wetter): thêm mã băm để slug không trùng
                if ($sl === $vua[$maVua]['slug']) {
                    $sl .= '-'.$bam;
                }

                if (isset($slug[$sl])) {
                    $loi("bộ \"{$bst}\" ra slug trùng với bộ khác ({$sl}).");

                    continue;
                }

                $slug[$sl] = true;
                $nho[$maNho] = ['ten' => $sua->tenBo($bst), 'cha' => $maVua, 'sort' => $thuTu[$chuDe], 'slug' => $sl, 'khoa' => "{$chuDe}|{$bst}"];
            } elseif ($nho[$maNho]['khoa'] !== "{$chuDe}|{$bst}") {
                $loi("bộ \"{$bst}\" ra mã trùng với bộ khác ({$maNho}).");

                continue;
            }

            $loaiGoc = is_array($s['pos_tags'] ?? null) && is_string($s['pos_tags'][0] ?? null) ? $s['pos_tags'][0] : '';
            $loai = GhiThe::LOAI_TU[$loaiGoc] ?? 'other';

            if (! isset(GhiThe::LOAI_TU[$loaiGoc]) && ! in_array($loaiGoc, GhiThe::KHAC, true)) {
                $this->bc->canhBao[] = "loại từ lạ \"{$loaiGoc}\", ghi là other.";
            }

            $maoTu = in_array($s['article'] ?? null, ['der', 'die', 'das'], true) ? $s['article'] : null;
            $trangThai = is_string($s['plural_status'] ?? null) ? $s['plural_status'] : null;
            [$giong, $soNhieu] = GhiThe::soNhieu($trangThai, $s['plural_display'] ?? null);
            $quaDai = 0;
            $viDu = GhiThe::viDu($s['examples'] ?? null, $quaDai);

            if ($quaDai > 0) {
                $this->bc->canhBao[] = "{$sid}: {$quaDai} câu ví dụ quá 600 ký tự, bỏ qua.";
            }

            $ipa = GhiThe::ipa(is_array($s['ipa_display_candidates'] ?? null) ? ($s['ipa_display_candidates'][0] ?? null) : null);
            $nguonIpa = is_string($s['ipa_dictionary'] ?? null) && trim($s['ipa_dictionary']) !== '' ? trim($s['ipa_dictionary'])
                : (is_string($s['ipa_status'] ?? null) && $s['ipa_status'] !== '' ? $s['ipa_status'] : null);
            $linhVuc = GhiThe::dsChu($s['domain_ids'] ?? null, 10, 10);
            $extra = array_filter([
                'ipa' => $ipa, 'ipa_source' => $ipa !== null ? $nguonIpa : null, 'domains' => $linhVuc,
            ], fn ($v) => $v !== null && $v !== []);
            ksort($extra);
            $goc = trim((string) ($s['lemma'] ?? ''));

            $this->bc->dem('loai '.($loaiGoc !== '' ? $loaiGoc : '?'));
            $this->bc->dem('vi_du', count($viDu));
            $this->bc->dem('co_ipa', $ipa !== null ? 1 : 0);
            $this->bc->dem('co_domain', $linhVuc !== [] ? 1 : 0);

            $the[] = [
                'card_key' => 'lw-s-'.$m[1], 'chu_de' => $maNho, 'front' => $duc, 'article' => $maoTu,
                'gender' => $giong ?? (GhiThe::GIONG[$maoTu] ?? null), 'forms' => $soNhieu, 'pos' => $loai, 'level' => null, 'lektion' => null,
                'source_topic' => Str::limit("{$chuDe} · {$bst}", 160, ''), 'extra' => $extra, 'giu_extra' => ['patterns'],
                'nghia' => $nghia, 'vi_du' => $viDu, 'note' => GhiThe::ghiChu($s['usage_notes'] ?? null),
                'goc' => mb_strtolower($goc !== '' ? $goc : $duc),
            ];
        }

        if ($the === [] && ! $this->bc->coLoi()) {
            $this->bc->loi[] = 'Không có nghĩa route = reference nào trong senses.jsonl.';
        }

        $the = $sua->apDung($the, $this->bc);
        $this->kiemSlug($vua, $nho);
        $this->bc->dem('bo_trung', 0);
        $this->bc->dem('the', count($the));
        $this->bc->dem('chu_de_vua', count($vua));
        $this->bc->dem('chu_de_nho', count($nho));

        return [$the, $vua, $nho];
    }

    /**
     * Slug của chủ đề sắp ghi không được đang thuộc một chủ đề mã khác (upsert sẽ ghi đè dòng đó).
     *
     * @param  array<string, array<string, mixed>>  $vua
     * @param  array<string, array<string, mixed>>  $nho
     */
    private function kiemSlug(array $vua, array $nho): void
    {
        $theoSlug = [];

        foreach ([...$vua, ...$nho] as $ma => $c) {
            $theoSlug[(string) $c['slug']] = (string) $ma;
        }

        if ($theoSlug === []) {
            return;
        }

        foreach (DB::table('topics')->whereIn('slug', array_keys($theoSlug))->get(['slug', 'code']) as $t) {
            if ($t->code !== $theoSlug[(string) $t->slug]) {
                $this->bc->loi[] = "Slug {$t->slug} đã thuộc chủ đề mã ".($t->code ?? '(trống)').' (Quản trị → Chủ đề).';
            }
        }
    }

    private static function khoaTrung(mixed $duc, mixed $nghia): string
    {
        return mb_strtolower(trim(is_string($duc) ? $duc : ''))."\t".mb_strtolower(trim(is_string($nghia) ? $nghia : ''));
    }
}
