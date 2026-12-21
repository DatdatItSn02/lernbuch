<?php

namespace App\Support\AnhTu;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;

/**
 * Kho file ảnh chụp thật của thẻ từ (ổ anh-tu = public/anh-tu, trên máy chủ nối vào shared/anh-tu).
 * Mỗi ảnh hai file JPEG cùng một khung cho mọi thẻ: <mã>.jpg 640 x 480 (4:3, ảnh thẻ) và <mã>-v.jpg 96 x 96 (vuông, danh sách),
 * cắt quanh điểm giữ; không có GD thì cả hai là file gốc. Thẻ lưu image = p-<mã>.
 * Sổ file là bảng media_assets (kind image, disk anh-tu, hash là sha1 nội dung file tải về). docs/ke-hoach-anh-tu-vung.md.
 */
final class KhoAnhTu
{
    public const O = 'anh-tu';

    public const TIEN_TO = 'p-';

    /** Chỉ cho test: ép coi như có hay không có GD. */
    public static ?bool $gdThu = null;

    public static function coGd(): bool
    {
        return self::$gdThu ?? (extension_loaded('gd') && function_exists('imagecreatefromstring'));
    }

    public static function tranByte(): int
    {
        return (int) config('anh_tu.tran_mb') * 1048576;
    }

    public static function daDung(): int
    {
        return (int) DB::table('media_assets')->where('kind', 'image')->where('disk', self::O)->sum('bytes');
    }

    /** Giấy phép có thuộc nhóm không buộc ghi tên (CC0, phạm vi công cộng) không. */
    public static function giayPhepDuoc(?string $ten): bool
    {
        $ten = mb_strtolower(trim((string) $ten));

        return $ten !== '' && collect((array) config('anh_tu.giay_phep'))->contains(fn ($g) => str_starts_with($ten, (string) $g));
    }

    /** Mã ảnh (phần sau p-) từ nội dung file gốc. */
    public static function ma(string $noiDung): string
    {
        return substr(sha1($noiDung), 0, 16);
    }

    /** Đường dẫn công khai: ảnh thẻ 4:3, hoặc ảnh nhỏ vuông khi $nho; mã OpenMoji thì null. */
    public static function url(string $image, bool $nho = false): ?string
    {
        if (! str_starts_with($image, self::TIEN_TO)) {
            return null;
        }

        return Storage::disk(self::O)->url(substr($image, strlen(self::TIEN_TO)).($nho ? '-v' : '').'.jpg');
    }

    /**
     * Nhận nội dung một file JPEG: thu nhỏ, ghi file, ghi sổ media_assets (ảnh trùng nội dung thì dùng lại).
     * Lỗi thì ném InvalidArgumentException (câu tiếng Việt), không để lại file mới.
     *
     * @param  array{0?: int|float, 1?: int|float}  $tam  điểm giữ khi cắt, phần trăm [x, y]
     * @return array{ma: string, moi: bool}
     */
    public static function nhan(string $noiDung, ?int $nguonId, string $ghiChu, array $tam = [50, 50]): array
    {
        if (strlen($noiDung) > (int) config('anh_tu.file_toi_da_kb') * 1024) {
            throw new InvalidArgumentException(sprintf('Ảnh quá %d KB.', (int) config('anh_tu.file_toi_da_kb')));
        }

        $tt = @getimagesizefromstring($noiDung);

        if ($tt === false || $tt[2] !== IMAGETYPE_JPEG) {
            throw new InvalidArgumentException('Không phải ảnh JPEG.');
        }

        $hash = sha1($noiDung);
        $ma = self::ma($noiDung);
        $ten = "{$ma}.jpg";
        $cu = DB::table('media_assets')->where('kind', 'image')->where('hash', $hash)->first();

        if ($cu !== null && Storage::disk(self::O)->exists($ten) && Storage::disk(self::O)->exists("{$ma}-v.jpg")) {
            return ['ma' => $ma, 'moi' => false];
        }

        $tx = max(0, min(100, (float) ($tam[0] ?? 50)));
        $ty = max(0, min(100, (float) ($tam[1] ?? 50)));
        $lon = self::cat($noiDung, (int) config('anh_tu.rong'), (int) config('anh_tu.cao'), $tx, $ty);
        $nho = self::cat($noiDung, (int) config('anh_tu.vuong'), (int) config('anh_tu.vuong'), $tx, $ty);
        $tong = strlen($lon) + strlen($nho);

        if (self::daDung() + $tong > self::tranByte()) {
            throw new InvalidArgumentException(sprintf('Vượt trần %d MB của kho ảnh thẻ (đã dùng %.1f MB).', (int) config('anh_tu.tran_mb'), self::daDung() / 1048576));
        }

        if (! Storage::disk(self::O)->put($ten, $lon) || ! Storage::disk(self::O)->put("{$ma}-v.jpg", $nho)) {
            Storage::disk(self::O)->delete([$ten, "{$ma}-v.jpg"]);

            throw new InvalidArgumentException('Không ghi được file ảnh.');
        }

        $dong = ['disk' => self::O, 'path' => $ten, 'mime' => 'image/jpeg', 'bytes' => $tong, 'text_content' => mb_substr($ghiChu, 0, 600), 'source_id' => $nguonId];

        if ($cu === null) {
            DB::table('media_assets')->insert(['kind' => 'image', 'hash' => $hash, 'created_at' => time(), ...$dong]);
        } else {
            DB::table('media_assets')->where('id', $cu->id)->update($dong);
        }

        return ['ma' => $ma, 'moi' => true];
    }

    /**
     * Cắt ảnh về đúng khung $w x $h (lấy phần lớn nhất cùng tỉ lệ quanh điểm giữ rồi thu về khung). Không có GD thì trả nguyên file.
     */
    private static function cat(string $noiDung, int $w, int $h, float $tx, float $ty): string
    {
        if (! self::coGd()) {
            return $noiDung;
        }

        $nguon = @imagecreatefromstring($noiDung);

        if ($nguon === false) {
            throw new InvalidArgumentException('Không đọc được ảnh.');
        }

        [$rg, $cg] = [imagesx($nguon), imagesy($nguon)];
        $tiLe = $w / $h;
        [$cw, $ch] = $rg / $cg > $tiLe ? [(int) round($cg * $tiLe), $cg] : [$rg, (int) round($rg / $tiLe)];
        $x = (int) round(max(0, min($rg - $cw, $rg * $tx / 100 - $cw / 2)));
        $y = (int) round(max(0, min($cg - $ch, $cg * $ty / 100 - $ch / 2)));
        $dich = imagecreatetruecolor($w, $h);

        if ($dich === false || ! imagecopyresampled($dich, $nguon, 0, 0, $x, $y, $w, $h, $cw, $ch)) {
            throw new InvalidArgumentException('Không cắt được ảnh.');
        }

        ob_start();
        imagejpeg($dich, null, 82);

        return (string) ob_get_clean();
    }

    /** Xoá file ảnh và dòng sổ khi không còn thẻ nào dùng mã này. */
    public static function donNeuThua(string $image): void
    {
        if (! str_starts_with($image, self::TIEN_TO) || DB::table('cards')->where('image', $image)->exists()) {
            return;
        }

        $ma = substr($image, strlen(self::TIEN_TO));
        $ten = "{$ma}.jpg";
        Storage::disk(self::O)->delete([$ten, "{$ma}-v.jpg"]);
        DB::table('media_assets')->where('kind', 'image')->where('disk', self::O)->where('path', $ten)->delete();
    }
}
