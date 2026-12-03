<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\TaiKhoan\XoaTaiKhoan;
use Illuminate\Http\Request;
use Illuminate\View\View;

/** Giữ tài khoản đang chờ xoá, từ đường dẫn có chữ ký trong thư (không cần đăng nhập): GET hỏi lại, POST huỷ yêu cầu xoá. */
class HuyXoaController extends Controller
{
    public function hoi(Request $request, User $user): View
    {
        return view('tai-khoan.huy-xoa', ['email' => $user->email, 'trangThai' => XoaTaiKhoan::dangCho($user) ? 'hoi' : 'khong_con', 'dich' => $request->fullUrl()]);
    }

    public function huy(Request $request, User $user): View
    {
        return view('tai-khoan.huy-xoa', ['email' => $user->email, 'trangThai' => XoaTaiKhoan::huy($user) ? 'xong' : 'khong_con', 'dich' => $request->fullUrl()]);
    }
}
