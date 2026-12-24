<?php

namespace App\Support\LoTrinh;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\De\DeLuyen;
use App\Support\Doc\BaiDoc;
use App\Support\Goi\Goi;
use App\Support\Goi\KhoaNoiDung;
use App\Support\Hoc\KyNangYeu;
use App\Support\KhoaHoc;
use App\Support\LuyenTap\NguPhap;
use App\Support\Nghe\BaiNghe;
use App\Support\Noi\DeNoi;
use App\Support\NoiDung;
use App\Support\Viet\DeViet;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Lộ trình học (G5 tuần 9): module theo cấp, mỗi module gom nội dung đã có của thư viện. Tiến độ không lưu riêng mà tính
 * từ tiến độ sẵn có của từng nội dung, nên gỡ mục, đổi nhánh, sửa module đều không mất gì. Chỉ hiện module đã xuất bản
 * (đã duyệt) và có ít nhất một mục người này xem được.
 */
final class LoTrinh
{
    public const CAP = [0 => 'A0', 1 => 'A1', 2 => 'A2', 3 => 'B1', 4 => 'B2', 5 => 'C1', 6 => 'C2'];

    public const NHANH = [
        'general' => 'Tiếng Đức tổng quát', 'daily' => 'Tiếng Đức đời sống', 'work' => 'Tiếng Đức công việc',
        'academic' => 'Tiếng Đức học thuật', 'exam' => 'Luyện thi',
    ];

    public const LOAI = [
        'grammar' => 'Bài ngữ pháp', 'topic' => 'Chủ đề từ vựng', 'read' => 'Bài đọc', 'listen' => 'Bài nghe',
        'write' => 'Đề viết', 'speak' => 'Đề nói', 'exam' => 'Đề luyện',
    ];

    /** Nhánh mặc định theo mục tiêu đã chọn ở Cài đặt. */
    public const THEO_MUC_TIEU = [
        'study_abroad' => 'academic', 'vocational' => 'work', 'work' => 'work', 'exam' => 'exam', 'travel' => 'daily', 'other' => 'general',
    ];

    /** Kỹ năng của từng loại mục; đề luyện không thuộc kỹ năng nào. */
    public const KY_NANG = ['topic' => 'vocab', 'grammar' => 'grammar', 'listen' => 'listen', 'read' => 'read', 'write' => 'write', 'speak' => 'speak'];

    public const THU_TU_KY_NANG = ['vocab', 'grammar', 'listen', 'read', 'write', 'speak'];

    public const MUC_TOI_DA = 40;

    public const MA_TOI_DA = 16;

    /** Nội dung người học xem được của một loại. */
    public static function noiDung(string $kind): Builder
    {
        return match ($kind) {
            'grammar' => NguPhap::cacBai(),
            'topic' => NoiDung::cacChuDe()->where('depth', 3),
            'read' => BaiDoc::thuVien(),
            'listen' => BaiNghe::thuVien(),
            'write' => DeViet::thuVien(),
            'speak' => DeNoi::thuVien(),
            'exam' => DeLuyen::thuVien(),
            default => DB::table('reading_texts')->whereRaw('1 = 0'),
        };
    }

    public static function cotTen(string $kind): string
    {
        return $kind === 'topic' ? 'name_vi' : 'title';
    }

    /** Module đã xuất bản (chưa xét mục). */
    public static function cacModule(): Builder
    {
        return DB::table('path_modules')->where('status', 'published')->whereNull('deleted_at')->where('lang', NoiDung::LANG);
    }

    public static function coModule(): bool
    {
        return self::cacModule()->exists();
    }

    /**
     * Các module hiện được với người này, kèm mục và phần đã làm. Không có module đã xuất bản nào thì null (một truy vấn).
     *
     * @return list<array<string, mixed>>|null
     */
    public static function banDo(User $user): ?array
    {
        $mods = self::cacModule()->orderBy('level')->orderBy('sort')->orderBy('id')
            ->get(['id', 'code', 'level', 'title_en', 'title_vi', 'summary_en', 'summary_vi', 'tracks']);

        if ($mods->isEmpty()) {
            return null;
        }

        // G4 tuần 2: còn nội dung khoá theo gói thì đánh dấu module, mục khoá. Đã mở hết (null) thì không đọc access_tier.
        $goi = Goi::khiKhoa($user);

        if ($goi !== null) {
            $bac = DB::table('path_modules')->whereIn('id', $mods->pluck('id')->all())->pluck('access_tier', 'id');
            $mods->each(fn ($m) => $m->access_tier = $bac[$m->id] ?? null);
        }

        $items = DB::table('path_items')->whereIn('module_id', $mods->pluck('id')->all())->orderBy('sort')->orderBy('id')
            ->get(['module_id', 'kind', 'content_id']);
        $coAi = KyNangYeu::coAi($user);
        $khach = KhachXemThu::hanChe($user);
        $noiDung = [];
        $tienDo = [];
        $khoa = [];

        foreach (array_keys(self::LOAI) as $k) {
            $ids = $items->where('kind', $k)->pluck('content_id')->map(fn ($i) => (int) $i)->unique()->values()->all();

            if ($ids === [] || (! $coAi && ($k === 'write' || $k === 'speak'))) {
                $noiDung[$k] = [];

                continue;
            }

            $noiDung[$k] = self::xemDuoc($k, $ids);

            if ($goi !== null && $noiDung[$k] !== []) {
                [$bang] = KhoaNoiDung::bang($k);
                $khoa[$k] = KhoaNoiDung::khoaTrong(self::noiDung($k)->whereIn("{$bang}.id", array_keys($noiDung[$k])), $goi, $k);
            }

            $tienDo[$k] = $khach || $noiDung[$k] === [] ? [] : self::daLam($user, $k, $noiDung[$k]);
        }

        $ra = [];

        foreach ($mods as $m) {
            $ds = [];
            $moduleKhoa = $goi !== null && KhoaNoiDung::biKhoa($goi, 'module', $m);

            foreach ($items->where('module_id', $m->id) as $it) {
                $nd = $noiDung[$it->kind][(int) $it->content_id] ?? null;

                if ($nd === null) {
                    continue;
                }

                $phan = $tienDo[$it->kind][(int) $it->content_id] ?? ['ti' => 0.0, 'x' => 0];
                $ds[] = [
                    'kind' => (string) $it->kind, 'id' => (int) $it->content_id, 'title' => $nd['title'], 'de' => $nd['de'], 'to' => $nd['to'],
                    'done' => $phan['ti'] >= 1.0, 'ti' => $phan['ti'], 'locked' => $moduleKhoa || isset($khoa[$it->kind][(int) $it->content_id]),
                    'progress' => isset($nd['n']) ? ['x' => min($phan['x'], $nd['n']), 'n' => $nd['n']] : null,
                ];
            }

            if ($ds === []) {
                continue;
            }

            $vi = App::getLocale() === 'vi';
            $tenVi = $vi && filled($m->title_vi);
            $tomTat = $vi && filled($m->summary_vi) ? (string) $m->summary_vi : (filled($m->summary_en) ? (string) $m->summary_en : null);
            $tracks = json_decode((string) $m->tracks, true);
            $xong = count(array_filter($ds, fn ($d) => $d['done']));
            $ra[] = [
                'id' => (int) $m->id, 'code' => (string) $m->code, 'level' => (int) $m->level,
                'title' => $tenVi ? (string) $m->title_vi : (string) $m->title_en, 'title_lang' => $tenVi ? 'vi' : 'en',
                'summary' => $tomTat,
                'tracks' => array_values(array_intersect(array_keys(self::NHANH), is_array($tracks) ? $tracks : [])),
                'list' => $ds, 'items' => count($ds), 'done' => $xong,
                'sum' => array_sum(array_column($ds, 'ti')),
                'percent' => (int) round(100 * array_sum(array_column($ds, 'ti')) / count($ds)),
                'complete' => $xong === count($ds),
                'locked' => $moduleKhoa,
            ];
        }

        return $ra;
    }

    /**
     * Nội dung còn xem được của một loại: id → tên, tên tiếng Đức hay không, đường tới màn, số phần (chủ đề, bài nghe).
     *
     * @param  list<int>  $ids
     * @return array<int, array{title: string, de: bool, to: string, n?: int}>
     */
    private static function xemDuoc(string $k, array $ids): array
    {
        $q = self::noiDung($k)->whereIn('id', $ids);
        $ra = [];

        if ($k === 'grammar') {
            foreach ($q->get(['id', 'slug', 'title', ...NguPhap::COT_TEN]) as $b) {
                $de = filled($b->title_de);
                $ra[(int) $b->id] = ['title' => $de ? (string) $b->title_de : (NguPhap::tenTheoTieng($b) ?? (string) $b->title), 'de' => $de, 'to' => '/ngu-phap/'.$b->slug];
            }

            return $ra;
        }

        if ($k === 'topic') {
            $soThe = DB::table('cards')->whereIn('topic_id', $ids)->whereNull('owner_user_id')->where('status', 'published')
                ->whereNull('deleted_at')->where('lang', NoiDung::LANG)->groupBy('topic_id')->selectRaw('topic_id, COUNT(*) AS n')
                ->pluck('n', 'topic_id');

            foreach ($q->get(['id', 'slug', 'name_vi', 'name_en']) as $t) {
                $n = (int) ($soThe[$t->id] ?? 0);

                if ($n > 0) {
                    $ten = NoiDung::tenGon($t);
                    $ra[(int) $t->id] = ['title' => $ten['name'], 'de' => false, 'to' => '/chu-de/'.$ten['slug'], 'n' => $n];
                }
            }

            return $ra;
        }

        $duong = ['read' => '/doc/', 'listen' => '/nghe/', 'write' => '/viet/', 'speak' => '/noi/', 'exam' => '/de-luyen/'][$k];

        foreach ($q->get($k === 'listen' ? ['id', 'title', 'segment_count'] : ['id', 'title']) as $r) {
            if ($k === 'exam' && DeLuyen::cacPhan((int) $r->id) === []) {
                continue;
            }

            $ra[(int) $r->id] = ['title' => (string) $r->title, 'de' => true, 'to' => $duong.$r->id]
                + ($k === 'listen' ? ['n' => (int) $r->segment_count] : []);
        }

        return $ra;
    }

    /**
     * Phần đã làm của các nội dung một loại: id → tỉ lệ 0–1 và số phần đã làm.
     *
     * @param  array<int, array{n?: int}>  $nd
     * @return array<int, array{ti: float, x: int}>
     */
    private static function daLam(User $user, string $k, array $nd): array
    {
        $ids = array_keys($nd);
        $mot = fn (iterable $co): array => collect($co)->mapWithKeys(fn ($i) => [(int) $i => ['ti' => 1.0, 'x' => 1]])->all();

        if ($k === 'topic' || $k === 'listen') {
            $dem = $k === 'topic'
                ? DB::table('cards')->join('card_progress as cp', 'cp.card_id', '=', 'cards.id')->where('cp.user_id', $user->id)->where('cp.box', '>', 0)
                    ->whereIn('cards.topic_id', $ids)->whereNull('cards.owner_user_id')->where('cards.status', 'published')->whereNull('cards.deleted_at')
                    ->where('cards.lang', NoiDung::LANG)->groupBy('cards.topic_id')->selectRaw('cards.topic_id AS id, COUNT(*) AS n')->pluck('n', 'id')
                : DB::table('listening_progress')->where('user_id', $user->id)->whereIn('clip_id', $ids)->where('passed', 1)
                    ->groupBy('clip_id')->selectRaw('clip_id AS id, COUNT(*) AS n')->pluck('n', 'id');
            $ra = [];

            foreach ($dem as $id => $x) {
                $n = (int) ($nd[(int) $id]['n'] ?? 0);
                $ra[(int) $id] = ['ti' => $n > 0 ? min(1.0, (int) $x / $n) : 0.0, 'x' => (int) $x];
            }

            return $ra;
        }

        return $mot(match ($k) {
            'grammar' => DB::table('user_lesson_progress')->where('user_id', $user->id)->whereIn('lesson_id', $ids)->pluck('lesson_id'),
            'read' => DB::table('reading_progress')->where('user_id', $user->id)->whereIn('text_id', $ids)
                ->where(fn ($q) => $q->whereNotNull('read_at')->orWhereNotNull('quiz_at'))->pluck('text_id'),
            'write' => DB::table('writing_submissions')->where('user_id', $user->id)->where('kind', 'exam_writing')->whereIn('task_id', $ids)
                ->whereNotNull('score')->distinct()->pluck('task_id'),
            'speak' => DB::table('speaking_attempts')->where('user_id', $user->id)->whereIn('task_id', $ids)->whereIn('status', ['ok', 'old'])
                ->distinct()->pluck('task_id'),
            default => DB::table('exam_attempts')->where('user_id', $user->id)->whereIn('set_id', $ids)->where('status', 'done')
                ->distinct()->pluck('set_id'),
        });
    }

    /** Tên một nội dung nếu người học còn xem được nó (không xét AI); không thì null. Dùng ở trang quản trị. */
    public static function tenMuc(string $kind, int $id): ?string
    {
        return isset(self::LOAI[$kind]) ? (self::xemDuoc($kind, [$id])[$id]['title'] ?? null) : null;
    }

    /** Lỗi khi muốn xuất bản module (ô status): phải có ít nhất một nội dung còn xem được. */
    public static function loiXuatBan(?int $moduleId): ?string
    {
        $muc = $moduleId === null ? collect() : DB::table('path_items')->where('module_id', $moduleId)->get(['kind', 'content_id']);

        foreach ($muc as $m) {
            if (self::tenMuc((string) $m->kind, (int) $m->content_id) !== null) {
                return null;
            }
        }

        return 'Gắn ít nhất một nội dung đã xuất bản rồi mới xuất bản module.';
    }

    /** Dòng user_courses của khoá học hiện tại (null khi chưa có khoá học hoặc chưa ghi danh). */
    private static function dangKy(User $user): ?stdClass
    {
        $khoa = KhoaHoc::hienTai($user);

        return $khoa !== null ? DB::table('user_courses')->where('user_id', $user->id)->where('course_id', $khoa->id)->first() : null;
    }

    /**
     * Nhánh đang dùng: nhánh tự chọn; chưa chọn thì theo mục tiêu, nhánh đó chưa có module thì general.
     *
     * @param  array<string, int>  $soTheoNhanh
     * @return array{0: string, 1: bool}
     */
    public static function nhanh(User $user, array $soTheoNhanh): array
    {
        $dk = self::dangKy($user);

        if ($dk !== null && isset(self::NHANH[(string) $dk->track])) {
            return [(string) $dk->track, true];
        }

        $theo = self::THEO_MUC_TIEU[(string) ($dk->goal ?? '')] ?? 'general';

        return [($soTheoNhanh[$theo] ?? 0) > 0 ? $theo : 'general', false];
    }

    /** @return array<string, mixed> Dữ liệu cho GET lo-trinh. */
    public static function choApi(User $user): array
    {
        $mods = self::banDo($user) ?? [];
        $so = [];

        foreach (array_keys(self::NHANH) as $n) {
            $so[$n] = count(array_filter($mods, fn ($m) => in_array($n, $m['tracks'], true)));
        }

        [$nhanh, $daChon] = self::nhanh($user, $so);
        $cua = array_values(array_filter($mods, fn ($m) => in_array($nhanh, $m['tracks'], true)));
        $tongMuc = array_sum(array_column($cua, 'items'));
        $theoCap = [];

        foreach ($cua as $m) {
            $theoCap[$m['level']][] = [
                'id' => $m['id'], 'code' => $m['code'], 'title' => $m['title'], 'title_lang' => $m['title_lang'], 'summary' => $m['summary'],
                'items' => $m['items'], 'done' => $m['done'], 'percent' => $m['percent'],
                ...($m['locked'] ? ['locked' => true] : []),
            ];
        }

        return [
            'track' => $nhanh, 'chosen' => $daChon,
            'tracks' => array_map(fn ($n) => ['code' => $n, 'modules' => $so[$n]], array_keys(self::NHANH)),
            'summary' => [
                'modules' => count($cua), 'done' => count(array_filter($cua, fn ($m) => $m['complete'])),
                'percent' => $tongMuc > 0 ? (int) round(100 * array_sum(array_column($cua, 'sum')) / $tongMuc) : 0,
            ],
            'next' => self::tiepTheo($cua),
            'levels' => array_map(fn ($cap, $ds) => ['level' => self::CAP[$cap], 'modules' => $ds], array_keys($theoCap), $theoCap),
            'skills' => self::kyNang($cua),
        ];
    }

    /**
     * Mục chưa xong đầu tiên của module chưa xong đầu tiên.
     *
     * @param  list<array<string, mixed>>  $mods
     * @return array{module_id: int, module_title: string, kind: string, title: string, de: bool, to: string}|null
     */
    private static function tiepTheo(array $mods): ?array
    {
        foreach ($mods as $m) {
            if ($m['locked']) {
                continue;
            }

            foreach ($m['list'] as $it) {
                if (! $it['done'] && ! $it['locked']) {
                    return ['module_id' => $m['id'], 'module_title' => $m['title'], 'kind' => $it['kind'], 'title' => $it['title'], 'de' => $it['de'], 'to' => $it['to']];
                }
            }
        }

        return null;
    }

    /**
     * Theo kỹ năng: cấp thấp nhất còn mục chưa xong (xong hết thì cấp cao nhất), số mục xong và tổng ở cấp đó.
     *
     * @param  list<array<string, mixed>>  $mods
     * @return list<array{skill: string, level: string, done: int, total: int}>
     */
    private static function kyNang(array $mods): array
    {
        $dem = [];

        foreach ($mods as $m) {
            foreach ($m['list'] as $it) {
                $kn = self::KY_NANG[$it['kind']] ?? null;

                if ($kn !== null) {
                    $dem[$kn][$m['level']]['total'] = ($dem[$kn][$m['level']]['total'] ?? 0) + 1;
                    $dem[$kn][$m['level']]['done'] = ($dem[$kn][$m['level']]['done'] ?? 0) + ($it['done'] ? 1 : 0);
                }
            }
        }

        $ra = [];

        foreach (self::THU_TU_KY_NANG as $kn) {
            if (! isset($dem[$kn])) {
                continue;
            }

            ksort($dem[$kn]);
            $chon = array_key_last($dem[$kn]);

            foreach ($dem[$kn] as $cap => $d) {
                if ($d['done'] < $d['total']) {
                    $chon = $cap;

                    break;
                }
            }

            $ra[] = ['skill' => $kn, 'level' => self::CAP[$chon], 'done' => $dem[$kn][$chon]['done'], 'total' => $dem[$kn][$chon]['total']];
        }

        return $ra;
    }

    /** @return array<string, mixed> Một module hiện được (thuộc nhánh nào cũng xem được); không thì 404. */
    public static function module(User $user, int $id): array
    {
        foreach (self::banDo($user) ?? [] as $m) {
            if ($m['id'] === $id) {
                return [
                    'id' => $m['id'], 'code' => $m['code'], 'level' => self::CAP[$m['level']], 'title' => $m['title'], 'title_lang' => $m['title_lang'],
                    'summary' => $m['summary'], 'tracks' => $m['tracks'], 'items' => $m['items'], 'done' => $m['done'], 'percent' => $m['percent'],
                    'list' => array_map(fn ($it) => array_diff_key($it, ['ti' => 0, 'locked' => 0]) + ($it['locked'] ? ['locked' => true] : []), $m['list']),
                    ...($m['locked'] ? ['locked' => true] : []),
                ];
            }
        }

        abort(404);
    }

    /** @return array{percent: int, next: array{module_id: int, title: string}|null}|null Dòng ở Hôm nay; khách và nhánh trống thì null. */
    public static function homNay(User $user): ?array
    {
        if (KhachXemThu::hanChe($user) || ! self::coModule()) {
            return null;
        }

        $d = self::choApi($user);

        if ($d['summary']['modules'] === 0) {
            return null;
        }

        return ['percent' => $d['summary']['percent'], 'next' => $d['next'] !== null ? ['module_id' => $d['next']['module_id'], 'title' => $d['next']['module_title']] : null];
    }
}
