<?php

namespace App\Support\ThanhToan;

use BaconQrCode\Common\ErrorCorrectionLevel;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;
use InvalidArgumentException;

/**
 * Mã VietQR chuyển khoản (chuẩn EMVCo của NAPAS) dựng ngay trên máy chủ, không gọi dịch vụ ngoài (G4 tuần 3).
 * Mỗi trường: mã 2 số + độ dài 2 số + giá trị; cuối là CRC-16/CCITT-FALSE của cả chuỗi kể cả "6304".
 */
final class VietQr
{
    /** BIN ngân hàng → tên hiện cho người mua. */
    public const NGAN_HANG = [
        '970416' => 'ACB',
        '970422' => 'MBBank',
        '970403' => 'Sacombank',
        '970415' => 'VietinBank',
        '970423' => 'TPBank',
        '970432' => 'VPBank',
        '970418' => 'BIDV',
        '970452' => 'KienlongBank',
        '970426' => 'MSB',
        '970448' => 'OCB',
        '970436' => 'Vietcombank',
        '970424' => 'Shinhan Bank',
    ];

    public static function noiDung(string $bin, string $soTk, int $soTien, string $ghiChu): string
    {
        if (! array_key_exists($bin, self::NGAN_HANG)) {
            throw new InvalidArgumentException('BIN ngân hàng lạ');
        }

        if ($soTien <= 0) {
            throw new InvalidArgumentException('Số tiền phải lớn hơn 0');
        }

        foreach ([$soTk, $ghiChu] as $chu) {
            if ($chu === '' || preg_match('/^[\x20-\x7E]+$/', $chu) !== 1 || strlen($chu) > 99) {
                throw new InvalidArgumentException('Chỉ nhận chữ ASCII');
            }
        }

        $nguoiNhan = self::truong('00', $bin).self::truong('01', $soTk);
        $chuyenKhoan = self::truong('00', 'A000000727').self::truong('01', $nguoiNhan).self::truong('02', 'QRIBFTTA');
        $chuoi = self::truong('00', '01').self::truong('01', '12').self::truong('38', $chuyenKhoan).self::truong('53', '704')
            .self::truong('54', (string) $soTien).self::truong('58', 'VN').self::truong('62', self::truong('08', $ghiChu)).'6304';

        return $chuoi.self::crc($chuoi);
    }

    /** CRC-16/CCITT-FALSE: khởi đầu 0xFFFF, đa thức 0x1021, không đảo bit; 4 chữ hex hoa. */
    public static function crc(string $chuoi): string
    {
        $crc = 0xFFFF;

        for ($i = 0, $n = strlen($chuoi); $i < $n; $i++) {
            $crc ^= ord($chuoi[$i]) << 8;

            for ($b = 0; $b < 8; $b++) {
                $crc = ($crc & 0x8000) !== 0 ? (($crc << 1) ^ 0x1021) & 0xFFFF : ($crc << 1) & 0xFFFF;
            }
        }

        return sprintf('%04X', $crc);
    }

    /** Mức sửa lỗi H (chịu che khoảng 30%): biểu tượng ngân hàng đặt giữa mã (giao diện L, đợt 17b) vẫn quét được. */
    public static function svg(string $noiDung): string
    {
        return (new Writer(new ImageRenderer(new RendererStyle(240, 2), new SvgImageBackEnd)))->writeString($noiDung, ecLevel: ErrorCorrectionLevel::H());
    }

    /**
     * Logo ngân hàng nếu có file (public/anh/ngan-hang/, lấy từ danh bạ VietQR): logo ngang và biểu tượng tròn đặt giữa mã.
     *
     * @return array{wide: string, round: string|null}|null
     */
    public static function logo(string $bin): ?array
    {
        if (preg_match('/^\d{6}$/', $bin) !== 1 || ! is_file(public_path("anh/ngan-hang/{$bin}.png"))) {
            return null;
        }

        return ['wide' => "/anh/ngan-hang/{$bin}.png", 'round' => is_file(public_path("anh/ngan-hang/{$bin}-tron.png")) ? "/anh/ngan-hang/{$bin}-tron.png" : null];
    }

    private static function truong(string $ma, string $giaTri): string
    {
        return $ma.sprintf('%02d', strlen($giaTri)).$giaTri;
    }
}
