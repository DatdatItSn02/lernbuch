<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Goi\Goi;
use App\Support\Goi\KhoaNoiDung;
use App\Support\GoiYBaiHoc;
use App\Support\KhoaHocChuong;
use App\Support\LuyenTap\BaiTap;
use App\Support\LuyenTap\DienCau;
use App\Support\LuyenTap\VietCau;
use App\Support\NoiDung;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Bài tập: các bộ bài kèm tiến độ, phiên làm bài, ghi kết quả; Điền câu (câu có chỗ trống của thẻ Từ vựng). */
class BaiTapController extends Controller
{
    /** Slug bộ bài (từ khoá Lernbuch, ":" thành "-"), vd dx-g1-1A, pr-1.2. */
    private const MAU_SLUG = '/^[A-Za-z0-9.\-]{1,160}$/';

    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $ds = BaiTap::danhSach($user);
        $ds['sets'] = KhoaNoiDung::choDanhSach($user, 'exercise', BaiTap::cacBo(), $ds['sets'], 'slug');

        return response()->json(['data' => $ds, 'meta' => ['current' => KhoaHocChuong::dangHoc($user)]]);
    }

    /** Sổ tay câu sai (G3 tuần 5). */
    public function cauSai(Request $request): JsonResponse
    {
        $hopLe = $request->validate(['trang' => ['sometimes', 'integer', 'min:1', 'max:100000']]);

        return response()->json(BaiTap::cauSai($this->nguoiDung($request), (int) ($hopLe['trang'] ?? 1)));
    }

    /** Bấm "Đã hiểu" một câu trong sổ tay câu sai, hoặc hoàn tác. */
    public function daHieu(Request $request, string $id): JsonResponse
    {
        $hopLe = $request->validate(['dismissed' => ['required', 'boolean']]);

        return response()->json(['data' => ['dismissed' => BaiTap::daHieu($this->nguoiDung($request), (int) $id, (bool) $hopLe['dismissed'])]]);
    }

    /** Cả một bộ bài để app giữ trên máy, làm khi mất mạng (G3 tuần 9). */
    public function tai(Request $request, string $slug): JsonResponse
    {
        $user = $this->nguoiDung($request);
        KhoaNoiDung::canTaiVe();
        $goi = Goi::khiKhoa($user);

        if ($goi !== null) {
            KhoaNoiDung::canOffline($goi);
            self::chanBo($goi, [$slug]);
        }

        $cau = BaiTap::taiBo($slug);
        abort_if($cau === null, 404);

        return response()->json(['data' => $cau]);
    }

    public function phien(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'bo' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'cap' => ['sometimes', 'nullable', 'string', 'max:20'],
            'on' => ['sometimes', 'boolean'],
            'n' => ['sometimes', 'integer', 'min:1', 'max:1000'],
            'thu_tu' => ['sometimes', 'boolean'],
            // Đức–Anh đợt 3: bỏ qua bấy nhiêu câu đầu khi làm theo thứ tự (bộ dài hơn 60 câu)
            'tu' => ['sometimes', 'integer', 'min:0', 'max:1000'],
        ]);
        $bo = array_values(array_unique(array_filter(array_map('trim', explode(',', (string) ($hopLe['bo'] ?? ''))), fn (string $s) => $s !== '')));

        foreach ($bo as $s) {
            if (preg_match(self::MAU_SLUG, $s) !== 1) {
                throw ValidationException::withMessages(['bo' => __('validation.regex', ['attribute' => 'bo'])]);
            }
        }

        $goi = Goi::khiKhoa($user);

        if ($goi !== null) {
            self::chanBo($goi, $bo);
        }

        $cau = BaiTap::phien($user, $bo, NoiDung::docCap($hopLe['cap'] ?? null), (bool) ($hopLe['on'] ?? false), (int) ($hopLe['n'] ?? 15),
            (bool) ($hopLe['thu_tu'] ?? false), $goi, (int) ($hopLe['tu'] ?? 0));

        return response()->json(['data' => $cau]);
    }

    /**
     * G4 tuần 1: bộ nêu tên mà khoá theo gói thì 403 can_goi; bộ không có thật để code cũ xử lý.
     *
     * @param  array<string, mixed>  $goi
     * @param  list<string>  $slug
     */
    private static function chanBo(array $goi, array $slug): void
    {
        if ($slug === []) {
            return;
        }

        foreach (BaiTap::cacBo()->whereIn('exercise_sets.slug', $slug)->get(['exercise_sets.id', 'exercise_sets.access_tier', 'exercise_sets.level']) as $b) {
            KhoaNoiDung::chan($goi, 'exercise', $b);
        }
    }

    public function ketQua(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            // ULID: 26 chữ Crockford base32 viết hoa
            'uid' => ['required', 'string', 'regex:/^[0-9A-HJKMNP-TV-Z]{26}$/'],
            'mode' => ['required', 'string', Rule::in(BaiTap::LOAI)],
            'grading' => ['sometimes', 'string', Rule::in(BaiTap::CACH_CHAM)],
            'set' => ['sometimes', 'nullable', 'string', 'regex:'.self::MAU_SLUG],
            'started_at_ms' => ['required', 'integer', 'min:1000000000000', 'max:99999999999999'],
            'finished_at_ms' => ['required', 'integer', 'min:1000000000000', 'max:99999999999999'],
            'items' => ['required', 'array', 'min:1', 'max:'.BaiTap::CAU_TOI_DA],
            'items.*' => ['required', 'array'],
            'items.*.id' => ['required_unless:mode,conjugate', 'integer', 'min:1'],
            'items.*.sig' => ['required_if:mode,conjugate', 'string', 'max:200'],
            'items.*.answer' => ['present', 'nullable', 'string', 'max:500'],
            // Đức–Anh đợt 2: người học tự bấm "Tôi làm đúng" ở câu máy không chấm chắc
            'items.*.self' => ['sometimes', 'boolean'],
        ]);

        $items = array_map(fn (array $i) => [
            ...(isset($i['id']) ? ['id' => (int) $i['id']] : []),
            ...(isset($i['sig']) ? ['sig' => (string) $i['sig']] : []),
            'answer' => (string) ($i['answer'] ?? ''),
            ...(isset($i['self']) ? ['self' => (bool) $i['self']] : []),
        ], array_values($hopLe['items']));

        return response()->json(['data' => BaiTap::ghiKetQua($user, [
            'uid' => (string) $hopLe['uid'],
            'mode' => (string) $hopLe['mode'],
            'grading' => (string) ($hopLe['grading'] ?? 'instant'),
            'set' => isset($hopLe['set']) ? (string) $hopLe['set'] : null,
            'started_at_ms' => (int) $hopLe['started_at_ms'],
            'finished_at_ms' => (int) $hopLe['finished_at_ms'],
            'items' => $items,
        ])]);
    }

    public function dienCau(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'cap' => ['sometimes', 'nullable', 'string', 'max:20'],
            'n' => ['sometimes', 'integer', 'min:1', 'max:1000'],
        ]);

        $cap = NoiDung::docCap($hopLe['cap'] ?? null);
        $ds = DienCau::phien($user, $cap, (int) ($hopLe['n'] ?? 15));

        // Chưa có câu nào từ thẻ của mình: kèm câu tự luyện (không ghi kết quả), theo cấp đang lọc, không lọc thì theo trình độ
        return response()->json(['data' => $ds, ...($ds === [] ? ['quick' => GoiYBaiHoc::dienCau($cap !== [] ? $cap : [KhoaHocChuong::trinhDo($user) ?? 1])] : [])]);
    }

    /** Thẻ để đặt câu ở dạng Viết câu (AI chấm ở POST ai/viet-cau): 3 đến 10 thẻ, mặc định 5. */
    public function vietCau(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'cap' => ['sometimes', 'nullable', 'string', 'max:20'],
            'n' => ['sometimes', 'integer', 'min:1', 'max:1000'],
        ]);

        return response()->json(['data' => VietCau::phien($user, NoiDung::docCap($hopLe['cap'] ?? null), (int) ($hopLe['n'] ?? 5))]);
    }
}
