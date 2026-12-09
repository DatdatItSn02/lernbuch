<?php

namespace App\Support\ThanhToan;

use App\Models\Coupon;
use App\Models\Order;
use App\Models\Plan;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/** Mã giảm giá khi mua gói (G4 tuần 4): tìm, kiểm, tính số giảm, đếm lượt khi đơn đã trả. */
final class MaGiamGia
{
    /** Đơn sau giảm không dưới số này (đồng). */
    public const TOI_THIEU = 10000;

    public const PHAN_TRAM_TOI_DA = 90;

    public const MAU = '/^[A-Z0-9]{3,40}$/';

    public static function chuan(string $ma): string
    {
        return strtoupper(preg_replace('/\s+/', '', $ma) ?? '');
    }

    /** Mã đang dùng được về hình thức; null khi sai khuôn, không có, đã xoá, đã tắt hay là kiểu days. */
    public static function tim(string $ma): ?Coupon
    {
        $ma = self::chuan($ma);

        if (preg_match(self::MAU, $ma) !== 1) {
            return null;
        }

        return Coupon::query()->where('code', $ma)->where('is_active', true)->whereIn('kind', ['percent', 'fixed'])->first();
    }

    /** Mã lỗi đầu tiên gặp, null là dùng được. */
    public static function kiem(Coupon $c, User $u, Plan $goi, int $bay): ?string
    {
        if (($c->starts_at !== null && $bay < $c->starts_at) || ($c->ends_at !== null && $bay > $c->ends_at)) {
            return 'ma_het_han';
        }

        if ($c->plan_ids !== null && $c->plan_ids !== [] && ! in_array($goi->id, array_map('intval', $c->plan_ids), true)) {
            return 'ma_khong_ap_goi';
        }

        $cuaNguoi = DB::table('coupon_redemptions')->where('coupon_id', $c->id)->where('user_id', $u->id)->count();

        if (($c->max_redemptions !== null && $c->redeemed_count >= $c->max_redemptions) || $cuaNguoi >= $c->per_user_limit) {
            return 'ma_het_luot';
        }

        if ($goi->price - self::giam($c, $goi->price) < self::TOI_THIEU) {
            return 'ma_qua_lon';
        }

        return null;
    }

    public static function giam(Coupon $c, int $gia): int
    {
        return $c->kind === 'percent' ? intdiv($gia * $c->value, 100) : min($c->value, $gia);
    }

    /** Đếm một lượt dùng khi đơn có mã đã trả; gọi lại cho cùng đơn không đếm thêm. Gọi trong giao dịch database. */
    public static function ghiDung(Order $d): void
    {
        if ($d->coupon_id === null || $d->user_id === null || DB::table('coupon_redemptions')->where('order_id', $d->id)->exists()) {
            return;
        }

        DB::table('coupon_redemptions')->insert(['coupon_id' => $d->coupon_id, 'user_id' => $d->user_id, 'order_id' => $d->id, 'created_at' => now()->getTimestamp()]);
        DB::table('coupons')->where('id', $d->coupon_id)->increment('redeemed_count');
    }

    /** Ô ngày YYYY-MM-DD (giờ Việt Nam) ra giây: đầu ngày, hoặc cuối ngày (23:59:59) nếu $cuoi; trống là null. */
    public static function ngayVao(mixed $ngay, bool $cuoi): ?int
    {
        if (! is_string($ngay) || trim($ngay) === '') {
            return null;
        }

        $ngay = trim($ngay);

        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $ngay) !== 1) {
            return null;
        }

        [$n, $t, $ng] = array_map('intval', explode('-', $ngay));

        if (! checkdate($t, $ng, $n)) {
            return null;
        }

        $d = CarbonImmutable::create($n, $t, $ng, 0, 0, 0, 'Asia/Ho_Chi_Minh');

        return $d === null ? null : ($cuoi ? $d->endOfDay()->getTimestamp() : $d->getTimestamp());
    }

    public static function ngayRa(mixed $giay): ?string
    {
        return is_numeric($giay) ? CarbonImmutable::createFromTimestamp((int) $giay, 'Asia/Ho_Chi_Minh')->format('Y-m-d') : null;
    }
}
