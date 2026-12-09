<?php

namespace App\Support\ThanhToan;

use App\Http\Middleware\KhachXemThu;
use App\Models\Subscription;
use App\Models\User;
use App\Notifications\GoiDaHetHan;
use App\Notifications\GoiSapHetHan;
use App\Support\Goi\Goi;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Gói hết hạn và nhắc gia hạn (G4 tuần 4, lệnh app:goi-het-han mỗi giờ). Quyền lợi vốn đã tắt đúng giây ends_at
 * (Goi::goiRieng so giờ); bước hết hạn chỉ đổi trạng thái cho quản trị đọc đúng và gửi thư báo.
 */
final class HetHan
{
    public const NGAY_NHAC = [7 => 1, 1 => 2];

    /** @return array{het_han: int, thu_het: int, nhac_7: int, nhac_1: int} */
    public static function chay(bool $thu = false): array
    {
        $dem = ['het_han' => 0, 'thu_het' => 0, 'nhac_7' => 0, 'nhac_1' => 0];
        $bay = now()->getTimestamp();

        // 1. Hết hạn
        $het = Subscription::query()->whereIn('status', Subscription::DANG_CHAY)->whereNotNull('ends_at')->where('ends_at', '<=', $bay)->get();
        $dem['het_han'] = $het->count();
        $nguoi = $het->pluck('user_id')->filter()->unique()->values()->all();

        if (! $thu && $het->isNotEmpty()) {
            Subscription::query()->whereIn('id', $het->pluck('id')->all())->update(['status' => 'expired', 'updated_at' => $bay]);
        }

        foreach (self::nguoiNhan($nguoi) as $u) {
            if (Goi::goiRieng($u) !== null) {
                continue;
            }

            $ten = (string) DB::table('plans')->where('id', $het->where('user_id', $u->id)->sortByDesc('ends_at')->first()?->plan_id)->value('name');
            $dem['thu_het']++;

            if (! $thu) {
                self::gui($u, new GoiDaHetHan($ten));
            }
        }

        // 2. Nhắc: người có gói bậc 2 đang chạy, không có dòng trọn đời; xét dòng có hạn xa nhất
        $dong = Subscription::query()->join('plans', 'plans.id', '=', 'subscriptions.plan_id')->where('plans.tier', '>=', 2)
            ->whereIn('subscriptions.status', Subscription::DANG_CHAY)->where('subscriptions.starts_at', '<=', $bay)
            ->where(fn ($q) => $q->whereNull('subscriptions.ends_at')->orWhere('subscriptions.ends_at', '>', $bay))
            ->get(['subscriptions.*', 'plans.name as ten_goi']);

        foreach ($dong->groupBy('user_id') as $userId => $cua) {
            if ($cua->contains(fn (Subscription $s) => $s->ends_at === null)) {
                continue;
            }

            /** @var Subscription $xa */
            $xa = $cua->sortByDesc('ends_at')->first();
            $con = (int) $xa->ends_at - $bay;
            $muc = $con <= 86400 ? 2 : ($con <= 7 * 86400 ? 1 : 0);

            if ($muc === 0 || $xa->reminded_stage >= $muc) {
                continue;
            }

            $u = self::nguoiNhan([(int) $userId])->first();

            if ($u === null) {
                continue;
            }

            $dem[$muc === 2 ? 'nhac_1' : 'nhac_7']++;

            if (! $thu) {
                Subscription::query()->whereKey($xa->id)->update(['reminded_stage' => $muc, 'updated_at' => $bay]);
                self::gui($u, new GoiSapHetHan((string) $xa->getAttribute('ten_goi'), (int) $xa->ends_at, $muc === 2 ? 1 : 7));
            }
        }

        return $dem;
    }

    /**
     * Người nhận thư được: người học đang hoạt động, không phải nhân viên, không phải khách xem thử.
     *
     * @param  list<int>  $ids
     * @return Collection<int, User>
     */
    private static function nguoiNhan(array $ids): Collection
    {
        if ($ids === []) {
            return collect();
        }

        return User::query()->whereIn('id', $ids)->where('status', 'active')->where('is_staff', false)->where('email', '!=', KhachXemThu::EMAIL)->get()->toBase();
    }

    private static function gui(User $u, object $thu): void
    {
        try {
            $u->notify($thu);
        } catch (Throwable $e) {
            report($e);
        }
    }
}
