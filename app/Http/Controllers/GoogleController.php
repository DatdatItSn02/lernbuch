<?php

namespace App\Http\Controllers;

use App\Support\TaiKhoan\DangNhapGoogle;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/** Đăng nhập Google (G3 tuần 8): GET /dang-nhap/google chuyển sang Google, GET /dang-nhap/google/ve nhận mã rồi đổi lấy người. */
class GoogleController extends Controller
{
    public function chuyen(Request $request): RedirectResponse
    {
        abort_unless(DangNhapGoogle::bat(), 404);

        if (Auth::check()) {
            return redirect('/app');
        }

        $state = Str::random(40);
        $request->session()->put('google.state', $state);

        return redirect()->away(DangNhapGoogle::DIA_CHI_XIN.'?'.http_build_query([
            'client_id' => (string) config('services.google.client_id'),
            'redirect_uri' => route('google.ve'),
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'state' => $state,
            'prompt' => 'select_account',
        ]));
    }

    public function ve(Request $request): RedirectResponse
    {
        abort_unless(DangNhapGoogle::bat(), 404);

        $daLuu = $request->session()->pull('google.state');
        $state = $request->query('state');

        if (! is_string($daLuu) || ! is_string($state) || ! hash_equals($daLuu, $state)) {
            return $this->loi('google_loi');
        }

        if ($request->query('error') !== null) {
            return $this->loi('google_huy');
        }

        $ma = $request->query('code');

        if (! is_string($ma) || $ma === '') {
            return $this->loi('google_loi');
        }

        $info = $this->layNguoi($ma);

        if ($info === null) {
            return $this->loi('google_loi');
        }

        $ketQua = DangNhapGoogle::xuLy($info, $request);

        if (is_string($ketQua)) {
            return $this->loi($ketQua);
        }

        $moi = $ketQua->wasRecentlyCreated;
        Auth::login($ketQua, true);
        $request->session()->regenerate();

        // Lộ trình học đợt 1: tài khoản vừa tạo vào thẳng Lộ trình
        return $moi ? redirect('/app/khoa-hoc') : redirect()->intended('/app');
    }

    /** @return array<string, mixed>|null */
    private function layNguoi(string $ma): ?array
    {
        try {
            $token = Http::asForm()->timeout(10)->post(DangNhapGoogle::DIA_CHI_MA, [
                'code' => $ma,
                'client_id' => (string) config('services.google.client_id'),
                'client_secret' => (string) config('services.google.client_secret'),
                'redirect_uri' => route('google.ve'),
                'grant_type' => 'authorization_code',
            ]);

            $access = $token->json('access_token');

            if ($token->status() !== 200 || ! is_string($access) || $access === '') {
                Log::warning('Đăng nhập Google: đổi mã không được', ['status' => $token->status()]);

                return null;
            }

            $nguoi = Http::withToken($access)->timeout(10)->get(DangNhapGoogle::DIA_CHI_NGUOI);
            $info = $nguoi->json();

            if ($nguoi->status() !== 200 || ! is_array($info)) {
                Log::warning('Đăng nhập Google: không đọc được người dùng', ['status' => $nguoi->status()]);

                return null;
            }

            /** @var array<string, mixed> $info */
            return $info;
        } catch (ConnectionException $e) {
            Log::warning('Đăng nhập Google: lỗi mạng', ['loi' => $e->getMessage()]);

            return null;
        }
    }

    private function loi(string $ma): RedirectResponse
    {
        return redirect('/dang-nhap')->withErrors(['email' => __('auth.'.$ma)]);
    }
}
