<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Ai\ChuNhap;
use App\Support\HoTro\LienHe;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Trang Liên hệ của người học: danh sách yêu cầu, gửi yêu cầu mới, xem một yêu cầu, gửi thêm tin. */
class LienHeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(['data' => LienHe::danhSach($this->nguoiDung($request))]);
    }

    public function gui(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'subject' => ChuNhap::luat(200),
            'category' => ['required', 'string', Rule::in(array_keys(LienHe::LOAI))],
            'body' => ChuNhap::luat(2000),
        ]);

        $t = LienHe::gui($user, [
            'subject' => ChuNhap::sach((string) $hopLe['subject']),
            'category' => (string) $hopLe['category'],
            'body' => ChuNhap::sach((string) $hopLe['body']),
        ]);

        return response()->json(['data' => LienHe::chiTiet($t)], 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        return response()->json(['data' => LienHe::chiTiet(LienHe::cua($this->nguoiDung($request), (int) $id))]);
    }

    public function guiThem(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $t = LienHe::cua($user, (int) $id);
        $hopLe = $request->validate(['body' => ChuNhap::luat(2000)]);
        LienHe::guiThem($user, $t, ChuNhap::sach((string) $hopLe['body']));

        return response()->json(['data' => LienHe::chiTiet($t->refresh())], 201);
    }
}
