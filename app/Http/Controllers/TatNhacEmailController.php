<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\Hoc\NhacHoc;
use Illuminate\Http\Request;
use Illuminate\View\View;

/** Tắt nhắc học qua email từ đường dẫn trong thư (có chữ ký, không cần đăng nhập): GET hỏi lại, POST tắt. */
class TatNhacEmailController extends Controller
{
    public function hoi(Request $request, User $user): View
    {
        return view('tai-khoan.tat-nhac-email', ['email' => $user->email, 'xong' => false, 'dich' => $request->fullUrl()]);
    }

    public function tat(Request $request, User $user): View
    {
        NhacHoc::tatEmail($user->id);

        return view('tai-khoan.tat-nhac-email', ['email' => $user->email, 'xong' => true, 'dich' => $request->fullUrl()]);
    }
}
