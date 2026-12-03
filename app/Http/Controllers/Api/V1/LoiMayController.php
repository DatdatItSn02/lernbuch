<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Loi\SoLoi;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

/** App báo lỗi của nó vào Sổ lỗi (G3 tuần 9): lỗi JavaScript, promise không bắt, lỗi vẽ màn hình. Khách xem thử gửi được. */
class LoiMayController extends Controller
{
    public function gui(Request $request): Response
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'kind' => ['required', 'string', Rule::in(SoLoi::LOAI_MAY)],
            'message' => ['required', 'string', 'max:1000'],
            'stack' => ['sometimes', 'nullable', 'string', 'max:16000'],
            'path' => ['sometimes', 'nullable', 'string', 'max:255', 'regex:/^\/app(\/[^\s?#]*)?$/'],
        ]);

        SoLoi::ghiMayKhach($user, [
            'kind' => (string) $hopLe['kind'],
            'message' => (string) $hopLe['message'],
            'stack' => isset($hopLe['stack']) ? (string) $hopLe['stack'] : null,
            'path' => isset($hopLe['path']) ? (string) $hopLe['path'] : null,
        ], $request->userAgent());

        return response()->noContent();
    }
}
