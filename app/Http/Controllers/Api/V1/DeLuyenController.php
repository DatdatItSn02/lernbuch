<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\De\DeLuyen;
use App\Support\De\LamDe;
use App\Support\Doc\BaiDoc;
use App\Support\Goi\KhoaNoiDung;
use App\Support\KhoaHocChuong;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Đề luyện (G5 tuần 8): danh sách đề, một đề và các lượt của mình, bắt đầu hoặc làm tiếp, xem lượt, tự chấm một phần, nộp đề.
 * Đề nháp, đã ẩn, đã xoá, đề không còn phần nào dùng được, lượt của người khác: 404.
 */
class DeLuyenController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json([
            'data' => KhoaNoiDung::choDanhSach($user, 'exam', DeLuyen::thuVien(), LamDe::danhSach($user)),
            'meta' => ['current' => KhoaHocChuong::dangHoc($user)],
        ]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => LamDe::chiTietDe($user, DeLuyen::lay((int) $id))]);
    }

    public function batDau(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $kq = LamDe::batDau($user, DeLuyen::lay((int) $id), $request->boolean('fresh'));

        return response()->json(['data' => LamDe::luot($kq['luot'])], $kq['moi'] ? 201 : 200);
    }

    public function luot(Request $request, string $luot): JsonResponse
    {
        return response()->json(['data' => LamDe::luot(LamDe::layLuot($this->nguoiDung($request), (int) $luot))]);
    }

    /** Đợt 21: tự chấm một phần Viết tự do hay Nói theo bài mẫu. */
    public function tuCham(Request $request, string $luot, string $phan): JsonResponse
    {
        $d = $request->validate(['done' => ['required', 'array', 'list', 'max:20'], 'done.*' => ['required', 'boolean'], 'language' => ['required', 'integer', 'between:0,2']]);

        return response()->json(['data' => LamDe::tuCham($this->nguoiDung($request), (int) $luot, (int) $phan, array_map('boolval', $d['done']), (int) $d['language'])]);
    }

    /**
     * Chế độ thi (đợt 26): nộp các phần của một phần thi trong một lượt gọi; final thì chốt lượt. Lần nộp cuối có thể không còn
     * phần nào để gửi (mọi phần Viết, Nói đã được AI chấm), nên parts chỉ bắt buộc có phần tử khi chưa phải lần cuối.
     */
    public function nopBai(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $de = DeLuyen::lay((int) $id);
        $d = $request->validate([
            'attempt' => ['required', 'integer', 'min:1'],
            'final' => ['required', 'boolean'],
            'parts' => [$request->boolean('final') ? 'present' : 'required', 'array', 'list', 'max:'.DeLuyen::PHAN_TOI_DA],
            'parts.*' => ['required', 'array'],
            'parts.*.part' => ['required', 'integer', 'min:1', 'distinct'],
            'parts.*.answers' => ['sometimes', 'array', 'max:'.BaiDoc::TRA_LOI_TOI_DA],
            'parts.*.fields' => ['sometimes', 'array', 'max:20'],
            'parts.*.fields.*' => ['nullable', 'string', 'max:200'],
            'parts.*.items' => ['sometimes', 'array', 'list', 'max:20'],
            'parts.*.items.*.id' => ['required', 'string', 'max:20'],
            'parts.*.items.*.answer' => ['nullable', 'string', 'max:400'],
            'parts.*.items.*.checks' => ['sometimes', 'array', 'max:5'],
            'parts.*.items.*.checks.*' => ['string', 'max:20'],
            'parts.*.self' => ['sometimes', 'array'],
            'parts.*.self.done' => ['required_with:parts.*.self', 'array', 'list', 'max:20'],
            'parts.*.self.done.*' => ['required', 'boolean'],
            'parts.*.self.language' => ['required_with:parts.*.self', 'integer', 'between:0,2'],
        ]);

        return response()->json(['data' => LamDe::nopBai($user, $de, [
            'attempt' => (int) $d['attempt'], 'final' => $request->boolean('final'), 'parts' => array_values((array) $request->input('parts', [])),
        ])]);
    }

    public function nop(Request $request, string $luot): JsonResponse
    {
        return response()->json(['data' => LamDe::luot(LamDe::chot(LamDe::layLuot($this->nguoiDung($request), (int) $luot)))]);
    }
}
