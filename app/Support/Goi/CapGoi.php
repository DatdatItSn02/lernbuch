<?php

namespace App\Support\Goi;

use App\Http\Middleware\KhachXemThu;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Support\NhatKy;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Cấp và thu hồi gói bằng tay (G4 tuần 1, trang một người học). Cấp: một dòng subscriptions active, nguồn admin, nối tiếp hạn xa
 * nhất của các gói Premium đang chạy; trọn đời thì không có hạn. Thu hồi: revoked, ghi lý do. Không cấp cho nhân viên, khách
 * xem thử. Nhật ký subscription.grant, subscription.revoke.
 */
final class CapGoi
{
    public const NGAY_TOI_DA = 3660;

    public const GHI_CHU_TOI_DA = 255;

    /** Gói cấp tay được: bậc 2, trừ chỗ học của trung tâm. @return array<int, string> id → tên */
    public static function cacGoi(): array
    {
        /** @var array<int, string> */
        return Plan::query()->where('tier', '>=', 2)->where('code', '!=', 'seat_12m')->orderBy('sort')->pluck('name', 'id')->all();
    }

    /** @throws ValidationException */
    public static function cap(User $nguoi, int $goiId, ?int $soNgay, string $ghiChu, int $nhanVien): Subscription
    {
        self::chanNguoi($nguoi);
        $goi = Plan::query()->whereKey($goiId)->first();
        $ghiChu = trim($ghiChu);

        if ($goi === null || ! array_key_exists($goi->id, self::cacGoi())) {
            throw ValidationException::withMessages(['goi' => 'Chỉ cấp tay được gói Premium (không gồm chỗ học của trung tâm).']);
        }

        $tronDoi = $goi->period_unit === 'lifetime';

        if (! $tronDoi && ($soNgay === null || $soNgay < 1 || $soNgay > self::NGAY_TOI_DA)) {
            throw ValidationException::withMessages(['so_ngay' => 'Số ngày từ 1 đến '.self::NGAY_TOI_DA.'.']);
        }

        if ($ghiChu === '' || mb_strlen($ghiChu) > self::GHI_CHU_TOI_DA) {
            throw ValidationException::withMessages(['ghi_chu' => 'Cần ghi chú (tối đa '.self::GHI_CHU_TOI_DA.' ký tự).']);
        }

        return DB::transaction(function () use ($nguoi, $goi, $soNgay, $ghiChu, $nhanVien, $tronDoi): Subscription {
            $bay = now()->getTimestamp();
            $hanXa = DB::table('subscriptions')->join('plans', 'plans.id', '=', 'subscriptions.plan_id')->where('subscriptions.user_id', $nguoi->id)
                ->where('plans.tier', '>=', 2)->whereIn('subscriptions.status', Subscription::DANG_CHAY)->where('subscriptions.starts_at', '<=', $bay)
                ->where('subscriptions.ends_at', '>', $bay)->lockForUpdate()->max('subscriptions.ends_at');
            $tu = max($bay, (int) ($hanXa ?? $bay));

            $s = new Subscription;
            $s->forceFill([
                'user_id' => $nguoi->id, 'plan_id' => $goi->id, 'status' => 'active', 'source' => 'admin', 'starts_at' => $bay,
                'ends_at' => $tronDoi ? null : $tu + (int) $soNgay * 86400, 'note' => $ghiChu, 'created_by' => $nhanVien, 'updated_by' => $nhanVien,
            ])->save();
            NhatKy::ghi('subscription.grant', $s, [], ['user_id' => $nguoi->id, 'plan' => $goi->code, 'ends_at' => $s->ends_at, 'note' => $ghiChu]);

            return $s;
        });
    }

    /** @throws ValidationException */
    public static function thuHoi(Subscription $s, string $lyDo, int $nhanVien): void
    {
        $lyDo = trim($lyDo);

        if ($lyDo === '' || mb_strlen($lyDo) > self::GHI_CHU_TOI_DA) {
            throw ValidationException::withMessages(['ly_do' => 'Cần lý do (tối đa '.self::GHI_CHU_TOI_DA.' ký tự).']);
        }

        if (! $s->dangChay()) {
            throw ValidationException::withMessages(['ly_do' => 'Gói này không còn chạy.']);
        }

        $nguoi = User::query()->whereKey($s->user_id)->first();

        if ($nguoi !== null) {
            self::chanNguoi($nguoi);
        }

        $truoc = $s->status;
        $s->forceFill([
            'status' => 'revoked', 'canceled_at' => now()->getTimestamp(), 'updated_by' => $nhanVien,
            'note' => mb_substr(trim(($s->note ?? '').' · Thu hồi: '.$lyDo, ' ·'), 0, self::GHI_CHU_TOI_DA),
        ])->save();
        NhatKy::ghi('subscription.revoke', $s, ['status' => $truoc], ['status' => 'revoked', 'ly_do' => $lyDo]);
    }

    /**
     * Các dòng gói của một người, mới nhất trước.
     *
     * @return \Illuminate\Support\Collection<int, Subscription>
     */
    public static function cua(User $nguoi): \Illuminate\Support\Collection
    {
        return Subscription::query()->with('goi')->where('user_id', $nguoi->id)->orderByDesc('id')->get()->toBase();
    }

    private static function chanNguoi(User $nguoi): void
    {
        if ((bool) $nguoi->is_staff || KhachXemThu::la($nguoi)) {
            throw ValidationException::withMessages(['goi' => 'Không cấp, thu hồi gói cho nhân viên hay khách xem thử.']);
        }
    }
}
