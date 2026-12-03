<?php

namespace App\Support\Hoc;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Models\UserSetting;
use App\Support\Ai\TuChoiAi;
use App\Support\Push\GuiPush;
use App\Support\Push\KhoaPush;
use Illuminate\Support\Facades\DB;

/**
 * Nhắc học (G3 tuần 7): giờ nhắc (user_settings.reminder_time, HH:MM theo giờ người học), kênh email (reminder_channels),
 * máy nhận web push (push_subscriptions). time = null là tắt hẳn. Khách xem thử không bật được.
 */
final class NhacHoc
{
    /** Mỗi người giữ tối đa chừng này máy nhận thông báo; thêm máy mới thì bỏ máy cũ nhất. */
    public const MAY_TOI_DA = 5;

    /** @return array{time: string|null, email: bool, devices: int, push_key: string, timezone: string} */
    public static function cua(User $user): array
    {
        $dong = DB::table('user_settings')->where('user_id', $user->id)->first(['reminder_time', 'reminder_channels']);

        return [
            'time' => $dong?->reminder_time !== null ? (string) $dong->reminder_time : null,
            'email' => in_array('email', self::kenh($dong?->reminder_channels), true),
            'devices' => DB::table('push_subscriptions')->where('user_id', $user->id)->count(),
            'push_key' => KhoaPush::lay()['public'],
            'timezone' => $user->timezone,
        ];
    }

    /** Lưu giờ nhắc và kênh email (đã kiểm hợp lệ). */
    public static function luu(User $user, ?string $gio, bool $email): void
    {
        self::chanKhach($user);

        if (! DB::table('user_settings')->where('user_id', $user->id)->exists()) {
            UserSetting::luu($user, []);
        }

        DB::table('user_settings')->where('user_id', $user->id)->update([
            'reminder_time' => $gio,
            'reminder_channels' => json_encode($email ? ['email'] : []),
            'updated_at' => now()->getTimestamp(),
        ]);
    }

    /** Ghi một máy nhận push; cùng endpoint thì ghi đè và chuyển về người đang gọi. */
    public static function dangKy(User $user, string $endpoint, string $p256dh, string $auth, ?string $trinhDuyet): void
    {
        self::chanKhach($user);

        if (! GuiPush::hostHopLe($endpoint)) {
            throw new TuChoiAi('push_khong_nhan', 422);
        }

        $bay = now()->getTimestamp();
        $bam = hash('sha256', $endpoint);
        $dong = ['user_id' => $user->id, 'endpoint' => $endpoint, 'public_key' => $p256dh, 'auth_token' => $auth, 'content_encoding' => 'aes128gcm',
            'user_agent' => $trinhDuyet !== null ? mb_substr($trinhDuyet, 0, 255) : null, 'updated_at' => $bay];

        if (DB::table('push_subscriptions')->where('endpoint_hash', $bam)->exists()) {
            DB::table('push_subscriptions')->where('endpoint_hash', $bam)->update($dong);
        } else {
            DB::table('push_subscriptions')->insert(['endpoint_hash' => $bam, 'created_at' => $bay, ...$dong]);
        }

        $thua = DB::table('push_subscriptions')->where('user_id', $user->id)->orderByDesc('updated_at')->orderByDesc('id')->skip(self::MAY_TOI_DA)->take(100)->pluck('id');

        if ($thua->isNotEmpty()) {
            DB::table('push_subscriptions')->whereIn('id', $thua->all())->delete();
        }
    }

    public static function huyDangKy(User $user, string $endpoint): void
    {
        DB::table('push_subscriptions')->where('user_id', $user->id)->where('endpoint_hash', hash('sha256', $endpoint))->delete();
    }

    /** Bỏ kênh email (đường dẫn tắt trong thư). */
    public static function tatEmail(int $userId): void
    {
        DB::table('user_settings')->where('user_id', $userId)->update(['reminder_channels' => json_encode([]), 'updated_at' => now()->getTimestamp()]);
    }

    /** Câu chữ của lời nhắc theo tiếng hiện hành: giữ chuỗi, thẻ đến hạn hay từ mới. @return array{title: string, body: string, url: string} */
    public static function noiDung(User $user): array
    {
        $chuoi = Chuoi::dongBo($user)['streak'];
        $denHan = PhienHoc::denHan($user, LapLich::dauNgayMai(now()->getTimestamp(), $user->timezone))->count();
        $cau = [];

        if ($chuoi >= 2) {
            $cau[] = __('thu.nhac_hoc.giu_chuoi', ['n' => $chuoi]);
        }

        $cau[] = $denHan > 0 ? __('thu.nhac_hoc.den_han', ['n' => $denHan]) : __('thu.nhac_hoc.tu_moi');

        return ['title' => 'Lernbuch', 'body' => implode(' ', $cau), 'url' => '/app/hom-nay'];
    }

    /** @return list<string> */
    public static function kenh(mixed $json): array
    {
        $v = is_string($json) ? json_decode($json, true) : $json;

        return is_array($v) ? array_values(array_filter($v, 'is_string')) : [];
    }

    private static function chanKhach(User $user): void
    {
        if (KhachXemThu::la($user)) {
            throw new TuChoiAi('khach_khong_gui', 403);
        }
    }
}
