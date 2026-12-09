<?php

namespace App\Support\ThanhToan;

use App\Models\Order;
use App\Models\Plan;
use App\Models\Subscription;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Mở gói cho một đơn đã thanh toán (G4 tuần 3, docs/viec-g4-tuan-3.md 1.5). Như CapGoi::cap: bắt đầu ngay, hạn cộng dồn sau hạn
 * xa nhất của gói bậc 2 đang chạy. Gọi trong giao dịch database của webhook; một đơn chỉ có một dòng gói.
 */
final class KichHoat
{
    public static function tuDon(Order $d): Subscription
    {
        $cu = Subscription::query()->where('order_id', $d->id)->first();

        if ($cu !== null) {
            return $cu;
        }

        $goi = Plan::withTrashed()->findOrFail($d->plan_id);
        $bay = now()->getTimestamp();
        $hanXa = DB::table('subscriptions')->join('plans', 'plans.id', '=', 'subscriptions.plan_id')->where('subscriptions.user_id', $d->user_id)
            ->where('plans.tier', '>=', 2)->whereIn('subscriptions.status', Subscription::DANG_CHAY)->where('subscriptions.starts_at', '<=', $bay)
            ->where('subscriptions.ends_at', '>', $bay)->lockForUpdate()->max('subscriptions.ends_at');
        $tu = max($bay, (int) ($hanXa ?? $bay));

        $s = new Subscription;
        $s->forceFill([
            'user_id' => $d->user_id, 'plan_id' => $goi->id, 'status' => 'active', 'source' => 'order', 'order_id' => $d->id,
            'starts_at' => $bay, 'ends_at' => self::han($goi, $tu), 'created_by' => null,
        ])->save();

        return $s;
    }

    /** Hạn của gói tính từ $tu; trọn đời là null. */
    public static function han(Plan $goi, int $tu): ?int
    {
        $n = max(1, $goi->period_count);
        $goc = CarbonImmutable::createFromTimestampUTC($tu);

        return match ($goi->period_unit) {
            'lifetime' => null,
            'day' => $tu + $n * 86400,
            'year' => $goc->addYearsNoOverflow($n)->getTimestamp(),
            default => $goc->addMonthsNoOverflow($n)->getTimestamp(),
        };
    }
}
