<?php

namespace App\Support\Ai;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\PhatAm\ChamPhatAm;
use App\Support\TaiKhoan\KhachRieng;
use Carbon\CarbonImmutable;

/**
 * Chặng 1 và 2: AI có mở cho người này không (công tắc, danh sách thử), đủ tuổi chưa, đã đồng ý chưa.
 * Cũng cho khối "ai" trong GET /api/v1/toi để app biết hiện gì.
 */
final class TrangThaiAi
{
    /** @param array{enabled: bool, audience: string} $cd */
    public static function moChoNguoi(User $user, array $cd): bool
    {
        if (KhachXemThu::la($user)) {
            // Tài khoản khách dùng chung: chỉ khi khách đủ tính năng (người dùng 24/12/2026), không theo danh sách thử.
            // Không ai đồng ý thay được cho người khác: ngày sinh và lời đồng ý của khách theo từng trình duyệt (KhachRieng)
            return $cd['enabled'] && KhachXemThu::dayDu();
        }

        return $cd['enabled'] && ($cd['audience'] === 'adults' || DanhSachThu::co($user));
    }

    /** Ngày sinh đã khai (giây Unix, 00:00 UTC): của tài khoản; khách dùng chung thì của trình duyệt đang gọi. */
    public static function ngaySinh(User $user): ?int
    {
        $ngaySinh = KhachXemThu::la($user) ? KhachRieng::ngaySinh() : $user->getAttribute('birth_date');

        return is_int($ngaySinh) ? $ngaySinh : null;
    }

    /**
     * Ngày sinh + N năm <= hôm nay, cả hai là ngày lịch theo múi giờ của người học. Sinh 29/2 thì đủ tuổi vào 1/3.
     */
    public static function duTuoi(User $user, int $tuoi): bool
    {
        $ngaySinh = self::ngaySinh($user);

        if ($ngaySinh === null) {
            return false;
        }

        $sinh = CarbonImmutable::createFromTimestamp($ngaySinh, 'UTC');
        $homNay = CarbonImmutable::now($user->timezone)->format('Y-m-d');

        return $sinh->addYears($tuoi)->format('Y-m-d') <= $homNay;
    }

    /** Chặng 1 và 2: không qua thì ném TuChoiAi. @param array{enabled: bool, audience: string, min_age: int} $cd */
    public static function kiem(User $user, array $cd): void
    {
        if (! $cd['enabled']) {
            throw new TuChoiAi('ai_tam_tat', 503);
        }

        if (! self::moChoNguoi($user, $cd)) {
            throw new TuChoiAi('ai_chua_mo', 403);
        }

        if (self::ngaySinh($user) === null) {
            throw new TuChoiAi('ai_can_ngay_sinh', 403);
        }

        if (! self::duTuoi($user, CaiDatAi::tuoiToiThieu($cd))) {
            throw new TuChoiAi('ai_chua_du_tuoi', 403);
        }

        if (! DongYAi::dangDongY($user, $cd)) {
            throw new TuChoiAi('ai_can_dong_y', 403);
        }
    }

    /** @return array<string, mixed> khối "ai" của GET /toi */
    public static function choToi(User $user): array
    {
        $cd = CaiDatAi::tatCa();

        if (! self::moChoNguoi($user, $cd)) {
            return ['state' => 'hidden'];
        }

        $tuoi = CaiDatAi::tuoiToiThieu($cd);

        if (self::ngaySinh($user) === null) {
            return ['state' => 'need_birth_date', 'min_age' => $tuoi];
        }

        if (! self::duTuoi($user, $tuoi)) {
            return ['state' => 'underage', 'min_age' => $tuoi];
        }

        $bac = $cd['paid_tier'] ? 'paid' : 'free';

        if (! DongYAi::dangDongY($user, $cd)) {
            return ['state' => 'need_consent', 'min_age' => $tuoi, 'consent_version' => DongYAi::phienBan($cd), 'tier' => $bac];
        }

        $tt = HanMucAi::trangThai($user, $cd);

        return [
            'state' => 'ready', 'consent_version' => DongYAi::phienBan($cd), 'tier' => $bac, 'limit' => $tt['limit'], 'used' => $tt['used'], 'reset_at' => $tt['reset_at'],
            'pron' => ChamPhatAm::choToi($user),
        ];
    }
}
