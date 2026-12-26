<?php

namespace App\Support\Hoc;

use App\Models\User;
use App\Models\UserSetting;
use App\Support\Ai\GiaiThichTu;
use App\Support\AmThanh;
use App\Support\Goi\KhoaNoiDung;
use App\Support\KhoaHoc;
use App\Support\NoiDung;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Phiên học như Lernbuch: thẻ đến hạn hôm nay (quá hạn lâu nhất ra trước) cộng số từ mới đã chọn, xen kẽ ôn và mới.
 * Từ mới lấy theo thứ tự chủ đề: hết từ mới của chủ đề đang học mới sang chủ đề kế (cùng loại thẻ), không trộn chủ đề.
 */
final class PhienHoc
{
    /** Số thẻ đến hạn tối đa mỗi phiên (Lernbuch: 50); còn nữa thì "Ôn tiếp" mở phiên mới. */
    public const ON_TOI_DA = 50;

    /** "Tất cả từ mới" vẫn chặn ở số này trong một phiên. */
    public const MOI_TOI_DA = 200;

    /** Loại thẻ bắt đầu khi người học chưa có chủ đề đang học. */
    public const BO_DAU = 'vocab';

    /** Chế độ chỉ học thẻ có câu ví dụ chính (Đặt câu: sắp xếp lại các chữ của câu). */
    public const CHE_DO_CAN_VI_DU = ['sentence'];

    /** Chế độ cần đáp án nhiễu: chọn đáp án đúng, ghép cặp, hỗn hợp (có lượt chọn đáp án). */
    public const CHE_DO_CO_NHIEU = ['quiz', 'match', 'mixed'];

    /** Số đáp án nhiễu mỗi thẻ (Quiz cần 3; Ghép cặp lấy thêm cặp nhiễu khi một vòng có ít thẻ). */
    public const SO_NHIEU = 6;

    /** Số thẻ tối đa của một gói học khi mất mạng (chủ đề nhỏ của Lernbuch thường dưới 100 thẻ). */
    public const GOI_TOI_DA = 500;

    /** Thẻ người học được xem, kèm tiến độ của họ (p.*; thẻ chưa học thì p.card_id là NULL); bỏ thẻ đang tạm ngưng. */
    public static function theVaTienDo(User $user): Builder
    {
        return NoiDung::cacThe($user)->leftJoin('card_progress as p', function (JoinClause $j) use ($user): void {
            $j->on('p.card_id', '=', 'cards.id')->where('p.user_id', '=', $user->id);
        })->whereNull('p.suspended_at');
    }

    /** Thẻ đến hạn trước $truocLuc (thường là đầu ngày mai): thẻ đã học có hạn từ hôm nay trở về trước, kể cả thẻ vừa Quên; trừ thẻ tạm ngưng. */
    public static function denHan(User $user, int $truocLuc): Builder
    {
        return NoiDung::cacThe($user)->join('card_progress as p', function (JoinClause $j) use ($user): void {
            $j->on('p.card_id', '=', 'cards.id')->where('p.user_id', '=', $user->id);
        })->where('p.box', '>', 0)->where('p.due_at', '<', $truocLuc)->whereNull('p.suspended_at');
    }

    /**
     * Lập một phiên và ghi vào study_sessions. $chuDe: học riêng chủ đề này (ôn và mới đều trong chủ đề);
     * null: ôn mọi chủ đề, từ mới theo chủ đề đang học. $chiOn: không lấy từ mới.
     * Đặt câu chỉ lấy thẻ có câu ví dụ và không đổi chủ đề đang học (để Flashcard vẫn học đủ chủ đề, kể cả thẻ không có câu).
     *
     * @return array<string, mixed>
     */
    /**
     * $goi (G4 tuần 1): gói của người học khi còn nội dung khoá (Goi::khiKhoa); null là không lọc. Từ mới không lấy từ chủ đề
     * đang khoá; thẻ đến hạn ôn không lọc theo gói.
     *
     * @param  array<string, mixed>|null  $goi
     */
    public static function tao(User $user, ?stdClass $chuDe, bool $chiOn, string $cheDo, ?stdClass $bo = null, ?array $goi = null): array
    {
        $now = now()->getTimestamp();
        $on = self::layOn($user, $chuDe, $now, $cheDo, $bo);
        [$moi, $chuDeMoi] = match (true) {
            $chiOn => [[], null],
            // Bộ thẻ (G5 tuần 1): từ mới chỉ trong bộ, không đổi chủ đề đang học
            $bo !== null => [self::moiCuaBo($user, $bo, $cheDo), null],
            default => self::layTuMoi($user, $chuDe, ! in_array($cheDo, self::CHE_DO_CAN_VI_DU, true), $cheDo, $goi !== null ? KhoaNoiDung::chuDeKhoa($goi) : []),
        };
        $khoa = KhoaHoc::hienTai($user);

        $id = (int) DB::table('study_sessions')->insertGetId([
            'user_id' => $user->id,
            'course_id' => $khoa?->id,
            'topic_id' => $chuDe?->id,
            'mode' => $cheDo,
            'planned_new' => count($moi),
            'planned_review' => count($on),
            'client' => 'web',
            'started_at' => $now,
        ]);

        return [
            'id' => $id,
            'mode' => $cheDo,
            'started_at' => $now,
            'topic' => $bo !== null ? BoThe::tenGon($bo) : ($chuDe !== null ? NoiDung::tenGon($chuDe) : null),
            'new_topic' => $chuDeMoi !== null ? NoiDung::tenGon($chuDeMoi) : null,
            'counts' => ['review' => count($on), 'new' => count($moi)],
            'cards' => self::theChoPhien($user, self::xenKe($on, $moi), $cheDo),
        ];
    }

    /**
     * Giao diện L, đợt 4: phiên học riêng vài thẻ (nút "Học N từ này" của ảnh mỗi ngày). Chỉ giữ thẻ chung người học xem được,
     * không tạm ngưng, không nằm trong chủ đề khoá theo gói; giữ thứ tự $ids. Thẻ đã học là ôn (kể cả chưa tới hạn), thẻ chưa
     * học là từ mới. Không đổi chủ đề đang học.
     *
     * @param  list<int>  $ids
     * @param  array<string, mixed>|null  $goi
     * @return array<string, mixed>
     */
    public static function taoTuThe(User $user, array $ids, string $cheDo, ?array $goi = null): array
    {
        $now = now()->getTimestamp();
        $khoa = $goi !== null ? KhoaNoiDung::chuDeKhoa($goi) : [];
        $dong = self::locCheDo(self::theVaTienDo($user), $cheDo)->whereIn('cards.id', $ids)->whereNull('cards.owner_user_id')
            ->get(['cards.id', 'cards.topic_id', 'p.box'])->keyBy(fn (stdClass $d) => (int) $d->id);
        $on = [];
        $moi = [];

        foreach ($ids as $id) {
            $d = $dong->get($id);

            if ($d === null || ($d->topic_id !== null && isset($khoa[(int) $d->topic_id]))) {
                continue;
            }

            if ((int) ($d->box ?? 0) > 0) {
                $on[] = $id;
            } else {
                $moi[] = $id;
            }
        }

        $khoaHoc = KhoaHoc::hienTai($user);
        $phienId = (int) DB::table('study_sessions')->insertGetId([
            'user_id' => $user->id,
            'course_id' => $khoaHoc?->id,
            'topic_id' => null,
            'mode' => $cheDo,
            'planned_new' => count($moi),
            'planned_review' => count($on),
            'client' => 'web',
            'started_at' => $now,
        ]);

        return [
            'id' => $phienId,
            'mode' => $cheDo,
            'started_at' => $now,
            'topic' => null,
            'new_topic' => null,
            'counts' => ['review' => count($on), 'new' => count($moi)],
            'cards' => self::theChoPhien($user, self::xenKe($on, $moi), $cheDo),
        ];
    }

    /**
     * Lộ trình học đợt 3b: thẻ chung đang xuất bản của một chủ đề (thẻ của bài khoá học), theo thứ tự trong chủ đề, như thẻ của phiên
     * (mức, hạn ôn, câu ví dụ chính). Không xét khoá theo chủ đề: chương đã qua KhoaHocChuong::chan. Không ghi gì.
     *
     * @return list<array<string, mixed>>
     */
    public static function theCuaChuDe(User $user, int $chuDeId, int $toiDa = 200): array
    {
        $ids = NoiDung::xepThe(NoiDung::cacThe($user)->where('cards.topic_id', $chuDeId)->whereNull('cards.owner_user_id'))
            ->limit($toiDa)->pluck('cards.id')->map(fn ($v) => (int) $v)->all();

        return self::theChoPhien($user, $ids, 'flashcard');
    }

    /**
     * Gói học khi mất mạng của một chủ đề: mọi thẻ người học xem được theo thứ tự trong chủ đề, như thẻ của phiên
     * (câu ví dụ chính, mức và hạn ôn hiện tại, đáp án nhiễu để chạy đủ 7 chế độ), kèm múi giờ và số từ mới mỗi phiên
     * để app tự lập phiên như máy chủ. Không ghi gì; lượt chấm khi mất mạng gửi sau, không có mã phiên.
     *
     * @return array<string, mixed>
     */
    public static function goiOffline(User $user, stdClass $chuDe): array
    {
        $ids = NoiDung::xepThe(NoiDung::cacThe($user)->where('cards.topic_id', $chuDe->id))
            ->limit(self::GOI_TOI_DA)->pluck('cards.id')->map(fn ($v) => (int) $v)->all();

        return [
            'topic' => [...NoiDung::tenGon($chuDe), 'collection' => (string) $chuDe->collection],
            'timezone' => $user->timezone,
            'new_per_session' => UserSetting::cua($user)['new_per_session'],
            'saved_at' => now()->getTimestamp(),
            'cards' => self::theChoPhien($user, $ids, 'mixed'),
        ];
    }

    /**
     * Phiên kế tiếp trong cùng phạm vi sẽ có bao nhiêu thẻ (để bảng tổng kết hiện "Học tiếp"); không ghi gì.
     *
     * @return array{review: int, new: int}
     */
    /** @param  array<string, mixed>|null  $goi  gói khi còn nội dung khoá (G4 tuần 2): từ mới không lấy ở chủ đề khoá */
    public static function conLai(User $user, ?stdClass $chuDe, bool $chiOn, string $cheDo = 'flashcard', ?stdClass $bo = null, ?array $goi = null): array
    {
        $khoa = $goi !== null ? KhoaNoiDung::chuDeKhoa($goi) : [];
        $hetHom = LapLich::dauNgayMai(now()->getTimestamp(), $user->timezone);
        $on = self::locCheDo(self::denHan($user, $hetHom), $cheDo)->when($chuDe, fn (Builder $q, stdClass $t) => $q->where('cards.topic_id', $t->id))
            ->when($bo, fn (Builder $q, stdClass $b) => BoThe::trongBo($q, (int) $b->id))->count();
        $moi = match (true) {
            $chiOn, $chuDe !== null && isset($khoa[(int) $chuDe->id]) => 0,
            $bo !== null => count(self::moiCuaBo($user, $bo, $cheDo)),
            default => count(self::layTuMoi($user, $chuDe, false, $cheDo, $khoa)[0]),
        };

        return ['review' => min($on, self::ON_TOI_DA, self::onConLai($user) ?? self::ON_TOI_DA), 'new' => $moi];
    }

    /**
     * Gói học khi mất mạng của một bộ thẻ: như goiOffline, thẻ theo thứ tự trong bộ; collection 'deck' để phiên chung
     * lập trên máy không lấy từ mới từ bộ (như máy chủ).
     *
     * @return array<string, mixed>
     */
    public static function goiBo(User $user, stdClass $bo): array
    {
        $ids = BoThe::xep(BoThe::trongBo(NoiDung::cacThe($user), (int) $bo->id))
            ->limit(self::GOI_TOI_DA)->pluck('cards.id')->map(fn ($v) => (int) $v)->all();

        return [
            'topic' => [...BoThe::tenGon($bo), 'collection' => 'deck'],
            'timezone' => $user->timezone,
            'new_per_session' => UserSetting::cua($user)['new_per_session'],
            'saved_at' => now()->getTimestamp(),
            'cards' => self::theChoPhien($user, $ids, 'mixed'),
        ];
    }

    /** @return list<int> từ chưa học của bộ theo thứ tự trong bộ, số lượng như chủ đề (0 = tất cả, tối đa MOI_TOI_DA) */
    private static function moiCuaBo(User $user, stdClass $bo, string $cheDo): array
    {
        $muon = UserSetting::cua($user)['new_per_session'];
        $n = $muon === 0 ? self::MOI_TOI_DA : $muon;

        return BoThe::xep(BoThe::trongBo(self::locCheDo(self::chuaHoc($user), $cheDo), (int) $bo->id))
            ->limit($n)->pluck('cards.id')->map(fn ($v) => (int) $v)->all();
    }

    /** Lọc thẻ theo chế độ: Đặt câu chỉ lấy thẻ có câu ví dụ chính. */
    private static function locCheDo(Builder $q, string $cheDo): Builder
    {
        if (! in_array($cheDo, self::CHE_DO_CAN_VI_DU, true)) {
            return $q;
        }

        return $q->whereExists(fn (Builder $c) => $c->selectRaw('1')->from('card_examples as ex')->whereColumn('ex.card_id', 'cards.id')->where('ex.sort', 0));
    }

    /**
     * Từ mới của phiên tới, theo chủ đề đang học; không ghi gì (Hôm nay hiện số này).
     *
     * @param  array<string, mixed>|null  $goi  gói khi còn nội dung khoá (G4 tuần 2): bỏ chủ đề khoá
     * @return array{0: list<int>, 1: stdClass|null} id thẻ, chủ đề có từ mới cuối cùng
     */
    public static function xemTuMoi(User $user, ?array $goi = null): array
    {
        return self::layTuMoi($user, null, false, 'flashcard', $goi !== null ? KhoaNoiDung::chuDeKhoa($goi) : []);
    }

    /**
     * Tiến độ của người học trong một chủ đề: đến hạn hôm nay, chưa học, số thẻ theo 6 mức.
     *
     * @return array{due: int, new: int, levels: list<int>}
     */
    public static function tienDoChuDe(User $user, stdClass $t): array
    {
        $hetHom = LapLich::dauNgayMai(now()->getTimestamp(), $user->timezone);
        $muc = self::demTheoMuc(self::theVaTienDo($user)->where('cards.topic_id', $t->id));

        return ['due' => self::denHan($user, $hetHom)->where('cards.topic_id', $t->id)->count(), 'new' => $muc[0], 'levels' => $muc];
    }

    /** @return list<int> số thẻ theo mức 0–5 (0 = chưa học) */
    public static function demTheoMuc(Builder $theVaTienDo): array
    {
        $dem = $theVaTienDo->selectRaw('COALESCE(p.box, 0) AS muc, COUNT(*) AS n')->groupByRaw('COALESCE(p.box, 0)')->pluck('n', 'muc');

        return array_map(fn (int $m) => (int) ($dem[$m] ?? 0), range(0, LapLich::MUC_TOI_DA));
    }

    /**
     * Xen từ mới vào giữa thẻ ôn như Lernbuch: cứ k thẻ ôn thì một từ mới (k = số ôn / số mới), còn dư để cuối.
     *
     * @param  list<int>  $on
     * @param  list<int>  $moi
     * @return list<int>
     */
    public static function xenKe(array $on, array $moi): array
    {
        if ($on === [] || $moi === []) {
            return [...$on, ...$moi];
        }

        $k = max(1, intdiv(count($on), count($moi)));
        $ra = [];
        $j = 0;

        foreach ($on as $i => $id) {
            $ra[] = $id;

            if ($j < count($moi) && ($i + 1) % $k === 0) {
                $ra[] = $moi[$j++];
            }
        }

        return [...$ra, ...array_slice($moi, $j)];
    }

    /** Chủ đề nhỏ đang học (học từ mới): đã chọn trước đó, chưa có (hoặc đã ẩn) thì chủ đề đầu tiên của Từ vựng. */
    public static function chuDeDangHoc(User $user): ?stdClass
    {
        $id = self::idChuDeDaLuu($user);
        $t = $id !== null ? NoiDung::cacChuDe()->where('id', $id)->where('depth', 3)->first() : null;

        return $t ?? (self::thuTuChuDe(self::BO_DAU)[0] ?? null);
    }

    private static function idChuDeDaLuu(User $user): ?int
    {
        $khoa = KhoaHoc::hienTai($user);
        $id = $khoa !== null ? DB::table('user_courses')->where('user_id', $user->id)->where('course_id', $khoa->id)->value('current_topic_id') : null;

        return $id !== null ? (int) $id : null;
    }

    /**
     * Chủ đề nhỏ của một loại thẻ theo thứ tự hiện trên trang Chủ đề (nhóm › chủ đề vừa › chủ đề nhỏ).
     *
     * @return list<stdClass>
     */
    public static function thuTuChuDe(string $bo): array
    {
        $hien = function (Builder $q, string $bang): void {
            $q->where("{$bang}.lang", NoiDung::LANG)->where("{$bang}.status", 'published')->whereNull("{$bang}.deleted_at");
        };

        /** @var list<stdClass> $ds */
        $ds = DB::table('topics as t')->join('topics as v', 'v.id', '=', 't.parent_id')->join('topics as n', 'n.id', '=', 'v.parent_id')
            ->where('t.depth', 3)->where('t.collection', $bo)
            ->where(fn (Builder $q) => $hien($q, 't'))->where(fn (Builder $q) => $hien($q, 'v'))->where(fn (Builder $q) => $hien($q, 'n'))
            ->orderBy('n.sort')->orderBy('n.id')->orderBy('v.sort')->orderBy('v.id')->orderBy('t.sort')->orderBy('t.id')
            ->get(['t.id', 't.slug', 't.name_vi', 't.name_en', 't.collection'])->all();

        return $ds;
    }

    /**
     * Số thẻ ôn còn được lấy hôm nay theo cài đặt "số thẻ ôn tối đa mỗi ngày" (G3 tuần 5); null là không giới hạn.
     * Đếm theo user_daily_stats.reviews (từ mới không tính).
     */
    public static function onConLai(User $user): ?int
    {
        $gioiHan = (int) UserSetting::cua($user)['review_limit'];

        if ($gioiHan <= 0) {
            return null;
        }

        $daOn = (int) DB::table('user_daily_stats')->where('user_id', $user->id)
            ->where('day_start', LapLich::dauNgay(now()->getTimestamp(), $user->timezone))->value('reviews');

        return max(0, $gioiHan - $daOn);
    }

    /** @return list<int> */
    private static function layOn(User $user, ?stdClass $chuDe, int $now, string $cheDo, ?stdClass $bo = null): array
    {
        $toiDa = min(self::ON_TOI_DA, self::onConLai($user) ?? self::ON_TOI_DA);

        if ($toiDa <= 0) {
            return [];
        }

        return self::locCheDo(self::denHan($user, LapLich::dauNgayMai($now, $user->timezone)), $cheDo)
            ->when($chuDe, fn (Builder $q, stdClass $t) => $q->where('cards.topic_id', $t->id))
            ->when($bo, fn (Builder $q, stdClass $b) => BoThe::trongBo($q, (int) $b->id))
            ->orderBy('p.due_at')->orderBy('cards.id')->limit($toiDa)->pluck('cards.id')->map(fn ($v) => (int) $v)->all();
    }

    /**
     * Từ mới cho một phiên. Có $chuDe: chỉ trong chủ đề đó. Không có: từ chủ đề đang học, hết thì sang chủ đề kế
     * (quay vòng) cho đủ số; chọn "tất cả" thì lấy hết từ mới của một chủ đề rồi dừng. $ghi: nhớ chủ đề đang học mới.
     * $khoa: chủ đề đang khoá theo gói (bỏ qua khi không nêu chủ đề).
     *
     * @param  array<int, true>  $khoa
     * @return array{0: list<int>, 1: stdClass|null}
     */
    private static function layTuMoi(User $user, ?stdClass $chuDe, bool $ghi, string $cheDo = 'flashcard', array $khoa = []): array
    {
        $muon = UserSetting::cua($user)['new_per_session'];
        $tatCa = $muon === 0;
        $n = $tatCa ? self::MOI_TOI_DA : $muon;

        if ($chuDe !== null) {
            $ids = self::moiCua($user, $chuDe, $n, $cheDo);

            if ($ids !== [] && $ghi && (int) $chuDe->id !== self::idChuDeDaLuu($user)) {
                self::datChuDeDangHoc($user, $chuDe);
            }

            return [$ids, $ids !== [] ? $chuDe : null];
        }

        $dang = self::chuDeDangHoc($user);

        if ($dang === null) {
            return [[], null];
        }

        $ids = isset($khoa[(int) $dang->id]) ? [] : self::moiCua($user, $dang, $n, $cheDo);
        $cuoi = $ids !== [] ? $dang : null;

        if (count($ids) < $n && ! ($tatCa && $ids !== [])) {
            // Chủ đề đang học hết từ mới: đi tiếp theo thứ tự (quay vòng), chỉ qua các chủ đề còn từ mới
            $conMoi = self::locCheDo(self::chuaHoc($user), $cheDo)->where('cards.collection', (string) $dang->collection)->whereNotNull('cards.topic_id')
                ->distinct()->pluck('cards.topic_id')->map(fn ($v) => (int) $v)->flip()->all();
            $ds = self::thuTuChuDe((string) $dang->collection);
            $viTri = (int) array_search((int) $dang->id, array_map(fn (stdClass $t) => (int) $t->id, $ds), true);

            for ($i = 1; $i < count($ds) && count($ids) < $n; $i++) {
                $t = $ds[($viTri + $i) % count($ds)];

                if (! isset($conMoi[(int) $t->id]) || isset($khoa[(int) $t->id])) {
                    continue;
                }

                $lay = self::moiCua($user, $t, $n - count($ids), $cheDo);
                $ids = [...$ids, ...$lay];
                $cuoi = $lay !== [] ? $t : $cuoi;

                if ($tatCa && $lay !== []) {
                    break;
                }
            }
        }

        if ($ghi && $cuoi !== null && (int) $cuoi->id !== self::idChuDeDaLuu($user)) {
            self::datChuDeDangHoc($user, $cuoi);
        }

        return [$ids, $cuoi];
    }

    /** Thẻ người học được xem mà chưa học lần nào. */
    public static function chuaHoc(User $user): Builder
    {
        return self::theVaTienDo($user)->whereNull('p.card_id');
    }

    /** @return list<int> từ chưa học của một chủ đề, theo thứ tự trong chủ đề */
    private static function moiCua(User $user, stdClass $t, int $n, string $cheDo): array
    {
        if ($n <= 0) {
            return [];
        }

        return NoiDung::xepThe(self::locCheDo(self::chuaHoc($user), $cheDo)->where('cards.topic_id', $t->id))->limit($n)->pluck('cards.id')->map(fn ($v) => (int) $v)->all();
    }

    private static function datChuDeDangHoc(User $user, stdClass $t): void
    {
        $khoa = KhoaHoc::hienTai($user);

        if ($khoa === null) {
            return;
        }

        $now = now()->getTimestamp();
        $da = DB::table('user_courses')->where('user_id', $user->id)->where('course_id', $khoa->id);

        if ($da->exists()) {
            $da->update(['current_topic_id' => $t->id, 'last_studied_at' => $now]);

            return;
        }

        DB::table('user_courses')->insert(['user_id' => $user->id, 'course_id' => $khoa->id, 'current_topic_id' => $t->id, 'enrolled_at' => $now, 'last_studied_at' => $now]);
    }

    /**
     * Trạng thái FSRS gửi cho app (chỉ khi lịch FSRS đang bật): thẻ mới thì S, D null; thẻ đã học chưa có S, D thì gửi giá trị
     * đổi từ mức (Fsrs::tuMuc), để app không phải biết luật đổi.
     *
     * @return array{s: float|null, d: float|null, last: int|null}
     */
    private static function trangThaiFsrs(?stdClass $p): array
    {
        $box = $p !== null ? (int) $p->box : 0;

        if ($p === null || $box === 0) {
            return ['s' => null, 'd' => null, 'last' => null];
        }

        [$s, $d] = Fsrs::doc($p->stability, $p->difficulty);

        if ($s === null || $d === null) {
            [$s, $d] = Fsrs::tuMuc($box, (int) $p->lapses);
        }

        return ['s' => $s, 'd' => $d, 'last' => $p->last_seen_at !== null ? (int) $p->last_seen_at : null];
    }

    /**
     * Thẻ của phiên theo đúng thứ tự: tóm tắt, câu ví dụ chính, chủ đề, mức hiện tại; chế độ cần chọn đáp án thì kèm đáp án nhiễu.
     *
     * @param  list<int>  $ids
     * @return list<array<string, mixed>>
     */
    private static function theChoPhien(User $user, array $ids, string $cheDo): array
    {
        if ($ids === []) {
            return [];
        }

        $dong = NoiDung::cacThe($user)->whereIn('cards.id', $ids)->get([...NoiDung::cotTomTat(), 'cards.topic_id'])->keyBy('id');
        $nhieu = in_array($cheDo, self::CHE_DO_CO_NHIEU, true) ? self::dapAnNhieu($user, $dong->values()->all()) : null;
        $tomTat = collect(NoiDung::tomTat($dong->values(), $user))->keyBy('id');
        // Câu ví dụ của phiên: câu có bản dịch tiếng giao diện, không có thì câu đầu (sort nhỏ nhất)
        $viDu = DB::table('card_examples')->whereIn('card_id', $ids)->orderBy('sort')->get(['card_id', 'sentence', 'translations'])
            ->groupBy('card_id')->map(fn ($ds) => NoiDung::xepViDu($ds)[0]);
        $tienDo = DB::table('card_progress')->where('user_id', $user->id)->whereIn('card_id', $ids)
            ->get(['card_id', 'box', 'due_at', 'lapses', 'last_seen_at', 'stability', 'difficulty', 'suspended_at'])->keyBy('card_id');
        $fsrs = LichOn::fsrsTu() !== null;
        $chuDe = NoiDung::cacChuDe()->whereIn('id', $dong->pluck('topic_id')->filter()->unique()->values()->all())->get()->keyBy('id');
        // Thẻ đã có lời giải thích AI lưu sẵn: phiên hiện nút Giải thích từ này cho mọi người, bấm là có ngay
        $giaiThich = GiaiThichTu::coSan($tomTat->map(fn (array $t): array => ['front' => (string) $t['front'], 'meanings' => (array) $t['meanings']])->all());
        $ra = [];

        foreach ($ids as $id) {
            if (! isset($tomTat[$id])) {
                continue;
            }

            $v = $viDu[$id] ?? null;
            $t = $chuDe[$dong[$id]->topic_id] ?? null;
            $p = $tienDo[$id] ?? null;
            $ra[] = [
                ...$tomTat[$id],
                'example' => $v !== null ? ['sentence' => (string) $v->sentence, 'translations' => (object) (json_decode((string) $v->translations, true) ?: [])] : null,
                'topic' => $t !== null ? NoiDung::tenGon($t) : null,
                'box' => $p !== null ? (int) $p->box : 0,
                'due_at' => $p !== null && $p->due_at !== null ? (int) $p->due_at : null,
                ...($fsrs ? ['fsrs' => self::trangThaiFsrs($p)] : []),
                // Chỉ gói tải về có thẻ tạm ngưng (phiên không lấy thẻ ngưng): đánh dấu để phiên lập trên máy bỏ qua
                ...($p !== null && $p->suspended_at !== null ? ['suspended' => true] : []),
                ...($nhieu !== null ? ['options' => $nhieu[$id] ?? []] : []),
                ...(isset($giaiThich[$id]) ? ['ai_explained' => true] : []),
            ];
        }

        return $ra;
    }

    /**
     * Đáp án nhiễu như Lernbuch: thẻ khác cùng loại thẻ và cùng loại từ, ưu tiên cùng chủ đề; thiếu (dưới 4) thì thêm
     * thẻ bất kỳ cùng loại thẻ. Bỏ thẻ trùng mặt trước hay trùng nghĩa tiếng Việt với thẻ đang hỏi, để không có hai đáp án đúng.
     * Nghĩa của đáp án nhiễu cùng một thứ tiếng với nghĩa của thẻ đang hỏi: thẻ đã có nghĩa tiếng Việt nằm lẫn thẻ chỉ có nghĩa
     * tiếng Anh thì đáp án khác tiếng lộ ngay là sai (hoàn thiện A1, A2 chặng 3).
     * Lấy một lần cho cả phiên: thẻ của các chủ đề trong phiên, chỉ khi thiếu mới lấy thêm thẻ ngẫu nhiên.
     *
     * @param  list<stdClass>  $the  thẻ của phiên (cột tóm tắt và topic_id)
     * @return array<int, list<array<string, mixed>>> id thẻ → đáp án nhiễu
     */
    private static function dapAnNhieu(User $user, array $the): array
    {
        $cot = ['cards.id', 'cards.collection', 'cards.topic_id', 'cards.front', 'cards.article', 'cards.gender', 'cards.pos'];
        $chuDe = array_values(array_unique(array_filter(array_map(fn (stdClass $t) => $t->topic_id !== null ? (int) $t->topic_id : null, $the))));
        $kho = NoiDung::cacThe($user)->whereIn('cards.topic_id', $chuDe)->get($cot)->keyBy('id')->all();
        [$nghia, $giai] = NoiDung::nghiaVaGiaiThich(array_map('intval', array_keys($kho + array_column($the, null, 'id'))));
        // Tiếng của nghĩa chính của từng thẻ đang hỏi (tiếng giao diện, rồi en, rồi vi); thẻ không có nghĩa nào thì ''
        $tieng = array_map(fn (stdClass $t): string => NoiDung::tiengChinh($nghia[(int) $t->id] ?? []) ?? '', $the);
        $thieu = [];

        foreach ($the as $i => $t) {
            $cung = array_filter($kho, fn (stdClass $x) => $x->collection === $t->collection && $x->pos === $t->pos && (int) $x->id !== (int) $t->id
                && trim($nghia[(int) $x->id][$tieng[$i]] ?? '') !== '');

            if (count($cung) < self::SO_NHIEU) {
                $thieu["{$t->collection} {$tieng[$i]}"] = [(string) $t->collection, $tieng[$i]];
            }
        }

        $them = [];

        foreach ($thieu as [$bo, $l]) {
            // Chủ đề nhỏ ít thẻ: thêm thẻ ngẫu nhiên cùng loại thẻ (một lần cho mỗi loại thẻ và tiếng). Thẻ hệ thống nào cũng có nghĩa
            // tiếng Anh nên chỉ các tiếng khác mới phải lọc
            $q = NoiDung::cacThe($user)->where('cards.collection', $bo)
                ->when($l !== '' && $l !== 'en', fn (Builder $q) => $q->whereExists(fn (Builder $c) => $c->selectRaw('1')->from('card_translations as ct')
                    ->whereColumn('ct.card_id', 'cards.id')->where('ct.lang', $l)));

            foreach ($q->inRandomOrder()->limit(self::SO_NHIEU * 10)->get($cot) as $x) {
                if (! isset($kho[(int) $x->id])) {
                    $them[(int) $x->id] = $x;
                }
            }
        }

        if ($them !== []) {
            $kho += $them;
            [$nghiaThem, $giaiThem] = NoiDung::nghiaVaGiaiThich(array_values(array_diff(array_keys($them), array_keys($nghia))));
            $nghia += $nghiaThem;
            $giai += $giaiThem;
        }

        $ra = [];

        foreach ($the as $i => $t) {
            $id = (int) $t->id;
            $l = $tieng[$i];
            // Đức–Anh đợt 1: so nghĩa theo tiếng của thẻ đang hỏi; thẻ khác không có tiếng đó thì so nghĩa chính của nó
            $chu = fn (stdClass $x) => trim($nghia[(int) $x->id][$l] ?? '') !== '' ? $nghia[(int) $x->id][$l] : NoiDung::nghiaChinh($nghia[(int) $x->id] ?? []);
            $nghiaT = mb_strtolower($chu($t));
            $nhom = [[], [], [], [], []];

            foreach ($kho as $x) {
                $nghiaX = (int) $x->id !== $id && $x->collection === $t->collection && mb_strtolower((string) $x->front) !== mb_strtolower((string) $t->front) ? $chu($x) : '';

                if ($nghiaX === '' || mb_strtolower($nghiaX) === $nghiaT) {
                    continue;
                }

                $cungTieng = trim($nghia[(int) $x->id][$l] ?? '') !== '';
                $cungLoaiTu = $x->pos === $t->pos;
                $nhom[match (true) {
                    $cungTieng && $cungLoaiTu && (int) $x->topic_id === (int) $t->topic_id => 0,
                    $cungTieng && $cungLoaiTu => 1,
                    $cungTieng => 2,
                    $cungLoaiTu => 3,
                    default => 4,
                }][] = $x;
            }

            $chon = [...self::tron($nhom[0]), ...self::tron($nhom[1])];

            // Chưa đủ thì lấy lần lượt: cùng tiếng khác loại từ, cùng loại từ khác tiếng, rồi thẻ bất kỳ
            foreach ([2, 3, 4] as $n) {
                if (count($chon) < 4) {
                    $chon = [...$chon, ...self::tron($nhom[$n])];
                }
            }

            $ra[$id] = array_slice($chon, 0, self::SO_NHIEU);
        }

        // Việc từ, nghe, đọc C2: mỗi đáp án kèm audio (một truy vấn cho cả phiên) và lời giải thích nếu có
        $tuDung = [];

        foreach ($ra as $ds) {
            foreach ($ds as $x) {
                $tuDung[(int) $x->id] = (string) $x->front;
            }
        }

        $audio = AmThanh::diaChi($tuDung);

        return array_map(fn (array $ds) => array_map(fn (stdClass $x) => [
            'id' => (int) $x->id, ...NoiDung::matTruoc($x), 'meanings' => (object) ($nghia[(int) $x->id] ?? []),
            'audio' => $audio[(int) $x->id] ?? null,
            ...(isset($giai[(int) $x->id]) ? ['explain' => $giai[(int) $x->id]] : []),
        ], $ds), $ra);
    }

    /**
     * @param  array<int, stdClass>  $ds
     * @return list<stdClass>
     */
    private static function tron(array $ds): array
    {
        $ds = array_values($ds);
        shuffle($ds);

        return $ds;
    }
}
