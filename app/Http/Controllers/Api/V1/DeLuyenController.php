<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\De\DeLuyen;
use App\Support\De\LamDe;
use App\Support\Goi\KhoaNoiDung;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Đề luyện (G5 tuần 8): danh sách đề, một đề và các lượt của mình, bắt đầu hoặc làm tiếp, xem lượt, nộp đề.
 * Đề nháp, đã ẩn, đã xoá, đề không còn phần nào dùng được, lượt của người khác: 404.
 */
class DeLuyenController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => KhoaNoiDung::choDanhSach($user, 'exam', DeLuyen::thuVien(), LamDe::danhSach($user))]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => LamDe::chiTietDe($user, DeLuyen::lay((int) $id))]);
    }

    public function batDau(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $kq = LamDe::batDau($user, DeLuyen::lay((int) $id));

        return response()->json(['data' => LamDe::luot($kq['luot'])], $kq['moi'] ? 201 : 200);
    }

    public function luot(Request $request, string $luot): JsonResponse
    {
        return response()->json(['data' => LamDe::luot(LamDe::layLuot($this->nguoiDung($request), (int) $luot))]);
    }

    public function nop(Request $request, string $luot): JsonResponse
    {
        return response()->json(['data' => LamDe::luot(LamDe::chot(LamDe::layLuot($this->nguoiDung($request), (int) $luot)))]);
    }
}
