<?php

namespace App\Support\De;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\Nghe\BaiNghe;
use App\Support\NoiDung;
use App\Support\QuyenLoi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use stdClass;
use Throwable;

/**
 * Làm đề luyện (G5 tuần 8): bắt đầu lượt (quyền lợi exam_prep là số đề khác nhau được mở), ghi kết quả từng phần từ các route
 * nộp đã có (chỉ lần nộp đầu tiên của phần được tính), chốt lượt khi nộp hoặc khi quá hạn. Lượt của người khác, lượt của đề
 * đã ẩn hay đã xoá: 404.
 */
final class LamDe
{
    /** Hai tham số tuỳ chọn mà các route nộp nhận thêm. */
    public const LUAT = [
        'exam_attempt' => ['sometimes', 'integer', 'min:1'],
        'exam_part' => ['sometimes', 'integer', 'min:1'],
    ];

    /** Khoá của detail theo kỹ năng, theo thứ tự cố định (MySQL xếp lại khoá JSON). */
    private const KHOA_CHI_TIET = [
        'read' => ['correct', 'total'],
        'listen' => ['correct', 'total'],
        'write' => ['submission_id', 'score', 'max', 'self', 'done', 'total', 'language'],
        'speak' => ['attempt_id', 'overall', 'self', 'done', 'total', 'language'],
    ];

    /** Đuôi mã của đề chỉ có một mô-đun. */
    private const MO_DUN = ['l' => 'read', 'h' => 'listen', 's' => 'write', 'p' => 'speak'];

    /** @return array{limit: int, used: int} */
    public static function quota(User $user): array
    {
        return ['limit' => QuyenLoi::so($user, 'exam_prep'), 'used' => self::soDeDaMo($user)];
    }

    public static function soDeDaMo(User $user): int
    {
        return (int) DB::table('exam_attempts')->where('user_id', $user->id)->distinct()->count('set_id');
    }

    /**
     * Lượt đang làm của đề (nếu còn) hoặc lượt mới. Khách xem thử: 403.
     *
     * @return array{luot: stdClass, moi: bool}
     */
    public static function batDau(User $user, stdClass $de): array
    {
        BaiNghe::chanKhach($user);

        return DB::transaction(function () use ($user, $de): array {
            // Khoá theo người để hai lần bấm không mở hai lượt
            DB::table('users')->where('id', $user->id)->lockForUpdate()->first(['id']);
            $dang = DB::table('exam_attempts')->where('user_id', $user->id)->where('set_id', $de->id)->where('status', 'doing')
                ->orderByDesc('id')->first();

            if ($dang !== null && ($dang = self::capNhat($dang))->status === 'doing') {
                return ['luot' => $dang, 'moi' => false];
            }

            $gioiHan = QuyenLoi::so($user, 'exam_prep');
            $daMo = DB::table('exam_attempts')->where('user_id', $user->id)->where('set_id', $de->id)->exists();

            if ($gioiHan !== QuyenLoi::KHONG_GIOI_HAN && ! $daMo && self::soDeDaMo($user) >= $gioiHan) {
                throw new TuChoiAi('de_luyen_gioi_han', 403, ['limit' => max(0, $gioiHan)]);
            }

            $bay = now()->getTimestamp();
            $id = DB::table('exam_attempts')->insertGetId([
                'user_id' => $user->id, 'set_id' => $de->id, 'status' => 'doing', 'started_at' => $bay,
                'deadline_at' => $bay + (int) $de->minutes * 60, 'created_at' => $bay,
            ]);

            return ['luot' => DB::table('exam_attempts')->where('id', $id)->first(), 'moi' => true];
        });
    }

    /** Lượt đang làm đã quá hạn cộng gia hạn thì chốt với finished_at = deadline_at. */
    public static function capNhat(stdClass $luot): stdClass
    {
        if ($luot->status === 'doing' && now()->getTimestamp() > (int) $luot->deadline_at + DeLuyen::GIA_HAN_GIAY) {
            return self::chot($luot, (int) $luot->deadline_at);
        }

        return $luot;
    }

    /** Chốt lượt: tổng điểm theo các phần còn dùng được. Lượt đã chốt thì giữ nguyên. */
    public static function chot(stdClass $luot, ?int $luc = null): stdClass
    {
        if ($luot->status !== 'doing') {
            return $luot;
        }

        $phan = DeLuyen::cacPhan((int) $luot->set_id);
        $ketQua = self::ketQua((int) $luot->id);
        $max = array_sum(array_column($phan, 'points'));
        $diem = 0;
        $theoKyNang = [];

        foreach ($phan as $p) {
            $cua = isset($ketQua[$p['id']]) ? (int) $ketQua[$p['id']]->score : 0;
            $diem += $cua;
            $theoKyNang[$p['skill']]['score'] = ($theoKyNang[$p['skill']]['score'] ?? 0) + $cua;
            $theoKyNang[$p['skill']]['max'] = ($theoKyNang[$p['skill']]['max'] ?? 0) + $p['points'];
        }

        $phanTram = $max > 0 ? (int) round($diem * 100 / $max) : 0;
        $de = DB::table('exam_sets')->where('id', $luot->set_id)->first(['pass_percent', 'scoring']);
        // Đức–Anh đợt 8: đề theo chứng chỉ đạt theo điểm quy đổi; không có ngưỡng thì không kết luận
        $scoring = self::scoring($de);
        $quyDoi = QuyDoiDiem::tinh($scoring, $diem);
        $dat = $quyDoi !== null ? $quyDoi['passed'] : $phanTram >= (int) ($de->pass_percent ?? 60);

        // Đợt 21: kỳ thi có ngưỡng riêng cho từng nhóm kỹ năng (A2: phần viết và phần nói) thì mọi nhóm đều phải đủ
        if ($dat === true && in_array(false, array_column(QuyDoiDiem::nhom($scoring, $theoKyNang), 'passed'), true)) {
            $dat = false;
        }

        DB::table('exam_attempts')->where('id', $luot->id)->where('status', 'doing')->update([
            'status' => 'done', 'finished_at' => min($luc ?? now()->getTimestamp(), (int) $luot->deadline_at),
            'score' => $diem, 'score_max' => $max, 'percent' => min(100, $phanTram),
            'passed' => $dat === null ? null : ($dat ? 1 : 0),
        ]);

        return DB::table('exam_attempts')->where('id', $luot->id)->first();
    }

    /**
     * Ghi kết quả một phần khi lượt nộp mang exam_attempt và exam_part. Không có cả hai thì null. Không bao giờ ném lỗi:
     * điều kiện không khớp thì recorded false, lượt nộp chính vẫn thành công.
     *
     * @param  array<string, int>  $chiTiet
     * @return array{recorded: bool}|null
     */
    public static function ghiNeuCo(Request $request, User $user, string $skill, int $contentId, float $tiLe, array $chiTiet): ?array
    {
        $maLuot = $request->input('exam_attempt');
        $maPhan = $request->input('exam_part');

        if ($maLuot === null && $maPhan === null) {
            return null;
        }

        try {
            return ['recorded' => self::ghi($user, (int) $maLuot, (int) $maPhan, $skill, $contentId, $tiLe, $chiTiet)];
        } catch (Throwable $e) {
            report($e);

            return ['recorded' => false];
        }
    }

    /**
     * Tự chấm một phần Viết tự do hay Nói theo bài mẫu (đợt 21): không gọi AI, không lưu bài. Chỉ các ý đã có được điểm, nhân với
     * mức tiếng Đức (2: trọn điểm, 1: 70%, 0: 40%). Phần đã có kết quả hay lượt đã chốt thì recorded false.
     *
     * @param  list<bool>  $done  mỗi ý của đề một phần tử
     * @return array{recorded: bool, score: int|null, points: int}
     */
    public static function tuCham(User $user, int $maLuot, int $maPhan, array $done, int $language): array
    {
        BaiNghe::chanKhach($user);
        $luot = self::layLuot($user, $maLuot);
        $phan = collect(DeLuyen::cacPhan((int) $luot->set_id))->firstWhere('id', $maPhan) ?? abort(404);
        $bai = in_array($phan['skill'], ['write', 'speak'], true)
            ? DB::table(DeLuyen::BANG[$phan['skill']])->where('id', $phan['content_id'])->first(['kind', 'points']) : null;

        if ($bai === null || ($phan['skill'] === 'write' && $bai->kind !== 'free')) {
            throw new TuChoiAi('khong_tu_cham', 422);
        }

        $cacY = json_decode((string) $bai->points, true);
        $n = max(1, is_array($cacY) ? count($cacY) : 0);

        if (count($done) !== $n) {
            throw ValidationException::withMessages(['done' => __('api.tu_cham_so_y', ['n' => $n])]);
        }

        $k = count(array_filter($done));
        $diem = self::diemTuCham($phan['points'], $k, $n, $language);
        $ghi = self::ghi($user, $maLuot, $maPhan, $phan['skill'], $phan['content_id'], $diem / max(1, $phan['points']),
            ['self' => 1, 'done' => $k, 'total' => $n, 'language' => $language]);

        return ['recorded' => $ghi, 'score' => $ghi ? $diem : null, 'points' => $phan['points']];
    }

    /** Điểm tự chấm, tính bằng số nguyên để app (lib/deLuyen.ts diemTuCham) xem trước ra đúng số này. */
    public static function diemTuCham(int $points, int $k, int $n, int $language): int
    {
        return intdiv(2 * $points * $k * (4 + 3 * $language) + 10 * $n, 20 * $n);
    }

    /** @param array<string, int> $chiTiet */
    private static function ghi(User $user, int $maLuot, int $maPhan, string $skill, int $contentId, float $tiLe, array $chiTiet): bool
    {
        if ($maLuot < 1 || $maPhan < 1 || KhachXemThu::hanChe($user)) {
            return false;
        }

        $luot = DB::table('exam_attempts')->where('id', $maLuot)->where('user_id', $user->id)->first();

        if ($luot === null || self::capNhat($luot)->status !== 'doing') {
            return false;
        }

        $phan = DB::table('exam_parts')->where('id', $maPhan)->where('set_id', $luot->set_id)->first();

        if ($phan === null || $phan->skill !== $skill || (int) $phan->content_id !== $contentId) {
            return false;
        }

        $tiLe = max(0.0, min(1.0, $tiLe));

        return DB::table('exam_part_results')->insertOrIgnore([
            'attempt_id' => $luot->id, 'part_id' => $phan->id, 'user_id' => $user->id, 'skill' => $skill,
            'points' => (int) $phan->points, 'score' => (int) round((int) $phan->points * $tiLe),
            'detail' => json_encode($chiTiet), 'created_at' => now()->getTimestamp(),
        ]) === 1;
    }

    /** Lượt của chính người này, của đề còn xem được (đã cập nhật hạn); không thì 404. */
    public static function layLuot(User $user, int $id): stdClass
    {
        $luot = DB::table('exam_attempts')->where('id', $id)->where('user_id', $user->id)->first() ?? abort(404);
        DeLuyen::lay((int) $luot->set_id);

        return self::capNhat($luot);
    }

    /**
     * Quy đổi của đề (cột scoring), null khi đề không theo chứng chỉ.
     *
     * @return array<string, mixed>|null
     */
    public static function scoring(?stdClass $de): ?array
    {
        $s = $de !== null && ($de->scoring ?? null) !== null ? json_decode((string) $de->scoring, true) : null;

        return is_array($s) ? $s : null;
    }

    /** @return array<int, stdClass> theo part_id */
    private static function ketQua(int $luotId): array
    {
        return DB::table('exam_part_results')->where('attempt_id', $luotId)->get()->keyBy(fn ($r) => (int) $r->part_id)->all();
    }

    /** @return array<string, mixed> Một lượt cho API. */
    public static function luot(stdClass $luot): array
    {
        $phan = DeLuyen::cacPhan((int) $luot->set_id);
        $ketQua = self::ketQua((int) $luot->id);
        $xong = $luot->status === 'done';
        $cacPhan = [];
        $theoKyNang = [];

        foreach ($phan as $p) {
            $r = $ketQua[$p['id']] ?? null;
            $cacPhan[] = [...$p, 'done' => $r !== null, 'score' => $r !== null ? (int) $r->score : null,
                'detail' => $r !== null ? self::chiTiet($p['skill'], $r->detail) : null];
            $theoKyNang[$p['skill']]['score'] = ($theoKyNang[$p['skill']]['score'] ?? 0) + ($r !== null ? (int) $r->score : 0);
            $theoKyNang[$p['skill']]['max'] = ($theoKyNang[$p['skill']]['max'] ?? 0) + $p['points'];
        }

        $kyNang = [];

        foreach (DeLuyen::kyNang($phan) as $k) {
            $d = $theoKyNang[$k];
            $kyNang[] = ['skill' => $k, 'score' => $d['score'], 'max' => $d['max'], 'percent' => $d['max'] > 0 ? (int) round($d['score'] * 100 / $d['max']) : 0];
        }

        return [
            'id' => (int) $luot->id, 'set_id' => (int) $luot->set_id,
            'no' => DB::table('exam_attempts')->where('user_id', $luot->user_id)->where('set_id', $luot->set_id)->where('id', '<=', $luot->id)->count(),
            'status' => (string) $luot->status, 'started_at' => (int) $luot->started_at, 'deadline_at' => (int) $luot->deadline_at,
            'finished_at' => $luot->finished_at !== null ? (int) $luot->finished_at : null,
            'parts' => $cacPhan,
            'skills' => $xong ? $kyNang : [],
            'score' => $xong ? (int) $luot->score : null,
            'max' => $xong ? (int) $luot->score_max : null,
            'percent' => $xong ? (int) $luot->percent : null,
            'passed' => $xong && $luot->passed !== null ? (bool) $luot->passed : null,
            ...($xong ? self::quyDoi((int) $luot->set_id, (int) $luot->score, $theoKyNang) : []),
        ];
    }

    /**
     * Khoá scaled của lượt đã xong khi đề theo chứng chỉ (Đức–Anh đợt 8); groups khi đề có ngưỡng theo nhóm kỹ năng (đợt 21).
     *
     * @param  array<string, array{score: int, max: int}>  $theoKyNang
     * @return array<string, mixed>
     */
    private static function quyDoi(int $setId, int $diem, array $theoKyNang): array
    {
        $scoring = self::scoring(DB::table('exam_sets')->where('id', $setId)->first(['scoring']));
        $q = QuyDoiDiem::tinh($scoring, $diem);
        $nhom = QuyDoiDiem::nhom($scoring, $theoKyNang);

        return $q === null ? [] : ['scaled' => ['score' => $q['scaled'], 'max' => $q['scaled_max'], 'pass_points' => $q['pass_points']],
            ...($nhom !== [] ? ['groups' => $nhom] : [])];
    }

    /**
     * Đề thi thử (mã dt-…-NN, có thể kèm đuôi mô-đun): họ đề, số đề, mô-đun để danh sách gom nhóm (đợt 21). Đề khác: rỗng.
     *
     * @return array<string, mixed>
     */
    private static function thiThu(stdClass $de): array
    {
        if (preg_match('/^dt-(.+-(\d{2}))(?:-([lhsp]))?$/', (string) $de->code, $m) !== 1) {
            return [];
        }

        return ['mock' => true, 'family' => explode(' · ', (string) $de->title)[0], 'series' => $m[1], 'no' => (int) $m[2],
            'module' => isset($m[3]) ? self::MO_DUN[$m[3]] : null];
    }

    /** @return array<string, int> */
    private static function chiTiet(string $skill, mixed $json): array
    {
        $d = json_decode((string) $json, true) ?: [];
        $ra = [];

        foreach (self::KHOA_CHI_TIET[$skill] ?? [] as $k) {
            if (isset($d[$k])) {
                $ra[$k] = (int) $d[$k];
            }
        }

        return $ra;
    }

    /** @return list<array<string, mixed>> Danh sách đề người học xem được. */
    public static function danhSach(User $user): array
    {
        $deCo = DeLuyen::thuVien()->orderByRaw('level IS NULL')->orderBy('level')->orderBy('sort')->orderBy('id')
            ->limit(DeLuyen::DANH_SACH_TOI_DA)->get(['id', 'code', 'title', 'level', 'minutes', 'certificate']);
        $tatCaPhan = DeLuyen::cacPhanNhieu($deCo->pluck('id')->map(fn ($i) => (int) $i)->all());
        $luot = KhachXemThu::hanChe($user) ? collect() : DB::table('exam_attempts')->where('user_id', $user->id)
            ->whereIn('set_id', $deCo->pluck('id'))->get(['id', 'set_id', 'status', 'percent', 'passed'])->groupBy('set_id');
        $ra = [];

        foreach ($deCo as $de) {
            $phan = $tatCaPhan[(int) $de->id] ?? [];

            if ($phan === []) {
                continue;
            }

            $cua = $luot->get($de->id, collect());
            $xong = $cua->where('status', 'done');
            $tot = $xong->sortBy([['percent', 'desc'], ['id', 'asc']])->first();
            $ra[] = [
                'id' => (int) $de->id, 'title' => (string) $de->title,
                'level' => $de->level !== null ? (NoiDung::CAP[(int) $de->level] ?? null) : null,
                'minutes' => (int) $de->minutes, 'parts' => count($phan), 'skills' => DeLuyen::kyNang($phan),
                'attempts' => $xong->count(),
                'best' => $tot !== null ? ['percent' => (int) $tot->percent, 'passed' => $tot->passed !== null ? (bool) $tot->passed : null] : null,
                'doing' => $cua->contains(fn ($l) => $l->status === 'doing'),
                ...($de->certificate !== null ? ['certificate' => (string) $de->certificate] : []),
                ...self::thiThu($de),
            ];
        }

        return $ra;
    }

    /** @return array<string, mixed> Một đề, các phần, các lượt của người này. */
    public static function chiTietDe(User $user, stdClass $de): array
    {
        $phan = DeLuyen::cacPhan((int) $de->id);
        $khach = KhachXemThu::hanChe($user);
        $cacLuot = $khach ? collect() : DB::table('exam_attempts')->where('user_id', $user->id)->where('set_id', $de->id)->orderBy('id')->get();
        $dang = null;
        $daLam = [];

        foreach ($cacLuot->values() as $i => $l) {
            $l = self::capNhat($l);

            if ($l->status === 'doing') {
                $dang = $l;

                continue;
            }

            $daLam[] = ['id' => (int) $l->id, 'no' => $i + 1, 'finished_at' => (int) $l->finished_at, 'percent' => (int) $l->percent,
                'passed' => $l->passed !== null ? (bool) $l->passed : null];
        }

        return [
            'id' => (int) $de->id, 'title' => (string) $de->title, 'intro' => $de->intro !== null ? (string) $de->intro : null,
            'level' => $de->level !== null ? (NoiDung::CAP[(int) $de->level] ?? null) : null,
            'minutes' => (int) $de->minutes, 'pass_percent' => (int) $de->pass_percent,
            'max' => array_sum(array_column($phan, 'points')), 'parts' => $phan,
            'attempts' => array_reverse($daLam),
            'doing' => $dang !== null ? self::luot($dang) : null,
            'quota' => $khach ? null : self::quota($user),
            ...(($s = self::scoring($de)) !== null ? [
                'certificate' => $de->certificate !== null ? (string) $de->certificate : null,
                'scoring' => ['raw_max' => (int) ($s['raw_max'] ?? 0), 'scaled_max' => (int) (QuyDoiDiem::tinh($s, 0)['scaled_max'] ?? 0),
                    'pass_points' => is_numeric($s['pass_points'] ?? null) ? (int) $s['pass_points'] : null],
            ] : []),
        ];
    }
}
