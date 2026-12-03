<?php

namespace App\Support\TaiKhoan;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Đồng ý với Điều khoản và Quyền riêng tư (G3 tuần 8). Mỗi lần đồng ý ghi một dòng consents kèm phiên bản
 * config('phap_ly.phien_ban'); đổi phiên bản thì người học được hỏi lại (khoá legal của GET /toi).
 */
final class DongY
{
    /** Hai loại cần cho mọi tài khoản người học. */
    public const LOAI = ['terms', 'privacy'];

    public static function phienBan(): string
    {
        return (string) config('phap_ly.phien_ban');
    }

    /** @param list<string> $loai */
    public static function ghi(User $user, array $loai = self::LOAI, string $nguon = 'web', ?string $ip = null): void
    {
        $bay = now()->getTimestamp();
        $ipNhiPhan = $ip !== null ? (@inet_pton($ip) ?: null) : null;

        DB::table('consents')->insert(array_map(fn (string $kind) => [
            'user_id' => $user->id,
            'kind' => $kind,
            'document_version' => self::phienBan(),
            'granted' => 1,
            'source' => $nguon,
            'ip' => $ipNhiPhan,
            'created_at' => $bay,
        ], array_values($loai)));
    }

    /** Đã đồng ý đủ hai loại ở phiên bản hiện tại (dòng mới nhất của mỗi loại là đồng ý). */
    public static function daDongY(User $user): bool
    {
        foreach (self::LOAI as $kind) {
            $dong = DB::table('consents')->where('user_id', $user->id)->where('kind', $kind)
                ->where('document_version', self::phienBan())->orderByDesc('created_at')->orderByDesc('id')->value('granted');

            if ((int) $dong !== 1) {
                return false;
            }
        }

        return true;
    }

    public static function canHoi(User $user): bool
    {
        return (bool) config('phap_ly.hoi') && ! KhachXemThu::la($user) && ! $user->is_staff && ! self::daDongY($user);
    }
}
