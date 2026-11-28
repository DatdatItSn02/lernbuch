<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\HoTro\BaoLoi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Báo lỗi nội dung từ app học. */
class BaoLoiController extends Controller
{
    public function gui(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'target_type' => ['required', 'string', Rule::in(array_keys(BaoLoi::LOAI))],
            'target_id' => ['required', 'integer', 'min:1'],
            'reason' => ['required', 'string', Rule::in(array_keys(BaoLoi::LY_DO))],
            'message' => ['nullable', 'string', 'max:1000', 'required_if:reason,other'],
        ]);

        $r = BaoLoi::gui($user, [
            'target_type' => (string) $hopLe['target_type'],
            'target_id' => (int) $hopLe['target_id'],
            'reason' => (string) $hopLe['reason'],
            'message' => isset($hopLe['message']) ? trim((string) $hopLe['message']) : null,
        ]);

        return response()->json(['data' => ['id' => $r->id]], 201);
    }
}
