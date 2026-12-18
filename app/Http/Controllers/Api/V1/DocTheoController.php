<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Noi\DocTheo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Câu đọc theo (Đức–Anh đợt 6): danh sách nhóm, một nhóm. Chấm đi qua POST /ai/phat-am với sentence_id. */
class DocTheoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(['data' => DocTheo::danhSach($this->nguoiDung($request))]);
    }

    public function show(Request $request, string $nhom): JsonResponse
    {
        return response()->json(['data' => DocTheo::nhom($this->nguoiDung($request), $nhom)]);
    }
}
