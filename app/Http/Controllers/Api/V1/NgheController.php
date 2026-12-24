<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Middleware\KhachXemThu;
use App\Support\Ai\CaiDatAi;
use App\Support\De\LamDe;
use App\Support\Doc\BaiDoc;
use App\Support\Goi\KhoaNoiDung;
use App\Support\Hoc\BoThe;
use App\Support\Hoc\TheRieng;
use App\Support\KhoaHocChuong;
use App\Support\Nghe\BaiNghe;
use App\Support\Nghe\ChepLoiThoai;
use App\Support\Nghe\PhuDe\TaiPhuDe;
use App\Support\Nghe\RutTu;
use App\Support\Nghe\YouTube;
use App\Support\NgonNgu;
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
        $cd = CaiDatAi::tatCa();

        $ds = BaiNghe::danhSach($user);
        $ds['library'] = KhoaNoiDung::choDanhSach($user, 'listen', BaiNghe::thuVien(), $ds['library']);

        return response()->json([
            'data' => $ds,
            'meta' => [
                'limit' => BaiNghe::soDuocTao($user), 'can_create' => BaiNghe::taoDuoc($user),
                'subtitles' => TaiPhuDe::bat() && ! KhachXemThu::hanChe($user),
                'ai_transcribe' => $cd['transcribe_enabled'] && ! KhachXemThu::hanChe($user),
                'ai_transcribe_minutes' => $cd['transcribe_max_minutes'],
                'current' => KhoaHocChuong::dangHoc($user),
            ],
        ]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => BaiNghe::chiTiet($user, BaiNghe::lay($user, (int) $id))]);
    }

    /** Chấm một câu nghe hiểu lúc làm từng câu (giao diện L đợt 18c); không ghi gì. */
    public function kiemCau(Request $request, string $id): JsonResponse
    {
        $bai = BaiNghe::lay($this->nguoiDung($request), (int) $id);

        return response()->json(['data' => BaiDoc::kiemCau(BaiNghe::cauDeCham($bai), $request->all())]);
    }

    /** Nghe hiểu (G5 tuần 8): chấm trắc nghiệm, không lưu; trong đề luyện thì ghi kết quả phần. */
    public function traLoi(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $bai = BaiNghe::lay($user, (int) $id);
        $request->validate(['answers' => ['required', 'array', 'max:'.BaiDoc::CAU_HOI_TOI_DA], ...LamDe::LUAT]);
        $kq = BaiNghe::chamNgheHieu($bai, $request->input('answers'));
        $de = LamDe::ghiNeuCo($request, $user, 'listen', (int) $bai->id, $kq['correct'] / max(1, $kq['total']),
            ['correct' => $kq['correct'], 'total' => $kq['total']]);

        return response()->json(['data' => $de !== null ? [...$kq, 'exam' => $de] : $kq]);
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

    /** G5 tuần 4, phần C: nhờ AI chép lời thoại video không có phụ đề. 200 khi đã có, 202 khi đã xếp hàng. */
    public function aiChep(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        BaiNghe::chanKhach($user);
        $hopLe = $request->validate(['url' => ['required', 'string', 'max:500']]);
        $ma = YouTube::ma($hopLe['url']) ?? throw ValidationException::withMessages(['url' => __('api.nghe_link_la')]);
        $kq = ChepLoiThoai::xin($user, $ma);

        return response()->json(['data' => ['video_id' => $ma, ...$kq]], $kq['status'] === 'ok' ? 200 : 202);
    }

    /** Trạng thái AI chép của một video (app hỏi lại mỗi 10 giây): none, pending, ok kèm kết quả, error. Chỉ đọc. */
    public function aiChepXem(Request $request, string $ma): JsonResponse
    {
        $user = $this->nguoiDung($request);
        BaiNghe::chanKhach($user);
        abort_unless(preg_match('/^[A-Za-z0-9_-]{11}$/', $ma) === 1, 404);

        return response()->json(['data' => ChepLoiThoai::xem($ma)]);
    }

    /** G5 tuần 4, phần D: AI gợi ý từ và cụm từ của bài nghe. */
    public function tuVung(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $bai = BaiNghe::lay($user, (int) $id);
        BaiNghe::chanKhach($user);
        $kq = RutTu::goiY($user, $bai);

        return response()->json(['data' => ['items' => $kq['items'], 'truncated' => $kq['truncated']], 'meta' => $kq['meta']]);
    }

    /** Lưu các mục đã chọn vào bộ mới hoặc bộ có sẵn của người học; thẻ mang nhãn "AI, chưa duyệt". */
    public function luuTuVung(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $bai = BaiNghe::lay($user, (int) $id);
        BaiNghe::chanKhach($user);
        $hopLe = $request->validate([
            'items' => ['required', 'array', 'min:1', 'max:'.RutTu::LUU_TOI_DA],
            'items.*.i' => ['required', 'integer', 'min:0', 'distinct'],
            'items.*.de' => ['required', 'string', 'max:120'],
            'deck_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'name' => ['sometimes', 'nullable', 'string', 'max:'.BoThe::TEN_TOI_DA],
        ]);
        $ten = TheRieng::sach($hopLe['name'] ?? null);
        $kq = RutTu::luu($user, $bai, array_map(fn (array $c) => ['i' => (int) $c['i'], 'de' => (string) $c['de']], $hopLe['items']),
            isset($hopLe['deck_id']) ? (int) $hopLe['deck_id'] : null, $ten, NgonNgu::cuaRequest($request));

        return response()->json(['data' => $kq], 201);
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
