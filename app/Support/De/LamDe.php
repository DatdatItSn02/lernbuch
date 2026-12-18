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
        'write' => ['submission_id', 'score', 'max'],
        'speak' => ['attempt_id', 'overall'],
    ];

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

        foreach ($phan as $p) {
            $diem += isset($ketQua[$p['id']]) ? (int) $ketQua[$p['id']]->score : 0;
        }

        $phanTram = $max > 0 ? (int) round($diem * 100 / $max) : 0;
        $de = DB::table('exam_sets')->where('id', $luot->set_id)->first(['pass_percent', 'scoring']);
        // Đức–Anh đợt 8: đề theo chứng chỉ đạt theo điểm quy đổi; không có ngưỡng thì không kết luận
        $quyDoi = QuyDoiDiem::tinh(self::scoring($de), $diem);
        $dat = $quyDoi !== null ? $quyDoi['passed'] : $phanTram >= (int) ($de->pass_percent ?? 60);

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

    /** @param array<string, int> $chiTiet */
    private static function ghi(User $user, int $maLuot, int $maPhan, string $skill, int $contentId, float $tiLe, array $chiTiet): bool
    {
        if ($maLuot < 1 || $maPhan < 1 || KhachXemThu::la($user)) {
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
            ...($xong ? self::quyDoi((int) $luot->set_id, (int) $luot->score) : []),
        ];
    }

    /**
     * Khoá scaled của lượt đã xong khi đề theo chứng chỉ (Đức–Anh đợt 8).
     *
     * @return array<string, mixed>
     */
    private static function quyDoi(int $setId, int $diem): array
    {
        $q = QuyDoiDiem::tinh(self::scoring(DB::table('exam_sets')->where('id', $setId)->first(['scoring'])), $diem);

        return $q === null ? [] : ['scaled' => ['score' => $q['scaled'], 'max' => $q['scaled_max'], 'pass_points' => $q['pass_points']]];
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
            ->limit(DeLuyen::DANH_SACH_TOI_DA)->get(['id', 'title', 'level', 'minutes', 'certificate']);
        $tatCaPhan = DeLuyen::cacPhanNhieu($deCo->pluck('id')->map(fn ($i) => (int) $i)->all());
        $luot = KhachXemThu::la($user) ? collect() : DB::table('exam_attempts')->where('user_id', $user->id)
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
            ];
        }

        return $ra;
    }

    /** @return array<string, mixed> Một đề, các phần, các lượt của người này. */
    public static function chiTietDe(User $user, stdClass $de): array
    {
        $phan = DeLuyen::cacPhan((int) $de->id);
        $khach = KhachXemThu::la($user);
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
