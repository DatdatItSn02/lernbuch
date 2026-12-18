<?php

namespace App\Support\NhapLernweb;

use App\Support\Doc\BaiDoc;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Gói noi (Đức–Anh đợt 6, docs/viec-de-en-dot-6.md mục 4): sáu file JSON của gói Nói 5.2 thành câu đọc theo
 * (speaking_sentences), bảng tiêu chí nói dài (rubrics skill speak), bộ đề và phần (speaking_sets, speaking_parts), đề nói dài
 * (speaking_tasks kind long). Lượt 1 chuyển, kiểm, đếm (có lỗi thì không ghi gì); lượt 2 ghi trong một transaction.
 */
final class GoiNoi
{
    use GhiBang;

    private const NGUON = 'lernweb-sprechen';

    private const TEN_CAP = [1 => 'A1', 2 => 'A2', 3 => 'B1', 4 => 'B2', 5 => 'C1', 6 => 'C2'];

    /** Tên file → thư mục con nó thường nằm trong gói. */
    public const TEP = [
        'speaking_sentences.json' => 'content', 'speaking_topics.json' => 'public/data', 'speaking_exams.json' => 'public/data',
        'speaking_long_answers.json' => 'server', 'speaking_long_rubrics.json' => 'server', 'speaking_model_answers.json' => 'server',
        // Đức–Anh đợt 8: bảng điểm kỳ thi nói (tự chấm bộ đề)
        'speaking_exam_rubrics.json' => 'server',
    ];

    private BaoCao $bc;

    private int $bay;

    /** @param  array{ghi: bool, ban_nhap: bool, nguon_ma: string|null}  $tuyChon */
    public function __construct(private readonly string $thuMuc, private readonly array $tuyChon) {}

    /**
     * Đường dẫn sáu file: tìm trong thư mục, rồi sprechen/, rồi thư mục con quen thuộc của gói.
     *
     * @return array<string, string>
     */
    public static function cacTep(string $thuMuc): array
    {
        $thuMuc = rtrim($thuMuc, '/\\');
        $ra = [];
        $thieu = [];

        foreach (self::TEP as $ten => $con) {
            foreach (['', '/sprechen', '/'.$con, '/sprechen/'.$con] as $thu) {
                if (is_file($thuMuc.$thu.'/'.$ten)) {
                    $ra[$ten] = $thuMuc.$thu.'/'.$ten;
                    break;
                }
            }

            if (! isset($ra[$ten])) {
                $thieu[] = $ten;
            }
        }

        if ($thieu !== []) {
            throw new RuntimeException('Thiếu file của gói Nói trong "'.$thuMuc.'": '.implode(', ', $thieu).'.');
        }

        return $ra;
    }

    public function chay(): BaoCao
    {
        $tep = self::cacTep($this->thuMuc);
        $this->bc = new BaoCao('noi', dirname($tep['speaking_sentences.json']));
        $this->bay = time();
        $ghi = $this->tuyChon['ghi'];

        $maNguon = $this->tuyChon['nguon_ma'] ?? self::NGUON;
        $nguon = NguonMacDinh::bao($maNguon, false) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\" (Quản trị → Nguồn).");
        $this->bc->nguon[] = "{$nguon['code']} (".($nguon['tao_moi'] ? ($ghi ? 'vừa tạo' : 'sẽ tạo') : 'đã có').", quyền dùng {$nguon['commercial_use']})";
        $xuatBan = ! $this->tuyChon['ban_nhap'] && NguonMacDinh::duocXuatBan($nguon['commercial_use']);

        if (! $this->tuyChon['ban_nhap'] && ! $xuatBan) {
            $this->bc->canhBao[] = "Nguồn {$nguon['code']} có quyền dùng \"{$nguon['commercial_use']}\": ghi nháp, không xuất bản.";
        }

        $doc = function (string $ten) use ($tep): array {
            $d = json_decode((string) file_get_contents($tep[$ten]), true);

            if (! is_array($d) || ! is_array($d['records'] ?? null)) {
                throw new RuntimeException("{$tep[$ten]} không có records.");
            }

            return array_values(array_filter($d['records'], 'is_array'));
        };

        // Lượt 1: chuyển và kiểm
        $ds = $doc('speaking_sentences.json');
        $cau = $this->theoMa(array_map(fn (array $r, int $i) => ChuyenDuLieuNoi::cau($r, $i), $ds, array_keys($ds)), 'câu');
        unset($ds);
        $bang = $this->theoMa(array_map(fn (array $r) => ChuyenDuLieuNoi::bang($r), $doc('speaking_long_rubrics.json')), 'bảng tiêu chí');
        $bangThi = [];

        foreach ($doc('speaking_exam_rubrics.json') as $r) {
            $k = ChuyenDuLieuNoi::bangThi($r);
            array_push($this->bc->loi, ...$k['loi']);
            array_push($this->bc->canhBao, ...$k['canh_bao']);

            if ($k['dong'] !== null) {
                if (isset($bangThi[$k['dong']['code']]) || isset($bang[$k['dong']['code']])) {
                    $this->bc->loi[] = "{$k['dong']['code']}: mã bảng điểm thi nói trùng.";
                }

                $bangThi[$k['dong']['code']] = $k['dong'];
            }
        }
        $mauDai = [];

        foreach ($doc('speaking_long_answers.json') as $r) {
            if (is_string($r['id'] ?? null) && is_string($r['model_answer_de'] ?? null)) {
                $mauDai[$r['id']] = $r['model_answer_de'];
            }
        }

        $coBang = array_fill_keys(array_keys($bang), true);
        $ds = $doc('speaking_topics.json');
        $de = $this->theoMa(array_map(fn (array $t, int $i) => ChuyenDuLieuNoi::deDai($t, $mauDai[$t['id'] ?? ''] ?? null, $coBang, $i + 1), $ds, array_keys($ds)), 'đề nói dài');
        $mauBo = [];

        foreach ($doc('speaking_model_answers.json') as $r) {
            if (is_string($r['id'] ?? null)) {
                $mauBo[$r['id']] = $r;
            }
        }

        $bo = [];
        $phan = [];

        foreach ($doc('speaking_exams.json') as $i => $e) {
            $k = ChuyenDuLieuNoi::boDe($e, $mauBo[$e['id'] ?? ''] ?? null, $i + 1);
            array_push($this->bc->loi, ...$k['loi']);

            if ($k['dong'] !== null) {
                $ma = $k['dong']['code'];

                if (isset($bo[$ma])) {
                    $this->bc->loi[] = "{$ma}: mã bộ đề trùng.";
                }

                $bo[$ma] = $k['dong'];
                $phan[$ma] = $k['phan'];
            }
        }

        foreach ($de as $d) {
            if ($d['set_code'] !== null && ! isset($bo[$d['set_code']])) {
                $this->bc->canhBao[] = "{$d['code']}: không thấy bộ đề {$d['set_code']} (đề vẫn nhập, không nối bộ).";
            }
        }

        $this->dem($cau, $bang, $de, $bo, $phan);
        $this->bc->dem('bang_thi_noi', count($bangThi));
        $this->bc->dem('dong_diem_thi_noi', array_sum(array_map(fn (array $b) => count(json_decode((string) $b['criteria'], true) ?: []), $bangThi)));
        $this->bc->dem('bo_de_co_bang', count(array_filter($bo, fn (array $b) => isset($bangThi[$b['rubric_code'] ?? '']))));

        if ($this->bc->coLoi() || ! $ghi) {
            return $this->bc;
        }

        // Lượt 2: ghi
        $nguon = NguonMacDinh::bao($maNguon, true) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\".");
        DB::transaction(fn () => $this->ghi($cau, $bang, $de, $bo, $phan, (int) $nguon['id'], $xuatBan, $bangThi));
        $this->baoKhongConTrongFile(array_keys($cau), array_keys($de), array_keys($bo));

        DB::table('audit_logs')->insert([
            'actor_id' => null, 'action' => 'noi_dung.nhap_lernweb',
            'changes' => json_encode(['after' => ['goi' => 'noi', 'ghi' => $this->bc->ghi]], JSON_UNESCAPED_UNICODE),
            'created_at' => $this->bay,
        ]);
        $this->bc->daGhiVao = true;

        return $this->bc;
    }

    /**
     * Gom kết quả chuyển theo mã; lỗi và mã trùng vào báo cáo.
     *
     * @param  list<array{dong: array<string, mixed>|null, loi: list<string>}>  $ds
     * @return array<string, array<string, mixed>>
     */
    private function theoMa(array $ds, string $ten): array
    {
        $ra = [];

        foreach ($ds as $k) {
            array_push($this->bc->loi, ...$k['loi']);

            if ($k['dong'] === null) {
                continue;
            }

            if (isset($ra[$k['dong']['code']])) {
                $this->bc->loi[] = "{$k['dong']['code']}: mã {$ten} trùng.";
            }

            $ra[$k['dong']['code']] = $k['dong'];
        }

        return $ra;
    }

    /**
     * @param  array<string, array<string, mixed>>  $cau
     * @param  array<string, array<string, mixed>>  $bang
     * @param  array<string, array<string, mixed>>  $de
     * @param  array<string, array<string, mixed>>  $bo
     * @param  array<string, list<array<string, mixed>>>  $phan
     */
    private function dem(array $cau, array $bang, array $de, array $bo, array $phan): void
    {
        $nhom = [];

        foreach ($cau as $c) {
            $this->bc->dem('cau');
            $this->bc->dem('cau '.self::TEN_CAP[$c['level']]);
            $nhom[$c['group_key']] = true;
        }

        $this->bc->dem('nhom_cau', count($nhom));
        $this->bc->dem('bang_tieu_chi', count($bang));

        foreach ($de as $d) {
            $this->bc->dem('de_dai');
            $this->bc->dem('de_dai '.self::TEN_CAP[$d['level']]);
        }

        $this->bc->dem('bo_de', count($bo));
        $tong = ['khoi_de' => 0, 'muc_de' => 0, 'khoi_mau' => 0, 'luot_thoai' => 0, 'cap_hoi_dap' => 0];

        foreach ($phan as $ds) {
            foreach ($ds as $p) {
                $this->bc->dem('phan');
                $kd = ChuyenDuLieuNoi::dem(json_decode((string) $p['content'], true) ?: []);
                $km = ChuyenDuLieuNoi::dem($p['sample'] !== null ? (json_decode((string) $p['sample'], true) ?: []) : []);
                $tong['khoi_de'] += $kd['khoi'];
                $tong['muc_de'] += $kd['muc'];
                $tong['khoi_mau'] += $km['khoi'];
                $tong['luot_thoai'] += $km['luot'];
                $tong['cap_hoi_dap'] += $km['cap'];
            }
        }

        foreach ($tong as $ten => $so) {
            $this->bc->dem($ten, $so);
        }
    }

    /**
     * @param  array<string, array<string, mixed>>  $cau
     * @param  array<string, array<string, mixed>>  $bang
     * @param  array<string, array<string, mixed>>  $de
     * @param  array<string, array<string, mixed>>  $bo
     * @param  array<string, list<array<string, mixed>>>  $phan
     * @param  array<string, array<string, mixed>>  $bangThi
     */
    private function ghi(array $cau, array $bang, array $de, array $bo, array $phan, int $nguonId, bool $xuatBan, array $bangThi = []): void
    {
        $bangId = $this->ghiBang('rubrics', ['code'], array_values($bang), ['criteria', 'zero_rule', 'rules'], 'bang_tieu_chi', $xuatBan);
        $thiId = $this->ghiBang('rubrics', ['code'], array_values($bangThi), ['criteria', 'zero_rule', 'rules'], 'bang_thi_noi', $xuatBan);
        $boId = $this->ghiBang('speaking_sets', ['code'], array_values(array_map(function (array $b) use ($nguonId, $thiId) {
            $ma = $b['rubric_code'] ?? null;
            unset($b['rubric_code']);

            return [...$b, 'rubric_id' => $ma !== null ? ($thiId[$ma] ?? null) : null, 'source_id' => $nguonId, 'status' => 'draft'];
        }, $bo)),
            ['meta'], 'bo_de_noi', $xuatBan, true);

        $dongPhan = [];

        foreach ($phan as $ma => $ds) {
            foreach ($ds as $p) {
                $dongPhan[] = ['set_id' => $boId[$ma], ...$p];
            }
        }

        $this->ghiBang('speaking_parts', ['set_id', 'part'], $dongPhan, ['content', 'sample'], 'phan_noi', $xuatBan);

        $this->ghiBang('speaking_tasks', ['code'], array_values(array_map(function (array $d) use ($bangId, $boId, $nguonId) {
            $maBang = $d['rubric_code'];
            $maBo = $d['set_code'];
            unset($d['rubric_code'], $d['set_code']);

            return [...$d, 'prompt' => BaiDoc::chuanThan((string) $d['prompt']), 'sample' => BaiDoc::chuanThan((string) $d['sample']),
                'rubric_id' => $bangId[$maBang] ?? null, 'set_id' => $maBo !== null ? ($boId[$maBo] ?? null) : null, 'source_id' => $nguonId, 'status' => 'draft'];
        }, $de)), ['points'], 'de_noi_dai', $xuatBan, true);

        $dongCau = array_values(array_map(fn (array $c) => [...$c, 'source_id' => $nguonId, 'status' => 'draft'], $cau));

        foreach (array_chunk($dongCau, 500) as $lo) {
            $this->ghiBang('speaking_sentences', ['code'], $lo, [], 'cau_doc_theo', $xuatBan, true);
        }
    }

    /**
     * Câu, đề dài, bộ đề còn trong database mà không còn trong file: chỉ báo, không xoá.
     *
     * @param  list<string>  $maCau
     * @param  list<string>  $maDe
     * @param  list<string>  $maBo
     */
    private function baoKhongConTrongFile(array $maCau, array $maDe, array $maBo): void
    {
        $thua = 0;

        foreach ([
            ['speaking_sentences', $maCau, null, 'câu đọc theo'],
            ['speaking_tasks', $maDe, 'sprechen-%', 'đề nói dài sprechen-'],
            ['speaking_sets', $maBo, null, 'bộ đề nói'],
        ] as [$bang, $ma, $mau, $ten]) {
            $co = array_flip($ma);
            $q = DB::table($bang)->whereNull('deleted_at')->whereNotNull('code');

            if ($mau !== null) {
                $q->where('code', 'like', $mau);
            }

            $n = $q->pluck('code')->filter(fn ($m) => ! isset($co[$m]))->count();

            if ($n > 0) {
                $this->bc->canhBao[] = "{$n} {$ten} trong database không còn trong file (giữ nguyên, không xoá).";
                $thua += $n;
            }
        }

        $this->bc->dem('khong_con_trong_file', $thua);
    }
}
