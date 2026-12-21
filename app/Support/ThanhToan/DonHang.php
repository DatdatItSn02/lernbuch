<?php

namespace App\Support\ThanhToan;

use App\Http\Middleware\KhachXemThu;
use App\Models\Order;
use App\Models\Plan;
use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\Goi\Goi;
use Carbon\CarbonImmutable;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Đơn mua gói bằng chuyển khoản (G4 tuần 3): tạo đơn có mã riêng để ghi vào nội dung chuyển khoản, giữ 24 giờ, trả dữ liệu
 * cho màn Đơn (kèm thông tin chuyển khoản và mã QR khi còn chờ), đổi đơn quá hạn thành expired.
 */
final class DonHang
{
    public const GIU_GIO = 24;

    /** Tiền về cho đơn đã hết hạn giữ vẫn mở gói trong số ngày này (SePay::xuLy). */
    public const NHAN_TRE_NGAY = 7;

    public const DON_MOI_NGAY = 10;

    public const MAU_MA = '/LB\d{10}/i';

    public const MAU_ID = '[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{26}';

    /**
     * @return array{0: Order, 1: bool} đơn và "vừa tạo mới"
     *
     * @throws TuChoiAi
     */
    public static function tao(User $u, string $maGoi, ?string $maGiam = null): array
    {
        if (KhachXemThu::la($u)) {
            throw new TuChoiAi('khach_khong_mua', 403);
        }

        if ((bool) $u->is_staff) {
            throw new TuChoiAi('nhan_vien_khong_mua', 403);
        }

        if (! CaiDatThanhToan::choMua($u)) {
            throw new TuChoiAi('chua_ban', 403);
        }

        $ban = Goi::dangBan()->firstWhere('code', $maGoi);
        $goi = $ban === null ? null : Plan::query()->where('code', $maGoi)->first();

        if ($goi === null) {
            throw new TuChoiAi('goi_khong_ban', 422);
        }

        $bay = now()->getTimestamp();
        // G4 tuần 4: mã giảm giá (tuỳ chọn)
        $ma = null;
        $giam = 0;

        if ($maGiam !== null && trim($maGiam) !== '') {
            $ma = MaGiamGia::tim($maGiam) ?? throw new TuChoiAi('ma_khong_co', 422);
            $loi = MaGiamGia::kiem($ma, $u, $goi, $bay);

            if ($loi !== null) {
                throw new TuChoiAi($loi, 422);
            }

            $giam = MaGiamGia::giam($ma, $goi->price);
        }

        $maId = $ma?->id;
        $tong = $goi->price - $giam;

        return DB::transaction(function () use ($u, $goi, $bay, $maId, $giam, $tong): array {
            // Khoá dòng người mua để hai lần bấm cùng lúc không tạo hai đơn
            DB::table('users')->where('id', $u->id)->lockForUpdate()->value('id');

            $tronDoi = DB::table('subscriptions')->join('plans', 'plans.id', '=', 'subscriptions.plan_id')->where('subscriptions.user_id', $u->id)
                ->where('plans.tier', '>=', 2)->whereIn('subscriptions.status', ['trialing', 'active'])->where('subscriptions.starts_at', '<=', $bay)
                ->whereNull('subscriptions.ends_at')->exists();

            if ($tronDoi) {
                throw new TuChoiAi('da_tron_doi', 409);
            }

            $cu = Order::query()->where('user_id', $u->id)->where('plan_id', $goi->id)->where('status', Order::CHO)
                ->where('expires_at', '>', $bay)->where('subtotal', $goi->price)->where('total', $tong)
                ->where(fn ($q) => $maId === null ? $q->whereNull('coupon_id') : $q->where('coupon_id', $maId))->orderByDesc('id')->first();

            if ($cu !== null) {
                return [$cu, false];
            }

            if (Order::query()->where('user_id', $u->id)->where('created_at', '>', $bay - 86400)->count() >= self::DON_MOI_NGAY) {
                throw new TuChoiAi('qua_nhieu_don', 429);
            }

            $ngay = CarbonImmutable::createFromTimestamp($bay, 'Asia/Ho_Chi_Minh')->format('ymd');

            for ($lan = 1; ; $lan++) {
                try {
                    $d = new Order;
                    $d->forceFill([
                        'public_id' => (string) Str::ulid(), 'code' => 'LB'.$ngay.sprintf('%04d', random_int(0, 9999)), 'user_id' => $u->id,
                        'plan_id' => $goi->id, 'quantity' => 1, 'subtotal' => $goi->price, 'discount' => $giam, 'total' => $tong, 'coupon_id' => $maId,
                        'status' => Order::CHO, 'payment_method' => 'bank_qr', 'expires_at' => $bay + self::GIU_GIO * 3600,
                        'created_by' => $u->id, 'updated_by' => $u->id,
                    ])->save();

                    return [$d, true];
                } catch (QueryException $e) {
                    // Trùng mã đơn (uq_orders_code): thử mã khác, tối đa 5 lần
                    if ($lan >= 5 || ! str_contains($e->getMessage(), 'uq_orders_code')) {
                        throw $e;
                    }
                }
            }
        });
    }

    /** @return array<string, mixed> */
    public static function choApi(Order $d): array
    {
        $goi = $d->goi;
        $sub = DB::table('subscriptions')->where('order_id', $d->id)->orderBy('id')->first(['ends_at']);
        $cd = CaiDatThanhToan::tatCa();
        $coPay = $d->conCho() && CaiDatThanhToan::coTaiKhoan($cd);

        return [
            'id' => $d->public_id, 'code' => $d->code, 'status' => $d->status, 'total' => $d->total,
            'subtotal' => $d->subtotal, 'discount' => $d->discount, 'coupon' => $d->coupon_id !== null ? DB::table('coupons')->where('id', $d->coupon_id)->value('code') : null,
            'created_at' => $d->created_at, 'expires_at' => $d->expires_at, 'paid_at' => $d->paid_at,
            'plan' => ['code' => (string) $goi?->code, 'name' => (string) $goi?->name, 'period_unit' => (string) $goi?->period_unit, 'period_count' => (int) $goi?->period_count],
            'pay' => $coPay ? [
                'bank' => VietQr::NGAN_HANG[$cd['bank_bin']] ?? $cd['bank_bin'], 'account_number' => $cd['account_number'], 'account_name' => $cd['account_name'],
                'amount' => $d->total, 'memo' => $d->code, 'qr' => '/api/v1/don/'.$d->public_id.'/qr',
                'bank_logo' => VietQr::logo((string) $cd['bank_bin']),
            ] : null,
            'plan_ends_at' => $sub?->ends_at !== null ? (int) $sub->ends_at : null,
            'lifetime' => $sub !== null && $sub->ends_at === null,
            // Cổng mở bán: người bán in trên biên nhận
            'seller' => ($nb = CaiDatThanhToan::nguoiBan()) !== null ? ['name' => $nb['name'], 'address' => $nb['address'], 'tax_id' => $nb['tax_id']] : null,
        ];
    }

    /** Ảnh SVG mã QR của đơn còn chờ; null khi đơn không còn thông tin chuyển khoản. */
    public static function qr(Order $d): ?string
    {
        $cd = CaiDatThanhToan::tatCa();

        if (! $d->conCho() || ! CaiDatThanhToan::coTaiKhoan($cd) || $d->total <= 0) {
            return null;
        }

        return VietQr::svg(VietQr::noiDung($cd['bank_bin'], $cd['account_number'], $d->total, $d->code));
    }

    /** Đơn của chính người này theo public_id. */
    public static function cua(User $u, string $id): ?Order
    {
        return Order::query()->where('public_id', $id)->where('user_id', $u->id)->first();
    }

    /** Đơn còn chờ, chưa quá hạn, mới nhất của người này (màn Gói). @return array{id: string, code: string, total: int, expires_at: int|null}|null */
    public static function dangCho(User $u): ?array
    {
        $d = Order::query()->where('user_id', $u->id)->where('status', Order::CHO)->where('expires_at', '>', now()->getTimestamp())->orderByDesc('id')->first();

        return $d === null ? null : ['id' => $d->public_id, 'code' => $d->code, 'total' => $d->total, 'expires_at' => $d->expires_at];
    }

    /**
     * Tối đa 20 đơn mới nhất của người này cho màn Gói (G4 tuần 4); đơn chờ đã quá hạn giữ ghi là expired.
     *
     * @return list<array{id: string, code: string, status: string, total: int, created_at: int|null, paid_at: int|null, plan_name: string}>
     */
    public static function cuaToi(User $u): array
    {
        if (KhachXemThu::la($u)) {
            return [];
        }

        $bay = now()->getTimestamp();

        return Order::query()->with('goi')->where('user_id', $u->id)->orderByDesc('id')->limit(20)->get()
            ->map(fn (Order $d) => [
                'id' => $d->public_id, 'code' => $d->code, 'status' => $d->status === Order::CHO && ! $d->conCho($bay) ? 'expired' : $d->status,
                'total' => $d->total, 'created_at' => $d->created_at, 'paid_at' => $d->paid_at, 'plan_name' => (string) $d->goi?->name,
            ])->values()->all();
    }

    /** Người này thấy nút Mua (màn Gói). */
    public static function choMua(User $u): bool
    {
        return ! KhachXemThu::la($u) && ! (bool) $u->is_staff && CaiDatThanhToan::choMua($u);
    }

    /** Đơn chờ quá hạn giữ thành expired; trả số đơn đã đổi. */
    public static function hetHan(): int
    {
        $bay = now()->getTimestamp();

        return Order::query()->where('status', Order::CHO)->where('expires_at', '<=', $bay)->update(['status' => 'expired', 'updated_at' => $bay]);
    }

    /** Mã đơn trong một chuỗi (nội dung chuyển khoản), viết hoa; null khi không có. */
    public static function timMa(?string $chuoi): ?string
    {
        if ($chuoi === null || preg_match(self::MAU_MA, $chuoi, $m) !== 1) {
            return null;
        }

        return strtoupper($m[0]);
    }
}
