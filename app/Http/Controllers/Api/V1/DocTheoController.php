<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\BanDichAnh;
use App\Support\KhoaHocChuong;
use App\Support\Noi\DocTheo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Câu đọc theo (Đức–Anh đợt 6): danh sách nhóm, một nhóm. Chấm đi qua POST /ai/phat-am với sentence_id. */
class DocTheoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => BanDichAnh::cay(DocTheo::danhSach($user), ['topic']), 'meta' => ['current' => KhoaHocChuong::dangHoc($user)]]);
    }

    public function show(Request $request, string $nhom): JsonResponse
    {
        return response()->json(['data' => BanDichAnh::cay(DocTheo::nhom($this->nguoiDung($request), $nhom), ['topic'])]);
    }

    /** Người học tự đánh dấu câu đã đạt (đợt 18e, khi máy không chấm được). */
    public function dat(Request $request, string $id): JsonResponse
    {
        $dat = (bool) $request->validate(['passed' => ['required', 'boolean']])['passed'];

        return response()->json(['data' => ['passed' => DocTheo::tuDanhDau($this->nguoiDung($request), (int) $id, $dat)]]);
    }
}
