<?php

namespace App\Support\Nghe\PhuDe;

/**
 * Kết quả một lần lấy phụ đề. trangThai: ok, none (không có phụ đề), video (không xem được), limit (nhà cung cấp báo hết lượt
 * hoặc gọi quá nhanh), config (khoá hoặc gói hỏng), error. luot: số lượt đã tốn ở nhà cung cấp.
 */
final readonly class KetQuaPhuDe
{
    public const TRANG_THAI = ['ok', 'none', 'video', 'limit', 'config', 'error'];

    /** @param list<array{start_ms: int, end_ms: int|null, text: string}> $manh */
    public function __construct(
        public string $trangThai,
        public ?string $ngonNgu = null,
        public array $manh = [],
        public int $luot = 0,
    ) {}

    /** @param list<array{start_ms: int, end_ms: int|null, text: string}> $manh */
    public static function ok(string $ngonNgu, array $manh): self
    {
        return new self('ok', $ngonNgu, $manh, 1);
    }

    public static function loi(string $trangThai, int $luot = 0): self
    {
        return new self($trangThai, null, [], $luot);
    }
}
