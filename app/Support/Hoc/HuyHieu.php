<?php

namespace App\Support\Hoc;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Huy hiệu (G3 tuần 7): bảng achievements (luật JSON {"type", "value"}), user_achievements. Đạt thì nhận một lần và được
 * thưởng coins_reward xu (sổ xu: reason achievement). Công tắc config('hoc.huy_hieu'); khách xem thử không nhận.
 */
final class HuyHieu
{
    /** Loại luật được hiểu. */
    public const LOAI = ['sessions', 'streak', 'mastered', 'seen', 'goal_days', 'exercises'];

    /**
     * Xét và trao huy hiệu mới đạt.
     *
     * @return list<array{code: string, coins: int}>
     */
    public static function xet(User $user): array
    {
        if (! config('hoc.huy_hieu') || KhachXemThu::hanChe($user)) {
            return [];
        }

        $daCo = DB::table('user_achievements')->where('user_id', $user->id)->pluck('achievement_id')->map(fn ($v) => (int) $v)->all();
        $chua = self::cacHuyHieu()->whereNotIn('id', $daCo)->get();

        if ($chua->isEmpty()) {
            return [];
        }

        $giaTri = [];
        $ra = [];
        $bay = now()->getTimestamp();

        foreach ($chua as $h) {
            [$loai, $can] = self::luat($h->rule);

            if ($loai === null) {
                continue;
            }

            $giaTri[$loai] ??= self::giaTri($user, $loai);

            if ($giaTri[$loai] < $can) {
                continue;
            }

            $them = DB::table('user_achievements')->insertOrIgnore(['user_id' => $user->id, 'achievement_id' => (int) $h->id, 'earned_at' => $bay]);

            if ($them === 0) {
                continue;
            }

            $xu = (int) $h->coins_reward;

            if ($xu > 0) {
                DB::table('user_stats')->insertOrIgnore(['user_id' => $user->id, 'updated_at' => $bay]);
                $tong = DB::table('user_stats')->where('user_id', $user->id)->lockForUpdate()->first();
                $soDu = (int) $tong->coins_balance + $xu;
                DB::table('user_stats')->where('user_id', $user->id)->update([
                    'coins_total' => (int) $tong->coins_total + $xu, 'coins_balance' => $soDu, 'updated_at' => $bay,
                ]);
                DB::table('coin_transactions')->insert([
                    'user_id' => $user->id, 'amount' => $xu, 'reason' => 'achievement', 'ref_type' => 'achievement', 'ref_id' => (int) $h->id,
                    'balance_after' => $soDu, 'created_at' => $bay,
                ]);
            }

            $ra[] = ['code' => (string) $h->code, 'coins' => $xu];
        }

        return $ra;
    }

    /**
     * Mọi huy hiệu đang dùng, kèm tiến độ của người này (cho trang Thành tích).
     *
     * @return list<array{code: string, name: string, description: string|null, icon: string|null, coins: int, earned_at: int|null, have: int, need: int}>
     */
    public static function danhSach(User $user): array
    {
        $daCo = DB::table('user_achievements')->where('user_id', $user->id)->pluck('earned_at', 'achievement_id')->all();
        $giaTri = [];
        $ra = [];

        foreach (self::cacHuyHieu()->get() as $h) {
            [$loai, $can] = self::luat($h->rule);

            if ($loai === null) {
                continue;
            }

            $giaTri[$loai] ??= self::giaTri($user, $loai);
            $luc = $daCo[(int) $h->id] ?? null;
            $ra[] = [
                'code' => (string) $h->code,
                'name' => (string) $h->name_vi,
                'description' => $h->description_vi !== null ? (string) $h->description_vi : null,
                'icon' => $h->icon !== null ? (string) $h->icon : null,
                'coins' => (int) $h->coins_reward,
                'earned_at' => $luc !== null ? (int) $luc : null,
                'have' => $luc !== null ? $can : min($can, $giaTri[$loai]),
                'need' => $can,
            ];
        }

        return $ra;
    }

    /** Mã các huy hiệu nhận từ lúc $tu. @return list<string> */
    public static function nhanTu(User $user, int $tu): array
    {
        return DB::table('user_achievements as u')->join('achievements as a', 'a.id', '=', 'u.achievement_id')
            ->where('u.user_id', $user->id)->where('u.earned_at', '>=', $tu)->orderBy('a.sort')->orderBy('a.id')->pluck('a.code')->map(fn ($c) => (string) $c)->all();
    }

    private static function cacHuyHieu(): Builder
    {
        return DB::table('achievements')->where('is_active', 1)->whereNull('deleted_at')->orderBy('sort')->orderBy('id');
    }

    /** @return array{0: string|null, 1: int} loại luật và ngưỡng; luật lạ thì loại null */
    private static function luat(mixed $rule): array
    {
        $r = json_decode((string) $rule, true);
        $loai = is_array($r) ? ($r['type'] ?? null) : null;
        $can = is_array($r) ? ($r['value'] ?? null) : null;

        if (! in_array($loai, self::LOAI, true) || ! is_int($can) || $can < 1) {
            return [null, 0];
        }

        return [$loai, $can];
    }

    private static function giaTri(User $user, string $loai): int
    {
        $tong = fn (string $cot) => (int) DB::table('user_stats')->where('user_id', $user->id)->value($cot);

        return match ($loai) {
            'sessions' => DB::table('study_sessions')->where('user_id', $user->id)->whereRaw('done_new + done_review > 0')->count(),
            'streak' => $tong('streak_longest'),
            'mastered' => $tong('cards_mastered'),
            'seen' => $tong('cards_seen'),
            'goal_days' => DB::table('user_daily_stats')->where('user_id', $user->id)->where('goal_met', 1)->count(),
            'exercises' => (int) DB::table('exercise_runs')->where('user_id', $user->id)->sum('correct'),
            default => 0,
        };
    }
}
