<?php

namespace App\Support\Noi;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\Doc\BaiDoc;
use App\Support\Goi\Goi;
use App\Support\KhoaHocChuong;
use App\Support\Nghe\BaiNghe;
use App\Support\NoiDung;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Bộ đề nói tự luyện (Đức–Anh đợt 6, docs/viec-de-en-dot-6.md quyết định 8, 9, mục 3.4): đề và bài mẫu là dãy khối dựng sẵn
 * khi nhập; không ghi âm, không chấm; tiến độ là dấu "đã luyện" từng phần (user_speaking_progress kind part).
 */
final class BoDeNoi
{
    public const LOAI = 'part';

    public const MA = '/^[a-z0-9-]{3,24}$/';

    public static function cacBo(): Builder
    {
        return DB::table('speaking_sets')->where('status', 'published')->whereNull('deleted_at')->where('lang', NoiDung::LANG);
    }

    public static function coBo(): bool
    {
        return self::cacBo()->exists();
    }

    /** @return list<array<string, mixed>> */
    public static function danhSach(User $user): array
    {
        $goi = Goi::khiKhoa($user);
        $bo = self::cacBo()->orderByRaw('level IS NULL')->orderBy('level')->orderBy('sort')->orderBy('id')
            ->get(['id', 'code', 'title', 'certificate', 'level', 'access_tier']);
        $ids = $bo->pluck('id')->all();
        $phan = $ids === [] ? collect() : DB::table('speaking_parts')->whereIn('set_id', $ids)->whereNull('deleted_at')->get(['id', 'set_id']);
        $xong = KhachXemThu::la($user) || $phan->isEmpty() ? [] : array_flip(array_map('intval', DB::table('user_speaking_progress')
            ->where('user_id', $user->id)->where('kind', self::LOAI)->whereNotNull('done_at')->whereIn('item_id', $phan->pluck('id')->all())->pluck('item_id')->all()));
        $theoBo = $phan->groupBy('set_id');

        return $bo->map(function (stdClass $b) use ($goi, $theoBo, $xong) {
            $cua = $theoBo->get($b->id, collect());

            return [
                'code' => (string) $b->code, 'title' => (string) $b->title, 'certificate' => (string) $b->certificate, 'level' => BaiDoc::cap($b->level),
                'parts' => $cua->count(), 'done' => $cua->filter(fn (stdClass $p) => isset($xong[(int) $p->id]))->count(),
                ...(KhoaHocChuong::khoa($goi, $b) ? ['locked' => true] : []),
            ];
        })->values()->all();
    }

    /** Bộ đề người học mở được; không có thì 404, bị khoá thì 403. */
    public static function lay(User $user, string $ma): stdClass
    {
        $b = self::cacBo()->where('code', $ma)->first() ?? abort(404);

        if (KhoaHocChuong::khoa(Goi::khiKhoa($user), $b)) {
            throw new TuChoiAi('can_goi', 403, ['kind' => 'speak', 'need' => 'premium']);
        }

        return $b;
    }

    /** @return array<string, mixed> */
    public static function chiTiet(User $user, stdClass $b): array
    {
        $phan = self::cacPhan((int) $b->id)->get();
        $xong = KhachXemThu::la($user) ? [] : array_flip(array_map('intval', DB::table('user_speaking_progress')->where('user_id', $user->id)
            ->where('kind', self::LOAI)->whereNotNull('done_at')->whereIn('item_id', $phan->pluck('id')->all())->pluck('item_id')->all()));
        /** @var array<string, mixed> $meta */
        $meta = $b->meta !== null ? (json_decode((string) $b->meta, true) ?: []) : [];

        return [
            'code' => (string) $b->code, 'title' => (string) $b->title, 'certificate' => (string) $b->certificate, 'level' => BaiDoc::cap($b->level),
            'time' => ['prep' => isset($meta['prep_minutes']) ? (int) $meta['prep_minutes'] : null, 'exam' => isset($meta['exam_minutes']) ? (int) $meta['exam_minutes'] : null,
                'mode' => isset($meta['mode']) ? (string) $meta['mode'] : null],
            'parts' => $phan->map(fn (stdClass $p) => [
                'part' => (int) $p->part, 'type' => (string) $p->type, 'title' => (string) $p->title, 'instructions' => (string) $p->instructions,
                'target_minutes' => $p->target_minutes !== null ? (int) $p->target_minutes : null,
                'blocks' => json_decode((string) $p->content, true) ?: [], 'sample' => $p->sample !== null ? (json_decode((string) $p->sample, true) ?: []) : [],
                'done' => isset($xong[(int) $p->id]),
            ])->values()->all(),
            'tasks' => DeNoi::thuVien()->where('set_id', $b->id)->orderBy('level')->orderBy('sort')->orderBy('id')->get(['id', 'title', 'level'])
                ->map(fn (stdClass $d) => ['id' => (int) $d->id, 'title' => (string) $d->title, 'level' => BaiDoc::cap($d->level)])->values()->all(),
        ];
    }

    /** Đánh dấu hay bỏ dấu "đã luyện" một phần. Khách bị chặn. */
    public static function danhDau(User $user, stdClass $b, int $so, bool $xong): bool
    {
        BaiNghe::chanKhach($user);
        $p = self::cacPhan((int) $b->id)->where('part', $so)->first(['id']) ?? abort(404);
        $khoa = ['user_id' => $user->id, 'kind' => self::LOAI, 'item_id' => (int) $p->id];

        if ($xong) {
            $bay = now()->getTimestamp();
            DB::table('user_speaking_progress')->insertOrIgnore([...$khoa, 'attempts' => 0, 'done_at' => $bay, 'updated_at' => $bay]);
            DB::table('user_speaking_progress')->where($khoa)->whereNull('done_at')->update(['done_at' => $bay, 'updated_at' => $bay]);
        } else {
            DB::table('user_speaking_progress')->where($khoa)->delete();
        }

        return $xong;
    }

    private static function cacPhan(int $boId): Builder
    {
        return DB::table('speaking_parts')->where('set_id', $boId)->whereNull('deleted_at')->orderBy('part');
    }
}
