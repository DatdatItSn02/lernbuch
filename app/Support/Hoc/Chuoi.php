<?php

namespace App\Support\Hoc;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Models\UserSetting;
use App\Support\Ai\TuChoiAi;
use DateTimeImmutable;
use DateTimeZone;
use Illuminate\Support\Facades\DB;

/**
 * Chuỗi ngày học (G3 tuần 7): số ngày có chấm ít nhất một thẻ trong một dãy không đứt. Ngày nghỉ theo lịch học đang lưu
 * và ngày đã đóng băng (user_daily_stats.streak_frozen) không làm đứt dãy, cũng không cộng vào số chuỗi.
 * Lỡ một ngày học thì một lượt đóng băng tự giữ chuỗi; lượt chỉ bị trừ khi cứu được chuỗi.
 */
final class Chuoi
{
    public const DONG_BANG_TOI_DA = 2;

    public const GIA_DONG_BANG = 300;

    /** Khoảng trống dài hơn số ngày này thì chuỗi đứt (kể cả khi toàn ngày nghỉ). */
    public const NHIN_LAI = 60;

    /** Ngày (đầu ngày theo múi giờ người học) không có trong lịch học. @param list<int> $ngayHoc */
    public static function laNgayNghi(int $dauNgay, string $tz, array $ngayHoc): bool
    {
        $thu = (int) (new DateTimeImmutable('@'.$dauNgay))->setTimezone(new DateTimeZone($tz))->format('N');

        return ! in_array($thu, $ngayHoc, true);
    }

    /**
     * Mọi ngày nằm giữa $tu và $den (không kể hai đầu) đều là ngày nghỉ hoặc đã đóng băng.
     *
     * @param  list<int>  $ngayHoc
     */
    public static function noiLien(int $userId, int $tu, int $den, string $tz, array $ngayHoc): bool
    {
        $giua = [];

        for ($d = LapLich::dauNgayMai($tu, $tz); $d < $den; $d = LapLich::dauNgayMai($d, $tz)) {
            if (count($giua) >= self::NHIN_LAI) {
                return false;
            }

            $giua[] = $d;
        }

        if ($giua === []) {
            return true;
        }

        $bang = self::ngayDongBang($userId, $giua[0], $giua[count($giua) - 1]);

        foreach ($giua as $d) {
            if (! isset($bang[$d]) && ! self::laNgayNghi($d, $tz, $ngayHoc)) {
                return false;
            }
        }

        return true;
    }

    /**
     * Xét các ngày từ sau ngày học cuối tới hôm qua: dùng lượt đóng băng cho ngày học bị lỡ, hết lượt thì chuỗi đứt.
     * Gọi nhiều lần không trừ thêm lượt (ngày đã đóng băng thì qua).
     *
     * @return array{streak: int, freezes: int}
     */
    public static function dongBo(User $user): array
    {
        return DB::transaction(function () use ($user): array {
            $tong = DB::table('user_stats')->where('user_id', $user->id)->lockForUpdate()->first();

            if ($tong === null) {
                return ['streak' => 0, 'freezes' => 0];
            }

            $luot = (int) $tong->freezes_available;
            $chuoi = (int) $tong->streak_current;

            if ($tong->streak_last_day === null || $chuoi === 0) {
                return ['streak' => 0, 'freezes' => $luot];
            }

            $tz = $user->timezone;
            $homQua = LapLich::dauNgayTruoc(LapLich::dauNgay(now()->getTimestamp(), $tz), $tz);
            $cuoi = (int) $tong->streak_last_day;

            if ($cuoi >= $homQua) {
                return ['streak' => $chuoi, 'freezes' => $luot];
            }

            $ngayHoc = UserSetting::cua($user)['study_days'];
            $bang = self::ngayDongBang($user->id, LapLich::dauNgayMai($cuoi, $tz), $homQua);
            $lo = [];
            $dem = 0;
            $dut = false;

            for ($d = LapLich::dauNgayMai($cuoi, $tz); $d <= $homQua; $d = LapLich::dauNgayMai($d, $tz)) {
                if (++$dem > self::NHIN_LAI) {
                    $dut = true;
                    break;
                }

                if (! isset($bang[$d]) && ! self::laNgayNghi($d, $tz, $ngayHoc)) {
                    $lo[] = $d;
                }
            }

            if ($dut || count($lo) > $luot) {
                DB::table('user_stats')->where('user_id', $user->id)->update(['streak_current' => 0, 'updated_at' => now()->getTimestamp()]);

                return ['streak' => 0, 'freezes' => $luot];
            }

            if ($lo !== []) {
                foreach ($lo as $d) {
                    DB::table('user_daily_stats')->insertOrIgnore(['user_id' => $user->id, 'day_start' => $d]);
                }

                DB::table('user_daily_stats')->where('user_id', $user->id)->whereIn('day_start', $lo)->update(['streak_frozen' => 1]);
                $luot -= count($lo);
                DB::table('user_stats')->where('user_id', $user->id)->update(['freezes_available' => $luot, 'updated_at' => now()->getTimestamp()]);
            }

            return ['streak' => $chuoi, 'freezes' => $luot];
        });
    }

    /** Hôm nay (theo múi giờ người học) đã chấm ít nhất một thẻ chưa: lửa chuỗi ở thanh trên sáng hay chưa (giao diện L đợt 27). */
    public static function hocHomNay(User $user): bool
    {
        return DB::table('user_daily_stats')->where('user_id', $user->id)
            ->where('day_start', LapLich::dauNgay(now()->getTimestamp(), $user->timezone))
            ->where(fn ($q) => $q->where('reviews', '>', 0)->orWhere('new_cards', '>', 0))->exists();
    }

    /** Mua một lượt đóng băng bằng xu. Khách xem thử: 403; đủ lượt, thiếu xu: 422. */
    public static function mua(User $user): void
    {
        if (KhachXemThu::hanChe($user)) {
            throw new TuChoiAi('khach_khong_gui', 403);
        }

        DB::transaction(function () use ($user): void {
            $bay = now()->getTimestamp();
            DB::table('user_stats')->insertOrIgnore(['user_id' => $user->id, 'updated_at' => $bay]);
            $tong = DB::table('user_stats')->where('user_id', $user->id)->lockForUpdate()->first();

            if ((int) $tong->freezes_available >= self::DONG_BANG_TOI_DA) {
                throw new TuChoiAi('dong_bang_day', 422);
            }

            if ((int) $tong->coins_balance < self::GIA_DONG_BANG) {
                throw new TuChoiAi('khong_du_xu', 422);
            }

            $soDu = (int) $tong->coins_balance - self::GIA_DONG_BANG;
            DB::table('user_stats')->where('user_id', $user->id)->update([
                'coins_balance' => $soDu,
                'freezes_available' => (int) $tong->freezes_available + 1,
                'updated_at' => $bay,
            ]);
            DB::table('coin_transactions')->insert([
                'user_id' => $user->id, 'amount' => -self::GIA_DONG_BANG, 'reason' => 'streak_freeze', 'balance_after' => $soDu, 'created_at' => $bay,
            ]);
        });
    }

    /**
     * Đếm lại chuỗi kết thúc ở ngày $tu (lượt chấm tới trễ): lùi từng ngày, có thẻ thì cộng, ngày nghỉ hoặc đóng băng thì qua.
     *
     * @param  list<int>  $ngayHoc
     */
    public static function demLai(int $userId, int $tu, string $tz, array $ngayHoc): int
    {
        $ds = DB::table('user_daily_stats')->where('user_id', $userId)->where('day_start', '<=', $tu)->where('day_start', '>=', $tu - 401 * 86400)
            ->get(['day_start', 'reviews', 'new_cards', 'streak_frozen'])->keyBy(fn ($r) => (int) $r->day_start);
        $sauCung = $ds->keys()->min() ?? $tu;
        $dem = 0;
        $mong = $tu;

        for ($i = 0; $i < 400 && $mong >= $sauCung; $i++, $mong = LapLich::dauNgayTruoc($mong, $tz)) {
            $r = $ds[$mong] ?? null;

            if ($r !== null && (int) $r->reviews + (int) $r->new_cards > 0) {
                $dem++;
            } elseif (($r === null || (int) $r->streak_frozen !== 1) && ! self::laNgayNghi($mong, $tz, $ngayHoc)) {
                break;
            }
        }

        return $dem;
    }

    /** @return array<int, bool> các ngày đã đóng băng trong khoảng (giá trị luôn true) */
    private static function ngayDongBang(int $userId, int $tu, int $den): array
    {
        return DB::table('user_daily_stats')->where('user_id', $userId)->whereBetween('day_start', [$tu, $den])->where('streak_frozen', 1)
            ->pluck('day_start')->mapWithKeys(fn ($d) => [(int) $d => true])->all();
    }
}
