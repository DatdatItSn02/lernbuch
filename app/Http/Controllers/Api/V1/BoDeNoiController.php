<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Noi\BoDeNoi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Bộ đề nói tự luyện (Đức–Anh đợt 6): danh sách, một bộ, đánh dấu đã luyện một phần. */
class BoDeNoiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(['data' => BoDeNoi::danhSach($this->nguoiDung($request))]);
    }

    public function show(Request $request, string $ma): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => BoDeNoi::chiTiet($user, BoDeNoi::lay($user, $ma))]);
    }

    public function xong(Request $request, string $ma, string $so): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate(['done' => ['required', 'boolean']]);

        return response()->json(['data' => ['done' => BoDeNoi::danhDau($user, BoDeNoi::lay($user, $ma), (int) $so, (bool) $hopLe['done'])]]);
    }
}
