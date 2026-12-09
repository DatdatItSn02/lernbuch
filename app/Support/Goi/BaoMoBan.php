<?php

namespace App\Support\Goi;

use App\Http\Middleware\KhachXemThu;
use App\Models\Plan;
use App\Models\User;
use App\Notifications\SapMoBan;
use App\Support\NhatKy;
use App\Support\QuanTri\MoDuChucNang;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Báo trước cho người beta và quà cảm ơn (cổng mở bán): nút trong trang Mở đủ chức năng, chỉ quản trị cao nhất bấm.
 * Thư báo trước gửi một lần cho mỗi ngày tắt; quà là gói Premium cấp tay, mỗi người một lần.
 */
final class BaoMoBan
{
    public const QUA = 'Quà cảm ơn người beta';

    public const QUA_TOI_DA = 365;

    /** Người học nhận thư: đang hoạt động, đã xác minh email, không phải nhân viên, không phải khách xem thử. @return Builder<User> */
    public static function nguoiNhan(): Builder
    {
        return User::query()->where('status', 'active')->where('is_staff', false)->whereNotNull('email_verified_at')
            ->where('email', '!=', KhachXemThu::EMAIL);
    }

    public static function demNhan(): int
    {
        return self::nguoiNhan()->count();
    }

    /** @return Builder<User> */
    private static function nguoiQua(int $bay): Builder
    {
        return self::nguoiNhan()->where('created_at', '<', $bay)
            ->whereNotExists(fn ($q) => $q->select(DB::raw(1))->from('subscriptions')->join('plans', 'plans.id', '=', 'subscriptions.plan_id')
                ->whereColumn('subscriptions.user_id', 'users.id')->where('plans.tier', '>=', 2)->whereIn('subscriptions.status', ['trialing', 'active'])
                ->where('subscriptions.starts_at', '<=', $bay)->where(fn ($w) => $w->whereNull('subscriptions.ends_at')->orWhere('subscriptions.ends_at', '>', $bay)))
            ->whereNotExists(fn ($q) => $q->select(DB::raw(1))->from('subscriptions')->whereColumn('subscriptions.user_id', 'users.id')->where('subscriptions.note', self::QUA));
    }

    public static function demQua(): int
    {
        return self::nguoiQua(now()->getTimestamp())->count();
    }

    /** Xếp thư báo trước vào hàng đợi cho mọi người nhận; trả số người. */
    public static function gui(User $nguoiSua): int
    {
        MoDuChucNang::chiCaoNhat($nguoiSua);
        $ngay = MoDuChucNang::ngayTat();

        if ($ngay === null) {
            throw ValidationException::withMessages(['bao' => 'Chưa đặt ngày dự định tắt.']);
        }

        if (MoDuChucNang::daBao() !== null) {
            throw ValidationException::withMessages(['bao' => 'Đã gửi thư báo trước cho ngày tắt này. Đổi ngày tắt thì gửi lại được.']);
        }

        $so = 0;
        self::nguoiNhan()->orderBy('id')->chunkById(200, function ($ds) use ($ngay, &$so): void {
            foreach ($ds as $u) {
                if ($u instanceof User) {
                    $u->notify(new SapMoBan($ngay));
                    $so++;
                }
            }
        });
        MoDuChucNang::ghiDaBao($nguoiSua->id);
        NhatKy::ghi('plans.notice', null, [], ['close_at' => $ngay, 'nguoi' => $so]);

        return $so;
    }

    /** Tặng gói Premium $soNgay ngày cho người beta chưa có gói; bấm lại không tặng lần hai. Trả số người. */
    public static function tangQua(int $soNgay, User $nguoiSua): int
    {
        MoDuChucNang::chiCaoNhat($nguoiSua);

        if ($soNgay < 1 || $soNgay > self::QUA_TOI_DA) {
            throw ValidationException::withMessages(['so_ngay' => 'Số ngày từ 1 đến '.self::QUA_TOI_DA.'.']);
        }

        $ma = (string) (Goi::dangBan()->first()->code ?? 'premium_1m');
        $goi = Plan::query()->where('code', $ma)->first() ?? Plan::query()->where('code', 'premium_1m')->firstOrFail();
        $bay = now()->getTimestamp();
        $so = 0;

        foreach (self::nguoiQua($bay)->orderBy('id')->pluck('id') as $id) {
            $u = User::query()->find($id);

            if ($u !== null) {
                CapGoi::cap($u, $goi->id, $soNgay, self::QUA, $nguoiSua->id);
                $so++;
            }
        }

        NhatKy::ghi('plans.gift', null, [], ['ngay' => $soNgay, 'goi' => $goi->code, 'nguoi' => $so]);

        return $so;
    }
}
