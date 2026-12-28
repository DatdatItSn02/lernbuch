<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Ai\ChuNhap;
use App\Support\BanDichAnh;
use App\Support\De\LamDe;
use App\Support\Goi\KhoaNoiDung;
use App\Support\KhoaHocChuong;
use App\Support\Noi\BoDeNoi;
use App\Support\Noi\ChamBaiNoi;
use App\Support\Noi\ChamNoiDai;
use App\Support\Noi\DeNoi;
use App\Support\Noi\DocTheo;
use App\Support\Noi\NgheTam;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use stdClass;

/**
 * Bài nói theo đề (G5 tuần 7): thư viện đề, một đề và các lượt của mình, một lượt, nộp ghi âm (Azure) hoặc lời chép của
 * trình duyệt (bản dự phòng). Đề nháp, đã ẩn, đã xoá: 404.
 */
class BaiNoiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json([
            'data' => KhoaNoiDung::choDanhSach($user, 'speak', DeNoi::thuVien(), DeNoi::danhSach($user)),
            // Đức–Anh đợt 6: có câu đọc theo, bộ đề nói thì app hiện lối vào
            'extra' => ['sentences' => DocTheo::coCau(), 'sets' => BoDeNoi::coBo()],
            'meta' => ['current' => KhoaHocChuong::dangHoc($user)],
        ]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => BanDichAnh::cay(DeNoi::chiTiet($user, DeNoi::lay((int) $id)), ['desc'])]);
    }

    public function luot(Request $request, string $id, string $luot): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = DeNoi::lay((int) $id);
        $dong = DeNoi::cacLuot((int) $user->id, (int) $de->id)->where('id', (int) $luot)->first() ?? abort(404);

        return response()->json(['data' => BanDichAnh::cay(ChamBaiNoi::luotNoi($dong), ['desc'])]);
    }

    public function nop(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = self::deKieu((int) $id, 'short');
        // Giới hạn độ dài nằm trong Wav::doc, kiểm trước khi giải mã
        $hopLe = $request->validate(['audio' => ['required', 'string'], ...LamDe::LUAT]);
        $kq = ChamBaiNoi::nop($user, $de, (string) $hopLe['audio']);

        return $this->traVe($request, $user, (int) $de->id, $kq);
    }

    public function nopDuPhong(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = self::deKieu((int) $id, 'short');
        $hopLe = $request->validate(['heard' => ChuNhap::luat(DeNoi::CHEP_TOI_DA), ...LamDe::LUAT]);
        $kq = ChamBaiNoi::nopDuPhong($user, $de, ChuNhap::sach((string) $hopLe['heard']));

        return $this->traVe($request, $user, (int) $de->id, $kq);
    }

    /** Đức–Anh đợt 6: bài nói dài, trình duyệt gửi bản chép lời và số giây (không gửi âm thanh). */
    public function nopDai(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = self::deKieu((int) $id, 'long');
        $hopLe = $request->validate([
            'transcript' => ['required', 'string', 'max:'.ChamNoiDai::CHEP_TOI_DA],
            'seconds' => ['required', 'integer', 'min:1', 'max:'.ChamNoiDai::GIAY_TOI_DA],
            ...LamDe::LUAT,
        ]);
        $kq = ChamNoiDai::nop($user, $de, (string) $hopLe['transcript'], (int) $hopLe['seconds']);

        return $this->traVe($request, $user, (int) $de->id, $kq);
    }

    /**
     * Đề thi thử đợt 26: nhận chữ một đoạn ghi âm ngắn trong lúc người học đang nói (ô "App nghe được"). Không phải lượt chấm:
     * không trừ lượt, không lưu âm thanh hay chữ. Đề ngắn hay dài đều dùng được.
     */
    public function ngheTam(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = DeNoi::lay((int) $id);
        // Giới hạn độ dài nằm trong Wav::doc, kiểm trước khi giải mã
        $hopLe = $request->validate(['audio' => ['required', 'string'], 'seq' => ['required', 'integer', 'between:0,'.NgheTam::THU_TU_TOI_DA]]);

        return response()->json(['data' => NgheTam::nhan($user, $de, (string) $hopLe['audio'], (int) $hopLe['seq'])]);
    }

    /** Đề đúng kiểu (short ghi âm, long chép lời); sai kiểu thì 404. */
    private static function deKieu(int $id, string $kieu): stdClass
    {
        $de = DeNoi::lay($id);

        return $de->kind === $kieu ? $de : abort(404);
    }

    /**
     * Trả lượt vừa chấm; trong đề luyện thì ghi kết quả phần (G5 tuần 8).
     *
     * @param  array{luot: array<string, mixed>, meta: array<string, mixed>}  $kq
     */
    private function traVe(Request $request, User $user, int $deId, array $kq): JsonResponse
    {
        $luot = BanDichAnh::cay($kq['luot'], ['desc']);
        $tong = (int) ($luot['scores']['overall'] ?? 0);
        $thi = LamDe::ghiNeuCo($request, $user, 'speak', $deId, $tong / 100, ['attempt_id' => $luot['id'], 'overall' => $tong]);
        $ra = ['data' => $luot, 'meta' => $kq['meta'], 'quota' => ChamBaiNoi::luot($user)];

        return response()->json($thi !== null ? [...$ra, 'exam' => $thi] : $ra, 201);
    }
}
