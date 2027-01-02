<?php

namespace App\Support\NhapLernweb;

use App\Models\ReadingQuestion;
use App\Support\Doc\BaiDoc;
use App\Support\Doc\TuKho;
use App\Support\LuyenTap\BaiTap;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Gói bo-sung (docs/viec-giai-thich.md đợt 3): nội dung ngắn soạn thêm ngoài dữ liệu Lernweb, đọc từ file trong mã nguồn
 * (config lernweb.bo_sung, không đọc thư mục). Ba phần: bộ bài "Bắt đầu từ số 0" (exercise_sets, exercises), bài đọc nhanh
 * (reading_texts, reading_questions) và hội thoại đời thường (listening_clips kiểu tts, listening_segments, listening_questions).
 * Chạy lại không nhân đôi: khoá theo slug và sig, code của bài đọc, code của bài nghe.
 */
final class GoiBoSung
{
    use GanTuKho, GhiBang;

    private const NGUON = 'lernweb-kurs';

    private BaoCao $bc;

    private int $bay;

    /** @param  array{ghi: bool, ban_nhap: bool, nguon_ma: string|null}  $tuyChon */
    public function __construct(private readonly string $thuMuc, private readonly array $tuyChon) {}

    public function chay(): BaoCao
    {
        $tep = (string) config('lernweb.bo_sung');
        $this->bc = new BaoCao('bo-sung', "{$tep} (trong mã nguồn; không đọc {$this->thuMuc})");
        $this->bay = time();
        $d = is_file($tep) ? json_decode((string) file_get_contents($tep), true) : null;

        if (! is_array($d) || array_filter(['bat_dau', 'doc', 'nghe'], fn (string $k) => ! is_array($d[$k] ?? null)) !== []) {
            throw new RuntimeException('File '.basename($tep).' thiếu hoặc không phải JSON có đủ bat_dau, doc, nghe.');
        }

        $maNguon = $this->tuyChon['nguon_ma'] ?? self::NGUON;
        $nguon = NguonMacDinh::bao($maNguon, false) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\" (Quản trị → Nguồn).");
        $ghi = $this->tuyChon['ghi'];
        $this->bc->nguon[] = "{$nguon['code']} (".($nguon['tao_moi'] ? ($ghi ? 'vừa tạo' : 'sẽ tạo') : 'đã có').", quyền dùng {$nguon['commercial_use']})";
        $xuatBan = ! $this->tuyChon['ban_nhap'] && NguonMacDinh::duocXuatBan($nguon['commercial_use']);

        $this->kiem($d);

        if (! $this->bc->coLoi()) {
            $tuKho = TuKho::doc((string) config('lernweb.tu_kho'));
            $d['doc'] = array_map(fn (array $b) => [...$b, 'glossary' => json_decode((string) $this->ganTuKho(
                $tuKho, 'kurz-'.$b['ma'], $b['body'], json_encode($b['glossary'], JSON_UNESCAPED_UNICODE) ?: null,
            ), true) ?: []], $d['doc']);
        }

        if ($this->bc->coLoi() || ! $ghi) {
            return $this->bc;
        }

        $nguonId = (int) (NguonMacDinh::bao($maNguon, true) ?? throw new RuntimeException("Không có nguồn mã \"{$maNguon}\"."))['id'];
        DB::transaction(function () use ($d, $nguonId, $xuatBan): void {
            $this->ghiBatDau($d['bat_dau'], $nguonId, $xuatBan);
            $this->ghiDoc($d['doc'], $nguonId, $xuatBan);
            $this->ghiNghe($d['nghe'], $nguonId, $xuatBan);
        });
        DB::table('audit_logs')->insert([
            'actor_id' => null, 'action' => 'noi_dung.nhap_lernweb',
            'changes' => json_encode(['after' => ['goi' => 'bo-sung', 'ghi' => $this->bc->ghi]], JSON_UNESCAPED_UNICODE), 'created_at' => $this->bay,
        ]);
        $this->bc->daGhiVao = true;

        return $this->bc;
    }

    /** @param  array<string, mixed>  $d */
    private function kiem(array $d): void
    {
        $ma = [];
        $trung = function (string $m) use (&$ma): void {
            if (isset($ma[$m])) {
                $this->bc->loi[] = "{$m}: mã trùng.";
            }
            $ma[$m] = true;
        };

        foreach ($d['bat_dau'] as $c) {
            $m = 'bat-dau '.($c['ma'] ?? '?');
            $trung($m);
            $this->bc->dem('cau_bat_dau');
            $chon = $c['options'] ?? null;

            if (! filled($c['prompt'] ?? null) || ! filled($c['explanation'] ?? null) || ! is_array($chon) || count($chon) < 2
                || count(array_unique($chon)) !== count($chon) || ! is_int($c['correct'] ?? null) || ! isset($chon[$c['correct']])) {
                $this->bc->loi[] = "{$m}: thiếu đề, lời giải thích, lựa chọn hay đáp án đúng.";
            }
        }

        foreach ($d['doc'] as $b) {
            $m = 'kurz-'.($b['ma'] ?? '?');
            $trung($m);
            $this->bc->dem('bai_doc');

            foreach (ReadingQuestion::loiDang(['type' => 'choice', ...$b]) as $l) {
                $this->bc->loi[] = "{$m}: {$l}";
            }

            if (! $this->capDung($b) || ! filled($b['title'] ?? null) || substr_count((string) ($b['body'] ?? ''), (string) ($b['evidence'] ?? "\0")) !== 1) {
                $this->bc->loi[] = "{$m}: thiếu tên, cấp, hay câu chứng minh không khớp đúng một chỗ trong bài.";
            }
        }

        foreach ($d['nghe'] as $b) {
            $m = (string) ($b['ma'] ?? '?');
            $trung($m);
            $this->bc->dem('bai_nghe');
            $cau = is_array($b['segments'] ?? null) ? $b['segments'] : [];
            $this->bc->dem('cau_nghe', count($cau));

            foreach (ReadingQuestion::loiDang(['type' => 'choice', ...$b]) as $l) {
                $this->bc->loi[] = "{$m}: {$l}";
            }

            $thieu = array_filter($cau, fn ($c) => ! filled($c['speaker'] ?? null) || ! filled($c['text'] ?? null) || ! filled($c['translation'] ?? null));
            $khop = array_filter($cau, fn ($c) => filled($b['evidence'] ?? null) && str_contains((string) ($c['text'] ?? ''), (string) $b['evidence']));

            if (! $this->capDung($b) || ! filled($b['title'] ?? null) || $cau === [] || $thieu !== [] || count($khop) !== 1) {
                $this->bc->loi[] = "{$m}: thiếu tên, cấp, câu có người nói và bản dịch, hay câu chứng minh không khớp đúng một câu.";
            }
        }
    }

    /** @param  array<string, mixed>  $b */
    private function capDung(array $b): bool
    {
        return is_int($b['level'] ?? null) && $b['level'] >= 1 && $b['level'] <= 6;
    }

    /** @param  list<array{ma: string, prompt: string, options: list<string>, correct: int, explanation: string, ctx?: string}>  $ds */
    private function ghiBatDau(array $ds, int $nguonId, bool $xuatBan): void
    {
        $bo = $this->ghiBang('exercise_sets', ['lang', 'base_lang', 'slug'], [[
            'lang' => 'de', 'base_lang' => 'en', 'slug' => BaiTap::BO_BAT_DAU, 'title' => 'Bắt đầu từ số 0', 'title_en' => 'Start from zero', 'section' => 'level', 'level' => 1,
            'description' => null, 'group_name' => 'Bắt đầu', 'group_name_en' => 'First steps', 'item_count' => count($ds),
            // Gói Free cũng làm được
            'access_tier' => 1, 'status' => 'draft', 'source_id' => $nguonId, 'sort' => 0, 'session_size' => null,
        ]], [], 'bo', $xuatBan, trangThai: true);
        $boId = array_values($bo)[0];

        $this->ghiBang('exercises', ['sig'], array_map(fn (array $c, int $i) => [
            'sig' => 'bat-dau:'.$c['ma'], 'set_id' => $boId, 'kind' => 'mc', 'prompt' => $c['prompt'],
            'answers' => json_encode([$c['options'][$c['correct']]], JSON_UNESCAPED_UNICODE), 'choices' => json_encode($c['options'], JSON_UNESCAPED_UNICODE),
            'hint' => null, 'explanation' => $c['explanation'], 'extra' => isset($c['ctx']) ? json_encode(['ctx' => $c['ctx']], JSON_UNESCAPED_UNICODE) : null,
            'sort' => $i, 'status' => 'draft', 'source_id' => $nguonId,
        ], $ds, array_keys($ds)), ['answers', 'choices', 'extra'], 'cau', $xuatBan, trangThai: true);
    }

    /** @param  list<array{ma: string, level: int, title: string, body: string, question: string, answer: string, distractors: list<string>, evidence: string, glossary: list<array{de: string, en: string}>}>  $ds */
    private function ghiDoc(array $ds, int $nguonId, bool $xuatBan): void
    {
        $id = $this->ghiBang('reading_texts', ['code'], array_map(fn (array $b) => [
            'code' => 'kurz-'.$b['ma'], 'lang' => 'de', 'kind' => 'article', 'title' => $b['title'], 'intro' => null, 'body' => $b['body'],
            'word_count' => BaiDoc::soTu($b['body']), 'level' => $b['level'], 'objective' => null, 'minutes' => 1,
            'glossary' => json_encode($b['glossary'], JSON_UNESCAPED_UNICODE), 'access_tier' => 2, 'source_url' => null,
            // Đứng trước các bài dài cùng cấp (bài lesen- của cấp n từ n * 100 + 1)
            'sort' => $b['level'] * 100 - 50 + (int) $b['ma'], 'source_id' => $nguonId, 'status' => 'draft',
        ], $ds), ['glossary'], 'bai_doc', $xuatBan, true);

        $this->ghiBang('reading_questions', ['text_id', 'code'], array_map(fn (array $b) => [
            'text_id' => $id['kurz-'.$b['ma']], 'code' => "kurz-{$b['ma']}.r1", 'sort' => 1, 'kind' => 'detail', 'type' => 'choice', 'question' => $b['question'],
            'answer' => $b['answer'], 'distractors' => json_encode($b['distractors'], JSON_UNESCAPED_UNICODE), 'items' => null, 'evidence' => $b['evidence'],
            'extra' => null, 'origin' => 'manual', 'status' => 'draft',
        ], $ds), ['distractors', 'items', 'extra'], 'cau_hoi_doc', $xuatBan, true);
    }

    /** @param  list<array{ma: string, level: int, title: string, sort: int, segments: list<array{speaker: string, text: string, translation: string}>, question: string, answer: string, distractors: list<string>, evidence: string}>  $ds */
    private function ghiNghe(array $ds, int $nguonId, bool $xuatBan): void
    {
        $coFile = array_flip(DB::table('listening_clips')->whereIn('code', array_column($ds, 'ma'))->whereNotNull('audio_path')->pluck('code')->all());
        $id = $this->ghiBang('listening_clips', ['code'], array_map(fn (array $b) => [
            'code' => $b['ma'], 'lang' => 'de', 'status' => 'draft', 'owner_user_id' => null, 'kind' => isset($coFile[$b['ma']]) ? 'file' : 'tts', 'title' => $b['title'],
            'level' => $b['level'], 'access_tier' => 2, 'sort' => $b['sort'], 'segment_count' => count($b['segments']), 'source_id' => $nguonId,
        ], $ds), [], 'bai_nghe', $xuatBan, true);

        foreach ($ds as $b) {
            $clip = $id[$b['ma']];
            $cu = DB::table('listening_segments')->where('clip_id', $clip)->orderBy('sort')->get(['id', 'sort', 'text', 'speaker', 'translation'])->keyBy('sort');
            $tao = $sua = $giu = 0;

            foreach ($b['segments'] as $i => $c) {
                $so = $i + 1;
                $dong = ['text' => $c['text'], 'speaker' => $c['speaker'], 'translation' => $c['translation']];
                $d = $cu[$so] ?? null;

                if ($d === null) {
                    DB::table('listening_segments')->insert(['clip_id' => $clip, 'sort' => $so, 'start_ms' => null, 'end_ms' => null, ...$dong]);
                    $tao++;
                } elseif ([(string) $d->text, (string) $d->speaker, (string) $d->translation] !== array_values($dong)) {
                    DB::table('listening_segments')->where('id', $d->id)->update($dong);
                    $sua++;
                } else {
                    $giu++;
                }
            }

            $thua = $cu->filter(fn ($d, $so) => $so > count($b['segments']))->pluck('id')->all();

            if ($thua !== []) {
                DB::table('listening_progress')->whereIn('segment_id', $thua)->delete();
                DB::table('listening_segments')->whereIn('id', $thua)->delete();
                $sua += count($thua);
            }

            $this->bc->ghiNhan('cau_nghe', $tao, $sua, $giu);
            $this->ghiCauHoiNghe($clip, $b, $xuatBan);
        }
    }

    /** Một câu hỏi cho mỗi bài, khoá theo bài và sort 1 (bảng không có khoá duy nhất). @param  array<string, mixed>  $b */
    private function ghiCauHoiNghe(int $clip, array $b, bool $xuatBan): void
    {
        $moi = ['kind' => 'detail', 'question' => $b['question'], 'answer' => $b['answer'], 'distractors' => $b['distractors'], 'evidence' => $b['evidence']];
        $cu = DB::table('listening_questions')->where('clip_id', $clip)->where('sort', 1)->whereNull('deleted_at')->orderBy('id')->first();
        $status = $xuatBan || ($cu !== null && $cu->status === 'published') ? 'published' : 'draft';
        $giong = $cu !== null && $cu->status === $status && [
            'kind' => $cu->kind, 'question' => $cu->question, 'answer' => $cu->answer, 'distractors' => json_decode((string) $cu->distractors, true), 'evidence' => $cu->evidence,
        ] === $moi;

        if ($giong) {
            $this->bc->ghiNhan('cau_hoi_nghe', 0, 0, 1);

            return;
        }

        $dong = [...$moi, 'distractors' => json_encode($b['distractors'], JSON_UNESCAPED_UNICODE), 'origin' => 'manual', 'status' => $status,
            'reviewed_at' => $status === 'published' ? ($cu->reviewed_at ?? $this->bay) : null, 'updated_at' => $this->bay];

        if ($cu === null) {
            DB::table('listening_questions')->insert(['clip_id' => $clip, 'sort' => 1, 'created_at' => $this->bay, ...$dong]);
        } else {
            DB::table('listening_questions')->where('id', $cu->id)->update($dong);
        }

        $this->bc->ghiNhan('cau_hoi_nghe', $cu === null ? 1 : 0, $cu === null ? 0 : 1, 0);
    }
}
