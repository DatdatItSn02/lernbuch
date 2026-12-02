<?php

namespace App\Support\NhapNoiDung;

use App\Support\NoiDung;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Điền dữ liệu của gói rà soát 29/11 (database/du-lieu/goi-2911.json) vào các cột mới của G3: tên tiếng Anh nháp của chủ đề,
 * chương, bộ bài; nhóm con của chương; vai trò, nhóm con, tên Đức, tên Việt của bài ngữ pháp; cờ "chỉ hiện cho người học
 * qua tiếng…", cỡ phiên của bộ bài; liên kết bài ngữ pháp → chủ đề. Chỉ điền ô đang trống, không ghi đè nội dung đang có,
 * không đụng bảng nào khác. Chạy lại lần hai không đổi gì.
 */
final class DienGoi
{
    public const TEP_MAC_DINH = 'database/du-lieu/goi-2911.json';

    /** Các khoá được phép ở gốc file. */
    public const KHOA = ['ghi_chu', 'topics', 'chapters', 'subgroups', 'lessons', 'lesson_titles_en', 'lesson_topics', 'sets'];

    public const VAI_TRO = ['core', 'reference', 'functional'];

    public const CO_PHIEN = [5, 30];

    /** Độ dài tối đa của tên bài (cột title_en). */
    public const TEN_TOI_DA = 200;

    /** Tên hiện của từng phần trong báo cáo, theo thứ tự chạy. */
    public const PHAN = [
        'chu_de' => 'Tên tiếng Anh của chủ đề',
        'chuong' => 'Tên tiếng Anh của chương',
        'nhom_con' => 'Nhóm con của chương',
        'bai' => 'Vai trò, nhóm con, tên Đức và tên Việt của bài ngữ pháp',
        'bai_ten_anh' => 'Tên tiếng Anh của bài ngữ pháp',
        'bo_ten' => 'Tên tiếng Anh của bộ bài',
        'bo_tieng' => 'Bộ bài chỉ hiện cho người học qua một tiếng',
        'bo_phien' => 'Cỡ phiên của bộ bài',
        'lien_ket' => 'Liên kết bài ngữ pháp → chủ đề',
    ];

    private const TOI_DA_LIET_KE = 20;

    /**
     * Đọc và kiểm file. Sai thì RuntimeException (câu báo bằng tiếng Việt).
     *
     * @return array<string, mixed>
     */
    public static function doc(string $tep): array
    {
        if (! is_file($tep) || ! is_readable($tep)) {
            throw new RuntimeException("Không đọc được file {$tep}");
        }

        $du = json_decode((string) file_get_contents($tep), true);

        if (! is_array($du) || array_is_list($du)) {
            throw new RuntimeException('File không phải JSON dạng object');
        }

        if (($la = array_diff(array_keys($du), self::KHOA)) !== []) {
            throw new RuntimeException('Khoá lạ ở gốc file: '.implode(', ', $la));
        }

        foreach (['topics', 'chapters'] as $k) {
            foreach ((array) ($du[$k] ?? []) as $ma => $ten) {
                if (! is_string($ten) || trim($ten) === '') {
                    throw new RuntimeException("{$k}.{$ma}: tên phải là chữ, không rỗng");
                }
            }
        }

        foreach ((array) ($du['subgroups'] ?? []) as $ma => $ds) {
            foreach ((array) $ds as $i => $n) {
                if (! is_array($n) || ! is_string($n['code'] ?? null) || ! is_string($n['name_vi'] ?? null)) {
                    throw new RuntimeException("subgroups.{$ma}.{$i}: cần code và name_vi");
                }
            }
        }

        foreach ((array) ($du['lessons'] ?? []) as $slug => $b) {
            if (! is_array($b) || ! in_array($b['role'] ?? null, self::VAI_TRO, true)) {
                throw new RuntimeException("lessons.{$slug}: vai trò lạ (".json_encode($b['role'] ?? null).'), chỉ nhận '.implode(', ', self::VAI_TRO));
            }

            if (! is_string($b['title_vi'] ?? null) || trim($b['title_vi']) === '') {
                throw new RuntimeException("lessons.{$slug}: thiếu title_vi");
            }
        }

        foreach ((array) ($du['lesson_titles_en'] ?? []) as $slug => $ten) {
            if (! is_string($ten) || trim($ten) === '' || mb_strlen($ten) > self::TEN_TOI_DA) {
                throw new RuntimeException("lesson_titles_en.{$slug}: tên phải là chữ, không rỗng, tối đa ".self::TEN_TOI_DA.' ký tự');
            }
        }

        foreach ((array) ($du['sets'] ?? []) as $slug => $s) {
            $co = is_array($s) ? ($s['session_size'] ?? null) : false;

            if ($co !== null && (! is_int($co) || $co < self::CO_PHIEN[0] || $co > self::CO_PHIEN[1])) {
                throw new RuntimeException("sets.{$slug}: cỡ phiên ".json_encode($co).' ngoài '.self::CO_PHIEN[0].' đến '.self::CO_PHIEN[1]);
            }

            if (isset($s['needs_base_lang']) && (! is_string($s['needs_base_lang']) || preg_match('/^[a-z]{2}$/', $s['needs_base_lang']) !== 1)) {
                throw new RuntimeException("sets.{$slug}: needs_base_lang phải là mã hai chữ (vd vi)");
            }
        }

        return $du;
    }

    /**
     * Chạy thử hoặc ghi. Báo cáo theo phần: dien (sẽ điền / đã điền), bo_qua (đã có nên bỏ qua), thieu (khoá trong file không
     * có trong database, tối đa 20), so_thieu, thua (dòng trong database không có trong file).
     *
     * @param  array<string, mixed>  $du
     * @return array<string, array{dien: int, bo_qua: int, thieu: list<string>, so_thieu: int, thua: int}>
     */
    public static function chay(array $du, bool $ghi): array
    {
        $bc = [];
        $lam = function () use ($du, $ghi, &$bc): void {
            $bay = now()->getTimestamp();
            $bc['chu_de'] = self::theoKhoa('topics', DB::table('topics')->where('lang', NoiDung::LANG)->whereNull('deleted_at'), 'slug', (array) ($du['topics'] ?? []),
                fn ($d) => blank($d->name_en), fn ($d, $ten) => ['name_en' => $ten], $ghi, $bay);
            $bc['chuong'] = self::theoKhoa('grammar_chapters', DB::table('grammar_chapters')->where('lang', NoiDung::LANG)->whereNull('deleted_at'), 'code', (array) ($du['chapters'] ?? []),
                fn ($d) => blank($d->name_en), fn ($d, $ten) => ['name_en' => $ten], $ghi, $bay);
            $bc['nhom_con'] = self::theoKhoa('grammar_chapters', DB::table('grammar_chapters')->where('lang', NoiDung::LANG)->whereNull('deleted_at'), 'code', (array) ($du['subgroups'] ?? []),
                fn ($d) => $d->subgroups === null, fn ($d, $ds) => ['subgroups' => json_encode(array_values((array) $ds), JSON_UNESCAPED_UNICODE)], $ghi, $bay);

            $bai = fn () => DB::table('grammar_lessons')->where('lang', NoiDung::LANG)->where('base_lang', 'vi')->whereNull('deleted_at');
            $bc['bai'] = self::theoKhoa('grammar_lessons', $bai(), 'slug', (array) ($du['lessons'] ?? []), fn ($d) => $d->title_vi === null,
                fn ($d, $b) => ['role' => $b['role'], 'subgroup' => $b['subgroup'] ?? null, 'title_de' => $b['title_de'] ?? null, 'title_vi' => $b['title_vi']], $ghi, $bay);
            // Sau phần bài: tên tiếng Anh do người dịch, chưa duyệt; chỉ điền ô còn trống, không đè tên đã sửa ở quản trị
            $bc['bai_ten_anh'] = self::theoKhoa('grammar_lessons', $bai(), 'slug', (array) ($du['lesson_titles_en'] ?? []), fn ($d) => blank($d->title_en),
                fn ($d, $ten) => ['title_en' => $ten], $ghi, $bay);

            $bo = fn () => DB::table('exercise_sets')->where('lang', NoiDung::LANG)->where('base_lang', 'vi')->whereNull('deleted_at');
            $sets = (array) ($du['sets'] ?? []);
            foreach (['bo_ten' => 'title_en', 'bo_tieng' => 'needs_base_lang', 'bo_phien' => 'session_size'] as $phan => $cot) {
                $co = array_filter($sets, fn ($s) => is_array($s) && isset($s[$cot]));
                $bc[$phan] = self::theoKhoa('exercise_sets', $bo(), 'slug', $co, fn ($d) => blank($d->{$cot}), fn ($d, $s) => [$cot => $s[$cot]], $ghi, $bay);
            }

            $bc['lien_ket'] = self::lienKetChuDe((array) ($du['lesson_topics'] ?? []), $ghi, $bay);

            if ($ghi) {
                DB::table('audit_logs')->insert([
                    'actor_id' => null,
                    'action' => 'noi_dung.dien_goi',
                    'changes' => json_encode(['after' => array_map(fn (array $p) => $p['dien'], $bc)], JSON_UNESCAPED_UNICODE),
                    'created_at' => $bay,
                ]);
            }
        };

        if ($ghi) {
            DB::transaction($lam);
        } else {
            $lam();
        }

        return $bc;
    }

    /**
     * Một phần điền theo khoá (slug hay mã): dòng trong database khớp khoá, ô đang trống thì điền.
     *
     * @param  array<array-key, mixed>  $tep
     * @param  callable(object): bool  $trong  ô của dòng này đang trống
     * @param  callable(object, mixed): array<string, mixed>  $giaTri
     * @return array{dien: int, bo_qua: int, thieu: list<string>, so_thieu: int, thua: int}
     */
    private static function theoKhoa(string $bang, Builder $q, string $khoa, array $tep, callable $trong, callable $giaTri, bool $ghi, int $bay): array
    {
        $dong = $q->get()->keyBy($khoa);
        $dien = 0;
        $boQua = 0;
        $thieu = [];

        foreach ($tep as $ma => $v) {
            $d = $dong[(string) $ma] ?? null;

            if ($d === null) {
                $thieu[] = (string) $ma;

                continue;
            }

            if (! $trong($d)) {
                $boQua++;

                continue;
            }

            $dien++;

            if ($ghi) {
                DB::table($bang)->where('id', $d->id)->update($giaTri($d, $v) + ['updated_at' => $bay]);
            }
        }

        return [
            'dien' => $dien,
            'bo_qua' => $boQua,
            'thieu' => array_slice($thieu, 0, self::TOI_DA_LIET_KE),
            'so_thieu' => count($thieu),
            'thua' => $dong->keys()->diff(array_map('strval', array_keys($tep)))->count(),
        ];
    }

    /**
     * @param  array<array-key, mixed>  $tep  slug bài → [slug chủ đề]
     * @return array{dien: int, bo_qua: int, thieu: list<string>, so_thieu: int, thua: int}
     */
    private static function lienKetChuDe(array $tep, bool $ghi, int $bay): array
    {
        $dien = 0;
        $boQua = 0;
        $thieu = [];

        foreach ($tep as $slugBai => $chuDe) {
            $baiId = DB::table('grammar_lessons')->where('lang', NoiDung::LANG)->where('base_lang', 'vi')->whereNull('deleted_at')->where('slug', (string) $slugBai)->value('id');

            foreach (array_values((array) $chuDe) as $i => $slugChuDe) {
                $chuDeId = DB::table('topics')->where('lang', NoiDung::LANG)->where('slug', (string) $slugChuDe)->where('depth', 3)
                    ->where('status', 'published')->whereNull('deleted_at')->value('id');

                if ($baiId === null || $chuDeId === null) {
                    $thieu[] = "{$slugBai} → {$slugChuDe}";

                    continue;
                }

                $co = DB::table('grammar_lesson_links')->where('lesson_id', $baiId)->where('kind', 'topic')->where('target_topic_id', $chuDeId)->whereNull('deleted_at')->exists();

                if ($co) {
                    $boQua++;

                    continue;
                }

                $dien++;

                if ($ghi) {
                    DB::table('grammar_lesson_links')->insert([
                        'lesson_id' => $baiId, 'kind' => 'topic', 'target_topic_id' => $chuDeId, 'sort' => $i, 'created_at' => $bay,
                    ]);
                }
            }
        }

        return ['dien' => $dien, 'bo_qua' => $boQua, 'thieu' => array_slice($thieu, 0, self::TOI_DA_LIET_KE), 'so_thieu' => count($thieu), 'thua' => 0];
    }
}
