<?php

namespace App\Support\NhapLernweb;

use RuntimeException;

/**
 * Sửa thẻ từ và thẻ mẫu giới từ của Lernweb (docs/viec-moi-tieng.md bước 2 và 3): database/data/lernweb-tu-sua.json đè lên thẻ do gói
 * tu-vung, tu-chu-de, cum-tu đọc được, trước khi ghi; dữ liệu gốc giữ nguyên. Khoá là mã thẻ, giá trị:
 *   de    mặt trước của thẻ trong dữ liệu gốc: khác thì bỏ qua dòng đó (mẫu thử dùng lại mã thì không bị đụng)
 *   en    nghĩa tiếng Anh mới (tuỳ chọn)
 *   note  ghi chú dùng từ mới (tuỳ chọn)
 *   vd    [{cu, de?, en}]: câu ví dụ cu (chữ Đức trong dữ liệu gốc) đổi thành de (bỏ trống: giữ câu Đức), bản tiếng Anh en
 * Mục bo (tuỳ chọn): tên bộ từ trong dữ liệu gốc → tên hiện ("Die Familie" → "Die Familie · Family"), cho các bộ dữ liệu gốc chỉ đặt tên tiếng Đức.
 * Số dòng áp dụng được vào báo cáo (sua_tu); lệnh tat-ca so với config lernweb.mong_doi nên dữ liệu gốc đổi thì biết.
 *
 * @phpstan-type DongSua array{de: string, en?: string, note?: string, vd?: list<array{cu: string, de?: string, en: string}>}
 */
final class SuaTu
{
    /**
     * @param  array<string, DongSua>  $tu
     * @param  array<string, string>  $bo
     */
    private function __construct(private readonly array $tu, private readonly array $bo = []) {}

    /** Không có đường dẫn thì không sửa gì; có mà file thiếu hay hỏng thì dừng. */
    public static function doc(?string $tep): self
    {
        if ($tep === null || $tep === '') {
            return new self([]);
        }

        $d = is_file($tep) ? json_decode((string) file_get_contents($tep), true) : null;

        if (! is_array($d) || ! is_array($d['tu'] ?? null)) {
            throw new RuntimeException('File sửa thẻ từ '.basename($tep).' thiếu hoặc không phải JSON hợp lệ.');
        }

        foreach ($d['tu'] as $k => $s) {
            if (($loi = self::loi((string) $k, $s)) !== null) {
                throw new RuntimeException('File sửa thẻ từ '.basename($tep).", {$k}: {$loi}.");
            }
        }

        $bo = $d['bo'] ?? [];

        if (! is_array($bo) || array_filter($bo, fn (mixed $v) => ! is_string($v) || trim($v) === '' || mb_strlen($v) > 160) !== []) {
            throw new RuntimeException('File sửa thẻ từ '.basename($tep).', mục bo: phải là tên gốc → tên mới, tối đa 160 ký tự.');
        }

        return new self($d['tu'], $bo);
    }

    /** Tên hiện của một bộ từ; không có trong file thì giữ tên gốc. */
    public function tenBo(string $ten): string
    {
        return $this->bo[$ten] ?? $ten;
    }

    /**
     * @param  list<array<string, mixed>>  $the  thẻ do bộ đọc dựng (xem GhiThe)
     * @return list<array<string, mixed>>
     */
    public function apDung(array $the, BaoCao $bc): array
    {
        $so = 0;

        foreach ($the as $i => $t) {
            $s = $this->tu[$t['card_key']] ?? null;

            if ($s === null || $s['de'] !== $t['front']) {
                continue;
            }

            $so++;
            $the[$i]['nghia'] = $s['en'] ?? $t['nghia'];

            if (isset($s['note'])) {
                $the[$i]['note'] = $s['note'];
            }

            foreach ($s['vd'] ?? [] as $v) {
                $cho = array_search($v['cu'], array_column($t['vi_du'], 'de'), true);

                if ($cho === false) {
                    $bc->loi[] = "{$t['card_key']} ({$t['front']}): file sửa thẻ từ có câu \"{$v['cu']}\" mà thẻ không có.";

                    continue;
                }

                $the[$i]['vi_du'][$cho] = ['de' => $v['de'] ?? $v['cu'], 'en' => $v['en']];
            }
        }

        if ($so > 0) {
            $bc->dem('sua_tu', $so);
        }

        return $the;
    }

    private static function loi(string $k, mixed $s): ?string
    {
        $chu = fn (mixed $v, int $dai): bool => is_string($v) && trim($v) === $v && $v !== '' && mb_strlen($v) <= $dai;

        if (preg_match('/^lw-(?:[vx]-\d+-\d+|g-\d+|s-[0-9a-f]{20})$/', $k) !== 1) {
            return 'không phải mã thẻ từ hay thẻ mẫu (lw-v-…, lw-x-…, lw-g-…, lw-s-…)';
        }

        if (! is_array($s) || ! $chu($s['de'] ?? null, 500)) {
            return 'thiếu de';
        }

        if (array_diff_key($s, ['de' => 0, 'en' => 0, 'note' => 0, 'vd' => 0]) !== [] || count($s) < 2) {
            return 'chỉ nhận en, note, vd (ít nhất một)';
        }

        if ((isset($s['en']) && ! $chu($s['en'], 500)) || (isset($s['note']) && ! $chu($s['note'], 500))) {
            return 'en, note phải là chữ, tối đa 500 ký tự, không có khoảng trắng ở hai đầu';
        }

        foreach (is_array($s['vd'] ?? []) ? $s['vd'] ?? [] : [null] as $v) {
            if (! is_array($v) || ! $chu($v['cu'] ?? null, 600) || ! $chu($v['en'] ?? null, 600) || (isset($v['de']) && ! $chu($v['de'], 600))) {
                return 'vd phải là danh sách {cu, de (tuỳ chọn), en}';
            }
        }

        return null;
    }
}
