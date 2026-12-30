<?php

namespace App\Support\Goi;

use App\Models\User;
use App\Support\Hoc\CaiDatHoc;
use App\Support\QuanTri\MoDuChucNang;
use App\Support\QuyenLoi;
use App\Support\ThanhToan\CaiDatThanhToan;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Gói của một người (G4 tuần 1) cho máy chủ và GET toi: gói riêng, bậc, hạn, và đủ quyền lợi đã gộp từ các gói đang tính
 * (QuyenLoi::cacGoi, kể cả gói mở tạm khi công tắc "mở đủ chức năng" bật). Số lấy lớn nhất (-1 là không giới hạn), danh sách
 * lấy hợp, bool lấy "có gói nào bật". Ba truy vấn, không lưu đệm giữa các request.
 */
final class Goi
{
    /**
     * @return array{code: string, name: string, tier: int, ends_at: int|null, open_access: bool, entitlements: array<string, mixed>}
     */
    public static function cua(User $user): array
    {
        $cacGoi = QuyenLoi::cacGoi($user);
        $goi = DB::table('plans')->whereIn('id', $cacGoi)->get(['id', 'code', 'name', 'tier'])->keyBy('id');
        $rieng = self::goiRieng($user);
        $moTam = QuyenLoi::goiMoTam();

        $tenRieng = $rieng !== null ? $goi->get($rieng->plan_id) ?? DB::table('plans')->where('id', $rieng->plan_id)->first(['code', 'name']) : null;
        $free = $rieng === null ? DB::table('plans')->where('code', 'free')->first(['code', 'name']) : null;
        $ten = $tenRieng ?? $free;
        $quyenLoi = self::gop($cacGoi);

        // Khách dùng chung: lượt theo ngày hiện đúng số đang áp (QuyenLoi::tranCuaKhach)
        foreach ($quyenLoi as $ma => $v) {
            if (is_int($v)) {
                $quyenLoi[$ma] = QuyenLoi::tranCuaKhach($user, (string) $ma, $v);
            }
        }

        return [
            'code' => (string) ($ten->code ?? 'free'),
            'name' => (string) ($ten->name ?? 'Free'),
            'tier' => max(1, (int) $goi->max('tier')),
            'ends_at' => $rieng?->ends_at !== null ? (int) $rieng->ends_at : null,
            'open_access' => $moTam !== null,
            // Cổng mở bán: ngày dự định tắt công tắc (để app báo trước), null khi chưa đặt hoặc công tắc đã tắt
            'open_access_until' => $moTam !== null ? MoDuChucNang::ngayTat() : null,
            'entitlements' => $quyenLoi,
        ];
    }

    /**
     * Lộ trình học đợt 1b: gói Free (bậc 1, quyền lợi của plan free) để trang quản trị tính chương mở hay khoá với người Free.
     *
     * @return array{tier: int, entitlements: array<string, mixed>}
     */
    public static function goiFree(): array
    {
        $free = DB::table('plans')->where('code', 'free')->whereNull('deleted_at')->first(['id']);

        return ['tier' => 1, 'entitlements' => self::gop($free !== null ? [(int) $free->id] : [])];
    }

    /**
     * Cho màn Gói của tôi (G4 tuần 2): gói đang tính, bảng Free và Premium (gói bậc 2 công khai đầu tiên), các gói đang bán.
     *
     * @return array{plan: array<string, mixed>, compare: array{free: array{name: string, entitlements: array<string, mixed>}, premium: array{name: string, entitlements: array<string, mixed>}|null}, offers: list<array<string, mixed>>}
     */
    public static function bangSoSanh(User $user): array
    {
        return ['plan' => self::cua($user), ...self::bangChung(self::dangBan())];
    }

    /**
     * Bảng của trang giá công khai (cổng mở bán 1.3): như bangSoSanh nhưng không cần người dùng; offers rỗng khi chưa mở bán.
     *
     * @return array{compare: array<string, mixed>, offers: list<array<string, mixed>>}
     */
    public static function bangCongKhai(): array
    {
        return self::bangChung(CaiDatThanhToan::tatCa()['sales'] === 'on' ? self::dangBan() : collect());
    }

    /**
     * @param  Collection<int, stdClass>  $ban
     * @return array{compare: array<string, mixed>, offers: list<array<string, mixed>>}
     */
    private static function bangChung(Collection $ban): array
    {
        $free = DB::table('plans')->where('code', 'free')->whereNull('deleted_at')->first(['id', 'name']);
        $prem = DB::table('plans')->where('tier', '>=', 2)->where('is_public', 1)->whereNull('deleted_at')->orderBy('sort')->orderBy('id')->first(['id', 'name']);

        return [
            'compare' => [
                'free' => ['name' => (string) ($free->name ?? 'Free'), 'entitlements' => self::gop($free !== null ? [(int) $free->id] : [])],
                'premium' => $prem !== null ? ['name' => (string) $prem->name, 'entitlements' => self::gop([(int) $prem->id])] : null,
            ],
            'offers' => $ban->map(fn ($g) => [
                'code' => (string) $g->code, 'name' => (string) $g->name, 'price' => (int) $g->price,
                'compare_at_price' => $g->compare_at_price !== null ? (int) $g->compare_at_price : null,
                'period_unit' => (string) $g->period_unit, 'period_count' => (int) $g->period_count, 'trial_days' => (int) $g->trial_days,
            ])->values()->all(),
        ];
    }

    /**
     * Các gói đang bán: bậc 2, công khai, đang bán, giá lớn hơn 0 (màn Gói, đơn hàng của G4 tuần 3).
     *
     * @return Collection<int, stdClass>
     */
    public static function dangBan(): Collection
    {
        return DB::table('plans')->where('tier', '>=', 2)->where('is_public', 1)->where('is_active', 1)->where('price', '>', 0)->whereNull('deleted_at')
            ->orderBy('sort')->orderBy('id')->get(['code', 'name', 'price', 'compare_at_price', 'period_unit', 'period_count', 'trial_days']);
    }

    /** Bậc đang tính cho một người (đã gồm gói mở tạm), không gộp quyền lợi: dùng để bỏ qua sớm khi đã mở hết. */
    public static function bac(User $user): int
    {
        return max(1, (int) DB::table('plans')->whereIn('id', QuyenLoi::cacGoi($user))->max('tier'));
    }

    /**
     * Gói của người này khi họ còn bị khoá nội dung (bậc dưới 2); null khi đã mở hết (gói Premium, hay công tắc "mở đủ chức
     * năng" bật). Chỗ áp luật khoá gọi hàm này để không gộp quyền lợi khi không cần.
     *
     * @return array<string, mixed>|null
     */
    public static function khiKhoa(User $user): ?array
    {
        return self::bac($user) >= 2 ? null : self::cua($user);
    }

    /** Gói riêng đang chạy có bậc cao nhất, rồi hạn xa nhất (trọn đời là xa nhất); null khi không có. */
    public static function goiRieng(User $user): ?object
    {
        $bay = now()->getTimestamp();

        return DB::table('subscriptions')->join('plans', 'plans.id', '=', 'subscriptions.plan_id')
            ->where('subscriptions.user_id', $user->id)->whereIn('subscriptions.status', ['trialing', 'active'])
            ->where('subscriptions.starts_at', '<=', $bay)
            ->where(fn ($q) => $q->whereNull('subscriptions.ends_at')->orWhere('subscriptions.ends_at', '>', $bay))
            ->orderByDesc('plans.tier')->orderByRaw('subscriptions.ends_at IS NULL DESC')->orderByDesc('subscriptions.ends_at')
            ->first(['subscriptions.plan_id', 'subscriptions.ends_at']);
    }

    /**
     * Quyền lợi đã gộp của các gói, đủ mọi mã trong bảng entitlements (xếp theo sort).
     *
     * @param  list<int>  $cacGoi
     * @return array<string, mixed>
     */
    public static function gop(array $cacGoi): array
    {
        $loai = DB::table('entitlements')->orderBy('sort')->orderBy('code')->pluck('value_type', 'code');
        $theoMa = [];

        foreach (DB::table('plan_entitlements')->whereIn('plan_id', $cacGoi)->get(['entitlement_code', 'value']) as $d) {
            $theoMa[(string) $d->entitlement_code][] = json_decode((string) $d->value, true);
        }

        $ra = [];

        foreach ($loai as $ma => $kieu) {
            $ds = $theoMa[$ma] ?? [];
            $ra[$ma] = match ((string) $kieu) {
                'list' => self::hop($ma, $ds),
                'bool' => in_array(true, $ds, true),
                default => self::soLonNhat($ds),
            };
        }

        // Tắt tải về máy thì không gói nào có quyền lợi này, bảng giá và màn Gói cũng không kể tới
        if (isset($ra['offline']) && ! config('app.tai_ve')) {
            $ra['offline'] = false;
        }

        return $ra;
    }

    /** @param list<mixed> $ds */
    private static function soLonNhat(array $ds): int
    {
        $so = array_values(array_filter($ds, 'is_int'));

        if (in_array(QuyenLoi::KHONG_GIOI_HAN, $so, true)) {
            return QuyenLoi::KHONG_GIOI_HAN;
        }

        return $so === [] ? 0 : max(0, ...$so);
    }

    /**
     * @param  list<mixed>  $ds
     * @return list<int|string>
     */
    private static function hop(string $ma, array $ds): array
    {
        $tat = [];

        foreach ($ds as $d) {
            foreach (is_array($d) ? $d : [] as $v) {
                if (is_int($v) || is_string($v)) {
                    $tat[$v] = true;
                }
            }
        }

        $tat = array_keys($tat);

        if ($ma === 'modes') {
            return array_values(array_filter(CaiDatHoc::CHE_DO, fn ($m) => in_array($m, $tat, true)));
        }

        $so = array_values(array_filter($tat, 'is_int'));
        sort($so);

        return $ma === 'levels' ? $so : $tat;
    }
}
