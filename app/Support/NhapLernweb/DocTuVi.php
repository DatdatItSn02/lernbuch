<?php

namespace App\Support\NhapLernweb;

use App\Support\MeoGiong;
use App\Support\NoiDung;
use RuntimeException;

/**
 * Đọc và kiểm các file tu-*.jsonl của gói tu-vi (database/data/lernweb-vi, docs/viec-hoan-thien-a1-a2.md chặng 3, docs/viec-moi-tieng.md):
 * nghĩa tiếng Việt, câu ví dụ có bản dịch, mẹo giống từ của thẻ. Mỗi dòng một thẻ:
 *   k   mã thẻ (card_key): từ khoá học lw-v-00020-1, lw-x-…; mẫu giới từ lw-g-0001; từ theo chủ đề lw-s-<20 chữ số hex>; câu giao tiếp lw-p-0001
 *   de  mặt trước của thẻ, để chắc bản dịch gắn đúng thẻ
 *   vi  nghĩa
 *   vd  câu ví dụ {de, en (tuỳ chọn), vi} (tuỳ chọn): thẻ chưa có câu này thì gói thêm; câu gói thêm phải có en để giao diện tiếng Anh đủ
 *   cau câu đang có ở thẻ [{de, vi}] (tuỳ chọn): chỉ gắn bản dịch tiếng Việt, không thêm câu
 *   meo mẹo giống từ, dạng của MeoGiong (tuỳ chọn, chỉ ở danh từ có mạo từ)
 * Hàm thuần, không đụng database.
 *
 * @phpstan-type CauTuVi array{de: string, vi: string, en?: string}
 * @phpstan-type DongTuVi array{de: string, vi: string, vd: CauTuVi|null, cau: list<CauTuVi>, meo: array<string, string|bool>|null}
 */
final class DocTuVi
{
    private const KHOA = ['k' => 0, 'de' => 0, 'vi' => 0, 'vd' => 0, 'cau' => 0, 'meo' => 0];

    /** @return array{0: array<string, DongTuVi>, 1: list<string>} mã thẻ → dòng; các lỗi */
    public static function doc(string $thuMuc): array
    {
        $tep = glob(rtrim($thuMuc, '/\\').'/tu-*.jsonl') ?: [];

        if ($tep === []) {
            throw new RuntimeException("Không thấy file tu-*.jsonl trong \"{$thuMuc}\".");
        }

        $ra = [];
        $loi = [];

        foreach ($tep as $t) {
            foreach (NhapLernweb::docJsonl($t) as $so => $d) {
                $cho = basename($t)." dòng {$so}";

                if ($d === null) {
                    $loi[] = "{$cho}: không đọc được JSON.";

                    continue;
                }

                $k = is_string($d['k'] ?? null) ? $d['k'] : '';
                $loiDong = self::loi($d, $k);

                if (isset($ra[$k])) {
                    $loiDong[] = 'mã thẻ trùng';
                }

                if ($loiDong !== []) {
                    $loi[] = "{$cho}".($k !== '' ? " ({$k})" : '').': '.implode('; ', $loiDong).'.';

                    continue;
                }

                $ra[$k] = [
                    'de' => trim($d['de']), 'vi' => trim($d['vi']),
                    'vd' => isset($d['vd']) ? self::cau($d['vd']) : null,
                    'cau' => array_values(array_map(self::cau(...), $d['cau'] ?? [])),
                    'meo' => isset($d['meo']) ? MeoGiong::doc($d['meo']) : null,
                ];
            }
        }

        return [$ra, $loi];
    }

    /**
     * @param  array<string, string>  $c
     * @return CauTuVi
     */
    private static function cau(array $c): array
    {
        return ['de' => trim($c['de']), 'vi' => trim($c['vi']), ...(isset($c['en']) ? ['en' => trim($c['en'])] : [])];
    }

    /**
     * @param  array<string, mixed>  $d
     * @return list<string>
     */
    private static function loi(array $d, string $k): array
    {
        $loi = [];
        $chu = fn (mixed $v, int $dai): bool => is_string($v) && trim($v) !== '' && mb_strlen(trim($v)) <= $dai;

        if (preg_match('/^lw-(?:[vx]-\d+-\d+|[gp]-\d+|s-[0-9a-f]{20})$/', $k) !== 1) {
            $loi[] = 'k không phải mã thẻ từ (lw-v-…, lw-x-…, lw-g-…, lw-s-…, lw-p-…)';
        }

        if (! $chu($d['de'] ?? null, 500)) {
            $loi[] = 'thiếu de';
        }

        if (! $chu($d['vi'] ?? null, 500)) {
            $loi[] = 'vi trống hay quá 500 ký tự';
        }

        $laCau = fn (mixed $c, bool $coEn): bool => is_array($c) && $chu($c['de'] ?? null, 600) && $chu($c['vi'] ?? null, 600)
            && (! array_key_exists('en', $c) || ($coEn && $chu($c['en'], 600)));

        if (isset($d['vd']) && ! $laCau($d['vd'], true)) {
            $loi[] = 'vd phải có de và vi (en tuỳ chọn), mỗi câu tối đa 600 ký tự';
        }

        if (isset($d['cau'])) {
            $cau = is_array($d['cau']) && array_is_list($d['cau']) && $d['cau'] !== [] ? $d['cau'] : [null];

            if (array_filter($cau, fn (mixed $c) => ! $laCau($c, false)) !== []) {
                $loi[] = 'cau phải là danh sách {de, vi}, mỗi câu tối đa 600 ký tự';
            }
        }

        if (isset($d['meo'])) {
            $meo = MeoGiong::doc($d['meo']);
            $mao = is_string($d['de'] ?? null) ? explode(' ', trim($d['de']))[0] : '';

            if ($meo === null) {
                $loi[] = 'meo sai dạng';
            } elseif (! in_array($mao, NoiDung::MAO_TU, true)) {
                $loi[] = 'meo chỉ dùng cho danh từ có mạo từ der, die, das';
            } elseif (($meo['usual'] ?? null) === $mao) {
                $loi[] = "meo ngoại lệ nhưng đuôi này vốn là {$mao}";
            }
        }

        if (($la = array_diff_key($d, self::KHOA)) !== []) {
            $loi[] = 'khoá lạ '.implode(', ', array_keys($la));
        }

        return $loi;
    }
}
