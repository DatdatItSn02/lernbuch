<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Middleware\KhachXemThu;
use App\Support\Hoc\TheRieng;
use App\Support\Nghe\BaiNghe;
use App\Support\Nghe\PhuDe\TaiPhuDe;
use App\Support\Nghe\YouTube;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Nghe chép chính tả (G5 tuần 3): thư viện bài nghe, đường dẫn riêng, kết quả từng câu. Chưa có AI.
 * Bài riêng của người khác, bài nháp, bài đã ẩn, đã xoá: 404. Khách xem thử luyện được thư viện, mọi route ghi 403.
 */
class NgheController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json([
            'data' => BaiNghe::danhSach($user),
            'meta' => [
                'limit' => BaiNghe::soDuocTao($user), 'can_create' => BaiNghe::taoDuoc($user),
                'subtitles' => TaiPhuDe::bat() && ! KhachXemThu::la($user),
            ],
        ]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => BaiNghe::chiTiet($user, BaiNghe::lay($user, (int) $id))]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        BaiNghe::chanKhach($user);
        $hopLe = $request->validate([
            'url' => ['required', 'string', 'max:500'],
            'title' => ['sometimes', 'nullable', 'string', 'max:'.BaiNghe::TEN_TOI_DA],
            'transcript' => ['required', 'string'],
        ]);
        $ma = YouTube::ma($hopLe['url']) ?? throw ValidationException::withMessages(['url' => __('api.nghe_link_la')]);
        $ten = TheRieng::sach((string) ($hopLe['title'] ?? '')) ?? "Video {$ma}";
        $bai = BaiNghe::taoRieng($user, $ma, $ten, $hopLe['transcript']);

        return response()->json(['data' => BaiNghe::chiTiet($user, $bai)], 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $bai = BaiNghe::layRieng($user, (int) $id);
        BaiNghe::chanKhach($user);
        $hopLe = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:'.BaiNghe::TEN_TOI_DA],
            'transcript' => ['sometimes', 'required', 'string'],
        ]);

        DB::transaction(function () use ($user, $bai, $hopLe): void {
            if (array_key_exists('title', $hopLe)) {
                $ten = TheRieng::sach($hopLe['title']) ?? throw ValidationException::withMessages(['title' => __('validation.required', ['attribute' => 'title'])]);
                DB::table('listening_clips')->where('id', $bai->id)->update(['title' => $ten]);
            }

            if (array_key_exists('transcript', $hopLe)) {
                BaiNghe::ghiLoiThoai((int) $bai->id, $hopLe['transcript']);
            }

            DB::table('listening_clips')->where('id', $bai->id)->update(['updated_at' => now()->getTimestamp(), 'updated_by' => $user->id]);
        });

        return response()->json(['data' => BaiNghe::chiTiet($user, BaiNghe::layRieng($user, (int) $id))]);
    }

    public function destroy(Request $request, string $id): Response
    {
        $user = $this->nguoiDung($request);
        $bai = BaiNghe::layRieng($user, (int) $id);
        BaiNghe::chanKhach($user);
        BaiNghe::xoa($bai, $user);

        return response()->noContent();
    }

    /** G5 tuần 4: phụ đề có sẵn của video (Supadata), đã ghép thành câu trọn kèm mốc, để điền vào ô lời thoại. */
    public function phuDe(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        BaiNghe::chanKhach($user);
        $hopLe = $request->validate(['url' => ['required', 'string', 'max:500']]);
        $ma = YouTube::ma($hopLe['url']) ?? throw ValidationException::withMessages(['url' => __('api.nghe_link_la')]);

        return response()->json(['data' => TaiPhuDe::lay($user, $ma)]);
    }

    public function ketQua(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $bai = BaiNghe::lay($user, (int) $id);
        BaiNghe::chanKhach($user);
        $hopLe = $request->validate([
            'results' => ['required', 'array', 'min:1', 'max:'.BaiNghe::KET_QUA_MOI_LAN],
            'results.*.segment_id' => ['required', 'integer', 'min:1'],
            'results.*.passed' => ['required', 'boolean'],
            'results.*.score' => ['required', 'integer', 'min:0', 'max:100'],
        ]);
        $cuaBai = DB::table('listening_segments')->where('clip_id', $bai->id)->pluck('id')->map(fn ($v) => (int) $v)->all();

        foreach ($hopLe['results'] as $i => $k) {
            if (! in_array((int) $k['segment_id'], $cuaBai, true)) {
                throw ValidationException::withMessages(["results.{$i}.segment_id" => __('validation.exists', ['attribute' => 'segment_id'])]);
            }
        }

        BaiNghe::ghiKetQua($user, $bai, array_map(fn (array $k) => ['segment_id' => (int) $k['segment_id'], 'passed' => (bool) $k['passed'], 'score' => (int) $k['score']], $hopLe['results']));

        return response()->json(['data' => ['saved' => count($hopLe['results'])]]);
    }
}
