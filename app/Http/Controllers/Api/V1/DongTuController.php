<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\KhoaHocChuong;
use App\Support\LuyenTap\DongTu;
use App\Support\NoiDung;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Bảng động từ (tìm, lọc cấp, động từ tách; mỗi trang 80 động từ) và câu luyện chia động từ. Giao diện L đợt 27i: cap=dang-hoc là
 * trình độ đang học theo lộ trình, máy chủ chọn; bảng động từ trả cấp đó ở meta.open và số động từ của từng cấp ở meta.levels.
 */
class DongTuController extends Controller
{
    private const DANG_HOC = 'dang-hoc';

    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'q' => ['sometimes', 'nullable', 'string', 'max:100'],
            'cap' => ['sometimes', 'nullable', 'string', 'max:20'],
            'tach' => ['sometimes', 'boolean'],
            'trang' => ['sometimes', 'integer', 'min:1', 'max:1000'],
        ]);
        $trang = (int) ($hopLe['trang'] ?? 1);
        $dangHoc = KhoaHocChuong::dangHoc($user);
        $theoCap = DongTu::soTheoCap();
        $mo = DongTu::capMoSan($theoCap, $dangHoc['level'] ?? null);
        $kq = DongTu::danhSach((string) ($hopLe['q'] ?? ''), $this->docCap($hopLe['cap'] ?? null, $mo), (bool) ($hopLe['tach'] ?? false), $trang);

        return response()->json([
            'data' => $kq['verbs'],
            'meta' => [
                'page' => $trang, 'per_page' => DongTu::MOI_TRANG, 'total' => $kq['total'], 'pages' => (int) ceil($kq['total'] / DongTu::MOI_TRANG),
                'open' => $mo, 'current' => $dangHoc,
                'levels' => array_map(fn (int $cap, int $so) => ['level' => $cap, 'total' => $so], array_keys($theoCap), $theoCap),
            ],
        ]);
    }

    public function luyen(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'cap' => ['sometimes', 'nullable', 'string', 'max:20'],
            'tach' => ['sometimes', 'boolean'],
            'n' => ['sometimes', 'integer', 'min:1', 'max:1000'],
        ]);
        $cap = $this->docCap($hopLe['cap'] ?? null, ($hopLe['cap'] ?? null) === self::DANG_HOC ? $this->capMo($user) : null);

        return response()->json(['data' => DongTu::luyen($cap, (bool) ($hopLe['tach'] ?? false), (int) ($hopLe['n'] ?? 12))]);
    }

    private function capMo(User $user): ?int
    {
        return DongTu::capMoSan(DongTu::soTheoCap(), KhoaHocChuong::dangHoc($user)['level'] ?? null);
    }

    /**
     * "1,2" là các cấp đó; "dang-hoc" là cấp mở sẵn (không có cấp nào đủ động từ thì mọi cấp).
     *
     * @return list<int>
     */
    private function docCap(?string $chu, ?int $mo): array
    {
        return $chu === self::DANG_HOC ? ($mo === null ? [] : [$mo]) : NoiDung::docCap($chu);
    }
}
