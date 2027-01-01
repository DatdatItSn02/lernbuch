<?php

namespace App\Support\LuyenTap;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\BanDichAnh;
use App\Support\DichMay\KhoBanDich;
use App\Support\DichMay\NguonDich;
use App\Support\Goi\KhoaNoiDung;
use App\Support\GoiYBaiHoc;
use App\Support\Hoc\HuyHieu;
use App\Support\Hoc\LapLich;
use App\Support\KhoaHocChuong;
use App\Support\Nghe\BaiNghe;
use App\Support\NoiDung;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use stdClass;

/**
 * Bài tập theo Lernbuch (exercises.js, main.py: /ex/sets, /ex/session, /ex/result): bộ bài theo cấp, Ôn tập, Số nhiều;
 * phiên làm bài (theo bộ, Luyện nhanh, Ôn câu sai); ghi kết quả (máy chủ chấm lại, đếm đúng liên tiếp, cộng xu).
 */
final class BaiTap
{
    /** Tiếng gốc được dịch máy sang tiếng giao diện khác (nội dung Lernbuch cũ viết tiếng Việt). */
    public const BASE_LANG = 'vi';

    /** Tiếng giải thích người học thấy được (Đức–Anh đợt 1): nội dung tiếng Việt cũ và nội dung Đức–Anh, hiện nguyên văn. */
    public const TIENG_GOC = ['vi', 'en'];

    /** Tiếng gốc của nội dung khoá học Đức–Anh. */
    public const TIENG_ANH = 'en';

    /** Xu cho mỗi câu đúng (Lernbuch EX_COINS): câu bài tập 5, câu chia động từ 10. */
    public const XU_CAU = 5;

    public const XU_DONG_TU = 10;

    /** Loại lượt làm bài (exercise_runs.mode): theo bộ, Luyện nhanh, Số nhiều, Ôn câu sai, Chia động từ. */
    public const LOAI = ['set', 'quick', 'plural', 'wrong_review', 'conjugate'];

    /** Chấm ngay từng câu, hoặc làm cả phiếu rồi chấm. */
    public const CACH_CHAM = ['instant', 'sheet'];

    public const N_TOI_THIEU = 3;

    public const N_TOI_DA = 60;

    /** Một lần gửi kết quả có tối đa chừng này câu. */
    public const CAU_TOI_DA = 100;

    /** Trung bình mỗi câu nhanh hơn chừng này (mili giây) thì vẫn ghi kết quả nhưng không cộng xu. */
    public const MS_MOI_CAU = 1000;

    /** Đúng liên tiếp chừng này lần thì câu tính là đã thuộc (Lernbuch: streak ≥ 2). */
    public const DA_THUOC = 2;

    /** Bộ Ôn tập (tài liệu "Chương ngữ pháp") có slug bắt đầu bằng chữ này: để riêng, không trộn vào Luyện nhanh. */
    public const TIEN_TO_ON_TAP = 'dx-';

    /** Đức–Anh đợt 2: bộ của khoá học theo chương; không hiện ở thư viện, không vào Luyện nhanh. */
    public const PHAN_KHOA_HOC = 'course';

    /** Giờ trên máy được chạy nhanh hơn giờ máy chủ tối đa chừng này; quá thì lấy giờ máy chủ. */
    private const LECH_GIO_MS = 60_000;

    /** Bộ bài đã xuất bản của khoá học, giải thích bằng tiếng Việt. */
    public static function cacBo(): Builder
    {
        return self::locBo(DB::table('exercise_sets'));
    }

    /** Câu đã xuất bản thuộc bộ đã xuất bản (đã nối bảng exercise_sets). */
    public static function cacCau(): Builder
    {
        return self::locBo(DB::table('exercises')->join('exercise_sets', 'exercise_sets.id', '=', 'exercises.set_id'))
            ->where('exercises.status', 'published')->whereNull('exercises.deleted_at');
    }

    /**
     * Hai dòng cùng slug khác tiếng giải thích (hiếm: slug trùng giữa nội dung cũ và Đức–Anh): lấy dòng đúng tiếng giao diện,
     * rồi tiếng Anh.
     */
    public static function uuTienTieng(Builder $q, string $cot = 'base_lang'): Builder
    {
        return $q->orderByRaw("CASE WHEN {$cot} = ? THEN 0 WHEN {$cot} = 'en' THEN 1 ELSE 2 END", [App::getLocale()]);
    }

    /**
     * Mỗi slug một bộ: cùng slug có bản tiếng Việt và tiếng Anh thì lấy bản hợp tiếng giao diện (uuTienTieng).
     *
     * @param  list<string>  $slug
     * @return list<int>
     */
    public static function idTheoSlug(array $slug): array
    {
        $ds = self::uuTienTieng(self::locBo(DB::table('exercise_sets'))->whereIn('exercise_sets.slug', $slug), 'exercise_sets.base_lang')
            ->get(['exercise_sets.id', 'exercise_sets.slug']);
        $id = [];

        foreach ($ds as $d) {
            $id[(string) $d->slug] ??= (int) $d->id;
        }

        return array_values($id);
    }

    private static function locBo(Builder $q): Builder
    {
        // Bộ chỉ dành cho người học qua một tiếng (vd dịch Việt → Đức) thì ẩn với người dùng giao diện tiếng khác
        return $q->where('exercise_sets.lang', NoiDung::LANG)->whereIn('exercise_sets.base_lang', self::TIENG_GOC)
            ->where('exercise_sets.status', 'published')->whereNull('exercise_sets.deleted_at')
            ->where(fn (Builder $w) => $w->whereNull('exercise_sets.needs_base_lang')->orWhere('exercise_sets.needs_base_lang', App::getLocale()));
    }

    /**
     * Chương có bài chính hay bài giao tiếp đang xuất bản mà không bộ bài nào (người học thấy được) gắn vào bài của chương.
     *
     * @return list<array{code: string, level: string|null, no: int, name: string, lessons: int}>
     */
    public static function chuongChuaCoBo(): array
    {
        $coBo = self::cacBo()->whereNotNull('grammar_lesson_id')->pluck('grammar_lesson_id')->map(fn ($x) => (int) $x)->all();
        $theoChuong = NguPhap::cacBai()->whereNotNull('chapter_id')->whereIn('role', ['core', 'functional'])
            ->get(['id', 'chapter_id'])->groupBy('chapter_id');
        $ra = [];

        foreach (NguPhap::cacChuong() as $c) {
            $bai = $theoChuong[$c['id']] ?? null;

            if ($bai === null || $bai->contains(fn ($b) => in_array((int) $b->id, $coBo, true))) {
                continue;
            }

            $ra[] = ['code' => $c['code'], 'level' => $c['level'], 'no' => $c['no'], 'name' => $c['name'], 'lessons' => $bai->count()];
        }

        return $ra;
    }

    /**
     * Các bộ bài kèm tiến độ của người học (số câu, đã thuộc, đang sai), bài ngữ pháp và chương mà bộ gắn vào.
     *
     * @return array{sets: list<array<string, mixed>>, lessons: list<array<string, mixed>>, chapters: list<array<string, mixed>>, empty_chapters: list<array<string, mixed>>}
     */
    public static function danhSach(User $user): array
    {
        $bo = self::cacBo()->where('section', '!=', self::PHAN_KHOA_HOC)->orderBy('sort')->orderBy('id')
            ->get(['id', 'slug', 'title', 'title_en', 'section', 'level', 'grammar_lesson_id', 'description', 'group_name', 'group_name_en', 'session_size', 'base_lang']);
        $cot = 'exercises.set_id, COUNT(*) AS n, SUM(CASE WHEN s.correct_streak >= ? THEN 1 ELSE 0 END) AS done, '
            .'SUM(CASE WHEN s.exercise_id IS NOT NULL AND s.correct_streak = 0 AND s.dismissed_at IS NULL THEN 1 ELSE 0 END) AS weak';
        $dem = self::cacCau()
            ->leftJoin('user_exercise_stats as s', fn (JoinClause $j) => $j->on('s.exercise_id', '=', 'exercises.id')->where('s.user_id', '=', $user->id))
            ->groupBy('exercises.set_id')
            ->selectRaw($cot, [self::DA_THUOC])
            ->get()->keyBy('set_id');

        $baiIds = $bo->pluck('grammar_lesson_id')->filter()->unique()->values()->all();
        $bai = NguPhap::cacBai()->whereIn('id', $baiIds)->orderBy('sort')->orderBy('id')->get(['id', 'slug', 'title', 'level', 'chapter_id', ...NguPhap::COT_TEN])->keyBy('id');
        $chuong = NguPhap::cacChuong($bai->pluck('chapter_id')->filter()->unique()->values()->all());
        $maChuong = array_column($chuong, 'code', 'id');

        $sets = [];
        $banTen = self::banDichTenBo($bo->all());

        foreach ($bo as $b) {
            $d = $dem[$b->id] ?? null;

            if ($d === null) {
                continue;
            }

            $baiCua = $b->grammar_lesson_id !== null ? ($bai[$b->grammar_lesson_id] ?? null) : null;
            $ten = self::tenBo($b, $banTen);
            $sets[] = [
                'slug' => (string) $b->slug,
                'title' => $ten['title'],
                'section' => (string) $b->section,
                'base_lang' => (string) $b->base_lang,
                'level' => NoiDung::CAP[(int) $b->level] ?? null,
                'lesson' => $baiCua !== null ? (string) $baiCua->slug : null,
                'group' => $ten['group'],
                'note' => $ten['note'],
                'count' => (int) $d->n,
                'done' => (int) $d->done,
                'weak' => (int) $d->weak,
                'session' => $b->session_size !== null ? (int) $b->session_size : null,
            ];
        }

        $lessons = [];

        foreach ($bai as $x) {
            $lessons[] = [
                'slug' => (string) $x->slug,
                'title' => (string) $x->title,
                'title_de' => NguPhap::truongTen($x)['title_de'],
                'title_local' => NguPhap::tenTheoTieng($x),
                'level' => NoiDung::CAP[(int) $x->level] ?? null,
                'chapter' => $x->chapter_id !== null ? ($maChuong[(int) $x->chapter_id] ?? null) : null,
            ];
        }

        return [
            'sets' => $sets,
            'lessons' => $lessons,
            'chapters' => array_map(fn (array $c) => array_diff_key($c, ['id' => 0]), $chuong),
            'empty_chapters' => self::chuongChuaCoBo(),
        ];
    }

    /**
     * Câu cho một phiên làm bài (Lernbuch /ex/session). Có bộ và theo thứ tự thì lấy đúng thứ tự trong bộ;
     * còn lại ưu tiên câu đang sai, rồi câu chưa làm, câu mới đúng một lần, câu đã thuộc; cùng nhóm thì ngẫu nhiên.
     * Không chọn bộ (Luyện nhanh) thì không lấy bộ Ôn tập; Ôn câu sai lấy câu đã làm mà chưa thuộc ở mọi bộ.
     *
     * @param  list<string>  $boSlug
     * @param  list<int>  $cap  cấp của bộ; bộ không có cấp (Số nhiều, Ôn tập từ vựng) hợp mọi cấp
     * @param  array<string, mixed>|null  $goi  gói khi còn nội dung khoá (G4 tuần 1); null là không lọc
     * @return list<array<string, mixed>>
     */
    public static function phien(User $user, array $boSlug, array $cap, bool $chiSai, int $n, bool $theoThuTu, ?array $goi = null, int $boQua = 0): array
    {
        // Bộ bài mở đầu dạy nối tiếp: luôn làm cả bộ, đúng thứ tự
        if ($boSlug === [self::BO_BAT_DAU] && ! $chiSai) {
            [$theoThuTu, $n] = [true, self::N_TOI_DA];
        }

        $n = max(self::N_TOI_THIEU, min(self::N_TOI_DA, $n));
        $q = self::cacCau()
            ->leftJoin('user_exercise_stats as s', fn (JoinClause $j) => $j->on('s.exercise_id', '=', 'exercises.id')->where('s.user_id', '=', $user->id));

        if ($boSlug !== []) {
            $q->whereIn('exercise_sets.id', self::idTheoSlug($boSlug));
        }

        if ($cap !== []) {
            $q->where(fn (Builder $w) => $w->whereIn('exercise_sets.level', $cap)->orWhereNull('exercise_sets.level'));
        }

        // G4 tuần 1: không nêu bộ thì chỉ lấy câu của bộ mở theo gói (bộ nêu tên đã được controller kiểm)
        if ($goi !== null && $boSlug === []) {
            KhoaNoiDung::loc($q, $goi, 'exercise');
        }

        if ($chiSai) {
            $q->whereNotNull('s.exercise_id')->where('s.correct_streak', '<', self::DA_THUOC)->whereNull('s.dismissed_at');
        } elseif ($boSlug === []) {
            $q->where('exercise_sets.slug', 'not like', self::TIEN_TO_ON_TAP.'%')->where('exercise_sets.section', '!=', self::PHAN_KHOA_HOC);
        }

        $theoBo = $theoThuTu && $boSlug !== [];

        if ($theoBo) {
            $q->orderBy('exercise_sets.sort')->orderBy('exercise_sets.id')->orderBy('exercises.sort')->orderBy('exercises.id');

            if ($boQua > 0) {
                $q->offset($boQua);
            }
        } else {
            $q->orderByRaw('CASE WHEN s.exercise_id IS NULL THEN 1 WHEN s.correct_streak = 0 THEN 0 WHEN s.correct_streak = 1 THEN 2 ELSE 3 END')
                ->inRandomOrder();
        }

        $ds = self::dungCau($q->limit($n)->get(self::COT_CAU)->all());

        return $theoBo ? $ds : self::tron($ds);
    }

    /**
     * Lộ trình học đợt 4: câu trắc nghiệm (từ 3 lựa chọn, không có ngữ cảnh, bộ không có bài nghe) của các bộ cho bài kiểm tra
     * xếp trình độ, lấy ngẫu nhiên $n câu, bỏ gợi ý và lời giải thích. Không xét gói: người Free cũng cần câu của cấp trên để
     * được xếp lên; mỗi lần chỉ vài câu của bài tự kiểm. Không ghi gì.
     *
     * @param  list<int>  $boIds
     * @return list<array<string, mixed>>
     */
    public static function cauTracNghiem(array $boIds, int $n): array
    {
        if ($boIds === [] || $n < 1) {
            return [];
        }

        $dong = self::cacCau()->whereIn('exercise_sets.id', $boIds)->where('exercises.kind', 'mc')->whereNull('exercise_sets.clip_id')
            ->inRandomOrder()->limit(max(40, $n * 5))->get(self::COT_CAU)->all();
        $ra = [];

        foreach (self::dungCau($dong) as $c) {
            if (count($c['options'] ?? []) < 3 || $c['ctx'] !== null || $c['set']['context'] !== null || $c['set']['script'] !== null) {
                continue;
            }

            $ra[] = ['hint' => null, 'explanation' => null] + $c;

            if (count($ra) >= $n) {
                break;
            }
        }

        return $ra;
    }

    /** Cột của một câu khi dựng câu cho app (phiên làm bài, tải bộ). */
    private const COT_CAU = [
        'exercises.id', 'exercises.sig', 'exercises.kind', 'exercises.prompt', 'exercises.answers', 'exercises.choices', 'exercises.hint',
        'exercises.explanation', 'exercises.extra', 'exercise_sets.slug as set_slug', 'exercise_sets.title as set_title',
        'exercise_sets.group_name as set_group', 'exercise_sets.description as set_note',
        'exercise_sets.title_en as set_title_en', 'exercise_sets.group_name_en as set_group_en', 'exercise_sets.base_lang as set_base_lang',
        'exercise_sets.context as set_context', 'exercise_sets.script as set_script',
        // Đức–Anh đợt 7a: bài nghe của bộ
        'exercise_sets.clip_id as set_clip_id',
    ];

    /** Tải cả một bộ để dùng khi mất mạng (G3 tuần 9): mọi câu đang hiện, đúng thứ tự trong bộ; bộ không có thì null. */
    public const TAI_TOI_DA = 500;

    /** @return list<array<string, mixed>>|null */
    public static function taiBo(string $slug): ?array
    {
        $boId = self::uuTienTieng(self::locBo(DB::table('exercise_sets'))->where('exercise_sets.slug', $slug), 'exercise_sets.base_lang')
            ->value('exercise_sets.id');

        if ($boId === null) {
            return null;
        }

        return self::dungCau(self::cacCau()->where('exercise_sets.id', $boId)
            ->orderBy('exercises.sort')->orderBy('exercises.id')->limit(self::TAI_TOI_DA)->get(self::COT_CAU)->all());
    }

    /**
     * Dựng câu cho app từ các dòng đã lấy (dùng chung cho phiên và tải bộ).
     *
     * @param  list<stdClass>  $dong
     * @return list<array<string, mixed>>
     */
    private static function dungCau(array $dong): array
    {
        $ds = [];
        $dich = KhoBanDich::bat();
        $ban = $dich ? self::banDichPhien($dong) : [];
        $anh = self::banDichAnh($dong);
        $amThanh = self::amThanhBo($dong);

        foreach ($dong as $e) {
            $cau = self::cauCham($e);
            $extra = self::extra($e);
            $ten = self::tenBo((object) ['title' => $e->set_title, 'title_en' => $e->set_title_en, 'group_name' => $e->set_group,
                'group_name_en' => $e->set_group_en, 'description' => $e->set_note], $ban);
            $motCau = [
                'id' => (int) $e->id,
                'kind' => $cau['kind'],
                'prompt' => $cau['prompt'],
                'answers' => $cau['answers'],
                'options' => $cau['options'] !== null && ! ($extra['fixed'] ?? false) ? self::tron($cau['options']) : $cau['options'],
                'hint' => $e->hint !== null ? (string) $e->hint : null,
                'explanation' => $e->explanation !== null && $e->explanation !== '' ? (string) $e->explanation : null,
                'label' => is_string($extra['label'] ?? null) ? $extra['label'] : null,
                'instr' => is_string($extra['instr'] ?? null) ? $extra['instr'] : null,
                'case_sensitive' => $cau['case_sensitive'],
                'bank' => self::dsChu($extra['bank'] ?? null),
                'tokens' => self::dsChu($extra['tokens'] ?? null),
                'lead' => is_string($extra['lead'] ?? null) && $extra['lead'] !== '' ? $extra['lead'] : null,
                'frag' => $cau['frag'],
                // Đức–Anh đợt 2: tự chấm khi không khớp mẫu, ngữ cảnh của câu, kiểu câu mở, mã nhóm
                'self' => $cau['self'],
                'ctx' => self::chuHoacNull($extra['ctx'] ?? null),
                'mode' => in_array($extra['mode'] ?? null, ['write', 'say'], true) ? (string) $extra['mode'] : null,
                'example' => (bool) ($extra['example'] ?? false),
                'grp' => self::chuHoacNull($extra['grp'] ?? null),
                ...GoiYBaiHoc::nguLieu($e->sig ?? null),
                'set' => [
                    'slug' => (string) $e->set_slug,
                    'title' => $ten['title'],
                    'group' => $ten['group'],
                    'note' => $ten['note'],
                    'context' => self::chuHoacNull($e->set_context ?? null),
                    'script' => self::chuHoacNull($e->set_script ?? null),
                    ...(isset($amThanh[(int) ($e->set_clip_id ?? 0)]) ? ['audio' => $amThanh[(int) $e->set_clip_id]] : []),
                ],
            ];

            if (($e->set_base_lang ?? null) === self::TIENG_ANH) {
                $motCau = self::dichCauAnh($motCau, $anh);
            }

            // Đức–Anh đợt 1: câu của bộ soạn bằng tiếng Anh giữ nguyên văn, không qua kho bản dịch của nội dung tiếng Việt
            $ds[] = $dich ? (($e->set_base_lang ?? self::BASE_LANG) === self::BASE_LANG ? self::dichCau($motCau, $ban) : $motCau + ['mt' => false, 'vi' => []]) : $motCau;
        }

        return $ds;
    }

    /**
     * Bài nghe (đã xuất bản, có file) của các bộ trong lô câu: một truy vấn cho cả lô (Đức–Anh đợt 7a).
     *
     * @param  list<stdClass>  $dong
     * @return array<int, array<string, mixed>>
     */
    private static function amThanhBo(array $dong): array
    {
        $ids = array_values(array_unique(array_filter(array_map(fn ($e) => (int) ($e->set_clip_id ?? 0), $dong))));

        if ($ids === []) {
            return [];
        }

        // Đức–Anh đợt 7b: bài giọng máy có url null, tts, lines
        $ra = [];

        foreach (BaiNghe::amThanh($ids) as $id => $a) {
            $ra[$id] = ['clip_id' => $id, ...$a];
        }

        return $ra;
    }

    /** Số câu mỗi trang của sổ tay câu sai. */
    public const CAU_SAI_MOI_TRANG = 20;

    /** Câu thuộc sổ tay câu sai: đã sai ít nhất một lần, chưa thuộc, chưa bấm "Đã hiểu", câu và bộ đang xuất bản. */
    private static function locCauSai(User $user): Builder
    {
        return self::cacCau()
            ->join('user_exercise_stats as s', fn (JoinClause $j) => $j->on('s.exercise_id', '=', 'exercises.id')->where('s.user_id', '=', $user->id))
            ->where('s.wrong_count', '>', 0)->where('s.correct_streak', '<', self::DA_THUOC)->whereNull('s.dismissed_at');
    }

    /**
     * Lộ trình học đợt 3: thống kê theo bộ của một người, tính trên lần trả lời gần nhất của từng câu. items: số câu đang xuất bản;
     * scored: câu tính điểm (trừ câu mở); answered: câu đã trả lời; correct: câu tính điểm lần gần nhất đúng; wrong: câu đang trong
     * sổ tay câu sai. Khách xem thử: rỗng.
     *
     * @param  list<int>  $boIds
     * @return array<int, array{items: int, scored: int, answered: int, correct: int, wrong: int}>
     */
    public static function thongKeBo(User $user, array $boIds): array
    {
        if ($boIds === [] || KhachXemThu::hanChe($user)) {
            return [];
        }

        $dong = self::cacCau()
            ->leftJoin('user_exercise_stats as s', fn (JoinClause $j) => $j->on('s.exercise_id', '=', 'exercises.id')->where('s.user_id', '=', $user->id))
            ->whereIn('exercise_sets.id', $boIds)
            ->groupBy('exercise_sets.id')
            ->selectRaw(
                "exercise_sets.id as bo, COUNT(*) as items, SUM(CASE WHEN exercises.kind <> 'open' THEN 1 ELSE 0 END) as scored,
                SUM(CASE WHEN s.exercise_id IS NOT NULL THEN 1 ELSE 0 END) as answered,
                SUM(CASE WHEN exercises.kind <> 'open' AND s.last_correct = 1 THEN 1 ELSE 0 END) as correct,
                SUM(CASE WHEN s.wrong_count > 0 AND s.correct_streak < ? AND s.dismissed_at IS NULL THEN 1 ELSE 0 END) as wrong",
                [self::DA_THUOC],
            )
            ->get();
        $ra = [];

        foreach ($dong as $d) {
            $ra[(int) $d->bo] = [
                'items' => (int) $d->items, 'scored' => (int) $d->scored, 'answered' => (int) $d->answered,
                'correct' => (int) $d->correct, 'wrong' => (int) $d->wrong,
            ];
        }

        return $ra;
    }

    public static function demCauSai(User $user): int
    {
        return self::locCauSai($user)->count();
    }

    /**
     * Sổ tay câu sai (G3 tuần 5): mới sai trước, kèm câu trả lời cuối, đáp án, giải thích, bộ và bài ngữ pháp.
     *
     * @return array{data: list<array<string, mixed>>, meta: array{page: int, pages: int, total: int}}
     */
    public static function cauSai(User $user, int $trang): array
    {
        $tong = self::demCauSai($user);
        $soTrang = max(1, (int) ceil($tong / self::CAU_SAI_MOI_TRANG));
        $trang = max(1, min($trang, $soTrang));
        $dong = self::locCauSai($user)->orderByDesc('s.last_at')->orderByDesc('exercises.id')->forPage($trang, self::CAU_SAI_MOI_TRANG)->get([
            'exercises.id', 'exercises.kind', 'exercises.prompt', 'exercises.answers', 'exercises.choices', 'exercises.hint',
            'exercises.explanation', 'exercises.extra', 'exercise_sets.slug as set_slug', 'exercise_sets.title as set_title',
            'exercise_sets.group_name as set_group', 'exercise_sets.description as set_note',
            'exercise_sets.title_en as set_title_en', 'exercise_sets.group_name_en as set_group_en', 'exercise_sets.grammar_lesson_id', 'exercise_sets.base_lang as set_base_lang',
            's.last_answer', 's.wrong_count', 's.last_at',
        ]);
        $bai = NguPhap::cacBai()->whereIn('id', $dong->pluck('grammar_lesson_id')->filter()->unique()->values()->all())
            ->get(['id', 'slug', 'title', ...NguPhap::COT_TEN])->keyBy('id');
        $dich = KhoBanDich::bat();
        $ban = $dich ? self::banDichPhien($dong->all()) : [];
        $anh = self::banDichAnh($dong->all());
        $ds = [];

        foreach ($dong as $e) {
            $cau = self::cauCham($e);
            $ten = self::tenBo((object) ['title' => $e->set_title, 'title_en' => $e->set_title_en, 'group_name' => $e->set_group,
                'group_name_en' => $e->set_group_en, 'description' => $e->set_note], $ban);
            $b = $e->grammar_lesson_id !== null ? ($bai[(int) $e->grammar_lesson_id] ?? null) : null;
            $motCau = [
                'id' => (int) $e->id,
                'kind' => $cau['kind'],
                'prompt' => $cau['prompt'],
                'answer' => $cau['answers'][0] ?? null,
                'last_answer' => $e->last_answer !== null ? (string) $e->last_answer : null,
                'wrong_count' => (int) $e->wrong_count,
                'last_at' => $e->last_at !== null ? (int) $e->last_at : null,
                'explanation' => $e->explanation !== null && $e->explanation !== '' ? (string) $e->explanation : null,
                'set' => ['slug' => (string) $e->set_slug, 'title' => $ten['title']],
                'lesson' => $b !== null ? ['slug' => (string) $b->slug, 'title' => NguPhap::tenTheoTieng($b) ?? (string) $b->title] : null,
            ];

            if (($e->set_base_lang ?? null) === self::TIENG_ANH) {
                $motCau = self::dichCauAnh($motCau, $anh);
            }

            // Đức–Anh đợt 1: câu của bộ soạn bằng tiếng Anh giữ nguyên văn, không qua kho bản dịch của nội dung tiếng Việt
            $ds[] = $dich ? (($e->set_base_lang ?? self::BASE_LANG) === self::BASE_LANG ? self::dichCau($motCau, $ban) : $motCau + ['mt' => false, 'vi' => []]) : $motCau;
        }

        return ['data' => $ds, 'meta' => ['page' => $trang, 'pages' => $soTrang, 'total' => $tong]];
    }

    /** Bấm "Đã hiểu" (hoặc hoàn tác). Câu người đó chưa làm lần nào: 404. Khách xem thử: 403 (tài khoản dùng chung). */
    public static function daHieu(User $user, int $cauId, bool $daHieu): bool
    {
        if (KhachXemThu::hanChe($user)) {
            throw new TuChoiAi('khach_khong_gui', 403);
        }

        $so = DB::table('user_exercise_stats')->where('user_id', $user->id)->where('exercise_id', $cauId)
            ->update(['dismissed_at' => $daHieu ? time() : null]);

        if ($so === 0 && ! DB::table('user_exercise_stats')->where('user_id', $user->id)->where('exercise_id', $cauId)->exists()) {
            abort(404);
        }

        return $daHieu;
    }

    /** Slug của bộ "Bắt đầu từ số 0" (gói bo-sung). */
    public const BO_BAT_DAU = 'bat-dau';

    /** Trường chữ của một câu trong phiên được thay bằng bản dịch (đáp án, lựa chọn, mảnh câu không bao giờ đổi). */
    public const TRUONG_DICH = ['prompt', 'explanation', 'hint', 'label', 'instr'];

    /**
     * Tên, nhóm, ghi chú của bộ theo tiếng giao diện. Tiếng Việt: như trước. Tiếng có bản dịch máy: tên tiếng Anh đã soạn nếu có,
     * không thì bản dịch (đã duyệt hay chưa), không thì tiếng Việt; tên bộ không gắn cờ.
     *
     * @param  array<string, array{text: string, da_duyet: bool}>  $ban
     * @return array{title: string, group: string|null, note: string|null}
     */
    public static function tenBo(object $bo, array $ban): array
    {
        $title = NoiDung::tenTheoNgonNgu($bo->title, $bo->title_en ?? null);
        $group = $bo->group_name !== null ? NoiDung::tenTheoNgonNgu($bo->group_name, $bo->group_name_en ?? null) : null;
        $note = $bo->description !== null ? (string) $bo->description : null;

        if (! KhoBanDich::bat()) {
            return ['title' => $title, 'group' => $group, 'note' => $note];
        }

        $dich = fn (?string $chu, ?string $soan) => $chu === null ? null : (filled($soan) ? (string) $soan : KhoBanDich::dich($chu, $ban)[0]);

        return [
            'title' => (string) $dich((string) $bo->title, $bo->title_en ?? null),
            'group' => $dich($bo->group_name !== null ? (string) $bo->group_name : null, $bo->group_name_en ?? null),
            'note' => $dich($note, null),
        ];
    }

    /**
     * Bản dịch cho tên, nhóm, ghi chú của các bộ (một truy vấn); giao diện không có bản dịch thì rỗng, không truy vấn.
     *
     * @param  list<object>  $bo
     * @return array<string, array{text: string, da_duyet: bool}>
     */
    public static function banDichTenBo(array $bo): array
    {
        if (! KhoBanDich::bat()) {
            return [];
        }

        return KhoBanDich::tra(self::chuoiViet(array_merge(...array_map(fn ($b) => [$b->title, $b->group_name, $b->description], $bo))));
    }

    /**
     * @param  list<object>  $dong
     * @return array<string, array{text: string, da_duyet: bool}>
     */
    private static function banDichPhien(array $dong): array
    {
        $chuoi = [];

        foreach ($dong as $e) {
            $x = self::extra($e);
            array_push($chuoi, $e->set_title, $e->set_group, $e->set_note, $e->explanation, $e->hint, $x['label'] ?? null, $x['instr'] ?? null);

            if (NguonDich::deTrongNgoac((string) $e->prompt)) {
                $chuoi[] = $e->prompt;
            }
        }

        return KhoBanDich::tra(self::chuoiViet($chuoi));
    }

    /**
     * Bản dịch của các câu soạn bằng tiếng Anh (khoá học Đức–Anh) ở tiếng giao diện; giao diện tiếng Anh hay lô không có câu nào thì rỗng.
     *
     * @param  list<object>  $dong
     */
    private static function banDichAnh(array $dong): BanDichAnh
    {
        $chuoi = [];

        foreach (BanDichAnh::bat() ? $dong : [] as $e) {
            if (($e->set_base_lang ?? null) === self::TIENG_ANH) {
                $x = self::extra($e);
                array_push($chuoi, $e->prompt, $e->hint, $e->explanation, $x['label'] ?? null, $x['instr'] ?? null, $x['ctx'] ?? null, $e->set_context ?? null, $e->set_script ?? null);
                array_push($chuoi, ...($e->kind === 'mc' ? self::cauCham($e)['options'] ?? [] : []));
            }
        }

        return BanDichAnh::nap($chuoi);
    }

    /**
     * Lời dặn, đề, gợi ý, ngữ cảnh của một câu theo tiếng giao diện. Đáp án, lựa chọn, mảnh câu không đổi: máy chủ chấm theo chữ gốc.
     * Câu trắc nghiệm có lựa chọn viết bằng tiếng Anh ("under the table") thì thêm options_text: chữ để hiện, cùng thứ tự với options.
     *
     * @param  array<string, mixed>  $cau
     * @return array<string, mixed>
     */
    private static function dichCauAnh(array $cau, BanDichAnh $dich): array
    {
        foreach (self::TRUONG_DICH as $truong) {
            if (is_string($cau[$truong] ?? null)) {
                $cau[$truong] = $dich->chu($cau[$truong]);
            }
        }

        if ($cau['kind'] === 'mc' && is_array($cau['options'] ?? null)) {
            $hien = array_map(fn (string $o) => (string) $dich->chu($o), $cau['options']);
            // Hai lựa chọn dịch ra giống nhau thì câu hỏi có hai đáp án: hiện chữ gốc
            $cau += $hien !== $cau['options'] && count(array_unique($hien)) === count($hien) ? ['options_text' => $hien] : [];
        }

        // Danh sách câu hay sai: đáp án và câu đã chọn chỉ để đọc
        foreach ($cau['kind'] === 'mc' ? ['answer', 'last_answer'] : [] as $truong) {
            if (is_string($cau[$truong] ?? null)) {
                $cau[$truong] = $dich->chu($cau[$truong]);
            }
        }

        if (is_string($cau['ctx'] ?? null)) {
            $cau['ctx'] = $dich->md($cau['ctx']);
        }

        foreach (['context', 'script'] as $truong) {
            if (is_string($cau['set'][$truong] ?? null)) {
                $cau['set'][$truong] = $dich->md($cau['set'][$truong]);
            }
        }

        return $cau;
    }

    /**
     * Thay các trường chữ của một câu bằng bản dịch; thêm mt (có trường đang hiện bản chưa duyệt) và vi (trường còn tiếng Việt).
     *
     * @param  array<string, mixed>  $cau
     * @param  array<string, array{text: string, da_duyet: bool}>  $ban
     * @return array<string, mixed>
     */
    private static function dichCau(array $cau, array $ban): array
    {
        $mt = false;
        $vi = [];

        foreach (self::TRUONG_DICH as $truong) {
            if (! is_string($cau[$truong] ?? null)) {
                continue;
            }

            if ($truong === 'prompt' && ! NguonDich::deTrongNgoac($cau['prompt'])) {
                continue;
            }

            [$chu, $co] = KhoBanDich::dich($cau[$truong], $ban);
            $cau[$truong] = $chu;
            $mt = $mt || $co === 'mt';

            if ($co === 'vi') {
                $vi[] = $truong;
            }
        }

        return $cau + ['mt' => $mt, 'vi' => $vi];
    }

    /**
     * Các chuỗi tiếng Việt (bỏ null, bỏ trùng) để tra bản dịch.
     *
     * @param  list<mixed>  $chuoi
     * @return list<string>
     */
    private static function chuoiViet(array $chuoi): array
    {
        return array_values(array_unique(array_filter(array_map(fn ($c) => is_string($c) ? $c : null, $chuoi), fn ($c) => $c !== null && KhoBanDich::laTiengViet($c))));
    }

    /**
     * Câu ở dạng để chấm: đáp án, lựa chọn (trắc nghiệm, đủ cả đáp án đúng), phân biệt hoa thường, phần đã sửa (câu sửa lỗi).
     * Như Lernbuch: đáp án lưu khác lựa chọn chỉ ở hoa thường hay dấu câu thì dùng đúng chữ của lựa chọn.
     *
     * @return array{kind: string, prompt: string, answers: list<string>, options: list<string>|null, case_sensitive: bool, frag: list<string>, self: bool}
     */
    public static function cauCham(stdClass $e): array
    {
        $dapAn = self::dsChu(json_decode((string) $e->answers, true)) ?? [];
        $luaChon = self::dsChu($e->choices !== null ? json_decode((string) $e->choices, true) : null);
        $extra = self::extra($e);

        if ($luaChon !== null) {
            $nk = fn (string $t) => (string) preg_replace('/[^\p{L}\p{N}_]+/u', '', mb_strtolower($t));

            if ($dapAn !== []) {
                foreach ($luaChon as $o) {
                    if ($nk($o) === $nk($dapAn[0])) {
                        if ($o !== $dapAn[0]) {
                            $dapAn[0] = $o;
                        }

                        break;
                    }
                }

                if (! in_array($dapAn[0], $luaChon, true)) {
                    $luaChon[] = $dapAn[0];
                }
            }

            $luaChon = array_values(array_unique($luaChon));
        }

        return [
            'kind' => (string) $e->kind,
            'prompt' => (string) $e->prompt,
            'answers' => $dapAn,
            'options' => $luaChon,
            'case_sensitive' => (bool) ($extra['case_sensitive'] ?? false),
            'frag' => self::dsChu($extra['frag'] ?? null) ?? [],
            'self' => (bool) ($extra['self'] ?? false),
        ];
    }

    /**
     * Ghi một lượt làm bài. Máy chủ chấm lại từng câu theo chữ người học đã trả lời (cùng quy tắc với app), mỗi câu tính
     * lần trả lời đầu tiên. Gửi lại cùng mã (uid) thì không ghi lần hai, xu không cộng lần hai.
     *
     * @param  array{uid: string, mode: string, grading: string, set: string|null, started_at_ms: int, finished_at_ms: int, items: list<array{id?: int, sig?: string, answer: string, self?: bool}>}  $vao
     * @return array<string, mixed>
     */
    public static function ghiKetQua(User $user, array $vao): array
    {
        return DB::transaction(function () use ($user, $vao) {
            $now = now();
            $giay = $now->getTimestamp();

            // Khoá theo người như lượt chấm thẻ: mỗi lúc một lần ghi của người này
            DB::table('user_stats')->insertOrIgnore(['user_id' => $user->id, 'updated_at' => $giay]);
            $tong = DB::table('user_stats')->where('user_id', $user->id)->lockForUpdate()->first();

            $cu = DB::table('exercise_runs')->where('user_id', $user->id)->where('client_uid', $vao['uid'])->first();

            if ($cu !== null) {
                return [
                    'duplicate' => true,
                    'coins' => (int) $cu->coins,
                    'correct' => (int) $cu->correct,
                    'total' => (int) $cu->total,
                    'too_fast' => $cu->no_coin_reason !== null,
                    'items' => [],
                    'today' => self::homNay($user),
                ];
            }

            $dongTu = $vao['mode'] === 'conjugate';
            $cham = $dongTu ? self::chamDongTu($vao['items']) : self::chamCau($vao['items']);

            if ($cham === []) {
                throw ValidationException::withMessages(['items' => __('api.khong_co_cau')]);
            }

            // Đức–Anh đợt 2: câu mở không tính điểm; câu tự chấm đúng tính đúng nhưng không cộng xu
            $tinh = array_values(array_filter($cham, fn (array $c) => ! ($c['open'] ?? false)));
            $dung = count(array_filter($tinh, fn (array $c) => $c['score'] === ChamBaiTap::DUNG));
            $dungTuCham = count(array_filter($tinh, fn (array $c) => ($c['self'] ?? false)));
            $tongCau = count($tinh);
            $nowMs = (int) $now->getTimestampMs();
            $xongMs = $vao['finished_at_ms'] > $nowMs + self::LECH_GIO_MS ? $nowMs : $vao['finished_at_ms'];
            $batDauMs = min($vao['started_at_ms'], $xongMs);
            $quaNhanh = $tongCau > 0 && $xongMs - $batDauMs < $tongCau * self::MS_MOI_CAU;
            $xu = $quaNhanh ? 0 : ($dung - $dungTuCham) * ($dongTu ? self::XU_DONG_TU : self::XU_CAU);
            $xong = intdiv($xongMs, 1000);

            $boId = $vao['set'] !== null ? self::uuTienTieng(self::cacBo()->where('slug', $vao['set']))->value('id') : null;
            $runId = (int) DB::table('exercise_runs')->insertGetId([
                'user_id' => $user->id,
                'client_uid' => $vao['uid'],
                'set_id' => $boId,
                'mode' => $vao['mode'],
                'grading' => $vao['grading'],
                'total' => $tongCau,
                'correct' => $dung,
                'coins' => $xu,
                'no_coin_reason' => $quaNhanh ? 'too_fast' : null,
                'started_at' => intdiv($batDauMs, 1000),
                'finished_at' => $xong,
            ]);

            // Đức–Anh đợt 3: nộp một lượt làm bộ thì khối khoá học dùng bộ này thành đã xong
            if ($boId !== null) {
                KhoaHocChuong::xongTheoBo($user, (int) $boId, $xong);
            }

            if (! $dongTu) {
                self::ghiThongKeCau($user->id, $cham, $xong);
                // Lộ trình học đợt 3: bài tự kiểm thành xong khi đạt (tính cả lượt ôn câu sai không có bộ)
                $boCuaCau = DB::table('exercises')->whereIn('id', array_column($cham, 'id'))->distinct()->pluck('set_id')
                    ->map(fn ($v) => (int) $v)->values()->all();
                KhoaHocChuong::xetTuKiem($user, $boCuaCau, $xong);
            }

            if ($xu > 0) {
                $soDu = (int) $tong->coins_balance + $xu;
                DB::table('user_stats')->where('user_id', $user->id)->update([
                    'coins_total' => (int) $tong->coins_total + $xu,
                    'coins_balance' => $soDu,
                    'updated_at' => $giay,
                ]);
                DB::table('coin_transactions')->insert([
                    'user_id' => $user->id,
                    'amount' => $xu,
                    'reason' => 'exercise',
                    'ref_type' => 'exercise_run',
                    'ref_id' => $runId,
                    'balance_after' => $soDu,
                    'created_at' => $giay,
                ]);
            }

            self::ghiNgay($user, $xong, count($cham), $xu);
            // G3 tuần 7: huy hiệu mới (vd làm đúng 100 câu), kèm vào kết quả chỉ khi có
            $huyHieu = HuyHieu::xet($user);

            return [
                ...($huyHieu !== [] ? ['achievements' => $huyHieu] : []),
                'duplicate' => false,
                'coins' => $xu,
                'correct' => $dung,
                'total' => $tongCau,
                'too_fast' => $quaNhanh,
                'items' => array_map(fn (array $c) => array_diff_key($c, ['answer' => 0, 'open' => 0, 'self' => 0]), $cham),
                'today' => self::homNay($user),
            ];
        }, 3);
    }

    /**
     * Chấm lại câu bài tập; câu không còn (đã gỡ) thì bỏ, một câu gửi hai lần thì lấy lần đầu.
     *
     * Đức–Anh đợt 2: câu open không chấm (điểm 2, cờ open); câu có extra.self mà người học tự bấm đúng (self = true) thì 2,
     * cờ self.
     *
     * @param  list<array{id?: int, sig?: string, answer: string, self?: bool}>  $items
     * @return list<array{id: int, score: int, answer: string, open?: true, self?: true}>
     */
    private static function chamCau(array $items): array
    {
        $ids = array_values(array_unique(array_map(fn (array $i) => (int) ($i['id'] ?? 0), $items)));
        $cau = self::cacCau()->whereIn('exercises.id', $ids)
            ->get(['exercises.id', 'exercises.kind', 'exercises.prompt', 'exercises.answers', 'exercises.choices', 'exercises.extra'])
            ->keyBy('id');
        $ra = [];

        foreach ($items as $i) {
            $id = (int) ($i['id'] ?? 0);

            if (isset($ra[$id]) || ! isset($cau[$id])) {
                continue;
            }

            $c = self::cauCham($cau[$id]);

            if ($c['kind'] === 'open') {
                $ra[$id] = ['id' => $id, 'score' => ChamBaiTap::DUNG, 'answer' => $i['answer'], 'open' => true];

                continue;
            }

            $diem = ChamBaiTap::cham($c, $i['answer']);

            if ($diem !== ChamBaiTap::DUNG && $c['self'] && ($i['self'] ?? false) === true) {
                $ra[$id] = ['id' => $id, 'score' => ChamBaiTap::DUNG, 'answer' => $i['answer'], 'self' => true];

                continue;
            }

            $ra[$id] = ['id' => $id, 'score' => $diem, 'answer' => $i['answer']];
        }

        return array_values($ra);
    }

    /**
     * Chấm lại câu chia động từ theo mã câu (v:động từ:dạng); động từ không còn thì bỏ.
     *
     * @param  list<array{id?: int, sig?: string, answer: string}>  $items
     * @return list<array{sig: string, score: int, answer: string}>
     */
    private static function chamDongTu(array $items): array
    {
        $ra = [];

        foreach ($items as $i) {
            $sig = (string) ($i['sig'] ?? '');

            if ($sig === '' || isset($ra[$sig])) {
                continue;
            }

            $dapAn = DongTu::dapAnLuyen($sig);

            if ($dapAn === null) {
                continue;
            }

            $cau = ['kind' => 'fill', 'prompt' => '', 'answers' => $dapAn, 'options' => null, 'case_sensitive' => false, 'frag' => []];
            $ra[$sig] = ['sig' => $sig, 'score' => ChamBaiTap::cham($cau, $i['answer']), 'answer' => $i['answer']];
        }

        return array_values($ra);
    }

    /**
     * Đúng/sai từng câu: đếm đúng, sai, số lần đúng liên tiếp (sai thì về 0). Kết quả tới trễ (làm trước lần đã ghi)
     * chỉ cộng vào số đếm, không đổi chuỗi đúng và lần trả lời cuối.
     *
     * @param  list<array{id: int, score: int, answer: string}>  $cham
     */
    private static function ghiThongKeCau(int $userId, array $cham, int $luc): void
    {
        $cu = DB::table('user_exercise_stats')->where('user_id', $userId)->whereIn('exercise_id', array_column($cham, 'id'))->get()->keyBy('exercise_id');
        $hang = [];

        foreach ($cham as $c) {
            $p = $cu[$c['id']] ?? null;
            $dung = $c['score'] === ChamBaiTap::DUNG;
            $truoc = $p !== null
                ? ['correct_count' => (int) $p->correct_count, 'wrong_count' => (int) $p->wrong_count, 'correct_streak' => (int) $p->correct_streak,
                    'last_correct' => $p->last_correct, 'last_answer' => $p->last_answer, 'last_at' => $p->last_at !== null ? (int) $p->last_at : null,
                    'dismissed_at' => $p->dismissed_at !== null ? (int) $p->dismissed_at : null]
                : ['correct_count' => 0, 'wrong_count' => 0, 'correct_streak' => 0, 'last_correct' => null, 'last_answer' => null, 'last_at' => null, 'dismissed_at' => null];
            $moiHon = $truoc['last_at'] === null || $luc >= $truoc['last_at'];
            $hang[] = [
                'user_id' => $userId,
                'exercise_id' => $c['id'],
                'correct_count' => min(65535, $truoc['correct_count'] + ($dung ? 1 : 0)),
                'wrong_count' => min(65535, $truoc['wrong_count'] + ($dung ? 0 : 1)),
                'correct_streak' => $moiHon ? ($dung ? min(255, $truoc['correct_streak'] + 1) : 0) : $truoc['correct_streak'],
                'last_correct' => $moiHon ? ($dung ? 1 : 0) : $truoc['last_correct'],
                'last_answer' => $moiHon ? mb_substr($c['answer'], 0, 500) : $truoc['last_answer'],
                'last_at' => $moiHon ? $luc : $truoc['last_at'],
                // Đã bấm "Đã hiểu" mà lần mới hơn lại sai: câu quay lại sổ tay câu sai
                'dismissed_at' => $moiHon && ! $dung ? null : $truoc['dismissed_at'],
            ];
        }

        DB::table('user_exercise_stats')->upsert(
            $hang,
            ['user_id', 'exercise_id'],
            ['correct_count', 'wrong_count', 'correct_streak', 'last_correct', 'last_answer', 'last_at', 'dismissed_at'],
        );
    }

    /** Số liệu ngày: số câu bài tập đã làm và xu (bài tập không tính vào mục tiêu ngày và chuỗi ngày, như Lernbuch). */
    private static function ghiNgay(User $user, int $luc, int $soCau, int $xu): void
    {
        $ngay = LapLich::dauNgay($luc, $user->timezone);
        $co = DB::table('user_daily_stats')->where('user_id', $user->id)->where('day_start', $ngay)->first();

        if ($co === null) {
            DB::table('user_daily_stats')->insert(['user_id' => $user->id, 'day_start' => $ngay, 'exercises' => min(65535, $soCau), 'coins' => $xu]);

            return;
        }

        DB::table('user_daily_stats')->where('user_id', $user->id)->where('day_start', $ngay)->update([
            'exercises' => min(65535, (int) $co->exercises + $soCau),
            'coins' => (int) $co->coins + $xu,
        ]);
    }

    /** @return array{coins: int, coins_today: int, exercises_today: int} */
    private static function homNay(User $user): array
    {
        $ngay = DB::table('user_daily_stats')->where('user_id', $user->id)->where('day_start', LapLich::dauNgay(now()->getTimestamp(), $user->timezone))->first();

        return [
            'coins' => (int) DB::table('user_stats')->where('user_id', $user->id)->value('coins_balance'),
            'coins_today' => $ngay !== null ? (int) $ngay->coins : 0,
            'exercises_today' => $ngay !== null ? (int) $ngay->exercises : 0,
        ];
    }

    /** @return array<string, mixed> */
    private static function extra(stdClass $e): array
    {
        $x = $e->extra !== null ? json_decode((string) $e->extra, true) : null;

        return is_array($x) ? $x : [];
    }

    /** Chữ khác trống thì trả nguyên, còn lại null. */
    private static function chuHoacNull(mixed $v): ?string
    {
        return is_string($v) && trim($v) !== '' ? $v : null;
    }

    /** @return list<string>|null danh sách chữ (bỏ giá trị không phải chữ); không phải danh sách thì null */
    private static function dsChu(mixed $v): ?array
    {
        if (! is_array($v)) {
            return null;
        }

        return array_values(array_map('strval', array_filter($v, fn ($x) => is_string($x) || is_int($x) || is_float($x))));
    }

    /**
     * @template T
     *
     * @param  list<T>  $ds
     * @return list<T>
     */
    private static function tron(array $ds): array
    {
        shuffle($ds);

        return $ds;
    }
}
