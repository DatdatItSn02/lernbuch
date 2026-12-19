<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Goi\Goi;
use App\Support\Hoc\PhienHoc;
use App\Support\KhoaHocChuong;
use App\Support\LuyenTap\BaiTap;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use stdClass;

/** Khoá học theo chương (Đức–Anh đợt 3): danh sách, một chương, một phần, đánh dấu khối đã xong. */
class KhoaHocController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $goi = Goi::khiKhoa($user);

        return response()->json([
            'data' => KhoaHocChuong::danhSach($goi),
            'meta' => [
                'done' => (object) KhoaHocChuong::tienDo($user), 'next' => KhoaHocChuong::hocTiep($user, $goi),
                'level' => KhoaHocChuong::trinhDo($user), 'levels' => KhoaHocChuong::cacCap(),
            ],
        ]);
    }

    public function show(Request $request, string $ma): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $c = $this->chuong($request, $ma);

        return response()->json(['data' => KhoaHocChuong::chuong($c), 'meta' => [
            'done' => KhoaHocChuong::daXong($user, (int) $c->id), ...KhoaHocChuong::viTri($c),
            // Lộ trình học đợt 3: kết quả các bộ của chương theo mã khối
            'sets' => (object) KhoaHocChuong::ketQuaBo($user, (int) $c->id),
        ]]);
    }

    public function phan(Request $request, string $ma, string $phan): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $c = $this->chuong($request, $ma);
        $p = KhoaHocChuong::timPhan($c, $phan) ?? abort(404);

        return response()->json(['data' => KhoaHocChuong::phan($c, $p), 'meta' => [
            'done' => KhoaHocChuong::daXong($user, (int) $c->id),
            'sets' => (object) KhoaHocChuong::ketQuaBo($user, (int) $c->id, (int) $p->id),
        ]]);
    }

    public function xong(Request $request, string $ma, string $phan): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'done' => ['required', 'boolean'],
            'block' => ['sometimes', 'nullable', 'string', 'regex:/^B[0-9]{2}$/'],
        ]);
        $c = $this->chuong($request, $ma);
        $p = KhoaHocChuong::timPhan($c, $phan) ?? abort(404);
        $khoi = $hopLe['block'] ?? null;
        $xong = (bool) $hopLe['done'];

        if ($khoi === null && ! $xong) {
            throw ValidationException::withMessages(['block' => __('validation.required', ['attribute' => 'block'])]);
        }

        return response()->json(['data' => ['done' => KhoaHocChuong::danhDau($user, $c, $p, $khoi, $xong)]]);
    }

    /** Lộ trình học đợt 3b: thẻ từ vựng của bài (chủ đề gắn với phần); phần không có chủ đề thì rỗng. */
    public function the(Request $request, string $ma, string $phan): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $c = $this->chuong($request, $ma);
        $p = KhoaHocChuong::timPhan($c, $phan) ?? abort(404);

        return response()->json(['data' => ['cards' => $p->topic_id !== null ? PhienHoc::theCuaChuDe($user, (int) $p->topic_id) : []]]);
    }

    /** Lộ trình học đợt 1: người học chọn trình độ (cấp có chương); trả trình độ và "Học tiếp" mới. */
    public function trinhDo(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $cac = KhoaHocChuong::cacCap();

        if ($cac === []) {
            abort(404);
        }

        $hopLe = $request->validate(['level' => ['required', 'integer', Rule::in($cac)]]);
        KhoaHocChuong::datTrinhDo($user, (int) $hopLe['level']);

        return response()->json(['data' => ['level' => KhoaHocChuong::trinhDo($user), 'next' => KhoaHocChuong::hocTiep($user, Goi::khiKhoa($user))]]);
    }

    /** Lộ trình học đợt 4: câu trắc nghiệm của một cấp cho bài kiểm tra xếp trình độ (chấm ở máy người học, không ghi gì). */
    public function xepTrinhDo(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $cac = KhoaHocChuong::cacCap();

        if ($cac === []) {
            abort(404);
        }

        $cap = (int) $request->validate(['cap' => ['required', 'integer', Rule::in($cac)]])['cap'];
        $cau = BaiTap::cauTracNghiem(KhoaHocChuong::boTuKiem($cap), max(1, (int) config('lernweb.xep_trinh_do.cau', 8)));
        $can = $cau === [] ? 0 : max(1, (int) ceil(count($cau) * (int) config('lernweb.xep_trinh_do.dat', 75) / 100));

        return response()->json([
            'data' => ['level' => $cap, 'questions' => $cau],
            'meta' => ['need' => $can, 'levels' => $cac, 'locked' => KhoaHocChuong::capKhoa(Goi::khiKhoa($user))],
        ]);
    }

    private function chuong(Request $request, string $ma): stdClass
    {
        $c = KhoaHocChuong::timChuong($ma) ?? abort(404);
        KhoaHocChuong::chan(Goi::khiKhoa($this->nguoiDung($request)), $c);

        return $c;
    }
}
