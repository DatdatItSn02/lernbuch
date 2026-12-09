<?php

namespace App\Support\ThanhToan;

use App\Models\Order;
use App\Models\Payment;
use App\Models\Subscription;
use App\Support\Goi\CapGoi;
use App\Support\NhatKy;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Ghi hoàn tiền một đơn (G4 tuần 4). Hệ thống chỉ ghi lại; nhân viên tự chuyển tiền cho khách ở app ngân hàng. Hoàn hết thì phải
 * thu hồi gói của đơn. Hạn của các đơn mua sau (đã cộng dồn) không tính lại.
 */
final class HoanTien
{
    public const LY_DO_TOI_DA = 500;

    /** Tiền của đơn còn hoàn được: tiền vào đã khớp đơn trừ các khoản đã hoàn. */
    public static function conLai(Order $d): int
    {
        $vao = (int) Payment::query()->where('order_id', $d->id)->whereIn('status', ['succeeded', 'refunded'])->sum('amount');
        $ra = (int) DB::table('refunds')->where('order_id', $d->id)->where('status', 'done')->sum('amount');

        return max(0, $vao - $ra);
    }

    public static function ghi(Order $d, int $soTien, string $lyDo, bool $thuHoiGoi, int $nhanVien): void
    {
        $lyDo = trim($lyDo);

        if ($lyDo === '' || mb_strlen($lyDo) > self::LY_DO_TOI_DA) {
            throw ValidationException::withMessages(['ly_do' => 'Cần lý do (tối đa '.self::LY_DO_TOI_DA.' ký tự).']);
        }

        DB::transaction(function () use ($d, $soTien, $lyDo, $thuHoiGoi, $nhanVien): void {
            $d = Order::query()->lockForUpdate()->findOrFail($d->id);

            if (! in_array($d->status, ['paid', 'partially_refunded'], true)) {
                throw ValidationException::withMessages(['so_tien' => 'Chỉ hoàn được đơn đã thanh toán.']);
            }

            $con = self::conLai($d);

            if ($soTien < 1 || $soTien > $con) {
                throw ValidationException::withMessages(['so_tien' => 'Số tiền từ 1 đến '.KhopTay::tien($con).'.']);
            }

            $sau = $con - $soTien;

            if ($sau === 0 && ! $thuHoiGoi) {
                throw ValidationException::withMessages(['thu_hoi' => 'Hoàn hết tiền thì phải thu hồi gói của đơn.']);
            }

            $bay = now()->getTimestamp();
            DB::table('refunds')->insert([
                'order_id' => $d->id, 'payment_id' => Payment::query()->where('order_id', $d->id)->where('status', 'succeeded')->orderByDesc('id')->value('id'),
                'amount' => $soTien, 'reason' => $lyDo, 'status' => 'done', 'processed_at' => $bay, 'created_at' => $bay, 'created_by' => $nhanVien,
                'updated_at' => $bay, 'updated_by' => $nhanVien,
            ]);

            $truoc = $d->status;
            $moi = match (true) {
                $sau === 0 => 'refunded',
                $sau < $d->total => 'partially_refunded',
                default => $truoc,
            };
            $d->forceFill(['status' => $moi, 'updated_by' => $nhanVien])->save();

            if ($sau === 0) {
                Payment::query()->where('order_id', $d->id)->where('status', 'succeeded')->update(['status' => 'refunded', 'updated_at' => $bay]);
            }

            if ($thuHoiGoi) {
                $s = Subscription::query()->where('order_id', $d->id)->first();

                if ($s !== null && $s->dangChay()) {
                    CapGoi::thuHoi($s, 'Hoàn tiền đơn '.$d->code, $nhanVien);
                }
            }

            NhatKy::ghi('order.refund', $d, ['status' => $truoc], ['status' => $moi, 'amount' => $soTien, 'reason' => $lyDo, 'revoke' => $thuHoiGoi]);
        });
    }
}
