<?php

namespace App\Support\Hoc;

use App\Models\User;
use Illuminate\Support\Facades\DB;

/** Trang Thành tích (G3 tuần 7): xu, chuỗi và đóng băng, huy hiệu kèm tiến độ, 10 dòng sổ xu gần nhất. */
final class ThanhTich
{
    public const SO_XU_GAN_DAY = 10;

    /** @return array<string, mixed> */
    public static function cua(User $user): array
    {
        // Người cũ nhận ngay huy hiệu đã đủ điều kiện
        HuyHieu::xet($user);
        $chuoi = Chuoi::dongBo($user);
        $tong = DB::table('user_stats')->where('user_id', $user->id)->first();

        return [
            'coins' => ['balance' => $tong !== null ? (int) $tong->coins_balance : 0, 'total' => $tong !== null ? (int) $tong->coins_total : 0],
            'streak' => [
                'current' => $chuoi['streak'],
                'longest' => $tong !== null ? (int) $tong->streak_longest : 0,
                'freezes' => $chuoi['freezes'],
                'freeze_max' => Chuoi::DONG_BANG_TOI_DA,
                'freeze_price' => Chuoi::GIA_DONG_BANG,
            ],
            'badges' => HuyHieu::danhSach($user),
            'coin_log' => DB::table('coin_transactions')->where('user_id', $user->id)->orderByDesc('created_at')->orderByDesc('id')
                ->limit(self::SO_XU_GAN_DAY)->get(['amount', 'reason', 'created_at'])
                ->map(fn ($r) => ['amount' => (int) $r->amount, 'reason' => (string) $r->reason, 'at' => (int) $r->created_at])->values()->all(),
        ];
    }
}
