<?php

namespace App\Support\Ai;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\TaiKhoan\KhachRieng;
use Illuminate\Support\Facades\DB;

/**
 * Đồng ý gửi nội dung cho nhà cung cấp AI (bảng consents, kind ai_processing). Đồng ý hay rút đều thêm dòng mới, không sửa
 * dòng cũ. Đang đồng ý khi dòng mới nhất có granted = 1 và đúng phiên bản lời đồng ý hiện tại.
 * Phiên bản gồm cả bậc của Gemini (phienBan(): "2026-12-free" hay "2026-12-paid"): bật hay tắt bậc trả tiền ở Cài đặt AI
 * thì mọi người phải đồng ý lại với lời đồng ý của bậc đó. Đổi nhà cung cấp hoặc đổi lời đồng ý trong app thì tăng PHIEN_BAN.
 * Khách xem thử dùng chung một tài khoản: đang đồng ý hay không đọc từ cookie của trình duyệt (KhachRieng); mỗi lần khách
 * đồng ý hay rút vẫn thêm một dòng consents của tài khoản khách (có IP, lúc) để có dấu vết, nhưng không dùng để mở cổng.
 */
final class DongYAi
{
    public const LOAI = 'ai_processing';

    public const PHIEN_BAN = '2026-12';

    /** Phiên bản lời đồng ý đang dùng, theo bậc của Gemini. @param array<string, mixed>|null $cd kết quả của CaiDatAi::tatCa(); null thì tự đọc */
    public static function phienBan(?array $cd = null): string
    {
        $cd ??= CaiDatAi::tatCa();

        return self::PHIEN_BAN.'-'.(($cd['paid_tier'] ?? false) === true ? 'paid' : 'free');
    }

    /** @param array<string, mixed>|null $cd */
    public static function dangDongY(User $user, ?array $cd = null): bool
    {
        // Khách dùng chung: lời đồng ý là của từng trình duyệt, không đọc từ bảng consents của tài khoản chung
        if (KhachXemThu::la($user)) {
            return KhachRieng::dongY() === self::phienBan($cd);
        }

        $dong = DB::table('consents')->where('user_id', $user->id)->where('kind', self::LOAI)
            ->orderByDesc('created_at')->orderByDesc('id')->first();

        return $dong !== null && (int) $dong->granted === 1 && $dong->document_version === self::phienBan($cd);
    }

    public static function ghi(User $user, bool $dongY): void
    {
        $ip = request()->ip();

        DB::table('consents')->insert([
            'user_id' => $user->id,
            'kind' => self::LOAI,
            'document_version' => self::phienBan(),
            'granted' => $dongY ? 1 : 0,
            'source' => 'app',
            'ip' => $ip !== null ? (@inet_pton($ip) ?: null) : null,
            'created_at' => now()->getTimestamp(),
        ]);
    }
}
