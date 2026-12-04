<?php

namespace App\Http\Controllers;

use App\Jobs\GhiNhip;
use Illuminate\Http\JsonResponse;

/**
 * GET /up/nhip cho giám sát từ ngoài (cổng beta, workflow giam-sat): lịch và hàng đợi còn chạy đều không.
 * Đạt khi có ít nhất 8 nhịp trong 10 phút qua. Không trả gì khác (không lộ số nhịp hay giờ máy chủ).
 */
class NhipController extends Controller
{
    public const PHUT = 10;

    public const TOI_THIEU = 8;

    public function __invoke(): JsonResponse
    {
        $ok = GhiNhip::dem(self::PHUT) >= self::TOI_THIEU;

        return response()->json(['ok' => $ok], $ok ? 200 : 503)->header('Cache-Control', 'no-store');
    }
}
