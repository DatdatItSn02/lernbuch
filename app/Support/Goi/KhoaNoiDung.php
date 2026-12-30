<?php

namespace App\Support\Goi;

use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\KhoaHocChuong;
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
 * Lộ trình học đợt 1b: bộ bài tập, bài nghe, bài ngữ pháp, chủ đề từ vựng mà khối của một chương khoá học đã xuất bản trỏ tới
 * thì đi theo chương (KhoaHocChuong::khoa, kể cả lựa chọn free_access của quản trị): mở khi có ít nhất một chương chứa nó mở,
 * khoá khi mọi chương chứa nó khoá; luật bậc, cấp của riêng nó không xét nữa. Nội dung không thuộc chương nào: luật cũ.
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

    /** Lộ trình học đợt 1b: loại nội dung đi theo chương → cột của course_blocks trỏ tới nó. */
    private const COT_KHOI = ['exercise' => 'exercise_set_id', 'listen' => 'clip_id', 'grammar' => 'grammar_lesson_id', 'topic' => 'topic_id'];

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

        $theoChuong = self::theoChuong($goi, $kind, (int) $dong->id);

        if ($theoChuong === true) {
            return false;
        }

        if ($theoChuong === null && self::moTheoGoi($goi, $kind, $dong)) {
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
        $luatCu = function (Builder $w) use ($bang, $coCap, $kind, $tier, $cap): void {
            $w->where("{$bang}.access_tier", '<=', $tier);

            if ($coCap && $cap !== []) {
                $w->orWhereIn("{$bang}.level", $cap);

                if ($kind === 'module' && in_array(1, $cap, true)) {
                    $w->orWhere("{$bang}.level", 0);
                }
            }
        };
        $chuong = self::chuong($goi, $kind);
        $coChuong = $chuong['mo'] !== [] || $chuong['khoa'] !== [];

        return $q->where(function (Builder $w) use ($bang, $kind, $luatCu, $chuong, $coChuong): void {
            if ($coChuong) {
                // Lộ trình học đợt 1b: thuộc chương mở thì mở; thuộc chương (nào cũng khoá) thì khoá; không thuộc chương nào thì luật cũ
                if ($chuong['mo'] !== []) {
                    $w->whereIn("{$bang}.id", self::khoiCuaChuong($kind, $chuong['mo']));
                }

                $w->orWhere(function (Builder $v) use ($bang, $kind, $luatCu, $chuong): void {
                    $v->whereNotIn("{$bang}.id", self::khoiCuaChuong($kind, [...$chuong['mo'], ...$chuong['khoa']]))->where($luatCu);
                });
            } else {
                $w->where($luatCu);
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

        // Lộ trình học đợt 1b: chủ đề của khối khoá học đi theo chương mà quản trị đã chọn mở hay khoá
        $chuong = self::chuong($goi, 'topic');

        if ($chuong['mo'] !== []) {
            foreach (self::khoiCuaChuong('topic', $chuong['mo'])->distinct()->pluck('topic_id') as $id) {
                unset($ra[(int) $id]);
            }
        }

        if ($chuong['khoa'] !== []) {
            $mo = $chuong['mo'] === [] ? [] : self::khoiCuaChuong('topic', $chuong['mo'])->distinct()->pluck('topic_id')->map(fn ($v) => (int) $v)->all();
            $chiKhoa = self::khoiCuaChuong('topic', $chuong['khoa'])->whereNotIn('topic_id', $mo === [] ? [0] : $mo)->distinct()->pluck('topic_id')->all();

            foreach (NoiDung::cacChuDe()->where('depth', 3)->whereIn('id', $chiKhoa === [] ? [0] : $chiKhoa)->pluck('id') as $id) {
                $ra[(int) $id] = true;
            }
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

    /** Người dùng 31/12: không cho tải nội dung về máy, gói nào và khách nào cũng vậy; gọi trước mọi chỗ trả gói tải. */
    public static function canTaiVe(): void
    {
        if (! config('app.tai_ve')) {
            throw new TuChoiAi('tat_tai_ve', 403);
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
        $luatCu = function (Builder $w) use ($bang, $kind, $tier, $cap): void {
            $w->where("{$bang}.access_tier", '>', $tier);

            if (self::BANG[$kind][1]) {
                $capMo = $kind === 'module' && in_array(1, $cap, true) ? [...$cap, 0] : $cap;
                $w->where(fn (Builder $v) => $v->whereNull("{$bang}.level")->orWhereNotIn("{$bang}.level", $capMo === [] ? [-1] : $capMo));
            }
        };
        $chuong = self::chuong($goi, $kind);
        $q = clone $thuVien;

        if ($chuong['mo'] === [] && $chuong['khoa'] === []) {
            $q->where($luatCu);
        } else {
            // Lộ trình học đợt 1b: bỏ nội dung thuộc chương mở; thêm nội dung chỉ thuộc chương khoá; nội dung ngoài chương theo luật cũ
            $q->where(function (Builder $w) use ($bang, $kind, $luatCu, $chuong): void {
                $w->where(function (Builder $v) use ($bang, $kind, $luatCu, $chuong): void {
                    $v->whereNotIn("{$bang}.id", self::khoiCuaChuong($kind, [...$chuong['mo'], ...$chuong['khoa']]))->where($luatCu);
                });

                if ($chuong['khoa'] !== []) {
                    $w->orWhereIn("{$bang}.id", self::khoiCuaChuong($kind, $chuong['khoa']));
                }
            });

            if ($chuong['mo'] !== []) {
                $q->whereNotIn("{$bang}.id", self::khoiCuaChuong($kind, $chuong['mo']));
            }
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

    /**
     * Lộ trình học đợt 1b: chương mà nội dung loại $kind đi theo. Chủ đề từ vựng chỉ theo chương quản trị đã chọn free_access
     * (chủ đề không có cấp, nên theo mặc định của gói thì chủ đề Premium của chương A1 sẽ mở: giữ như cũ tới khi quản trị chọn).
     *
     * @param  array<string, mixed>  $goi
     * @return array{mo: list<int>, khoa: list<int>}
     */
    private static function chuong(array $goi, string $kind): array
    {
        return isset(self::COT_KHOI[$kind]) ? KhoaHocChuong::chuongTheoGoi($goi, $kind === 'topic') : ['mo' => [], 'khoa' => []];
    }

    /**
     * Lộ trình học đợt 1b: id nội dung loại $kind mà khối chưa xoá của các chương $chuongIds trỏ tới (truy vấn con một cột).
     *
     * @param  list<int>  $chuongIds
     */
    private static function khoiCuaChuong(string $kind, array $chuongIds): Builder
    {
        $cot = self::COT_KHOI[$kind];

        return DB::table('course_blocks')->whereNull('deleted_at')->whereIn('chapter_id', $chuongIds === [] ? [0] : $chuongIds)
            ->whereNotNull($cot)->select($cot);
    }

    /**
     * Lộ trình học đợt 1b: nội dung có thuộc chương đã xuất bản nào không; null = không thuộc (hay loại không đi theo chương),
     * true = thuộc ít nhất một chương mở với gói này, false = chỉ thuộc chương khoá.
     *
     * @param  array<string, mixed>  $goi
     */
    private static function theoChuong(array $goi, string $kind, int $id): ?bool
    {
        if (! isset(self::COT_KHOI[$kind])) {
            return null;
        }

        $chuong = self::chuong($goi, $kind);
        $tatCa = [...$chuong['mo'], ...$chuong['khoa']];

        if ($tatCa === []) {
            return null;
        }

        $cua = DB::table('course_blocks')->whereNull('deleted_at')->where(self::COT_KHOI[$kind], $id)->whereIn('chapter_id', $tatCa)
            ->distinct()->pluck('chapter_id')->map(fn ($v) => (int) $v)->all();

        if ($cua === []) {
            return null;
        }

        return array_intersect($cua, $chuong['mo']) !== [];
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
