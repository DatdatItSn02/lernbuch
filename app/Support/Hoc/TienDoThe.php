<?php

namespace App\Support\Hoc;

use App\Models\User;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Lọc thẻ theo tiến độ của người học (G3 tuần 6) ở Tra từ và trang chủ đề, và mức thuộc của từng thẻ cho danh sách.
 * Chưa học: chưa có lượt học nào (mức 0) và không tạm ngưng. Đang học: mức 1–3. Đã thuộc: mức 4–5. Đến hạn: như PhienHoc::denHan.
 * Thẻ tạm ngưng không thuộc mục nào. Dùng whereExists để không đụng các join sẵn có của truy vấn gốc.
 */
final class TienDoThe
{
    public const LOC = ['chua-hoc', 'dang-hoc', 'da-thuoc', 'den-han'];

    /** Mức từ đây trở lên là "Đã thuộc" (mức 4 Thuộc, 5 Thành thạo). */
    public const MUC_THUOC = 4;

    public static function loc(Builder $q, User $user, ?string $loc): Builder
    {
        if ($loc === null || $loc === '') {
            return $q;
        }

        $co = fn (callable $dk) => fn (Builder $s) => $dk($s->from('card_progress as tp')->whereColumn('tp.card_id', 'cards.id')->where('tp.user_id', $user->id)->select(DB::raw(1)));

        return match ($loc) {
            'chua-hoc' => $q->whereNotExists($co(fn (Builder $s) => $s->where(fn (Builder $w) => $w->where('tp.box', '>', 0)->orWhereNotNull('tp.suspended_at')))),
            'dang-hoc' => $q->whereExists($co(fn (Builder $s) => $s->whereBetween('tp.box', [1, self::MUC_THUOC - 1])->whereNull('tp.suspended_at'))),
            'da-thuoc' => $q->whereExists($co(fn (Builder $s) => $s->where('tp.box', '>=', self::MUC_THUOC)->whereNull('tp.suspended_at'))),
            'den-han' => $q->whereExists($co(fn (Builder $s) => $s->where('tp.box', '>', 0)->whereNull('tp.suspended_at')
                ->where('tp.due_at', '<', LapLich::dauNgayMai(now()->getTimestamp(), $user->timezone)))),
            default => $q,
        };
    }

    /**
     * Mức thuộc của các thẻ đã học và không tạm ngưng.
     *
     * @param  list<int>  $ids
     * @return array<int, int> id thẻ → mức 1–5
     */
    public static function muc(User $user, array $ids): array
    {
        if ($ids === []) {
            return [];
        }

        return DB::table('card_progress')->where('user_id', $user->id)->whereIn('card_id', $ids)->where('box', '>', 0)->whereNull('suspended_at')
            ->pluck('box', 'card_id')->mapWithKeys(fn ($box, $id) => [(int) $id => (int) $box])->all();
    }
}
