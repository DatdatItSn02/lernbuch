<?php

namespace App\Support\Hoc;

use App\Models\User;
use App\Support\Goi\Goi;
use App\Support\Goi\KhoaNoiDung;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;

/**
 * Giao diện L, đợt 5c: số liệu của trang Tiến độ theo sáu chặng leo núi (sáu mức thẻ). Mức xếp như PhienHoc::demTheoMuc
 * (COALESCE(p.box, 0), bỏ thẻ tạm ngưng), đến hạn như HomNay (trước đầu ngày mai).
 */
class TienDoChang
{
    /** Số thẻ tối đa hiện trong phiếu một chặng (cũng là trần `cards` của POST /hoc/phien). */
    public const THE_TOI_DA = 12;

    /** Số thẻ khác nhau lên mức cao hơn trong hôm nay (theo múi giờ người học). */
    public static function lenHomNay(User $user): int
    {
        $homNay = LapLich::dauNgay(now()->getTimestamp(), $user->timezone);

        return (int) DB::table('review_logs')->where('user_id', $user->id)->where('reviewed_at', '>=', $homNay)
            ->whereColumn('box_after', '>', 'box_before')->distinct()->count('card_id');
    }

    /** @return array{level: int, total: int, due: int, cards: list<array<string, mixed>>} */
    public static function chang(User $user, int $muc): array
    {
        $mai = LapLich::dauNgayMai(now()->getTimestamp(), $user->timezone);
        $goi = Goi::khiKhoa($user);
        $khoa = $goi !== null ? array_keys(KhoaNoiDung::chuDeKhoa($goi)) : [];

        $q = PhienHoc::theVaTienDo($user)->whereRaw('COALESCE(p.box, 0) = ?', [$muc]);
        $total = (clone $q)->count();
        $due = $muc === 0 ? 0 : (clone $q)->where('p.due_at', '<', $mai)->count();

        $lay = (clone $q)->when($khoa !== [], fn ($b) => $b->where(fn ($w) => $w->whereNull('cards.topic_id')->orWhereNotIn('cards.topic_id', $khoa)));
        $lay = $muc === 0 ? NoiDung::xepThe($lay) : $lay->orderBy('p.due_at')->orderBy('cards.id');
        $the = $lay->limit(self::THE_TOI_DA)->get(NoiDung::cotTomTat());

        return ['level' => $muc, 'total' => $total, 'due' => $due, 'cards' => NoiDung::tomTat($the, $user)];
    }
}
