<?php

namespace App\Support;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\Goi\Goi;
use App\Support\LuyenTap\BaiTap;
use App\Support\LuyenTap\NguPhap;
use App\Support\Nghe\BaiNghe;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use stdClass;
use WeakMap;

/**
 * Khoá học theo chương (Đức–Anh đợt 3, docs/viec-de-en-dot-3.md mục 3): danh sách chương, một chương, một phần, đánh dấu khối
 * đã xong (user_block_progress) và "Học tiếp". Chỉ chương đã xuất bản của khoá đã xuất bản; phần và khối bỏ dòng đã xoá mềm.
 */
final class KhoaHocChuong
{
    /** Chương đã xuất bản của khoá đã xuất bản, xếp theo cấp, thứ tự. */
    public static function cacChuong(): Builder
    {
        return DB::table('course_chapters')->join('courses', 'courses.id', '=', 'course_chapters.course_id')
            ->where('course_chapters.status', 'published')->whereNull('course_chapters.deleted_at')
            ->where('courses.status', 'published')->whereNull('courses.deleted_at')
            ->orderBy('course_chapters.level')->orderBy('course_chapters.sort')->orderBy('course_chapters.id');
    }

    public static function coChuong(): bool
    {
        return self::cacChuong()->exists();
    }

    /**
     * Nhớ chuongTheoGoi trong một request (theo đối tượng request, nên request sau và test sau tự tính lại), theo bậc và cấp của gói.
     *
     * @var WeakMap<object, array<string, array{mo: list<int>, khoa: list<int>}>>|null
     */
    private static ?WeakMap $boNho = null;

    /**
     * Chương khoá với gói này: luật như KhoaNoiDung::moTheoGoi (bậc, rồi cấp trong quyền lợi levels). $goi null là mở hết.
     * Lộ trình học đợt 1b: gói dưới bậc của chương mà quản trị đã chọn free_access (1 mở, 0 khoá) thì theo lựa chọn đó.
     *
     * @param  array<string, mixed>|null  $goi
     */
    public static function khoa(?array $goi, object $c): bool
    {
        if ($goi === null || max(1, (int) $c->access_tier) <= max(1, (int) ($goi['tier'] ?? 1))) {
            return false;
        }

        $chon = $c->free_access ?? null;

        if ($chon !== null) {
            return (int) $chon === 0;
        }

        return ! in_array((int) $c->level, array_values(array_filter((array) ($goi['entitlements']['levels'] ?? []), 'is_int')), true);
    }

    /**
     * Lộ trình học đợt 1b: id các chương đã xuất bản chia theo mở hay khoá với gói này (nội dung của chương đi theo chương).
     * $chiChon: chỉ các chương quản trị đã chọn free_access (chủ đề từ vựng chỉ đi theo lựa chọn này, để mặc định không đổi).
     *
     * @param  array<string, mixed>  $goi
     * @return array{mo: list<int>, khoa: list<int>}
     */
    public static function chuongTheoGoi(array $goi, bool $chiChon = false): array
    {
        $khoa = json_encode([(int) ($goi['tier'] ?? 1), $goi['entitlements']['levels'] ?? [], $chiChon]) ?: '';
        $req = app('request');
        self::$boNho ??= new WeakMap;
        $nho = self::$boNho[$req] ?? [];

        if (isset($nho[$khoa])) {
            return $nho[$khoa];
        }

        $ra = ['mo' => [], 'khoa' => []];

        $q = self::cacChuong();

        if ($chiChon) {
            $q->whereNotNull('course_chapters.free_access');
        }

        foreach ($q->get(['course_chapters.id', 'course_chapters.level', 'course_chapters.access_tier', 'course_chapters.free_access']) as $c) {
            $ra[self::khoa($goi, $c) ? 'khoa' : 'mo'][] = (int) $c->id;
        }

        $nho[$khoa] = $ra;
        self::$boNho[$req] = $nho;

        return $ra;
    }

    /** Quên kết quả chuongTheoGoi đã nhớ (sau khi quản trị sửa chương; test sửa thẳng bảng rồi gọi lại trong cùng request). */
    public static function quenBoNho(): void
    {
        self::$boNho = null;
    }

    /** @param array<string, mixed>|null $goi */
    public static function chan(?array $goi, object $c): void
    {
        if (self::khoa($goi, $c)) {
            throw new TuChoiAi('can_goi', 403, ['kind' => 'chapter', 'need' => 'premium']);
        }
    }

    /**
     * @param  array<string, mixed>|null  $goi
     * @return array{chapters: list<array<string, mixed>>, routes: list<array{id: string, theme: string}>}
     */
    public static function danhSach(?array $goi): array
    {
        $dong = self::cacChuong()->get(self::COT);
        $soKhoi = DB::table('course_blocks')->whereNull('deleted_at')->whereIn('chapter_id', $dong->pluck('id')->all())
            ->groupBy('chapter_id')->selectRaw('chapter_id, COUNT(*) AS n')->pluck('n', 'chapter_id');
        $tuyen = [];
        $ds = [];

        foreach ($dong as $c) {
            $meta = self::meta($c);
            $maTuyen = [];

            foreach (is_array($meta['routes'] ?? null) ? $meta['routes'] : [] as $r) {
                if (is_array($r) && is_string($r['id'] ?? null)) {
                    $maTuyen[] = $r['id'];
                    $tuyen[$r['id']] ??= ['id' => $r['id'], 'theme' => (string) ($r['theme'] ?? '')];
                }
            }

            $ds[] = [
                ...self::dau($c, $meta),
                'routes' => array_values(array_unique($maTuyen)),
                'blocks' => (int) ($soKhoi[$c->id] ?? 0),
                ...(self::khoa($goi, $c) ? ['locked' => true] : []),
            ];
        }

        ksort($tuyen, SORT_STRING);

        return ['chapters' => $ds, 'routes' => array_values($tuyen)];
    }

    /** @return array<string, int> mã chương → số khối đã xong (chỉ khối còn tồn tại) */
    public static function tienDo(User $u): array
    {
        if (KhachXemThu::hanChe($u)) {
            return [];
        }

        return DB::table('user_block_progress as p')->join('course_blocks as b', 'b.id', '=', 'p.block_id')
            ->join('course_chapters as c', 'c.id', '=', 'p.chapter_id')
            ->where('p.user_id', $u->id)->whereNull('b.deleted_at')
            ->groupBy('c.code')->selectRaw('c.code AS ma, COUNT(*) AS n')->pluck('n', 'ma')
            ->map(fn ($n) => (int) $n)->all();
    }

    /** Một chương đã xuất bản theo mã; không thấy thì null. */
    public static function timChuong(string $ma): ?stdClass
    {
        return self::cacChuong()->where('course_chapters.code', $ma)->orderBy('courses.sort')->first(self::COT);
    }

    /**
     * Lộ trình học đợt 1c: vị trí của chương trong chặng (cấp) và giai đoạn (nửa cấp), và chương kế.
     *
     * @return array{position: array{index: int, total: int, stage: int, stages: int}, after: array{code: string, title_de: string}|null}
     */
    public static function viTri(stdClass $c): array
    {
        $ds = self::cacChuong()->where('course_chapters.level', $c->level)
            ->get(['course_chapters.code', 'course_chapters.sublevel'])->values();
        $i = $ds->search(fn ($x) => $x->code === $c->code);
        $giai = $ds->map(fn ($x) => $x->sublevel === null ? '' : (string) $x->sublevel)->unique()->values();
        $cua = $c->sublevel ?? null;
        $g = $giai->search($cua === null ? '' : (string) $cua);
        [, $sau] = self::lienKe($c);
        $ke = $sau === null ? null : self::cacChuong()->where('course_chapters.code', $sau)->value('course_chapters.title_de');

        return [
            'position' => [
                'index' => $i === false ? 1 : $i + 1, 'total' => max(1, $ds->count()),
                'stage' => $g === false ? 1 : $g + 1, 'stages' => max(1, $giai->count()),
            ],
            'after' => $sau === null ? null : ['code' => (string) $sau, 'title_de' => (string) $ke],
        ];
    }

    /** @return array<string, mixed> */
    public static function chuong(stdClass $c): array
    {
        $meta = self::meta($c);
        $phan = self::cacPhan((int) $c->id)->get();
        $khoi = DB::table('course_blocks')->where('chapter_id', $c->id)->whereNull('deleted_at')->orderBy('sort')->orderBy('id')
            ->get(['section_id', 'code', 'kind', 'title_de', 'title_en'])->groupBy('section_id');
        [$truoc, $sau] = self::lienKe($c);

        return [
            ...self::dau($c, $meta),
            'grammar' => array_values(array_filter(is_array($meta['grammar'] ?? null) ? $meta['grammar'] : [], 'is_string')),
            'prev' => $truoc, 'next' => $sau,
            'sections' => $phan->map(fn ($p) => [
                ...self::dauPhan($p),
                'blocks' => ($khoi[$p->id] ?? collect())->map(fn ($k) => [
                    'code' => (string) $k->code, 'kind' => (string) $k->kind, 'title_de' => (string) $k->title_de, 'title_en' => $k->title_en,
                ])->values()->all(),
            ])->values()->all(),
        ];
    }

    /**
     * Bài học có khối ngữ pháp này (giao diện L đợt 27d): trang bài ngữ pháp lấy tên bài học làm tiêu đề thay cho chuỗi mọi điểm ngữ pháp.
     * Bài ngữ pháp không thuộc chương đang xuất bản nào thì null.
     *
     * @return array{chapter: string, section: string, lesson: string|null, title_de: string, title_en: string|null}|null
     */
    public static function cuaBaiNguPhap(int $baiId): ?array
    {
        $p = self::cacChuong()->join('course_sections', 'course_sections.chapter_id', '=', 'course_chapters.id')
            ->join('course_blocks', 'course_blocks.section_id', '=', 'course_sections.id')
            ->where('course_blocks.grammar_lesson_id', $baiId)->whereNull('course_blocks.deleted_at')->whereNull('course_sections.deleted_at')
            ->first(['course_chapters.code as chapter', 'course_sections.code', 'course_sections.lesson_code', 'course_sections.title_de', 'course_sections.title_en']);

        return $p === null ? null : [
            'chapter' => (string) $p->chapter, 'section' => self::maCuoi((string) $p->code),
            'lesson' => $p->lesson_code !== null ? (string) $p->lesson_code : null,
            'title_de' => (string) $p->title_de, 'title_en' => $p->title_en !== null ? (string) $p->title_en : null,
        ];
    }

    /** Một phần của chương theo mã cuối (S01); không thấy thì null. */
    public static function timPhan(stdClass $c, string $phan): ?stdClass
    {
        return self::cacPhan((int) $c->id)->where('code', "{$c->code}.{$phan}")->first();
    }

    /** @return array<string, mixed> */
    public static function phan(stdClass $c, stdClass $p): array
    {
        $khoi = DB::table('course_blocks')->where('section_id', $p->id)->whereNull('deleted_at')->orderBy('sort')->orderBy('id')
            ->get(['code', 'kind', 'title_de', 'title_en', 'body', 'visibility', 'grammar_lesson_id', 'exercise_set_id', 'topic_id', 'clip_id']);
        $bai = NguPhap::cacBai()->whereIn('id', $khoi->pluck('grammar_lesson_id')->filter()->unique()->values()->all())
            ->get(['id', 'slug', 'title'])->keyBy('id');
        $bo = BaiTap::cacBo()->whereIn('id', $khoi->pluck('exercise_set_id')->filter()->unique()->values()->all())
            ->get(['id', 'slug', 'item_count'])->keyBy('id');
        $chuDe = NoiDung::cacChuDe()->whereIn('id', $khoi->pluck('topic_id')->filter()->unique()->values()->all())
            ->get(['id', 'slug', 'name_vi', 'name_en'])->keyBy('id');
        // Đức–Anh đợt 7a, 7b: bài nghe đã xuất bản của khối hội thoại, lời thoại (file hoặc giọng máy)
        $nghe = BaiNghe::amThanh($khoi->pluck('clip_id')->filter()->map(fn ($v) => (int) $v)->unique()->values()->all());
        $cacPhan = self::cacPhan((int) $c->id)->get(['id', 'code', 'title_de'])->values();
        $i = $cacPhan->search(fn ($x) => (int) $x->id === (int) $p->id);
        $ganPhan = fn ($x) => $x === null ? null : ['section' => self::maCuoi((string) $x->code), 'title_de' => (string) $x->title_de];
        // Giao diện không phải tiếng Anh: phần tiếng Anh của bài hiện bản dịch (docs/viec-moi-tieng.md bước 5)
        $dich = BanDichAnh::nap([$p->intro, ...$khoi->pluck('body')->all()]);

        return [
            'chapter' => ['code' => (string) $c->code, 'level' => (int) $c->level, 'title_de' => (string) $c->title_de, 'title_en' => $c->title_en],
            ...self::dauPhan($p),
            'intro' => $dich->md($p->intro),
            'blocks' => $khoi->map(function ($k) use ($bai, $bo, $chuDe, $nghe, $dich) {
                $b = $k->grammar_lesson_id !== null ? $bai->get($k->grammar_lesson_id) : null;
                $s = $k->exercise_set_id !== null ? $bo->get($k->exercise_set_id) : null;
                $t = $k->topic_id !== null ? $chuDe->get($k->topic_id) : null;
                $n = $k->clip_id !== null ? ($nghe[(int) $k->clip_id] ?? null) : null;

                return [
                    'code' => (string) $k->code, 'kind' => (string) $k->kind, 'title_de' => (string) $k->title_de, 'title_en' => $k->title_en,
                    'body' => $dich->md($k->body),
                    ...($k->visibility === 'after_submit' ? ['hidden' => true] : []),
                    ...($b !== null ? ['lesson' => ['slug' => (string) $b->slug, 'title' => (string) $b->title]] : []),
                    ...($s !== null ? ['set' => ['slug' => (string) $s->slug, 'items' => (int) $s->item_count]] : []),
                    ...($t !== null ? ['topic' => NoiDung::tenGon($t)] : []),
                    ...($n !== null ? ['clip' => ['id' => (int) $k->clip_id, 'audio_url' => $n['url'], ...array_diff_key($n, ['url' => true])]] : []),
                ];
            })->values()->all(),
            'prev' => $i === false || $i === 0 ? null : $ganPhan($cacPhan->get($i - 1)),
            'next' => $i === false ? null : $ganPhan($cacPhan->get($i + 1)),
        ];
    }

    /** @return list<string> mã đầy đủ của các khối đã xong trong chương */
    public static function daXong(User $u, int $chuongId): array
    {
        if (KhachXemThu::hanChe($u)) {
            return [];
        }

        return DB::table('user_block_progress as p')->join('course_blocks as b', 'b.id', '=', 'p.block_id')
            ->where('p.user_id', $u->id)->where('p.chapter_id', $chuongId)->whereNull('b.deleted_at')
            ->orderBy('b.code')->pluck('b.code')->map(fn ($x) => (string) $x)->all();
    }

    /**
     * Đánh dấu (hay bỏ) một khối; không nêu khối thì đánh dấu mọi khối không có bộ bài tập của phần. Khối lạ: 404.
     *
     * @return list<string>
     */
    public static function danhDau(User $u, stdClass $c, stdClass $p, ?string $khoi, bool $xong): array
    {
        $q = DB::table('course_blocks')->where('section_id', $p->id)->whereNull('deleted_at');
        $ids = $khoi !== null
            ? $q->where('code', "{$p->code}.{$khoi}")->pluck('id')->all()
            : $q->whereNull('exercise_set_id')->pluck('id')->all();

        if ($khoi !== null && $ids === []) {
            abort(404);
        }

        // Lộ trình học đợt 3: khối có bộ của bài tự kiểm chỉ thành xong khi đạt, không đánh dấu tay được
        if ($khoi !== null && $xong && $p->kind === 'selftest') {
            $boId = DB::table('course_blocks')->whereIn('id', $ids)->value('exercise_set_id');

            if ($boId !== null) {
                $tk = BaiTap::thongKeBo($u, [(int) $boId])[(int) $boId] ?? null;

                if ($tk === null || ! self::dat($tk)) {
                    throw ValidationException::withMessages(['block' => __('api.chua_dat')]);
                }
            }
        }

        if (KhachXemThu::hanChe($u)) {
            return [];
        }

        if ($xong) {
            $luc = now()->getTimestamp();
            DB::table('user_block_progress')->insertOrIgnore(array_map(
                fn ($id) => ['user_id' => $u->id, 'block_id' => (int) $id, 'chapter_id' => (int) $c->id, 'done_at' => $luc],
                $ids,
            ));
        } else {
            DB::table('user_block_progress')->where('user_id', $u->id)->whereIn('block_id', $ids)->delete();
        }

        return self::daXong($u, (int) $c->id);
    }

    /** Nộp một lượt làm bộ: mọi khối dùng bộ này thành đã xong (đánh dấu lần hai giữ lúc cũ). */
    public static function xongTheoBo(User $u, int $boId, int $luc): void
    {
        if (KhachXemThu::hanChe($u)) {
            return;
        }

        // Lộ trình học đợt 3: khối của bài tự kiểm theo luật đạt (xetTuKiem), không theo lượt
        $dong = DB::table('course_blocks')->join('course_sections', 'course_sections.id', '=', 'course_blocks.section_id')
            ->where('course_blocks.exercise_set_id', $boId)->whereNull('course_blocks.deleted_at')->where('course_sections.kind', '<>', 'selftest')
            ->get(['course_blocks.id', 'course_blocks.chapter_id']);

        if ($dong->isNotEmpty()) {
            DB::table('user_block_progress')->insertOrIgnore($dong->map(fn ($k) => [
                'user_id' => $u->id, 'block_id' => (int) $k->id, 'chapter_id' => (int) $k->chapter_id, 'done_at' => $luc,
            ])->all());
        }
    }

    /**
     * Lộ trình học đợt 3: sau khi chấm câu của các bộ $boIds, khối của bài tự kiểm dùng bộ đã đạt thì thành xong (đã xong thì giữ).
     *
     * @param  list<int>  $boIds
     */
    public static function xetTuKiem(User $u, array $boIds, int $luc): void
    {
        if ($boIds === [] || KhachXemThu::hanChe($u)) {
            return;
        }

        $dong = self::khoiTuKiem()->whereIn('course_blocks.exercise_set_id', $boIds)
            ->get(['course_blocks.id', 'course_blocks.chapter_id', 'course_blocks.exercise_set_id']);

        if ($dong->isEmpty()) {
            return;
        }

        $tk = BaiTap::thongKeBo($u, $dong->pluck('exercise_set_id')->map(fn ($v) => (int) $v)->unique()->values()->all());
        $dat = $dong->filter(fn ($k) => isset($tk[(int) $k->exercise_set_id]) && self::dat($tk[(int) $k->exercise_set_id]));

        if ($dat->isNotEmpty()) {
            DB::table('user_block_progress')->insertOrIgnore($dat->map(fn ($k) => [
                'user_id' => $u->id, 'block_id' => (int) $k->id, 'chapter_id' => (int) $k->chapter_id, 'done_at' => $luc,
            ])->values()->all());
        }
    }

    /** Lộ trình học đợt 3: số câu cần đúng để đạt (config lernweb.diem_dat phần trăm, ít nhất 1). */
    public static function canDat(int $scored): int
    {
        return max(1, (int) ceil($scored * (int) config('lernweb.diem_dat', 70) / 100));
    }

    /**
     * Lộ trình học đợt 3: bộ đạt khi số câu đúng đủ mức; bộ không có câu tính điểm thì đạt khi đã trả lời mọi câu.
     *
     * @param  array{items: int, scored: int, answered: int, correct: int, wrong?: int}  $tk
     */
    public static function dat(array $tk): bool
    {
        return $tk['scored'] === 0 ? $tk['items'] > 0 && $tk['answered'] >= $tk['items'] : $tk['correct'] >= self::canDat($tk['scored']);
    }

    /**
     * Lộ trình học đợt 3: kết quả theo mã khối cho các khối có bộ của chương (hoặc một phần). Khối của bài tự kiểm có thêm need, passed.
     *
     * @return array<string, array{slug: string, items: int, scored: int, answered: int, correct: int, wrong: int, need?: int, passed?: bool}>
     */
    public static function ketQuaBo(User $u, int $chuongId, ?int $phanId = null): array
    {
        $q = DB::table('course_blocks')->join('course_sections', 'course_sections.id', '=', 'course_blocks.section_id')
            ->where('course_blocks.chapter_id', $chuongId)->whereNull('course_blocks.deleted_at')->whereNotNull('course_blocks.exercise_set_id');

        if ($phanId !== null) {
            $q->where('course_blocks.section_id', $phanId);
        }

        $khoi = $q->orderBy('course_blocks.sort')->orderBy('course_blocks.id')
            ->get(['course_blocks.code', 'course_blocks.exercise_set_id', 'course_sections.kind']);

        if ($khoi->isEmpty()) {
            return [];
        }

        $boIds = $khoi->pluck('exercise_set_id')->map(fn ($v) => (int) $v)->unique()->values()->all();
        $bo = BaiTap::cacBo()->whereIn('id', $boIds)->get(['id', 'slug', 'item_count'])->keyBy('id');
        $tk = BaiTap::thongKeBo($u, $boIds);
        $ra = [];

        foreach ($khoi as $k) {
            $id = (int) $k->exercise_set_id;

            if (! isset($bo[$id])) {
                continue;
            }

            $so = $tk[$id] ?? ['items' => (int) $bo[$id]->item_count, 'scored' => (int) $bo[$id]->item_count, 'answered' => 0, 'correct' => 0, 'wrong' => 0];
            $dong = ['slug' => (string) $bo[$id]->slug, ...$so];

            if ($k->kind === 'selftest') {
                $dong['need'] = self::canDat($so['scored']);
                $dong['passed'] = self::dat($so);
            }

            $ra[(string) $k->code] = $dong;
        }

        return $ra;
    }

    /**
     * Lộ trình học đợt 4: id bộ bài tập của các bài tự kiểm thuộc chương đã xuất bản của một cấp (nguồn câu xếp trình độ).
     *
     * @return list<int>
     */
    public static function boTuKiem(int $cap): array
    {
        $chuong = self::cacChuong()->where('course_chapters.level', $cap)->pluck('course_chapters.id')->map(fn ($v) => (int) $v)->all();

        if ($chuong === []) {
            return [];
        }

        return self::khoiTuKiem()->whereIn('course_blocks.chapter_id', $chuong)->distinct()->pluck('course_blocks.exercise_set_id')
            ->map(fn ($v) => (int) $v)->values()->all();
    }

    /**
     * Lộ trình học đợt 4: cấp mà mọi chương đã xuất bản đều khoá với gói này; $goi null (mở hết) thì rỗng.
     *
     * @param  array<string, mixed>|null  $goi
     * @return list<int>
     */
    public static function capKhoa(?array $goi): array
    {
        if ($goi === null) {
            return [];
        }

        $khoa = self::chuongTheoGoi($goi)['khoa'];
        $theoCap = [];

        foreach (self::cacChuong()->get(['course_chapters.id', 'course_chapters.level']) as $c) {
            $theoCap[(int) $c->level][] = in_array((int) $c->id, $khoa, true);
        }

        $ra = [];

        foreach ($theoCap as $cap => $ds) {
            if (! in_array(false, $ds, true)) {
                $ra[] = $cap;
            }
        }

        sort($ra);

        return $ra;
    }

    /** Khối có bộ, chưa xoá, nằm trong phần bài tự kiểm. */
    private static function khoiTuKiem(): Builder
    {
        return DB::table('course_blocks')->join('course_sections', 'course_sections.id', '=', 'course_blocks.section_id')
            ->whereNull('course_blocks.deleted_at')->whereNotNull('course_blocks.exercise_set_id')->where('course_sections.kind', 'selftest');
    }

    /**
     * Phần nên học tiếp: từ chương của khối đánh dấu gần nhất, phần đầu tiên còn khối chưa xong; chương đó xong rồi thì sang chương
     * kế mở được. Chưa đánh dấu gì, hay đã hết: null.
     *
     * @param  array<string, mixed>|null  $goi
     * @return array{chapter: string, section: string, title_de: string, title_en: string|null}|null
     */
    public static function hocTiep(User $u, ?array $goi): ?array
    {
        if (KhachXemThu::hanChe($u)) {
            return null;
        }

        $cuoi = DB::table('user_block_progress as p')->join('course_blocks as b', 'b.id', '=', 'p.block_id')
            ->where('p.user_id', $u->id)->whereNull('b.deleted_at')
            ->orderByDesc('p.done_at')->orderByDesc('p.block_id')->value('p.chapter_id');
        $cap = self::trinhDo($u);

        if ($cuoi === null && $cap === null) {
            return null;
        }

        $chuong = self::cacChuong()->get(['course_chapters.id', 'course_chapters.code', 'course_chapters.level', 'course_chapters.access_tier', 'course_chapters.free_access'])->values();
        // Lộ trình học đợt 1: tiếp chương đang học nếu nó không dưới trình độ đã chọn; không thì chương đầu của trình độ đó
        $vt = $cuoi !== null ? $chuong->search(fn ($c) => (int) $c->id === (int) $cuoi) : false;

        if ($vt !== false && $cap !== null && (int) $chuong[$vt]->level < $cap) {
            $vt = false;
        }

        if ($vt === false && $cap !== null) {
            $vt = $chuong->search(fn ($c) => (int) $c->level >= $cap);
        }

        if ($vt === false) {
            return null;
        }

        $con = $chuong->slice($vt)->reject(fn ($c) => self::khoa($goi, $c))->values();

        if ($con->isEmpty()) {
            return null;
        }

        $thuTu = $con->pluck('id')->map(fn ($id) => (int) $id)->flip();
        $dong = DB::table('course_blocks as b')->join('course_sections as s', 's.id', '=', 'b.section_id')
            ->leftJoin('user_block_progress as p', fn ($j) => $j->on('p.block_id', '=', 'b.id')->where('p.user_id', '=', $u->id))
            ->whereIn('b.chapter_id', $con->pluck('id')->all())->whereNull('b.deleted_at')->whereNull('s.deleted_at')->whereNull('p.block_id')
            ->get(['b.chapter_id', 's.id', 's.code', 's.title_de', 's.title_en', 's.sort'])
            ->sortBy(fn ($r) => [$thuTu[(int) $r->chapter_id], (int) $r->sort, (int) $r->id])->first();

        if ($dong === null) {
            return null;
        }

        $ma = explode('.', (string) $dong->code);

        return ['chapter' => $ma[0], 'section' => $ma[1] ?? '', 'title_de' => (string) $dong->title_de, 'title_en' => $dong->title_en];
    }

    /**
     * Giao diện L đợt 27g: chủ đề từ vựng của chương đang học (chương lộ trình đề nghị học tiếp; hết bài mở được thì chương đầu của
     * trình độ đã chọn) và nhóm chứa nó. Trang Chủ đề mở sẵn chỗ này. Khách, người chưa chọn trình độ, chương chưa có từ: null.
     *
     * @param  array<string, mixed>|null  $goi
     * @return array{group: string, parent: string}|null
     */
    public static function chuDeDangHoc(User $u, ?array $goi): ?array
    {
        $ma = self::hocTiep($u, $goi)['chapter'] ?? null;
        $cap = $ma === null ? self::trinhDo($u) : null;

        if ($ma === null && $cap === null) {
            return null;
        }

        $chuong = self::cacChuong()->whereNotNull('course_chapters.topic_id');
        $id = ($ma !== null ? $chuong->where('course_chapters.code', $ma) : $chuong->where('course_chapters.level', $cap))->value('course_chapters.topic_id');
        $vua = NoiDung::cacChuDe()->where('id', $id)->first(['slug', 'parent_id']);

        if ($vua === null) {
            return null;
        }

        $nhom = NoiDung::cacChuDe()->where('id', $vua->parent_id)->value('slug');

        return $nhom === null ? null : ['group' => (string) $nhom, 'parent' => (string) $vua->slug];
    }

    /**
     * Giao diện L đợt 27i: chỗ đang học theo lộ trình, để các danh sách luyện kỹ năng (Đọc, Nghe, Viết, Nói, Ngữ pháp) mở sẵn đúng
     * trình độ và đúng chương. chapter là chương của bài học tiếp; không còn bài nào mở được thì null, level khi đó là trình độ đã
     * chọn. Khách, người chưa chọn trình độ và chưa học bài nào: null.
     *
     * @return array{level: int, chapter: string|null}|null
     */
    public static function dangHoc(User $u): ?array
    {
        $ma = self::hocTiep($u, Goi::khiKhoa($u))['chapter'] ?? null;
        $cap = $ma !== null ? self::cacChuong()->where('course_chapters.code', $ma)->value('course_chapters.level') : self::trinhDo($u);

        return $cap === null ? null : ['level' => (int) $cap, 'chapter' => $ma];
    }

    /**
     * Giao diện L đợt 27: bài học tiếp nằm ở đâu trong chương (khối "Học bài mới" ở Hôm nay). lessons: từng phần có nội dung của
     * chương theo thứ tự, true là đã xong hết khối; no: thứ tự của phần đang nói tới, bắt đầu từ 1. Phần không có khối nào
     * (Überblick chỉ có lời dẫn) không tính là một bài.
     *
     * @return array{level: int, no: int, lessons: list<bool>}|null
     */
    public static function viTriBai(User $u, string $chuong, string $phan): ?array
    {
        $c = self::timChuong($chuong);

        if ($c === null) {
            return null;
        }

        $dem = DB::table('course_blocks as b')
            ->leftJoin('user_block_progress as p', fn ($j) => $j->on('p.block_id', '=', 'b.id')->where('p.user_id', '=', $u->id))
            ->where('b.chapter_id', $c->id)->whereNull('b.deleted_at')
            ->groupBy('b.section_id')->selectRaw('b.section_id AS id, COUNT(*) AS n, COUNT(p.block_id) AS xong')->get()->keyBy('id');
        $ds = self::cacPhan((int) $c->id)->get(['id', 'code'])->filter(fn ($p) => $dem->has($p->id))->values();
        $i = $ds->search(fn ($p) => $p->code === "{$c->code}.{$phan}");

        return $i === false ? null : [
            'level' => (int) $c->level,
            'no' => $i + 1,
            'lessons' => $ds->map(fn ($p) => (int) $dem[$p->id]->xong >= (int) $dem[$p->id]->n)->values()->all(),
        ];
    }

    /** Khoá có chương (khoá của lộ trình học); chưa có chương thì null. */
    public static function khoaLoTrinh(): ?stdClass
    {
        $id = self::cacChuong()->value('course_chapters.course_id');

        return $id === null ? null : DB::table('courses')->where('id', $id)->first();
    }

    /** @return list<int> các cấp có chương đã xuất bản, tăng dần */
    public static function cacCap(): array
    {
        return self::cacChuong()->reorder()->distinct()->orderBy('course_chapters.level')->pluck('course_chapters.level')
            ->map(fn ($c) => (int) $c)->values()->all();
    }

    /** Trình độ người học tự chọn cho lộ trình (user_courses.placement_level của khoá có chương); khách hay chưa chọn: null. */
    public static function trinhDo(User $u): ?int
    {
        $khoa = KhachXemThu::hanChe($u) ? null : self::khoaLoTrinh();

        if ($khoa === null) {
            return null;
        }

        $cap = DB::table('user_courses')->where('user_id', $u->id)->where('course_id', $khoa->id)->value('placement_level');

        return $cap === null ? null : (int) $cap;
    }

    public static function datTrinhDo(User $u, int $cap): void
    {
        $khoa = KhachXemThu::hanChe($u) ? null : self::khoaLoTrinh();

        if ($khoa !== null) {
            KhoaHoc::luuMucTieu($u, $khoa, ['placement_level' => $cap]);
        }
    }

    public static function maCuoi(string $code): string
    {
        $p = explode('.', $code);

        return (string) end($p);
    }

    private const COT = [
        'course_chapters.id', 'course_chapters.code', 'course_chapters.level', 'course_chapters.sublevel', 'course_chapters.title_de',
        'course_chapters.title_en', 'course_chapters.title_vi', 'course_chapters.hours', 'course_chapters.meta', 'course_chapters.access_tier',
        'course_chapters.free_access', 'course_chapters.course_id', 'course_chapters.sort',
    ];

    private static function cacPhan(int $chuongId): Builder
    {
        return DB::table('course_sections')->where('chapter_id', $chuongId)->whereNull('deleted_at')->orderBy('sort')->orderBy('id');
    }

    /** @return array<string, mixed> */
    private static function meta(stdClass $c): array
    {
        $m = json_decode((string) $c->meta, true);

        return is_array($m) ? $m : [];
    }

    /**
     * @param  array<string, mixed>  $meta
     * @return array<string, mixed>
     */
    private static function dau(stdClass $c, array $meta): array
    {
        return [
            'code' => (string) $c->code, 'level' => (int) $c->level, 'sublevel' => $c->sublevel, 'title_de' => (string) $c->title_de,
            'title_en' => $c->title_en, 'title_vi' => $c->title_vi, 'hours' => $c->hours !== null ? (int) $c->hours : null,
            'theme' => is_string($meta['theme'] ?? null) ? $meta['theme'] : null,
        ];
    }

    /** @return array<string, mixed> */
    private static function dauPhan(stdClass $p): array
    {
        return [
            'code' => (string) $p->code, 'kind' => (string) $p->kind, 'lesson_code' => $p->lesson_code,
            'title_de' => (string) $p->title_de, 'title_en' => $p->title_en,
        ];
    }

    /** @return array{0: string|null, 1: string|null} mã chương liền trước, liền sau trong cùng khoá */
    private static function lienKe(stdClass $c): array
    {
        $ma = self::cacChuong()->where('course_chapters.course_id', $c->course_id)->pluck('course_chapters.code')->map(fn ($x) => (string) $x)->values();
        $i = $ma->search((string) $c->code);

        return $i === false ? [null, null] : [$ma->get($i - 1), $ma->get($i + 1)];
    }
}
