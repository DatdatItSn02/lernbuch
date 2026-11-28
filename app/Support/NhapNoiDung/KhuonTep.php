<?php

namespace App\Support\NhapNoiDung;

use LogicException;
use stdClass;

/**
 * Kiểm một giá trị theo JSON Schema (draft 2020-12), chỉ phần mà import/lernbuch-import.schema.json dùng. Cho cùng đường
 * dẫn lỗi như thư viện jsonschema của Python (import/validate_import.py): thiếu trường, thừa trường báo ở object chứa nó;
 * sai giá trị báo ở chính giá trị; oneOf không khớp báo một lỗi ở chính phần tử. Gặp từ khoá lạ thì ném lỗi, để ai sửa
 * schema biết phải sửa cả đây.
 */
final class KhuonTep
{
    /** Từ khoá chỉ để ghi chú, không kiểm. */
    private const CHU_THICH = ['$schema', '$id', 'title', 'description', '$defs'];

    private const DUOC_DUNG = ['type', 'const', 'enum', 'pattern', 'minLength', 'maxLength', 'minimum', 'maximum', 'minItems', 'maxItems',
        'required', 'properties', 'additionalProperties', 'items', '$ref', 'oneOf'];

    /** File schema đã đọc (đối tượng, chưa giải mã thành mảng: phân biệt được {} với []). */
    public static function napSchema(): stdClass
    {
        $s = json_decode((string) file_get_contents(base_path('import/lernbuch-import.schema.json')), false);

        if (! $s instanceof stdClass) {
            throw new LogicException('Không đọc được import/lernbuch-import.schema.json');
        }

        return $s;
    }

    /**
     * @param  list<string>  $duong
     * @return list<array{path: string, message: string}>
     */
    public static function kiem(mixed $giaTri, stdClass $khuon, stdClass $goc, array $duong = []): array
    {
        $loi = [];
        $bao = function (string $chu) use (&$loi, $duong): void {
            $loi[] = ['path' => $duong === [] ? '(gốc)' : implode('/', $duong), 'message' => $chu];
        };

        foreach (array_keys(get_object_vars($khuon)) as $k) {
            if (! in_array($k, self::DUOC_DUNG, true) && ! in_array($k, self::CHU_THICH, true)) {
                throw new LogicException("KhuonTep chưa hỗ trợ từ khoá '{$k}' của schema");
            }
        }

        if (isset($khuon->{'$ref'})) {
            array_push($loi, ...self::kiem($giaTri, self::theoRef((string) $khuon->{'$ref'}, $goc), $goc, $duong));
        }

        if (isset($khuon->type) && ! self::dungKieu($giaTri, (string) $khuon->type)) {
            $bao(self::moTa($giaTri).' không phải kiểu '.$khuon->type);
        }

        if (property_exists($khuon, 'const') && ! self::bang($giaTri, $khuon->const)) {
            $bao('phải là '.json_encode($khuon->const, JSON_UNESCAPED_UNICODE));
        }

        if (isset($khuon->enum) && is_array($khuon->enum) && ! array_filter($khuon->enum, fn ($e) => self::bang($giaTri, $e))) {
            $bao(self::moTa($giaTri).' không nằm trong '.json_encode($khuon->enum, JSON_UNESCAPED_UNICODE));
        }

        if (is_string($giaTri)) {
            $dai = mb_strlen($giaTri);

            if (isset($khuon->minLength) && $dai < (int) $khuon->minLength) {
                $bao("ngắn quá: cần ít nhất {$khuon->minLength} ký tự");
            }

            if (isset($khuon->maxLength) && $dai > (int) $khuon->maxLength) {
                $bao("dài quá: tối đa {$khuon->maxLength} ký tự");
            }

            if (isset($khuon->pattern) && preg_match('/'.str_replace('/', '\/', (string) $khuon->pattern).'/u', $giaTri) !== 1) {
                $bao(self::moTa($giaTri).' không đúng dạng '.$khuon->pattern);
            }
        }

        if ((is_int($giaTri) || is_float($giaTri))) {
            if (isset($khuon->minimum) && $giaTri < $khuon->minimum) {
                $bao("nhỏ hơn {$khuon->minimum}");
            }

            if (isset($khuon->maximum) && $giaTri > $khuon->maximum) {
                $bao("lớn hơn {$khuon->maximum}");
            }
        }

        if (is_array($giaTri)) {
            if (isset($khuon->minItems) && count($giaTri) < (int) $khuon->minItems) {
                $bao("cần ít nhất {$khuon->minItems} mục");
            }

            if (isset($khuon->maxItems) && count($giaTri) > (int) $khuon->maxItems) {
                $bao("tối đa {$khuon->maxItems} mục");
            }

            if (isset($khuon->items) && $khuon->items instanceof stdClass) {
                foreach (array_values($giaTri) as $i => $x) {
                    array_push($loi, ...self::kiem($x, $khuon->items, $goc, [...$duong, (string) $i]));
                }
            }
        }

        if ($giaTri instanceof stdClass) {
            $truong = get_object_vars($giaTri);

            foreach (is_array($khuon->required ?? null) ? $khuon->required : [] as $can) {
                if (! array_key_exists((string) $can, $truong)) {
                    $bao("thiếu trường '{$can}'");
                }
            }

            $coKhuon = isset($khuon->properties) && $khuon->properties instanceof stdClass ? get_object_vars($khuon->properties) : [];

            foreach ($truong as $ten => $v) {
                if (isset($coKhuon[$ten]) && $coKhuon[$ten] instanceof stdClass) {
                    array_push($loi, ...self::kiem($v, $coKhuon[$ten], $goc, [...$duong, (string) $ten]));
                }
            }

            $them = array_values(array_diff(array_map('strval', array_keys($truong)), array_map('strval', array_keys($coKhuon))));

            if (property_exists($khuon, 'additionalProperties')) {
                if ($khuon->additionalProperties === false && $them !== []) {
                    $bao('trường không được phép: '.implode(', ', $them));
                } elseif ($khuon->additionalProperties instanceof stdClass) {
                    foreach ($them as $ten) {
                        array_push($loi, ...self::kiem($truong[$ten], $khuon->additionalProperties, $goc, [...$duong, $ten]));
                    }
                }
            }
        }

        if (isset($khuon->oneOf) && is_array($khuon->oneOf)) {
            $khop = count(array_filter($khuon->oneOf, fn ($k) => $k instanceof stdClass && self::kiem($giaTri, $k, $goc, $duong) === []));

            if ($khop !== 1) {
                $bao($khop === 0 ? 'không khớp dạng nào được phép' : 'khớp nhiều hơn một dạng');
            }
        }

        return $loi;
    }

    private static function theoRef(string $ref, stdClass $goc): stdClass
    {
        if (! str_starts_with($ref, '#/$defs/')) {
            throw new LogicException("KhuonTep chỉ hiểu \$ref dạng #/\$defs/…, gặp '{$ref}'");
        }

        $k = $goc->{'$defs'}->{substr($ref, 8)} ?? null;

        if (! $k instanceof stdClass) {
            throw new LogicException("Schema không có {$ref}");
        }

        return $k;
    }

    private static function dungKieu(mixed $v, string $kieu): bool
    {
        return match ($kieu) {
            'object' => $v instanceof stdClass,
            'array' => is_array($v),
            'string' => is_string($v),
            'integer' => is_int($v) || (is_float($v) && is_finite($v) && floor($v) === $v),
            'number' => is_int($v) || is_float($v),
            'boolean' => is_bool($v),
            'null' => $v === null,
            default => throw new LogicException("KhuonTep chưa hỗ trợ kiểu '{$kieu}'"),
        };
    }

    /** So bằng như JSON Schema: số so theo giá trị (1 bằng 1.0), true không bằng 1. */
    private static function bang(mixed $a, mixed $b): bool
    {
        if (is_bool($a) || is_bool($b)) {
            return $a === $b;
        }

        if ((is_int($a) || is_float($a)) && (is_int($b) || is_float($b))) {
            return $a == $b;
        }

        if (is_array($a) && is_array($b)) {
            $a = array_values($a);
            $b = array_values($b);

            if (count($a) !== count($b)) {
                return false;
            }

            foreach ($a as $i => $x) {
                if (! self::bang($x, $b[$i])) {
                    return false;
                }
            }

            return true;
        }

        if ($a instanceof stdClass && $b instanceof stdClass) {
            $x = get_object_vars($a);
            $y = get_object_vars($b);
            ksort($x);
            ksort($y);

            return array_keys($x) === array_keys($y) && self::bang(array_values($x), array_values($y));
        }

        return $a === $b;
    }

    private static function moTa(mixed $v): string
    {
        return mb_strimwidth((string) json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), 0, 60, '…');
    }
}
