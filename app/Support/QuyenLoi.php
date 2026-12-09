<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Quyền lợi dạng số theo gói (bảng plan_entitlements), vd ai_daily, pron_daily. Gói của một người là các gói đang chạy
 * (subscriptions trialing hoặc active, đã bắt đầu, chưa hết hạn); không có thì là gói free. Nhiều gói thì lấy số lớn nhất.
 * Ô plans.open_access bật thì lấy số lớn hơn giữa gói của mình và gói ở ô plans.open_access_plan. -1 là không giới hạn.
 */
final class QuyenLoi
{
    public const KHONG_GIOI_HAN = -1;

    public static function so(User $user, string $ma): int
    {
        $goi = self::cacGoi($user);
        $ds = [];

        foreach (DB::table('plan_entitlements')->whereIn('plan_id', $goi)->where('entitlement_code', $ma)->pluck('value') as $v) {
            $so = json_decode((string) $v, true);

            if (is_int($so)) {
                $ds[] = $so;
            }
        }

        if (in_array(self::KHONG_GIOI_HAN, $ds, true)) {
            return self::KHONG_GIOI_HAN;
        }

        return $ds === [] ? 0 : max(0, ...$ds);
    }

    /**
     * Mã các gói đang tính cho một người: gói đang chạy (không có thì free), thêm gói mở tạm khi công tắc bật.
     *
     * @return list<int>
     */
    public static function cacGoi(User $user): array
    {
        $bay = now()->getTimestamp();
        $goi = DB::table('subscriptions')->where('user_id', $user->id)->whereIn('status', ['trialing', 'active'])
            ->where('starts_at', '<=', $bay)
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', $bay))
            ->pluck('plan_id')->map(fn ($v) => (int) $v)->all();

        if ($goi === []) {
            $free = DB::table('plans')->where('code', 'free')->value('id');
            $goi = $free !== null ? [(int) $free] : [];
        }

        $moTam = self::goiMoTam();

        if ($moTam !== null) {
            $goi[] = $moTam;
        }

        return array_values(array_unique($goi));
    }

    /** Công tắc "mở đủ chức năng" đang bật và trỏ tới một gói có thật. */
    public static function moTam(): bool
    {
        return self::goiMoTam() !== null;
    }

    /** Mã gói mở tạm khi công tắc bật, null khi tắt hay gói không có. */
    public static function goiMoTam(): ?int
    {
        if (self::caiDat('plans.open_access') !== true) {
            return null;
        }

        $maGoi = self::caiDat('plans.open_access_plan');
        $id = is_string($maGoi) ? DB::table('plans')->where('code', $maGoi)->value('id') : null;

        return $id !== null ? (int) $id : null;
    }

    private static function caiDat(string $ten): mixed
    {
        return json_decode((string) DB::table('settings')->where('name', $ten)->value('value'), true);
    }
}
