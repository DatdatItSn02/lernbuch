<?php

namespace App\Support\ThanhToan;

use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentEvent;
use App\Notifications\DonDaThanhToan;
use App\Support\NhatKy;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Webhook SePay (G4 tuần 3, docs/viec-g4-tuan-3.md 1.4): kiểm chữ ký HMAC-SHA256, ghi sự kiện chống trùng theo id giao dịch,
 * khớp mã đơn và số tiền, mở gói. Mỗi giao dịch tiền vào ghi đúng một dòng payments; tiền không khớp để khớp tay ở tuần 4.
 */
final class SePay
{
    public const LECH_GIAY = 300;

    public const THANH_CONG = '{"success": true}';

    public const HONG = '{"success": false}';

    /**
     * Xử lý một yêu cầu webhook; trả mã HTTP và thân.
     *
     * @return array{0: int, 1: string}
     */
    public static function nhan(string $thanTho, ?string $chuKy, ?string $thoiGian): array
    {
        $khoa = CaiDatThanhToan::khoa();

        if ($khoa['live'] === null && $khoa['test'] === null) {
            Log::error('Webhook SePay: chưa đặt khoá SEPAY_WEBHOOK_SECRET');

            return [503, self::HONG];
        }

        $loai = self::kyDung($thanTho, $chuKy, $thoiGian);

        if ($loai === null) {
            Log::warning('Webhook SePay: sai chữ ký hoặc thời gian');

            return [401, self::HONG];
        }

        $than = json_decode($thanTho, true);
        $hopKhuon = is_array($than) && ! array_is_list($than) && is_int($than['id'] ?? null) && $than['id'] >= 0
            && is_string($than['transferType'] ?? null) && is_int($than['transferAmount'] ?? null) && $than['transferAmount'] >= 0;

        if (! $hopKhuon || $than['id'] === 0) {
            self::ghiSuKien('sha256:'.hash('sha256', $thanTho), is_array($than) ? $than : ['raw' => mb_substr($thanTho, 0, 2000)], $hopKhuon ? 'ignored' : 'failed', $hopKhuon ? 'gui_thu' : 'sai_khuon');

            return [200, self::THANH_CONG];
        }

        $e = self::ghiSuKien((string) $than['id'], $than, 'received', null);

        if (in_array($e->status, ['processed', 'ignored'], true)) {
            return [200, self::THANH_CONG];
        }

        try {
            self::xuLy($e, $loai === 'test');
        } catch (Throwable $loi) {
            $e->forceFill(['status' => 'failed', 'error' => mb_substr($loi->getMessage(), 0, 500), 'processed_at' => now()->getTimestamp()])->save();
            report($loi);

            return [500, self::HONG];
        }

        return [200, self::THANH_CONG];
    }

    /** Khoá đã ký đúng: live, test hoặc null (sai chữ ký, thiếu đầu, lệch giờ quá 300 giây). */
    public static function kyDung(string $thanTho, ?string $chuKy, ?string $thoiGian): ?string
    {
        if ($chuKy === null || $thoiGian === null || preg_match('/^\d{1,12}$/', $thoiGian) !== 1) {
            return null;
        }

        if (abs(now()->getTimestamp() - (int) $thoiGian) > self::LECH_GIAY) {
            return null;
        }

        foreach (CaiDatThanhToan::khoa() as $loai => $khoa) {
            if ($khoa !== null && hash_equals('sha256='.hash_hmac('sha256', $thoiGian.'.'.$thanTho, $khoa), $chuKy)) {
                return $loai;
            }
        }

        return null;
    }

    /**
     * Khớp đơn, ghi giao dịch, mở gói, trong một giao dịch database. Ném lỗi thì mọi thứ lùi lại (sự kiện thành failed ở nhan()).
     */
    public static function xuLy(PaymentEvent $e, bool $laTest): void
    {
        $donXong = null;

        DB::transaction(function () use ($e, $laTest, &$donXong): void {
            $e = PaymentEvent::query()->lockForUpdate()->findOrFail($e->id);
            /** @var array<string, mixed> $t */
            $t = $e->payload;
            $cd = CaiDatThanhToan::tatCa();
            $xong = function (string $status, ?string $loi) use ($e): void {
                $e->forceFill(['status' => $status, 'error' => $loi, 'processed_at' => now()->getTimestamp()])->save();
            };

            if ($laTest && $cd['sales'] !== 'testers') {
                $xong('ignored', 'thu_ngoai_dien_tap');

                return;
            }

            if ($t['transferType'] !== 'in') {
                $xong('ignored', 'tien_ra');

                return;
            }

            if (CaiDatThanhToan::coTaiKhoan($cd)) {
                $chuan = fn (mixed $v) => strtoupper(str_replace(' ', '', is_scalar($v) ? (string) $v : ''));
                $cuaMinh = $chuan($cd['account_number']);

                if ($chuan($t['accountNumber'] ?? '') !== $cuaMinh && $chuan($t['subAccount'] ?? '') !== $cuaMinh) {
                    $xong('ignored', 'sai_tai_khoan');

                    return;
                }
            }

            if (Payment::query()->where('gateway', 'sepay')->where('gateway_txn_id', (string) $t['id'])->exists()) {
                $xong('processed', null);

                return;
            }

            $ma = DonHang::timMa(is_string($t['content'] ?? null) ? $t['content'] : null) ?? DonHang::timMa(is_string($t['code'] ?? null) ? $t['code'] : null);
            $don = $ma === null ? null : Order::query()->where('code', $ma)->lockForUpdate()->first();
            $tien = (int) $t['transferAmount'];
            $bay = now()->getTimestamp();

            $lyDo = match (true) {
                $ma === null => 'khong_ma',
                $don === null => 'khong_thay_don',
                ! in_array($don->status, ['pending', 'expired'], true) => 'don_'.$don->status,
                $don->status === 'expired' && ($don->expires_at ?? 0) < $bay - DonHang::NHAN_TRE_NGAY * 86400 => 'qua_han',
                $tien < $don->total => 'thieu_tien',
                default => null,
            };

            $p = new Payment;
            $p->forceFill([
                'order_id' => $lyDo === null ? $don?->id : null, 'gateway' => 'sepay', 'gateway_txn_id' => (string) $t['id'], 'amount' => $tien,
                'currency' => 'VND', 'status' => $lyDo === null ? 'succeeded' : 'unmatched',
                'transfer_content' => is_string($t['content'] ?? null) ? mb_substr($t['content'], 0, 255) : null,
                'payer_info' => array_filter([
                    'bank' => $t['gateway'] ?? null, 'reference' => $t['referenceCode'] ?? null, 'order_code' => $ma, 'reason' => $lyDo, 'test' => $laTest ? true : null,
                ], fn ($v) => $v !== null && $v !== ''),
                'raw' => $t, 'paid_at' => self::luc($t['transactionDate'] ?? null),
            ])->save();

            if ($lyDo === null && $don !== null) {
                $meta = $don->meta ?? [];

                if ($tien > $don->total) {
                    $meta['overpaid'] = $tien - $don->total;
                }

                $don->forceFill(['status' => 'paid', 'paid_at' => $p->paid_at, 'meta' => $meta === [] ? null : $meta])->save();
                KichHoat::tuDon($don);
                NhatKy::ghi('order.paid', $don, [], ['code' => $don->code, 'amount' => $tien]);
                $donXong = $don;
            }

            $xong('processed', null);
        });

        // Thư gửi sau khi tiền và gói đã lưu; gửi hỏng không làm webhook hỏng (SePay gửi lại sẽ không mở gói lần nữa)
        if ($donXong instanceof Order && $donXong->nguoi !== null) {
            try {
                $donXong->nguoi->notify(new DonDaThanhToan($donXong));
            } catch (Throwable $loi) {
                report($loi);
            }
        }
    }

    /** Ghi sự kiện; trùng khoá thì trả dòng cũ. @param array<mixed> $payload */
    private static function ghiSuKien(string $khoa, array $payload, string $status, ?string $loi): PaymentEvent
    {
        $cu = PaymentEvent::query()->where('gateway', 'sepay')->where('event_key', $khoa)->first();

        if ($cu !== null) {
            return $cu;
        }

        try {
            $e = new PaymentEvent;
            $e->forceFill([
                'gateway' => 'sepay', 'event_key' => $khoa, 'signature_ok' => true, 'payload' => $payload, 'status' => $status, 'error' => $loi,
                'received_at' => now()->getTimestamp(), 'processed_at' => $status === 'received' ? null : now()->getTimestamp(),
            ])->save();

            return $e;
        } catch (UniqueConstraintViolationException) {
            return PaymentEvent::query()->where('gateway', 'sepay')->where('event_key', $khoa)->firstOrFail();
        }
    }

    /** transactionDate của SePay (giờ Việt Nam) ra giây Unix; đọc hỏng thì bây giờ. */
    private static function luc(mixed $chuoi): int
    {
        if (is_string($chuoi)) {
            try {
                $d = CarbonImmutable::createFromFormat('Y-m-d H:i:s', $chuoi, 'Asia/Ho_Chi_Minh');

                if ($d !== null) {
                    return $d->getTimestamp();
                }
            } catch (Throwable) {
            }
        }

        return now()->getTimestamp();
    }
}
