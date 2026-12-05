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
            'used' => DB::table('writing_submissions')->where('user_id', $user->id)->where('kind', 'exam_writing')
                ->where('created_at', '>=', LapLich::dauNgay($bay, $muiGio))->count(),
            'reset_at' => LapLich::dauNgayMai($bay, $muiGio),
        ];
    }

    /** @return array<string, mixed> bài nộp đã lưu, dạng trả cho API */
    public static function nop(User $user, stdClass $de, string $chu): array
    {
        BaiNghe::chanKhach($user);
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
        $kq = HoiAi::hoiKem($user, self::LOAI_AI, [
            'level' => $cap,
            'task' => (string) $de->prompt,
            'points' => $cacY === [] ? '(không có)' : implode('; ', $cacY),
            'criteria' => implode("\n", array_map(fn (array $c) => "{$c['code']} | {$c['name']} | tối đa {$c['max']} | {$c['desc']}", $tieuChi)),
            'text' => $chu,
        ], 'đề viết #'.$de->id, 'writing_task', (int) $de->id);

        /** @var list<array{code: string, score: int, comment: string}> $aiCham */
        $aiCham = $kq['data']['criteria'];
        $theoMa = [];

        foreach ($aiCham as $c) {
            $theoMa[$c['code']] ??= $c;
        }

        $chamXong = [];

        foreach ($tieuChi as $c) {
            $ai = $theoMa[$c['code']] ?? throw new TuChoiAi('ai_tra_loi_hong', 502);
            $chamXong[] = ['code' => $c['code'], 'name' => $c['name'], 'max' => $c['max'], 'score' => min($ai['score'], $c['max']), 'comment' => $ai['comment']];
        }

        $ketQua = [
            'criteria' => $chamXong, 'errors' => $kq['data']['errors'], 'corrected' => $kq['data']['corrected'],
            'summary' => $kq['data']['summary'], 'tips' => $kq['data']['tips'],
        ];

        $id = DB::transaction(function () use ($user, $de, $chu, $soTu, $chamXong, $ketQua, $kq): int {
            $lan = (int) DeViet::cacLan((int) $user->id, (int) $de->id)->max('attempt');
            $id = (int) DB::table('writing_submissions')->insertGetId([
                'user_id' => $user->id, 'card_id' => null, 'kind' => 'exam_writing', 'content' => $chu, 'verdict' => null,
                'result' => json_encode($ketQua, JSON_UNESCAPED_UNICODE), 'ai_request_id' => $kq['request_id'],
                'created_at' => now()->getTimestamp(), 'task_id' => $de->id, 'attempt' => $lan + 1,
                'score' => array_sum(array_column($chamXong, 'score')), 'score_max' => array_sum(array_column($chamXong, 'max')),
                'word_count' => min(65535, $soTu),
            ]);
            $giu = DeViet::cacLan((int) $user->id, (int) $de->id)->limit(DeViet::LAN_GIU)->pluck('id')->all();
            DeViet::cacLan((int) $user->id, (int) $de->id)->whereNotIn('id', $giu)->delete();

            return $id;
        });

        /** @var stdClass $dong */
        $dong = DB::table('writing_submissions')->where('id', $id)->first();

        return ['bai' => self::baiNop($dong), 'meta' => $kq['meta']];
    }

    /** @return array<string, mixed> */
    public static function baiNop(stdClass $dong): array
    {
        /** @var array<string, mixed> $kq */
        $kq = json_decode((string) $dong->result, true) ?: [];

        return [
            'id' => (int) $dong->id, 'attempt' => (int) $dong->attempt, 'created_at' => (int) $dong->created_at,
            'text' => (string) $dong->content, 'words' => (int) $dong->word_count, 'score' => (int) $dong->score, 'max' => (int) $dong->score_max,
            // MySQL xếp lại khoá của cột JSON: đặt lại thứ tự cho ổn định
            'criteria' => array_map(fn (array $c) => [
                'code' => (string) ($c['code'] ?? ''), 'name' => (string) ($c['name'] ?? ''), 'max' => (int) ($c['max'] ?? 0),
                'score' => (int) ($c['score'] ?? 0), 'comment' => (string) ($c['comment'] ?? ''),
            ], is_array($kq['criteria'] ?? null) ? $kq['criteria'] : []),
            'errors' => array_map(fn (array $l) => ['wrong' => (string) ($l['wrong'] ?? ''), 'right' => (string) ($l['right'] ?? ''), 'why' => (string) ($l['why'] ?? '')],
                is_array($kq['errors'] ?? null) ? $kq['errors'] : []), 'corrected' => (string) ($kq['corrected'] ?? ''),
            'summary' => (string) ($kq['summary'] ?? ''), 'tips' => $kq['tips'] ?? [],
        ];
    }
}
