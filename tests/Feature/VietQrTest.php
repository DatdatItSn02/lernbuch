<?php

use App\Support\ThanhToan\VietQr;
use BaconQrCode\Common\ErrorCorrectionLevel;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;

// G4 tuần 3 (docs/viec-g4-tuan-3.md 1.2, mục tự kiểm 1): mã VietQR dựng trên máy chủ.

it('CRC-16/CCITT-FALSE đúng hai mẫu', function () {
    expect(VietQr::crc('123456789'))->toBe('29B1')
        ->and(VietQr::crc('00020101021138570010A00000072701270006970403011200110123456780208QRIBFTTA53037045802VN6304'))->toBe('F4E5');
});

it('chuỗi VietQR đúng từng ký tự ở hai mẫu', function () {
    expect(VietQr::noiDung('970422', '0123456789', 99000, 'LB2612090042'))
        ->toBe('00020101021238540010A00000072701240006970422011001234567890208QRIBFTTA53037045405990005802VN62160812LB261209004263046899')
        ->and(VietQr::noiDung('970416', '12345678', 1188000, 'LB2612310007'))
        ->toBe('00020101021238520010A000000727012200069704160108123456780208QRIBFTTA5303704540711880005802VN62160812LB261231000763046DC5');
});

it('svg trả ảnh SVG', function () {
    $svg = VietQr::svg(VietQr::noiDung('970422', '0123456789', 99000, 'LB2612090042'));
    expect(str_starts_with($svg, '<?xml') || str_starts_with($svg, '<svg'))->toBeTrue()->and($svg)->toContain('<svg');
});

it('lỗi: ghi chú có dấu, số tiền 0, BIN lạ, số tài khoản rỗng', function (string $bin, string $tk, int $tien, string $ghi) {
    expect(fn () => VietQr::noiDung($bin, $tk, $tien, $ghi))->toThrow(InvalidArgumentException::class);
})->with([
    'có dấu' => ['970422', '0123456789', 99000, 'LB2612090042 mua gói'],
    'tiền 0' => ['970422', '0123456789', 0, 'LB2612090042'],
    'BIN lạ' => ['123456', '0123456789', 99000, 'LB2612090042'],
    'tài khoản rỗng' => ['970422', '', 99000, 'LB2612090042'],
]);

// Giao diện L, đợt 17b: mã ở mức sửa lỗi H để biểu tượng ngân hàng che giữa mã vẫn quét được; logo theo file có thật.
it('svg dùng mức sửa lỗi H, khác mức mặc định L', function () {
    $chuoi = VietQr::noiDung('970422', '0123456789', 99000, 'LB2612090042');
    $ve = fn (ErrorCorrectionLevel $muc) => (new Writer(new ImageRenderer(new RendererStyle(240, 2), new SvgImageBackEnd)))->writeString($chuoi, ecLevel: $muc);
    expect(VietQr::svg($chuoi))->toBe($ve(ErrorCorrectionLevel::H()))->not->toBe($ve(ErrorCorrectionLevel::L()));
});

it('logo: BIN có file trả hai đường dẫn tới file có thật', function () {
    expect(VietQr::logo('970422'))->toBe(['wide' => '/anh/ngan-hang/970422.png', 'round' => '/anh/ngan-hang/970422-tron.png'])
        ->and(is_file(public_path('anh/ngan-hang/970422.png')))->toBeTrue();
});

it('lỗi: logo của BIN không có file, sai khuôn hay có đường dẫn là null', function (string $bin) {
    expect(VietQr::logo($bin))->toBeNull();
})->with(['không có file' => '123456', 'đi ngược thư mục' => '../x', 'rỗng' => '', 'dài' => '9704220']);
