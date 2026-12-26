<?php

namespace App\Support\AnhNgay;

use App\Models\DailyPhoto;
use App\Models\DailyPhotoWord;
use App\Models\User;
use DateTimeImmutable;
use DateTimeZone;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Lịch ảnh mỗi ngày (giao diện L, đợt 3): mỗi ngày (số YYYYMMDD) một ảnh chung, bốc ngẫu nhiên trong ảnh đang bật,
 * tránh ảnh đã hiện gần đó, ghim được; gói dữ liệu cho app và trang chủ.
 */
final class AnhNgay
{
    public const BANG = 'daily_photo_days';

    /** Số YYYYMMDD của ngày chứa $luc theo múi giờ. */
    public static function ngayCua(int $luc, string $muiGio): int
    {
        return (int) (new DateTimeImmutable('@'.$luc))->setTimezone(new DateTimeZone($muiGio))->format('Ymd');
    }

    /** Cộng (trừ) số ngày vào một ngày YYYYMMDD. */
    public static function congNgay(int $ngay, int $so): int
    {
        $d = DateTimeImmutable::createFromFormat('!Ymd', (string) $ngay, new DateTimeZone('UTC'));

        if ($d === false) {
            throw new InvalidArgumentException("Ngày không hợp lệ: {$ngay}");
        }

        return (int) $d->modify(($so >= 0 ? '+' : '').$so.' days')->format('Ymd');
    }

    /** @return Builder<DailyPhoto> Ảnh dùng được: đang bật, có file, chưa xoá. */
    public static function dungDuoc(): Builder
    {
        return DailyPhoto::query()->where('status', 'active')->whereNotNull('file');
    }

    /** Ảnh của một ngày; chưa có thì bốc và ghi vào lịch. Kho không có ảnh dùng được thì null. */
    public static function cuaNgay(int $ngay): ?DailyPhoto
    {
        $dong = DB::table(self::BANG)->where('day', $ngay)->first();

        if ($dong !== null && ($anh = self::dungDuoc()->find($dong->photo_id)) !== null) {
            return $anh;
        }

        $id = self::boc($ngay);

        if ($id === null) {
            return null;
        }

        $luc = time();

        if ($dong === null) {
            // Hai yêu cầu cùng lúc: dòng ghi trước thắng, cả hai đọc lại cùng một dòng
            DB::table(self::BANG)->insertOrIgnore(['day' => $ngay, 'photo_id' => $id, 'pinned' => 0, 'created_at' => $luc, 'updated_at' => $luc]);
        } else {
            DB::table(self::BANG)->where('day', $ngay)->where('photo_id', $dong->photo_id)
                ->update(['photo_id' => $id, 'pinned' => 0, 'updated_at' => $luc, 'updated_by' => null]);
        }

        $moi = DB::table(self::BANG)->where('day', $ngay)->value('photo_id');

        return $moi !== null ? self::dungDuoc()->find($moi) : null;
    }

    /** Bốc một ảnh cho ngày: bỏ ảnh có trong lịch trong N ngày trước và sau. */
    private static function boc(int $ngay): ?int
    {
        $ids = self::dungDuoc()->pluck('id')->map(fn ($v) => (int) $v)->all();

        if ($ids === []) {
            return null;
        }

        $n = min((int) config('anh_ngay.tranh_lap'), count($ids) - 1);
        $con = $ids;

        if ($n > 0) {
            $daDung = DB::table(self::BANG)->whereBetween('day', [self::congNgay($ngay, -$n), self::congNgay($ngay, $n)])
                ->where('day', '!=', $ngay)->pluck('photo_id')->map(fn ($v) => (int) $v)->all();
            $con = array_values(array_diff($ids, $daDung));

            if ($con === []) {
                // Kho ít ảnh mà lịch hai phía đã kín: chỉ tránh hai ngày kề
                $ke = DB::table(self::BANG)->whereIn('day', [self::congNgay($ngay, -1), self::congNgay($ngay, 1)])->pluck('photo_id')->map(fn ($v) => (int) $v)->all();
                $con = array_values(array_diff($ids, $ke)) ?: $ids;
            }
        }

        return $con[random_int(0, count($con) - 1)];
    }

    /**
     * Xếp sẵn lịch từ hôm qua tới xep_truoc + 1 ngày sau (theo giờ UTC): múi giờ sớm nhất (UTC+14) đã sang ngày UTC kế, nên
     * thêm một ngày thì "hôm nay + xep_truoc" của mọi múi giờ (trang Lịch ảnh tính theo giờ Việt Nam) đều đã có. Trả số dòng mới.
     */
    public static function xepTruoc(): int
    {
        $homNay = self::ngayCua(time(), 'UTC');
        $tu = self::congNgay($homNay, -1);
        $den = self::congNgay($homNay, (int) config('anh_ngay.xep_truoc') + 1);
        $truoc = DB::table(self::BANG)->whereBetween('day', [$tu, $den])->count();

        for ($d = $tu; $d <= $den; $d = self::congNgay($d, 1)) {
            self::cuaNgay($d);
        }

        self::xoaNho();

        return DB::table(self::BANG)->whereBetween('day', [$tu, $den])->count() - $truoc;
    }

    public static function ghim(int $ngay, int $photoId, User $nguoi): void
    {
        if (! self::dungDuoc()->whereKey($photoId)->exists()) {
            throw new InvalidArgumentException('Chỉ ghim được ảnh đang bật và có file.');
        }

        $luc = time();
        DB::table(self::BANG)->upsert(
            [['day' => $ngay, 'photo_id' => $photoId, 'pinned' => 1, 'created_at' => $luc, 'updated_at' => $luc, 'updated_by' => $nguoi->id]],
            ['day'],
            ['photo_id', 'pinned', 'updated_at', 'updated_by'],
        );
        self::xoaNho();
    }

    public static function boGhim(int $ngay): void
    {
        DB::table(self::BANG)->where('day', $ngay)->update(['pinned' => 0, 'updated_at' => time()]);
        self::xoaNho();
    }

    /** Bốc lại ảnh cho một ngày chưa ghim (ngày đang ghim thì không đổi). */
    public static function bocLai(int $ngay): ?DailyPhoto
    {
        DB::table(self::BANG)->where('day', $ngay)->where('pinned', 0)->delete();
        self::xoaNho();

        return self::cuaNgay($ngay);
    }

    /** Xoá ảnh: bỏ các dòng lịch từ hôm nay trở đi của ảnh đó (giữ lịch sử). */
    public static function boLichTuHomNay(int $photoId): void
    {
        DB::table(self::BANG)->where('photo_id', $photoId)->where('day', '>=', self::ngayCua(time(), (string) config('anh_ngay.mui_gio_khach')))->delete();
    }

    /**
     * Gói dữ liệu của ảnh theo tiếng: vi lấy cột _vi; tiếng khác lấy _en, thiếu thì _vi.
     *
     * @return array<string, mixed>
     */
    public static function goi(DailyPhoto $anh, string $tieng): array
    {
        $chon = fn (?string $vi, ?string $en): ?string => $tieng !== 'vi' && filled($en) ? $en : $vi;
        $tu = DailyPhotoWord::query()->where('photo_id', $anh->id)->orderBy('sort')->orderBy('id')->get();
        $chinh = $tu->firstWhere('is_main', true)->id ?? $tu->first()?->id;
        $src = [];

        foreach (array_reverse((array) config('anh_ngay.co')) as $co) {
            $src[(string) $co] = KhoAnhNgay::url($anh, (int) $co);
        }

        return [
            'title' => (string) $chon($anh->title_vi, $anh->title_en),
            'place' => $anh->place,
            'alt' => (string) $chon($anh->alt_vi, $anh->alt_en),
            'src' => $src,
            'width' => $anh->width,
            'height' => $anh->height,
            'focus' => ['x' => $anh->focus_x, 'y' => $anh->focus_y],
            'words' => $tu->map(fn (DailyPhotoWord $w) => [
                'front' => $w->front,
                'meaning' => (string) $chon($w->meaning_vi, $w->meaning_en),
                'x' => $w->x,
                'y' => $w->y,
                // Vật là nhân vật của ảnh thì nhãn đứng cạnh nó: chỗ của mép nhãn gần vật; null: nhãn đứng ngay trên vật
                'label' => $w->label_x !== null && $w->label_y !== null ? ['x' => $w->label_x, 'y' => $w->label_y] : null,
                'main' => $w->id === $chinh,
            ])->values()->all(),
        ];
    }

    /** @return array<string, mixed>|null Gói của ảnh hôm nay kèm 'day', nhớ đệm 10 phút. */
    public static function homNay(int $ngay, string $tieng): ?array
    {
        $tieng = $tieng === 'vi' ? 'vi' : 'en';

        return Cache::remember(self::khoa($ngay, $tieng), 600, function () use ($ngay, $tieng): ?array {
            $anh = self::cuaNgay($ngay);

            return $anh === null ? null : ['day' => $ngay] + self::goi($anh, $tieng);
        });
    }

    /** Quên bộ nhớ đệm của mấy ngày quanh hôm nay (đủ rộng cho mọi múi giờ). */
    public static function xoaNho(): void
    {
        $homNay = self::ngayCua(time(), 'UTC');

        for ($i = -2; $i <= 16; $i++) {
            foreach (['vi', 'en'] as $t) {
                Cache::forget(self::khoa(self::congNgay($homNay, $i), $t));
            }
        }
    }

    private static function khoa(int $ngay, string $tieng): string
    {
        return "anh-ngay:{$ngay}:{$tieng}";
    }
}
