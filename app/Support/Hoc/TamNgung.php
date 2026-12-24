<?php

namespace App\Support\Hoc;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;

/**
 * Tạm ngưng một thẻ (G3 tuần 5): card_progress.suspended_at khác NULL. Thẻ tạm ngưng không đến hạn, không là từ mới,
 * không tính trong hộp thẻ, cho tới khi học lại. Mức và hạn ôn giữ nguyên; thẻ chưa học thì học lại là lại thành từ mới.
 */
final class TamNgung
{
    /** Ngưng hay học lại; trả trạng thái sau khi đổi. Thẻ không xem được: 404. Khách xem thử: 403 (tài khoản dùng chung). */
    public static function dat(User $user, int $theId, bool $ngung): bool
    {
        if (KhachXemThu::hanChe($user)) {
            throw new TuChoiAi('khach_khong_gui', 403);
        }

        NoiDung::cacThe($user)->where('cards.id', $theId)->first(['cards.id']) ?? abort(404);
        $khoa = ['user_id' => $user->id, 'card_id' => $theId];

        DB::transaction(function () use ($khoa, $ngung): void {
            $dong = DB::table('card_progress')->where($khoa)->lockForUpdate()->first(['box', 'reps', 'suspended_at']);

            if ($ngung) {
                if ($dong === null) {
                    DB::table('card_progress')->insert([...$khoa, 'box' => 0, 'reps' => 0, 'lapses' => 0, 'suspended_at' => time()]);
                } elseif ($dong->suspended_at === null) {
                    DB::table('card_progress')->where($khoa)->update(['suspended_at' => time()]);
                }

                return;
            }

            if ($dong === null) {
                return;
            }

            // Thẻ chưa học: bỏ dòng để thẻ lại là từ mới (từ mới là thẻ không có dòng tiến độ)
            if ((int) $dong->box === 0 && (int) $dong->reps === 0) {
                DB::table('card_progress')->where($khoa)->delete();
            } else {
                DB::table('card_progress')->where($khoa)->update(['suspended_at' => null]);
            }
        });

        return $ngung;
    }

    /** Số thẻ đang tạm ngưng (chỉ thẻ người đó còn xem được). */
    public static function dem(User $user): int
    {
        return NoiDung::cacThe($user)->join('card_progress as p', fn ($j) => $j->on('p.card_id', '=', 'cards.id')->where('p.user_id', '=', $user->id))
            ->whereNotNull('p.suspended_at')->count();
    }
}
