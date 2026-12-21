<?php

namespace App\Support\AnhTu;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;

/**
 * Kho file ảnh chụp thật của thẻ từ (ổ anh-tu = public/anh-tu, trên máy chủ nối vào shared/anh-tu).
 * Mỗi ảnh một file JPEG <mã>.jpg rộng tối đa anh_tu.rong (có GD thì thu nhỏ, không có thì giữ nguyên). Thẻ lưu image = p-<mã>.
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

    public static function url(string $image): ?string
    {
        return str_starts_with($image, self::TIEN_TO) ? Storage::disk(self::O)->url(substr($image, strlen(self::TIEN_TO)).'.jpg') : null;
    }

    /**
     * Nhận nội dung một file JPEG: thu nhỏ, ghi file, ghi sổ media_assets (ảnh trùng nội dung thì dùng lại).
     * Lỗi thì ném InvalidArgumentException (câu tiếng Việt), không để lại file mới.
     *
     * @return array{ma: string, moi: bool}
     */
    public static function nhan(string $noiDung, ?int $nguonId, string $ghiChu): array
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

        if ($cu !== null && Storage::disk(self::O)->exists($ten)) {
            return ['ma' => $ma, 'moi' => false];
        }

        $file = self::thuNho($noiDung, (int) $tt[0], (int) $tt[1]);

        if (self::daDung() + strlen($file) > self::tranByte()) {
            throw new InvalidArgumentException(sprintf('Vượt trần %d MB của kho ảnh thẻ (đã dùng %.1f MB).', (int) config('anh_tu.tran_mb'), self::daDung() / 1048576));
        }

        if (! Storage::disk(self::O)->put($ten, $file)) {
            throw new InvalidArgumentException('Không ghi được file ảnh.');
        }

        $dong = ['disk' => self::O, 'path' => $ten, 'mime' => 'image/jpeg', 'bytes' => strlen($file), 'text_content' => mb_substr($ghiChu, 0, 600), 'source_id' => $nguonId];

        if ($cu === null) {
            DB::table('media_assets')->insert(['kind' => 'image', 'hash' => $hash, 'created_at' => time(), ...$dong]);
        } else {
            DB::table('media_assets')->where('id', $cu->id)->update($dong);
        }

        return ['ma' => $ma, 'moi' => true];
    }

    private static function thuNho(string $noiDung, int $rong, int $cao): string
    {
        $dich = (int) config('anh_tu.rong');

        if (! self::coGd() || $rong <= $dich) {
            return $noiDung;
        }

        $nguon = @imagecreatefromstring($noiDung);

        if ($nguon === false) {
            throw new InvalidArgumentException('Không đọc được ảnh.');
        }

        $nho = imagescale($nguon, $dich, max(1, (int) round($cao * $dich / $rong)), IMG_BICUBIC);

        if ($nho === false) {
            throw new InvalidArgumentException('Không thu nhỏ được ảnh.');
        }

        ob_start();
        imagejpeg($nho, null, 82);

        return (string) ob_get_clean();
    }

    /** Xoá file ảnh và dòng sổ khi không còn thẻ nào dùng mã này. */
    public static function donNeuThua(string $image): void
    {
        if (! str_starts_with($image, self::TIEN_TO) || DB::table('cards')->where('image', $image)->exists()) {
            return;
        }

        $ten = substr($image, strlen(self::TIEN_TO)).'.jpg';
        Storage::disk(self::O)->delete($ten);
        DB::table('media_assets')->where('kind', 'image')->where('disk', self::O)->where('path', $ten)->delete();
    }
}
