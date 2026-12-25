<?php

namespace App\Support\Viet;

use App\Models\User;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\HoiAi;
use App\Support\Ai\TrangThaiAi;
use App\Support\Ai\TrinhDoAi;
use App\Support\Ai\TuChoiAi;
use App\Support\Doc\BaiDoc;
use App\Support\Hoc\LapLich;
use App\Support\Nghe\BaiNghe;
use App\Support\QuyenLoi;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;
use stdClass;

/**
 * AI chấm bài viết theo đề (G5 tuần 6, docs/viec-g5-tuan-6.md mục 1.4): đi qua HoiAi (cổng AI, lượt ai_daily) và đếm thêm
 * lượt writing_daily bằng các bài đã lưu. Kết quả lưu ảnh chụp tiêu chí, nên sửa đề sau này không làm hỏng bài cũ. Mỗi người
 * giữ LAN_GIU lần nộp mới nhất của mỗi đề. Nhật ký AI chỉ ghi "đề viết #mã", không bao giờ ghi bài viết.
 */
final class ChamBaiViet
{
    public const LOAI_AI = 'write';

    /** @return array{limit: int, used: int, reset_at: int} */
    public static function luot(User $user): array
    {
        $bay = now()->getTimestamp();
        $muiGio = $user->timezone;

        return [
            'limit' => QuyenLoi::so($user, 'writing_daily'),
            // Đức–Anh đợt 5: đề biểu mẫu, viết lại câu không gọi AI nên không tính lượt
            'used' => DB::table('writing_submissions')->where('user_id', $user->id)->where('kind', 'exam_writing')
                ->where('created_at', '>=', LapLich::dauNgay($bay, $muiGio))
                ->whereNotIn('task_id', DB::table('writing_tasks')->where('kind', '!=', 'free')->select('id'))->count(),
            'reset_at' => LapLich::dauNgayMai($bay, $muiGio),
        ];
    }

    /**
     * Nộp bài theo kiểu đề (Đức–Anh đợt 5): free gọi AI (theo bảng tiêu chí nếu đề có), form và rewrite chấm tại máy chủ.
     *
     * @param  array<string, mixed>  $vao  text (free), fields (form), items (rewrite)
     * @return array{bai: array<string, mixed>, meta: array<string, mixed>}
     */
    public static function nop(User $user, stdClass $de, array $vao): array
    {
        BaiNghe::chanKhach($user);

        return match ((string) ($de->kind ?? 'free')) {
            'form' => self::nopBieuMau($user, $de, is_array($vao['fields'] ?? null) ? $vao['fields'] : []),
            'rewrite' => self::nopVietLai($user, $de, is_array($vao['items'] ?? null) ? array_values($vao['items']) : []),
            default => self::nopTuDo($user, $de, (string) ($vao['text'] ?? '')),
        };
    }

    /** @return array{bai: array<string, mixed>, meta: array<string, mixed>} */
    private static function nopTuDo(User $user, stdClass $de, string $chu): array
    {
        $chu = BaiDoc::chuanThan($chu);
        $soTu = BaiDoc::soTu($chu);

        if ($soTu < DeViet::BAI_TU_TOI_THIEU) {
            throw ValidationException::withMessages(['text' => __('api.viet_ngan', ['n' => DeViet::BAI_TU_TOI_THIEU])]);
        }

        TrangThaiAi::kiem($user, CaiDatAi::tatCa());
        $truoc = DeViet::cacLan((int) $user->id, (int) $de->id)->first(['content']);

        if ($truoc !== null && BaiDoc::chuanThan((string) $truoc->content) === $chu) {
            throw new TuChoiAi('viet_chua_sua', 422);
        }

        $luot = self::luot($user);

        if ($luot['limit'] !== QuyenLoi::KHONG_GIOI_HAN && $luot['used'] >= $luot['limit']) {
            throw new TuChoiAi('viet_het_luot', 429, ['limit' => $luot['limit'], 'reset_at' => $luot['reset_at']]);
        }

        $tieuChi = DeViet::tieuChi($de);
        $cacY = DeViet::cacY($de);
        $cap = BaiDoc::cap($de->level) ?? TrinhDoAi::cua($user);
        // Đức–Anh đợt 5: đề có bảng tiêu chí thì AI chọn bậc của từng tiêu chí, máy chủ tính điểm
        $bang = DeViet::bangCua($de);
        $muc = $bang !== null ? BangTieuChi::cacMuc(json_decode((string) $bang->criteria, true) ?: [], $cacY) : [];
        $kq = HoiAi::hoiKem($user, self::LOAI_AI, [
            'level' => $cap,
            'task' => (string) $de->prompt,
            'points' => $cacY === [] ? '(không có)' : implode('; ', $cacY),
            'criteria' => $bang !== null ? BangTieuChi::dongAi($muc)
                : implode("\n", array_map(fn (array $c) => "{$c['code']} | {$c['name']} | tối đa {$c['max']} | {$c['desc']}", $tieuChi)),
            'text' => $chu,
        ], 'đề viết #'.$de->id, 'writing_task', (int) $de->id);

        /** @var list<array{code: string, score: int, comment: string}> $aiCham */
        $aiCham = $kq['data']['criteria'];
        $theoMa = [];

        foreach ($aiCham as $c) {
            $theoMa[$c['code']] ??= $c;
        }

        $ketQua = ['errors' => $kq['data']['errors'], 'corrected' => $kq['data']['corrected'], 'summary' => $kq['data']['summary'], 'tips' => $kq['data']['tips']];

        if ($bang !== null) {
            try {
                $tinh = BangTieuChi::tinh([
                    'max_points' => (int) $bang->max_points, 'multiplier' => (int) $bang->multiplier,
                    'zero_rule' => json_decode((string) $bang->zero_rule, true), 'rules' => json_decode((string) $bang->rules, true),
                ], $muc, array_map(fn (array $c) => (int) $c['score'], $theoMa), $soTu);
            } catch (InvalidArgumentException) {
                throw new TuChoiAi('ai_tra_loi_hong', 502);
            }

            $chamXong = array_map(fn (array $c) => [...$c, 'comment' => (string) ($theoMa[strtolower($c['code'])]['comment'] ?? '')], $tinh['criteria']);
            $ketQua = ['criteria' => $chamXong, 'zero' => $tinh['zero'], ...$ketQua];
            $id = self::luu($user, $de, $chu, $ketQua, $tinh['total'], (float) $tinh['max'], $soTu, $kq['request_id'], true);
        } else {
            $chamXong = [];

            foreach ($tieuChi as $c) {
                $ai = $theoMa[$c['code']] ?? throw new TuChoiAi('ai_tra_loi_hong', 502);
                $chamXong[] = ['code' => $c['code'], 'name' => $c['name'], 'max' => $c['max'], 'score' => min($ai['score'], $c['max']), 'comment' => $ai['comment']];
            }

            $id = self::luu($user, $de, $chu, ['criteria' => $chamXong, ...$ketQua], (float) array_sum(array_column($chamXong, 'score')),
                (float) array_sum(array_column($chamXong, 'max')), $soTu, $kq['request_id'], false);
        }

        /** @var stdClass $dong */
        $dong = DB::table('writing_submissions')->where('id', $id)->first();

        return ['bai' => self::baiNop($dong), 'meta' => $kq['meta']];
    }

    /**
     * Đề điền biểu mẫu: chấm theo khoá, không AI, không tốn lượt.
     *
     * @param  array<mixed>  $giaTri
     * @return array{bai: array<string, mixed>, meta: array<string, mixed>}
     */
    private static function nopBieuMau(User $user, stdClass $de, array $giaTri): array
    {
        $kq = self::chamBieuMau($de, $giaTri);
        $chu = implode("\n", array_map(fn (array $f) => "{$f['label']}: {$f['value']}", $kq['fields']));
        $id = self::luu($user, $de, $chu, ['fields' => $kq['fields']], (float) $kq['score'], (float) $kq['max'], BaiDoc::soTu($chu), null, false);

        /** @var stdClass $dong */
        $dong = DB::table('writing_submissions')->where('id', $id)->first();

        return ['bai' => self::baiNop($dong), 'meta' => []];
    }

    /**
     * Chấm một đề điền biểu mẫu theo khoá, không ghi gì (dùng chung với chế độ thi, đề thi thử đợt 26). Giá trị không phải chuỗi
     * coi như bỏ trống.
     *
     * @param  array<mixed>  $giaTri  mã ô → chữ người học
     * @return array{fields: list<array{id: string, label: string, value: string, correct: bool, key: string}>, score: int, max: int}
     */
    public static function chamBieuMau(stdClass $de, array $giaTri): array
    {
        $o = array_map(fn ($x) => [
            'id' => (string) ($x['id'] ?? ''), 'label' => (string) ($x['label'] ?? ''), 'key' => (string) ($x['key'] ?? ''),
            'accept' => array_map('strval', is_array($x['accept'] ?? null) ? $x['accept'] : []),
        ], DeViet::cacO($de));

        return ChamBieuMau::cham($o, array_map(fn ($v) => is_string($v) ? $v : '', $giaTri));
    }

    /**
     * Các câu của một đề viết lại câu, đủ khoá.
     *
     * @return list<array{id: string, sentence: string, keyword: string, sample: string, checks: list<array{id: string, desc: string}>}>
     */
    private static function cauVietLai(stdClass $de): array
    {
        return array_map(fn ($x) => [
            'id' => (string) ($x['id'] ?? ''), 'sentence' => (string) ($x['sentence'] ?? ''), 'keyword' => (string) ($x['keyword'] ?? ''),
            'sample' => (string) ($x['sample'] ?? ''),
            'checks' => array_map(fn ($c) => ['id' => (string) ($c['id'] ?? ''), 'desc' => (string) ($c['desc'] ?? '')], is_array($x['checks'] ?? null) ? $x['checks'] : []),
        ], DeViet::cacO($de));
    }

    /**
     * Bài gửi lên của đề viết lại câu, theo mã câu. Phần tử sai dạng thì bỏ qua.
     *
     * @param  array<mixed>  $vao  [{id, answer, checks}]
     * @return array<string, array{answer: string, checks: list<string>}>
     */
    private static function baiVietLai(array $vao): array
    {
        $bai = [];

        foreach ($vao as $x) {
            if (is_array($x) && is_string($x['id'] ?? null)) {
                $bai[$x['id']] = ['answer' => is_string($x['answer'] ?? null) ? $x['answer'] : '',
                    'checks' => array_values(array_filter(is_array($x['checks'] ?? null) ? $x['checks'] : [], 'is_string'))];
            }
        }

        return $bai;
    }

    /**
     * Chấm một đề viết lại câu, không ghi gì (chế độ thi, đề thi thử đợt 26): câu bỏ trống hay thiếu từ khoá được 0 điểm, không
     * bắt phải đủ mọi câu như lượt nộp ở màn luyện.
     *
     * @param  array<mixed>  $vao  [{id, answer, checks}]
     * @return array{items: list<array{id: string, answer: string, keyword_ok: bool, score: int, max: int, sample: string}>, score: int, max: int}
     */
    public static function chamVietLai(stdClass $de, array $vao): array
    {
        return ChamBieuMau::chamVietLai(self::cauVietLai($de), self::baiVietLai($vao));
    }

    /**
     * Đề viết lại câu: phải đủ mọi câu; điểm theo từ khoá và ô tự kiểm.
     *
     * @param  list<mixed>  $vao
     * @return array{bai: array<string, mixed>, meta: array<string, mixed>}
     */
    private static function nopVietLai(User $user, stdClass $de, array $vao): array
    {
        $cau = self::cauVietLai($de);
        $bai = self::baiVietLai($vao);

        foreach ($cau as $c) {
            if (trim($bai[$c['id']]['answer'] ?? '') === '') {
                throw ValidationException::withMessages(['items' => __('api.viet_thieu_cau')]);
            }
        }

        $kq = ChamBieuMau::chamVietLai($cau, $bai);
        $chu = implode("\n", array_column($kq['items'], 'answer'));
        $id = self::luu($user, $de, $chu, ['items' => $kq['items']], (float) $kq['score'], (float) $kq['max'], BaiDoc::soTu($chu), null, false);

        /** @var stdClass $dong */
        $dong = DB::table('writing_submissions')->where('id', $id)->first();

        return ['bai' => self::baiNop($dong), 'meta' => []];
    }

    /**
     * Lưu một lần nộp; giữ LAN_GIU lần gần nhất. $le: ghi score_exact (điểm có nửa điểm).
     *
     * @param  array<string, mixed>  $ketQua
     */
    private static function luu(User $user, stdClass $de, string $chu, array $ketQua, float $diem, float $toiDa, int $soTu, ?int $yeuCau, bool $le): int
    {
        return DB::transaction(function () use ($user, $de, $chu, $ketQua, $diem, $toiDa, $soTu, $yeuCau, $le): int {
            $lan = (int) DeViet::cacLan((int) $user->id, (int) $de->id)->max('attempt');
            $id = (int) DB::table('writing_submissions')->insertGetId([
                'user_id' => $user->id, 'card_id' => null, 'kind' => 'exam_writing', 'content' => $chu, 'verdict' => null,
                'result' => json_encode($ketQua, JSON_UNESCAPED_UNICODE), 'ai_request_id' => $yeuCau,
                'created_at' => now()->getTimestamp(), 'task_id' => $de->id, 'attempt' => $lan + 1,
                'score' => (int) round($diem), 'score_max' => (int) round($toiDa), 'score_exact' => $le ? $diem : null,
                'word_count' => min(65535, $soTu),
            ]);
            $giu = DeViet::cacLan((int) $user->id, (int) $de->id)->limit(DeViet::LAN_GIU)->pluck('id')->all();
            DeViet::cacLan((int) $user->id, (int) $de->id)->whereNotIn('id', $giu)->delete();

            return $id;
        });
    }

    /** Số điểm: nguyên thì trả int, lẻ thì float. */
    public static function so(float|int|string|null $v): float|int
    {
        $f = round((float) $v, 1);

        return floor($f) == $f ? (int) $f : $f;
    }

    /** @return array<string, mixed> */
    public static function baiNop(stdClass $dong): array
    {
        /** @var array<string, mixed> $kq */
        $kq = json_decode((string) $dong->result, true) ?: [];

        return [
            'id' => (int) $dong->id, 'attempt' => (int) $dong->attempt, 'created_at' => (int) $dong->created_at,
            'text' => (string) $dong->content, 'words' => (int) $dong->word_count,
            'score' => ($dong->score_exact ?? null) !== null ? self::so($dong->score_exact) : (int) $dong->score, 'max' => (int) $dong->score_max,
            // MySQL xếp lại khoá của cột JSON: đặt lại thứ tự cho ổn định
            'criteria' => array_map(fn (array $c) => [
                'code' => (string) ($c['code'] ?? ''), 'name' => (string) ($c['name'] ?? ''), 'max' => self::so($c['max'] ?? 0),
                'score' => self::so($c['score'] ?? 0), 'comment' => (string) ($c['comment'] ?? ''),
                ...(isset($c['band']) ? ['band' => (string) $c['band']] : []),
            ], is_array($kq['criteria'] ?? null) ? $kq['criteria'] : []),
            // Đức–Anh đợt 5: luật 0 điểm, kết quả biểu mẫu, viết lại câu
            ...(isset($kq['zero']) ? ['zero' => (bool) $kq['zero']] : []),
            ...(is_array($kq['fields'] ?? null) ? ['fields' => $kq['fields']] : []),
            ...(is_array($kq['items'] ?? null) ? ['items' => $kq['items']] : []),
            'errors' => array_map(fn (array $l) => ['wrong' => (string) ($l['wrong'] ?? ''), 'right' => (string) ($l['right'] ?? ''), 'why' => (string) ($l['why'] ?? '')],
                is_array($kq['errors'] ?? null) ? $kq['errors'] : []), 'corrected' => (string) ($kq['corrected'] ?? ''),
            'summary' => (string) ($kq['summary'] ?? ''), 'tips' => $kq['tips'] ?? [],
        ];
    }
}
