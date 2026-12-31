<?php

namespace App\Support\LuyenTap;

use App\Support\BanDichAnh;
use App\Support\DichMay\KhoBanDich;
use App\Support\DichMay\NguonDich;
use App\Support\GoiYBaiHoc;
use App\Support\KhoaHocChuong;
use App\Support\NoiDung;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\DB;

/**
 * Ngữ pháp theo Lernbuch (/docs): bài theo cấp và chương (bài theo dàn ý), "Giáo trình gốc" (bài không thuộc chương),
 * chuyên đề (bài không có cấp, vd tiếng lóng). Nội dung bài là các khối (tiêu đề, đoạn, bảng, công thức, ví dụ…).
 */
final class NguPhap
{
    /** Vai trò của bài (G3, gói 29/11): bài chính theo chương, tra cứu và ôn tổng hợp, giao tiếp. */
    public const VAI_TRO = ['core', 'reference', 'functional'];

    /** Tên bài theo tiếng giao diện: tiếng Việt dùng title_vi, tiếng Anh dùng title_en; chưa có thì null (app hiện title). */
    public static function tenTheoTieng(object $b): ?string
    {
        $ten = App::getLocale() === 'en' ? ($b->title_en ?? null) : ($b->title_vi ?? null);

        return filled($ten) ? (string) $ten : null;
    }

    /**
     * Các trường tên của một bài cho API: tên Đức, tên theo tiếng giao diện, vai trò, nhóm con.
     *
     * @return array{role: string, subgroup: string|null, title_de: string|null, title_local: string|null}
     */
    public static function truongTen(object $b): array
    {
        return [
            'role' => in_array($b->role ?? null, self::VAI_TRO, true) ? (string) $b->role : 'core',
            'subgroup' => filled($b->subgroup ?? null) ? (string) $b->subgroup : null,
            'title_de' => filled($b->title_de ?? null) ? (string) $b->title_de : null,
            'title_local' => self::tenTheoTieng($b),
        ];
    }

    /** Cột cần cho truongTen. */
    public const COT_TEN = ['role', 'subgroup', 'title_de', 'title_vi', 'title_en'];

    public static function cacBai(): Builder
    {
        return DB::table('grammar_lessons')->where('lang', NoiDung::LANG)->whereIn('base_lang', BaiTap::TIENG_GOC)
            ->where('status', 'published')->whereNull('deleted_at');
    }

    /**
     * Chương theo thứ tự hiện: mã "A1-3" là chương 3 của cấp A1.
     *
     * @param  list<int>|null  $ids  null là mọi chương
     * @return list<array{id: int, code: string, level: string|null, no: int, name: string, subgroups: list<array{code: string, name: string}>}>
     */
    public static function cacChuong(?array $ids = null): array
    {
        $q = DB::table('grammar_chapters')->where('lang', NoiDung::LANG)->whereNull('deleted_at')->orderBy('sort')->orderBy('id');

        if ($ids !== null) {
            $q->whereIn('id', $ids);
        }

        $ra = [];

        foreach ($q->get(['id', 'code', 'name_vi', 'name_en', 'subgroups']) as $c) {
            [$cap, $so] = array_pad(explode('-', (string) $c->code, 2), 2, '0');
            $ra[] = [
                'id' => (int) $c->id,
                'code' => (string) $c->code,
                'level' => in_array($cap, NoiDung::CAP, true) ? $cap : null,
                'no' => (int) $so,
                'name' => NoiDung::tenTheoNgonNgu($c->name_vi, $c->name_en),
                'subgroups' => self::nhomCon($c->subgroups),
            ];
        }

        return $ra;
    }

    /**
     * Mọi bài, theo thứ tự trong giáo trình, kèm số câu bài tập gắn với bài.
     *
     * @return array{chapters: list<array<string, mixed>>, lessons: list<array<string, mixed>>}
     */
    public static function danhSach(): array
    {
        $chuong = self::cacChuong();
        $maChuong = array_column($chuong, 'code', 'id');
        $soCau = BaiTap::cacCau()->whereNotNull('exercise_sets.grammar_lesson_id')->groupBy('exercise_sets.grammar_lesson_id')
            ->selectRaw('exercise_sets.grammar_lesson_id AS id, COUNT(*) AS n')->pluck('n', 'id');
        $bai = [];

        foreach (self::cacBai()->orderBy('sort')->orderBy('id')->get(['id', 'slug', 'title', 'level', 'chapter_id', ...self::COT_TEN]) as $b) {
            $bai[] = [
                'slug' => (string) $b->slug,
                'title' => (string) $b->title,
                'level' => NoiDung::CAP[(int) $b->level] ?? null,
                'chapter' => $b->chapter_id !== null ? ($maChuong[(int) $b->chapter_id] ?? null) : null,
                'exercises' => (int) ($soCau[$b->id] ?? 0),
                ...self::truongTen($b),
            ];
        }

        return ['chapters' => array_map(fn (array $c) => array_diff_key($c, ['id' => 0]), $chuong), 'lessons' => $bai];
    }

    /**
     * Một bài: các khối nội dung, bộ bài tập gắn với bài, bài trước và bài sau (cùng loại: bài theo chương, hoặc bài còn lại).
     *
     * @return array<string, mixed>|null
     */
    public static function bai(string $slug, bool $banGoc = false): ?array
    {
        $b = BaiTap::uuTienTieng(self::cacBai()->where('slug', $slug))
            ->first(['id', 'slug', 'title', 'level', 'chapter_id', 'blocks', 'base_lang', ...self::COT_TEN]);

        if ($b === null) {
            return null;
        }

        $chuong = $b->chapter_id !== null ? (self::cacChuong([(int) $b->chapter_id])[0] ?? null) : null;
        $boBai = BaiTap::cacCau()->where('exercise_sets.grammar_lesson_id', $b->id)
            ->groupBy('exercise_sets.id', 'exercise_sets.slug', 'exercise_sets.title', 'exercise_sets.title_en', 'exercise_sets.sort')
            ->orderBy('exercise_sets.sort')->orderBy('exercise_sets.id')
            ->get(['exercise_sets.slug', 'exercise_sets.title', 'exercise_sets.title_en', DB::raw('COUNT(*) AS n')]);

        $thuTu = self::cacBai()->when($b->chapter_id !== null, fn (Builder $q) => $q->whereNotNull('chapter_id'), fn (Builder $q) => $q->whereNull('chapter_id'))
            ->orderBy('sort')->orderBy('id')->get(['slug', 'title', 'title_de', 'title_vi', 'title_en'])->values();
        $i = $thuTu->search(fn ($x) => $x->slug === $b->slug);
        $ben = fn (int $k) => isset($thuTu[$k]) ? ['slug' => (string) $thuTu[$k]->slug, 'title' => (string) $thuTu[$k]->title,
            'title_de' => self::truongTen($thuTu[$k])['title_de'], 'title_local' => self::tenTheoTieng($thuTu[$k])] : null;
        $khoi = json_decode((string) $b->blocks, true);
        $khoi = is_array($khoi) ? array_values($khoi) : [];
        $dich = null;
        $banBo = [];

        // Giao diện có bản dịch máy (và không xin xem bản gốc): thay chuỗi tiếng Việt của khối và tên bộ, một truy vấn bản dịch
        // Bài viết sẵn tiếng Anh (Đức–Anh) thì khối hiện nguyên văn, không tra bản dịch
        $dichKhoi = ! $banGoc && (string) $b->base_lang === BaiTap::BASE_LANG;

        if (KhoBanDich::bat()) {
            $chuoi = $boBai->map(fn ($s) => (string) $s->title)->all();

            if ($dichKhoi) {
                foreach ($khoi as $k) {
                    if (is_array($k)) {
                        NguonDich::doiKhoi($k, function (string $chu) use (&$chuoi): string {
                            $chuoi[] = $chu;

                            return $chu;
                        });
                    }
                }
            }

            $banBo = KhoBanDich::tra(array_values(array_filter($chuoi, KhoBanDich::laTiengViet(...))));

            if ($dichKhoi) {
                [$khoi, $dich] = self::dichKhoi($khoi, $banBo);
            }
        }

        // Bài viết bằng tiếng Anh, giao diện tiếng khác: lời giảng hiện bản dịch (docs/viec-moi-tieng.md bước 5)
        if (! $banGoc && (string) $b->base_lang === BaiTap::TIENG_ANH && BanDichAnh::bat()) {
            $khoi = self::dichKhoiAnh($khoi);
        }

        $tenBo = fn ($s) => filled($s->title_en) && App::getLocale() === 'en' ? (string) $s->title_en
            : (KhoBanDich::bat() ? KhoBanDich::dich((string) $s->title, $banBo)[0] : (string) $s->title);

        return [
            'id' => (int) $b->id,
            'slug' => (string) $b->slug,
            'title' => (string) $b->title,
            'level' => NoiDung::CAP[(int) $b->level] ?? null,
            'base_lang' => (string) $b->base_lang,
            'chapter' => $chuong !== null ? array_diff_key($chuong, ['id' => 0]) : null,
            'blocks' => $khoi,
            'translation' => $dich,
            'sets' => $boBai->map(fn ($s) => ['slug' => (string) $s->slug, 'title' => $tenBo($s), 'count' => (int) $s->n])->values()->all(),
            'prev' => $i !== false ? $ben($i - 1) : null,
            'next' => $i !== false ? $ben($i + 1) : null,
            ...self::truongTen($b),
            'topics' => self::chuDeCuaBai((int) $b->id),
            'course' => KhoaHocChuong::cuaBaiNguPhap((int) $b->id),
            // Thẻ tóm tắt (cards), chỉ có ở bài của khoá học
            ...GoiYBaiHoc::nguPhap((string) $b->slug),
        ];
    }

    /**
     * Khối của bài viết bằng tiếng Anh theo bản dịch ở tiếng giao diện; chữ chưa có bản dịch giữ nguyên.
     *
     * @param  list<mixed>  $khoi
     * @return list<mixed>
     */
    private static function dichKhoiAnh(array $khoi): array
    {
        $dich = BanDichAnh::nap(array_map(fn ($k) => is_array($k) ? ($k['x'] ?? null) : null, $khoi));

        return array_map(fn ($k) => is_array($k) && is_string($k['x'] ?? null) ? [...$k, 'x' => $dich->md($k['x'])] : $k, $khoi);
    }

    /**
     * Thay chuỗi tiếng Việt của các khối bằng bản dịch. Khối có chuỗi đang hiện bản chưa duyệt thêm mt: true; khối còn chuỗi
     * tiếng Việt chưa dịch thêm vi: true. Trả kèm số khối mỗi loại.
     *
     * @param  list<mixed>  $khoi
     * @param  array<string, array{text: string, da_duyet: bool}>  $ban
     * @return array{0: list<mixed>, 1: array{machine: int, missing: int}}
     */
    private static function dichKhoi(array $khoi, array $ban): array
    {
        $dem = ['machine' => 0, 'missing' => 0];

        foreach ($khoi as $i => $k) {
            if (! is_array($k)) {
                continue;
            }

            $co = [];
            $moi = NguonDich::doiKhoi($k, function (string $chu) use ($ban, &$co): string {
                [$ra, $loai] = KhoBanDich::dich($chu, $ban);
                $co[(string) $loai] = true;

                return $ra;
            });

            if (isset($co['mt'])) {
                $moi['mt'] = true;
                $dem['machine']++;
            }

            if (isset($co['vi'])) {
                $moi['vi'] = true;
                $dem['missing']++;
            }

            $khoi[$i] = $moi;
        }

        return [$khoi, $dem];
    }

    /**
     * Chủ đề từ vựng liên quan của một bài (grammar_lesson_links kind topic), chỉ chủ đề đang xuất bản.
     *
     * @return list<array{slug: string, name: string}>
     */
    public static function chuDeCuaBai(int $baiId): array
    {
        $ids = DB::table('grammar_lesson_links')->where('lesson_id', $baiId)->where('kind', 'topic')->whereNull('deleted_at')
            ->orderBy('sort')->orderBy('id')->pluck('target_topic_id')->filter()->map(fn ($x) => (int) $x)->values()->all();

        if ($ids === []) {
            return [];
        }

        $chuDe = NoiDung::cacChuDe()->whereIn('id', $ids)->where('depth', 3)->get()->keyBy('id');

        return array_values(array_filter(array_map(fn (int $id) => isset($chuDe[$id]) ? NoiDung::tenGon($chuDe[$id]) : null, $ids)));
    }

    /**
     * Bài ngữ pháp liên quan của một chủ đề (chiều ngược của chuDeCuaBai), chỉ bài đang xuất bản.
     *
     * @return list<array{slug: string, title: string, title_de: string|null, title_local: string|null}>
     */
    public static function baiCuaChuDe(int $chuDeId): array
    {
        $ids = DB::table('grammar_lesson_links')->where('target_topic_id', $chuDeId)->where('kind', 'topic')->whereNull('deleted_at')->pluck('lesson_id')->all();

        if ($ids === []) {
            return [];
        }

        return self::cacBai()->whereIn('id', $ids)->orderBy('sort')->orderBy('id')->get(['slug', 'title', ...self::COT_TEN])
            ->map(fn ($b) => ['slug' => (string) $b->slug, 'title' => (string) $b->title, 'title_de' => self::truongTen($b)['title_de'], 'title_local' => self::tenTheoTieng($b)])
            ->values()->all();
    }

    /**
     * Nhóm con của chương (cột JSON), tên theo tiếng giao diện; hỏng thì rỗng.
     *
     * @return list<array{code: string, name: string}>
     */
    private static function nhomCon(mixed $json): array
    {
        $ds = is_string($json) ? json_decode($json, true) : null;
        $ra = [];

        foreach (is_array($ds) ? $ds : [] as $n) {
            if (is_array($n) && is_string($n['code'] ?? null) && is_string($n['name_vi'] ?? null)) {
                $ra[] = ['code' => $n['code'], 'name' => NoiDung::tenTheoNgonNgu($n['name_vi'], is_string($n['name_en'] ?? null) ? $n['name_en'] : null)];
            }
        }

        return $ra;
    }
}
