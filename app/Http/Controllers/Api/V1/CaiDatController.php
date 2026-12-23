<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Middleware\KhachXemThu;
use App\Models\UserSetting;
use App\Support\KhoaHoc;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Cài đặt học và giao diện, lưu theo tài khoản để máy nào cũng giống nhau. Gửi khoá nào thì đổi khoá đó. */
class CaiDatController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => UserSetting::cua($this->nguoiDung($request))]);
    }

    public function update(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        $hopLe = $request->validate([
            'new_per_session' => ['sometimes', 'required', 'integer', Rule::in([0, 10, 20, 30, 50, 100])],
            'daily_goal' => ['sometimes', 'required', 'integer', 'between:5,500'],
            // auto: theo cài đặt sáng tối của máy (giao diện L đợt 27h)
            'theme' => ['sometimes', 'required', Rule::in(['light', 'dark', 'auto'])],
            'font_size' => ['sometimes', 'required', Rule::in(['sm', 'md', 'lg'])],
            'season' => ['sometimes', 'required', Rule::in(['auto', 'spring', 'summer', 'autumn', 'winter'])],
            'meaning_langs' => ['sometimes', 'present', 'array', 'max:10'],
            'meaning_langs.*' => ['string', 'distinct', Rule::in(KhoaHoc::ngonNguNghia(KhoaHoc::hienTai($user)))],
            'ai_auto_explain' => ['sometimes', 'required', 'boolean'],
            'study_days' => ['sometimes', 'required', 'array', 'min:1', 'max:7'],
            'study_days.*' => ['integer', 'distinct', 'between:1,7'],
            'review_limit' => ['sometimes', 'required', 'integer', Rule::in(UserSetting::GIOI_HAN_ON)],
            'high_contrast' => ['sometimes', 'required', 'boolean'],
            'reduced_motion' => ['sometimes', 'required', 'boolean'],
        ]);

        foreach (['ai_auto_explain', 'high_contrast', 'reduced_motion'] as $khoa) {
            if (array_key_exists($khoa, $hopLe)) {
                $hopLe[$khoa] = (bool) $hopLe[$khoa];
            }
        }

        if (array_key_exists('study_days', $hopLe)) {
            $ngay = array_map('intval', $hopLe['study_days']);
            sort($ngay);
            $hopLe['study_days'] = $ngay;
        }

        if (array_key_exists('review_limit', $hopLe)) {
            $hopLe['review_limit'] = (int) $hopLe['review_limit'];
        }

        if (array_key_exists('meaning_langs', $hopLe)) {
            $hopLe['meaning_langs'] = array_values($hopLe['meaning_langs']);
        }

        // Khách xem thử dùng chung một tài khoản: cài đặt của mỗi người chỉ nằm trên trình duyệt của họ
        if (! KhachXemThu::la($user)) {
            UserSetting::luu($user, $hopLe);
        }

        return response()->json(['data' => UserSetting::cua($user)]);
    }
}
