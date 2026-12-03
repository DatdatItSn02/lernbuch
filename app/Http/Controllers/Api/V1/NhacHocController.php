<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Hoc\NhacHoc;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Nhắc học (G3 tuần 7): giờ nhắc và kênh email, máy nhận web push, câu chữ cho service worker hiện thông báo. */
class NhacHocController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => NhacHoc::cua($this->nguoiDung($request))]);
    }

    public function update(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'time' => ['present', 'nullable', 'string', 'regex:/^([01]\d|2[0-3]):(00|30)$/'],
            'email' => ['required', 'boolean'],
        ]);
        NhacHoc::luu($user, $hopLe['time'] ?? null, (bool) $hopLe['email']);

        return response()->json(['data' => NhacHoc::cua($user)]);
    }

    public function noiDung(Request $request): JsonResponse
    {
        return response()->json(['data' => NhacHoc::noiDung($this->nguoiDung($request))]);
    }

    public function dangKy(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'endpoint' => ['required', 'string', 'max:2000'],
            'keys.p256dh' => ['required', 'string', 'max:255'],
            'keys.auth' => ['required', 'string', 'max:255'],
        ]);
        NhacHoc::dangKy($user, $hopLe['endpoint'], $hopLe['keys']['p256dh'], $hopLe['keys']['auth'], $request->userAgent());

        return response()->json(['data' => NhacHoc::cua($user)], 201);
    }

    public function huyDangKy(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate(['endpoint' => ['required', 'string', 'max:2000']]);
        NhacHoc::huyDangKy($user, $hopLe['endpoint']);

        return response()->json(['data' => NhacHoc::cua($user)]);
    }
}
