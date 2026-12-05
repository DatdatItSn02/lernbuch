<?php

namespace App\Support\Hoc;

use App\Models\User;
use App\Support\Ai\TrangThaiAi;
use App\Support\De\DeLuyen;
use App\Support\Nghe\BaiNghe;
use Illuminate\Support\Facades\DB;

/**
 * Gợi ý kỹ năng nên luyện ở Hôm nay (G5 tuần 8), tính từ 7 ngày gần nhất. Chỉ xét kỹ năng mà thư viện có nội dung; Viết, Nói
 * chỉ xét khi tài khoản dùng được AI. Kỹ năng chưa luyện được ưu tiên (theo thứ tự nghe, đọc, viết, nói), rồi kỹ năng có điểm
 * trung bình thấp nhất dưới 70. Không có gì để gợi ý thì null.
 */
final class KyNangYeu
{
    public const NGAY = 7;

    public const NGUONG = 70;

    public const DUONG = ['listen' => '/nghe', 'read' => '/doc', 'write' => '/viet', 'speak' => '/noi'];

    /** Trạng thái AI coi như dùng được (vẫn có thể cần ngày sinh hay đồng ý trước khi gửi). */
    private const AI_DUNG_DUOC = ['ready', 'need_consent', 'need_birth_date'];

    /** Tài khoản dùng được AI (để hiện bài Viết, Nói). */
    public static function coAi(User $user): bool
    {
        return in_array(TrangThaiAi::choToi($user)['state'], self::AI_DUNG_DUOC, true);
    }

    /** @return array{skill: string, reason: string, score: int|null, to: string}|null */
    public static function cua(User $user): ?array
    {
        $tu = now()->getTimestamp() - self::NGAY * 86400;
        $coAi = self::coAi($user);
        $soLieu = [];

        foreach (array_keys(self::DUONG) as $k) {
            if (($k === 'write' || $k === 'speak') && ! $coAi) {
                continue;
            }

            $coNoiDung = $k === 'listen' ? BaiNghe::thuVien()->exists() : DeLuyen::noiDung($k)->exists();

            if ($coNoiDung) {
                $soLieu[$k] = self::soLieu($user, $k, $tu);
            }
        }

        foreach ($soLieu as $k => $s) {
            if ($s['n'] === 0) {
                return ['skill' => $k, 'reason' => 'none', 'score' => null, 'to' => self::DUONG[$k]];
            }
        }

        $thap = null;

        foreach ($soLieu as $k => $s) {
            if ($s['tb'] !== null && $s['tb'] < self::NGUONG && ($thap === null || $s['tb'] < $soLieu[$thap]['tb'])) {
                $thap = $k;
            }
        }

        return $thap !== null ? ['skill' => $thap, 'reason' => 'low', 'score' => (int) round($soLieu[$thap]['tb']), 'to' => self::DUONG[$thap]] : null;
    }

    /** @return array{n: int, tb: float|null} */
    private static function soLieu(User $user, string $k, int $tu): array
    {
        $dong = match ($k) {
            'listen' => DB::table('listening_progress')->where('user_id', $user->id)->where('updated_at', '>=', $tu)
                ->selectRaw('COUNT(*) AS n, AVG(score) AS tb')->first(),
            'read' => DB::table('reading_progress')->where('user_id', $user->id)
                ->where(fn ($q) => $q->where('read_at', '>=', $tu)->orWhere('quiz_at', '>=', $tu))
                ->selectRaw('COUNT(*) AS n, AVG(CASE WHEN quiz_at >= ? AND quiz_total > 0 THEN quiz_correct * 100.0 / quiz_total END) AS tb', [$tu])->first(),
            'write' => DB::table('writing_submissions')->where('user_id', $user->id)->where('kind', 'exam_writing')->where('created_at', '>=', $tu)
                ->selectRaw('COUNT(*) AS n, AVG(CASE WHEN score_max > 0 THEN score * 100.0 / score_max END) AS tb')->first(),
            default => DB::table('speaking_attempts')->where('user_id', $user->id)->whereIn('status', ['ok', 'old'])->where('created_at', '>=', $tu)
                ->selectRaw('COUNT(*) AS n, AVG(overall_score) AS tb')->first(),
        };

        return ['n' => (int) ($dong->n ?? 0), 'tb' => isset($dong->tb) ? (float) $dong->tb : null];
    }
}
