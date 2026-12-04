<?php

namespace App\Support\TaiKhoan;

use App\Actions\Fortify\CreateNewUser;
use App\Http\Middleware\KhachXemThu;
use App\Models\SocialAccount;
use App\Models\User;
use App\Support\NgonNgu;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

/**
 * Đăng nhập Google (G3 tuần 8): OAuth 2.0 kiểu mã (authorization code), viết tay, không gói ngoài.
 * GoogleController lo chuyển hướng và đổi mã; lớp này quyết định người nào được vào.
 * Trả User khi vào được, hoặc mã lỗi (khoá trong lang/<tiếng>/auth.php).
 */
final class DangNhapGoogle
{
    public const NHA_CUNG_CAP = 'google';

    public const DIA_CHI_XIN = 'https://accounts.google.com/o/oauth2/v2/auth';

    public const DIA_CHI_MA = 'https://oauth2.googleapis.com/token';

    public const DIA_CHI_NGUOI = 'https://openidconnect.googleapis.com/v1/userinfo';

    /** Có đủ mã của Google và đăng nhập của website đang bật (chế độ xem thử thì không có nút). */
    public static function bat(): bool
    {
        return (string) config('services.google.client_id') !== ''
            && (string) config('services.google.client_secret') !== ''
            && ! KhachXemThu::bat();
    }

    /** @param array<string, mixed> $info câu trả lời của địa chỉ userinfo */
    public static function xuLy(array $info, Request $request): User|string
    {
        $sub = is_string($info['sub'] ?? null) ? trim($info['sub']) : '';
        $email = is_string($info['email'] ?? null) ? Str::lower(trim($info['email'])) : '';

        if (($info['email_verified'] ?? null) !== true || $sub === '' || $email === '' || strlen($sub) > 191) {
            return 'google_chua_xac_minh';
        }

        $ketQua = DB::transaction(fn () => self::timHoacTao($sub, $email, $info, $request));

        if (is_string($ketQua)) {
            return $ketQua;
        }

        if ($ketQua->is_staff) {
            return 'google_nhan_vien';
        }

        if ($ketQua->status !== 'active') {
            return $ketQua->status === XoaTaiKhoan::CHO_XOA ? 'cho_xoa' : 'bi_khoa';
        }

        return $ketQua;
    }

    /** @param array<string, mixed> $info */
    private static function timHoacTao(string $sub, string $email, array $info, Request $request): User|string
    {
        $lienKet = SocialAccount::query()->where('provider', self::NHA_CUNG_CAP)->where('provider_user_id', $sub)->first();

        if ($lienKet !== null) {
            $user = User::query()->find($lienKet->user_id);

            if ($user instanceof User) {
                $lienKet->update(['email' => $email]);

                return $user;
            }

            // Người của liên kết không còn (đã xoá hẳn): bỏ liên kết hỏng rồi xử lý như lần đầu
            $lienKet->delete();
        }

        $user = User::query()->where('email', $email)->where('email', '!=', KhachXemThu::EMAIL)->first();

        if ($user instanceof User) {
            if ($user->is_staff) {
                return 'google_nhan_vien';
            }

            self::lienKet($user, $sub, $email);

            if ($user->email_verified_at === null) {
                $user->forceFill(['email_verified_at' => now()])->save();
            }

            return $user;
        }

        $khoa = 'dang-ky:'.$request->ip();

        if (RateLimiter::tooManyAttempts($khoa, CreateNewUser::GIOI_HAN_MOI_GIO)) {
            return 'google_qua_nhieu';
        }

        RateLimiter::hit($khoa, 3600);

        // Trần số tài khoản trong beta (cổng beta): hết chỗ thì không tạo
        $user = TranDangKy::giuCho(function () use ($info, $email, $sub, $request): User {
            $ten = is_string($info['name'] ?? null) ? trim($info['name']) : '';
            $user = new User;
            $user->forceFill([
                'name' => mb_substr($ten !== '' ? $ten : Str::before($email, '@'), 0, 100),
                'email' => $email,
                'password' => null,
                'email_verified_at' => now(),
                'ui_locale' => NgonNgu::chon(App::getLocale()),
            ])->save();
            $user->refresh();

            self::lienKet($user, $sub, $email);
            // Nút Google có câu "Tiếp tục là bạn đồng ý với Điều khoản và Quyền riêng tư"
            DongY::ghi($user, DongY::LOAI, 'web', $request->ip());

            return $user;
        });

        return $user ?? 'beta_du_cho';
    }

    private static function lienKet(User $user, string $sub, string $email): void
    {
        try {
            SocialAccount::query()->create(['user_id' => $user->id, 'provider' => self::NHA_CUNG_CAP, 'provider_user_id' => $sub, 'email' => $email]);
        } catch (UniqueConstraintViolationException) {
            // Hai request cùng lúc: request kia đã tạo dòng liên kết
        }
    }
}
