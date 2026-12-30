<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AnhNgay\AnhNgay;
use App\Support\Goi\Goi;
use App\Support\Goi\KhoaNoiDung;
use App\Support\Hoc\BoThe;
use App\Support\Hoc\CaiDatHoc;
use App\Support\Hoc\GhiLuotCham;
use App\Support\Hoc\HomNay;
use App\Support\Hoc\PhienHoc;
use App\Support\Hoc\TamNgung;
use App\Support\Hoc\TienDoChang;
use App\Support\NoiDung;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Illuminate\Validation\Rule;
use stdClass;

/**
 * Học và đồng bộ: Hôm nay, mở phiên học, nhận lượt chấm theo lô (máy gửi lại khi có mạng), phiên tới còn bao nhiêu thẻ.
 * Mọi số liệu là của người đang đăng nhập; mã phiên của người khác thì 404.
 */
class HocController extends Controller
{
    /** Số lượt tối đa trong một lô. */
    public const LO_TOI_DA = 200;

    public function homNay(Request $request): JsonResponse
    {
        return response()->json(['data' => HomNay::cua($this->nguoiDung($request))]);
    }

    /** Ảnh hôm nay (giao diện L, đợt 3): ảnh chung của ngày theo múi giờ người học, mỗi từ kèm thẻ trùng chữ (null khi không có). */
    public function anhHomNay(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $goi = AnhNgay::homNay(AnhNgay::ngayCua(time(), $user->timezone ?: 'Asia/Ho_Chi_Minh'), App::getLocale() === 'vi' ? 'vi' : 'en');

        if ($goi === null) {
            return response()->json(['data' => null]);
        }

        $chu = array_values(array_unique(array_column($goi['words'], 'front')));
        $the = NoiDung::cacThe($user)->whereNull('cards.owner_user_id')->whereIn('cards.front', $chu)->orderBy('cards.id')->get(NoiDung::cotTomTat());
        $tom = collect(NoiDung::tomTat($the, $user))->keyBy('id');
        $theoChu = [];

        foreach ($the as $t) {
            $theoChu[(string) $t->front] ??= $tom->get((int) $t->id);
        }

        $goi['words'] = array_map(fn (array $w) => [...$w, 'card' => $theoChu[$w['front']] ?? null], $goi['words']);

        return response()->json(['data' => $goi]);
    }

    public function taoPhien(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'topic' => ['sometimes', 'nullable', 'string', 'max:160', 'regex:/^[a-z0-9-]+$/'],
            'review_only' => ['sometimes', 'boolean'],
            'mode' => ['sometimes', Rule::in(CaiDatHoc::CHE_DO)],
            // Giao diện L, đợt 4: học riêng vài thẻ (từ của ảnh mỗi ngày), không đi cùng chủ đề hay chỉ ôn
            'cards' => ['sometimes', 'array', 'min:1', 'max:'.TienDoChang::THE_TOI_DA, 'prohibits:topic,review_only'],
            'cards.*' => ['integer', 'distinct', 'min:1'],
        ]);

        if (isset($hopLe['cards'])) {
            $cheDo = (string) ($hopLe['mode'] ?? 'flashcard');
            $goi = Goi::khiKhoa($user);

            if ($goi !== null) {
                KhoaNoiDung::canCheDo($goi, $cheDo);
            }

            $ids = array_values(array_map('intval', (array) $hopLe['cards']));

            return response()->json(['data' => PhienHoc::taoTuThe($user, $ids, $cheDo, $goi)], 201);
        }

        [$chuDe, $bo] = self::phamVi($hopLe['topic'] ?? null, $user);
        $cheDo = (string) ($hopLe['mode'] ?? 'flashcard');
        $chiOn = (bool) ($hopLe['review_only'] ?? false);
        // G4 tuần 1: chế độ ngoài gói, chủ đề khoá (trừ khi chỉ ôn) thì 403 can_goi; từ mới không lấy từ chủ đề khoá
        $goi = Goi::khiKhoa($user);

        if ($goi !== null) {
            KhoaNoiDung::canCheDo($goi, $cheDo);

            if ($chuDe !== null && ! $chiOn) {
                KhoaNoiDung::chan($goi, 'topic', $chuDe);
            }
        }

        $phien = PhienHoc::tao($user, $chuDe, $chiOn, $cheDo, $bo, $goi);

        return response()->json(['data' => $phien], 201);
    }

    /** Gói học khi mất mạng của một chủ đề nhỏ (app lưu trên máy, tự lập phiên khi không gọi được máy chủ). */
    public function taiChuDe(Request $request, string $slug): JsonResponse
    {
        $user = $this->nguoiDung($request);
        KhoaNoiDung::canTaiVe();
        [$chuDe, $bo] = self::phamVi($slug, $user);
        $goi = Goi::khiKhoa($user);

        if ($goi !== null) {
            KhoaNoiDung::canOffline($goi);

            if ($chuDe !== null) {
                KhoaNoiDung::chan($goi, 'topic', $chuDe);
            }
        }

        if ($bo !== null) {
            return response()->json(['data' => PhienHoc::goiBo($user, $bo)]);
        }

        assert($chuDe !== null);

        return response()->json(['data' => PhienHoc::goiOffline($user, $chuDe)]);
    }

    public function conLai(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'chu_de' => ['sometimes', 'nullable', 'string', 'max:160', 'regex:/^[a-z0-9-]+$/'],
            'on' => ['sometimes', 'boolean'],
            'che_do' => ['sometimes', Rule::in(CaiDatHoc::CHE_DO)],
        ]);

        [$chuDe, $bo] = self::phamVi($hopLe['chu_de'] ?? null, $user);

        return response()->json(['data' => PhienHoc::conLai(
            $user, $chuDe, (bool) ($hopLe['on'] ?? false), (string) ($hopLe['che_do'] ?? 'flashcard'), $bo, Goi::khiKhoa($user),
        )]);
    }

    public function luotCham(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate([
            'reviews' => ['required', 'array', 'min:1', 'max:'.self::LO_TOI_DA],
            'reviews.*' => ['required', 'array'],
            // ULID: 26 chữ Crockford base32 viết hoa
            'reviews.*.uid' => ['required', 'string', 'regex:/^[0-9A-HJKMNP-TV-Z]{26}$/'],
            'reviews.*.card_id' => ['required', 'integer', 'min:1'],
            'reviews.*.session_id' => ['present', 'nullable', 'integer', 'min:1'],
            'reviews.*.mode' => ['required', 'string', Rule::in(CaiDatHoc::CHE_DO_CHAM)],
            'reviews.*.rating' => ['required', 'integer', 'between:0,3'],
            'reviews.*.reviewed_at_ms' => ['required', 'integer', 'min:1000000000000', 'max:99999999999999'],
            'reviews.*.duration_ms' => ['present', 'nullable', 'integer', 'between:0,86400000'],
        ]);

        $luot = array_map(fn (array $l) => [
            'uid' => (string) $l['uid'],
            'card_id' => (int) $l['card_id'],
            'session_id' => $l['session_id'] !== null ? (int) $l['session_id'] : null,
            'mode' => (string) $l['mode'],
            'rating' => (int) $l['rating'],
            'reviewed_at_ms' => (int) $l['reviewed_at_ms'],
            'duration_ms' => $l['duration_ms'] !== null ? (int) $l['duration_ms'] : null,
        ], array_values($hopLe['reviews']));

        return response()->json(['data' => GhiLuotCham::ghi($user, $luot)]);
    }

    /**
     * Phạm vi của phiên theo slug: [chủ đề, bộ thẻ], một trong hai hoặc cả hai null. Slug dạng bo-<id> luôn là bộ thẻ
     * (G5 tuần 1); bộ không có hay của người khác thì 404.
     *
     * @return array{0: stdClass|null, 1: stdClass|null}
     */
    private static function phamVi(?string $slug, User $user): array
    {
        $boId = BoThe::idTuSlug($slug);

        return $boId !== null ? [null, BoThe::lay($user, $boId)] : [self::chuDe($slug), null];
    }

    private static function chuDe(?string $slug): ?stdClass
    {
        if ($slug === null || $slug === '') {
            return null;
        }

        return NoiDung::cacChuDe()->where('slug', $slug)->where('depth', 3)->first() ?? abort(404);
    }

    /** Tạm ngưng hay học lại một thẻ (G3 tuần 5). */
    public function tamNgung(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate(['suspended' => ['required', 'boolean']]);

        return response()->json(['data' => ['suspended' => TamNgung::dat($user, (int) $id, (bool) $hopLe['suspended'])]]);
    }
}
