<?php

namespace App\Support\QuanTri;

use App\Http\Middleware\KhachXemThu;
use App\Models\Role;
use App\Models\User;
use App\Support\De\DeLuyen;
use App\Support\Doc\BaiDoc;
use App\Support\Goi\Goi;
use App\Support\Goi\KhoaNoiDung;
use App\Support\LuyenTap\BaiTap;
use App\Support\LuyenTap\NguPhap;
use App\Support\Nghe\BaiNghe;
use App\Support\NhatKy;
use App\Support\Noi\DeNoi;
use App\Support\NoiDung;
use App\Support\QuyenLoi;
use App\Support\Viet\DeViet;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Công tắc "mở đủ chức năng" (settings plans.open_access, G4 tuần 1): bật thì mọi người dùng quyền lợi tốt hơn giữa gói của mình
 * và gói ở plans.open_access_plan. Chỉ quản trị cao nhất đổi được, có nhật ký. CHO_TAT = false: chưa tắt được trên trang quản
 * trị cho tới khi app có màn khoá và mời nâng cấp (mở ở cổng mở bán: đổi CHO_TAT); bật lại thì luôn được.
 */
final class MoDuChucNang
{
    public const TEN = 'plans.open_access';

    public const CHO_TAT = false;

    /** Đọc qua hàm (không so thẳng hằng) để test đổi được và phân tích tĩnh không coi là luôn đúng. */
    public static ?bool $choTat = null;

    public static function choTat(): bool
    {
        return self::$choTat ?? self::CHO_TAT;
    }

    /** Ba quyền lợi đếm cái đã tạo: người vượt hạn Free giữ cái đã có, chỉ không tạo thêm. */
    public const DEM_DA_TAO = ['custom_decks', 'dictation_links', 'exam_prep'];

    public const TEN_LOAI = ['topic' => 'Chủ đề từ vựng', 'grammar' => 'Bài ngữ pháp', 'exercise' => 'Bộ bài tập', 'read' => 'Bài đọc',
        'listen' => 'Bài nghe (thư viện)', 'write' => 'Đề viết', 'speak' => 'Đề nói', 'exam' => 'Đề luyện', 'module' => 'Module lộ trình'];

    public static function bat(): bool
    {
        return json_decode((string) DB::table('settings')->where('name', self::TEN)->value('value'), true) === true;
    }

    /** @return array{ten: string, luc: int}|null */
    public static function lanSuaCuoi(): ?array
    {
        $dong = DB::table('settings')->where('name', self::TEN)->first(['updated_at', 'updated_by']);

        if ($dong === null || $dong->updated_at === null || $dong->updated_by === null) {
            return null;
        }

        $ten = DB::table('users')->where('id', (int) $dong->updated_by)->value('name');

        return ['ten' => is_string($ten) ? $ten : 'Không rõ', 'luc' => (int) $dong->updated_at];
    }

    /** Chỉ quản trị cao nhất; tắt chỉ khi CHO_TAT; giá trị không đổi thì không ghi. */
    public static function luu(bool $bat, User $nguoiSua): void
    {
        if (! $nguoiSua->hasRole(Role::CAO_NHAT)) {
            throw new AuthorizationException('Chỉ quản trị cao nhất được bật, tắt "mở đủ chức năng".');
        }

        if (! $bat && ! self::choTat()) {
            throw new AuthorizationException('Chưa tắt được "mở đủ chức năng": app chưa có màn khoá và mời nâng cấp.');
        }

        $truoc = self::bat();

        if ($truoc === $bat) {
            return;
        }

        DB::table('settings')->upsert(
            [['name' => self::TEN, 'value' => json_encode($bat), 'is_secret' => 0, 'updated_at' => now()->getTimestamp(), 'updated_by' => $nguoiSua->id]],
            ['name'],
            ['value', 'updated_at', 'updated_by'],
        );
        NhatKy::ghi('setting.update', null, [self::TEN => $truoc], [self::TEN => $bat]);
    }

    /**
     * Xem trước nếu tắt công tắc: ai về Free, ai đang vượt hạn Free, nội dung Free dùng được theo loại.
     *
     * @return array{nguoi: int, co_goi: int, ve_free: int, vuot: array<string, array{limit: int, nguoi: int}>, noi_dung: array<string, array{ten: string, free: int, tong: int}>}
     */
    public static function xemTruoc(): array
    {
        $bay = now()->getTimestamp();
        $nguoiHoc = fn (): Builder => DB::table('users')->where('users.is_staff', 0)->whereNull('users.deleted_at')->where('users.status', 'active')
            ->where('users.email', '!=', KhachXemThu::EMAIL);
        $coGoiBac2 = fn (Builder $q) => $q->select(DB::raw(1))->from('subscriptions')->join('plans', 'plans.id', '=', 'subscriptions.plan_id')
            ->whereColumn('subscriptions.user_id', 'users.id')->where('plans.tier', '>=', 2)->whereIn('subscriptions.status', ['trialing', 'active'])
            ->where('subscriptions.starts_at', '<=', $bay)->where(fn ($w) => $w->whereNull('subscriptions.ends_at')->orWhere('subscriptions.ends_at', '>', $bay));

        $tong = $nguoiHoc()->count();
        $coGoi = $nguoiHoc()->whereExists($coGoiBac2)->count();
        $freeId = (int) DB::table('plans')->where('code', 'free')->value('id');
        $free = ['tier' => 1, 'entitlements' => Goi::gop([$freeId])];

        $dem = [
            'custom_decks' => fn () => DB::table('decks')->where('owner_type', 'user')->where('lang', NoiDung::LANG)->whereNull('deleted_at')
                ->groupBy('owner_id')->selectRaw('owner_id AS u, COUNT(*) AS n'),
            'dictation_links' => fn () => DB::table('listening_clips')->whereNotNull('owner_user_id')->whereNull('deleted_at')
                ->groupBy('owner_user_id')->selectRaw('owner_user_id AS u, COUNT(*) AS n'),
            'exam_prep' => fn () => DB::table('exam_attempts')->groupBy('user_id')->selectRaw('user_id AS u, COUNT(DISTINCT set_id) AS n'),
        ];
        $vuot = [];

        foreach (self::DEM_DA_TAO as $ma) {
            $han = (int) ($free['entitlements'][$ma] ?? 0);

            if ($han === QuyenLoi::KHONG_GIOI_HAN) {
                $vuot[$ma] = ['limit' => $han, 'nguoi' => 0];

                continue;
            }

            $vuot[$ma] = ['limit' => $han, 'nguoi' => $nguoiHoc()->whereNotExists($coGoiBac2)
                ->joinSub($dem[$ma](), 'd', 'd.u', '=', 'users.id')->where('d.n', '>', $han)->count()];
        }

        $noiDung = [];

        foreach (self::cacThuVien() as $kind => $q) {
            $noiDung[$kind] = ['ten' => self::TEN_LOAI[$kind], 'free' => KhoaNoiDung::loc($q(), $free, $kind)->count(), 'tong' => $q()->count()];
        }

        return ['nguoi' => $tong, 'co_goi' => $coGoi, 've_free' => $tong - $coGoi, 'vuot' => $vuot, 'noi_dung' => $noiDung];
    }

    /** @return array<string, \Closure(): Builder> nội dung người học xem được của từng loại */
    private static function cacThuVien(): array
    {
        return [
            'topic' => fn () => NoiDung::cacChuDe()->where('topics.depth', 3),
            'grammar' => fn () => NguPhap::cacBai(),
            'exercise' => fn () => BaiTap::cacBo(),
            'read' => fn () => BaiDoc::thuVien(),
            'listen' => fn () => BaiNghe::thuVien(),
            'write' => fn () => DeViet::thuVien(),
            'speak' => fn () => DeNoi::thuVien(),
            'exam' => fn () => DeLuyen::thuVien(),
            'module' => fn () => DB::table('path_modules')->where('status', 'published')->whereNull('deleted_at')->where('lang', NoiDung::LANG),
        ];
    }
}
