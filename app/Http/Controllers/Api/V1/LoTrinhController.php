<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\KhoaHoc;
use App\Support\KhoaHocChuong;
use App\Support\LoTrinh\LoTrinh;
use App\Support\Nghe\BaiNghe;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Lộ trình học (G5 tuần 9): bản đồ của nhánh đang dùng, một module và các mục, đổi nhánh.
 * Module nháp, đã ẩn, đã xoá, không còn mục nào hiện được: 404.
 */
class LoTrinhController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // Đức–Anh đợt 3: meta.chapters để màn Lộ trình hiện link sang Khoá học
        return response()->json(['data' => LoTrinh::choApi($this->nguoiDung($request)), 'meta' => ['chapters' => KhoaHocChuong::coChuong()]]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        return response()->json(['data' => LoTrinh::module($this->nguoiDung($request), (int) $id)]);
    }

    public function doiNhanh(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate(['track' => ['required', 'string', Rule::in(array_keys(LoTrinh::NHANH))]]);
        BaiNghe::chanKhach($user);
        $khoa = KhoaHoc::hienTai($user) ?? throw ValidationException::withMessages(['track' => __('api.chua_co_khoa_hoc')]);
        KhoaHoc::luuMucTieu($user, $khoa, ['track' => (string) $hopLe['track']]);

        return response()->json(['data' => LoTrinh::choApi($user)]);
    }
}
