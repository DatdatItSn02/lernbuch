<?php

namespace App\Support\Noi;

use App\Models\User;
use App\Support\Ai\HoiAi;
use App\Support\Ai\TrinhDoAi;
use App\Support\Ai\TuChoiAi;
use App\Support\Doc\BaiDoc;
use App\Support\Nghe\BaiNghe;
use App\Support\PhatAm\CheDoPhatAm;
use App\Support\Viet\ChamBaiViet;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use stdClass;

/**
 * Bài nói dài (Đức–Anh đợt 6, docs/viec-de-en-dot-6.md quyết định 3 đến 7, mục 3.3): trình duyệt chép lời, máy chủ chỉ nhận
 * bản chép và số giây, không nhận âm thanh. AI chấm bằng loại write (khuôn trả lời của bài viết), mỗi tiêu chí 0 đến 10;
 * máy chủ quy ra điểm theo bảng tiêu chí (DiemNoiDai). Lượt ghi vào speaking_attempts như lượt nói ngắn.
 */
final class ChamNoiDai
{
    public const CHEP_TOI_DA = 20000;

    public const GIAY_TOI_DA = 10800;

    /** Câu mở đầu đề gửi AI: đây là bản chép lời nói, không chấm chính tả, phát âm. */
    public const DAU_DE = 'Mündliche Aufgabe. Der Text ist das automatisch erkannte Transkript einer gesprochenen Antwort: Rechtschreibung, '
        .'Groß- und Kleinschreibung und Zeichensetzung nicht bewerten, Aussprache nicht bewerten.';

    /**
     * Bảng tiêu chí của đề dài: [{code, name, max, desc}]; đề không có bảng thì rỗng.
     *
     * @return list<array{code: string, name: string, max: int, desc: string}>
     */
    public static function tieuChi(stdClass $de): array
    {
        $id = $de->rubric_id ?? null;
        $bang = $id === null ? null : DB::table('rubrics')->where('id', (int) $id)->where('skill', 'speak')->whereNull('deleted_at')->first(['criteria']);
        /** @var list<array<string, mixed>> $tc */
        $tc = $bang !== null ? (json_decode((string) $bang->criteria, true) ?: []) : [];

        return array_values(array_map(fn (array $c) => ['code' => (string) ($c['code'] ?? ''), 'name' => (string) ($c['name'] ?? ''),
            'max' => (int) ($c['max'] ?? 0), 'desc' => (string) ($c['desc'] ?? '')], $tc));
    }

    /** @return array{luot: array<string, mixed>, meta: array<string, mixed>} */
    public static function nop(User $user, stdClass $de, string $chep, int $giay): array
    {
        BaiNghe::chanKhach($user);
        ChamBaiNoi::kiemTruoc($user, null);
        $tieuChi = self::tieuChi($de);

        if ($tieuChi === []) {
            throw new TuChoiAi('ai_tra_loi_hong', 502);
        }

        [$chep, $cat] = DiemNoiDai::cat(BaiDoc::chuanThan($chep));
        $soTu = BaiDoc::soTu($chep);
        $toiThieu = max(DeNoi::TU_TOI_THIEU, (int) ($de->min_words ?? 0));

        if ($soTu < $toiThieu) {
            throw new TuChoiAi('noi_ngan', 422, ['n' => $toiThieu]);
        }

        $cacY = DeNoi::cacY($de);
        $kq = HoiAi::hoiKem($user, ChamBaiViet::LOAI_AI, [
            'level' => BaiDoc::cap($de->level) ?? TrinhDoAi::cua($user),
            'task' => self::DAU_DE.' Thema: '.$de->title.'. '.$de->prompt,
            'points' => $cacY === [] ? '(không có)' : implode('; ', $cacY),
            'criteria' => implode("\n", array_map(fn (array $c) => $c['code'].' | '.self::sach($c['name']).' | tối đa '.DiemNoiDai::AI_TOI_DA.' | '.self::sach($c['desc']), $tieuChi)),
            'text' => $chep,
        ], 'đề nói dài #'.$de->id, 'speaking_task', (int) $de->id);

        /** @var list<array{code: string, score: int, comment: string}> $aiCham */
        $aiCham = $kq['data']['criteria'];
        $theoMa = [];

        foreach ($aiCham as $c) {
            $theoMa[strtolower($c['code'])] ??= $c;
        }

        try {
            $tinh = DiemNoiDai::tinh($tieuChi, $theoMa);
        } catch (InvalidArgumentException) {
            throw new TuChoiAi('ai_tra_loi_hong', 502);
        }

        $diem = fn (string $ma) => isset($theoMa[$ma]) ? max(0, min(DiemNoiDai::AI_TOI_DA, (int) $theoMa[$ma]['score'])) * 10 : null;
        $ketQua = [
            'kind' => 'long', 'criteria' => $tinh['criteria'], 'summary' => $kq['data']['summary'], 'errors' => $kq['data']['errors'],
            'corrected' => $kq['data']['corrected'], 'tips' => $kq['data']['tips'], 'cut' => $cat, 'words' => [], 'words_count' => $soTu,
        ];

        $id = DB::transaction(function () use ($user, $de, $chep, $tinh, $diem, $ketQua, $giay, $kq): int {
            $lan = (int) DB::table('speaking_attempts')->where('user_id', $user->id)->where('task_id', $de->id)->max('attempt');
            $id = (int) DB::table('speaking_attempts')->insertGetId([
                'user_id' => $user->id, 'task_id' => $de->id, 'attempt' => $lan + 1, 'provider' => CheDoPhatAm::TRINH_DUYET, 'status' => 'ok',
                'transcript' => $chep, 'overall_score' => $tinh['total'], 'vocab_score' => $diem('vocabulary'), 'grammar_score' => $diem('grammar'),
                'result' => json_encode($ketQua, JSON_UNESCAPED_UNICODE), 'audio_ms' => $giay * 1000, 'ai_request_id' => $kq['request_id'],
                'created_at' => now()->getTimestamp(),
            ]);
            $giu = DeNoi::cacLuot((int) $user->id, (int) $de->id)->limit(DeNoi::LAN_GIU)->pluck('id')->all();
            DeNoi::cacLuot((int) $user->id, (int) $de->id)->whereNotIn('id', $giu)->update(['status' => 'old', 'transcript' => null, 'result' => null]);

            return $id;
        });

        /** @var stdClass $dong */
        $dong = DB::table('speaking_attempts')->where('id', $id)->first();

        return ['luot' => ChamBaiNoi::luotNoi($dong), 'meta' => $kq['meta']];
    }

    private static function sach(string $chu): string
    {
        return trim((string) preg_replace('/[|\r\n]+/', ' ', $chu));
    }
}
