<?php

namespace App\Support\NhapLernweb;

use RuntimeException;

/**
 * Bản tiếng Việt của động từ trong gói cum-tu (docs/viec-moi-tieng.md, bước 6): database/data/lernweb-vi/dong-tu.jsonl, mỗi dòng một động từ:
 *   k     mã động từ trong dữ liệu gốc (V-0001)
 *   de    nguyên mẫu trong dữ liệu gốc: khác thì bỏ qua dòng đó (mẫu thử dùng lại mã thì không bị đụng)
 *   vi    nghĩa tiếng Việt
 *   vd    {de, vi}: câu ví dụ trong dữ liệu gốc và bản dịch; câu Đức khác thì không lấy bản dịch
 *   note  ghi chú tiếng Anh thay cho ghi chú gốc (tuỳ chọn; dữ liệu gốc có chỗ lẫn chữ Việt)
 * Ghi chú ngữ pháp và nghĩa của mẫu giới từ dịch theo chuỗi ở gói ban-dich (database/data/ban-dich/vi/dong-tu.jsonl).
 *
 * @phpstan-type DongTuViet array{de: string, vi: string, vd: array{de: string, vi: string}, note?: string}
 */
final class DocDongTuVi
{
    /** @return array<string, DongTuViet> mã động từ → dòng; không đặt đường dẫn thì rỗng, có mà file thiếu hay hỏng thì dừng */
    public static function doc(?string $thuMuc): array
    {
        if ($thuMuc === null || $thuMuc === '') {
            return [];
        }

        $tep = rtrim($thuMuc, '/\\').'/dong-tu.jsonl';

        if (! is_file($tep)) {
            throw new RuntimeException("Không thấy file dong-tu.jsonl trong \"{$thuMuc}\".");
        }

        $ra = [];

        foreach (NhapLernweb::docJsonl($tep) as $so => $d) {
            $loi = self::loi($d) ?? (isset($ra[$d['k'] ?? '']) ? 'mã trùng' : null);

            if ($d === null || $loi !== null) {
                throw new RuntimeException("dong-tu.jsonl dòng {$so}: {$loi}.");
            }

            $ra[$d['k']] = array_diff_key($d, ['k' => 0]);
        }

        return $ra;
    }

    /** @param  array<string, mixed>|null  $d */
    private static function loi(?array $d): ?string
    {
        $chu = fn (mixed $v, int $dai): bool => is_string($v) && $v !== '' && trim($v) === $v && mb_strlen($v) <= $dai;

        return match (true) {
            $d === null => 'không đọc được JSON',
            ! is_string($d['k'] ?? null) || preg_match('/^V-\d{4}$/', $d['k']) !== 1 => 'k không phải mã động từ (V-0001)',
            array_diff_key($d, ['k' => 0, 'de' => 0, 'vi' => 0, 'vd' => 0, 'note' => 0]) !== [] => 'chỉ nhận k, de, vi, vd, note',
            ! $chu($d['de'] ?? null, 80) || ! $chu($d['vi'] ?? null, 500) => 'thiếu de hay vi (hoặc quá dài, có khoảng trắng ở hai đầu)',
            ! is_array($d['vd'] ?? null) || ! $chu($d['vd']['de'] ?? null, 600) || ! $chu($d['vd']['vi'] ?? null, 600) => 'vd phải có de và vi',
            isset($d['note']) && ! $chu($d['note'], 500) => 'note trống hay quá 500 ký tự',
            default => null,
        };
    }
}
