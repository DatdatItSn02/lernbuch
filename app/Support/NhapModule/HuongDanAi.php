<?php

namespace App\Support\NhapModule;

use InvalidArgumentException;

/**
 * File hướng dẫn cho AI tạo file JSON (việc từ, nghe, đọc D1, D2): sinh từ chính khuôn và ví dụ mà bộ nhập dùng để kiểm,
 * nên không lệch với code. Markdown tiếng Việt; khối ```json đầu tiên trong file là ví dụ đầy đủ nhập được ngay.
 */
final class HuongDanAi
{
    /** Phần của file lernbuch-import → tên $defs, tên tiếng Việt, phần ví dụ giữ kèm (để ref trong ví dụ còn trỏ được). */
    public const PHAN = [
        'topics' => ['topic', 'Chủ đề', []],
        'cards' => ['card', 'Thẻ từ vựng', ['topics']],
        'grammar' => ['grammar', 'Ngữ pháp', []],
        'exercises' => ['exercise', 'Bộ bài tập', ['grammar']],
        'verbs' => ['verb', 'Động từ', []],
    ];

    public const FILE_VI_DU = 'import/vi-du-a1-essen.lernbuch.json';

    public static function tenFile(string $ma): string
    {
        return "huong-dan-ai-{$ma}.md";
    }

    public static function choModule(BoNhap $bo): string
    {
        $khung = NhapModule::khuonFile($bo);
        $viDu = ['format' => NhapModule::DINH_DANG, 'version' => NhapModule::PHIEN_BAN, 'module' => $bo->ma(), 'items' => $bo->viDu()];

        return implode("\n", [
            "# Hướng dẫn cho AI: tạo file nhập {$bo->ten()} cho Lernbuch",
            '',
            'Dán toàn bộ file này vào AI (Claude, ChatGPT…), kèm tài liệu hoặc yêu cầu của bạn. AI trả về một file JSON; tải file đó lên bằng nút "Nhập JSON" ở trang '.$bo->ten().'.',
            '',
            '## Việc AI cần làm',
            '',
            "Bạn soạn nội dung học tiếng Đức cho người Việt. Hãy tạo **một file JSON** định dạng `".NhapModule::DINH_DANG.'` phiên bản '.NhapModule::PHIEN_BAN.", module `{$bo->ma()}`, tối đa {$bo->toiDa()} mục. Mục nào thiếu thông tin thì hỏi lại người dùng, không đoán.",
            '',
            '## Khung file',
            '',
            self::bang($khung, ['items']),
            '',
            '## Trường của mỗi mục (`items[]`)',
            '',
            self::bang($bo->khuon()),
            '',
            '## Luật',
            '',
            ...array_map(fn (string $l) => "- {$l}", [...$bo->luat(), 'Mục trùng (khoá như ghi ở bảng) với mục đã có thì được bỏ qua, không ghi đè.']),
            '',
            '## Ví dụ đầy đủ',
            '',
            '```json',
            self::json($viDu),
            '```',
            '',
            'Chỉ trả về JSON hợp lệ đúng khung trên, không thêm chữ, không chú thích, không bọc trong câu giải thích.',
            '',
        ]);
    }

    /** Hướng dẫn cho file lernbuch-import: một phần ($phan) hoặc cả năm phần (null). */
    public static function choLernbuchImport(?string $phan = null): string
    {
        if ($phan !== null && ! isset(self::PHAN[$phan])) {
            throw new InvalidArgumentException("Không có phần {$phan}");
        }

        /** @var array<string, mixed> $schema */
        $schema = json_decode((string) file_get_contents(base_path('import/lernbuch-import.schema.json')), true);
        /** @var array<string, mixed> $mau */
        $mau = json_decode((string) file_get_contents(base_path(self::FILE_VI_DU)), true);
        $cacPhan = $phan === null ? array_keys(self::PHAN) : [$phan, ...self::PHAN[$phan][2]];
        $viDu = array_filter($mau, fn (string $k) => ! isset(self::PHAN[$k]) || in_array($k, $cacPhan, true), ARRAY_FILTER_USE_KEY);
        $dau = trim((string) file_get_contents(base_path('import/huong-dan-claude.md')));
        $ten = $phan === null ? 'đủ năm phần' : self::PHAN[$phan][1];
        $dong = [$dau, '', '---', '', "# Bảng trường ({$ten})", '', '## Khung file', '', self::bang($schema, array_keys(self::PHAN), $schema)];

        foreach ($phan === null ? array_keys(self::PHAN) : [$phan] as $p) {
            [$def, $tenPhan] = self::PHAN[$p];
            $dong = [...$dong, '', "## {$tenPhan} (`{$p}[]`)", '', self::bang($schema['$defs'][$def], [], $schema)];
        }

        return implode("\n", [...$dong, '', '## Ví dụ đầy đủ', '', '```json', self::json($viDu), '```', '',
            'Chỉ trả về JSON hợp lệ đúng khung trên, không thêm chữ ngoài JSON.', '']);
    }

    /**
     * Bảng markdown các trường của một khuôn đối tượng, lồng nhau ghi bằng đường dẫn (vd questions[].type).
     *
     * @param  array<string, mixed>  $khuon
     * @param  list<string>  $bo  trường bỏ qua ở tầng ngoài cùng
     * @param  array<string, mixed>|null  $goc  schema gốc để giải $ref
     */
    public static function bang(array $khuon, array $bo = [], ?array $goc = null): string
    {
        $dong = ['| Trường | Kiểu | Bắt buộc | Giới hạn | Ý nghĩa |', '| --- | --- | --- | --- | --- |'];

        foreach (self::cacTruong($khuon, '', $goc) as $t) {
            if (in_array(explode('.', explode('[', $t[0])[0])[0], $bo, true)) {
                continue;
            }

            $dong[] = '| `'.$t[0].'` | '.$t[1].' | '.($t[2] ? 'có' : '').' | '.self::thoat($t[3]).' | '.self::thoat($t[4]).' |';
        }

        return implode("\n", $dong);
    }

    /**
     * @param  array<string, mixed>  $k
     * @param  array<string, mixed>|null  $goc
     * @return list<array{0: string, 1: string, 2: bool, 3: string, 4: string}>
     */
    private static function cacTruong(array $k, string $tien, ?array $goc): array
    {
        $k = self::giai($k, $goc);
        $ra = [];
        $can = is_array($k['required'] ?? null) ? $k['required'] : [];

        foreach (is_array($k['properties'] ?? null) ? $k['properties'] : [] as $ten => $con) {
            $con = self::giai((array) $con, $goc);
            $duong = $tien.$ten;
            $ra[] = [$duong, self::kieu($con, $goc), in_array($ten, $can, true), self::gioiHan($con, $goc), (string) ($con['description'] ?? '')];

            if (($con['type'] ?? null) === 'object') {
                array_push($ra, ...self::cacTruong($con, $duong.'.', $goc));
            }

            $item = isset($con['items']) && is_array($con['items']) ? self::giai($con['items'], $goc) : null;

            if ($item !== null && ($item['type'] ?? null) === 'object') {
                array_push($ra, ...self::cacTruong($item, $duong.'[].', $goc));
            }
        }

        return $ra;
    }

    /**
     * Giải $ref (chỉ dạng "#/$defs/<tên>"), giữ description của chỗ gọi.
     *
     * @param  array<string, mixed>  $k
     * @param  array<string, mixed>|null  $goc
     * @return array<string, mixed>
     */
    private static function giai(array $k, ?array $goc): array
    {
        if (isset($k['$ref']) && $goc !== null && preg_match('~^#/\$defs/(\w+)$~', (string) $k['$ref'], $m) === 1) {
            $dich = self::giai((array) ($goc['$defs'][$m[1]] ?? []), $goc);
            unset($k['$ref']);

            return $k + $dich;
        }

        return $k;
    }

    /**
     * @param  array<string, mixed>  $k
     * @param  array<string, mixed>|null  $goc
     */
    private static function kieu(array $k, ?array $goc): string
    {
        if (array_key_exists('const', $k)) {
            return 'hằng';
        }

        if (isset($k['enum'])) {
            return 'một trong';
        }

        if (isset($k['oneOf'])) {
            return 'nhiều dạng';
        }

        $t = (string) ($k['type'] ?? '');

        if ($t === 'array') {
            $item = isset($k['items']) && is_array($k['items']) ? self::giai($k['items'], $goc) : [];

            return 'danh sách '.(isset($item['enum']) ? 'giá trị' : match ((string) ($item['type'] ?? '')) {
                'object' => 'đối tượng', 'string' => 'chuỗi', 'integer' => 'số nguyên', default => 'mục',
            });
        }

        return match ($t) {
            'string' => 'chuỗi', 'integer' => 'số nguyên', 'number' => 'số', 'boolean' => 'đúng/sai', 'object' => 'đối tượng', default => 'bất kỳ',
        };
    }

    /**
     * @param  array<string, mixed>  $k
     * @param  array<string, mixed>|null  $goc
     */
    private static function gioiHan(array $k, ?array $goc): string
    {
        $g = [];

        if (array_key_exists('const', $k)) {
            $g[] = self::json($k['const']);
        }

        $enum = $k['enum'] ?? (isset($k['items']) && is_array($k['items']) ? (self::giai($k['items'], $goc)['enum'] ?? null) : null);

        if (is_array($enum)) {
            $g[] = implode(', ', array_map(fn ($v) => '`'.$v.'`', $enum));
        }

        foreach (['minLength' => 'ít nhất %s ký tự', 'maxLength' => 'tối đa %s ký tự', 'minimum' => 'từ %s', 'maximum' => 'đến %s',
            'minItems' => 'ít nhất %s mục', 'maxItems' => 'tối đa %s mục'] as $o => $mau) {
            if (isset($k[$o])) {
                $g[] = sprintf($mau, $k[$o]);
            }
        }

        if (isset($k['pattern'])) {
            $g[] = 'dạng `'.$k['pattern'].'`';
        }

        return implode('; ', $g);
    }

    private static function thoat(string $chu): string
    {
        return str_replace(['|', "\n"], ['\|', ' '], $chu);
    }

    private static function json(mixed $v): string
    {
        return (string) json_encode($v, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
}
