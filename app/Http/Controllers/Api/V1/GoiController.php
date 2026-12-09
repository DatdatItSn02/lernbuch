<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Goi\Goi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Màn Gói của tôi (G4 tuần 2): gói đang dùng, bảng Free và Premium, gói đang bán. */
class GoiController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => Goi::bangSoSanh($this->nguoiDung($request))]);
    }
}
