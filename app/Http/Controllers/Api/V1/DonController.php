<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\ThanhToan\DonHang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/** Đơn mua gói (G4 tuần 3): tạo đơn, xem đơn của mình, ảnh mã QR chuyển khoản. */
class DonController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['plan' => ['required', 'string', 'max:40'], 'coupon' => ['nullable', 'string', 'max:40']]);
        [$don, $moi] = DonHang::tao($this->nguoiDung($request), $data['plan'], $data['coupon'] ?? null);

        return response()->json(['data' => DonHang::choApi($don)], $moi ? 201 : 200);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $don = DonHang::cua($this->nguoiDung($request), $id) ?? abort(404);

        return response()->json(['data' => DonHang::choApi($don)]);
    }

    public function qr(Request $request, string $id): Response
    {
        $don = DonHang::cua($this->nguoiDung($request), $id) ?? abort(404);
        $svg = DonHang::qr($don) ?? abort(404);

        return response($svg, 200, ['Content-Type' => 'image/svg+xml', 'Cache-Control' => 'private, max-age=300']);
    }
}
