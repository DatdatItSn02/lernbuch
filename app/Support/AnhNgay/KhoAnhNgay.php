<?php

namespace App\Support\AnhNgay;

use App\Models\DailyPhoto;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Throwable;

/**
 * Kho file của ảnh mỗi ngày (ổ anh-ngay = public/anh-ngay, trên máy chủ nối vào shared/anh-ngay).
 * Có GD thì mỗi ảnh có ba cỡ <gốc>-1920.jpg, -960.jpg, -480.jpg; không có GD thì một file <gốc>.jpg nguyên bản.
 */
final class KhoAnhNgay
{
    public const O = 'anh-ngay';

    /** Chỉ cho test: ép coi như có hay không có GD. */
    public static ?bool $gdThu = null;

    public static function coGd(): bool
    {
        return self::$gdThu ?? (extension_loaded('gd') && function_exists('imagecreatefromstring'));
    }

    public static function tranByte(): int
    {
        return (int) config('anh_ngay.tran_mb') * 1048576;
    }

    /** Tổng dung lượng các ảnh còn trong kho (cả ảnh đã tắt, chưa xoá). */
    public static function daDung(): int
    {
        return (int) DB::table('daily_photos')->whereNull('deleted_at')->sum('bytes');
    }

    /**
     * Nhận nội dung một file JPEG cho ảnh: tạo các file mới, ghi kích thước, xoá file cũ.
     * Lỗi thì ném InvalidArgumentException (câu tiếng Việt), không để lại file mới, bản ghi không đổi.
     */
    public static function nhan(DailyPhoto $anh, string $noiDung): void
    {
        if (strlen($noiDung) > (int) config('anh_ngay.file_toi_da_kb') * 1024) {
            throw new InvalidArgumentException(sprintf('Ảnh quá %d MB.', intdiv((int) config('anh_ngay.file_toi_da_kb'), 1024)));
        }

        $tt = @getimagesizefromstring($noiDung);

        if ($tt === false || ($tt[2] ?? null) !== IMAGETYPE_JPEG) {
            throw new InvalidArgumentException('Không phải ảnh JPEG.');
        }

        [$rongGoc, $caoGoc] = [(int) $tt[0], (int) $tt[1]];
        $goc = 'p'.$anh->id.'-'.Str::lower(Str::random(8));
        $tep = self::taoTep($goc, $noiDung, $rongGoc, $caoGoc);
        $tong = array_sum(array_map('strlen', $tep['file']));

        if (self::daDung() - $anh->bytes + $tong > self::tranByte()) {
            throw new InvalidArgumentException(sprintf('Vượt trần %d MB của kho ảnh mỗi ngày (đã dùng %.1f MB).', (int) config('anh_ngay.tran_mb'), self::daDung() / 1048576));
        }

        $o = Storage::disk(self::O);
        $daGhi = [];

        try {
            foreach ($tep['file'] as $ten => $bytes) {
                if (! $o->put($ten, $bytes)) {
                    throw new InvalidArgumentException('Không ghi được file ảnh.');
                }
                $daGhi[] = $ten;
            }
        } catch (Throwable $e) {
            $o->delete($daGhi);

            throw $e instanceof InvalidArgumentException ? $e : new InvalidArgumentException('Không ghi được file ảnh.', 0, $e);
        }

        self::xoaFile($anh);
        $anh->forceFill(['file' => $goc, 'has_sizes' => $tep['co'], 'width' => $tep['rong'], 'height' => $tep['cao'], 'bytes' => $tong])->save();
    }

    /**
     * @return array{file: array<string, string>, co: bool, rong: int, cao: int}
     */
    private static function taoTep(string $goc, string $noiDung, int $rong, int $cao): array
    {
        if (! self::coGd()) {
            return ['file' => ["{$goc}.jpg" => $noiDung], 'co' => false, 'rong' => $rong, 'cao' => $cao];
        }

        $nguon = @imagecreatefromstring($noiDung);

        if ($nguon === false) {
            throw new InvalidArgumentException('Không đọc được ảnh.');
        }

        $file = [];
        $lon = null;

        try {
            foreach ((array) config('anh_ngay.co') as $co) {
                $w = min((int) $co, $rong);
                $h = max(1, (int) round($cao * $w / $rong));
                $dich = $w === $rong ? $nguon : imagescale($nguon, $w, $h, IMG_BICUBIC);

                if ($dich === false) {
                    throw new InvalidArgumentException('Không thu nhỏ được ảnh.');
                }

                ob_start();
                imagejpeg($dich, null, 82);
                $file["{$goc}-{$co}.jpg"] = (string) ob_get_clean();
                $lon ??= [$w, $h];
            }
        } finally {
            unset($nguon);
        }

        $lon ??= [$rong, $cao];

        return ['file' => $file, 'co' => true, 'rong' => $lon[0], 'cao' => $lon[1]];
    }

    /** Đường dẫn công khai của ảnh ở một cỡ; chưa có ảnh thì null. */
    public static function url(DailyPhoto $anh, int $co): ?string
    {
        if (blank($anh->file)) {
            return null;
        }

        return Storage::disk(self::O)->url($anh->has_sizes ? "{$anh->file}-{$co}.jpg" : "{$anh->file}.jpg");
    }

    public static function xoaFile(DailyPhoto $anh): void
    {
        if (blank($anh->file)) {
            return;
        }

        $ten = array_map(fn ($c) => "{$anh->file}-{$c}.jpg", (array) config('anh_ngay.co'));
        Storage::disk(self::O)->delete([...$ten, "{$anh->file}.jpg"]);
    }
}
