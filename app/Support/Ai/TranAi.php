<?php

namespace App\Support\Ai;

use App\Support\Hoc\LapLich;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Cache\Lock;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Chặng 5: trần của cả hệ thống, kiểm trước khi gọi nhà cung cấp. Chi phí quy đổi mỗi tháng, lượt mỗi phút, lượt mỗi ngày và chi phí mỗi ngày
 * tính trên các lượt đã tới nhà cung cấp (không kể cache, không kể chấm phát âm). Ngày tính từ nửa đêm giờ Thái Bình Dương,
 * cùng lúc Google đổi hạn mức ngày; tháng cũng tính theo giờ đó. Số lượt gọi cùng lúc giữ bằng các khoá ai:cho:1 … ai:cho:N.
 */
final class TranAi
{
    public const MUI_GIO_NGAY = 'America/Los_Angeles';

    public const GIU_KHOA_GIAY = 40;

    /** Có chạm trần nào không (chi phí tháng, lượt mỗi phút, mỗi ngày, chi phí ngày). @param array<string, mixed> $cd */
    public static function chamTran(array $cd): bool
    {
        return self::tranDangCham($cd) !== null;
    }

    /**
     * Trần đầu tiên đang chạm, theo thứ tự: chi_phi_thang, phut, ngay, chi_phi_ngay; không chạm thì null.
     *
     * @param  array<string, mixed>  $cd  kết quả của CaiDatAi::tatCa()
     */
    public static function tranDangCham(array $cd): ?string
    {
        $bay = now()->getTimestamp();
        $tranThang = (float) ($cd['monthly_spend_cap_usd'] ?? CaiDatAi::MAC_DINH['monthly_spend_cap_usd']);

        if (self::chiPhiThang() >= $tranThang * 1000000) {
            return 'chi_phi_thang';
        }

        if (self::toiNhaCungCap()->where('created_at', '>=', $bay - 60)->count() >= (int) ($cd['rpm_cap'] ?? 0)) {
            return 'phut';
        }

        $dauNgay = LapLich::dauNgay($bay, self::MUI_GIO_NGAY);

        if (self::toiNhaCungCap()->where('created_at', '>=', $dauNgay)->count() >= (int) ($cd['rpd_cap'] ?? 0)) {
            return 'ngay';
        }

        if ((int) self::toiNhaCungCap()->where('created_at', '>=', $dauNgay)->sum('cost_micro_usd') >= (float) ($cd['daily_spend_cap_usd'] ?? 0) * 1000000) {
            return 'chi_phi_ngay';
        }

        return null;
    }

    /** Đầu tháng này, giờ Thái Bình Dương. */
    public static function dauThang(): int
    {
        return CarbonImmutable::now(self::MUI_GIO_NGAY)->startOfMonth()->getTimestamp();
    }

    /** Đầu tháng sau, giờ Thái Bình Dương (lúc AI mở lại sau khi chạm trần tháng). */
    public static function dauThangSau(): int
    {
        return CarbonImmutable::now(self::MUI_GIO_NGAY)->startOfMonth()->addMonthNoOverflow()->getTimestamp();
    }

    /** Chi phí quy đổi từ đầu tháng, phần triệu USD (lượt tới nhà cung cấp, không kể chấm phát âm). */
    public static function chiPhiThang(): int
    {
        return (int) self::toiNhaCungCap()->where('created_at', '>=', self::dauThang())->sum('cost_micro_usd');
    }

    /** Lượt đã tới nhà cung cấp: không kể cache, không kể chấm phát âm. */
    private static function toiNhaCungCap(): Builder
    {
        return DB::table('ai_requests')->where('cache_hit', 0)->whereIn('status', ['ok', 'error'])->where('kind', '<>', 'pron');
    }

    /** Giữ một chỗ gọi; hết chỗ thì null. Người gọi phải nhả (release) trong finally. @param array{max_concurrent: int} $cd */
    public static function giuCho(array $cd): ?Lock
    {
        for ($i = 1; $i <= $cd['max_concurrent']; $i++) {
            $khoa = Cache::lock('ai:cho:'.$i, self::GIU_KHOA_GIAY);

            if ($khoa->get()) {
                return $khoa;
            }
        }

        return null;
    }
}
