<?php

namespace App\Support\Noi;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\De\DeThi;
use App\Support\Doc\BaiDoc;
use App\Support\GoiYBaiHoc;
use App\Support\NoiDung;
use App\Support\PhatAm\CaiDatPhatAm;
use App\Support\PhatAm\CheDoPhatAm;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Đề nói cho người học (G5 tuần 7, docs/viec-g5-tuan-7.md): thư viện chỉ có đề đã xuất bản; các lượt nói của mỗi người.
 * Các ý nên nói nhập ở quản trị như đề viết (DeViet::docY); nguồn kiểm như đề viết (DeViet::loiNguon).
 */
final class DeNoi
{
    public const TEN_TOI_DA = 160;

    public const DE_TOI_DA = 1000;

    public const GHI_CHU_TOI_DA = 1000;

    public const GIAY_MIN = 10;

    public const GIAY_MAX = CaiDatPhatAm::GIAY_TOI_DA;

    public const CHEP_TOI_DA = 2000;

    public const TU_TOI_THIEU = 3;

    public const LAN_GIU = 10;

    public const DANH_SACH_TOI_DA = 300;

    /** Đề người học xem được: đã xuất bản, chưa xoá, đúng ngôn ngữ. */
    public static function thuVien(): Builder
    {
        return DB::table('speaking_tasks')->where('status', 'published')->whereNull('deleted_at')->where('lang', NoiDung::LANG);
    }

    public static function lay(int $id): stdClass
    {
        return self::thuVien()->where('id', $id)->first() ?? abort(404);
    }

    /** @return list<string> */
    public static function cacY(stdClass $de): array
    {
        /** @var list<string> $ds */
        $ds = $de->points !== null ? (json_decode((string) $de->points, true) ?: []) : [];

        return $ds;
    }

    /** Lượt nói chấm được của một người cho một đề, mới nhất trước. */
    public static function cacLuot(int $userId, int $deId): Builder
    {
        return DB::table('speaking_attempts')->where('user_id', $userId)->where('task_id', $deId)->where('status', 'ok')->orderByDesc('id');
    }

    /** @return list<array<string, mixed>> */
    public static function danhSach(User $user): array
    {
        $de = DeThi::boKhoiThuVien(self::thuVien())->orderByRaw('level IS NULL')->orderBy('level')->orderBy('sort')->orderBy('id')
            ->limit(self::DANH_SACH_TOI_DA)->get(['id', 'title', 'level', 'max_seconds', 'kind', 'min_seconds', 'long_seconds', 'points']);
        $ids = $de->pluck('id')->all();
        $luot = $ids === [] ? collect() : DB::table('speaking_attempts')->where('user_id', $user->id)->where('status', 'ok')
            ->whereIn('task_id', $ids)->orderByDesc('id')->get(['task_id', 'overall_score'])->groupBy('task_id');

        return $de->map(function (stdClass $d) use ($luot): array {
            $cua = $luot->get($d->id);
            $moi = $cua?->first();

            return [
                'id' => (int) $d->id, 'title' => (string) $d->title, 'level' => BaiDoc::cap($d->level), 'max_seconds' => (int) $d->max_seconds,
                'kind' => (string) $d->kind, 'seconds' => $d->kind === 'long' ? [(int) $d->min_seconds, (int) $d->long_seconds] : null,
                // Trang Nói (27/12): các gợi ý hiện dưới chủ đề
                'points' => self::cacY($d),
                'attempts' => $cua === null ? 0 : $cua->count(),
                'last' => $moi === null ? null : ['overall' => (int) $moi->overall_score],
            ];
        })->values()->all();
    }

    /** @return array<string, mixed> */
    public static function chiTiet(User $user, stdClass $de): array
    {
        $luot = KhachXemThu::hanChe($user) ? collect() : self::cacLuot((int) $user->id, (int) $de->id)->get();
        $moi = $luot->first();

        return [
            'id' => (int) $de->id, 'title' => (string) $de->title, 'level' => BaiDoc::cap($de->level),
            'prompt' => (string) $de->prompt, 'note' => $de->prompt_note !== null ? (string) $de->prompt_note : null,
            'points' => self::cacY($de), 'max_seconds' => (int) $de->max_seconds,
            'submissions' => $luot->map(fn (stdClass $l) => [
                'id' => (int) $l->id, 'attempt' => (int) $l->attempt, 'created_at' => (int) $l->created_at, 'overall' => (int) $l->overall_score,
            ])->values()->all(),
            'latest' => $moi === null ? null : ChamBaiNoi::luotNoi($moi),
            'quota' => ChamBaiNoi::luot($user),
            'mode' => CheDoPhatAm::cua(),
            'kind' => (string) $de->kind,
            ...GoiYBaiHoc::noi($de->code ?? null),
            // Đức–Anh đợt 6: đề nói dài
            ...($de->kind === 'long' ? self::phanDai($de) : []),
        ];
    }

    /** @return array<string, mixed> */
    private static function phanDai(stdClass $de): array
    {
        $bo = $de->set_id !== null ? BoDeNoi::cacBo()->where('id', (int) $de->set_id)->first(['code', 'title']) : null;

        return [
            'min_seconds' => (int) $de->min_seconds, 'long_seconds' => (int) $de->long_seconds, 'min_words' => max(self::TU_TOI_THIEU, (int) $de->min_words),
            'sample' => $de->sample !== null ? (string) $de->sample : null, 'criteria' => ChamNoiDai::tieuChi($de),
            'set' => $bo !== null ? ['code' => (string) $bo->code, 'title' => (string) $bo->title] : null,
        ];
    }
}
