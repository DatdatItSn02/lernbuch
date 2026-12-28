<?php

namespace App\Support\NhapLernweb;

use App\Support\BanDichAnh;
use App\Support\DichMay\KhoBanDich;
use RuntimeException;

/**
 * Đọc và kiểm bản dịch của nội dung soạn bằng tiếng Anh (database/data/ban-dich/<tiếng>/*.jsonl, docs/viec-moi-tieng.md bước 5). Mỗi dòng một
 * mảnh chữ (xem BanDichAnh), ba dạng:
 *   {"en": "…", "vi": "…"}               chữ trơn, chữ của một dòng markdown, cả hàng của bảng ("a | b | c")
 *   {"de": "…", "en": "…", "vi": "…"}    câu tiếng Đức kèm bản tiếng Anh (hội thoại): bản dịch theo cả hai câu, vì "How are you?" của du và của Sie khác nhau
 *   {"de": "…", "en": "note", "vi": "…"} ghi chú tiếng Đức của thẻ từ (BanDichAnh::ghiChu); vi là cả dòng sẽ hiện, "zu Fuß gehen = đi bộ"
 * Khoá thứ hai mang tên thư mục (vi). Hàm thuần, không đụng database.
 *
 * @phpstan-type DongBanDich array{goc: string, dich: string, tep: string}
 */
final class DocBanDich
{
    private const DAI = 4000;

    /**
     * @return array{0: array<string, DongBanDich>, 1: list<string>} mã băm của chữ gốc → dòng; các lỗi
     */
    public static function doc(string $thuMuc, string $tieng): array
    {
        $tep = glob(rtrim($thuMuc, '/\\')."/{$tieng}/*.jsonl") ?: [];

        if ($tep === []) {
            throw new RuntimeException("Không thấy file .jsonl nào trong \"{$thuMuc}/{$tieng}\".");
        }

        $ra = [];
        $loi = [];

        foreach ($tep as $t) {
            $ten = basename($t, '.jsonl');

            foreach (NhapLernweb::docJsonl($t) as $so => $d) {
                $cho = basename($t)." dòng {$so}";
                $l = $d === null ? 'không đọc được JSON' : self::loi($d, $tieng);

                if ($l !== null) {
                    $loi[] = "{$cho}: {$l}.";

                    continue;
                }

                $goc = isset($d['de']) ? BanDichAnh::khoaCap($d['de'], $d['en']) : trim($d['en']);
                $khoa = KhoBanDich::khoa($goc);
                $dich = trim($d[$tieng]);

                if (isset($ra[$khoa])) {
                    if ($ra[$khoa]['dich'] !== $dich) {
                        $loi[] = "{$cho}: \"".mb_substr($goc, 0, 60)."\" đã có bản dịch khác ở {$ra[$khoa]['tep']}.";
                    }

                    continue;
                }

                $ra[$khoa] = ['goc' => $goc, 'dich' => $dich, 'tep' => $ten];
            }
        }

        return [$ra, $loi];
    }

    /** @param  array<string, mixed>  $d */
    private static function loi(array $d, string $tieng): ?string
    {
        foreach (['en', $tieng, ...(array_key_exists('de', $d) ? ['de'] : [])] as $k) {
            if (! is_string($d[$k] ?? null) || trim($d[$k]) === '' || mb_strlen($d[$k]) > self::DAI) {
                return "thiếu {$k} hoặc dài quá ".self::DAI.' ký tự';
            }

            if (str_contains($d[$k], "\n")) {
                return "{$k} có xuống dòng (mỗi mảnh là một dòng)";
            }
        }

        if (($la = array_diff_key($d, ['en' => 0, 'de' => 0, $tieng => 0])) !== []) {
            return 'khoá lạ '.implode(', ', array_keys($la));
        }

        if (trim($d['en']) === trim($d[$tieng])) {
            return 'bản dịch giống hệt chữ gốc';
        }

        // Hàng của bảng phải đủ số ô, dấu đậm và nghiêng phải đóng: thiếu là vỡ khung
        if (! isset($d['de']) && substr_count($d['en'], ' | ') !== substr_count($d[$tieng], ' | ')) {
            return 'số ô của hàng khác chữ gốc';
        }

        return substr_count($d[$tieng], '*') % 2 !== substr_count($d['en'], '*') % 2 ? 'dấu * không khớp chữ gốc' : null;
    }
}
