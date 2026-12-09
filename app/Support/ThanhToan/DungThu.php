<?php

namespace App\Support\ThanhToan;

use App\Models\Subscription;
use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\Goi\Goi;
use App\Support\QuanTri\MoDuChucNang;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Dùng thử Premium (G4 tuần 4): mỗi tài khoản một lần, chỉ người chưa từng có gói bậc 2; số ngày lấy từ gói đang bán đầu tiên có
 * trial_days. Bật ở trang Thanh toán (billing.trial). Cấp ngay, không qua đơn.
 */
final class DungThu
{
    public static function goi(): ?stdClass
    {
        return Goi::dangBan()->first(fn (stdClass $g) => (int) $g->trial_days > 0);
    }

    public static function duoc(User $u): bool
    {
        if (! CaiDatThanhToan::tatCa()['trial'] || ! DonHang::choMua($u) || MoDuChucNang::bat() || self::goi() === null) {
            return false;
        }

        return ! self::tungCoGoi($u);
    }

    /** @throws TuChoiAi */
    public static function batDau(User $u): Subscription
    {
        return DB::transaction(function () use ($u): Subscription {
            DB::table('users')->where('id', $u->id)->lockForUpdate()->value('id');

            if (! self::duoc($u)) {
                throw DonHang::choMua($u) ? new TuChoiAi('da_dung_thu', 409) : new TuChoiAi('chua_ban', 403);
            }

            /** @var stdClass $g */
            $g = self::goi();
            $bay = now()->getTimestamp();
            $s = new Subscription;
            $s->forceFill([
                'user_id' => $u->id, 'plan_id' => (int) DB::table('plans')->where('code', $g->code)->value('id'), 'status' => 'trialing', 'source' => 'trial',
                'starts_at' => $bay, 'ends_at' => $bay + (int) $g->trial_days * 86400, 'reminded_stage' => 1,
            ])->save();

            return $s;
        });
    }

    private static function tungCoGoi(User $u): bool
    {
        return DB::table('subscriptions')->join('plans', 'plans.id', '=', 'subscriptions.plan_id')
            ->where('subscriptions.user_id', $u->id)->where('plans.tier', '>=', 2)->exists();
    }
}
