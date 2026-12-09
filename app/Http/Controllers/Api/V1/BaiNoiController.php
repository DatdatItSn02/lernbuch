<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Ai\ChuNhap;
use App\Support\De\LamDe;
use App\Support\Goi\KhoaNoiDung;
use App\Support\Noi\ChamBaiNoi;
use App\Support\Noi\DeNoi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Bài nói theo đề (G5 tuần 7): thư viện đề, một đề và các lượt của mình, một lượt, nộp ghi âm (Azure) hoặc lời chép của
 * trình duyệt (bản dự phòng). Đề nháp, đã ẩn, đã xoá: 404.
 */
class BaiNoiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => KhoaNoiDung::choDanhSach($user, 'speak', DeNoi::thuVien(), DeNoi::danhSach($user))]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => DeNoi::chiTiet($user, DeNoi::lay((int) $id))]);
    }

    public function luot(Request $request, string $id, string $luot): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = DeNoi::lay((int) $id);
        $dong = DeNoi::cacLuot((int) $user->id, (int) $de->id)->where('id', (int) $luot)->first() ?? abort(404);

        return response()->json(['data' => ChamBaiNoi::luotNoi($dong)]);
    }

    public function nop(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = DeNoi::lay((int) $id);
        // Giới hạn độ dài nằm trong Wav::doc, kiểm trước khi giải mã
        $hopLe = $request->validate(['audio' => ['required', 'string'], ...LamDe::LUAT]);
        $kq = ChamBaiNoi::nop($user, $de, (string) $hopLe['audio']);

        return $this->traVe($request, $user, (int) $de->id, $kq);
    }

    public function nopDuPhong(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = DeNoi::lay((int) $id);
        $hopLe = $request->validate(['heard' => ChuNhap::luat(DeNoi::CHEP_TOI_DA), ...LamDe::LUAT]);
        $kq = ChamBaiNoi::nopDuPhong($user, $de, ChuNhap::sach((string) $hopLe['heard']));

        return $this->traVe($request, $user, (int) $de->id, $kq);
    }

    /**
     * Trả lượt vừa chấm; trong đề luyện thì ghi kết quả phần (G5 tuần 8).
     *
     * @param  array{luot: array<string, mixed>, meta: array<string, mixed>}  $kq
     */
    private function traVe(Request $request, User $user, int $deId, array $kq): JsonResponse
    {
        $luot = $kq['luot'];
        $tong = (int) ($luot['scores']['overall'] ?? 0);
        $thi = LamDe::ghiNeuCo($request, $user, 'speak', $deId, $tong / 100, ['attempt_id' => $luot['id'], 'overall' => $tong]);
        $ra = ['data' => $luot, 'meta' => $kq['meta'], 'quota' => ChamBaiNoi::luot($user)];

        return response()->json($thi !== null ? [...$ra, 'exam' => $thi] : $ra, 201);
    }
}
