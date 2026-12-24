<?php

namespace App\Support\Noi;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\Doc\BaiDoc;
use App\Support\Goi\Goi;
use App\Support\KhoaHocChuong;
use App\Support\Nghe\BaiNghe;
use App\Support\NoiDung;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;
use stdClass;

/**
 * Bộ đề nói tự luyện (Đức–Anh đợt 6, docs/viec-de-en-dot-6.md quyết định 8, 9, mục 3.4): đề và bài mẫu là dãy khối dựng sẵn
 * khi nhập; không ghi âm, không chấm; tiến độ là dấu "đã luyện" từng phần (user_speaking_progress kind part).
 */
final class BoDeNoi
{
    public const LOAI = 'part';

    /** Đức–Anh đợt 8: dòng tự chấm nhóm "cả bài" (item_id là id bộ đề). */
    public const LOAI_BO = 'set';

    public const KY_NANG_BANG = 'speak_exam';

    public const MA = '/^[a-z0-9-]{3,24}$/';

    public static function cacBo(): Builder
    {
        return DB::table('speaking_sets')->where('status', 'published')->whereNull('deleted_at')->where('lang', NoiDung::LANG);
    }

    public static function coBo(): bool
    {
        return self::cacBo()->exists();
    }

    /** @return list<array<string, mixed>> */
    public static function danhSach(User $user): array
    {
        $goi = Goi::khiKhoa($user);
        $bo = self::cacBo()->orderByRaw('level IS NULL')->orderBy('level')->orderBy('sort')->orderBy('id')
            ->get(['id', 'code', 'title', 'certificate', 'level', 'access_tier', 'rubric_id']);
        $ids = $bo->pluck('id')->all();
        $phan = $ids === [] ? collect() : DB::table('speaking_parts')->whereIn('set_id', $ids)->whereNull('deleted_at')->get(['id', 'set_id', 'part']);
        $khach = KhachXemThu::hanChe($user);
        $tienDo = $khach || $phan->isEmpty() ? collect() : DB::table('user_speaking_progress')->where('user_id', $user->id)->where('kind', self::LOAI)
            ->whereIn('item_id', $phan->pluck('id')->all())->get(['item_id', 'done_at', 'score'])->keyBy(fn ($r) => (int) $r->item_id);
        $xong = $tienDo->filter(fn ($r) => $r->done_at !== null)->all();
        // Đức–Anh đợt 8: tự chấm đủ thì có điểm quy đổi (một truy vấn bảng điểm, một truy vấn nhóm "cả bài")
        $maBang = $bo->pluck('rubric_id')->filter()->map(fn ($i) => (int) $i)->unique()->values()->all();
        $cacBang = $maBang === [] ? [] : array_map(fn ($r) => self::docBang($r), DB::table('rubrics')->whereIn('id', $maBang)->where('skill', self::KY_NANG_BANG)
            ->whereNull('deleted_at')->get()->keyBy(fn ($r) => (int) $r->id)->all());
        $caBai = $khach || $cacBang === [] ? collect() : DB::table('user_speaking_progress')->where('user_id', $user->id)->where('kind', self::LOAI_BO)
            ->whereIn('item_id', $ids)->whereNotNull('score')->pluck('score', 'item_id');
        $theoBo = $phan->groupBy('set_id');

        return $bo->map(function (stdClass $b) use ($goi, $theoBo, $xong, $tienDo, $cacBang, $caBai) {
            $cua = $theoBo->get($b->id, collect());
            $bang = $b->rubric_id !== null ? ($cacBang[(int) $b->rubric_id] ?? null) : null;
            $tong = null;

            if ($bang !== null) {
                $diem = [];

                foreach ($cua as $p) {
                    $r = $tienDo->get((int) $p->id);

                    if ($r !== null && $r->score !== null) {
                        $diem['p'.$p->part] = (float) $r->score;
                    }
                }

                if ($caBai->has($b->id)) {
                    $diem['all'] = (float) $caBai->get($b->id);
                }

                $tong = TuChamNoi::tong($bang['criteria'], $bang['raw_max'], $bang['scaled_max'], $diem);
            }

            return [
                'code' => (string) $b->code, 'title' => (string) $b->title, 'certificate' => (string) $b->certificate, 'level' => BaiDoc::cap($b->level),
                'parts' => $cua->count(), 'done' => $cua->filter(fn (stdClass $p) => isset($xong[(int) $p->id]))->count(),
                ...(KhoaHocChuong::khoa($goi, $b) ? ['locked' => true] : []),
                ...($tong !== null && $tong['complete'] ? ['score' => ['scaled' => $tong['scaled'], 'max' => $tong['scaled_max']]] : []),
            ];
        })->values()->all();
    }

    /** Bộ đề người học mở được; không có thì 404, bị khoá thì 403. */
    public static function lay(User $user, string $ma): stdClass
    {
        $b = self::cacBo()->where('code', $ma)->first() ?? abort(404);

        if (KhoaHocChuong::khoa(Goi::khiKhoa($user), $b)) {
            throw new TuChoiAi('can_goi', 403, ['kind' => 'speak', 'need' => 'premium']);
        }

        return $b;
    }

    /** @return array<string, mixed> */
    public static function chiTiet(User $user, stdClass $b): array
    {
        $phan = self::cacPhan((int) $b->id)->get();
        $xong = KhachXemThu::hanChe($user) ? [] : array_flip(array_map('intval', DB::table('user_speaking_progress')->where('user_id', $user->id)
            ->where('kind', self::LOAI)->whereNotNull('done_at')->whereIn('item_id', $phan->pluck('id')->all())->pluck('item_id')->all()));
        /** @var array<string, mixed> $meta */
        $meta = $b->meta !== null ? (json_decode((string) $b->meta, true) ?: []) : [];
        $tuCham = self::tuChamCua($user, $b, $phan);
        $dong = $tuCham['_dong'] ?? null;
        unset($tuCham['_dong']);

        return [
            'code' => (string) $b->code, 'title' => (string) $b->title, 'certificate' => (string) $b->certificate, 'level' => BaiDoc::cap($b->level),
            'time' => ['prep' => isset($meta['prep_minutes']) ? (int) $meta['prep_minutes'] : null, 'exam' => isset($meta['exam_minutes']) ? (int) $meta['exam_minutes'] : null,
                'mode' => isset($meta['mode']) ? (string) $meta['mode'] : null],
            'parts' => $phan->map(fn (stdClass $p) => [
                'part' => (int) $p->part, 'type' => (string) $p->type, 'title' => (string) $p->title, 'instructions' => (string) $p->instructions,
                'target_minutes' => $p->target_minutes !== null ? (int) $p->target_minutes : null,
                'blocks' => json_decode((string) $p->content, true) ?: [], 'sample' => $p->sample !== null ? (json_decode((string) $p->sample, true) ?: []) : [],
                'done' => isset($xong[(int) $p->id]),
                ...($dong !== null ? ['rating' => $dong['p'.$p->part]['rating'] ?? null, 'self_score' => $dong['p'.$p->part]['score'] ?? null] : []),
            ])->values()->all(),
            ...$tuCham,
            'tasks' => DeNoi::thuVien()->where('set_id', $b->id)->orderBy('level')->orderBy('sort')->orderBy('id')->get(['id', 'title', 'level'])
                ->map(fn (stdClass $d) => ['id' => (int) $d->id, 'title' => (string) $d->title, 'level' => BaiDoc::cap($d->level)])->values()->all(),
        ];
    }

    /** Đánh dấu hay bỏ dấu "đã luyện" một phần. Khách bị chặn. */
    public static function danhDau(User $user, stdClass $b, int $so, bool $xong): bool
    {
        BaiNghe::chanKhach($user);
        $p = self::cacPhan((int) $b->id)->where('part', $so)->first(['id']) ?? abort(404);
        $khoa = ['user_id' => $user->id, 'kind' => self::LOAI, 'item_id' => (int) $p->id];

        if ($xong) {
            $bay = now()->getTimestamp();
            DB::table('user_speaking_progress')->insertOrIgnore([...$khoa, 'attempts' => 0, 'done_at' => $bay, 'updated_at' => $bay]);
            DB::table('user_speaking_progress')->where($khoa)->whereNull('done_at')->update(['done_at' => $bay, 'updated_at' => $bay]);
        } else {
            DB::table('user_speaking_progress')->where($khoa)->delete();
        }

        return $xong;
    }

    /**
     * Bảng điểm kỳ thi của bộ (Đức–Anh đợt 8); không có thì null.
     *
     * @return array{code: string, criteria: list<array<string, mixed>>, raw_max: int, scaled_max: int, guide: string|null, pass_rule: string|null}|null
     */
    public static function bangCua(stdClass $b): ?array
    {
        $r = ($b->rubric_id ?? null) === null ? null : DB::table('rubrics')->where('id', (int) $b->rubric_id)->where('skill', self::KY_NANG_BANG)
            ->whereNull('deleted_at')->first();

        return $r !== null ? self::docBang($r) : null;
    }

    /** @return array{code: string, criteria: list<array<string, mixed>>, raw_max: int, scaled_max: int, guide: string|null, pass_rule: string|null} */
    private static function docBang(stdClass $r): array
    {
        /** @var list<array<string, mixed>> $tc */
        $tc = json_decode((string) $r->criteria, true) ?: [];
        /** @var array<string, mixed> $luat */
        $luat = json_decode((string) ($r->rules ?? 'null'), true) ?: [];

        return ['code' => (string) $r->code, 'criteria' => $tc, 'raw_max' => (int) $r->max_points, 'scaled_max' => (int) ($luat['scaled_max'] ?? $r->max_points),
            'guide' => isset($luat['guide']) ? (string) $luat['guide'] : null, 'pass_rule' => isset($luat['pass_rule']) ? (string) $luat['pass_rule'] : null];
    }

    /**
     * Khoá tự chấm của chi tiết bộ: rubric, rating và self_score từng phần (ghi đè vào parts), self. Bộ không có bảng thì rỗng.
     *
     * @param  Collection<int, stdClass>  $phan
     * @return array<string, mixed>
     */
    private static function tuChamCua(User $user, stdClass $b, $phan): array
    {
        $bang = self::bangCua($b);

        if ($bang === null) {
            return [];
        }

        $nhom = TuChamNoi::nhom($bang['criteria']);
        $dong = self::dongTuCham($user, $b, $phan);

        return [
            'rubric' => [
                'code' => $bang['code'], 'guide' => $bang['guide'], 'pass_rule' => $bang['pass_rule'], 'raw_max' => $bang['raw_max'], 'scaled_max' => $bang['scaled_max'],
                'groups' => array_map(fn (array $n) => ['part' => $n['part'], 'criteria' => array_map(fn (array $c) => ['code' => $c['code'], 'name' => $c['name'],
                    'levels' => $c['levels']], $n['criteria'])], $nhom),
            ],
            'self' => self::tongTuCham($bang, $dong),
            '_dong' => $dong,
        ];
    }

    /**
     * Dòng tự chấm của người này: khoá p<n> hoặc all → {rating, score}.
     *
     * @param  Collection<int, stdClass>  $phan
     * @return array<string, array{rating: array<string, int>, score: float}>
     */
    private static function dongTuCham(User $user, stdClass $b, $phan): array
    {
        if (KhachXemThu::hanChe($user)) {
            return [];
        }

        $soCua = $phan->mapWithKeys(fn (stdClass $p) => [(int) $p->id => (int) $p->part])->all();
        $rows = DB::table('user_speaking_progress')->where('user_id', $user->id)->whereNotNull('score')
            ->where(fn ($q) => $q->where(fn ($q) => $q->where('kind', self::LOAI)->whereIn('item_id', array_keys($soCua)))
                ->orWhere(fn ($q) => $q->where('kind', self::LOAI_BO)->where('item_id', $b->id)))->get(['kind', 'item_id', 'rating', 'score']);
        $ra = [];

        foreach ($rows as $r) {
            $khoa = $r->kind === self::LOAI_BO ? 'all' : 'p'.($soCua[(int) $r->item_id] ?? 0);
            /** @var array<string, int> $rating */
            $rating = json_decode((string) $r->rating, true) ?: [];
            $ra[$khoa] = ['rating' => $rating, 'score' => (float) $r->score];
        }

        return $ra;
    }

    /**
     * @param  array{criteria: list<array<string, mixed>>, raw_max: int, scaled_max: int}  $bang
     * @param  array<string, array{rating: array<string, int>, score: float}>  $dong
     * @return array<string, mixed>
     */
    private static function tongTuCham(array $bang, array $dong): array
    {
        return [
            'all' => $dong['all'] ?? null,
            ...TuChamNoi::tong($bang['criteria'], $bang['raw_max'], $bang['scaled_max'], array_map(fn (array $d) => $d['score'], $dong)),
        ];
    }

    /**
     * Tự chấm một nhóm (part 0 là "cả bài"). Khách 403; bộ không có bảng, nhóm không có tiêu chí, phần lạ: 404; bậc sai: 422.
     *
     * @param  array<string, mixed>  $ratings
     * @return array{part: int, rating: array<string, int>, score: float, self: array<string, mixed>}
     */
    public static function tuCham(User $user, stdClass $b, int $so, array $ratings): array
    {
        BaiNghe::chanKhach($user);
        $bang = self::bangCua($b) ?? abort(404);
        $phanNhom = $so === 0 ? null : $so;

        if (! in_array($phanNhom, array_column(TuChamNoi::nhom($bang['criteria']), 'part'), true)) {
            abort(404);
        }

        $p = $so === 0 ? null : (self::cacPhan((int) $b->id)->where('part', $so)->first(['id']) ?? abort(404));

        try {
            $kq = TuChamNoi::tinh($bang['criteria'], $phanNhom, $ratings);
        } catch (InvalidArgumentException $e) {
            throw ValidationException::withMessages(['ratings' => $e->getMessage()]);
        }

        $bay = now()->getTimestamp();
        $khoa = $p !== null ? ['user_id' => $user->id, 'kind' => self::LOAI, 'item_id' => (int) $p->id] : ['user_id' => $user->id, 'kind' => self::LOAI_BO, 'item_id' => (int) $b->id];
        $giaTri = ['rating' => json_encode($kq['rating']), 'score' => $kq['score'], 'updated_at' => $bay];
        DB::table('user_speaking_progress')->insertOrIgnore([...$khoa, 'attempts' => 0, 'done_at' => $p !== null ? $bay : null, ...$giaTri]);
        DB::table('user_speaking_progress')->where($khoa)->update($giaTri);

        if ($p !== null) {
            DB::table('user_speaking_progress')->where($khoa)->whereNull('done_at')->update(['done_at' => $bay]);
        }

        $phan = self::cacPhan((int) $b->id)->get(['id', 'part']);

        return ['part' => $so, 'rating' => $kq['rating'], 'score' => $kq['score'], 'self' => self::tongTuCham($bang, self::dongTuCham($user, $b, $phan))];
    }

    private static function cacPhan(int $boId): Builder
    {
        return DB::table('speaking_parts')->where('set_id', $boId)->whereNull('deleted_at')->orderBy('part');
    }
}
