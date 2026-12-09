<?php

namespace App\Support\ThanhToan;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/** Báo cáo doanh thu theo tháng (giờ Việt Nam) và file CSV đơn đã trả (G4 tuần 4). */
final class DoanhThu
{
    public const MUI_GIO = 'Asia/Ho_Chi_Minh';

    public const COT = ['ma_don', 'ngay_tra', 'email', 'goi', 'gia_goi', 'giam', 'tong', 'tien_vao', 'da_hoan', 'ma_giam_gia', 'ma_tham_chieu'];

    /** Tháng YYYY-MM hợp lệ, sai khuôn thì tháng này. */
    public static function thangHopLe(?string $ym): string
    {
        return is_string($ym) && preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $ym) === 1 ? $ym : CarbonImmutable::now(self::MUI_GIO)->format('Y-m');
    }

    /** @return array{0: int, 1: int} giây đầu tháng, giây đầu tháng sau */
    public static function khoang(string $ym): array
    {
        $dau = CarbonImmutable::createFromFormat('Y-m-d H:i:s', self::thangHopLe($ym).'-01 00:00:00', self::MUI_GIO) ?? CarbonImmutable::now(self::MUI_GIO)->startOfMonth();

        return [$dau->getTimestamp(), $dau->addMonthNoOverflow()->getTimestamp()];
    }

    /**
     * @return array{thang: string, so_don: int, tien_vao: int, tien_hoan: int, thuan: int, theo_goi: list<array{goi: string, so_don: int, tien: int}>, chua_khop: int, tien_chua_khop: int}
     */
    public static function thang(?string $ym): array
    {
        $ym = self::thangHopLe($ym);
        [$tu, $den] = self::khoang($ym);
        $don = DB::table('orders')->join('plans', 'plans.id', '=', 'orders.plan_id')->whereNotNull('orders.paid_at')
            ->where('orders.paid_at', '>=', $tu)->where('orders.paid_at', '<', $den);
        $ids = (clone $don)->pluck('orders.id')->all();
        $vao = (int) DB::table('payments')->whereIn('order_id', $ids)->whereIn('status', ['succeeded', 'refunded'])->sum('amount');
        $hoan = (int) DB::table('refunds')->where('status', 'done')->where('processed_at', '>=', $tu)->where('processed_at', '<', $den)->sum('amount');
        $theoGoi = (clone $don)->groupBy('plans.id', 'plans.name')->orderBy('plans.id')
            ->selectRaw('plans.name as goi, COUNT(*) as so_don, SUM(orders.total) as tien')->get()
            ->map(fn ($r) => ['goi' => (string) $r->goi, 'so_don' => (int) $r->so_don, 'tien' => (int) $r->tien])->values()->all();
        $chua = DB::table('payments')->where('status', 'unmatched')->whereNull('order_id')
            ->where(fn ($q) => $q->whereNull('payer_info')->orWhereNull(DB::raw("JSON_EXTRACT(payer_info, '$.dismissed_at')")));

        return [
            'thang' => $ym, 'so_don' => count($ids), 'tien_vao' => $vao, 'tien_hoan' => $hoan, 'thuan' => $vao - $hoan, 'theo_goi' => $theoGoi,
            'chua_khop' => (clone $chua)->count(), 'tien_chua_khop' => (int) (clone $chua)->sum('amount'),
        ];
    }

    /** CSV các đơn đã trả trong tháng: UTF-8 có BOM, ô bắt đầu bằng = + - @ thì thêm dấu ' (chống công thức). */
    public static function csv(?string $ym): string
    {
        [$tu, $den] = self::khoang(self::thangHopLe($ym));
        $ra = "\u{FEFF}".implode(',', self::COT)."\r\n";
        $dong = DB::table('orders')->join('plans', 'plans.id', '=', 'orders.plan_id')->leftJoin('users', 'users.id', '=', 'orders.user_id')
            ->leftJoin('coupons', 'coupons.id', '=', 'orders.coupon_id')->whereNotNull('orders.paid_at')
            ->where('orders.paid_at', '>=', $tu)->where('orders.paid_at', '<', $den)->orderBy('orders.paid_at')
            ->get(['orders.id', 'orders.code', 'orders.paid_at', 'users.email', 'plans.name as goi', 'orders.subtotal', 'orders.discount', 'orders.total', 'coupons.code as ma']);

        foreach ($dong as $d) {
            $p = DB::table('payments')->where('order_id', $d->id)->whereIn('status', ['succeeded', 'refunded']);
            $o = [
                $d->code, CarbonImmutable::createFromTimestamp((int) $d->paid_at, self::MUI_GIO)->format('Y-m-d H:i'), (string) $d->email, $d->goi,
                $d->subtotal, $d->discount, $d->total, (int) (clone $p)->sum('amount'),
                (int) DB::table('refunds')->where('order_id', $d->id)->where('status', 'done')->sum('amount'), (string) $d->ma,
                implode(' ', (clone $p)->pluck('gateway_txn_id')->all()),
            ];
            $ra .= implode(',', array_map(self::o(...), $o))."\r\n";
        }

        return $ra;
    }

    public static function tenFile(?string $ym): string
    {
        return 'doanh-thu-'.self::thangHopLe($ym).'.csv';
    }

    private static function o(mixed $v): string
    {
        $chu = (string) $v;

        if ($chu !== '' && ! is_int($v) && in_array($chu[0], ['=', '+', '-', '@'], true)) {
            $chu = "'".$chu;
        }

        return preg_match('/[",\r\n]/', $chu) === 1 ? '"'.str_replace('"', '""', $chu).'"' : $chu;
    }
}
