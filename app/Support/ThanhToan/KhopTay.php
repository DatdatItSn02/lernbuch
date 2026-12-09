<?php

namespace App\Support\ThanhToan;

use App\Models\Order;
use App\Models\Payment;
use App\Support\NhatKy;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Việc tay của nhân viên với tiền vào (G4 tuần 4): khớp giao dịch chưa khớp vào đơn, ghi giao dịch không qua webhook, bỏ qua
 * khoản không phải tiền mua gói, huỷ đơn chờ. Mỗi việc trong một giao dịch database, ghi nhật ký; lỗi là ValidationException.
 */
final class KhopTay
{
    public const LY_DO = [
        'khong_ma' => 'Không có mã đơn',
        'khong_thay_don' => 'Không có đơn mang mã này',
        'qua_han' => 'Đơn hết hạn quá 7 ngày',
        'thieu_tien' => 'Trả thiếu',
        'don_paid' => 'Đơn đã thanh toán',
        'don_canceled' => 'Đơn đã huỷ',
        'don_refunded' => 'Đơn đã hoàn tiền',
        'don_partially_refunded' => 'Đơn đã hoàn một phần',
        'thieu_webhook' => 'SePay có, webhook chưa về',
    ];

    public static function khop(Payment $p, string $maDon, bool $nhanThieu, int $nhanVien): Order
    {
        $don = DB::transaction(function () use ($p, $maDon, $nhanThieu, $nhanVien): Order {
            $p = Payment::query()->lockForUpdate()->findOrFail($p->id);

            if ($p->status !== 'unmatched') {
                throw ValidationException::withMessages(['ma_don' => 'Giao dịch này đã khớp rồi.']);
            }

            $ma = strtoupper(trim($maDon));
            $don = Order::query()->where('code', $ma)->lockForUpdate()->first();
            $lyDo = KhopDon::lyDo($ma === '' ? null : $ma, $don, $p->amount, now()->getTimestamp(), boQuaHan: true, nhanThieu: $nhanThieu);

            if ($lyDo !== null || $don === null) {
                throw ValidationException::withMessages(['ma_don' => self::loi((string) $lyDo, $don, $p->amount)]);
            }

            $info = $p->payer_info ?? [];
            unset($info['reason'], $info['dismissed_at'], $info['dismissed_by']);
            $p->forceFill(['status' => 'succeeded', 'order_id' => $don->id, 'matched_by' => $nhanVien, 'payer_info' => $info])->save();
            KhopDon::ghiNhan($don, $p);
            NhatKy::ghi('payment.match', $p, ['status' => 'unmatched'], ['status' => 'succeeded', 'order' => $don->code]);

            return $don;
        });

        KhopDon::baoThu($don);

        return $don;
    }

    public static function ghiTay(Order $d, int $soTien, string $maThamChieu, string $ghiChu, bool $nhanThieu, int $nhanVien): Payment
    {
        $maThamChieu = trim($maThamChieu);

        if (preg_match('/^[A-Za-z0-9._-]{4,60}$/', $maThamChieu) !== 1) {
            throw ValidationException::withMessages(['ma_tham_chieu' => 'Mã tham chiếu 4 đến 60 chữ, số, dấu chấm, gạch.']);
        }

        if ($soTien < 1) {
            throw ValidationException::withMessages(['so_tien' => 'Số tiền phải lớn hơn 0.']);
        }

        $p = DB::transaction(function () use ($d, $soTien, $maThamChieu, $ghiChu, $nhanThieu, $nhanVien): Payment {
            $d = Order::query()->lockForUpdate()->findOrFail($d->id);

            if (! in_array($d->status, ['pending', 'expired'], true)) {
                throw ValidationException::withMessages(['so_tien' => 'Chỉ ghi được cho đơn đang chờ hoặc đã hết hạn giữ.']);
            }

            if (Payment::query()->where('gateway', 'manual')->where('gateway_txn_id', $maThamChieu)->exists()) {
                throw ValidationException::withMessages(['ma_tham_chieu' => 'Mã tham chiếu này đã ghi rồi.']);
            }

            if (! $nhanThieu && $soTien < $d->total) {
                throw ValidationException::withMessages(['so_tien' => 'Thiếu '.self::tien($d->total - $soTien).' so với đơn.']);
            }

            $p = new Payment;
            $p->forceFill([
                'order_id' => $d->id, 'gateway' => 'manual', 'gateway_txn_id' => $maThamChieu, 'amount' => $soTien, 'currency' => 'VND',
                'status' => 'succeeded', 'transfer_content' => mb_substr(trim($ghiChu), 0, 255) ?: null, 'payer_info' => ['reference' => $maThamChieu],
                'paid_at' => now()->getTimestamp(), 'matched_by' => $nhanVien,
            ])->save();
            KhopDon::ghiNhan($d, $p);
            NhatKy::ghi('payment.manual', $p, [], ['order' => $d->code, 'amount' => $soTien, 'reference' => $maThamChieu]);

            return $p;
        });

        KhopDon::baoThu($d->fresh() ?? $d);

        return $p;
    }

    public static function boQua(Payment $p, int $nhanVien, bool $bo = true): void
    {
        DB::transaction(function () use ($p, $nhanVien, $bo): void {
            $p = Payment::query()->lockForUpdate()->findOrFail($p->id);

            if ($p->status !== 'unmatched') {
                throw ValidationException::withMessages(['ma_don' => 'Chỉ bỏ qua được giao dịch chưa khớp.']);
            }

            $info = $p->payer_info ?? [];

            if ($bo) {
                $info['dismissed_at'] = now()->getTimestamp();
                $info['dismissed_by'] = $nhanVien;
            } else {
                unset($info['dismissed_at'], $info['dismissed_by']);
            }

            $p->forceFill(['payer_info' => $info])->save();
            NhatKy::ghi($bo ? 'payment.dismiss' : 'payment.undismiss', $p);
        });
    }

    public static function huyDon(Order $d, int $nhanVien): void
    {
        DB::transaction(function () use ($d, $nhanVien): void {
            $d = Order::query()->lockForUpdate()->findOrFail($d->id);

            if ($d->status !== Order::CHO) {
                throw ValidationException::withMessages(['don' => 'Chỉ huỷ được đơn đang chờ thanh toán.']);
            }

            $d->forceFill(['status' => 'canceled', 'updated_by' => $nhanVien])->save();
            NhatKy::ghi('order.cancel', $d, ['status' => Order::CHO], ['status' => 'canceled']);
        });
    }

    public static function daBoQua(Payment $p): bool
    {
        return isset(($p->payer_info ?? [])['dismissed_at']);
    }

    public static function tien(int $so): string
    {
        return number_format($so, 0, ',', '.').' đ';
    }

    private static function loi(string $lyDo, ?Order $don, int $tien): string
    {
        return match (true) {
            $lyDo === 'khong_ma' => 'Nhập mã đơn (dạng LB…).',
            $lyDo === 'khong_thay_don' => 'Không có đơn mang mã này.',
            $lyDo === 'thieu_tien' && $don !== null => 'Thiếu '.self::tien($don->total - $tien).' so với đơn. Bật "Chấp nhận dù thiếu tiền" nếu đồng ý.',
            str_starts_with($lyDo, 'don_') => 'Đơn này '.mb_strtolower(self::LY_DO[$lyDo] ?? $lyDo).'.',
            default => 'Không khớp được.',
        };
    }
}
