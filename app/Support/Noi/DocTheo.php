<?php

namespace App\Support\Noi;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\AmThanh;
use App\Support\Doc\BaiDoc;
use App\Support\Goi\Goi;
use App\Support\KhoaHocChuong;
use App\Support\NoiDung;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Câu đọc theo (Đức–Anh đợt 6, docs/viec-de-en-dot-6.md mục 3.2): nhóm theo cấp và chủ đề, tiến độ của người học
 * (user_speaking_progress kind sentence). Khoá theo gói như chương khoá học (KhoaHocChuong::khoa). Chấm đi qua ChamPhatAm.
 */
final class DocTheo
{
    public const LOAI = 'sentence';

    public const MA_NHOM = '/^[a-z0-9-]{3,40}$/';

    /** Câu người học xem được: đã xuất bản, chưa xoá, đúng ngôn ngữ. */
    public static function cacCau(): Builder
    {
        return DB::table('speaking_sentences')->where('status', 'published')->whereNull('deleted_at')->where('lang', NoiDung::LANG);
    }

    public static function coCau(): bool
    {
        return self::cacCau()->exists();
    }

    /** @return array{groups: list<array<string, mixed>>, total: int, passed: int} */
    public static function danhSach(User $user): array
    {
        $goi = Goi::khiKhoa($user);
        $nhom = self::cacCau()->groupBy('group_key', 'level', 'topic')
            ->get(['group_key', 'level', 'topic', DB::raw('COUNT(*) AS n'), DB::raw('MAX(access_tier) AS tier')]);
        $dat = KhachXemThu::hanChe($user) ? collect() : DB::table('user_speaking_progress')
            ->join('speaking_sentences', 'speaking_sentences.id', '=', 'user_speaking_progress.item_id')
            ->where('user_speaking_progress.user_id', $user->id)->where('user_speaking_progress.kind', self::LOAI)
            ->whereNotNull('user_speaking_progress.done_at')->where('speaking_sentences.status', 'published')->whereNull('speaking_sentences.deleted_at')
            ->groupBy('speaking_sentences.group_key')->pluck(DB::raw('COUNT(*)'), 'speaking_sentences.group_key');

        $ds = $nhom->sortBy(fn (stdClass $n) => sprintf('%02d|%s', (int) $n->level, mb_strtolower((string) $n->topic)))->values()
            ->map(fn (stdClass $n) => [
                'key' => (string) $n->group_key, 'level' => BaiDoc::cap($n->level), 'topic' => (string) $n->topic, 'total' => (int) $n->n,
                'passed' => (int) ($dat[$n->group_key] ?? 0),
                ...(KhoaHocChuong::khoa($goi, (object) ['access_tier' => (int) $n->tier, 'level' => (int) $n->level]) ? ['locked' => true] : []),
            ])->all();

        return ['groups' => $ds, 'total' => array_sum(array_column($ds, 'total')), 'passed' => array_sum(array_column($ds, 'passed'))];
    }

    /** @return array<string, mixed> */
    public static function nhom(User $user, string $key): array
    {
        $cau = self::cacCau()->where('group_key', $key)->orderBy('sort')->orderBy('id')
            ->get(['id', 'text', 'meaning_en', 'grammar', 'level', 'topic', 'audio_path', 'access_tier']);

        if ($cau->isEmpty()) {
            abort(404);
        }

        /** @var stdClass $dau */
        $dau = $cau->first();
        self::chan($user, (int) $cau->max('access_tier'), (int) $dau->level);
        $tienDo = KhachXemThu::hanChe($user) ? collect() : DB::table('user_speaking_progress')->where('user_id', $user->id)->where('kind', self::LOAI)
            ->whereIn('item_id', $cau->pluck('id')->all())->get(['item_id', 'best', 'done_at'])->keyBy('item_id');

        return [
            'key' => $key, 'level' => BaiDoc::cap($dau->level), 'topic' => (string) $dau->topic,
            'sentences' => $cau->map(function (stdClass $c) use ($tienDo) {
                $td = $tienDo->get($c->id);

                return [
                    'id' => (int) $c->id, 'text' => (string) $c->text, 'en' => (string) $c->meaning_en, 'grammar' => $c->grammar !== null ? (string) $c->grammar : null,
                    'passed' => $td !== null && $td->done_at !== null, 'best' => $td !== null && $td->best !== null ? (int) $td->best : null,
                    'audio_url' => $c->audio_path !== null ? AmThanh::url((string) $c->audio_path) : null,
                ];
            })->values()->all(),
        ];
    }

    /** Câu mẫu cho chấm phát âm: câu đã xuất bản, nhóm không bị khoá; không có thì 404. */
    public static function cau(User $user, int $id): stdClass
    {
        $c = self::cacCau()->where('id', $id)->first(['id', 'text', 'level', 'group_key']) ?? abort(404);
        $nhom = self::cacCau()->where('group_key', $c->group_key);
        self::chan($user, (int) $nhom->max('access_tier'), (int) $c->level);

        return $c;
    }

    /**
     * Ghi một lượt đọc có tiếng: số lượt, phần trăm tốt nhất, lần đầu đạt. Khách không ghi.
     *
     * @param  array{matched: int, total: int, passed: bool, percent: int}  $kq
     * @return array{matched: int, total: int, passed: bool, first: bool}
     */
    public static function ghi(User $user, int $id, array $kq): array
    {
        $dau = false;

        if (! KhachXemThu::hanChe($user)) {
            $dau = DB::transaction(function () use ($user, $id, $kq): bool {
                $bay = now()->getTimestamp();
                $cu = DB::table('user_speaking_progress')->where('user_id', $user->id)->where('kind', self::LOAI)->where('item_id', $id)->lockForUpdate()->first();
                $moi = $kq['passed'] && ($cu === null || $cu->done_at === null);
                $dong = [
                    'attempts' => ($cu !== null ? (int) $cu->attempts : 0) + 1,
                    'best' => max($kq['percent'], $cu !== null ? (int) $cu->best : 0),
                    'done_at' => $moi ? $bay : $cu?->done_at,
                    'updated_at' => $bay,
                ];

                if ($cu === null) {
                    DB::table('user_speaking_progress')->insert(['user_id' => $user->id, 'kind' => self::LOAI, 'item_id' => $id, ...$dong]);
                } else {
                    DB::table('user_speaking_progress')->where('user_id', $user->id)->where('kind', self::LOAI)->where('item_id', $id)->update($dong);
                }

                return $moi;
            });
        }

        return ['matched' => $kq['matched'], 'total' => $kq['total'], 'passed' => $kq['passed'], 'first' => $dau];
    }

    /**
     * Tự đánh dấu một câu là đạt hay bỏ dấu (giao diện L đợt 18e: máy không chấm được thì người học ghi, nghe lại rồi tự so).
     * Không đổi phần trăm máy chấm; bỏ dấu thì câu trở lại chưa đạt. Khách không ghi.
     */
    public static function tuDanhDau(User $user, int $id, bool $dat): bool
    {
        self::cau($user, $id);

        if (KhachXemThu::hanChe($user)) {
            return $dat;
        }

        $bay = now()->getTimestamp();
        DB::table('user_speaking_progress')->insertOrIgnore(['user_id' => $user->id, 'kind' => self::LOAI, 'item_id' => $id, 'attempts' => 0, 'updated_at' => $bay]);
        DB::table('user_speaking_progress')->where('user_id', $user->id)->where('kind', self::LOAI)->where('item_id', $id)
            ->update(['done_at' => $dat ? DB::raw('COALESCE(done_at, '.$bay.')') : null, 'updated_at' => $bay]);

        return $dat;
    }

    private static function chan(User $user, int $bac, int $cap): void
    {
        if (KhoaHocChuong::khoa(Goi::khiKhoa($user), (object) ['access_tier' => $bac, 'level' => $cap])) {
            throw new TuChoiAi('can_goi', 403, ['kind' => 'speak', 'need' => 'premium']);
        }
    }
}
