<?php

namespace App\Support;

/**
 * Mẹo nhớ giống từ của thẻ danh từ (cards.extra.gender_tip; gói tu-vi của app:nhap-lernweb ghi, docs/viec-hoan-thien-a1-a2.md
 * chặng 3). Lưu dạng mã, app viết thành câu theo tiếng giao diện (resources/js/app/components/theTu/MeoGiong.tsx):
 * - compound: từ ghép, giống theo từ đứng cuối (first, last);
 * - ending: đuôi từ (ending); often: đuôi có ngoại lệ, chỉ nói "thường là";
 * - group: nhóm nghĩa cùng một giống (group, xem NHOM);
 * - exception: ngoại lệ của một đuôi (ending; usual là giống thường gặp của đuôi đó);
 * - person: người nam der, người nữ die.
 */
final class MeoGiong
{
    /** Nhóm nghĩa: ngày tháng mùa buổi, phương hướng, mưa gió tuyết, tên ngôn ngữ, động từ dùng làm danh từ, từ bắt đầu bằng Ge-. */
    public const NHOM = ['time', 'direction', 'weather', 'language', 'infinitive', 'ge'];

    /** @return array<string, string|bool>|null mẹo đã kiểm; dữ liệu sai dạng thì null */
    public static function doc(mixed $v): ?array
    {
        if (! is_array($v)) {
            return null;
        }

        $dau = self::chu($v['first'] ?? null);
        $cuoi = self::chu($v['last'] ?? null);
        $duoi = is_string($v['ending'] ?? null) && preg_match('/^-\p{Ll}{1,8}$/u', $v['ending']) === 1 ? $v['ending'] : null;
        $thuong = in_array($v['usual'] ?? null, NoiDung::MAO_TU, true) ? (string) $v['usual'] : null;

        return match ($v['kind'] ?? null) {
            'compound' => $dau !== null && $cuoi !== null ? ['kind' => 'compound', 'first' => $dau, 'last' => $cuoi] : null,
            'ending' => $duoi !== null ? ['kind' => 'ending', 'ending' => $duoi, ...(($v['often'] ?? null) === true ? ['often' => true] : [])] : null,
            'group' => in_array($v['group'] ?? null, self::NHOM, true) ? ['kind' => 'group', 'group' => (string) $v['group']] : null,
            'exception' => $duoi !== null && $thuong !== null ? ['kind' => 'exception', 'ending' => $duoi, 'usual' => $thuong] : null,
            'person' => ['kind' => 'person'],
            default => null,
        };
    }

    /**
     * Mẹo trong cột cards.extra (chuỗi JSON hay mảng); không có hay sai dạng thì null.
     *
     * @return array<string, string|bool>|null
     */
    public static function cuaExtra(mixed $extra): ?array
    {
        $du = is_string($extra) ? json_decode($extra, true) : $extra;

        return is_array($du) ? self::doc($du['gender_tip'] ?? null) : null;
    }

    private static function chu(mixed $v): ?string
    {
        $chu = is_string($v) ? trim($v) : '';

        return $chu !== '' && mb_strlen($chu) <= 60 ? $chu : null;
    }
}
