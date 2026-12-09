<?php

namespace App\Support\ThanhToan;

use App\Models\Order;
use App\Models\Payment;
use App\Notifications\DonDaThanhToan;
use App\Support\NhatKy;
use Throwable;

/**
 * Luật khớp một khoản tiền vào đơn và việc ghi nhận đơn đã trả (G4 tuần 4, tách từ SePay::xuLy để khớp tay dùng chung).
 */
final class KhopDon
{
    /**
     * Lý do không khớp, null là khớp. Thứ tự: khong_ma, khong_thay_don, don_<status>, qua_han, thieu_tien.
     * $boQuaHan, $nhanThieu chỉ dùng cho khớp tay của nhân viên.
     */
    public static function lyDo(?string $ma, ?Order $don, int $tien, int $bay, bool $boQuaHan = false, bool $nhanThieu = false): ?string
    {
        return match (true) {
            $ma === null => 'khong_ma',
            $don === null => 'khong_thay_don',
            ! in_array($don->status, ['pending', 'expired'], true) => 'don_'.$don->status,
            ! $boQuaHan && $don->status === 'expired' && ($don->expires_at ?? 0) < $bay - DonHang::NHAN_TRE_NGAY * 86400 => 'qua_han',
            ! $nhanThieu && $tien < $don->total => 'thieu_tien',
            default => null,
        };
    }

    /** Đơn thành paid, ghi phần thừa hoặc thiếu, mở gói, đếm lượt mã giảm giá. Gọi trong giao dịch database. */
    public static function ghiNhan(Order $don, Payment $p): void
    {
        $meta = $don->meta ?? [];

        if ($p->amount > $don->total) {
            $meta['overpaid'] = $p->amount - $don->total;
        } elseif ($p->amount < $don->total) {
            $meta['underpaid'] = $don->total - $p->amount;
        }

        $don->forceFill(['status' => 'paid', 'paid_at' => $p->paid_at ?? now()->getTimestamp(), 'meta' => $meta === [] ? null : $meta])->save();
        KichHoat::tuDon($don);
        MaGiamGia::ghiDung($don);
        NhatKy::ghi('order.paid', $don, [], ['code' => $don->code, 'amount' => $p->amount]);
    }

    /** Thư xác nhận, gọi sau giao dịch database; gửi hỏng chỉ báo lỗi, không làm hỏng việc đã lưu. */
    public static function baoThu(Order $don): void
    {
        if ($don->nguoi === null) {
            return;
        }

        try {
            $don->nguoi->notify(new DonDaThanhToan($don));
        } catch (Throwable $loi) {
            report($loi);
        }
    }
}
