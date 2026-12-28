<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Ai\ChuNhap;
use App\Support\BanDichAnh;
use App\Support\De\LamDe;
use App\Support\Goi\KhoaNoiDung;
use App\Support\KhoaHocChuong;
use App\Support\Viet\ChamBaiViet;
use App\Support\Viet\DeViet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Bài viết theo đề (G5 tuần 6): thư viện đề, một đề và các lần nộp của mình, một bài nộp, nộp cho AI chấm.
 * Đề nháp, đã ẩn, đã xoá: 404.
 */
class BaiVietController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json([
            'data' => KhoaNoiDung::choDanhSach($user, 'write', DeViet::thuVien(), DeViet::danhSach($user)),
            'meta' => ['current' => KhoaHocChuong::dangHoc($user)],
        ]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => BanDichAnh::cay(DeViet::chiTiet($user, DeViet::lay((int) $id)), ['desc'])]);
    }

    public function bai(Request $request, string $id, string $bai): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = DeViet::lay((int) $id);
        $dong = DB::table('writing_submissions')->where('id', (int) $bai)->where('user_id', $user->id)
            ->where('task_id', $de->id)->where('kind', 'exam_writing')->first() ?? abort(404);

        return response()->json(['data' => BanDichAnh::cay(ChamBaiViet::baiNop($dong), ['desc'])]);
    }

    public function nop(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = DeViet::lay((int) $id);
        // Đức–Anh đợt 5: thân gửi lên theo kiểu đề
        $kq = match ((string) $de->kind) {
            'form' => ChamBaiViet::nop($user, $de, $request->validate([
                'fields' => ['required', 'array', 'max:20'], 'fields.*' => ['nullable', 'string', 'max:200'], ...LamDe::LUAT,
            ])),
            'rewrite' => ChamBaiViet::nop($user, $de, $request->validate([
                'items' => ['required', 'array', 'list', 'max:20'], 'items.*.id' => ['required', 'string', 'max:20'],
                'items.*.answer' => ['required', 'string', 'max:400'], 'items.*.checks' => ['sometimes', 'array', 'max:5'],
                'items.*.checks.*' => ['string', 'max:20'], ...LamDe::LUAT,
            ])),
            default => ChamBaiViet::nop($user, $de, ['text' => ChuNhap::sach((string) $request->validate(['text' => ChuNhap::luat(DeViet::BAI_TOI_DA), ...LamDe::LUAT])['text'])]),
        };
        $bai = BanDichAnh::cay($kq['bai'], ['desc']);
        $thi = LamDe::ghiNeuCo($request, $user, 'write', (int) $de->id, $bai['score'] / max(1, $bai['max']),
            ['submission_id' => $bai['id'], 'score' => $bai['score'], 'max' => $bai['max']]);
        $ra = ['data' => $bai, 'meta' => $kq['meta'], 'quota' => ChamBaiViet::luot($user)];

        return response()->json($thi !== null ? [...$ra, 'exam' => $thi] : $ra, 201);
    }
}
