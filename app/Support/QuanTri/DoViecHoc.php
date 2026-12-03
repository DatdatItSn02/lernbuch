<?php

namespace App\Support\QuanTri;

use App\Http\Middleware\KhachXemThu;
use App\Support\Hoc\LapLich;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Đo việc học (G3 tuần 8): người học mới, người học mỗi ngày, tỉ lệ quay lại D1 và D7 theo tuần đăng ký, phễu đăng ký → học.
 * Dùng cho trang quản trị "Đo việc học" và lệnh app:do-viec-hoc (tuần 9 lấy số cho cổng beta).
 *
 * Người học được đếm: không phải nhân viên, khách xem thử, tài khoản thử, người đã xoá. Ngày học = dòng user_daily_stats có
 * reviews + new_cards + exercises > 0. Ngày đăng ký d0 = đầu ngày (theo múi giờ của người đó) chứa created_at.
 * D1 = có ngày học đúng ngày d0 + 1; D7 = có ngày học trong ngày d0 + 7 tới d0 + 13.
 * Tính bằng PHP trên số người học của giai đoạn beta (vài trăm), đủ nhanh, giống nhau trên MySQL và MariaDB.
 */
final class DoViecHoc
{
    public const SO_NGAY = 30;

    public const SO_TUAN = 8;

    /** Đuôi email của tài khoản thử, không đếm. */
    public const DUOI_THU = ['@lernbuch.invalid', '@lernbuch.test', '@example.test'];

    public const KHOA_NHO = 'do-viec-hoc';

    /** @return array<string, mixed> */
    public static function nho(): array
    {
        /** @var array<string, mixed> */
        return Cache::remember(self::KHOA_NHO, 600, fn () => self::tinh(now()->getTimestamp()));
    }

    /**
     * @return array{
     *     luc: int,
     *     moi: array{bay_ngay: int, ba_muoi_ngay: int},
     *     hang_ngay: list<array{ngay: string, nguoi: int}>,
     *     quay_lai: list<array{tuan: string, so_nguoi: int, d1: float|null, d7: float|null}>,
     *     pheu: array{dang_ky: int, xac_minh: int, hoc_1: int, hoc_2: int},
     *     trung_binh: array{the_moi_ngay: float|null, phut_moi_ngay: float|null, dat_muc_tieu: float|null}
     * }
     */
    public static function tinh(int $bay): array
    {
        $tu = $bay - (self::SO_TUAN * 7 + 21) * 86400;
        $nguoi = self::nguoiHoc()->where('created_at', '>=', min($tu, $bay - self::SO_NGAY * 86400))
            ->get(['id', 'created_at', 'email_verified_at', 'timezone']);
        $ngayHoc = self::ngayHoc($bay - (self::SO_TUAN * 7 + 35) * 86400);

        return [
            'luc' => $bay,
            'moi' => [
                'bay_ngay' => $nguoi->where('created_at', '>=', $bay - 7 * 86400)->count(),
                'ba_muoi_ngay' => $nguoi->where('created_at', '>=', $bay - self::SO_NGAY * 86400)->count(),
            ],
            'hang_ngay' => self::hangNgay($ngayHoc, $bay),
            'quay_lai' => self::quayLai($nguoi->all(), $ngayHoc, $bay),
            'pheu' => self::pheu($nguoi->where('created_at', '>=', $bay - self::SO_NGAY * 86400)->all(), $ngayHoc),
            'trung_binh' => self::trungBinh($bay),
        ];
    }

    private static function nguoiHoc(): Builder
    {
        $q = DB::table('users')->where('is_staff', 0)->whereNull('deleted_at')->where('email', '!=', KhachXemThu::EMAIL);

        foreach (self::DUOI_THU as $duoi) {
            $q->where('email', 'not like', '%'.$duoi);
        }

        return $q;
    }

    /** @return array<int, list<int>> user_id → các day_start có học (từ mốc $tu) */
    private static function ngayHoc(int $tu): array
    {
        $ra = [];
        $dong = DB::table('user_daily_stats')->whereIn('user_id', self::nguoiHoc()->select('id'))->where('day_start', '>=', $tu)
            ->whereRaw('reviews + new_cards + exercises > 0')->orderBy('day_start')->get(['user_id', 'day_start']);

        foreach ($dong as $d) {
            $ra[(int) $d->user_id][] = (int) $d->day_start;
        }

        return $ra;
    }

    /**
     * @param  array<int, list<int>>  $ngayHoc
     * @return list<array{ngay: string, nguoi: int}>
     */
    private static function hangNgay(array $ngayHoc, int $bay): array
    {
        $dem = [];

        foreach ($ngayHoc as $cacNgay) {
            // day_start là 00:00 giờ địa phương: cộng 12 giờ rồi lấy ngày UTC là ra ngày địa phương (múi giờ trong ±12 giờ)
            foreach (array_unique(array_map(fn (int $d) => gmdate('Y-m-d', $d + 43200), $cacNgay)) as $ngay) {
                $dem[$ngay] = ($dem[$ngay] ?? 0) + 1;
            }
        }

        $ra = [];
        for ($i = 0; $i < self::SO_NGAY; $i++) {
            $ngay = gmdate('Y-m-d', $bay - $i * 86400);
            $ra[] = ['ngay' => $ngay, 'nguoi' => $dem[$ngay] ?? 0];
        }

        return $ra;
    }

    /**
     * @param  list<object>  $nguoi
     * @param  array<int, list<int>>  $ngayHoc
     * @return list<array{tuan: string, so_nguoi: int, d1: float|null, d7: float|null}>
     */
    private static function quayLai(array $nguoi, array $ngayHoc, int $bay): array
    {
        // Thứ Hai (UTC) của tuần đang có
        $dauTuan = strtotime('monday this week', strtotime(gmdate('Y-m-d', $bay).' 00:00:00 UTC')) ?: $bay;
        $ra = [];

        for ($i = 0; $i < self::SO_TUAN; $i++) {
            $s = $dauTuan - $i * 7 * 86400;
            $nhom = array_values(array_filter($nguoi, fn (object $n) => (int) $n->created_at >= $s && (int) $n->created_at < $s + 7 * 86400));
            $d1 = $d7 = 0;
            $du1 = $du7 = $nhom !== [];

            foreach ($nhom as $n) {
                $d0 = LapLich::dauNgay((int) $n->created_at, (string) $n->timezone);
                $du1 = $du1 && $d0 + 2 * 86400 <= $bay;
                $du7 = $du7 && $d0 + 14 * 86400 <= $bay;
                $k = array_map(fn (int $d) => (int) round(($d - $d0) / 86400), $ngayHoc[(int) $n->id] ?? []);
                $d1 += in_array(1, $k, true) ? 1 : 0;
                $d7 += array_filter($k, fn (int $x) => $x >= 7 && $x <= 13) !== [] ? 1 : 0;
            }

            $so = count($nhom);
            $ra[] = [
                'tuan' => gmdate('o-\WW', $s),
                'so_nguoi' => $so,
                'd1' => $du1 ? round($d1 / $so, 3) : null,
                'd7' => $du7 ? round($d7 / $so, 3) : null,
            ];
        }

        return $ra;
    }

    /**
     * @param  array<int, object>  $nguoi  người đăng ký trong 30 ngày
     * @param  array<int, list<int>>  $ngayHoc
     * @return array{dang_ky: int, xac_minh: int, hoc_1: int, hoc_2: int}
     */
    private static function pheu(array $nguoi, array $ngayHoc): array
    {
        $ra = ['dang_ky' => count($nguoi), 'xac_minh' => 0, 'hoc_1' => 0, 'hoc_2' => 0];

        foreach ($nguoi as $n) {
            $so = count(array_unique($ngayHoc[(int) $n->id] ?? []));
            $ra['xac_minh'] += $n->email_verified_at !== null ? 1 : 0;
            $ra['hoc_1'] += $so >= 1 ? 1 : 0;
            $ra['hoc_2'] += $so >= 2 ? 1 : 0;
        }

        return $ra;
    }

    /** @return array{the_moi_ngay: float|null, phut_moi_ngay: float|null, dat_muc_tieu: float|null} */
    private static function trungBinh(int $bay): array
    {
        $dong = DB::table('user_daily_stats')->whereIn('user_id', self::nguoiHoc()->select('id'))->where('day_start', '>=', $bay - self::SO_NGAY * 86400)
            ->whereRaw('reviews + new_cards + exercises > 0')->get(['reviews', 'new_cards', 'study_seconds', 'goal_met']);

        if ($dong->isEmpty()) {
            return ['the_moi_ngay' => null, 'phut_moi_ngay' => null, 'dat_muc_tieu' => null];
        }

        return [
            'the_moi_ngay' => self::trungVi($dong->map(fn (object $d) => (float) ((int) $d->reviews + (int) $d->new_cards))->all()),
            'phut_moi_ngay' => round(self::trungVi($dong->map(fn (object $d) => (int) $d->study_seconds / 60)->all()), 1),
            'dat_muc_tieu' => round($dong->filter(fn (object $d) => (int) $d->goal_met === 1)->count() / $dong->count(), 3),
        ];
    }

    /** @param array<int, float|int> $so */
    private static function trungVi(array $so): float
    {
        $so = array_values($so);
        sort($so);
        $n = count($so);
        $giua = intdiv($n, 2);

        return $n % 2 === 1 ? (float) $so[$giua] : ($so[$giua - 1] + $so[$giua]) / 2;
    }
}
