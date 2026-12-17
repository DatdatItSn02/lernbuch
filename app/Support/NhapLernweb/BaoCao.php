<?php

namespace App\Support\NhapLernweb;

/** Báo cáo của một lần chạy app:nhap-lernweb (chạy thử hay ghi). */
final class BaoCao
{
    /** @var array<string, int> số đếm theo mục (đọc được, theo cấp…) */
    public array $so = [];

    /** @var array<string, array{tao: int, sua: int, giu: int}> */
    public array $ghi = [];

    /** @var list<string> */
    public array $nguon = [];

    /** @var list<string> */
    public array $canhBao = [];

    /** @var list<string> */
    public array $loi = [];

    public bool $daGhiVao = false;

    public function __construct(public readonly string $goi, public readonly string $thuMuc) {}

    public function dem(string $muc, int $them = 1): void
    {
        $this->so[$muc] = ($this->so[$muc] ?? 0) + $them;
    }

    public function ghiNhan(string $muc, int $tao, int $sua, int $giu): void
    {
        $g = $this->ghi[$muc] ?? ['tao' => 0, 'sua' => 0, 'giu' => 0];
        $this->ghi[$muc] = ['tao' => $g['tao'] + $tao, 'sua' => $g['sua'] + $sua, 'giu' => $g['giu'] + $giu];
    }

    public function coLoi(): bool
    {
        return $this->loi !== [];
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [
            'goi' => $this->goi, 'thu_muc' => $this->thuMuc, 'so' => $this->so, 'ghi' => $this->ghi, 'nguon' => $this->nguon,
            'canh_bao' => $this->canhBao, 'loi' => $this->loi, 'da_ghi' => $this->daGhiVao,
        ];
    }
}
