<?php

namespace App\Support\PhatAm;

/**
 * Kết quả nhận chữ từ ghi âm (G5 tuần 7): trangThai ok (có chữ), empty (không nghe ra), error (nhà cung cấp lỗi);
 * lyDo như KetQuaCham; daGui: âm thanh đã thật sự gửi đi chưa (để tính giây của tháng).
 */
final class KetQuaNhanChu
{
    public const OK = 'ok';

    public const RONG = 'empty';

    public const LOI = 'error';

    public function __construct(
        public readonly string $trangThai,
        public readonly string $chu = '',
        public readonly ?string $lyDo = null,
        public readonly bool $daGui = true,
        public readonly int $ms = 0,
    ) {}

    public static function co(string $chu, int $ms = 0): self
    {
        return new self(self::OK, $chu, ms: $ms);
    }

    public static function rong(string $lyDo, bool $daGui = true, int $ms = 0): self
    {
        return new self(self::RONG, '', $lyDo, $daGui, $ms);
    }

    public static function loi(string $lyDo, bool $daGui = true, int $ms = 0): self
    {
        return new self(self::LOI, '', $lyDo, $daGui, $ms);
    }

    public function voiMs(int $ms): self
    {
        return new self($this->trangThai, $this->chu, $this->lyDo, $this->daGui, $ms);
    }
}
