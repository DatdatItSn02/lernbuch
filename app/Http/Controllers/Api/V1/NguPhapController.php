<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Goi\KhoaNoiDung;
use App\Support\KhoaHocChuong;
use App\Support\LuyenTap\BaiTap;
use App\Support\LuyenTap\NguPhap;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Ngữ pháp: danh sách bài theo cấp và chương, nội dung một bài, đánh dấu bài đã đọc (riêng từng người). */
class NguPhapController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->nguoiDung($request);

        // Danh sách dùng chung cho mọi người; bài đã đọc của người này nằm riêng trong meta
        // G4 tuần 2: bài khoá theo gói có locked
        $ds = NguPhap::danhSach();
        $ds['lessons'] = KhoaNoiDung::choDanhSach($user, 'grammar', NguPhap::cacBai(), $ds['lessons'], 'slug');

        return response()->json(['data' => $ds, 'meta' => ['read' => self::daDocCua($user), 'current' => KhoaHocChuong::dangHoc($user)]]);
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $bai = NguPhap::bai($slug, $request->boolean('goc')) ?? abort(404);

        return response()->json(['data' => $bai + ['read' => self::daDocBai($user, (int) $bai['id'])]]);
    }

    public function daDoc(Request $request, string $slug): JsonResponse
    {
        $user = $this->nguoiDung($request);
        $id = BaiTap::uuTienTieng(NguPhap::cacBai()->where('slug', $slug))->value('id') ?? abort(404);
        $doc = (bool) $request->validate(['read' => ['required', 'boolean']])['read'];

        if (KhachXemThu::hanChe($user)) {
            return response()->json(['data' => ['read' => false]]);
        }

        if ($doc) {
            // Đánh dấu lần hai giữ read_at của lần đầu
            DB::table('user_lesson_progress')->insertOrIgnore(['user_id' => $user->id, 'lesson_id' => (int) $id, 'status' => 'read', 'read_at' => now()->getTimestamp()]);
        } else {
            DB::table('user_lesson_progress')->where('user_id', $user->id)->where('lesson_id', (int) $id)->delete();
        }

        return response()->json(['data' => ['read' => $doc]]);
    }

    /** @return list<string> slug các bài người này đã đánh dấu đọc */
    private static function daDocCua(User $user): array
    {
        $ids = DB::table('user_lesson_progress')->where('user_id', $user->id)->pluck('lesson_id')->all();

        return $ids === [] ? [] : NguPhap::cacBai()->whereIn('id', $ids)->orderBy('id')->pluck('slug')->map(fn ($s) => (string) $s)->values()->all();
    }

    private static function daDocBai(User $user, int $id): bool
    {
        return DB::table('user_lesson_progress')->where('user_id', $user->id)->where('lesson_id', $id)->exists();
    }
}
