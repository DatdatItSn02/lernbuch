<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Goi\Goi;
use App\Support\ThanhToan\DonHang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Màn Gói của tôi (G4 tuần 2): gói đang dùng, bảng Free và Premium, gói đang bán. */
class GoiController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $u = $this->nguoiDung($request);

        // G4 tuần 3: nút Mua và đơn đang chờ
        return response()->json(['data' => [...Goi::bangSoSanh($u), 'can_buy' => DonHang::choMua($u), 'pending_order' => DonHang::dangCho($u)]]);
    }
}
