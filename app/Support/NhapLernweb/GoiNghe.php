<?php

namespace App\Support\NhapLernweb;

use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Gói nghe (Đức–Anh đợt 7a, docs/viec-de-en-dot-7a.md mục 4): khối hội thoại (dialog) và lời thoại (script) mà gói khoa-hoc đã
 * nhập thành bài nghe thư viện (listening_clips, mã = mã khối) và câu có người nói, bản dịch (listening_segments); nối khối và
 * bộ câu hỏi nghe với bài nghe. Đọc từ database, không đọc thư mục (đối số thư mục chỉ để giữ cùng cú pháp lệnh).
 * Đức–Anh đợt 7b: bài chưa có file là kiểu tts (đọc lời thoại bằng giọng có sẵn của máy người học) và xuất bản theo nguồn;
 * app:nghe-dang-ky ghi file thì bài thành kiểu file. Bài đã có file thì không sửa câu, giữ kiểu file.
 */
final class GoiNghe
{
    use GhiBang;

    private const NGUON = 'lernweb-kurs';

    private const TEN_CAP = [1 => 'A1', 2 => 'A2', 3 => 'B1', 4 => 'B2', 5 => 'C1', 6 => 'C2'];

    private BaoCao $bc;

    private int $bay;

    /** @param  array{ghi: bool, ban_nhap: bool, nguon_ma: string|null}  $tuyChon */
    public function __construct(private readonly string $thuMuc, private readonly array $tuyChon) {}

    public function chay(): BaoCao
    {
        $this->bc = new BaoCao('nghe', $this->thuMuc.' (không đọc: gói nghe đọc khối khoá học trong database)');
        $this->bay = time();
        $ghi = $this->tuyChon['ghi'];

        $khoi = DB::table('course_blocks as b')
            ->join('course_chapters as c', 'c.id', '=', 'b.chapter_id')
            ->join('course_sections as s', 's.id', '=', 'b.section_id')
            ->whereNull('b.deleted_at')->whereNull('c.deleted_at')->whereNull('s.deleted_at')
            ->whereIn('b.kind', ['dialog', 'script'])
            ->orderBy('c.sort')->orderBy('c.code')->orderBy('s.sort')->orderBy('b.sort')->orderBy('b.id')
            ->get(['b.id', 'b.code', 'b.kind', 'b.body', 'b.sort', 'c.id as chapter_id', 'c.code as chapter_code', 'c.level', 'c.access_tier',
                'c.title_de as chapter_title', 's.lesson_code', 's.title_de as section_title']);

        if ($khoi->isEmpty()) {
            throw new RuntimeException('Chưa có khối hội thoại nào: chạy gói khoa-hoc trước.');
        }

        $maNguon = $this->tuyChon['nguon_ma'] ?? self::NGUON;
        $nguon = NguonMacDinh::bao($maNguon, false) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\" (Quản trị → Nguồn).");
        $this->bc->nguon[] = "{$nguon['code']} (".($nguon['tao_moi'] ? ($ghi ? 'vừa tạo' : 'sẽ tạo') : 'đã có').", quyền dùng {$nguon['commercial_use']})";
        $xuatBan = ! $this->tuyChon['ban_nhap'] && NguonMacDinh::duocXuatBan($nguon['commercial_use']);
        $this->bc->canhBao[] = 'Bài nghe đọc bằng giọng có sẵn của máy người học cho tới khi có file âm thanh.';

        if (! $this->tuyChon['ban_nhap'] && ! $xuatBan) {
            $this->bc->canhBao[] = "Nguồn {$nguon['code']} có quyền dùng \"{$nguon['commercial_use']}\": ghi nháp, không xuất bản.";
        }

        // Lượt 1: chuyển, kiểm, đếm
        $bai = [];
        $thuTu = [];
        $nguoiNoi = [];

        foreach ($khoi as $k) {
            $r = ChuyenLoiThoai::luot($k->body);

            foreach ($r['loi'] as $l) {
                $this->bc->loi[] = "{$k->code}: {$l}";
            }

            if ($r['loi'] !== [] || $r['luot'] === []) {
                continue;
            }

            $cau = ChuyenLoiThoai::cau($r['luot']);
            $thuTu[$k->chapter_id] = ($thuTu[$k->chapter_id] ?? 0) + 1;
            $ten = $k->kind === 'dialog'
                ? ($k->lesson_code ?? $k->chapter_code).' · '.$k->section_title.' · Dialog'
                : $k->chapter_code.' · '.$k->chapter_title.' · Hörtext';
            $bai[(string) $k->code] = [
                'block_id' => (int) $k->id, 'kind' => (string) $k->kind, 'cau' => $cau,
                'dong' => [
                    'code' => (string) $k->code, 'lang' => 'de', 'status' => 'draft', 'owner_user_id' => null, 'kind' => 'tts', 'title' => mb_substr($ten, 0, 120),
                    'level' => (int) $k->level, 'access_tier' => (int) $k->access_tier,
                    'sort' => (int) substr((string) $k->chapter_code, 1) * 100 + $thuTu[$k->chapter_id], 'source_id' => $nguon['id'],
                ],
            ];
            $this->bc->dem('bai_nghe');
            $this->bc->dem('bai_nghe '.$k->kind);
            $this->bc->dem('bai_nghe '.(self::TEN_CAP[(int) $k->level] ?? '?'));
            $this->bc->dem('luot_loi', count($r['luot']));
            $this->bc->dem('luot_tach', ChuyenLoiThoai::soTach($r['luot']));
            $this->bc->dem('cau_nghe', count($cau));

            foreach ($cau as $c) {
                $nguoiNoi[$c['speaker']] = true;
            }
        }

        $this->bc->dem('nguoi_noi', count($nguoiNoi));
        $noiBo = $this->boCanNoi(array_keys($bai));
        $this->bc->dem('bo_noi_bai_nghe', count($noiBo));
        $this->bc->dem('khoi_noi_bai_nghe', count($bai));

        if (! $ghi || $bai === []) {
            return $this->bc;
        }

        // Lượt 2: ghi (khối hỏng đã báo lỗi; các khối khác vẫn ghi)
        $nguon = NguonMacDinh::bao($maNguon, true) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\".");

        foreach (array_chunk($bai, 40, true) as $lo) {
            DB::transaction(fn () => $this->ghi($lo, (int) $nguon['id'], $xuatBan));
        }

        DB::transaction(fn () => $this->noi($bai, $noiBo));

        DB::table('audit_logs')->insert([
            'actor_id' => null, 'action' => 'noi_dung.nhap_lernweb',
            'changes' => json_encode(['after' => ['goi' => 'nghe', 'ghi' => $this->bc->ghi]], JSON_UNESCAPED_UNICODE),
            'created_at' => $this->bay,
        ]);
        $this->bc->daGhiVao = true;

        return $this->bc;
    }

    /**
     * Bộ câu hỏi nghe (khối listening) → mã khối lời thoại: meta.script, không có thì khối script cùng phần.
     *
     * @param  list<string>  $coBai  mã khối đã thành bài nghe
     * @return array<int, string> exercise_set_id → mã khối lời thoại
     */
    private function boCanNoi(array $coBai): array
    {
        $co = array_fill_keys($coBai, true);
        $ds = DB::table('course_blocks')->whereNull('deleted_at')->where('kind', 'listening')->whereNotNull('exercise_set_id')
            ->get(['section_id', 'exercise_set_id', 'meta']);
        $scriptCuaPhan = DB::table('course_blocks')->whereNull('deleted_at')->where('kind', 'script')
            ->whereIn('section_id', $ds->pluck('section_id')->unique()->values()->all())->orderBy('sort')->pluck('code', 'section_id');
        $ra = [];

        foreach ($ds as $k) {
            $meta = json_decode((string) ($k->meta ?? 'null'), true);
            $ma = is_array($meta) && is_string($meta['script'] ?? null) ? $meta['script'] : ($scriptCuaPhan[$k->section_id] ?? null);

            if ($ma !== null && isset($co[$ma])) {
                $ra[(int) $k->exercise_set_id] = (string) $ma;
            } else {
                $this->bc->canhBao[] = "Bộ câu hỏi nghe {$k->exercise_set_id}: không thấy bài nghe để nối.";
            }
        }

        return $ra;
    }

    /** @param  array<string, array{block_id: int, kind: string, cau: list<array{speaker: string, text: string, translation: string|null}>, dong: array<string, mixed>}>  $lo */
    private function ghi(array $lo, int $nguonId, bool $xuatBan): void
    {
        // Bài đã có file giữ kiểu file; còn lại kiểu tts (giọng máy)
        $coFile = array_flip(DB::table('listening_clips')->whereIn('code', array_keys($lo))->whereNotNull('audio_path')->pluck('code')->all());
        $hang = array_values(array_map(fn (array $b) => [...$b['dong'], 'source_id' => $nguonId, 'kind' => isset($coFile[$b['dong']['code']]) ? 'file' : 'tts'], $lo));
        $id = $this->ghiBang('listening_clips', ['code'], $hang, [], 'bai_nghe', $xuatBan, true);
        $baiCu = DB::table('listening_clips')->whereIn('id', array_values($id))->get(['id', 'code', 'audio_path'])->keyBy('code');
        $cauCu = DB::table('listening_segments')->whereIn('clip_id', array_values($id))->orderBy('sort')
            ->get(['id', 'clip_id', 'sort', 'text', 'speaker', 'translation'])->groupBy('clip_id');

        foreach ($lo as $ma => $b) {
            $clip = $baiCu[$ma] ?? null;

            if ($clip === null) {
                continue;
            }

            $cu = ($cauCu[$clip->id] ?? collect())->keyBy('sort');
            $moi = [];

            foreach ($b['cau'] as $i => $c) {
                $moi[$i + 1] = $c;
            }

            $giong = $cu->count() === count($moi) && collect($moi)->every(fn (array $c, int $so) => isset($cu[$so])
                && $cu[$so]->text === $c['text'] && $cu[$so]->speaker === $c['speaker'] && $cu[$so]->translation === $c['translation']);

            if ($giong) {
                $this->bc->ghiNhan('cau_nghe', 0, 0, count($moi));

                continue;
            }

            if (filled($clip->audio_path)) {
                $this->bc->canhBao[] = "{$ma}: lời thoại đổi sau khi đã có âm thanh, giữ nguyên.";
                $this->bc->ghiNhan('cau_nghe', 0, 0, $cu->count());

                continue;
            }

            $tao = $sua = $giu = 0;

            foreach ($moi as $so => $c) {
                $d = $cu[$so] ?? null;

                if ($d === null) {
                    DB::table('listening_segments')->insert(['clip_id' => $clip->id, 'sort' => $so, 'start_ms' => null, 'end_ms' => null, ...$this->cot($c)]);
                    $tao++;
                } elseif ($d->text !== $c['text'] || $d->speaker !== $c['speaker'] || $d->translation !== $c['translation']) {
                    DB::table('listening_segments')->where('id', $d->id)->update(['start_ms' => null, 'end_ms' => null, ...$this->cot($c)]);
                    $sua++;
                } else {
                    $giu++;
                }
            }

            $thua = $cu->filter(fn ($d, $so) => ! isset($moi[$so]))->pluck('id')->all();

            if ($thua !== []) {
                DB::table('listening_progress')->whereIn('segment_id', $thua)->delete();
                DB::table('listening_segments')->whereIn('id', $thua)->delete();
                $sua += count($thua);
            }

            DB::table('listening_clips')->where('id', $clip->id)->update(['segment_count' => count($moi), 'timed' => 0, 'updated_at' => $this->bay]);
            $this->bc->ghiNhan('cau_nghe', $tao, $sua, $giu);
        }
    }

    /**
     * @param  array{speaker: string, text: string, translation: string|null}  $c
     * @return array{text: string, speaker: string, translation: string|null}
     */
    private function cot(array $c): array
    {
        return ['text' => $c['text'], 'speaker' => $c['speaker'], 'translation' => $c['translation']];
    }

    /**
     * Khối dialog, script trỏ bài nghe của chính nó; bộ câu hỏi nghe trỏ bài nghe của lời thoại đi kèm.
     *
     * @param  array<string, array{block_id: int}>  $bai
     * @param  array<int, string>  $noiBo
     */
    private function noi(array $bai, array $noiBo): void
    {
        $idTheoMa = DB::table('listening_clips')->whereIn('code', array_keys($bai))->pluck('id', 'code');
        $khoiDoi = $boDoi = 0;

        foreach ($bai as $ma => $b) {
            if (isset($idTheoMa[$ma])) {
                $khoiDoi += DB::table('course_blocks')->where('id', $b['block_id'])
                    ->where(fn ($q) => $q->whereNull('clip_id')->orWhere('clip_id', '!=', $idTheoMa[$ma]))->update(['clip_id' => $idTheoMa[$ma]]);
            }
        }

        foreach ($noiBo as $boId => $ma) {
            if (isset($idTheoMa[$ma])) {
                $boDoi += DB::table('exercise_sets')->where('id', $boId)
                    ->where(fn ($q) => $q->whereNull('clip_id')->orWhere('clip_id', '!=', $idTheoMa[$ma]))->update(['clip_id' => $idTheoMa[$ma]]);
            }
        }

        $this->bc->ghiNhan('noi_khoi', 0, $khoiDoi, count($bai) - $khoiDoi);
        $this->bc->ghiNhan('noi_bo', 0, $boDoi, count($noiBo) - $boDoi);
    }
}
