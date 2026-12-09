<?php

namespace App\Support\Goi;

use App\Support\Ai\TuChoiAi;
use App\Support\NoiDung;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use stdClass;

/**
 * Luật khoá nội dung theo gói (G4 tuần 1, docs/viec-g4-tuan-1.md 1.1). Một nội dung mở với một người khi access_tier của nó
 * (0 coi như 1) không lớn hơn bậc của họ, hoặc cấp của nó nằm trong quyền lợi levels của họ. Bài nghe riêng không bao giờ khoá;
 * module cấp 0 (A0) tính như cấp 1. Bài đọc, nghe, đề viết, đề nói đang khoá vẫn mở nếu là phần của một đề luyện đã xuất bản
 * mà đề đó mở. Gói bậc 2 trở lên mở hết: mọi hàm trả ngay, không truy vấn.
 *
 * $goi là kết quả của Goi::cua.
 */
final class KhoaNoiDung
{
    /** kind → [bảng, có cột level] */
    public const BANG = [
        'topic' => ['topics', false],
        'grammar' => ['grammar_lessons', true],
        'exercise' => ['exercise_sets', true],
        'read' => ['reading_texts', true],
        'listen' => ['listening_clips', true],
        'write' => ['writing_tasks', true],
        'speak' => ['speaking_tasks', true],
        'exam' => ['exam_sets', true],
        'module' => ['path_modules', true],
    ];

    /** Loại có thể là phần của đề luyện (exam_parts.skill). */
    private const PHAN_DE = ['read', 'listen', 'write', 'speak'];

    /** @param array<string, mixed> $goi */
    public static function moHet(array $goi): bool
    {
        return (int) ($goi['tier'] ?? 1) >= 2;
    }

    /** @param array<string, mixed> $goi */
    public static function biKhoa(array $goi, string $kind, stdClass $dong): bool
    {
        self::bang($kind);

        if (self::moHet($goi)) {
            return false;
        }

        if ($kind === 'listen' && ($dong->owner_user_id ?? null) !== null) {
            return false;
        }

        if (self::moTheoGoi($goi, $kind, $dong)) {
            return false;
        }

        return ! (in_array($kind, self::PHAN_DE, true) && self::laPhanCuaDeMo($goi, $kind, (int) $dong->id));
    }

    /** @param array<string, mixed> $goi */
    public static function chan(array $goi, string $kind, stdClass $dong): void
    {
        if (self::biKhoa($goi, $kind, $dong)) {
            throw new TuChoiAi('can_goi', 403, ['kind' => $kind, 'need' => 'premium']);
        }
    }

    /**
     * Thêm điều kiện "mở" vào truy vấn trên bảng của $kind (không tính luật phần của đề luyện).
     *
     * @param  array<string, mixed>  $goi
     */
    public static function loc(Builder $q, array $goi, string $kind): Builder
    {
        [$bang, $coCap] = self::bang($kind);

        if (self::moHet($goi)) {
            return $q;
        }

        $tier = max(1, (int) ($goi['tier'] ?? 1));
        $cap = self::cap($goi);

        return $q->where(function (Builder $w) use ($bang, $coCap, $kind, $tier, $cap): void {
            $w->where("{$bang}.access_tier", '<=', $tier);

            if ($coCap && $cap !== []) {
                $w->orWhereIn("{$bang}.level", $cap);

                if ($kind === 'module' && in_array(1, $cap, true)) {
                    $w->orWhere("{$bang}.level", 0);
                }
            }

            if ($kind === 'listen') {
                $w->orWhereNotNull("{$bang}.owner_user_id");
            }
        });
    }

    /**
     * Chủ đề nhỏ đã xuất bản đang khoá.
     *
     * @param  array<string, mixed>  $goi
     * @return array<int, true>
     */
    public static function chuDeKhoa(array $goi): array
    {
        if (self::moHet($goi)) {
            return [];
        }

        $ra = [];

        foreach (NoiDung::cacChuDe()->where('depth', 3)->where('access_tier', '>', max(1, (int) ($goi['tier'] ?? 1)))->pluck('id') as $id) {
            $ra[(int) $id] = true;
        }

        return $ra;
    }

    /** @param array<string, mixed> $goi */
    public static function canCheDo(array $goi, string $cheDo): void
    {
        if (self::moHet($goi)) {
            return;
        }

        $cheDoDuoc = (array) ($goi['entitlements']['modes'] ?? []);

        if (! in_array($cheDo, $cheDoDuoc, true)) {
            throw new TuChoiAi('can_goi', 403, ['kind' => 'mode', 'need' => 'premium']);
        }
    }

    /** @param array<string, mixed> $goi */
    public static function canOffline(array $goi): void
    {
        if (self::moHet($goi)) {
            return;
        }

        if (($goi['entitlements']['offline'] ?? false) !== true) {
            throw new TuChoiAi('can_goi', 403, ['kind' => 'offline', 'need' => 'premium']);
        }
    }

    /** @return array{0: string, 1: bool} */
    public static function bang(string $kind): array
    {
        return self::BANG[$kind] ?? throw new InvalidArgumentException("Loại nội dung lạ: {$kind}");
    }

    /**
     * @param  array<string, mixed>  $goi
     * @return list<int>
     */
    private static function cap(array $goi): array
    {
        return array_values(array_filter((array) ($goi['entitlements']['levels'] ?? []), 'is_int'));
    }

    /** @param array<string, mixed> $goi */
    private static function moTheoGoi(array $goi, string $kind, stdClass $dong): bool
    {
        if (max(1, (int) ($dong->access_tier ?? 2)) <= max(1, (int) ($goi['tier'] ?? 1))) {
            return true;
        }

        [, $coCap] = self::bang($kind);
        $level = $dong->level ?? null;

        if (! $coCap || $level === null) {
            return false;
        }

        $level = (int) $level;

        if ($kind === 'module' && $level === 0) {
            $level = 1;
        }

        return in_array($level, self::cap($goi), true);
    }

    /** @param array<string, mixed> $goi */
    private static function laPhanCuaDeMo(array $goi, string $kind, int $id): bool
    {
        $q = DB::table('exam_parts')->join('exam_sets', 'exam_sets.id', '=', 'exam_parts.set_id')
            ->where('exam_parts.skill', $kind)->where('exam_parts.content_id', $id)
            ->where('exam_sets.status', 'published')->whereNull('exam_sets.deleted_at')->where('exam_sets.lang', NoiDung::LANG);

        return self::loc($q, $goi, 'exam')->exists();
    }
}
