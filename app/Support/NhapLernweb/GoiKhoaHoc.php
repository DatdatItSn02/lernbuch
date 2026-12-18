<?php

namespace App\Support\NhapLernweb;

use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Gói khoa-hoc (Đức–Anh đợt 2, docs/viec-de-en-dot-2.md mục C): 72 file raw_v7/chapters/K*.json thành khoá học theo chương
 * (course_chapters, course_sections, course_blocks), bài ngữ pháp tiếng Anh (một bài mỗi khối Grammatik), bộ bài section
 * course (một bộ mỗi khối có bài tập) và câu bài tập. Hai lượt: lượt 1 đọc và kiểm từng chương (không giữ lại), lượt 2 ghi,
 * mỗi chương một transaction. Chạy lại không nhân đôi: khoá theo mã trong dữ liệu.
 */
final class GoiKhoaHoc
{
    private const NGUON = 'lernweb-kurs';

    private const CAP = ['A1' => 1, 'A2' => 2, 'B1' => 3, 'B2' => 4, 'C1' => 5, 'C2' => 6];

    /** Dòng courses của khoá (quyết định 6 của file việc). */
    public const KHOA = [
        'slug' => 'deutsch-a1-c2', 'target_lang' => 'de', 'base_lang' => 'en', 'meaning_langs' => '["en","vi","zh"]',
        'title' => 'Deutsch A1–C2', 'level_min' => 1, 'level_max' => 6, 'status' => 'published', 'sort' => 2,
    ];

    /** Chữ đầu tiêu đề khối → kind của course_blocks. */
    private const KHOI = [
        'Lernziele' => 'goals', 'Wortschatz' => 'vocab', 'Dialog' => 'dialog', 'Grammatik' => 'grammar', 'Übungen' => 'exercises',
        'Text' => 'text', 'Lesen' => 'reading', 'Hören' => 'listening', 'Hörtext' => 'script', 'Schreiben' => 'writing', 'Sprechen' => 'speaking',
    ];

    private string $raw;

    private BaoCao $bc;

    private int $bay;

    /** @var array<string, list<array{id: string, theme: string}>> mã chương → tuyến chủ đề */
    private array $tuyen = [];

    /** @var array<string, int> mã chủ đề lw-… → id */
    private array $chuDe = [];

    /** @param  array{ghi: bool, ban_nhap: bool, nguon_ma: string|null}  $tuyChon */
    public function __construct(private readonly string $thuMuc, private readonly array $tuyChon) {}

    public function chay(): BaoCao
    {
        $this->raw = NhapLernweb::thuMucRaw($this->thuMuc);
        $this->bc = new BaoCao('khoa-hoc', $this->raw);
        $this->bay = time();
        $ghi = $this->tuyChon['ghi'];

        $maNguon = $this->tuyChon['nguon_ma'] ?? self::NGUON;
        $nguon = NguonMacDinh::bao($maNguon, false) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\" (Quản trị → Nguồn).");
        $this->bc->nguon[] = "{$nguon['code']} (".($nguon['tao_moi'] ? ($ghi ? 'vừa tạo' : 'sẽ tạo') : 'đã có').", quyền dùng {$nguon['commercial_use']})";
        $xuatBan = ! $this->tuyChon['ban_nhap'] && NguonMacDinh::duocXuatBan($nguon['commercial_use']);

        if (! $this->tuyChon['ban_nhap'] && ! $xuatBan) {
            $this->bc->canhBao[] = "Nguồn {$nguon['code']} có quyền dùng \"{$nguon['commercial_use']}\": ghi nháp, không xuất bản.";
        }

        $tep = glob($this->raw.'/chapters/K*.json') ?: [];
        sort($tep, SORT_STRING);

        if ($tep === []) {
            throw new RuntimeException("Không có file chương nào trong {$this->raw}/chapters.");
        }

        $this->napTuyen();

        // Lượt 1: đọc, chuyển, kiểm; đếm rồi bỏ
        $maKhoi = [];
        $maCau = [];

        foreach ($tep as $t) {
            $ch = $this->docChuong($t);

            if ($ch === null) {
                continue;
            }

            $this->dem($ch);

            foreach ($ch['phan'] as $p) {
                foreach ($p['khoi'] as $k) {
                    if (isset($maKhoi[$k['code']])) {
                        $this->bc->loi[] = "{$k['code']}: mã khối trùng.";
                    }

                    $maKhoi[$k['code']] = true;

                    foreach ($k['cau'] as $c) {
                        if (isset($maCau[$c['sig']])) {
                            $this->bc->loi[] = substr($c['sig'], 3).': mã câu trùng.';
                        }

                        $maCau[$c['sig']] = true;
                    }
                }
            }
        }

        if ($this->bc->coLoi() || ! $ghi) {
            return $this->bc;
        }

        // Lượt 2: ghi từng chương
        $nguon = NguonMacDinh::bao($maNguon, true) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\".");
        $khoaId = $this->khoa();
        $this->chuDe = DB::table('topics')->where('lang', NoiDung::LANG)->where('code', 'like', 'lw-%')->whereNull('deleted_at')
            ->pluck('id', 'code')->map(fn ($v) => (int) $v)->all();

        if (! isset($this->chuDe['lw-k01'])) {
            $this->bc->canhBao[] = 'Chưa có chủ đề từ vựng Lernweb: chạy gói tu-vung trước rồi chạy lại gói này để nối chương với từ vựng.';
        }

        foreach ($tep as $t) {
            // Cảnh báo khi đọc đã có ở lượt 1: không ghi lần hai
            $soCanhBao = count($this->bc->canhBao);
            $ch = $this->docChuong($t);
            array_splice($this->bc->canhBao, $soCanhBao);

            if ($ch !== null) {
                DB::transaction(fn () => $this->ghiChuong($ch, $khoaId, (int) $nguon['id'], $xuatBan));
            }
        }

        $this->baoKhongConTrongFile(array_keys($maCau), array_keys($maKhoi));

        DB::table('audit_logs')->insert([
            'actor_id' => null, 'action' => 'noi_dung.nhap_lernweb',
            'changes' => json_encode(['after' => ['goi' => 'khoa-hoc', 'ghi' => $this->bc->ghi]], JSON_UNESCAPED_UNICODE),
            'created_at' => $this->bay,
        ]);
        $this->bc->daGhiVao = true;

        return $this->bc;
    }

    /** Tuyến chủ đề của từng chương từ raw_v7/pathways.json; thiếu file thì cảnh báo. */
    private function napTuyen(): void
    {
        $tep = $this->raw.'/pathways.json';

        if (! is_file($tep)) {
            $this->bc->canhBao[] = 'Không có pathways.json: chương không có tuyến chủ đề.';

            return;
        }

        $d = json_decode((string) file_get_contents($tep), true);

        foreach (is_array($d) && is_array($d['routes'] ?? null) ? $d['routes'] : [] as $r) {
            if (! is_array($r) || ! is_string($r['id'] ?? null)) {
                continue;
            }

            foreach (is_array($r['steps'] ?? null) ? $r['steps'] : [] as $s) {
                if (is_array($s) && is_string($s['chapter'] ?? null)) {
                    $this->tuyen[$s['chapter']][] = ['id' => $r['id'], 'theme' => (string) ($r['theme'] ?? '')];
                }
            }
        }
    }

    /**
     * Đọc và chuyển một file chương; có lỗi thì ghi vào báo cáo và trả null. JSON hỏng: RuntimeException (mã 2).
     *
     * @return array<string, mixed>|null
     */
    private function docChuong(string $tep): ?array
    {
        $chu = (string) preg_replace('/^\xEF\xBB\xBF/', '', (string) file_get_contents($tep));
        $d = json_decode($chu, true);

        if (! is_array($d)) {
            throw new RuntimeException('File '.basename($tep).' không phải JSON hợp lệ.');
        }

        $meta = is_array($d['meta'] ?? null) ? $d['meta'] : [];
        $ma = is_string($meta['id'] ?? null) ? $meta['id'] : '';
        $cap = self::CAP[substr((string) ($meta['level'] ?? ''), 0, 2)] ?? null;
        $loi = count($this->bc->loi);

        if (preg_match('/^K\d\d$/', $ma) !== 1) {
            $this->bc->loi[] = basename($tep).': meta.id thiếu hoặc lạ.';

            return null;
        }

        if ($cap === null) {
            $this->bc->loi[] = "{$ma}: meta.level lạ.";
        }

        $tenDe = trim((string) ($meta['title_de'] ?? ''));
        $tenEn = trim((string) ($meta['title_en'] ?? ''));

        if ($tenDe === '' || mb_strlen($tenDe) > 200 || mb_strlen($tenEn) > 200) {
            $this->bc->loi[] = "{$ma}: tên chương thiếu hoặc dài quá 200 ký tự.";
        }

        $so = (int) substr($ma, 1);
        $theme = is_array($d['curriculum_links'] ?? null) && is_string($d['curriculum_links']['theme'] ?? null) ? $d['curriculum_links']['theme'] : null;
        $ch = [
            'code' => $ma, 'so' => $so, 'level' => $cap ?? 1, 'sublevel' => is_string($meta['level'] ?? null) ? substr($meta['level'], 0, 8) : null,
            'title_de' => $tenDe, 'title_en' => $tenEn !== '' ? $tenEn : null,
            'hours' => is_int($meta['hours'] ?? null) ? max(0, min(255, $meta['hours'])) : null,
            'meta' => [
                'goethe' => self::dsChuoi($meta['goethe'] ?? null), 'grammar' => self::dsChuoi($meta['grammar'] ?? null),
                'topics' => self::dsChuoi($meta['topics'] ?? null), 'theme' => $theme, 'routes' => $this->tuyen[$ma] ?? [],
            ],
            'phan' => [], 'bai' => [],
        ];

        foreach (is_array($d['sections'] ?? null) ? array_values($d['sections']) : [] as $si => $s) {
            $p = $this->docPhan($ch, $si, is_array($s) ? $s : []);

            if ($p !== null) {
                $ch['phan'][] = $p;
            }
        }

        if ($ch['phan'] === []) {
            $this->bc->loi[] = "{$ma}: không có phần nào.";
        }

        return count($this->bc->loi) > $loi ? null : $ch;
    }

    /**
     * @param  array<string, mixed>  $ch
     * @param  array<string, mixed>  $s
     * @return array<string, mixed>|null
     */
    private function docPhan(array &$ch, int $si, array $s): ?array
    {
        $ma = sprintf('%s.S%02d', $ch['code'], $si);
        $tieuDe = trim((string) ($s['title'] ?? ''));
        $baiMa = null;

        if (preg_match('/^(K\d\d[ABC]) · (.+)$/u', $tieuDe, $m) === 1) {
            [$de, $en] = ChuyenVanBan::tachTieuDe($m[2], ' — ');
            $kieu = 'lesson';
            $baiMa = $m[1];
        } else {
            [$de, $en] = ChuyenVanBan::tachTieuDe($tieuDe);
            $kieu = match (true) {
                str_starts_with($tieuDe, 'Überblick · ') => 'overview',
                str_starts_with($tieuDe, 'Aussprache · ') => 'pronunciation',
                str_starts_with($tieuDe, 'Landeskunde · ') => 'culture',
                str_starts_with($tieuDe, 'Vier Fertigkeiten · ') => 'skills',
                str_starts_with($tieuDe, 'Selbsttest') || str_starts_with($tieuDe, 'Mini-Test') => 'selftest',
                default => null,
            };
        }

        if ($kieu === null) {
            $this->bc->loi[] = "{$ma}: tiêu đề phần lạ \"".mb_substr($tieuDe, 0, 60).'".';

            return null;
        }

        if (mb_strlen($de) > 200 || mb_strlen((string) $en) > 200) {
            $this->bc->loi[] = "{$ma}: tiêu đề phần dài quá 200 ký tự.";

            return null;
        }

        $p = [
            'code' => $ma, 'kind' => $kieu, 'lesson_code' => $baiMa, 'title_de' => $de, 'title_en' => $en,
            'intro' => ChuyenVanBan::md($s['intro'] ?? null), 'topic' => $baiMa !== null ? 'lw-'.strtolower($baiMa) : null, 'sort' => $si,
            'khoi' => [],
        ];
        $khoi = is_array($s['blocks'] ?? null) ? array_values($s['blocks']) : [];
        $thanTheoMa = [];

        foreach ($khoi as $b) {
            if (is_array($b) && is_string($b['block_id'] ?? null)) {
                $thanTheoMa[$b['block_id']] = ChuyenVanBan::md($b['lines'] ?? null);
            }
        }

        foreach ($khoi as $bi => $b) {
            $k = $this->docKhoi($ch, $p, $bi, is_array($b) ? $b : [], $thanTheoMa);

            if ($k !== null) {
                $p['khoi'][] = $k;
            }
        }

        return $p;
    }

    /**
     * @param  array<string, mixed>  $ch
     * @param  array<string, mixed>  $p
     * @param  array<string, mixed>  $b
     * @param  array<string, string|null>  $thanTheoMa
     * @return array<string, mixed>|null
     */
    private function docKhoi(array &$ch, array $p, int $bi, array $b, array $thanTheoMa): ?array
    {
        $ma = (string) ($b['block_id'] ?? '');

        if (preg_match('/^'.preg_quote($p['code'], '/').'\.B\d\d$/', $ma) !== 1) {
            $this->bc->loi[] = "{$p['code']}: khối thứ ".($bi + 1).' có block_id thiếu hoặc không khớp phần.';

            return null;
        }

        [$de, $en] = ChuyenVanBan::tachTieuDe(trim((string) ($b['title'] ?? '')));
        $en = $en !== null ? trim((string) preg_replace('/\s*\*\(hide until after listening\)\*\s*$/u', '', $en)) : null;
        $kieu = self::KHOI[$de] ?? null;

        if ($kieu === null) {
            $this->bc->canhBao[] = "Khối loại lạ \"{$de}\": ghi là text.";
            $kieu = 'text';
        }

        if ($de === '' || mb_strlen($de) > 200 || mb_strlen((string) $en) > 200) {
            $this->bc->loi[] = "{$ma}: tiêu đề khối thiếu hoặc dài quá 200 ký tự.";

            return null;
        }

        $than = $thanTheoMa[$ma] ?? null;
        $k = [
            'code' => $ma, 'kind' => $kieu, 'title_de' => $de, 'title_en' => $en, 'body' => $than,
            'visibility' => ($b['visibility'] ?? null) === 'after_submit' ? 'after_submit' : 'always',
            'sort' => $bi, 'bai' => null, 'bo' => null, 'cau' => [], 'meta' => null,
        ];

        if ($kieu === 'grammar' && $p['kind'] === 'lesson') {
            $kg = ChuyenVanBan::khoiNguPhap(is_array($b['lines'] ?? null) ? array_map('strval', $b['lines']) : []);

            if ($kg['khoi'] === []) {
                $this->bc->loi[] = "{$ma}: khối Grammatik trống.";

                return null;
            }

            $slug = 'lw-'.strtolower((string) $p['lesson_code']).'-grammatik';
            $ch['bai'][] = [
                'slug' => $slug, 'title' => ChuyenVanBan::tenBaiNguPhap((string) $p['lesson_code'], $kg['diem']),
                'summary' => mb_substr("Grammar of lesson {$p['lesson_code']} · {$p['title_de']}", 0, 500),
                'blocks' => $kg['khoi'], 'sort' => $ch['so'] * 10 + (ord(substr((string) $p['lesson_code'], -1)) - ord('A') + 1),
                'topic' => $p['topic'],
            ];
            $k['bai'] = $slug;
        }

        $nhom = is_array($b['exercises'] ?? null) ? $b['exercises'] : [];

        if ($nhom === []) {
            return $k;
        }

        $nguonNghe = null;

        foreach ($nhom as $g) {
            $kq = ChuyenBaiTap::nhom(is_array($g) ? $g : []);
            array_push($this->bc->loi, ...$kq['loi']);
            array_push($this->bc->canhBao, ...$kq['canh']);
            array_push($k['cau'], ...$kq['cau']);

            foreach (is_array($g['source_block_ids'] ?? null) ? $g['source_block_ids'] : [] as $x) {
                $nguonNghe ??= is_string($x) && array_key_exists($x, $thanTheoMa) ? $x : null;
            }
        }

        if ($kieu === 'listening') {
            $k['meta'] = $nguonNghe !== null ? ['script' => $nguonNghe] : null;
        }

        $tenBo = $p['kind'] === 'lesson' && $kieu === 'exercises'
            ? "{$p['lesson_code']} · {$de}"
            : "{$ch['code']} · {$p['title_de']} · {$de}";

        $k['bo'] = [
            'slug' => 'lw-'.strtolower(str_replace('.', '-', $ma)),
            'title' => mb_substr($tenBo, 0, 200),
            'group_name' => mb_substr("{$ch['code']} · {$ch['title_de']}", 0, 160),
            'group_name_en' => mb_substr("{$ch['code']} · ".($ch['title_en'] ?? $ch['title_de']), 0, 160),
            'context' => $than,
            'script_tu' => $kieu === 'listening' ? $nguonNghe : null,
            'bai' => $p['kind'] === 'lesson' && $kieu === 'exercises' ? 'lw-'.strtolower((string) $p['lesson_code']).'-grammatik' : null,
            'sort' => 100000 + $ch['so'] * 1000 + $p['sort'] * 20 + $bi,
        ];

        return $k;
    }

    /** @param  array<string, mixed>  $ch */
    private function dem(array $ch): void
    {
        $this->bc->dem('chuong');
        $this->bc->dem('cap '.array_search($ch['level'], self::CAP, true));
        $this->bc->dem('bai_ngu_phap', count($ch['bai']));

        foreach ($ch['phan'] as $p) {
            $this->bc->dem('phan');

            foreach ($p['khoi'] as $k) {
                $this->bc->dem('khoi '.$k['kind']);

                if ($k['bo'] === null) {
                    continue;
                }

                $this->bc->dem('bo');
                $this->bc->dem('bo_co_ngu_canh', $k['bo']['context'] !== null ? 1 : 0);
                $this->bc->dem('bo_co_loi_thoai', $k['kind'] === 'listening' ? 1 : 0);

                foreach ($k['cau'] as $c) {
                    $this->bc->dem('cau '.$c['kind']);
                    $this->bc->dem('cau_tu_cham', ($c['extra']['self'] ?? false) ? 1 : 0);
                }
            }
        }
    }

    /** Dòng courses của khoá; có rồi (theo slug, hoặc cùng cặp de–en) thì không sửa. */
    private function khoa(): int
    {
        $id = DB::table('courses')->where('slug', self::KHOA['slug'])->value('id')
            ?? DB::table('courses')->where('target_lang', 'de')->where('base_lang', 'en')->value('id');

        if ($id !== null) {
            $this->bc->ghiNhan('khoa_hoc', 0, 0, 1);

            return (int) $id;
        }

        $this->bc->ghiNhan('khoa_hoc', 1, 0, 0);

        return (int) DB::table('courses')->insertGetId([...self::KHOA, 'created_at' => $this->bay, 'updated_at' => $this->bay]);
    }

    /** @param  array<string, mixed>  $ch */
    private function ghiChuong(array $ch, int $khoaId, int $nguonId, bool $xuatBan): void
    {
        $chuDe = fn (?string $ma) => $ma !== null ? ($this->chuDe[$ma] ?? null) : null;
        $json = fn (mixed $v) => $v !== null ? json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null;
        $tenChuong = "{$ch['code']} · {$ch['title_de']}".($ch['title_en'] !== null ? " · {$ch['title_en']}" : '');

        $gc = $this->ghiBang('grammar_chapters', ['lang', 'code'], [[
            'lang' => NoiDung::LANG, 'code' => array_search($ch['level'], self::CAP, true).'-'.$ch['code'],
            'name_vi' => mb_substr($tenChuong, 0, 120), 'name_en' => mb_substr($tenChuong, 0, 120), 'sort' => 1000 + $ch['so'],
        ]], [], 'chuong_ngu_phap', $xuatBan);
        $gcId = (int) reset($gc);

        $cc = $this->ghiBang('course_chapters', ['course_id', 'code'], [[
            'course_id' => $khoaId, 'code' => $ch['code'], 'level' => $ch['level'], 'sublevel' => $ch['sublevel'],
            'title_de' => $ch['title_de'], 'title_en' => $ch['title_en'], 'title_vi' => null, 'hours' => $ch['hours'],
            'topic_id' => $chuDe('lw-'.strtolower($ch['code'])), 'grammar_chapter_id' => $gcId, 'meta' => $json($ch['meta']),
            'access_tier' => 2, 'status' => 'draft', 'source_id' => $nguonId, 'sort' => $ch['so'],
        ]], ['meta'], 'chuong', $xuatBan, trangThai: true);
        $ccId = (int) reset($cc);

        $bai = [];

        foreach ($ch['bai'] as $b) {
            $bai[] = [
                'lang' => NoiDung::LANG, 'base_lang' => 'en', 'slug' => $b['slug'], 'chapter_id' => $gcId, 'level' => $ch['level'],
                'title' => $b['title'], 'summary' => $b['summary'], 'blocks' => $json($b['blocks']), 'access_tier' => 2, 'is_public' => 0,
                'status' => 'draft', 'source_id' => $nguonId, 'sort' => $b['sort'], 'role' => 'core', 'subgroup' => null,
                'title_de' => null, 'title_vi' => null, 'title_en' => $b['title'],
            ];
        }

        $baiId = $this->ghiBang('grammar_lessons', ['lang', 'base_lang', 'slug'], $bai, ['blocks'], 'bai_ngu_phap', $xuatBan, trangThai: true, phienBan: true);
        $baiTheoSlug = [];

        foreach ($baiId as $khoa => $id) {
            $baiTheoSlug[explode("\0", $khoa)[2]] = $id;
        }

        foreach ($ch['bai'] as $b) {
            $this->noiChuDe($baiTheoSlug[$b['slug']] ?? null, $chuDe($b['topic']));
        }

        $phan = [];

        foreach ($ch['phan'] as $p) {
            $phan[] = [
                'chapter_id' => $ccId, 'code' => $p['code'], 'kind' => $p['kind'], 'lesson_code' => $p['lesson_code'], 'title_de' => $p['title_de'],
                'title_en' => $p['title_en'], 'intro' => $p['intro'], 'topic_id' => $chuDe($p['topic']), 'sort' => $p['sort'],
            ];
        }

        $phanId = $this->theoMa($this->ghiBang('course_sections', ['chapter_id', 'code'], $phan, [], 'phan', $xuatBan));

        $bo = [];
        $thanTheoMa = [];

        foreach ($ch['phan'] as $p) {
            foreach ($p['khoi'] as $k) {
                $thanTheoMa[$k['code']] = ['than' => $k['body'], 'kind' => $k['kind'], 'phan' => $p['code']];
            }
        }

        foreach ($ch['phan'] as $p) {
            foreach ($p['khoi'] as $k) {
                if ($k['bo'] === null) {
                    continue;
                }

                $b = $k['bo'];
                $loiThoai = null;

                if ($k['kind'] === 'listening') {
                    $tu = $b['script_tu'] ?? null;
                    $loiThoai = $tu !== null ? ($thanTheoMa[$tu]['than'] ?? null) : null;

                    foreach ($thanTheoMa as $x) {
                        $loiThoai ??= $x['phan'] === $p['code'] && $x['kind'] === 'script' ? $x['than'] : null;
                    }
                }

                $bo[] = [
                    'lang' => NoiDung::LANG, 'base_lang' => 'en', 'slug' => $b['slug'], 'title' => $b['title'], 'title_en' => $b['title'],
                    'section' => 'course', 'level' => $ch['level'], 'grammar_lesson_id' => $b['bai'] !== null ? ($baiTheoSlug[$b['bai']] ?? null) : null,
                    'topic_id' => null, 'description' => null, 'group_name' => $b['group_name'], 'group_name_en' => $b['group_name_en'],
                    'item_count' => count($k['cau']), 'access_tier' => 2, 'status' => 'draft', 'source_id' => $nguonId, 'sort' => $b['sort'],
                    'needs_base_lang' => null, 'session_size' => null, 'context' => $b['context'], 'script' => $loiThoai,
                ];
            }
        }

        $boId = [];

        foreach ($this->ghiBang('exercise_sets', ['lang', 'base_lang', 'slug'], $bo, [], 'bo', $xuatBan, trangThai: true) as $khoa => $id) {
            $boId[explode("\0", $khoa)[2]] = $id;
        }

        $cau = [];

        foreach ($ch['phan'] as $p) {
            foreach ($p['khoi'] as $k) {
                if ($k['bo'] === null) {
                    continue;
                }

                foreach ($k['cau'] as $i => $c) {
                    $cau[] = [
                        'sig' => $c['sig'], 'set_id' => $boId[$k['bo']['slug']], 'kind' => $c['kind'], 'prompt' => $c['prompt'],
                        'answers' => $json($c['answers']), 'choices' => $json($c['choices']), 'hint' => $c['hint'], 'explanation' => $c['explanation'],
                        'translations' => null, 'extra' => $json($c['extra'] !== [] ? $c['extra'] : null), 'sort' => $i, 'status' => 'draft', 'source_id' => $nguonId,
                    ];
                }
            }
        }

        foreach (array_chunk($cau, 500) as $lo) {
            $this->ghiBang('exercises', ['sig'], $lo, ['answers', 'choices', 'extra'], 'cau', $xuatBan, trangThai: true);
        }

        $khoi = [];

        foreach ($ch['phan'] as $p) {
            foreach ($p['khoi'] as $k) {
                $khoi[] = [
                    'chapter_id' => $ccId, 'section_id' => $phanId[$p['code']], 'code' => $k['code'], 'kind' => $k['kind'],
                    'title_de' => $k['title_de'], 'title_en' => $k['title_en'], 'body' => $k['body'], 'visibility' => $k['visibility'],
                    'grammar_lesson_id' => $k['bai'] !== null ? ($baiTheoSlug[$k['bai']] ?? null) : null,
                    'exercise_set_id' => $k['bo'] !== null ? ($boId[$k['bo']['slug']] ?? null) : null,
                    'topic_id' => $k['kind'] === 'vocab' ? $chuDe($p['topic']) : null, 'meta' => $json($k['meta']), 'sort' => $k['sort'],
                ];
            }
        }

        $this->ghiBang('course_blocks', ['chapter_id', 'code'], $khoi, ['meta'], 'khoi', $xuatBan);
    }

    /**
     * Ghi (upsert) các dòng của một bảng theo khoá duy nhất; dòng không đổi thì giữ nguyên. Có trangThai: dòng đang xuất bản
     * giữ xuất bản, còn lại theo $xuatBan, kèm published_at. Có phienBan: dòng sửa thì version + 1.
     *
     * @param  list<string>  $khoa
     * @param  list<array<string, mixed>>  $hang
     * @param  list<string>  $json  cột JSON (so sau khi giải mã)
     * @return array<string, int> khoá ghép (nối bằng \0) → id
     */
    private function ghiBang(string $bang, array $khoa, array $hang, array $json, string $muc, bool $xuatBan, bool $trangThai = false, bool $phienBan = false): array
    {
        if ($hang === []) {
            return [];
        }

        $maCua = fn (array|object $d) => implode("\0", array_map(fn (string $c) => (string) ((array) $d)[$c], $khoa));
        $cot = array_keys($hang[0]);
        // Bảng có ngày xuất bản: chương khoá học và bài ngữ pháp (bộ và câu bài tập không có cột này)
        $them = [...($trangThai && in_array($bang, ['course_chapters', 'grammar_lessons'], true) ? ['published_at'] : []), ...($phienBan ? ['version'] : [])];
        $q = DB::table($bang);

        foreach ($khoa as $c) {
            $q->whereIn($c, array_values(array_unique(array_column($hang, $c))));
        }

        $cu = $q->get(['id', ...$cot, ...$them, 'deleted_at'])->keyBy(fn ($d) => $maCua($d));
        $ghi = [];
        $tao = $sua = $giu = 0;

        foreach ($hang as $h) {
            $d = $cu[$maCua($h)] ?? null;

            if ($trangThai) {
                $h['status'] = $xuatBan || ($d !== null && $d->status === 'published') ? 'published' : 'draft';
            }

            $giong = $d !== null && $d->deleted_at === null;

            foreach ($cot as $c) {
                if (! $giong) {
                    break;
                }

                $giong = in_array($c, $json, true)
                    ? json_decode((string) ($d->{$c} ?? 'null'), true) == json_decode((string) ($h[$c] ?? 'null'), true)
                    : ($d->{$c} === null ? null : (string) $d->{$c}) === ($h[$c] === null ? null : (string) $h[$c]);
            }

            if ($giong) {
                $giu++;

                continue;
            }

            $d === null ? $tao++ : $sua++;

            if (in_array('published_at', $them, true)) {
                $h['published_at'] = $h['status'] === 'published' ? ($d !== null && $d->published_at !== null ? (int) $d->published_at : $this->bay) : null;
            }

            if ($phienBan) {
                $h['version'] = $d !== null ? (int) $d->version + 1 : 1;
            }

            $ghi[] = [...$h, 'deleted_at' => null, 'created_at' => $this->bay, 'updated_at' => $this->bay];
        }

        if ($ghi !== []) {
            DB::table($bang)->upsert($ghi, $khoa, array_values(array_diff(array_keys($ghi[0]), [...$khoa, 'created_at'])));
        }

        $this->bc->ghiNhan($muc, $tao, $sua, $giu);

        if ($ghi === []) {
            return $cu->map(fn ($d) => (int) $d->id)->all();
        }

        $q = DB::table($bang);

        foreach ($khoa as $c) {
            $q->whereIn($c, array_values(array_unique(array_column($hang, $c))));
        }

        return $q->get(['id', ...$khoa])->keyBy(fn ($d) => $maCua($d))->map(fn ($d) => (int) $d->id)->all();
    }

    /**
     * Khoá ghép có cột cuối là mã → mã → id.
     *
     * @param  array<string, int>  $ds
     * @return array<string, int>
     */
    private function theoMa(array $ds): array
    {
        $ra = [];

        foreach ($ds as $khoa => $id) {
            $phan = explode("\0", $khoa);
            $ra[(string) end($phan)] = $id;
        }

        return $ra;
    }

    /** Một dòng grammar_lesson_links kind topic cho bài, nếu chưa có. */
    private function noiChuDe(?int $baiId, ?int $chuDeId): void
    {
        if ($baiId === null || $chuDeId === null) {
            return;
        }

        $co = DB::table('grammar_lesson_links')->where('lesson_id', $baiId)->where('kind', 'topic')->where('target_topic_id', $chuDeId)->first(['id', 'deleted_at']);

        if ($co !== null) {
            if ($co->deleted_at !== null) {
                DB::table('grammar_lesson_links')->where('id', $co->id)->update(['deleted_at' => null, 'updated_at' => $this->bay]);
            }

            return;
        }

        DB::table('grammar_lesson_links')->insert([
            'lesson_id' => $baiId, 'kind' => 'topic', 'target_lesson_id' => null, 'target_topic_id' => $chuDeId, 'sort' => 0,
            'created_at' => $this->bay, 'updated_at' => $this->bay,
        ]);
    }

    /**
     * Câu và bộ lw… trong database mà không còn trong file: chỉ báo, không xoá.
     *
     * @param  list<string>  $sig
     * @param  list<string>  $maKhoi
     */
    private function baoKhongConTrongFile(array $sig, array $maKhoi): void
    {
        $sigCo = array_flip($sig);
        $cauThua = DB::table('exercises')->where('sig', 'like', 'lw:%')->whereNull('deleted_at')->pluck('sig')
            ->filter(fn ($s) => ! isset($sigCo[$s]))->count();
        $slugCo = array_flip(array_map(fn (string $m) => 'lw-'.strtolower(str_replace('.', '-', $m)), $maKhoi));
        $boThua = DB::table('exercise_sets')->where('section', 'course')->where('slug', 'like', 'lw-%')->whereNull('deleted_at')->pluck('slug')
            ->filter(fn ($s) => ! isset($slugCo[$s]))->count();

        if ($cauThua > 0) {
            $this->bc->canhBao[] = "{$cauThua} câu lw: trong database không còn trong file (giữ nguyên, không xoá).";
        }

        if ($boThua > 0) {
            $this->bc->canhBao[] = "{$boThua} bộ bài khoá học trong database không còn trong file (giữ nguyên, không xoá).";
        }

        $this->bc->dem('cau_khong_con_trong_file', $cauThua);
    }

    /** @return list<string> */
    private static function dsChuoi(mixed $v): array
    {
        return is_array($v) ? array_values(array_filter(array_map(fn ($x) => is_scalar($x) ? trim((string) $x) : '', $v), fn ($x) => $x !== '')) : [];
    }
}
