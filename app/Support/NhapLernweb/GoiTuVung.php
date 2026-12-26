<?php

namespace App\Support\NhapLernweb;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Gói tu-vung (Đức–Anh đợt 1, docs/viec-de-en-dot-1.md phần C): 8.495 từ của raw_v7/vocabulary_forms.json thành cây chủ đề
 * cấp → chương → bài (và gói từ thêm theo cấp) và thẻ vocab nghĩa tiếng Anh. Chạy lại không nhân đôi: khoá theo form_id.
 */
final class GoiTuVung
{
    private const NGUON = 'lernweb-kurs';

    private const NGUON_IPA = 'wiktionary-de';

    private const CAP = GhiThe::CAP;

    private const LOAI_TU = GhiThe::LOAI_TU;

    private const KHAC = GhiThe::KHAC;

    private const GIONG = GhiThe::GIONG;

    /** Khoá extra mà bản V6 không có: giữ giá trị đang có ở thẻ (patterns do gói cum-tu ghi từ đợt 11, gender_tip do gói tu-vi). */
    private const GIU_EXTRA = ['article_variants', 'gender_tip', 'patterns', 'register'];

    private BaoCao $bc;

    private string $raw;

    private int $bay;

    private GhiThe $ghi;

    private SuaTu $sua;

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
        $this->sua = SuaTu::doc(config('lernweb.sua_tu'));
        $v6 = NhapLernweb::thuMucWortschatz($this->raw);
        $this->bc->nguon[] = $v6 !== null ? 'Dữ liệu: wortschatz V6 '.NhapLernweb::phienBanWortschatz($v6) : 'Dữ liệu: vocabulary_forms.json';
        [$the, $chuDe] = $v6 !== null ? $this->docTheV6($v6) : $this->docThe();
        $the = $this->sua->apDung($the, $this->bc);

        if ($this->bc->coLoi() || ! $ghi) {
            return $this->bc;
        }

        $nguon = NguonMacDinh::bao($maNguon, true) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\".");
        NguonMacDinh::bao(self::NGUON_IPA, true);
        $this->ghi = new GhiThe($this->bc, $this->bay);
        $chuDeId = $this->ghiChuDe($chuDe, $xuatBan);
        $this->ghi->ghiThe($the, $chuDeId, (int) $nguon['id'], $xuatBan, ['lw-v-', 'lw-x-']);
        $this->ghi->demLaiChuDe(array_values($chuDeId));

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
     * Đọc, kiểm từng bản ghi; dựng dữ liệu thẻ và các chủ đề nhỏ cần có. $ds null: đọc vocabulary_forms.json; có: bản ghi V6 đã đổi
     * sang tên trường cũ (docTheV6), $nghia là bảng nghĩa gọn theo sense_id.
     *
     * @param  iterable<int, array<string, mixed>|null>|null  $ds
     * @param  array<string, array<string, mixed>>|null  $nghiaV6
     * @return array{0: list<array<string, mixed>>, 1: array<string, array<string, mixed>>}
     */
    private function docThe(?iterable $ds = null, ?array $nghiaV6 = null): array
    {
        $the = [];
        $chuDe = [];
        $daGap = [];
        $thuTuThem = [];
        $viTri = 0;

        foreach ($ds ?? NhapLernweb::docTungBanGhi($this->raw.'/vocabulary_forms.json') as $r) {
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
                $chuDe[$maChuDe] ??= ['ten' => $this->sua->tenBo($tenChuDe), 'cha' => "lw-x-{$capChu}", 'cap' => (string) $r['level'], 'sort' => (int) $so,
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

            if ($nghiaV6 !== null) {
                $x = $this->theV6($r, $nghiaV6, $maoTu, $loi);

                if ($x === null) {
                    continue;
                }

                $this->bc->dem('cap '.$r['level']);
                $the[] = [
                    'card_key' => 'lw-'.($them ? 'x' : 'v')."-{$m[2]}-{$m[3]}", 'chu_de' => $maChuDe, 'front' => $truoc, 'article' => $maoTu,
                    ...$x, 'pos' => $loai, 'level' => $cap, 'lektion' => $baiMa, 'source_topic' => (string) ($r['chapter_or_level'] ?? ''),
                    'nghia' => $nghia, 'goc' => mb_strtolower($goc !== '' ? $goc : $hien),
                ];

                continue;
            }

            $soNhieu = is_string($r['plural_display'] ?? null) && $r['plural_display'] !== '' ? $r['plural_display'] : null;
            $extra = array_filter([
                'ipa' => is_string($r['ipa'] ?? null) && trim($r['ipa']) !== '' ? Str::limit(trim($r['ipa'], " /[]\t"), 120, '') : null,
                'collocations' => GhiThe::dsChu($r['combination_display_de'] ?? null, 6, 120),
                'patterns' => self::mauGioiTu($r['preposition_patterns'] ?? null),
                'register' => is_string($r['register'] ?? null) && $r['register'] !== '' ? $r['register'] : null,
                'article_variants' => GhiThe::dsChu($r['article_variants'] ?? null, 4, 10),
                'ipa_source' => is_string($r['ipa_status'] ?? null) && $r['ipa_status'] !== '' ? $r['ipa_status'] : null,
            ], fn ($v) => $v !== null && $v !== []);
            ksort($extra);

            $this->bc->dem('cap '.$r['level']);
            $the[] = [
                'card_key' => 'lw-'.($them ? 'x' : 'v')."-{$m[2]}-{$m[3]}", 'chu_de' => $maChuDe,
                'front' => $truoc, 'article' => $maoTu, 'gender' => $soNhieu === '(Pl.)' ? 'p' : (self::GIONG[$maoTu] ?? null),
                'forms' => $soNhieu === '(Pl.)' ? null : $soNhieu, 'pos' => $loai, 'level' => $cap, 'lektion' => $baiMa,
                'source_topic' => (string) ($r['chapter_or_level'] ?? ''), 'extra' => $extra, 'giu_extra' => ['gender_tip'],
                'nghia' => $nghia,
                'vi_du' => $viDu !== '' ? [['de' => $viDu, 'en' => is_string($r['example_en'] ?? null) && trim($r['example_en']) !== '' ? trim($r['example_en']) : null]] : [],
                'goc' => mb_strtolower($goc !== '' ? $goc : $hien),
            ];
        }

        if ($the === [] && ! $this->bc->coLoi()) {
            $this->bc->loi[] = 'Không có bản ghi nào trong '.($ds === null ? 'vocabulary_forms.json' : 'wortschatz/forms.jsonl').'.';
        }

        $this->bc->dem('chu_de_nho', count($chuDe));

        return [$the, $chuDe];
    }

    /**
     * Bản Wortschatz V6 (đợt 10, docs/viec-de-en-dot-10.md mục 4): forms.jsonl cùng form_id với vocabulary_forms.json, thêm sense_ids
     * trỏ vào senses.jsonl (số nhiều, câu ví dụ, ghi chú dùng từ, nguồn IPA). Đổi sang tên trường cũ rồi đọc như docThe.
     *
     * @return array{0: list<array<string, mixed>>, 1: array<string, array<string, mixed>>}
     */
    private function docTheV6(string $thuMuc): array
    {
        $dong = [];
        $can = [];

        foreach (NhapLernweb::docJsonl($thuMuc.'/forms.jsonl') as $so => $r) {
            if ($r === null) {
                $this->bc->loi[] = "forms.jsonl dòng {$so}: không đọc được JSON.";

                continue;
            }

            $them = str_starts_with((string) ($r['form_id'] ?? ''), 'vocab_extra.');
            $sid = array_values(array_filter(is_array($r['sense_ids'] ?? null) ? $r['sense_ids'] : [], 'is_string'));

            foreach ($sid as $s) {
                $can[$s] = true;
            }

            $dong[] = [
                ...$r, 'sense_ids' => $sid,
                'lesson_or_theme' => $them ? ($r['theme'] ?? null) : ($r['lesson_id'] ?? null),
                'chapter_or_level' => $them ? ($r['level'] ?? null) : ($r['chapter_id'] ?? null),
            ];
        }

        $nghia = [];

        foreach (NhapLernweb::docJsonl($thuMuc.'/senses.jsonl') as $so => $s) {
            if ($s === null) {
                $this->bc->loi[] = "senses.jsonl dòng {$so}: không đọc được JSON.";

                continue;
            }

            $sid = is_string($s['sense_id'] ?? null) ? $s['sense_id'] : '';

            if (! isset($can[$sid])) {
                continue;
            }

            $quaDai = 0;
            $nghia[$sid] = [
                'plural_status' => is_string($s['plural_status'] ?? null) ? $s['plural_status'] : null,
                'ipa_dictionary' => is_string($s['ipa_dictionary'] ?? null) && trim($s['ipa_dictionary']) !== '' ? trim($s['ipa_dictionary']) : null,
                'vi_du' => GhiThe::viDu($s['examples'] ?? null, $quaDai),
                'ghi_chu' => GhiThe::dsChu($s['usage_notes'] ?? null, 20, 500),
            ];

            if ($quaDai > 0) {
                $this->bc->canhBao[] = "{$sid}: {$quaDai} câu ví dụ quá 600 ký tự, bỏ qua.";
            }
        }

        return $this->docThe($dong, $nghia);
    }

    /**
     * Các cột của thẻ theo bản V6: gender, forms, extra, giu_extra, vi_du, note. Null khi lỗi (đã ghi vào báo cáo).
     *
     * @param  array<string, mixed>  $r
     * @param  array<string, array<string, mixed>>  $nghia
     * @param  callable(string): mixed  $loi
     * @return array<string, mixed>|null
     */
    private function theV6(array $r, array $nghia, ?string $maoTu, callable $loi): ?array
    {
        $sid = $r['sense_ids'];

        if ($sid === [] || ! isset($nghia[$sid[0]])) {
            $loi('sense_ids trống hoặc nghĩa '.($sid[0] ?? '?').' không có trong senses.jsonl.');

            return null;
        }

        $dau = $nghia[$sid[0]];
        [$giong, $soNhieu] = GhiThe::soNhieu($dau['plural_status'], $r['plural_display'] ?? null);
        $viDu = [];
        $ghiChu = [];

        foreach ($sid as $s) {
            array_push($viDu, ...($nghia[$s]['vi_du'] ?? []));
            array_push($ghiChu, ...($nghia[$s]['ghi_chu'] ?? []));
        }

        $viDu = array_slice($viDu, 0, GhiThe::VI_DU);
        $ghiChu = GhiThe::ghiChu($ghiChu);
        $ipa = GhiThe::ipa($r['ipa'] ?? null);
        $nguonIpa = $dau['ipa_dictionary'] ?? (is_string($r['ipa_status'] ?? null) && $r['ipa_status'] !== '' ? $r['ipa_status'] : null);
        $extra = array_filter([
            'ipa' => $ipa,
            'ipa_source' => $ipa !== null ? $nguonIpa : null,
            'collocations' => GhiThe::dsChu($r['combination_display_de'] ?? null, 6, 120),
        ], fn ($v) => $v !== null && $v !== []);
        ksort($extra);

        $this->bc->dem('vi_du', count($viDu));
        $this->bc->dem('co_ipa', $ipa !== null ? 1 : 0);
        $this->bc->dem('co_ghi_chu', $ghiChu !== null ? 1 : 0);

        if (in_array($dau['plural_status'], ['full_form', 'normally_singular', 'plural_entry'], true)) {
            $this->bc->dem('so_nhieu '.$dau['plural_status']);
        }

        return [
            'gender' => $giong ?? (self::GIONG[$maoTu] ?? null), 'forms' => $soNhieu, 'extra' => $extra, 'giu_extra' => self::GIU_EXTRA,
            'vi_du' => $viDu, 'note' => $ghiChu,
        ];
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

        $this->ghi->chuDe(1, $nhom, fn () => null, null, $xuatBan);
        $id = $this->ghi->idChuDe();
        $this->ghi->chuDe(2, $vua, fn (array $c) => $id['lw-'.strtolower($c['cap'])], null, $xuatBan);
        $id = $this->ghi->idChuDe();
        $this->ghi->chuDe(3, $nho, fn (array $c) => $id[$c['cha']], 'vocab', $xuatBan);
        $id = $this->ghi->idChuDe();

        return array_intersect_key($id, $nho);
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
