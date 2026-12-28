<?php

namespace App\Support\NhapLernweb;

use App\Support\Doc\BaiDoc;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Gói viet (Đức–Anh đợt 5, docs/viec-de-en-dot-5.md mục 4): file Lernweb_Schreiben của gói Viết thành bảng tiêu chí (rubrics),
 * đề viết (writing_tasks kiểu free, form, rewrite) và bộ dịch Anh → Đức (exercise_sets needs_base_lang en, câu fill tự chấm).
 * Lượt 1 chuyển, kiểm, đếm (có lỗi thì không ghi gì); lượt 2 ghi trong một transaction. Chạy lại không nhân đôi.
 */
final class GoiViet
{
    use GhiBang;

    private const NGUON = 'lernweb-schreiben';

    private const TEN_CAP = [1 => 'A1', 2 => 'A2', 3 => 'B1', 4 => 'B2', 5 => 'C1', 6 => 'C2'];

    private BaoCao $bc;

    private int $bay;

    /** @param  array{ghi: bool, ban_nhap: bool, nguon_ma: string|null}  $tuyChon */
    public function __construct(private readonly string $thuMuc, private readonly array $tuyChon) {}

    /** File Lernweb_Schreiben*.json trong thư mục, schreiben/ hay data/ (file đầu theo tên). */
    public static function tep(string $thuMuc): string
    {
        $thuMuc = rtrim($thuMuc, '/\\');

        foreach (['', '/schreiben', '/data'] as $con) {
            $ds = glob($thuMuc.$con.'/Lernweb_Schreiben*.json') ?: [];
            sort($ds, SORT_STRING);

            if ($ds !== []) {
                return $ds[0];
            }
        }

        throw new RuntimeException("Không thấy Lernweb_Schreiben*.json trong \"{$thuMuc}\" (thử thư mục đó, schreiben/, data/).");
    }

    public function chay(): BaoCao
    {
        $tep = self::tep($this->thuMuc);
        $this->bc = new BaoCao('viet', $tep);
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

        if (! is_array($d) || ! is_array($d['tasks'] ?? null) || ! is_array($d['rubrics'] ?? null)) {
            throw new RuntimeException("{$tep} không có rubrics và tasks.");
        }

        // Lượt 1: chuyển và kiểm
        $bang = [];

        foreach ($d['rubrics'] as $r) {
            $k = ChuyenDeViet::bang(is_array($r) ? $r : []);
            array_push($this->bc->loi, ...$k['loi']);

            if ($k['dong'] !== null) {
                if (isset($bang[$k['dong']['code']])) {
                    $this->bc->loi[] = "{$k['dong']['code']}: mã bảng tiêu chí trùng.";
                }

                $bang[$k['dong']['code']] = $k['dong'];
            }
        }

        $mau = is_array($d['model_answers'] ?? null) ? $d['model_answers'] : [];
        $de = [];
        // Đức–Anh đợt 8: mã đề gốc → điểm tối đa của bảng tiêu chí, cho bộ đề viết
        $diemDe = [];

        foreach (array_values($d['tasks']) as $i => $t) {
            $t = is_array($t) ? $t : [];
            $m = $mau[$t['id'] ?? ''] ?? null;
            $k = ChuyenDeViet::de($t, is_array($m) && is_string($m['model_answer_de'] ?? null) ? $m['model_answer_de'] : null, $bang, $i + 1);
            array_push($this->bc->loi, ...$k['loi']);

            if ($k['dong'] !== null) {
                if (isset($de[$k['dong']['code']])) {
                    $this->bc->loi[] = "{$k['dong']['code']}: mã đề trùng.";
                }

                $de[$k['dong']['code']] = $k['dong'];

                if (is_string($t['id'] ?? null) && isset($bang[$k['dong']['rubric_code']])) {
                    $diemDe[$t['id']] = (int) $bang[$k['dong']['rubric_code']]['max_points'];
                }
            }
        }

        $boDe = [];

        foreach (array_values(is_array($d['mock_sets'] ?? null) ? $d['mock_sets'] : []) as $i => $m) {
            $k = ChuyenDeViet::boDe(is_array($m) ? $m : [], $diemDe, $i + 1);
            array_push($this->bc->loi, ...$k['loi']);

            if ($k['dong'] !== null) {
                if (isset($boDe[$k['dong']['code']])) {
                    $this->bc->loi[] = "{$k['dong']['code']}: mã bộ đề viết trùng.";
                }

                $boDe[$k['dong']['code']] = ['dong' => $k['dong'], 'phan' => $k['phan']];
            }
        }

        $dich = ChuyenDeViet::boDich(is_array($d['translation_tasks'] ?? null) ? array_values(array_filter($d['translation_tasks'], 'is_array')) : []);
        array_push($this->bc->loi, ...$dich['loi']);
        $this->dem($bang, $de, $dich);

        foreach ($boDe as $b) {
            $this->bc->dem('de_luyen');
            $this->bc->dem('de_luyen '.self::TEN_CAP[$b['dong']['level']]);
            $this->bc->dem('phan_de_luyen', count($b['phan']));
        }

        if ($this->bc->coLoi() || ! $ghi) {
            return $this->bc;
        }

        // Lượt 2: ghi
        $nguon = NguonMacDinh::bao($maNguon, true) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\".");
        DB::transaction(function () use ($bang, $de, $dich, $boDe, $nguon, $xuatBan): void {
            $this->ghi(array_values($bang), array_values($de), $dich, (int) $nguon['id'], $xuatBan);
            $this->ghiDeLuyen($boDe, $xuatBan);
        });
        $this->baoKhongConTrongFile(array_keys($de), $dich, array_keys($boDe));

        DB::table('audit_logs')->insert([
            'actor_id' => null, 'action' => 'noi_dung.nhap_lernweb',
            'changes' => json_encode(['after' => ['goi' => 'viet', 'ghi' => $this->bc->ghi]], JSON_UNESCAPED_UNICODE),
            'created_at' => $this->bay,
        ]);
        $this->bc->daGhiVao = true;

        return $this->bc;
    }

    /**
     * @param  array<string, array<string, mixed>>  $bang
     * @param  array<string, array<string, mixed>>  $de
     * @param  array{bo: list<array<string, mixed>>, cau: list<array<string, mixed>>}  $dich
     */
    private function dem(array $bang, array $de, array $dich): void
    {
        $this->bc->dem('bang_tieu_chi', count($bang));

        foreach ($de as $d) {
            $this->bc->dem('de');
            $this->bc->dem('de '.$d['kind']);
            $this->bc->dem('cap '.self::TEN_CAP[$d['level']]);
        }

        $this->bc->dem('bo_dich', count($dich['bo']));
        $this->bc->dem('cau_dich', count($dich['cau']));
        $this->bc->dem('dap_an_dich', array_sum(array_map(fn (array $c) => count($c['answers']), $dich['cau'])));
    }

    /**
     * @param  list<array<string, mixed>>  $bang
     * @param  list<array<string, mixed>>  $de
     * @param  array{bo: list<array<string, mixed>>, cau: list<array<string, mixed>>}  $dich
     */
    private function ghi(array $bang, array $de, array $dich, int $nguonId, bool $xuatBan): void
    {
        $bangId = $this->ghiBang('rubrics', ['code'], $bang, ['criteria', 'zero_rule', 'rules'], 'bang_tieu_chi', $xuatBan);

        $this->ghiBang('writing_tasks', ['code'], array_map(function (array $d) use ($bangId, $nguonId) {
            $ma = $d['rubric_code'];
            unset($d['rubric_code']);

            return [...$d, 'prompt' => BaiDoc::chuanThan((string) $d['prompt']), 'sample' => $d['sample'] !== null ? BaiDoc::chuanThan((string) $d['sample']) : null,
                'rubric_id' => $bangId[$ma] ?? null, 'source_id' => $nguonId, 'status' => 'draft'];
        }, $de), ['points', 'criteria', 'items'], 'de_viet', $xuatBan, true);

        $boId = [];
        $viet = TenTiengViet::doc();
        $bo = array_map(fn (array $b) => [
            'lang' => NoiDung::LANG, 'base_lang' => 'en', 'slug' => $b['slug'], 'title' => $viet->ten($b['title']), 'title_en' => $b['title_en'],
            'section' => 'level', 'level' => $b['level'], 'grammar_lesson_id' => null, 'topic_id' => null, 'description' => null,
            'group_name' => $b['group_name'], 'group_name_en' => $b['group_name_en'], 'item_count' => $b['item_count'], 'access_tier' => 2,
            'status' => 'draft', 'source_id' => $nguonId, 'sort' => $b['sort'], 'needs_base_lang' => null, 'session_size' => ChuyenDeViet::PHIEN,
            'context' => null, 'script' => null,
        ], $dich['bo']);

        foreach ($this->ghiBang('exercise_sets', ['lang', 'base_lang', 'slug'], $bo, [], 'bo_dich', $xuatBan, true) as $khoa => $id) {
            $boId[explode("\0", $khoa)[2]] = $id;
        }

        $cau = array_map(fn (array $c) => [
            'sig' => $c['sig'], 'set_id' => $boId[$c['bo']], 'kind' => 'fill', 'prompt' => $c['prompt'],
            'answers' => json_encode($c['answers'], JSON_UNESCAPED_UNICODE), 'choices' => null, 'hint' => null, 'explanation' => null, 'translations' => null,
            'extra' => json_encode(['self' => true, 'case_sensitive' => true, 'instr' => 'Translate into German.'], JSON_UNESCAPED_UNICODE),
            'sort' => $c['sort'], 'status' => 'draft', 'source_id' => $nguonId,
        ], $dich['cau']);

        foreach (array_chunk($cau, 500) as $lo) {
            $this->ghiBang('exercises', ['sig'], $lo, ['answers', 'extra'], 'cau_dich', $xuatBan, true);
        }
    }

    /**
     * Đức–Anh đợt 8: bộ đề viết thành đề luyện (exam_sets qua ghiBang) và phần (exam_parts: so theo set_id, sort; thêm, sửa tại
     * chỗ, không bao giờ xoá vì kết quả của người học trỏ tới part_id).
     *
     * @param  array<string, array{dong: array<string, mixed>, phan: list<array<string, mixed>>}>  $boDe
     */
    private function ghiDeLuyen(array $boDe, bool $xuatBan): void
    {
        if ($boDe === []) {
            return;
        }

        $deId = $this->ghiBang('exam_sets', ['code'], array_values(array_map(fn (array $b) => [...$b['dong'], 'status' => 'draft'], $boDe)),
            ['scoring'], 'de_luyen', $xuatBan, true);
        $maViet = array_values(array_unique(array_merge(...array_map(fn (array $b) => array_column($b['phan'], 'task_code'), array_values($boDe)))));
        $vietId = DB::table('writing_tasks')->whereIn('code', $maViet)->pluck('id', 'code')->map(fn ($i) => (int) $i)->all();
        $cu = DB::table('exam_parts')->whereIn('set_id', array_values($deId))->get()->groupBy('set_id');
        $tao = $sua = $giu = 0;

        foreach ($boDe as $ma => $b) {
            $setId = $deId[$ma];
            $cuCua = $cu->get($setId, collect())->keyBy(fn ($p) => (int) $p->sort);

            foreach ($b['phan'] as $p) {
                $dong = ['skill' => $p['skill'], 'content_id' => $vietId[$p['task_code']], 'points' => $p['points']];
                $d = $cuCua->get($p['sort']);

                if ($d === null) {
                    DB::table('exam_parts')->insert(['set_id' => $setId, 'sort' => $p['sort'], ...$dong, 'created_at' => $this->bay, 'updated_at' => $this->bay]);
                    $tao++;
                } elseif ($d->skill !== $dong['skill'] || (int) $d->content_id !== $dong['content_id'] || (int) $d->points !== $dong['points']) {
                    DB::table('exam_parts')->where('id', $d->id)->update([...$dong, 'updated_at' => $this->bay]);
                    $sua++;
                } else {
                    $giu++;
                }
            }

            $thua = $cuCua->keys()->filter(fn ($s) => $s > count($b['phan']))->count();

            if ($thua > 0) {
                $this->bc->canhBao[] = "{$ma}: {$thua} phần trong database không còn trong file (giữ nguyên, không xoá).";
            }
        }

        $this->bc->ghiNhan('phan_de_luyen', $tao, $sua, $giu);
    }

    /**
     * Đề schreiben-… và câu dịch lw:TR-… còn trong database mà không còn trong file: chỉ đếm và báo, không xoá.
     *
     * @param  list<string>  $maDe
     * @param  array{cau: list<array<string, mixed>>}  $dich
     * @param  list<string>  $maBo
     */
    private function baoKhongConTrongFile(array $maDe, array $dich, array $maBo = []): void
    {
        $co = array_flip($maDe);
        $deThua = DB::table('writing_tasks')->where('code', 'like', 'schreiben-%')->whereNull('deleted_at')->pluck('code')
            ->filter(fn ($m) => ! isset($co[$m]))->count();
        $sig = array_flip(array_column($dich['cau'], 'sig'));
        $cauThua = DB::table('exercises')->where('sig', 'like', 'lw:TR-%')->whereNull('deleted_at')->pluck('sig')
            ->filter(fn ($s) => ! isset($sig[$s]))->count();

        if ($deThua > 0) {
            $this->bc->canhBao[] = "{$deThua} đề viết schreiben- trong database không còn trong file (giữ nguyên, không xoá).";
        }

        if ($cauThua > 0) {
            $this->bc->canhBao[] = "{$cauThua} câu dịch trong database không còn trong file (giữ nguyên, không xoá).";
        }

        $coBo = array_flip($maBo);
        $boThua = DB::table('exam_sets')->where('code', 'like', 'schreiben-%')->whereNull('deleted_at')->pluck('code')
            ->filter(fn ($m) => ! isset($coBo[$m]))->count();

        if ($boThua > 0) {
            $this->bc->canhBao[] = "{$boThua} đề luyện schreiben- trong database không còn trong file (giữ nguyên, không xoá).";
        }

        $this->bc->dem('cau_khong_con_trong_file', $deThua + $cauThua + $boThua);
    }
}
