<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Middleware\KhachXemThu;
use App\Models\SocialAccount;
use App\Models\User;
use App\Models\UserSetting;
use App\Support\Ai\DongYAi;
use App\Support\Ai\TrangThaiAi;
use App\Support\Goi\Goi;
use App\Support\Hoc\Chuoi;
use App\Support\KhoaHoc;
use App\Support\LoiApi;
use App\Support\LoTrinh\LoTrinh;
use App\Support\NgonNgu;
use App\Support\TaiKhoan\DangNhapGoogle;
use App\Support\TaiKhoan\DongY;
use App\Support\TaiKhoan\KhachRieng;
use App\Support\TaiKhoan\XoaTaiKhoan;
use App\Support\TaiKhoan\XuatDuLieu;
use Carbon\CarbonImmutable;
use DateTimeImmutable;
use DateTimeZone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

/** Người đang đăng nhập: hồ sơ, khoá học đang học (mục tiêu, trình độ tự chọn) và cài đặt. */
class ToiController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->duLieu($this->nguoiDung($request))]);
    }

    public function capNhatHoSo(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $khoa = KhoaHoc::hienTai($user);

        $hopLe = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'timezone' => ['sometimes', 'required', 'string', 'timezone:all'],
            'ui_locale' => ['sometimes', 'required', 'string', Rule::in(NgonNgu::giaoDien())],
            'goal' => ['sometimes', 'nullable', 'string', Rule::in(KhoaHoc::MUC_TIEU)],
            'level' => ['sometimes', 'nullable', 'integer', 'between:'.($khoa->level_min ?? 1).','.($khoa->level_max ?? 4)],
            'target_level' => ['sometimes', 'nullable', 'integer', 'between:'.($khoa->level_min ?? 1).','.($khoa->level_max ?? 4)],
        ]);

        $mucTieu = array_intersect_key($hopLe, array_flip(['goal', 'level', 'target_level']));

        if ($mucTieu !== [] && $khoa === null) {
            throw ValidationException::withMessages([array_key_first($mucTieu) => __('api.chua_co_khoa_hoc')]);
        }

        // Khách xem thử dùng chung một tài khoản: không đổi tên, múi giờ, ngôn ngữ của tài khoản đó (tiếng chỉ ghi vào cookie)
        if (! KhachXemThu::la($user)) {
            $user->fill(array_intersect_key($hopLe, array_flip(['name', 'timezone', 'ui_locale'])))->save();
        }

        $tieng = isset($hopLe['ui_locale']) ? (string) $hopLe['ui_locale'] : null;

        if ($tieng !== null) {
            App::setLocale($tieng);
        }

        if ($khoa !== null && $mucTieu !== []) {
            $thayDoi = [];

            if (array_key_exists('goal', $mucTieu)) {
                $thayDoi['goal'] = $mucTieu['goal'];
            }

            if (array_key_exists('level', $mucTieu)) {
                $thayDoi['placement_level'] = $mucTieu['level'];
            }

            if (array_key_exists('target_level', $mucTieu)) {
                $thayDoi['level_goal'] = $mucTieu['target_level'];
            }

            KhoaHoc::luuMucTieu($user, $khoa, $thayDoi);
        }

        $tra = response()->json(['data' => $this->duLieu($user)]);

        return $tieng !== null ? $tra->withCookie(NgonNgu::cookie($tieng)) : $tra;
    }

    /**
     * Khai ngày sinh để dùng AI (chỉ một lần; cần sửa thì nhân viên sửa trong trang quản trị, có nhật ký).
     * Lưu INT: 00:00 UTC của ngày sinh (có thể âm). Không ở tương lai theo ngày của người học, không trước 1900.
     */
    public function ngaySinh(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        if (KhachXemThu::hanChe($user)) {
            return LoiApi::json('ai_chua_mo', 403);
        }

        if (TrangThaiAi::ngaySinh($user) !== null) {
            return LoiApi::json('ngay_sinh_da_khai', 409);
        }

        $homNay = CarbonImmutable::now($user->timezone)->format('Y-m-d');
        $hopLe = $request->validate([
            'birth_date' => ['required', 'string', 'date_format:Y-m-d', 'after_or_equal:1900-01-01', 'before_or_equal:'.$homNay],
        ]);
        $ngaySinh = (new DateTimeImmutable($hopLe['birth_date'].' 00:00:00', new DateTimeZone('UTC')))->getTimestamp();

        // Khách dùng chung: ngày sinh của từng người nằm ở trình duyệt của họ, không ghi vào tài khoản chung
        if (KhachXemThu::la($user)) {
            $cookie = KhachRieng::ghi(['birth' => $ngaySinh]);

            return response()->json(['data' => $this->duLieu($user)])->withCookie($cookie);
        }

        $user->forceFill(['birth_date' => $ngaySinh])->save();

        return response()->json(['data' => $this->duLieu($user)]);
    }

    /** Đồng ý hay rút đồng ý gửi nội dung cho nhà cung cấp AI; phải gửi đúng phiên bản lời đồng ý đang hiện. */
    public function dongYAi(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        if (KhachXemThu::hanChe($user)) {
            return LoiApi::json('ai_chua_mo', 403);
        }
        $hopLe = $request->validate([
            'granted' => ['required', 'boolean'],
            'version' => ['required', 'string', Rule::in([DongYAi::phienBan()])],
        ]);

        // Dòng consents là dấu vết (ai, lúc nào, IP nào); với khách dùng chung, cổng AI đọc lời đồng ý từ cookie của trình duyệt
        DongYAi::ghi($user, (bool) $hopLe['granted']);

        if (KhachXemThu::la($user)) {
            $cookie = KhachRieng::ghi(['consent' => (bool) $hopLe['granted'] ? DongYAi::phienBan() : null]);

            return response()->json(['data' => $this->duLieu($user)])->withCookie($cookie);
        }

        return response()->json(['data' => $this->duLieu($user)]);
    }

    /** Đồng ý Điều khoản và Quyền riêng tư phiên bản hiện tại (dải ở Hôm nay). */
    public function dongYDieuKhoan(Request $request): Response
    {
        $user = $this->nguoiDung($request);

        if (KhachXemThu::la($user)) {
            return LoiApi::json('khach_khong_gui', 403);
        }

        DongY::ghi($user, DongY::LOAI, 'app', $request->ip());

        return response()->noContent();
    }

    /** Tải dữ liệu của tôi: một file JSON (XuatDuLieu). */
    public function taiDuLieu(Request $request): Response
    {
        $user = $this->nguoiDung($request);

        if (KhachXemThu::la($user)) {
            return LoiApi::json('khach_khong_gui', 403);
        }

        return XuatDuLieu::tai($user);
    }

    /** Xin xoá tài khoản: khoá ngay, xoá hẳn sau config('phap_ly.cho_xoa_ngay') ngày; đăng xuất phiên này. */
    public function xoa(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        if (KhachXemThu::la($user)) {
            return LoiApi::json('khach_khong_gui', 403);
        }

        if ($user->is_staff) {
            return LoiApi::json('nhan_vien_khong_xoa', 422);
        }

        $hopLe = $request->validate([
            'email' => ['required', 'string', 'max:191'],
            'password' => [$user->password !== null ? 'required' : 'nullable', 'string', 'max:255'],
        ]);

        if (Str::lower(trim((string) $hopLe['email'])) !== Str::lower($user->email)) {
            throw ValidationException::withMessages(['email' => __('api.xoa_sai_email')]);
        }

        if ($user->password !== null && ! Hash::check((string) $hopLe['password'], (string) $user->password)) {
            throw ValidationException::withMessages(['password' => __('api.xoa_sai_mat_khau')]);
        }

        $han = XoaTaiKhoan::yeuCau($user);

        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['data' => ['due_at' => $han]], 202);
    }

    /** @return array<string, mixed> */
    private function duLieu(User $user): array
    {
        return [
            'id' => $user->public_id,
            'name' => $user->name,
            'email' => $user->email,
            // Tiếng đang dùng của request (khách xem thử theo cookie, người thật theo tài khoản)
            'ui_locale' => App::getLocale(),
            'timezone' => $user->timezone,
            'created_at' => $user->created_at?->getTimestamp(),
            'course' => KhoaHoc::choApi($user, KhoaHoc::hienTai($user)),
            'settings' => UserSetting::cua($user),
            'ai' => TrangThaiAi::choToi($user),
            // Có mật khẩu không (tài khoản chỉ đăng nhập Google thì không): app biết có hỏi mật khẩu khi xoá tài khoản
            'has_password' => $user->password !== null,
            // guest: khách xem thử chỉ được xem (app ẩn mọi nút lưu, nộp, AI). Người thật và khách đủ tính năng thì có chuỗi
            // ngày học cho lửa chuỗi ở thanh trên (giao diện L đợt 27)
            ...(KhachXemThu::hanChe($user) ? ['guest' => true] : ['streak' => Chuoi::dongBo($user)['streak'], 'streak_today' => Chuoi::hocHomNay($user)]),
            // shared: khách đủ tính năng (24/12/2026): học như tài khoản thật, nhưng là tài khoản dùng chung nên app vẫn ẩn
            // phần tài khoản, đăng xuất, mua gói, hỗ trợ, nhắc học
            ...(KhachXemThu::chungDayDu($user) ? ['shared' => true] : []),
            // Chỉ có khi đã liên kết Google (G3 tuần 8)
            ...(SocialAccount::query()->where('user_id', $user->id)->where('provider', DangNhapGoogle::NHA_CUNG_CAP)->exists() ? ['google' => true] : []),
            // Chỉ có khi cần đồng ý Điều khoản và Quyền riêng tư phiên bản hiện tại (G3 tuần 8)
            ...(DongY::canHoi($user) ? ['legal' => ['version' => DongY::phienBan()]] : []),
            // G5 tuần 9: có module lộ trình đã xuất bản thì app hiện mục Lộ trình
            ...(LoTrinh::coModule() ? ['path' => true] : []),
            // Người dùng 31/12: tắt tải nội dung về máy (config app.tai_ve); có khoá này thì app ẩn mọi nút tải
            ...(config('app.tai_ve') ? [] : ['no_downloads' => true]),
            // G4 tuần 1: gói, bậc, hạn và quyền lợi đã gộp
            'plan' => Goi::cua($user),
        ];
    }
}
