<?php

namespace App\Support\Noi;

use App\Models\User;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\HanMucAi;
use App\Support\Ai\HoiAi;
use App\Support\Ai\TrangThaiAi;
use App\Support\Ai\TrinhDoAi;
use App\Support\Ai\TuChoiAi;
use App\Support\Doc\BaiDoc;
use App\Support\Hoc\LapLich;
use App\Support\Nghe\BaiNghe;
use App\Support\PhatAm\CheDoPhatAm;
use App\Support\PhatAm\ChonBoCham;
use App\Support\PhatAm\KetQuaCham;
use App\Support\PhatAm\KetQuaNhanChu;
use App\Support\PhatAm\Wav;
use App\Support\QuyenLoi;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Chấm bài nói theo đề (G5 tuần 7, docs/viec-g5-tuan-7.md mục 1.5). Có ghi âm: Azure nhận chữ, rồi chấm phát âm với câu mẫu
 * là chính lời chép (hai lượt gọi, đều là REST short audio); Gemini chấm từ vựng, ngữ pháp trên lời chép và gợi ý ba cách
 * trả lời. Bản dự phòng: trình duyệt gửi lời chép, không có điểm phát âm, trôi chảy. File ghi âm chỉ sống trong lượt gọi.
 */
final class ChamBaiNoi
{
    public const LOAI_AI = 'speak';

    public const TU_TOI_DA = 150;

    /** @return array{limit: int, used: int, reset_at: int} */
    public static function luot(User $user): array
    {
        $bay = now()->getTimestamp();

        return [
            'limit' => QuyenLoi::so($user, 'speaking_daily'),
            'used' => DB::table('speaking_attempts')->where('user_id', $user->id)->whereIn('status', ['ok', 'old'])
                ->where('created_at', '>=', LapLich::dauNgay($bay, $user->timezone))->count(),
            'reset_at' => LapLich::dauNgayMai($bay, $user->timezone),
        ];
    }

    /** Bước chung: khách, cổng AI, chế độ chấm, lượt bài nói, lượt AI chung. $cheDoCan null: chế độ nào cũng được trừ tắt (nói dài). */
    public static function kiemTruoc(User $user, ?string $cheDoCan): void
    {
        BaiNghe::chanKhach($user);
        $cd = CaiDatAi::tatCa();
        TrangThaiAi::kiem($user, $cd);
        $cheDo = CheDoPhatAm::cua();

        if ($cheDo === CheDoPhatAm::TAT) {
            throw new TuChoiAi('phat_am_tam_tat', 503);
        }

        if ($cheDoCan !== null && $cheDo !== $cheDoCan) {
            throw new TuChoiAi('phat_am_doi_che_do', 409);
        }

        $l = self::luot($user);

        if ($l['limit'] !== QuyenLoi::KHONG_GIOI_HAN && $l['used'] >= $l['limit']) {
            throw new TuChoiAi('noi_het_luot', 429, ['limit' => $l['limit'], 'reset_at' => $l['reset_at']]);
        }

        // Hết lượt AI chung thì dừng trước khi gửi gì cho Azure
        $hm = HanMucAi::trangThai($user, $cd);

        if (! HanMucAi::conLuot($hm)) {
            throw new TuChoiAi('ai_het_luot', 429, ['reset_at' => $hm['reset_at'], 'limit' => $hm['limit']]);
        }
    }

    /** @return array{luot: array<string, mixed>, meta: array<string, mixed>} */
    public static function nop(User $user, stdClass $de, string $base64): array
    {
        self::kiemTruoc($user, CheDoPhatAm::AZURE);
        $wav = Wav::doc($base64, (int) $de->max_seconds);
        unset($base64);

        if ($wav->imLang) {
            throw new TuChoiAi('noi_khong_nghe', 422);
        }

        $boCham = ChonBoCham::boCham();
        $azureMs = 0;
        $msGoi = 0;
        $nhan = $boCham->nhanChu($wav->file);
        $azureMs += $nhan->daGui ? $wav->ms : 0;
        $msGoi += $nhan->ms;
        $dongLoi = fn (string $trangThai) => self::ghiDong($user, $de, CheDoPhatAm::AZURE, $trangThai, ['audio_ms' => $wav->ms, 'azure_ms' => $azureMs]);

        if ($nhan->trangThai === KetQuaNhanChu::LOI) {
            $dongLoi('error');
            self::ghiNhatKyPron($user, $de, 'error', $msGoi);

            throw new TuChoiAi('phat_am_loi_tam_thoi', 503);
        }

        $chep = mb_substr($nhan->chu, 0, DeNoi::CHEP_TOI_DA);

        if ($nhan->trangThai !== KetQuaNhanChu::OK || BaiDoc::soTu($chep) < DeNoi::TU_TOI_THIEU) {
            $dongLoi('empty');
            self::ghiNhatKyPron($user, $de, 'ok', $msGoi);

            throw new TuChoiAi('noi_khong_nghe', 422);
        }

        $cham = $boCham->cham($wav->file, $chep);
        $azureMs += $cham->daGui ? $wav->ms : 0;
        $msGoi += $cham->ms;
        $audioMs = $wav->ms;
        unset($wav, $boCham);
        self::ghiNhatKyPron($user, $de, $cham->trangThai === KetQuaCham::LOI ? 'error' : 'ok', $msGoi);

        $phatAm = $cham->trangThai === KetQuaCham::OK ? $cham->chinhXac : null;
        $troiChay = $cham->trangThai === KetQuaCham::OK ? $cham->troiChay : null;
        $tu = $cham->trangThai === KetQuaCham::OK ? array_map(fn (array $t) => [
            'word' => (string) ($t['word'] ?? ''), 'score' => isset($t['score']) ? (int) $t['score'] : null, 'error' => (string) ($t['error'] ?? 'none'),
        ], array_slice($cham->tu, 0, self::TU_TOI_DA)) : [];

        return self::chamAi($user, $de, CheDoPhatAm::AZURE, $chep, $phatAm, $troiChay, $tu, $audioMs, $azureMs);
    }

    /** @return array{luot: array<string, mixed>, meta: array<string, mixed>} */
    public static function nopDuPhong(User $user, stdClass $de, string $ngheDuoc): array
    {
        self::kiemTruoc($user, CheDoPhatAm::TRINH_DUYET);
        $chep = mb_substr(BaiDoc::chuanThan($ngheDuoc), 0, DeNoi::CHEP_TOI_DA);

        if (BaiDoc::soTu($chep) < DeNoi::TU_TOI_THIEU) {
            throw new TuChoiAi('noi_khong_nghe', 422);
        }

        return self::chamAi($user, $de, CheDoPhatAm::TRINH_DUYET, $chep, null, null, [], null, null);
    }

    /**
     * Gemini chấm lời chép rồi lưu lượt nói.
     *
     * @param  list<array{word: string, score: int|null, error: string}>  $tu
     * @return array{luot: array<string, mixed>, meta: array<string, mixed>}
     */
    private static function chamAi(User $user, stdClass $de, string $nha, string $chep, ?int $phatAm, ?int $troiChay, array $tu, ?int $audioMs, ?int $azureMs): array
    {
        $cacY = DeNoi::cacY($de);

        try {
            $kq = HoiAi::hoiKem($user, self::LOAI_AI, [
                'level' => BaiDoc::cap($de->level) ?? TrinhDoAi::cua($user),
                'task' => (string) $de->prompt,
                'points' => $cacY === [] ? '(không có)' : implode('; ', $cacY),
                'text' => $chep,
            ], 'đề nói #'.$de->id, 'speaking_task', (int) $de->id);
        } catch (TuChoiAi $e) {
            self::ghiDong($user, $de, $nha, 'error', ['audio_ms' => $audioMs, 'azure_ms' => $azureMs]);

            throw $e;
        }

        $d = $kq['data'];
        /** @var array{score: int, comment: string} $tuVung */
        $tuVung = $d['vocab'];
        /** @var array{score: int, comment: string} $nguPhap */
        $nguPhap = $d['grammar'];
        $diemTu = $tuVung['score'] * 10;
        $diemNp = $nguPhap['score'] * 10;
        $co = array_values(array_filter([$phatAm, $troiChay, $diemTu, $diemNp], fn ($v) => $v !== null));
        $tong = (int) round(array_sum($co) / count($co));
        $ketQua = [
            'vocab_comment' => $tuVung['comment'], 'grammar_comment' => $nguPhap['comment'], 'content' => $d['content'],
            'errors' => $d['errors'], 'corrected' => $d['corrected'], 'versions' => $d['versions'], 'tips' => $d['tips'], 'words' => $tu,
        ];

        $id = DB::transaction(function () use ($user, $de, $nha, $chep, $tong, $phatAm, $troiChay, $diemTu, $diemNp, $ketQua, $audioMs, $azureMs, $kq): int {
            $lan = (int) DeNoi::cacLuot((int) $user->id, (int) $de->id)->max('attempt');
            $lan = max($lan, (int) DB::table('speaking_attempts')->where('user_id', $user->id)->where('task_id', $de->id)->max('attempt'));
            $id = self::ghiDong($user, $de, $nha, 'ok', [
                'attempt' => $lan + 1, 'transcript' => $chep, 'overall_score' => $tong, 'pron_score' => $phatAm, 'fluency_score' => $troiChay,
                'vocab_score' => $diemTu, 'grammar_score' => $diemNp, 'result' => json_encode($ketQua, JSON_UNESCAPED_UNICODE),
                'audio_ms' => $audioMs, 'azure_ms' => $azureMs, 'ai_request_id' => $kq['request_id'],
            ]);
            $giu = DeNoi::cacLuot((int) $user->id, (int) $de->id)->limit(DeNoi::LAN_GIU)->pluck('id')->all();
            // Không xoá dòng: azure_ms còn dùng để tính giây Azure của tháng
            DeNoi::cacLuot((int) $user->id, (int) $de->id)->whereNotIn('id', $giu)->update(['status' => 'old', 'transcript' => null, 'result' => null]);

            return $id;
        });

        /** @var stdClass $dong */
        $dong = DB::table('speaking_attempts')->where('id', $id)->first();

        return ['luot' => self::luotNoi($dong), 'meta' => $kq['meta']];
    }

    /** @param array<string, mixed> $them */
    private static function ghiDong(User $user, stdClass $de, string $nha, string $trangThai, array $them): int
    {
        return (int) DB::table('speaking_attempts')->insertGetId([
            'user_id' => $user->id, 'task_id' => $de->id, 'provider' => $nha, 'status' => $trangThai, 'created_at' => now()->getTimestamp(), ...$them,
        ]);
    }

    /** Nhật ký lượt gọi Azure (loại pron), như ChamPhatAm; không bao giờ ghi lời chép. */
    private static function ghiNhatKyPron(User $user, stdClass $de, string $trangThai, int $ms): void
    {
        DB::table('ai_requests')->insert([
            'user_id' => $user->id, 'kind' => 'pron', 'provider' => 'azure_speech', 'context_type' => 'speaking_task',
            'context_id' => $de->id, 'input_excerpt' => 'đề nói #'.$de->id, 'cache_hit' => 0, 'status' => $trangThai,
            'latency_ms' => $ms > 0 ? $ms : null, 'created_at' => now()->getTimestamp(),
        ]);
    }

    /** Một lượt cho API; đặt lại thứ tự khoá (MySQL xếp lại khoá của cột JSON). @return array<string, mixed> */
    public static function luotNoi(stdClass $dong): array
    {
        /** @var array<string, mixed> $kq */
        $kq = json_decode((string) $dong->result, true) ?: [];
        $ds = fn (string $k) => is_array($kq[$k] ?? null) ? $kq[$k] : [];
        $diem = fn (mixed $v) => $v !== null ? (int) $v : null;
        $cach = fn (string $k) => ['de' => (string) ($ds('versions')[$k]['de'] ?? ''), 'vi' => (string) ($ds('versions')[$k]['vi'] ?? '')];

        return [
            'id' => (int) $dong->id, 'attempt' => (int) $dong->attempt, 'created_at' => (int) $dong->created_at, 'provider' => (string) $dong->provider,
            'transcript' => (string) $dong->transcript,
            'scores' => [
                'overall' => $diem($dong->overall_score), 'pron' => $diem($dong->pron_score), 'fluency' => $diem($dong->fluency_score),
                'vocab' => $diem($dong->vocab_score), 'grammar' => $diem($dong->grammar_score),
            ],
            'words' => array_map(fn (array $t) => ['word' => (string) ($t['word'] ?? ''), 'score' => isset($t['score']) ? (int) $t['score'] : null,
                'error' => (string) ($t['error'] ?? 'none')], $ds('words')),
            'vocab_comment' => (string) ($kq['vocab_comment'] ?? ''), 'grammar_comment' => (string) ($kq['grammar_comment'] ?? ''),
            'content' => (string) ($kq['content'] ?? ''),
            'errors' => array_map(fn (array $l) => ['wrong' => (string) ($l['wrong'] ?? ''), 'right' => (string) ($l['right'] ?? ''), 'why' => (string) ($l['why'] ?? '')],
                $ds('errors')),
            'corrected' => (string) ($kq['corrected'] ?? ''),
            'versions' => ['simple' => $cach('simple'), 'neutral' => $cach('neutral'), 'advanced' => $cach('advanced')],
            'tips' => array_values(array_map('strval', $ds('tips'))),
            // Đức–Anh đợt 6: lượt nói dài (chép lời, chấm theo bảng tiêu chí)
            ...(($kq['kind'] ?? null) === 'long' ? [
                'kind' => 'long', 'summary' => (string) ($kq['summary'] ?? ''), 'cut' => ($kq['cut'] ?? false) === true,
                'seconds' => $dong->audio_ms !== null ? (int) round((int) $dong->audio_ms / 1000) : null, 'word_count' => (int) ($kq['words_count'] ?? 0),
                'criteria' => array_map(fn (array $c) => ['code' => (string) ($c['code'] ?? ''), 'name' => (string) ($c['name'] ?? ''), 'max' => (int) ($c['max'] ?? 0),
                    'score' => (int) ($c['score'] ?? 0), 'comment' => (string) ($c['comment'] ?? '')], $ds('criteria')),
            ] : []),
        ];
    }
}
