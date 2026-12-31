<?php

namespace App\Support\Viet;

use App\Http\Middleware\KhachXemThu;
use App\Models\ContentSource;
use App\Models\User;
use App\Support\De\DeThi;
use App\Support\Doc\BaiDoc;
use App\Support\GoiYBaiHoc;
use App\Support\NoiDung;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Đề viết cho người học (G5 tuần 6, docs/viec-g5-tuan-6.md): thư viện chỉ có đề đã xuất bản. Bảng tiêu chí và các ý cần
 * có nhập ở quản trị bằng chữ, mỗi dòng một mục; ở đây đọc chữ đó thành mảng (kèm lời báo có số dòng) và viết ngược lại.
 */
final class DeViet
{
    public const TEN_TOI_DA = 160;

    public const DE_TOI_DA = 2000;

    public const GHI_CHU_TOI_DA = 1000;

    public const Y_TOI_DA = 6;

    public const Y_KY_TU = 200;

    public const TIEU_CHI_TOI_DA = 6;

    public const MAU_TOI_DA = 4000;

    public const SO_TU_MIN = 10;

    public const SO_TU_MAX = 500;

    public const BAI_TOI_DA = 4000;

    public const BAI_TU_TOI_THIEU = 10;

    public const LAN_GIU = 10;

    public const DANH_SACH_TOI_DA = 300;

    public const TIEU_CHI_MAC_DINH = "task | Đúng yêu cầu đề | 5 | Viết đủ các ý của đề, đúng thể loại và người nhận.\n"
        ."coherence | Mạch lạc | 5 | Bố cục rõ, có mở và kết, dùng từ nối hợp lý.\n"
        ."vocab | Từ vựng | 5 | Từ đủ dùng, đúng nghĩa, hợp trình độ.\n"
        .'grammar | Ngữ pháp và chính tả | 5 | Cấu trúc câu, chia động từ, cách, chính tả.';

    /**
     * Đọc bảng tiêu chí: mỗi dòng "mã | tên | điểm tối đa | mô tả" (bỏ dòng trống).
     *
     * @return array{0: list<array{code: string, name: string, max: int, desc: string}>, 1: string|null} tiêu chí, lời báo lỗi
     */
    public static function docTieuChi(string $chu): array
    {
        $ra = [];
        $thay = [];

        foreach (preg_split('/\R/u', $chu) ?: [] as $i => $dong) {
            if (trim($dong) === '') {
                continue;
            }

            $so = $i + 1;
            $phan = array_map('trim', explode('|', $dong, 4));

            if (count($phan) < 3) {
                return [[], "Dòng {$so}: cần ít nhất 3 phần cách nhau bằng dấu |: mã | tên | điểm tối đa | mô tả."];
            }

            [$ma, $ten, $diem] = $phan;
            $moTa = $phan[3] ?? '';

            if (preg_match('/^[a-z][a-z0-9_]{1,19}$/', $ma) !== 1) {
                return [[], "Dòng {$so}: mã \"{$ma}\" phải viết thường không dấu, bắt đầu bằng chữ, 2 đến 20 ký tự (a-z, 0-9, _)."];
            }

            if (isset($thay[$ma])) {
                return [[], "Dòng {$so}: mã \"{$ma}\" bị trùng."];
            }

            if ($ten === '' || mb_strlen($ten) > 60) {
                return [[], "Dòng {$so}: tên tiêu chí cần 1 đến 60 ký tự."];
            }

            if (preg_match('/^\d{1,2}$/', $diem) !== 1 || (int) $diem < 1 || (int) $diem > 10) {
                return [[], "Dòng {$so}: điểm tối đa phải là số nguyên từ 1 đến 10."];
            }

            if (mb_strlen($moTa) > 300) {
                return [[], "Dòng {$so}: mô tả tối đa 300 ký tự."];
            }

            $thay[$ma] = true;
            $ra[] = ['code' => $ma, 'name' => $ten, 'max' => (int) $diem, 'desc' => $moTa];
        }

        if ($ra === []) {
            return [[], 'Cần ít nhất một tiêu chí.'];
        }

        if (count($ra) > self::TIEU_CHI_TOI_DA) {
            return [[], 'Tối đa '.self::TIEU_CHI_TOI_DA.' tiêu chí.'];
        }

        return [$ra, null];
    }

    /** @param list<array{code: string, name: string, max: int, desc: string}> $tieuChi */
    public static function vietTieuChi(array $tieuChi): string
    {
        return implode("\n", array_map(fn (array $c) => "{$c['code']} | {$c['name']} | {$c['max']}".($c['desc'] !== '' ? " | {$c['desc']}" : ''), $tieuChi));
    }

    /**
     * Các ý cần có: mỗi dòng một ý (bỏ dòng trống).
     *
     * @return array{0: list<string>, 1: string|null}
     */
    public static function docY(string $chu): array
    {
        $ra = [];

        foreach (preg_split('/\R/u', $chu) ?: [] as $dong) {
            $dong = trim($dong);

            if ($dong === '') {
                continue;
            }

            if (mb_strlen($dong) > self::Y_KY_TU) {
                return [[], 'Mỗi ý tối đa '.self::Y_KY_TU.' ký tự.'];
            }

            $ra[] = $dong;
        }

        if (count($ra) > self::Y_TOI_DA) {
            return [[], 'Tối đa '.self::Y_TOI_DA.' ý.'];
        }

        return [$ra, null];
    }

    public static function loiNguon(?int $nguonId): ?string
    {
        $nguon = $nguonId !== null ? ContentSource::query()->find($nguonId) : null;

        if ($nguon === null || trim((string) $nguon->license) === '' || ! in_array($nguon->commercial_use, BaiDoc::QUYEN_DUOC, true)) {
            return 'Đề xuất bản phải có nguồn đã ghi giấy phép và được phép dùng (allowed hoặc licensed).';
        }

        return null;
    }

    /** Đề người học xem được: đã xuất bản, chưa xoá, đúng ngôn ngữ. */
    public static function thuVien(): Builder
    {
        return DB::table('writing_tasks')->where('status', 'published')->whereNull('deleted_at')->where('lang', NoiDung::LANG);
    }

    public static function lay(int $id): stdClass
    {
        return self::thuVien()->where('id', $id)->first() ?? abort(404);
    }

    /** Bảng tiêu chí của đề (Đức–Anh đợt 5); không có hay đã xoá thì null. */
    public static function bangCua(stdClass $de): ?stdClass
    {
        $id = $de->rubric_id ?? null;

        return $id === null ? null : DB::table('rubrics')->where('id', (int) $id)->whereNull('deleted_at')->first();
    }

    /**
     * Thang mức của kỳ thi (Đức–Anh đợt 8): rules.thresholds {"B1": [15, 20], …} thành [{label, min, max}], min giảm dần.
     *
     * @return list<array{label: string, min: float, max: float}>
     */
    public static function thangMuc(stdClass $bang): array
    {
        $luat = json_decode((string) ($bang->rules ?? 'null'), true);
        $ra = [];

        foreach (is_array($luat['thresholds'] ?? null) ? $luat['thresholds'] : [] as $ten => $k) {
            if (is_array($k) && count($k) === 2 && is_numeric($k[0]) && is_numeric($k[1])) {
                $ra[] = ['label' => str_replace('_', ' ', (string) $ten), 'min' => $k[0] + 0, 'max' => $k[1] + 0];
            }
        }

        usort($ra, fn (array $a, array $b) => $b['min'] <=> $a['min']);

        return $ra;
    }

    /** @return list<array<string, mixed>> ô biểu mẫu hay câu viết lại của đề (cột items) */
    public static function cacO(stdClass $de): array
    {
        $ds = json_decode((string) ($de->items ?? 'null'), true);

        return is_array($ds) ? array_values(array_filter($ds, 'is_array')) : [];
    }

    /** Bài nộp theo đề của một người, mới nhất trước. */
    public static function cacLan(int $userId, int $deId): Builder
    {
        return DB::table('writing_submissions')->where('user_id', $userId)->where('task_id', $deId)->where('kind', 'exam_writing')
            ->orderByDesc('id');
    }

    /** @return list<array{code: string, name: string, max: int, desc: string}> */
    public static function tieuChi(stdClass $de): array
    {
        /** @var list<array<string, mixed>> $ds */
        $ds = json_decode((string) $de->criteria, true) ?: [];

        return array_map(fn (array $c) => [
            'code' => (string) ($c['code'] ?? ''), 'name' => (string) ($c['name'] ?? ''), 'max' => (int) ($c['max'] ?? 0), 'desc' => (string) ($c['desc'] ?? ''),
        ], $ds);
    }

    /** @return list<string> */
    public static function cacY(stdClass $de): array
    {
        /** @var list<string> $ds */
        $ds = $de->points !== null ? (json_decode((string) $de->points, true) ?: []) : [];

        return $ds;
    }

    /** @return list<array<string, mixed>> */
    public static function danhSach(User $user): array
    {
        $de = DeThi::boKhoiThuVien(self::thuVien())->orderByRaw('level IS NULL')->orderBy('level')->orderBy('sort')->orderBy('id')
            ->limit(self::DANH_SACH_TOI_DA)->get(['id', 'title', 'level', 'min_words', 'max_words', 'kind', 'points', 'items']);
        $ids = $de->pluck('id')->all();
        $bai = $ids === [] ? collect() : DB::table('writing_submissions')->where('user_id', $user->id)->where('kind', 'exam_writing')
            ->whereIn('task_id', $ids)->orderByDesc('id')->get(['task_id', 'score', 'score_max', 'score_exact'])->groupBy('task_id');

        return $de->map(function (stdClass $d) use ($bai): array {
            $cua = $bai->get($d->id);
            $moi = $cua?->first();

            return [
                'id' => (int) $d->id, 'title' => (string) $d->title, 'level' => BaiDoc::cap($d->level), 'min_words' => (int) $d->min_words,
                'max_words' => $d->max_words !== null ? (int) $d->max_words : null, 'kind' => (string) $d->kind,
                // Trang Viết (27/12): tờ giấy của đề cho thấy phải viết gì
                'preview' => self::xemTruoc($d),
                'attempts' => $cua === null ? 0 : $cua->count(),
                'last' => $moi === null ? null : ['score' => $moi->score_exact !== null ? ChamBaiViet::so($moi->score_exact) : (int) $moi->score, 'max' => (int) $moi->score_max],
            ];
        })->values()->all();
    }

    /**
     * Những gì hiện trên tờ giấy của đề ở danh sách: đề tự do là các ý cần viết, biểu mẫu là nhãn các ô, viết lại câu là câu đầu và từ
     * cho sẵn. Không có đáp án hay bài mẫu.
     *
     * @return list<string>
     */
    public static function xemTruoc(stdClass $de): array
    {
        $o = self::cacO($de);
        $ra = match ((string) $de->kind) {
            'form' => array_map(fn (array $x) => (string) ($x['label'] ?? ''), $o),
            'rewrite' => [(string) ($o[0]['sentence'] ?? ''), (string) ($o[0]['keyword'] ?? '')],
            default => self::cacY($de),
        };

        return array_values(array_filter(array_map('trim', $ra), fn (string $x) => $x !== ''));
    }

    /** @return array<string, mixed> */
    public static function chiTiet(User $user, stdClass $de): array
    {
        $tieuChi = self::tieuChi($de);
        $tong = array_sum(array_column($tieuChi, 'max'));
        // Đức–Anh đợt 5: đề có bảng tiêu chí thì tiêu chí và điểm tối đa lấy từ bảng (đã nhân hệ số)
        $bang = self::bangCua($de);

        if ($bang !== null) {
            $he = max(1, (int) $bang->multiplier);
            $tieuChi = array_map(fn (array $m) => ['code' => $m['code'], 'name' => $m['name'], 'max' => ChamBaiViet::so(($m['levels'][0]['points'] ?? 0) * $he), 'desc' => ''],
                BangTieuChi::cacMuc(json_decode((string) $bang->criteria, true) ?: [], self::cacY($de)));
            $tong = (int) $bang->max_points;
        }

        $kieu = (string) ($de->kind ?? 'free');
        $o = self::cacO($de);
        $lan = KhachXemThu::hanChe($user) ? collect() : self::cacLan((int) $user->id, (int) $de->id)->get();
        $moi = $lan->first();

        return [
            'id' => (int) $de->id, 'title' => (string) $de->title, 'level' => BaiDoc::cap($de->level),
            'prompt' => (string) $de->prompt, 'note' => $de->prompt_note !== null ? (string) $de->prompt_note : null,
            'points' => self::cacY($de), 'min_words' => (int) $de->min_words,
            'max_words' => ($de->max_words ?? null) !== null ? (int) $de->max_words : null, 'kind' => $kieu,
            'criteria' => $tieuChi, 'max' => $tong,
            ...GoiYBaiHoc::viet($de->code ?? null),
            ...($bang !== null ? ['rubric' => ['code' => (string) $bang->code, 'certificate' => (string) $bang->certificate, 'part' => $bang->part !== null ? (int) $bang->part : null,
                ...(($nguong = self::thangMuc($bang)) !== [] ? ['thresholds' => $nguong] : [])]] : []),
            // Biểu mẫu: không lộ khoá; viết lại: câu mẫu có sẵn (bài tự học)
            ...($kieu === 'form' ? ['items' => array_map(fn (array $x) => ['id' => (string) ($x['id'] ?? ''), 'label' => (string) ($x['label'] ?? '')], $o)] : []),
            ...($kieu === 'rewrite' ? ['items' => array_map(fn (array $x) => [
                'id' => (string) ($x['id'] ?? ''), 'sentence' => (string) ($x['sentence'] ?? ''), 'keyword' => (string) ($x['keyword'] ?? ''),
                'sample' => (string) ($x['sample'] ?? ''),
                'checks' => array_map(fn ($c) => ['id' => (string) ($c['id'] ?? ''), 'desc' => (string) ($c['desc'] ?? '')], is_array($x['checks'] ?? null) ? $x['checks'] : []),
            ], $o)] : []),
            'sample' => $de->sample !== null ? (string) $de->sample : null,
            'submissions' => $lan->map(fn (stdClass $b) => [
                'id' => (int) $b->id, 'attempt' => (int) $b->attempt, 'created_at' => (int) $b->created_at,
                'words' => (int) $b->word_count, 'score' => $b->score_exact !== null ? ChamBaiViet::so($b->score_exact) : (int) $b->score, 'max' => (int) $b->score_max,
            ])->values()->all(),
            'latest' => $moi === null ? null : ChamBaiViet::baiNop($moi),
            'quota' => ChamBaiViet::luot($user),
        ];
    }
}
