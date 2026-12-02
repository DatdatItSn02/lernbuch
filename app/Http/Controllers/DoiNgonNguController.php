<?php

namespace App\Http\Controllers;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\NgonNgu;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/** Nút đổi tiếng ở trang chủ và các trang tài khoản (POST /ngon-ngu): ghi cookie; người đã đăng nhập thật thì lưu vào tài khoản. */
class DoiNgonNguController extends Controller
{
    public function __invoke(Request $request): RedirectResponse
    {
        $ma = $request->input('ma');
        abort_unless(NgonNgu::hopLe($ma), 422);
        $ma = (string) $ma;

        $user = $request->user();

        if ($user instanceof User && ! KhachXemThu::la($user) && $user->ui_locale !== $ma) {
            $user->forceFill(['ui_locale' => $ma])->save();
        }

        return back()->withCookie(NgonNgu::cookie($ma));
    }
}
