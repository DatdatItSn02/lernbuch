<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Support\QuanTri\DangNhapWebsite;
use Closure;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Chế độ xem thử (= đăng nhập của website đang tắt): app học và API mở không cần đăng nhập. Ai chưa đăng nhập thì
 * được coi là một tài khoản khách dùng chung, chỉ trong request đó: không tạo phiên đăng nhập, không ghi login_events.
 * Tài khoản khách không có mật khẩu, không phải nhân viên: không đăng nhập được, không vào được trang quản trị.
 * Người đã đăng nhập thật (ví dụ nhân viên) vẫn là chính họ. Bật, tắt: trang quản trị "Đăng nhập của website"
 * (App\Support\QuanTri\DangNhapWebsite); chưa ai bấm thì theo XEM_THU.
 *
 * Từ 24/12/2026 khách dùng đủ tính năng (KHACH_DAY_DU, mặc định bật): học, làm đề, tạo bộ thẻ, nộp bài và dùng AI như người
 * có gói cao nhất; mọi khách vẫn chung một tài khoản nên dữ liệu học là của chung. Ba điều vẫn giữ với khách (hỏi la()):
 * phần tài khoản đóng (hồ sơ, cài đặt lưu ở trình duyệt, mua gói, xoá, xuất dữ liệu, hỗ trợ, nhắc học); thống kê và thư
 * không tính khách; giới hạn tần suất theo IP. Ngày sinh và lời đồng ý AI của khách nằm ở cookie của từng trình duyệt
 * (App\Support\TaiKhoan\KhachRieng). Lượt theo ngày của khách không bao giờ là "không giới hạn" (App\Support\QuyenLoi).
 */
class KhachXemThu
{
    public const EMAIL = 'khach-xem-thu@lernbuch.invalid';

    public const TEN = 'Khách xem thử';

    public static function bat(): bool
    {
        return ! DangNhapWebsite::bat();
    }

    /** Có phải tài khoản khách dùng chung không. Dùng cho những gì thuộc về MỘT người (hồ sơ, mua gói, hỗ trợ, thống kê). */
    public static function la(mixed $user): bool
    {
        return $user instanceof User && $user->email === self::EMAIL;
    }

    /** Khách đang được dùng đủ tính năng (config app.khach_day_du, mặc định bật) hay chỉ xem. */
    public static function dayDu(): bool
    {
        return (bool) config('app.khach_day_du', true);
    }

    /**
     * Khách chỉ được xem: không lưu tiến độ, không nộp bài, không tạo nội dung riêng, không AI. Mọi chỗ chặn khách ở phần HỌC
     * hỏi hàm này, không hỏi la(): khách đủ tính năng thì học như tài khoản có gói cao nhất. Chỗ chặn mới mà hỏi nhầm la()
     * thì khách vẫn bị chặn (sai về phía an toàn).
     */
    public static function hanChe(mixed $user): bool
    {
        return self::la($user) && ! self::dayDu();
    }

    /** Tài khoản khách dùng chung đang ở chế độ đủ tính năng. */
    public static function chungDayDu(mixed $user): bool
    {
        return self::la($user) && self::dayDu();
    }

    /** Tài khoản khách dùng chung; chưa có thì tạo (đã xác minh email, đang hoạt động). */
    public static function khach(): User
    {
        $khach = User::query()->where('email', self::EMAIL)->first();

        if ($khach instanceof User) {
            return $khach;
        }

        try {
            $khach = new User;
            $khach->forceFill(['name' => self::TEN, 'email' => self::EMAIL, 'email_verified_at' => now(), 'status' => 'active'])->save();

            // Đọc lại để có giá trị mặc định của database (múi giờ, ngôn ngữ)
            return $khach->refresh();
        } catch (UniqueConstraintViolationException) {
            // Hai request đầu tiên tới cùng lúc: request kia đã tạo
            return User::query()->where('email', self::EMAIL)->firstOrFail();
        }
    }

    public function handle(Request $request, Closure $next): Response
    {
        if (self::bat() && Auth::guard('web')->guest()) {
            $khach = self::khach();

            // Khách bị khoá trong trang quản trị thì coi như chưa đăng nhập (trang đăng nhập đang tắt sẽ đưa về trang chủ)
            if ($khach->status === 'active') {
                Auth::guard('web')->setUser($khach);
            }
        }

        return $next($request);
    }
}
