<?php

namespace App\Support\Hoc;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\NoiDung;
use App\Support\QuyenLoi;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Bộ thẻ tự tạo (G5 tuần 1): decks của người học (owner_type 'user'), thẻ nằm ở deck_cards. Bộ đi đường của chủ đề bằng
 * slug giả bo-<id> (phiên học, gói tải, kho trên máy). Mọi truy vấn thẻ của bộ qua NoiDung::cacThe rồi trongBo, nên thẻ
 * hệ thống bị gỡ xuất bản tự biến khỏi bộ.
 */
final class BoThe
{
    public const TEN_TOI_DA = 80;

    public const MO_TA_TOI_DA = 300;

    public const THE_MOI_BO = PhienHoc::GOI_TOI_DA;

    public const BO_TOI_DA = 50;

    public const THEM_MOI_LAN = 100;

    /** Slug giả của bộ: bo-<id>, id không có số 0 đứng đầu. Chủ đề thật không được có slug dạng này. */
    public const MAU_SLUG = '/^bo-([1-9][0-9]{0,17})$/';

    public static function slug(int $id): string
    {
        return 'bo-'.$id;
    }

    /** Mã bộ trong slug; không phải slug của bộ thì null. */
    public static function idTuSlug(?string $slug): ?int
    {
        return $slug !== null && preg_match(self::MAU_SLUG, $slug, $m) === 1 ? (int) $m[1] : null;
    }

    public static function cua(User $user): Builder
    {
        return DB::table('decks')->where('owner_type', 'user')->where('owner_id', $user->id)
            ->where('lang', NoiDung::LANG)->whereNull('deleted_at');
    }

    /** Bộ của chính người này, không có thì 404. */
    public static function lay(User $user, int $id): stdClass
    {
        return self::cua($user)->where('id', $id)->first() ?? abort(404);
    }

    /** Số bộ được tạo theo gói (quyền lợi custom_decks), tối đa BO_TOI_DA. */
    public static function soBoDuocTao(User $user): int
    {
        $so = QuyenLoi::so($user, 'custom_decks');

        return $so === QuyenLoi::KHONG_GIOI_HAN ? self::BO_TOI_DA : min(max(0, $so), self::BO_TOI_DA);
    }

    public static function taoDuoc(User $user): bool
    {
        return ! KhachXemThu::hanChe($user) && self::cua($user)->count() < self::soBoDuocTao($user);
    }

    public static function chanKhach(User $user): void
    {
        if (KhachXemThu::hanChe($user)) {
            throw new TuChoiAi('khach_khong_gui', 403);
        }
    }

    public static function tao(User $user, string $ten, ?string $moTa): stdClass
    {
        self::chanKhach($user);

        return DB::transaction(function () use ($user, $ten, $moTa): stdClass {
            // Khoá các bộ của người này để hai lần tạo cùng lúc không vượt số của gói
            self::cua($user)->lockForUpdate()->get(['id']);
            $gioiHan = self::soBoDuocTao($user);

            if (self::cua($user)->count() >= $gioiHan) {
                throw new TuChoiAi('bo_du_so', 422, ['limit' => $gioiHan]);
            }

            $bay = now()->getTimestamp();
            $id = (int) DB::table('decks')->insertGetId([
                'owner_type' => 'user', 'owner_id' => $user->id, 'lang' => NoiDung::LANG, 'name' => $ten, 'description' => $moTa,
                'visibility' => 'private', 'card_count' => 0, 'created_at' => $bay, 'created_by' => $user->id, 'updated_at' => $bay, 'updated_by' => $user->id,
            ]);

            return self::lay($user, $id);
        });
    }

    /** @param array{name?: string, description?: string|null} $doi */
    public static function sua(User $user, stdClass $bo, array $doi): stdClass
    {
        self::chanKhach($user);

        if ($doi !== []) {
            DB::table('decks')->where('id', $bo->id)->update([...$doi, 'updated_at' => now()->getTimestamp(), 'updated_by' => $user->id]);
        }

        return self::lay($user, (int) $bo->id);
    }

    /** Xoá bộ: bỏ hết thẻ khỏi bộ, ẩn bộ, xoá thẻ tự viết không còn trong bộ nào. Tiến độ học giữ nguyên. */
    public static function xoa(User $user, stdClass $bo): void
    {
        self::chanKhach($user);

        DB::transaction(function () use ($user, $bo): void {
            $theRieng = DB::table('deck_cards as dc')->join('cards', 'cards.id', '=', 'dc.card_id')->where('dc.deck_id', $bo->id)
                ->where('cards.owner_user_id', $user->id)->pluck('cards.id')->map(fn ($v) => (int) $v)->all();
            DB::table('deck_cards')->where('deck_id', $bo->id)->delete();
            $bay = now()->getTimestamp();
            DB::table('decks')->where('id', $bo->id)->update(['card_count' => 0, 'deleted_at' => $bay, 'deleted_by' => $user->id, 'updated_at' => $bay, 'updated_by' => $user->id]);
            TheRieng::xoaNeuMoCoi($user, $theRieng);
        });
    }

    /**
     * Thêm thẻ vào bộ: chỉ thẻ người này xem được, thẻ đã có thì bỏ qua. Quá THE_MOI_BO thì không thêm thẻ nào.
     *
     * @param  list<int>  $ids
     * @return array{added: int, skipped: int, count: int}
     */
    public static function themThe(User $user, stdClass $bo, array $ids): array
    {
        self::chanKhach($user);
        $ids = array_values(array_unique(array_map('intval', $ids)));

        return DB::transaction(function () use ($user, $bo, $ids): array {
            DB::table('decks')->where('id', $bo->id)->lockForUpdate()->first(['id']);
            $xemDuoc = NoiDung::cacThe($user)->whereIn('cards.id', $ids)->pluck('cards.id')->map(fn ($v) => (int) $v)->all();
            $daCo = DB::table('deck_cards')->where('deck_id', $bo->id)->whereIn('card_id', $xemDuoc)->pluck('card_id')->map(fn ($v) => (int) $v)->all();
            $moi = array_values(array_filter($ids, fn (int $id) => in_array($id, $xemDuoc, true) && ! in_array($id, $daCo, true)));

            if ($moi !== [] && self::demThe((int) $bo->id) + count($moi) > self::THE_MOI_BO) {
                throw new TuChoiAi('bo_day', 422, ['limit' => self::THE_MOI_BO]);
            }

            $sort = (int) DB::table('deck_cards')->where('deck_id', $bo->id)->max('sort');
            $bay = now()->getTimestamp();
            $dong = [];

            foreach ($moi as $id) {
                $dong[] = ['deck_id' => (int) $bo->id, 'card_id' => $id, 'sort' => ++$sort, 'added_at' => $bay];
            }

            if ($dong !== []) {
                DB::table('deck_cards')->insertOrIgnore($dong);
            }

            $dem = self::capNhatDem($user, (int) $bo->id);

            return ['added' => count($moi), 'skipped' => count($ids) - count($moi), 'count' => $dem];
        });
    }

    /**
     * Bỏ một thẻ khỏi bộ; thẻ tự viết không còn trong bộ nào thì xoá luôn. Thẻ không ở trong bộ: 404.
     *
     * @return array{deleted_card: bool, count: int}
     */
    public static function boThe(User $user, stdClass $bo, int $theId): array
    {
        self::chanKhach($user);

        return DB::transaction(function () use ($user, $bo, $theId): array {
            $xoa = DB::table('deck_cards')->where('deck_id', $bo->id)->where('card_id', $theId)->delete();

            if ($xoa === 0) {
                abort(404);
            }

            $daXoaThe = TheRieng::xoaNeuMoCoi($user, [$theId]) > 0;

            return ['deleted_card' => $daXoaThe, 'count' => self::capNhatDem($user, (int) $bo->id)];
        });
    }

    /** Số thẻ trong bộ (đếm lại từ deck_cards). */
    public static function demThe(int $boId): int
    {
        return DB::table('deck_cards')->where('deck_id', $boId)->count();
    }

    public static function capNhatDem(User $user, int $boId): int
    {
        $dem = self::demThe($boId);
        DB::table('decks')->where('id', $boId)->update(['card_count' => $dem, 'updated_at' => now()->getTimestamp(), 'updated_by' => $user->id]);

        return $dem;
    }

    /** Chỉ thẻ trong bộ: nối deck_cards as dc. */
    public static function trongBo(Builder $q, int $boId): Builder
    {
        return $q->join('deck_cards as dc', fn (JoinClause $j) => $j->on('dc.card_id', '=', 'cards.id')->where('dc.deck_id', '=', $boId));
    }

    /** Thứ tự trong bộ: thẻ thêm trước đứng trước. Dùng sau trongBo. */
    public static function xep(Builder $q): Builder
    {
        return $q->orderBy('dc.sort')->orderBy('dc.card_id');
    }

    /** @return array{due: int, new: int, levels: list<int>} */
    public static function tienDo(User $user, stdClass $bo): array
    {
        $hetHom = LapLich::dauNgayMai(now()->getTimestamp(), $user->timezone);
        $muc = PhienHoc::demTheoMuc(self::trongBo(PhienHoc::theVaTienDo($user), (int) $bo->id));

        return ['due' => self::trongBo(PhienHoc::denHan($user, $hetHom), (int) $bo->id)->count(), 'new' => $muc[0], 'levels' => $muc];
    }

    /**
     * Danh sách bộ của người này, mới sửa trước, kèm số thẻ đến hạn và chưa học (hai truy vấn gộp cho mọi bộ).
     * $theId: thêm has = thẻ này đang ở trong bộ.
     *
     * @return list<array<string, mixed>>
     */
    public static function danhSach(User $user, ?int $theId = null): array
    {
        $bo = self::cua($user)->orderByDesc('updated_at')->orderByDesc('id')->get();

        if ($bo->isEmpty()) {
            return [];
        }

        $ids = $bo->pluck('id')->map(fn ($v) => (int) $v)->all();
        $gop = fn (Builder $q) => $q->join('deck_cards as dc', 'dc.card_id', '=', 'cards.id')->whereIn('dc.deck_id', $ids)
            ->selectRaw('dc.deck_id AS bo, COUNT(*) AS n')->groupBy('dc.deck_id')->pluck('n', 'bo');
        $hetHom = LapLich::dauNgayMai(now()->getTimestamp(), $user->timezone);
        $denHan = $gop(PhienHoc::denHan($user, $hetHom));
        $moi = $gop(PhienHoc::chuaHoc($user));
        $soThe = $gop(NoiDung::cacThe($user));
        $co = $theId !== null
            ? DB::table('deck_cards')->whereIn('deck_id', $ids)->where('card_id', $theId)->pluck('deck_id')->map(fn ($v) => (int) $v)->flip()->all()
            : null;

        return $bo->map(fn (stdClass $b) => [
            ...self::ra($b, (int) ($soThe[$b->id] ?? 0)),
            'due' => (int) ($denHan[$b->id] ?? 0),
            'new' => (int) ($moi[$b->id] ?? 0),
            ...($co !== null ? ['has' => isset($co[(int) $b->id])] : []),
        ])->values()->all();
    }

    /**
     * Bộ như app nhận. $soThe: số thẻ người học đang thấy (thẻ hệ thống gỡ xuất bản thì không tính).
     *
     * @return array<string, mixed>
     */
    public static function ra(stdClass $b, ?int $soThe = null): array
    {
        return [
            'id' => (int) $b->id,
            'slug' => self::slug((int) $b->id),
            'name' => (string) $b->name,
            'description' => $b->description !== null ? (string) $b->description : null,
            'count' => $soThe ?? (int) $b->card_count,
            'updated_at' => (int) $b->updated_at,
        ];
    }

    /** Tên gọn như chủ đề, cho phiên học và gói tải. @return array{slug: string, name: string} */
    public static function tenGon(stdClass $b): array
    {
        return ['slug' => self::slug((int) $b->id), 'name' => (string) $b->name];
    }
}
