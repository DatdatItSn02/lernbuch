<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\BanDichAnh;
use App\Support\KhoaHocChuong;
use App\Support\Noi\BoDeNoi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Bộ đề nói tự luyện (Đức–Anh đợt 6): danh sách, một bộ, đánh dấu đã luyện một phần. */
class BoDeNoiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => BoDeNoi::danhSach($user), 'meta' => ['current' => KhoaHocChuong::dangHoc($user)]]);
    }

    public function show(Request $request, string $ma): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => BanDichAnh::cay(BoDeNoi::chiTiet($user, BoDeNoi::lay($user, $ma)), ['guide', 'pass_rule', 'desc'])]);
    }

    public function xong(Request $request, string $ma, string $so): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate(['done' => ['required', 'boolean']]);

        return response()->json(['data' => ['done' => BoDeNoi::danhDau($user, BoDeNoi::lay($user, $ma), (int) $so, (bool) $hopLe['done'])]]);
    }

    /** Đức–Anh đợt 8: tự chấm một nhóm theo bảng điểm kỳ thi (part 0 là nhóm "cả bài"). */
    public function tuCham(Request $request, string $ma): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'part' => ['required', 'integer', 'min:0', 'max:9'],
            'ratings' => ['required', 'array', 'max:12'],
            'ratings.*' => ['required', 'integer', 'min:0', 'max:4'],
        ]);

        return response()->json(['data' => BoDeNoi::tuCham($user, BoDeNoi::lay($user, $ma), (int) $hopLe['part'], $hopLe['ratings'])]);
    }
}
