<?php

namespace App\Support\De;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\Doc\BaiDoc;
use App\Support\Nghe\BaiNghe;
use App\Support\NoiDung;
use App\Support\QuyenLoi;
use App\Support\Viet\ChamBaiViet;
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
     * $rieng (đợt 26): tài khoản khách dùng chung là nhiều người trên nhiều máy, nên máy nào chưa có bài đang làm thì mở một
     * lượt của riêng nó, không nhận và không đụng tới lượt đang làm dở của người xem thử khác. Tài khoản thường thì bỏ qua cờ này.
     *
     * @return array{luot: stdClass, moi: bool}
     */
    public static function batDau(User $user, stdClass $de, bool $rieng = false): array
    {
        BaiNghe::chanKhach($user);
        $rieng = $rieng && KhachXemThu::la($user);

        return DB::transaction(function () use ($user, $de, $rieng): array {
            // Khoá theo người để hai lần bấm không mở hai lượt
            DB::table('users')->where('id', $user->id)->lockForUpdate()->first(['id']);
            $dang = $rieng ? null : DB::table('exam_attempts')->where('user_id', $user->id)->where('set_id', $de->id)->where('status', 'doing')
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
                'deadline_at' => $bay + (int) $de->minutes * 60 + DeLuyen::DU_GIAY, 'created_at' => $bay,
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

        $kq = self::chamTuCham($phan['points'], $bai, $done, $language, 'done');
        $ghi = self::ghi($user, $maLuot, $maPhan, $phan['skill'], $phan['content_id'], $kq['diem'] / max(1, $phan['points']), $kq['detail']);

        return ['recorded' => $ghi, 'score' => $ghi ? $kq['diem'] : null, 'points' => $phan['points']];
    }

    /**
     * Điểm tự chấm của một đề Viết tự do hay Nói: số phần tử của $done phải bằng số ý của đề (đề không có ý nào: một ô "đã làm
     * bài"); sai thì 422 ở khoá $khoaLoi. $done null (chế độ thi: phần bỏ trống): 0 điểm.
     *
     * @param  list<bool>|null  $done
     * @return array{diem: int, detail: array{self: int, done: int, total: int, language: int}}
     */
    private static function chamTuCham(int $diemToiDa, stdClass $bai, ?array $done, int $language, string $khoaLoi): array
    {
        $cacY = json_decode((string) $bai->points, true);
        $n = max(1, is_array($cacY) ? count($cacY) : 0);

        if ($done === null) {
            return ['diem' => 0, 'detail' => ['self' => 1, 'done' => 0, 'total' => $n, 'language' => 0]];
        }

        if (count($done) !== $n) {
            throw ValidationException::withMessages([$khoaLoi => __('api.tu_cham_so_y', ['n' => $n])]);
        }

        $k = count(array_filter($done));

        return ['diem' => self::diemTuCham($diemToiDa, $k, $n, $language), 'detail' => ['self' => 1, 'done' => $k, 'total' => $n, 'language' => $language]];
    }

    /**
     * Chế độ thi (đề thi thử đợt 26): nộp các phần chấm máy của một phần thi (Đọc, Nghe, biểu mẫu; câu bỏ trống tính sai), đề
     * viết lại câu (từ bắt buộc do máy chủ kiểm, ô tự kiểm do người học đánh dấu) và các phần Viết tự do, Nói mà AI không chấm
     * được (tự chấm theo bài mẫu). Mọi phần được chấm xong rồi mới ghi: một phần sai
     * dạng thì cả lượt nộp 422 và không dòng nào được ghi. Phần đã có kết quả (AI đã chấm, hay đã nộp ở lần trước) giữ nguyên,
     * recorded false. final thì chốt lượt. Lượt đã chốt (quá hạn) thì không ghi, trả lượt như đang có.
     *
     * @param  array{attempt: int, final: bool, parts: list<array<string, mixed>>}  $vao  đã qua luật của controller
     * @return array{attempt: array<string, mixed>, parts: array<int, array{recorded: bool, score: int|null, points: int, review: mixed}>|stdClass}
     */
    public static function nopBai(User $user, stdClass $de, array $vao): array
    {
        BaiNghe::chanKhach($user);
        $luot = self::layLuot($user, (int) $vao['attempt']);

        if ((int) $luot->set_id !== (int) $de->id) {
            abort(404);
        }

        $phan = collect(DeLuyen::cacPhan((int) $de->id))->keyBy('id');
        $cham = [];

        foreach ($vao['parts'] as $v) {
            $p = $phan->get((int) ($v['part'] ?? 0)) ?? throw ValidationException::withMessages(['parts' => __('api.de_phan_khong_thuoc')]);
            $cham[] = [$p, self::chamPhan($p, $v)];
        }

        $daGhi = [];

        foreach ($cham as [$p, $k]) {
            $daGhi[$p['id']] = self::ghi($user, (int) $luot->id, $p['id'], $p['skill'], $p['content_id'], $k['ti_le'], $k['detail']);
        }

        /** @var stdClass $luot */
        $luot = DB::table('exam_attempts')->where('id', $luot->id)->first();
        $luot = $vao['final'] ? self::chot(self::capNhat($luot)) : self::capNhat($luot);
        $ketQua = self::ketQua((int) $luot->id);
        $ra = [];

        foreach ($cham as [$p, $k]) {
            $ra[$p['id']] = ['recorded' => $daGhi[$p['id']], 'score' => isset($ketQua[$p['id']]) ? (int) $ketQua[$p['id']]->score : null,
                'points' => $p['points'], 'review' => $k['review']];
        }

        return ['attempt' => self::luot($luot), 'parts' => $ra === [] ? new stdClass : $ra];
    }

    /**
     * Chấm một phần của lượt nộp ở chế độ thi, không ghi gì.
     *
     * @param  array{id: int, skill: string, points: int, content_id: int}  $p
     * @param  array<string, mixed>  $v  {part, answers?, fields?, items?, self?}
     * @return array{ti_le: float, detail: array<string, int>, review: mixed}
     */
    private static function chamPhan(array $p, array $v): array
    {
        $traLoi = is_array($v['answers'] ?? null) ? $v['answers'] : [];

        if ($p['skill'] === 'read' || $p['skill'] === 'listen') {
            $kq = $p['skill'] === 'read'
                ? BaiDoc::chamCauHoi(BaiDoc::cauDeCham($p['content_id']), $traLoi, true)
                : BaiNghe::chamNgheHieu(DeLuyen::noiDung('listen')->where('id', $p['content_id'])->first() ?? abort(404), $traLoi, true);

            return ['ti_le' => $kq['correct'] / max(1, $kq['total']), 'detail' => ['correct' => $kq['correct'], 'total' => $kq['total']],
                'review' => $kq['results']];
        }

        $bai = DB::table(DeLuyen::BANG[$p['skill']])->where('id', $p['content_id'])->first() ?? abort(404);

        if ($p['skill'] === 'write' && $bai->kind === 'form') {
            $kq = ChamBaiViet::chamBieuMau($bai, is_array($v['fields'] ?? null) ? $v['fields'] : []);

            return ['ti_le' => $kq['score'] / max(1, $kq['max']), 'detail' => ['score' => $kq['score'], 'max' => $kq['max']], 'review' => $kq['fields']];
        }

        // Viết lại câu: máy chủ kiểm từ bắt buộc, người học tự đánh dấu các ô tự kiểm theo câu mẫu; câu bỏ trống 0 điểm
        if ($p['skill'] === 'write' && $bai->kind === 'rewrite') {
            $kq = ChamBaiViet::chamVietLai($bai, is_array($v['items'] ?? null) ? $v['items'] : []);

            return ['ti_le' => $kq['score'] / max(1, $kq['max']), 'review' => $kq['items'],
                'detail' => ['self' => 1, 'done' => $kq['score'], 'total' => $kq['max'], 'score' => $kq['score'], 'max' => $kq['max']]];
        }

        if ($p['skill'] === 'write' && $bai->kind !== 'free') {
            throw new TuChoiAi('khong_tu_cham', 422);
        }

        $tu = is_array($v['self'] ?? null) ? $v['self'] : null;
        $kq = self::chamTuCham($p['points'], $bai, $tu !== null ? array_map('boolval', array_values((array) ($tu['done'] ?? []))) : null,
            (int) ($tu['language'] ?? 0), 'parts');

        return ['ti_le' => $kq['diem'] / max(1, $p['points']), 'detail' => $kq['detail'], 'review' => null];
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
                // Trang Đề thi thử (27/12): dải các phần thi theo số phút
                'modules' => array_map(fn (array $m) => ['skill' => $m['skill'], 'minutes' => $m['minutes']], DinhDangThi::cua($de, $phan)['modules']),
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
            // Đợt 26: phần thi, số phút từng phần thi, số lần nghe từng Teil
            'format' => DinhDangThi::cua($de, $phan),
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
