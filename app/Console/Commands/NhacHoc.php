<?php

namespace App\Console\Commands;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Models\UserSetting;
use App\Notifications\NhacHocHomNay;
use App\Support\Hoc\CaiDatHoc;
use App\Support\Hoc\Chuoi;
use App\Support\Hoc\LapLich;
use App\Support\Hoc\NhacHoc as NhacHocHoc;
use Illuminate\Console\Command;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Nhắc học (G3 tuần 7), chạy mười phút một lần: người đã chọn giờ nhắc, tới giờ (trong 60 phút sau giờ đã chọn), hôm nay không
 * phải ngày nghỉ và chưa chấm thẻ nào, thì nhận một lời nhắc qua email và/hoặc web push. Mỗi ngày tối đa một lần (reminded_day).
 */
class NhacHoc extends Command
{
    protected $signature = 'app:nhac-hoc
        {--thu : chỉ đếm, không gửi}';

    protected $description = 'Gửi lời nhắc học hằng ngày qua email và thông báo trình duyệt (chạy thử nếu có --thu)';

    /** Tới giờ: trong khoảng này (phút) sau giờ đã chọn. */
    public const CUA_SO_PHUT = 60;

    public function handle(): int
    {
        $thu = (bool) $this->option('thu');
        $caiDat = CaiDatHoc::nhac();

        if (! $caiDat['bat']) {
            $this->line('Nhắc học đang tắt (Cài đặt học trong trang quản trị).');

            return self::SUCCESS;
        }

        $dem = ['xet' => 0, 'toi_gio' => 0, 'email' => 0, 'push' => 0, 'ngay_nghi' => 0, 'da_hoc' => 0, 'da_nhac' => 0, 'khong_kenh' => 0];
        $bay = now()->getTimestamp();

        User::query()->join('user_settings as s', 's.user_id', '=', 'users.id')
            ->whereNotNull('s.reminder_time')->where('users.status', 'active')->whereNotNull('users.email_verified_at')
            ->where('users.email', '!=', KhachXemThu::EMAIL)
            ->select('users.*', 's.reminder_time', 's.reminder_channels', 's.reminded_day')
            ->chunkById(500, function (Collection $lo) use ($thu, $caiDat, $bay, &$dem): void {
                $coMay = DB::table('push_subscriptions')->whereIn('user_id', $lo->pluck('id')->all())->distinct()->pluck('user_id')->flip()->all();

                foreach ($lo as $u) {
                    /** @var User $u */
                    $dem['xet']++;
                    $tz = $u->timezone;
                    $homNay = LapLich::dauNgay($bay, $tz);
                    [$gio, $phut] = array_map('intval', explode(':', (string) $u->getAttribute('reminder_time')));
                    $tre = intdiv($bay - $homNay, 60) - ($gio * 60 + $phut);

                    if ($tre < 0 || $tre >= self::CUA_SO_PHUT) {
                        continue;
                    }

                    $dem['toi_gio']++;

                    if (Chuoi::laNgayNghi($homNay, $tz, UserSetting::cua($u)['study_days'])) {
                        $dem['ngay_nghi']++;

                        continue;
                    }

                    if (DB::table('user_daily_stats')->where('user_id', $u->id)->where('day_start', $homNay)->whereRaw('reviews + new_cards > 0')->exists()) {
                        $dem['da_hoc']++;

                        continue;
                    }

                    $daNhac = $u->getAttribute('reminded_day');

                    if ($daNhac !== null && (int) $daNhac >= $homNay) {
                        $dem['da_nhac']++;

                        continue;
                    }

                    $kenh = [];

                    if (in_array('email', NhacHocHoc::kenh($u->getAttribute('reminder_channels')), true) && self::conTranThu($caiDat['email_moi_ngay'])) {
                        $kenh[] = 'email';
                    }

                    if (isset($coMay[$u->id])) {
                        $kenh[] = 'push';
                    }

                    if ($kenh === []) {
                        $dem['khong_kenh']++;

                        continue;
                    }

                    if (! $thu) {
                        // Giành lượt: hai lần chạy chồng nhau chỉ một lần gửi
                        $gianh = DB::table('user_settings')->where('user_id', $u->id)
                            ->where(fn ($q) => $q->whereNull('reminded_day')->orWhere('reminded_day', '<', $homNay))->update(['reminded_day' => $homNay]);

                        if ($gianh === 0) {
                            $dem['da_nhac']++;

                            continue;
                        }

                        if (in_array('email', $kenh, true)) {
                            Cache::increment(self::khoaTran());
                        }

                        User::query()->find($u->id)?->notify(new NhacHocHomNay($kenh));
                    }

                    foreach ($kenh as $k) {
                        $dem[$k]++;
                    }
                }
            }, 'users.id', 'id');

        $this->line(sprintf('%s: xét %d người, tới giờ %d; %s %d email, %d thông báo. Bỏ qua: ngày nghỉ %d, đã học %d, đã nhắc %d, không có kênh %d.',
            $thu ? 'Chạy thử' : 'Đã nhắc', $dem['xet'], $dem['toi_gio'], $thu ? 'sẽ gửi' : 'gửi', $dem['email'], $dem['push'],
            $dem['ngay_nghi'], $dem['da_hoc'], $dem['da_nhac'], $dem['khong_kenh']));

        return self::SUCCESS;
    }

    private static function khoaTran(): string
    {
        return 'nhac-hoc:email:'.gmdate('Y-m-d');
    }

    private static function conTranThu(int $tran): bool
    {
        Cache::add(self::khoaTran(), 0, 2 * 86400);

        return (int) Cache::get(self::khoaTran(), 0) < $tran;
    }
}
