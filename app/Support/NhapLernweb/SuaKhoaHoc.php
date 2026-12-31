<?php

namespace App\Support\NhapLernweb;

use RuntimeException;

/**
 * Sửa nội dung khoá học đã được người dùng duyệt (docs/viec-hoan-thien-a1-a2.md chặng 2): database/data/lernweb-sua.json đè lên
 * file chương lúc đọc, dữ liệu gốc giữ nguyên. bo: mã câu ẩn đi; cau: đề, đáp án, đáp án thêm, lựa chọn; nhom: lời dặn, lựa chọn
 * chung của một bộ; doan: thay một đoạn chữ trong phần, khối hay câu. Chỉ áp dụng cho chương có đúng mã và số câu ở mục chuong (mẫu
 * thử dùng lại mã K01 thì không bị đụng; dữ liệu gốc đổi thì số mong đợi trong config lệch và lệnh tat-ca báo). Mã hay đoạn cũ không có trong chương: báo lỗi.
 */
final class SuaKhoaHoc
{
    /** @var list<string> lỗi của lần apDung gần nhất */
    public array $loi = [];

    /** @var array{sua_cau: int, sua_bo_bai: int, sua_doan: int, cau_an: int, giai_thich: int} số của lần apDung gần nhất */
    public array $so = self::KHONG;

    private const KHONG = ['sua_cau' => 0, 'sua_bo_bai' => 0, 'sua_doan' => 0, 'cau_an' => 0, 'giai_thich' => 0];

    /** @var array<string, true> mã đã gặp trong chương đang đọc */
    private array $gap = [];

    /**
     * @param  array<string, int>  $chuong  mã chương → số câu bài tập của dữ liệu gốc
     * @param  list<string>  $bo
     * @param  array<string, array{loi_dan?: string, lua_chon?: array<string, string>}>  $nhom
     * @param  array<string, array{q?: string, a?: string, them?: list<string>, lua_chon?: array<string, string>}>  $cau
     * @param  list<array{ma: string, cu: string, moi: string}>  $doan
     * @param  array<string, string>  $giai  mã câu → lời giải thích bằng tiếng Anh, hiện sau khi trả lời
     */
    private function __construct(
        private readonly array $chuong, private readonly array $bo, private readonly array $nhom, private readonly array $cau, private readonly array $doan,
        private readonly array $giai = [],
    ) {}

    /** Không có đường dẫn thì không sửa gì; có mà file thiếu hay hỏng thì dừng. $tepGiai: file lời giải thích (config lernweb.giai_thich). */
    public static function doc(?string $tep, ?string $tepGiai = null): self
    {
        if ($tep === null || $tep === '') {
            return new self([], [], [], [], []);
        }

        $d = self::json($tep);
        $giai = $tepGiai === null || $tepGiai === '' ? [] : (self::json($tepGiai)['cau'] ?? []);

        return new self($d['chuong'] ?? [], $d['bo'] ?? [], $d['nhom'] ?? [], $d['cau'] ?? [], $d['doan'] ?? [], $giai);
    }

    /** @return array<string, mixed> */
    private static function json(string $tep): array
    {
        $d = is_file($tep) ? json_decode((string) file_get_contents($tep), true) : null;

        if (! is_array($d)) {
            throw new RuntimeException('File sửa nội dung '.basename($tep).' thiếu hoặc không phải JSON hợp lệ.');
        }

        return $d;
    }

    /**
     * @param  array<string, mixed>  $d  file chương đã giải mã
     * @return array<string, mixed>
     */
    public function apDung(array $d): array
    {
        $this->loi = [];
        $this->so = self::KHONG;
        $this->gap = [];
        $ma = is_array($d['meta'] ?? null) ? (string) ($d['meta']['id'] ?? '') : '';

        if (! isset($this->chuong[$ma]) || ! is_array($d['sections'] ?? null) || self::soCau($d['sections']) !== $this->chuong[$ma]) {
            return $d;
        }

        foreach ($d['sections'] as $si => $s) {
            if (! is_array($s)) {
                continue;
            }

            $phan = sprintf('%s.S%02d', $ma, $si);
            $this->gap[$phan] = true;
            $dem = array_fill_keys(array_keys($this->doanCua($phan)), 0);
            $s = $this->thay($s, $this->doanCua($phan), $dem);

            foreach (is_array($s['blocks'] ?? null) ? $s['blocks'] : [] as $bi => $b) {
                if (is_array($b)) {
                    $s['blocks'][$bi] = $this->khoi($b);
                }
            }

            $this->kiemDoan($dem);
            $d['sections'][$si] = $s;
        }

        foreach ([...$this->bo, ...array_keys($this->nhom), ...array_keys($this->cau), ...array_keys($this->giai), ...array_column($this->doan, 'ma')] as $x) {
            if (str_starts_with($x, $ma.'.') && ! isset($this->gap[$x])) {
                $this->loi[] = "{$x}: file sửa có mã này mà chương không có.";
            }
        }

        $this->loi = array_values(array_unique($this->loi));

        return $d;
    }

    /** @param  array<int, mixed>  $phan */
    private static function soCau(array $phan): int
    {
        $n = 0;

        foreach ($phan as $s) {
            foreach (is_array($s) && is_array($s['blocks'] ?? null) ? $s['blocks'] : [] as $b) {
                foreach (is_array($b) && is_array($b['exercises'] ?? null) ? $b['exercises'] : [] as $g) {
                    $n += is_array($g) && is_array($g['items'] ?? null) ? count($g['items']) : 0;
                }
            }
        }

        return $n;
    }

    /** @return list<string> sig của câu cần ẩn trong các chương có mã đã cho */
    public function sigAn(string $chuong): array
    {
        return array_values(array_map(fn (string $m) => 'lw:'.$m, array_filter($this->bo, fn (string $m) => str_starts_with($m, $chuong.'.'))));
    }

    /**
     * @param  array<string, mixed>  $b
     * @return array<string, mixed>
     */
    private function khoi(array $b): array
    {
        $ma = (string) ($b['block_id'] ?? '');
        $this->gap[$ma] = true;
        $dem = array_fill_keys(array_keys($this->doanCua($ma)), 0);
        $b = $this->thay($b, $this->doanCua($ma), $dem);
        $this->kiemDoan($dem);

        foreach (is_array($b['exercises'] ?? null) ? $b['exercises'] : [] as $gi => $g) {
            if (! is_array($g)) {
                continue;
            }

            $maNhom = (string) ($g['group_id'] ?? '');
            $this->gap[$maNhom] = true;

            if (isset($this->nhom[$maNhom])) {
                $g['prompt'] = $this->nhom[$maNhom]['loi_dan'] ?? ($g['prompt'] ?? '');
                $g['group_options'] = $this->luaChon($maNhom, $g['group_options'] ?? null, $this->nhom[$maNhom]['lua_chon'] ?? []);
                $this->so['sua_bo_bai']++;
            }

            $giu = [];

            foreach (is_array($g['items'] ?? null) ? $g['items'] : [] as $i) {
                $maCau = is_array($i) ? (string) ($i['item_id'] ?? '') : '';
                $this->gap[$maCau] = true;

                if (in_array($maCau, $this->bo, true)) {
                    $this->so['cau_an']++;

                    continue;
                }

                $giu[] = is_array($i) ? $this->cau($maCau, $i) : $i;
            }

            $g['items'] = $giu;
            $b['exercises'][$gi] = $g;
        }

        return $b;
    }

    /**
     * @param  array<string, mixed>  $i
     * @return array<string, mixed>
     */
    private function cau(string $ma, array $i): array
    {
        if (isset($this->giai[$ma])) {
            $i['giai_thich'] = $this->giai[$ma];
            $this->so['giai_thich']++;
        }

        $doan = $this->doanCua($ma);
        $sp = is_array($i['answer_spec'] ?? null) ? $i['answer_spec'] : [];

        if ($doan !== []) {
            $dem = array_fill_keys(array_keys($doan), 0);

            foreach (['model_answer', 'candidates', 'model_variants'] as $c) {
                if (isset($sp[$c])) {
                    $sp[$c] = $this->chu($sp[$c], $doan, $dem);
                }
            }

            $this->kiemDoan($dem);
        }

        $s = $this->cau[$ma] ?? null;

        if ($s === null) {
            return $doan === [] ? $i : [...$i, 'answer_spec' => $sp];
        }

        $this->so['sua_cau']++;

        if (isset($s['q'])) {
            $i['q'] = $s['q'];

            if (isset($i['question_stem'])) {
                $i['question_stem'] = $s['q'];
            }
        }

        if (isset($s['lua_chon'])) {
            $i['options'] = $this->luaChon($ma, $i['options'] ?? null, $s['lua_chon']);
        }

        // Câu điền hai chỗ sửa thành một chỗ
        if (isset($s['a']) && ($sp['mode'] ?? null) === 'slot_tuple') {
            $sp = ['mode' => 'exact_candidates_with_manual_fallback', 'candidates' => []];
        }

        $cot = match ($sp['mode'] ?? null) {
            'exact_candidates_with_manual_fallback' => 'candidates',
            'manual_review' => 'model_variants',
            default => null,
        };

        if (isset($s['a'])) {
            match ($sp['mode'] ?? null) {
                'option_id', 'group_option_id' => $sp['correct_option_id'] = $s['a'],
                'boolean_label' => $sp['correct_label'] = $s['a'],
                'open_response' => $sp['model_answer'] = $s['a'],
                default => $cot !== null ? $sp[$cot] = [$s['a']] : $this->loi[] = "{$ma}: không đổi được đáp án của dạng này.",
            };
        }

        if (isset($s['them'])) {
            if ($cot === null) {
                $this->loi[] = "{$ma}: dạng này không nhận thêm đáp án.";
            } else {
                $sp[$cot] = [...(is_array($sp[$cot] ?? null) ? $sp[$cot] : []), ...$s['them']];
            }
        }

        $i['answer_spec'] = $sp;

        return $i;
    }

    /**
     * @param  array<string, string>  $moi
     */
    private function luaChon(string $ma, mixed $ds, array $moi): mixed
    {
        $id = is_array($ds) ? array_column($ds, 'id') : [];

        foreach (array_diff(array_map('strval', array_keys($moi)), array_map('strval', $id)) as $x) {
            $this->loi[] = "{$ma}: không có lựa chọn \"{$x}\" để sửa.";
        }

        return is_array($ds) ? array_map(fn ($o) => is_array($o) && isset($moi[(string) ($o['id'] ?? '')]) ? [...$o, 'text' => $moi[(string) $o['id']]] : $o, $ds) : $ds;
    }

    /** @return array<int, array{ma: string, cu: string, moi: string}> giữ số thứ tự trong file */
    private function doanCua(string $ma): array
    {
        return array_filter($this->doan, fn (array $x) => $x['ma'] === $ma);
    }

    /**
     * Thay chữ ở phần dẫn, các dòng và ngữ cảnh của bộ trong một phần hay một khối (không đụng câu bài tập).
     *
     * @param  array<string, mixed>  $o
     * @param  array<int, array{ma: string, cu: string, moi: string}>  $doan
     * @param  array<int, int>  $dem
     * @return array<string, mixed>
     */
    private function thay(array $o, array $doan, array &$dem): array
    {
        if ($doan === []) {
            return $o;
        }

        foreach (['intro', 'lines', 'context_markdown'] as $c) {
            if (isset($o[$c])) {
                $o[$c] = $this->chu($o[$c], $doan, $dem);
            }
        }

        foreach (['blocks', 'exercises'] as $c) {
            foreach (is_array($o[$c] ?? null) ? $o[$c] : [] as $k => $x) {
                if (is_array($x)) {
                    $o[$c][$k] = $this->thay($x, $doan, $dem);
                }
            }
        }

        return $o;
    }

    /**
     * Chuỗi hay danh sách dòng; dòng thay xong thành trống thì bỏ (để không gãy bảng).
     *
     * @param  array<int, array{ma: string, cu: string, moi: string}>  $doan
     * @param  array<int, int>  $dem
     */
    private function chu(mixed $v, array $doan, array &$dem): mixed
    {
        if (is_array($v)) {
            $ra = [];

            foreach ($v as $d) {
                $m = $this->chu($d, $doan, $dem);

                if ($m !== '' || $d === '') {
                    $ra[] = $m;
                }
            }

            return $ra;
        }

        if (! is_string($v)) {
            return $v;
        }

        foreach ($doan as $k => $x) {
            $v = str_replace($x['cu'], $x['moi'], $v, $n);
            $dem[$k] += $n;
        }

        return $v;
    }

    /** @param  array<int, int>  $dem */
    private function kiemDoan(array $dem): void
    {
        foreach ($dem as $k => $n) {
            $n > 0 ? $this->so['sua_doan']++ : $this->loi[] = "{$this->doan[$k]['ma']}: không thấy đoạn \"".mb_substr($this->doan[$k]['cu'], 0, 60).'" để sửa.';
        }
    }
}
