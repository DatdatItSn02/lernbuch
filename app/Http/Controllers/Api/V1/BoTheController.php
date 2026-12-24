<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Middleware\KhachXemThu;
use App\Support\Hoc\BoThe;
use App\Support\Hoc\TheRieng;
use App\Support\NgonNgu;
use App\Support\NoiDung;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Bộ thẻ của tôi và thẻ tự viết (G5 tuần 1). Bộ của người khác, bộ đã xoá, mã không có: 404 ở mọi route.
 * Khách xem thử: danh sách rỗng, mọi route ghi 403.
 */
class BoTheController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $hopLe = $request->validate(['the' => ['sometimes', 'integer', 'min:1']]);
        $khach = KhachXemThu::hanChe($user);

        return response()->json([
            'data' => $khach ? [] : BoThe::danhSach($user, isset($hopLe['the']) ? (int) $hopLe['the'] : null),
            'meta' => [
                'limit' => BoThe::soBoDuocTao($user),
                'can_create' => BoThe::taoDuoc($user),
                'own_cards' => $khach ? 0 : DB::table('cards')->where('owner_user_id', $user->id)->whereNull('deleted_at')->count(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);
        BoThe::chanKhach($user);
        $d = $this->kiemBo($request, true);
        $bo = BoThe::tao($user, $d['name'] ?? '', $d['description'] ?? null);

        return response()->json(['data' => [...BoThe::ra($bo, 0), 'due' => 0, 'new' => 0]], 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $bo = BoThe::lay($user, (int) $id);
        $hopLe = $request->validate(['trang' => ['sometimes', 'integer', 'min:1', 'max:100000']]);
        $goc = fn () => BoThe::trongBo(NoiDung::cacThe($user), (int) $bo->id);
        $tong = $goc()->count();
        $soTrang = max(1, (int) ceil($tong / NoiDung::MOI_TRANG));
        $trang = min((int) ($hopLe['trang'] ?? 1), $soTrang);
        $dong = BoThe::xep($goc())->select([...NoiDung::cotTomTat()])->forPage($trang, NoiDung::MOI_TRANG)->get();

        return response()->json([
            'data' => ['deck' => BoThe::ra($bo, $tong), 'progress' => BoThe::tienDo($user, $bo), 'cards' => NoiDung::tomTat($dong, $user)],
            'meta' => ['page' => $trang, 'per_page' => NoiDung::MOI_TRANG, 'total' => $tong, 'pages' => $soTrang],
        ]);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $bo = BoThe::lay($user, (int) $id);
        BoThe::chanKhach($user);
        $bo = BoThe::sua($user, $bo, $this->kiemBo($request, false));

        return response()->json(['data' => BoThe::ra($bo, BoThe::trongBo(NoiDung::cacThe($user), (int) $bo->id)->count())]);
    }

    public function destroy(Request $request, string $id): Response
    {
        $user = $this->nguoiDung($request);
        BoThe::xoa($user, BoThe::lay($user, (int) $id));

        return response()->noContent();
    }

    public function themThe(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $bo = BoThe::lay($user, (int) $id);
        BoThe::chanKhach($user);
        $hopLe = $request->validate([
            'card_ids' => ['required', 'array', 'min:1', 'max:'.BoThe::THEM_MOI_LAN],
            'card_ids.*' => ['required', 'integer', 'min:1'],
        ]);

        return response()->json(['data' => BoThe::themThe($user, $bo, array_map('intval', $hopLe['card_ids']))]);
    }

    public function boThe(Request $request, string $id, string $the): JsonResponse
    {
        $user = $this->nguoiDung($request);

        return response()->json(['data' => BoThe::boThe($user, BoThe::lay($user, (int) $id), (int) $the)]);
    }

    public function vietThe(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $bo = BoThe::lay($user, (int) $id);
        BoThe::chanKhach($user);
        $d = $request->validate(TheRieng::luat());
        $theId = TheRieng::tao($user, $bo, $d, NgonNgu::cuaRequest($request));

        return response()->json(['data' => $this->tomTat($request, $theId)], 201);
    }

    public function suaThe(Request $request, string $id): JsonResponse
    {
        $user = $this->nguoiDung($request);
        BoThe::chanKhach($user);
        $d = $request->validate(TheRieng::luat(true));
        TheRieng::sua($user, (int) $id, $d, NgonNgu::cuaRequest($request));

        return response()->json(['data' => $this->tomTat($request, (int) $id)]);
    }

    /** @return array<string, mixed> */
    private function tomTat(Request $request, int $theId): array
    {
        $user = $this->nguoiDung($request);
        $dong = NoiDung::cacThe($user)->where('cards.id', $theId)->get(NoiDung::cotTomTat());

        return NoiDung::tomTat($dong, $user)[0] ?? abort(404);
    }

    /** @return array{name?: string, description?: string|null} */
    private function kiemBo(Request $request, bool $tao): array
    {
        $hopLe = $request->validate([
            'name' => [$tao ? 'required' : 'sometimes', 'string', 'max:'.BoThe::TEN_TOI_DA],
            'description' => ['sometimes', 'nullable', 'string', 'max:'.BoThe::MO_TA_TOI_DA],
        ]);
        $ra = [];

        if (array_key_exists('name', $hopLe)) {
            $ten = TheRieng::sach($hopLe['name']);

            if ($ten === null) {
                throw ValidationException::withMessages(['name' => __('validation.required', ['attribute' => 'name'])]);
            }

            $ra['name'] = $ten;
        }

        if (array_key_exists('description', $hopLe)) {
            $ra['description'] = TheRieng::sach($hopLe['description']);
        }

        return $ra;
    }
}
