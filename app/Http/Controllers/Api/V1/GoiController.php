<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Goi\Goi;
use App\Support\ThanhToan\DonHang;
use App\Support\ThanhToan\DungThu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Màn Gói của tôi (G4 tuần 2): gói đang dùng, bảng Free và Premium, gói đang bán. */
class GoiController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $u = $this->nguoiDung($request);

        // G4 tuần 3: nút Mua và đơn đang chờ
        $thu = DungThu::duoc($u) ? DungThu::goi() : null;

        return response()->json(['data' => [
            ...Goi::bangSoSanh($u), 'can_buy' => DonHang::choMua($u), 'pending_order' => DonHang::dangCho($u),
            // G4 tuần 4: dùng thử, đơn của tôi
            'trial' => $thu !== null ? ['days' => (int) $thu->trial_days, 'plan_name' => (string) $thu->name] : null,
            'orders' => DonHang::cuaToi($u),
            // Giao diện L, đợt 17a: ô tin cậy ở màn Gói
            'refund_days' => (int) config('thanh-toan.hoan_ngay'),
        ]]);
    }

    /** G4 tuần 4: bắt đầu dùng thử Premium. */
    public function dungThu(Request $request): JsonResponse
    {
        $s = DungThu::batDau($this->nguoiDung($request));

        return response()->json(['data' => ['ends_at' => $s->ends_at]], 201);
    }
}
