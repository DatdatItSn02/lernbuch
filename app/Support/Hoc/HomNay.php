<?php

namespace App\Support\Hoc;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Models\UserSetting;
use App\Support\Goi\Goi;
use App\Support\Goi\KhoaNoiDung;
use App\Support\KhoaHoc;
use App\Support\KhoaHocChuong;
use App\Support\LoTrinh\LoTrinh;
use App\Support\LuyenTap\BaiTap;
use App\Support\NoiDung;
use DateTimeImmutable;
use DateTimeZone;
use Illuminate\Support\Facades\DB;

/** Số liệu của trang Hôm nay, theo ngày của người học (múi giờ trong hồ sơ). */
final class HomNay
{
    public const NGAY_QUA = 10;

    public const NGAY_TOI = 3;

    /** Số chủ đề nhỏ hiện ở mục "Đến hạn theo chủ đề". */
    public const CHU_DE_DEN_HAN = 8;

    /** @return array<string, mixed> */
    public static function cua(User $user): array
    {
        $tz = $user->timezone;
        $now = now()->getTimestamp();
        $homNay = LapLich::dauNgay($now, $tz);
        $mai = LapLich::dauNgayMai($now, $tz);
        $caiDat = UserSetting::cua($user);

        $denHanMuc = PhienHoc::denHan($user, $mai)->selectRaw('p.box AS muc, COUNT(*) AS n')->groupBy('p.box')->pluck('n', 'muc');
        $denHanTheoMuc = array_map(fn (int $m) => (int) ($denHanMuc[$m] ?? 0), range(0, LapLich::MUC_TOI_DA));
        // G4 tuần 2: còn nội dung khoá theo gói thì không đếm, không gợi ý từ mới của chủ đề khoá
        $goi = Goi::khiKhoa($user);
        [$moi, $chuDeMoi] = PhienHoc::xemTuMoi($user, $goi);
        $dangHoc = $chuDeMoi ?? ($goi === null ? PhienHoc::chuDeDangHoc($user) : null);
        $khoaChuDe = $goi !== null ? array_keys(KhoaNoiDung::chuDeKhoa($goi)) : [];

        // G3 tuần 7: chuỗi không gãy vì ngày nghỉ, ngày lỡ dùng lượt đóng băng
        $dongBo = Chuoi::dongBo($user);
        $chuoi = $dongBo['streak'];
        $tong = DB::table('user_stats')->where('user_id', $user->id)->first();
        $huyHieu = HuyHieu::nhanTu($user, $homNay);
        $thongKeHomNay = DB::table('user_daily_stats')->where('user_id', $user->id)->where('day_start', $homNay)->first();
        $daOn = $thongKeHomNay !== null ? (int) $thongKeHomNay->reviews + (int) $thongKeHomNay->new_cards : 0;
        $gioiHan = (int) $caiDat['review_limit'];
        $ngayHoc = $caiDat['study_days'];
        $meo = KhachXemThu::hanChe($user) ? null : KyNangYeu::cua($user);
        $loTrinh = LoTrinh::homNay($user);
        // Đức–Anh đợt 3: lối vào khoá học theo chương, chỉ có khi đã có chương xuất bản
        $khoaHoc = KhachXemThu::hanChe($user) || ! KhoaHocChuong::coChuong() ? null : self::khoaHoc($user);

        return [
            'date' => self::ngay($homNay, $tz),
            'timezone' => $tz,
            'due' => array_sum($denHanTheoMuc),
            'due_by_level' => $denHanTheoMuc,
            'levels' => PhienHoc::demTheoMuc(PhienHoc::theVaTienDo($user)),
            'new_next' => count($moi),
            // Từ chưa học còn lại của loại thẻ đang học (phiên lấy tiếp sang chủ đề kế): app tính lại số từ mới khi đổi số mỗi lượt
            'new_available' => $dangHoc !== null ? PhienHoc::chuaHoc($user)->where('cards.collection', (string) $dangHoc->collection)->whereNotNull('cards.topic_id')
                ->when($khoaChuDe !== [], fn ($q) => $q->whereNotIn('cards.topic_id', $khoaChuDe))->count() : 0,
            'new_topic' => $dangHoc !== null ? [
                ...NoiDung::tenGon($dangHoc),
                'new' => PhienHoc::tienDoChuDe($user, $dangHoc)['new'],
            ] : null,
            'reviewed_today' => $daOn,
            'goal' => $caiDat['daily_goal'],
            'coins' => $tong !== null ? (int) $tong->coins_balance : 0,
            'coins_today' => $thongKeHomNay !== null ? (int) $thongKeHomNay->coins : 0,
            'streak' => $chuoi,
            'streak_longest' => $tong !== null ? (int) $tong->streak_longest : 0,
            // Ngày nghỉ chỉ thêm khoá rest khi là ngày nghỉ: người học mọi ngày thì dải 14 ngày y như trước tuần 5
            'days' => array_map(fn (array $d) => in_array(self::thu($d['date']), $ngayHoc, true) ? $d : [...$d, 'rest' => true], self::muoiBonNgay($user, $homNay, $daOn)),
            'due_topics' => self::denHanTheoChuDe($user, $mai),
            // G3 tuần 5: ngày nghỉ, giới hạn ôn, câu sai, thẻ tạm ngưng, tiến độ tới cấp muốn đạt
            'rest_day' => ! in_array(self::thu(self::ngay($homNay, $tz)), $ngayHoc, true),
            'review_limit' => $gioiHan,
            'review_left' => $gioiHan > 0 ? max(0, $gioiHan - ($thongKeHomNay !== null ? (int) $thongKeHomNay->reviews : 0)) : null,
            'suspended' => TamNgung::dem($user),
            'mistakes' => BaiTap::demCauSai($user),
            'target' => self::mucTieuCap($user),
            // G3 tuần 7: chỉ có khi khác giá trị trung tính
            ...($dongBo['freezes'] > 0 ? ['freezes' => $dongBo['freezes']] : []),
            ...($huyHieu !== [] ? ['badges_today' => $huyHieu] : []),
            // G5 tuần 8: gợi ý kỹ năng nên luyện, chỉ có khi có gợi ý
            ...($meo !== null ? ['skill_tip' => $meo] : []),
            // G5 tuần 9: lộ trình học, chỉ có khi nhánh đang dùng có module
            ...($loTrinh !== null ? ['path' => $loTrinh] : []),
            ...($khoaHoc !== null ? ['course' => $khoaHoc] : []),
        ];
    }

    /**
     * Khối "Học bài mới" (giao diện L đợt 27): bài học tiếp kèm vị trí trong chương, và trình độ đã chọn (null: mời chọn).
     *
     * @return array{next: array<string, mixed>|null, level: int|null}
     */
    private static function khoaHoc(User $user): array
    {
        $tiep = KhoaHocChuong::hocTiep($user, Goi::khiKhoa($user));

        return [
            'next' => $tiep === null ? null : [...$tiep, ...(KhoaHocChuong::viTriBai($user, $tiep['chapter'], $tiep['section']) ?? [])],
            'level' => KhoaHocChuong::trinhDo($user),
        ];
    }

    /** Thứ ISO (1 = thứ Hai … 7 = Chủ nhật) của một ngày dạng Y-m-d. */
    private static function thu(string $ngay): int
    {
        return (int) (new DateTimeImmutable($ngay, new DateTimeZone('UTC')))->format('N');
    }

    /**
     * Tiến độ tới cấp muốn đạt: thẻ hệ thống từ cấp 1 tới cấp đó, bao nhiêu thẻ đã học (không tính thẻ tạm ngưng).
     *
     * @return array{level: int, learned: int, total: int}|null
     */
    private static function mucTieuCap(User $user): ?array
    {
        $khoa = KhoaHoc::hienTai($user);
        $cap = $khoa !== null ? DB::table('user_courses')->where('user_id', $user->id)->where('course_id', $khoa->id)->value('level_goal') : null;

        if ($cap === null) {
            return null;
        }

        $dem = NoiDung::cacThe($user)->whereNull('cards.owner_user_id')->whereBetween('cards.level', [1, (int) $cap])
            ->leftJoin('card_progress as p', fn ($j) => $j->on('p.card_id', '=', 'cards.id')->where('p.user_id', '=', $user->id))
            ->selectRaw('COUNT(*) AS tong, SUM(CASE WHEN p.box >= 1 AND p.suspended_at IS NULL THEN 1 ELSE 0 END) AS da')->first();

        return ['level' => (int) $cap, 'learned' => (int) ($dem->da ?? 0), 'total' => (int) ($dem->tong ?? 0)];
    }

    /**
     * 10 ngày qua (số lượt chấm), hôm nay, 3 ngày tới (số thẻ sẽ đến hạn).
     *
     * @return list<array{date: string, count: int, kind: string}>
     */
    private static function muoiBonNgay(User $user, int $homNay, int $daOn): array
    {
        $tz = $user->timezone;
        $qua = [];
        $d = $homNay;

        for ($i = 0; $i < self::NGAY_QUA; $i++) {
            $d = LapLich::dauNgayTruoc($d, $tz);
            array_unshift($qua, $d);
        }

        $dem = DB::table('user_daily_stats')->where('user_id', $user->id)->whereBetween('day_start', [$qua[0], $homNay - 1])
            ->selectRaw('day_start, reviews + new_cards AS n')->pluck('n', 'day_start');
        $bang = DB::table('user_daily_stats')->where('user_id', $user->id)->whereBetween('day_start', [$qua[0], $homNay - 1])->where('streak_frozen', 1)
            ->pluck('day_start')->mapWithKeys(fn ($d) => [(int) $d => true])->all();
        // Ngày đóng băng chỉ thêm khoá frozen khi đúng (G3 tuần 7)
        $ra = array_map(fn (int $d) => ['date' => self::ngay($d, $tz), 'count' => (int) ($dem[$d] ?? 0), 'kind' => 'past', ...(isset($bang[$d]) ? ['frozen' => true] : [])], $qua);
        $ra[] = ['date' => self::ngay($homNay, $tz), 'count' => $daOn, 'kind' => 'today'];

        $tu = LapLich::dauNgayMai($homNay, $tz);

        for ($i = 0; $i < self::NGAY_TOI; $i++) {
            $den = LapLich::dauNgayMai($tu, $tz);
            $ra[] = [
                'date' => self::ngay($tu, $tz),
                'count' => PhienHoc::denHan($user, $den)->where('p.due_at', '>=', $tu)->count(),
                'kind' => 'future',
            ];
            $tu = $den;
        }

        return $ra;
    }

    /** @return list<array<string, mixed>> chủ đề nhỏ có nhiều thẻ đến hạn nhất, kèm số thẻ theo mức */
    private static function denHanTheoChuDe(User $user, int $mai): array
    {
        $dem = PhienHoc::denHan($user, $mai)->whereNotNull('cards.topic_id')->selectRaw('cards.topic_id AS id, COUNT(*) AS n')
            ->groupBy('cards.topic_id')->orderByDesc('n')->orderBy('cards.topic_id')->limit(self::CHU_DE_DEN_HAN)->pluck('n', 'id');

        if ($dem->isEmpty()) {
            return [];
        }

        $ids = $dem->keys()->map(fn ($v) => (int) $v)->all();
        $chuDe = NoiDung::cacChuDe()->whereIn('id', $ids)->get()->keyBy('id');
        $muc = PhienHoc::theVaTienDo($user)->whereIn('cards.topic_id', $ids)
            ->selectRaw('cards.topic_id AS id, COALESCE(p.box, 0) AS muc, COUNT(*) AS n')->groupBy('cards.topic_id')->groupByRaw('COALESCE(p.box, 0)')->get();
        $theoMuc = [];

        foreach ($muc as $m) {
            $theoMuc[(int) $m->id][(int) $m->muc] = (int) $m->n;
        }

        $ra = [];

        foreach ($ids as $id) {
            if (! isset($chuDe[$id])) {
                continue;
            }

            $levels = array_map(fn (int $m) => $theoMuc[$id][$m] ?? 0, range(0, LapLich::MUC_TOI_DA));
            $ra[] = [...NoiDung::tenGon($chuDe[$id]), 'collection' => (string) $chuDe[$id]->collection, 'due' => (int) $dem[$id], 'new' => $levels[0], 'levels' => $levels];
        }

        return $ra;
    }

    private static function ngay(int $luc, string $tz): string
    {
        return (new DateTimeImmutable('@'.$luc))->setTimezone(new DateTimeZone($tz))->format('Y-m-d');
    }
}
