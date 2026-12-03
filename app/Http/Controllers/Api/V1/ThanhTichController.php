<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Hoc\Chuoi;
use App\Support\Hoc\ThanhTich;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Trang Thành tích (G3 tuần 7): xem xu, chuỗi, huy hiệu; mua một lượt đóng băng chuỗi. */
class ThanhTichController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => ThanhTich::cua($this->nguoiDung($request))]);
    }

    public function muaDongBang(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        Chuoi::mua($user);

        return response()->json(['data' => ThanhTich::cua($user)]);
    }
}
