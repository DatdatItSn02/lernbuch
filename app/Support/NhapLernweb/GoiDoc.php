<?php

namespace App\Support\NhapLernweb;

use App\Models\ReadingQuestion;
use App\Support\Doc\TuKho;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Gói doc (Đức–Anh đợt 4, docs/viec-de-en-dot-4.md mục 4): lesen.json của gói Đọc V3 thành reading_texts và reading_questions.
 * Hai lượt như gói khoa-hoc: lượt 1 đọc, chuyển, kiểm, đếm (có lỗi thì không ghi gì); lượt 2 ghi, mỗi bài một transaction.
 * Chạy lại không nhân đôi: khoá theo reading_texts.code và (text_id, reading_questions.code).
 */
final class GoiDoc
{
    use GanTuKho, GhiBang;

    private const NGUON = 'lernweb-lesen';

    private const TEN_CAP = [1 => 'A1', 2 => 'A2', 3 => 'B1', 4 => 'B2'];

    private BaoCao $bc;

    private int $bay;

    /** @param  array{ghi: bool, ban_nhap: bool, nguon_ma: string|null}  $tuyChon */
    public function __construct(private readonly string $thuMuc, private readonly array $tuyChon) {}

    /** File lesen.json trong thư mục: <thư mục>/lesen.json, lesen/lesen.json hay data/lesen.json. */
    public static function tep(string $thuMuc): string
    {
        $thuMuc = rtrim($thuMuc, '/\\');

        foreach (['lesen.json', 'lesen/lesen.json', 'data/lesen.json'] as $t) {
            if (is_file($thuMuc.'/'.$t)) {
                return $thuMuc.'/'.$t;
            }
        }

        throw new RuntimeException("Không thấy lesen.json trong \"{$thuMuc}\" (thử lesen.json, lesen/lesen.json, data/lesen.json).");
    }

    public function chay(): BaoCao
    {
        $tep = self::tep($this->thuMuc);
        $this->bc = new BaoCao('doc', $tep);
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

        if (! is_array($d) || ! array_is_list($d)) {
            throw new RuntimeException("{$tep} không phải một mảng JSON các bài.");
        }

        $tepTuKho = dirname($tep).'/tu-kho.json';
        $tuKho = TuKho::doc(is_file($tepTuKho) ? $tepTuKho : (string) config('lernweb.tu_kho'));

        // Lượt 1: chuyển và kiểm mọi bài
        $cacBai = [];
        $maBai = [];

        foreach ($d as $vt => $b) {
            $r = ChuyenBaiDoc::bai(is_array($b) ? $b : []);
            array_push($this->bc->canhBao, ...$r['canh']);

            foreach ($r['cau'] as $c) {
                foreach (ReadingQuestion::loiDang($c) as $o => $chu) {
                    $r['loi'][] = "{$c['code']} ({$o}): {$chu}";
                }
            }

            if ($r['loi'] !== [] || $r['bai'] === null) {
                array_push($this->bc->loi, ...($r['loi'] !== [] ? $r['loi'] : ['Bài thứ '.($vt + 1).' không đọc được.']));

                continue;
            }

            if (isset($maBai[$r['bai']['code']])) {
                $this->bc->loi[] = "{$r['bai']['code']}: mã bài trùng.";

                continue;
            }

            $maBai[$r['bai']['code']] = true;
            $r['bai']['glossary'] = $this->ganTuKho($tuKho, (string) $r['bai']['code'], (string) $r['bai']['body'], $r['bai']['glossary']);
            $this->dem($r);
            $cacBai[] = $r;
        }

        if ($this->bc->coLoi() || ! $ghi) {
            return $this->bc;
        }

        // Lượt 2: ghi từng bài
        $nguon = NguonMacDinh::bao($maNguon, true) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\".");

        foreach ($cacBai as $r) {
            DB::transaction(fn () => $this->ghiBai($r, (int) $nguon['id'], $xuatBan));
        }

        $this->baoKhongConTrongFile(array_keys($maBai), $cacBai);

        DB::table('audit_logs')->insert([
            'actor_id' => null, 'action' => 'noi_dung.nhap_lernweb',
            'changes' => json_encode(['after' => ['goi' => 'doc', 'ghi' => $this->bc->ghi]], JSON_UNESCAPED_UNICODE),
            'created_at' => $this->bay,
        ]);
        $this->bc->daGhiVao = true;

        return $this->bc;
    }

    /** @param  array{bai: array<string, mixed>, cau: list<array<string, mixed>>}  $r */
    private function dem(array $r): void
    {
        $this->bc->dem('bai');
        $this->bc->dem('cap '.self::TEN_CAP[$r['bai']['level']]);
        $g = json_decode((string) ($r['bai']['glossary'] ?? '[]'), true) ?: [];
        $this->bc->dem('muc_tu', count($g));
        $this->bc->dem('muc_tu_co_dinh_nghia', count(array_filter($g, fn ($x) => isset($x['def']))));

        foreach ($r['cau'] as $c) {
            $this->bc->dem('cau '.$c['type']);
            $this->bc->dem('cau_tu_vung', $c['kind'] === 'vocab' ? 1 : 0);
        }
    }

    /** @param  array{bai: array<string, mixed>, cau: list<array<string, mixed>>}  $r */
    private function ghiBai(array $r, int $nguonId, bool $xuatBan): void
    {
        $id = $this->ghiBang('reading_texts', ['code'], [[...$r['bai'], 'source_id' => $nguonId, 'status' => 'draft']], ['glossary'], 'bai_doc', $xuatBan, true);
        $baiId = $id[$r['bai']['code']] ?? throw new RuntimeException("Không ghi được bài {$r['bai']['code']}.");
        $json = fn ($v) => $v === null ? null : json_encode($v, JSON_UNESCAPED_UNICODE);

        $this->ghiBang('reading_questions', ['text_id', 'code'], array_map(fn (array $c) => [
            'text_id' => $baiId, 'code' => $c['code'], 'sort' => $c['sort'], 'kind' => $c['kind'], 'type' => $c['type'],
            'question' => $c['question'], 'answer' => $c['answer'], 'distractors' => $json($c['distractors']), 'items' => $json($c['items']),
            'evidence' => $c['evidence'], 'extra' => $json($c['extra']), 'origin' => 'manual', 'status' => 'draft',
        ], $r['cau']), ['distractors', 'items', 'extra'], 'cau_hoi_doc', $xuatBan, true);
    }

    /**
     * Bài lesen-… và câu của chúng còn trong database mà không còn trong file: chỉ đếm và báo, không xoá.
     *
     * @param  list<string>  $maBai
     * @param  list<array{bai: array<string, mixed>, cau: list<array<string, mixed>>}>  $cacBai
     */
    private function baoKhongConTrongFile(array $maBai, array $cacBai): void
    {
        $co = array_flip($maBai);
        $baiThua = DB::table('reading_texts')->where('code', 'like', 'lesen-%')->whereNull('deleted_at')->pluck('code')
            ->filter(fn ($m) => ! isset($co[$m]))->count();
        $cauCo = [];

        foreach ($cacBai as $r) {
            foreach ($r['cau'] as $c) {
                $cauCo[$r['bai']['code']."\0".$c['code']] = true;
            }
        }

        $cauThua = DB::table('reading_questions as q')->join('reading_texts as t', 't.id', '=', 'q.text_id')
            ->where('t.code', 'like', 'lesen-%')->whereNotNull('q.code')->whereNull('q.deleted_at')->get(['t.code as bai', 'q.code'])
            ->filter(fn ($x) => ! isset($cauCo[$x->bai."\0".$x->code]))->count();

        if ($baiThua > 0) {
            $this->bc->canhBao[] = "{$baiThua} bài lesen- trong database không còn trong file (giữ nguyên, không xoá).";
        }

        if ($cauThua > 0) {
            $this->bc->canhBao[] = "{$cauThua} câu hỏi đọc trong database không còn trong file (giữ nguyên, không xoá).";
        }

        $this->bc->dem('cau_khong_con_trong_file', $cauThua);
    }
}
