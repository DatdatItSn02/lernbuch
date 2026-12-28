<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\BanDichAnh;
use App\Support\De\LamDe;
use App\Support\Doc\BaiDoc;
use App\Support\Goi\KhoaNoiDung;
use App\Support\KhoaHocChuong;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Bài đọc (G5 tuần 5): thư viện, một bài, đánh dấu đã đọc, nộp câu hỏi đọc hiểu. Bài nháp, đã ẩn, đã xoá: 404.
 */
class BaiDocController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json([
            // Bài thuộc gói Premium: không đưa đoạn mở đầu
            'data' => array_map(fn (array $b) => isset($b['locked']) ? [...$b, 'teaser' => ''] : $b,
                KhoaNoiDung::choDanhSach($user, 'read', BaiDoc::thuVien(), BaiDoc::danhSach($user))),
            'meta' => ['current' => KhoaHocChuong::dangHoc($user)],
        ]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => BanDichAnh::cay(BaiDoc::chiTiet($user, BaiDoc::lay((int) $id)), ['objective'])]);
    }

    public function daDoc(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $bai = BaiDoc::lay((int) $id);
        $doc = (bool) $request->validate(['read' => ['required', 'boolean']])['read'];

        return response()->json(['data' => ['read' => BaiDoc::datDaDoc($user, (int) $bai->id, $doc)]]);
    }

    /** Chấm một câu lúc làm từng câu (giao diện L đợt 18c); không ghi gì, điểm lưu ở traLoi. */
    public function kiemCau(Request $request, string $id): JsonResponse
    {
        $bai = BaiDoc::lay((int) $id);

        return response()->json(['data' => BanDichAnh::cay(BaiDoc::kiemCau(BaiDoc::cauDeCham((int) $bai->id), $request->all()), ['note'])]);
    }

    public function traLoi(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $bai = BaiDoc::lay((int) $id);
        $request->validate(['answers' => ['required', 'array', 'max:'.BaiDoc::TRA_LOI_TOI_DA], ...LamDe::LUAT]);
        $kq = BanDichAnh::cay(BaiDoc::cham($user, (int) $bai->id, $request->input('answers')), ['note']);
        $de = LamDe::ghiNeuCo($request, $user, 'read', (int) $bai->id, $kq['correct'] / max(1, $kq['total']),
            ['correct' => $kq['correct'], 'total' => $kq['total']]);

        return response()->json(['data' => $de !== null ? [...$kq, 'exam' => $de] : $kq]);
    }
}
