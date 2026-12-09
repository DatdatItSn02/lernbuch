<?php

namespace App\Support\ThanhToan;

use App\Models\Order;
use App\Models\Payment;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Đối soát với SePay (cổng mở bán, lệnh app:doi-soat-sepay mỗi 30 phút): đọc giao dịch tiền vào 48 giờ qua bằng API, giao dịch
 * nào chưa có trong payments (webhook chưa về) thì thêm dòng chưa khớp lý do thieu_webhook. Chế độ "Tự nhận" khớp luôn khi đúng
 * mã đơn và đủ tiền. id của API là UUID, khác id số nguyên của webhook, nên nhận ra "đã có" bằng ba cách (daCo).
 */
final class DoiSoat
{
    public const GIO = 48;

    /** Bỏ qua giao dịch mới hơn chừng này phút: SePay còn đang gửi lại webhook. */
    public const CHO_PHUT = 40;

    public const TRANG_TOI_DA = 10;

    public const URL = 'https://userapi.sepay.vn/v2/transactions';

    public const LAN_CUOI = 'billing.reconcile_last';

    public const MUI_GIO = 'Asia/Ho_Chi_Minh';

    /** @return array{doc: int, da_co: int, thieu: int, nhan: int, loi: ?string} */
    public static function chay(bool $thu = false): array
    {
        $kq = ['doc' => 0, 'da_co' => 0, 'thieu' => 0, 'nhan' => 0, 'loi' => null];
        $cd = CaiDatThanhToan::tatCa();
        $token = CaiDatThanhToan::tokenApi();

        if ($cd['reconcile'] === 'off' || $token === null) {
            $kq['loi'] = $token === null ? 'chưa có token' : 'đang tắt';

            return $kq;
        }

        $bay = CarbonImmutable::now(self::MUI_GIO);
        $tu = $bay->subHours(self::GIO)->format('Y-m-d H:i:s');
        $den = $bay->subMinutes(self::CHO_PHUT)->format('Y-m-d H:i:s');
        $cuaMinh = self::chuan($cd['account_number']);

        for ($trang = 1; $trang <= self::TRANG_TOI_DA; $trang++) {
            try {
                $res = Http::withToken($token)->acceptJson()->timeout(20)->get(self::URL, [
                    'transfer_type' => 'in', 'transaction_date_from' => $tu, 'transaction_date_to' => $den, 'page' => $trang, 'per_page' => 100,
                ]);
            } catch (Throwable) {
                $kq['loi'] = 'không gọi được SePay (mạng hoặc hết giờ)';
                break;
            }

            if ($res->status() !== 200 || ! is_array($res->json('data'))) {
                $kq['loi'] = 'SePay trả mã '.$res->status();
                break;
            }

            foreach ($res->json('data') as $gd) {
                if (! is_array($gd) || ! is_string($gd['id'] ?? null) || (int) ($gd['amount_in'] ?? 0) <= 0) {
                    continue;
                }

                if ($cuaMinh !== '' && self::chuan($gd['account_number'] ?? '') !== $cuaMinh && self::chuan($gd['va'] ?? '') !== $cuaMinh) {
                    continue;
                }

                $kq['doc']++;

                if (self::daCo($gd)) {
                    $kq['da_co']++;

                    continue;
                }

                $kq['thieu']++;

                if (! $thu && self::ghi($gd, $cd['reconcile'] === 'auto')) {
                    $kq['nhan']++;
                }
            }

            if ($res->json('meta.pagination.has_more') !== true) {
                break;
            }
        }

        if (! $thu) {
            DB::table('settings')->upsert(
                [['name' => self::LAN_CUOI, 'value' => json_encode([...$kq, 'luc' => now()->getTimestamp()]), 'is_secret' => 0, 'updated_at' => now()->getTimestamp()]],
                ['name'],
                ['value', 'updated_at'],
            );
        }

        return $kq;
    }

    /**
     * Giao dịch của API đã có trong payments: (a) đã ghi bằng đối soát (api:<id>); (b) cùng số tiền và cùng mã tham chiếu;
     * (c) cùng số tiền, cùng giờ giao dịch và cùng nội dung.
     *
     * @param  array<string, mixed>  $gd
     */
    public static function daCo(array $gd): bool
    {
        $tien = (int) ($gd['amount_in'] ?? 0);
        $q = fn () => Payment::query()->where('gateway', 'sepay');

        if ($q()->where('gateway_txn_id', 'api:'.$gd['id'])->exists()) {
            return true;
        }

        $tham = is_string($gd['reference_number'] ?? null) ? trim($gd['reference_number']) : '';

        if ($tham !== '' && $q()->where('amount', $tien)->where('payer_info->reference', $tham)->exists()) {
            return true;
        }

        $luc = self::luc($gd['transaction_date'] ?? null);
        $noiDung = is_string($gd['transaction_content'] ?? null) ? mb_substr($gd['transaction_content'], 0, 255) : null;

        return $luc !== null && $noiDung !== null && $q()->where('amount', $tien)->where('paid_at', $luc)->where('transfer_content', $noiDung)->exists();
    }

    /**
     * Thêm dòng chưa khớp cho giao dịch thiếu; chế độ tự nhận thì khớp luôn khi đúng luật thường. Trả true khi đã khớp vào đơn.
     *
     * @param  array<string, mixed>  $gd
     */
    public static function ghi(array $gd, bool $tuNhan): bool
    {
        $donXong = DB::transaction(function () use ($gd, $tuNhan): ?Order {
            if (self::daCo($gd)) {
                return null;
            }

            $noiDung = is_string($gd['transaction_content'] ?? null) ? $gd['transaction_content'] : null;
            $ma = DonHang::timMa($noiDung) ?? DonHang::timMa(is_string($gd['code'] ?? null) ? $gd['code'] : null);
            $tien = (int) $gd['amount_in'];
            $p = new Payment;
            $p->forceFill([
                'order_id' => null, 'gateway' => 'sepay', 'gateway_txn_id' => 'api:'.$gd['id'], 'amount' => $tien, 'currency' => 'VND', 'status' => 'unmatched',
                'transfer_content' => $noiDung !== null ? mb_substr($noiDung, 0, 255) : null,
                'payer_info' => array_filter(['bank' => $gd['bank_brand_name'] ?? null, 'reference' => $gd['reference_number'] ?? null, 'order_code' => $ma, 'reason' => 'thieu_webhook'],
                    fn ($v) => $v !== null && $v !== ''),
                'raw' => $gd, 'paid_at' => self::luc($gd['transaction_date'] ?? null) ?? now()->getTimestamp(),
            ])->save();

            if (! $tuNhan || $ma === null) {
                return null;
            }

            $don = Order::query()->where('code', $ma)->lockForUpdate()->first();

            if (KhopDon::lyDo($ma, $don, $tien, now()->getTimestamp()) !== null || $don === null) {
                return null;
            }

            $info = $p->payer_info ?? [];
            unset($info['reason']);
            $p->forceFill(['status' => 'succeeded', 'order_id' => $don->id, 'payer_info' => $info])->save();
            KhopDon::ghiNhan($don, $p);

            return $don;
        });

        if ($donXong instanceof Order) {
            KhopDon::baoThu($donXong);

            return true;
        }

        return false;
    }

    /** Chữ cho trang Thanh toán. */
    public static function chuLanCuoi(): string
    {
        $v = json_decode((string) DB::table('settings')->where('name', self::LAN_CUOI)->value('value'), true);

        if (! is_array($v) || ! isset($v['luc'])) {
            return 'Chưa chạy';
        }

        return gmdate('d/m/Y H:i', (int) $v['luc'] + 7 * 3600).' (giờ Việt Nam) · đọc '.(int) $v['doc'].' · đã có '.(int) $v['da_co']
            .' · thiếu '.(int) $v['thieu'].' · tự nhận '.(int) $v['nhan'].(is_string($v['loi'] ?? null) ? ' · lỗi: '.$v['loi'] : '');
    }

    private static function chuan(mixed $v): string
    {
        return strtoupper(str_replace(' ', '', is_scalar($v) ? (string) $v : ''));
    }

    private static function luc(mixed $chuoi): ?int
    {
        if (! is_string($chuoi)) {
            return null;
        }

        try {
            return CarbonImmutable::createFromFormat('Y-m-d H:i:s', $chuoi, self::MUI_GIO)?->getTimestamp();
        } catch (Throwable) {
            return null;
        }
    }
}
