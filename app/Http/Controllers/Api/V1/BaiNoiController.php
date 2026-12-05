<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Ai\ChuNhap;
use App\Support\Noi\ChamBaiNoi;
use App\Support\Noi\DeNoi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Bài nói theo đề (G5 tuần 7): thư viện đề, một đề và các lượt của mình, một lượt, nộp ghi âm (Azure) hoặc lời chép của
 * trình duyệt (bản dự phòng). Đề nháp, đã ẩn, đã xoá: 404.
 */
class BaiNoiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(['data' => DeNoi::danhSach($this->nguoiDung($request))]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => DeNoi::chiTiet($user, DeNoi::lay((int) $id))]);
    }

    public function luot(Request $request, string $id, string $luot): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = DeNoi::lay((int) $id);
        $dong = DeNoi::cacLuot((int) $user->id, (int) $de->id)->where('id', (int) $luot)->first() ?? abort(404);

        return response()->json(['data' => ChamBaiNoi::luotNoi($dong)]);
    }

    public function nop(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = DeNoi::lay((int) $id);
        // Giới hạn độ dài nằm trong Wav::doc, kiểm trước khi giải mã
        $hopLe = $request->validate(['audio' => ['required', 'string']]);
        $kq = ChamBaiNoi::nop($user, $de, (string) $hopLe['audio']);

        return response()->json(['data' => $kq['luot'], 'meta' => $kq['meta'], 'quota' => ChamBaiNoi::luot($user)], 201);
    }

    public function nopDuPhong(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = DeNoi::lay((int) $id);
        $hopLe = $request->validate(['heard' => ChuNhap::luat(DeNoi::CHEP_TOI_DA)]);
        $kq = ChamBaiNoi::nopDuPhong($user, $de, ChuNhap::sach((string) $hopLe['heard']));

        return response()->json(['data' => $kq['luot'], 'meta' => $kq['meta'], 'quota' => ChamBaiNoi::luot($user)], 201);
    }
}
