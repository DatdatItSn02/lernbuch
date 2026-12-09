<?php

namespace App\Support\Goi;

use App\Models\User;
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

    /**
     * Các dòng trong thư viện $thuVien đang khoá với gói này (G4 tuần 2): [giá trị $cot => true], đã trừ bài là phần của một đề
     * luyện mở. Gói đã mở hết thì rỗng, không truy vấn.
     *
     * @param  array<string, mixed>  $goi
     * @return array<int|string, true>
     */
    public static function khoaTrong(Builder $thuVien, array $goi, string $kind, string $cot = 'id'): array
    {
        [$bang] = self::bang($kind);

        if (self::moHet($goi)) {
            return [];
        }

        $tier = max(1, (int) ($goi['tier'] ?? 1));
        $cap = self::cap($goi);
        $q = (clone $thuVien)->where("{$bang}.access_tier", '>', $tier);

        if (self::BANG[$kind][1]) {
            $capMo = $kind === 'module' && in_array(1, $cap, true) ? [...$cap, 0] : $cap;
            $q->where(fn (Builder $w) => $w->whereNull("{$bang}.level")->orWhereNotIn("{$bang}.level", $capMo === [] ? [-1] : $capMo));
        }

        if ($kind === 'listen') {
            $q->whereNull("{$bang}.owner_user_id");
        }

        $dong = $q->get(["{$bang}.id", "{$bang}.{$cot} as khoa_cot"]);

        if ($dong->isEmpty()) {
            return [];
        }

        $moTheoDe = [];

        if (in_array($kind, self::PHAN_DE, true)) {
            $de = DB::table('exam_parts')->join('exam_sets', 'exam_sets.id', '=', 'exam_parts.set_id')
                ->where('exam_parts.skill', $kind)->whereIn('exam_parts.content_id', $dong->pluck('id')->all())
                ->where('exam_sets.status', 'published')->whereNull('exam_sets.deleted_at')->where('exam_sets.lang', NoiDung::LANG);
            $moTheoDe = self::loc($de, $goi, 'exam')->pluck('exam_parts.content_id')->mapWithKeys(fn ($v) => [(int) $v => true])->all();
        }

        $ra = [];

        foreach ($dong as $d) {
            if (! isset($moTheoDe[(int) $d->id])) {
                $ra[is_numeric($d->khoa_cot) ? (int) $d->khoa_cot : (string) $d->khoa_cot] = true;
            }
        }

        return $ra;
    }

    /**
     * Đánh dấu một danh sách cho người này: gói đã mở hết thì trả nguyên, không truy vấn gì.
     *
     * @param  array<int|string, mixed>  $ds
     * @return array<int|string, mixed>
     */
    public static function choDanhSach(User $user, string $kind, Builder $thuVien, array $ds, string $cot = 'id', bool $longNhau = false): array
    {
        $goi = Goi::khiKhoa($user);

        return $goi === null ? $ds : self::danhDau($ds, self::khoaTrong($thuVien, $goi, $kind, $cot), $cot, $longNhau);
    }

    /**
     * Thêm 'locked' => true vào mọi mảng có khoá $cot mà giá trị nằm trong $khoa. $longNhau false: chỉ các phần tử ở tầng đầu.
     *
     * @param  array<int|string, mixed>  $duLieu
     * @param  array<int|string, true>  $khoa
     * @return array<int|string, mixed>
     */
    public static function danhDau(array $duLieu, array $khoa, string $cot = 'id', bool $longNhau = true): array
    {
        if ($khoa === []) {
            return $duLieu;
        }

        if (array_key_exists($cot, $duLieu) && (is_int($duLieu[$cot]) || is_string($duLieu[$cot])) && isset($khoa[$duLieu[$cot]])) {
            $duLieu['locked'] = true;
        }

        foreach ($duLieu as $k => $v) {
            if (is_array($v)) {
                $duLieu[$k] = $longNhau ? self::danhDau($v, $khoa, $cot) : self::danhDauMot($v, $khoa, $cot);
            }
        }

        return $duLieu;
    }

    /**
     * @param  array<int|string, mixed>  $muc
     * @param  array<int|string, true>  $khoa
     * @return array<int|string, mixed>
     */
    private static function danhDauMot(array $muc, array $khoa, string $cot): array
    {
        if (array_key_exists($cot, $muc) && (is_int($muc[$cot]) || is_string($muc[$cot])) && isset($khoa[$muc[$cot]])) {
            $muc['locked'] = true;
        }

        return $muc;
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
