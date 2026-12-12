<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Hoc\LapLich;
use App\Support\Hoc\TienDoChang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Trang Tiến độ ở giao diện L (đợt 5c): tóm tắt trong ngày và từng chặng leo núi (mức thẻ). */
class TienDoController extends Controller
{
    public function tongQuan(Request $request): JsonResponse
    {
        return response()->json(['data' => ['moved_up_today' => TienDoChang::lenHomNay($this->nguoiDung($request))]]);
    }

    public function chang(Request $request, int $muc): JsonResponse
    {
        abort_if($muc < 0 || $muc > LapLich::MUC_TOI_DA, 404);

        return response()->json(['data' => TienDoChang::chang($this->nguoiDung($request), $muc)]);
    }
}
