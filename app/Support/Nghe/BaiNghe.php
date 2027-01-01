<?php

namespace App\Support\Nghe;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\BanDichAnh;
use App\Support\De\DeThi;
use App\Support\Doc\BaiDoc;
use App\Support\GoiYBaiHoc;
use App\Support\NoiDung;
use App\Support\QuyenLoi;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use stdClass;

/**
 * Bài nghe chép chính tả (G5 tuần 3): bài của thư viện (owner_user_id NULL, quản trị đưa lên) và đường dẫn riêng của người học
 * (link YouTube kèm lời thoại người học dán). Kết quả gần nhất của từng câu ở listening_progress. Bài riêng của người khác,
 * bài nháp, bài đã ẩn, bài đã xoá: 404.
 */
final class BaiNghe
{
    public const TEN_TOI_DA = 120;

    /** Trần cứng số đường dẫn riêng, kể cả khi gói không giới hạn. */
    public const RIENG_TOI_DA = 50;

    public const KET_QUA_MOI_LAN = 50;

    public const FILE_TOI_DA_KB = 5120;

    /** Đức–Anh đợt 7a: thư viện có thêm khoảng 290 bài nhập từ khoá học. */
    public const THU_VIEN_TOI_DA = 500;

    /** Ổ chứa file audio của bài nghe (config/filesystems.php). */
    public const O = 'nghe';

    /** Khoảng ảo của một câu bài giọng máy (ms): câu thứ i chiếm [i * MOC_AO, i * MOC_AO + MOC_AO - 1]. */
    public const MOC_AO = 10000;

    public static function thuVien(): Builder
    {
        return DB::table('listening_clips')->whereNull('owner_user_id')->where('status', 'published')->whereNull('deleted_at')
            ->where('lang', NoiDung::LANG);
    }

    public static function cua(User $user): Builder
    {
        return DB::table('listening_clips')->where('owner_user_id', $user->id)->whereNull('deleted_at')->where('lang', NoiDung::LANG);
    }

    /** Bài người này xem được: thư viện, hoặc bài riêng của chính họ. */
    public static function xemDuoc(User $user): Builder
    {
        return DB::table('listening_clips')->whereNull('deleted_at')->where('lang', NoiDung::LANG)
            ->where(fn (Builder $q) => $q->where('owner_user_id', $user->id)
                ->orWhere(fn (Builder $t) => $t->whereNull('owner_user_id')->where('status', 'published')));
    }

    public static function lay(User $user, int $id): stdClass
    {
        return self::xemDuoc($user)->where('id', $id)->first() ?? abort(404);
    }

    /** Bài riêng của chính người này, không có thì 404 (bài thư viện cũng 404 ở các route sửa, xoá). */
    public static function layRieng(User $user, int $id): stdClass
    {
        return self::cua($user)->where('id', $id)->first() ?? abort(404);
    }

    public static function soDuocTao(User $user): int
    {
        $so = QuyenLoi::so($user, 'dictation_links');

        return $so === QuyenLoi::KHONG_GIOI_HAN ? self::RIENG_TOI_DA : min(max(0, $so), self::RIENG_TOI_DA);
    }

    public static function taoDuoc(User $user): bool
    {
        return ! KhachXemThu::hanChe($user) && self::cua($user)->count() < self::soDuocTao($user);
    }

    public static function chanKhach(User $user): void
    {
        if (KhachXemThu::hanChe($user)) {
            throw new TuChoiAi('khach_khong_gui', 403);
        }
    }

    /** Tạo đường dẫn riêng; lời thoại đọc trước khi khoá để lỗi lời thoại báo ngay. */
    public static function taoRieng(User $user, string $videoId, string $ten, string $loiThoai): stdClass
    {
        self::chanKhach($user);
        $doc = LoiThoai::doc($loiThoai);

        return DB::transaction(function () use ($user, $videoId, $ten, $doc): stdClass {
            self::cua($user)->lockForUpdate()->get(['id']);
            $gioiHan = self::soDuocTao($user);

            if (self::cua($user)->count() >= $gioiHan) {
                throw new TuChoiAi('nghe_du_so', 422, ['limit' => $gioiHan]);
            }

            $bay = now()->getTimestamp();
            $id = (int) DB::table('listening_clips')->insertGetId([
                'lang' => NoiDung::LANG, 'owner_user_id' => $user->id, 'kind' => 'youtube', 'video_id' => $videoId, 'title' => $ten,
                'status' => 'published', 'created_at' => $bay, 'created_by' => $user->id, 'updated_at' => $bay, 'updated_by' => $user->id,
                'published_at' => $bay,
            ]);
            self::ghiCau($id, $doc);

            return self::layRieng($user, $id);
        });
    }

    /**
     * Ghi lời thoại cho một bài. Lời thoại mới cho ra đúng các câu đang có thì không đổi gì (tiến độ còn nguyên); khác thì thay
     * các câu và xoá tiến độ chép của bài. Trả true khi đã thay.
     */
    public static function ghiLoiThoai(int $clipId, string $van): bool
    {
        $doc = LoiThoai::doc($van);

        return DB::transaction(function () use ($clipId, $doc): bool {
            $bai = DB::table('listening_clips')->where('id', $clipId)->lockForUpdate()->first(['id', 'timed']);
            $cu = self::cacCau($clipId);

            if ($bai !== null && $cu !== [] && (bool) $bai->timed === $doc['timed']
                && LoiThoai::xuat($cu, $doc['timed']) === LoiThoai::xuat($doc['cau'], $doc['timed'])) {
                return false;
            }

            DB::table('listening_segments')->where('clip_id', $clipId)->delete();
            DB::table('listening_progress')->where('clip_id', $clipId)->delete();
            self::ghiCau($clipId, $doc);

            return true;
        });
    }

    /** @param array{timed: bool, cau: list<array{start_ms: int|null, end_ms: int|null, text: string}>} $doc */
    private static function ghiCau(int $clipId, array $doc): void
    {
        $dong = [];

        foreach ($doc['cau'] as $i => $c) {
            $dong[] = ['clip_id' => $clipId, 'sort' => $i, 'start_ms' => $c['start_ms'], 'end_ms' => $c['end_ms'], 'text' => $c['text']];
        }

        foreach (array_chunk($dong, 100) as $lo) {
            DB::table('listening_segments')->insert($lo);
        }

        DB::table('listening_clips')->where('id', $clipId)->update(['timed' => $doc['timed'] ? 1 : 0, 'segment_count' => count($dong)]);
    }

    /**
     * Câu của bài; người nói, bản dịch (Đức–Anh đợt 7a) chỉ có khi khác null.
     *
     * @return list<array{id: int, start_ms: int|null, end_ms: int|null, text: string, speaker?: string, translation?: string}>
     */
    public static function cacCau(int $clipId): array
    {
        $cau = DB::table('listening_segments')->where('clip_id', $clipId)->orderBy('sort')->get(['id', 'start_ms', 'end_ms', 'text', 'speaker', 'translation']);
        // Bản dịch trong database là tiếng Anh; giao diện tiếng khác thì hiện bản dịch của câu đó nếu có (docs/viec-moi-tieng.md bước 5)
        $dich = BanDichAnh::nap($cau->filter(fn ($c) => $c->translation !== null)
            ->flatMap(fn ($c) => [BanDichAnh::khoaCap((string) $c->text, (string) $c->translation), (string) $c->translation]));

        return $cau->map(fn ($c) => ['id' => (int) $c->id, 'start_ms' => $c->start_ms !== null ? (int) $c->start_ms : null,
            'end_ms' => $c->end_ms !== null ? (int) $c->end_ms : null, 'text' => (string) $c->text,
            ...($c->speaker !== null ? ['speaker' => (string) $c->speaker] : []),
            ...($c->translation !== null ? ['translation' => (string) $dich->cap((string) $c->text, (string) $c->translation)] : [])])->values()->all();
    }

    /** Xoá mềm bài, xoá câu, tiến độ và file audio. */
    public static function xoa(stdClass $bai, ?User $nguoiXoa): void
    {
        DB::transaction(function () use ($bai, $nguoiXoa): void {
            $bay = now()->getTimestamp();
            DB::table('listening_clips')->where('id', $bai->id)->update(['deleted_at' => $bay, 'deleted_by' => $nguoiXoa?->id, 'updated_at' => $bay]);
            DB::table('listening_segments')->where('clip_id', $bai->id)->delete();
            DB::table('listening_progress')->where('clip_id', $bai->id)->delete();
        });

        if (filled($bai->audio_path ?? null)) {
            Storage::disk(self::O)->delete((string) $bai->audio_path);
        }
    }

    /**
     * Ghi kết quả của một lượt; mọi segment_id phải thuộc bài.
     *
     * @param  list<array{segment_id: int, passed: bool, score: int}>  $ketQua
     */
    public static function ghiKetQua(User $user, stdClass $bai, array $ketQua): void
    {
        self::chanKhach($user);
        $bay = now()->getTimestamp();
        $dong = [];

        foreach ($ketQua as $k) {
            $dong[(int) $k['segment_id']] = [
                'user_id' => $user->id, 'segment_id' => (int) $k['segment_id'], 'clip_id' => (int) $bai->id, 'attempts' => 1,
                'passed' => $k['passed'] ? 1 : 0, 'score' => (int) $k['score'], 'updated_at' => $bay,
            ];
        }

        DB::table('listening_progress')->upsert(array_values($dong), ['user_id', 'segment_id'], ['passed', 'score', 'updated_at', 'attempts' => DB::raw('attempts + 1')]);
    }

    // ---------------------------------------------------------------- dữ liệu cho app

    /** @return array<int, int> clip_id → số câu đã đạt */
    private static function soDat(User $user, array $ids): array
    {
        return $ids === [] ? [] : DB::table('listening_progress')->where('user_id', $user->id)->whereIn('clip_id', $ids)->where('passed', 1)
            ->groupBy('clip_id')->selectRaw('clip_id, COUNT(*) AS n')->pluck('n', 'clip_id')->map(fn ($n) => (int) $n)->all();
    }

    /** @return array<string, mixed> */
    public static function tomTat(stdClass $b, int $dat, int $soCau = 0): array
    {
        $ra = [
            'id' => (int) $b->id,
            'title' => (string) $b->title,
            'level' => $b->level !== null ? (NoiDung::CAP[(int) $b->level] ?? null) : null,
            'kind' => (string) $b->kind,
            // Đức–Anh đợt 7b: bài giọng máy luôn có mốc ảo
            'timed' => (bool) $b->timed || $b->kind === 'tts',
            'segments' => (int) $b->segment_count,
            'passed' => $dat,
            'own' => $b->owner_user_id !== null,
        ];

        if ($soCau > 0) {
            $ra['questions'] = $soCau;
        }

        return $ra;
    }

    /** Câu hỏi nghe hiểu đã xuất bản của bài, xếp theo sort, id (G5 tuần 8). */
    public static function cauHoi(int $clipId): Builder
    {
        return DB::table('listening_questions')->where('clip_id', $clipId)->where('status', 'published')->whereNull('deleted_at')
            ->orderBy('sort')->orderBy('id');
    }

    /**
     * Số câu hỏi nghe hiểu đã xuất bản theo bài.
     *
     * @param  list<int>  $ids
     * @return array<int, int>
     */
    public static function soCauHoi(array $ids): array
    {
        return $ids === [] ? [] : DB::table('listening_questions')->whereIn('clip_id', $ids)->where('status', 'published')->whereNull('deleted_at')
            ->groupBy('clip_id')->selectRaw('clip_id, COUNT(*) AS n')->pluck('n', 'clip_id')->map(fn ($n) => (int) $n)->all();
    }

    /**
     * Chấm câu trả lời nghe hiểu; không ghi gì. Chỉ bài thư viện có câu hỏi; bài riêng hay bài không có câu hỏi: 422 ở answers.
     *
     * @return array{correct: int, total: int, results: list<array{question_id: int, correct: bool, answer: string, evidence: string|null, type?: string, items?: list<string>}>}
     */
    public static function chamNgheHieu(stdClass $b, mixed $traLoi, bool $choThieu = false): array
    {
        return BaiDoc::chamCauHoi(self::cauDeCham($b), $traLoi, $choThieu);
    }

    /** Câu nghe hiểu của bài thư viện, đủ cột để chấm; bài riêng thì rỗng. */
    public static function cauDeCham(stdClass $b): Collection
    {
        return $b->owner_user_id === null
            ? self::cauHoi((int) $b->id)->get(['id', 'answer', 'distractors', 'evidence'])->keyBy('id')
            : collect();
    }

    /** @return array{library: list<array<string, mixed>>, mine: list<array<string, mixed>>, failed: list<array{id: int, title: string, count: int}>} */
    public static function danhSach(User $user): array
    {
        $cot = ['id', 'title', 'level', 'kind', 'timed', 'segment_count', 'owner_user_id'];
        $thuVien = DeThi::boKhoiThuVien(self::thuVien())->orderByRaw('level IS NULL')->orderBy('level')->orderBy('sort')->orderBy('id')->limit(self::THU_VIEN_TOI_DA)->get($cot);
        $rieng = KhachXemThu::hanChe($user) ? collect() : self::cua($user)->orderByDesc('id')->get($cot);
        $dat = self::soDat($user, [...$thuVien->pluck('id')->all(), ...$rieng->pluck('id')->all()]);
        $soCau = self::soCauHoi($thuVien->pluck('id')->map(fn ($i) => (int) $i)->all());
        $ra = fn ($b) => self::tomTat($b, $dat[(int) $b->id] ?? 0, $b->owner_user_id === null ? ($soCau[(int) $b->id] ?? 0) : 0);

        $chuaDat = DB::table('listening_progress as lp')->joinSub(self::xemDuoc($user)->select(['id', 'title']), 'lc', 'lc.id', '=', 'lp.clip_id')
            ->where('lp.user_id', $user->id)->where('lp.passed', 0)
            ->groupBy('lc.id', 'lc.title')->orderByDesc(DB::raw('MAX(lp.updated_at)'))
            ->get(['lc.id', 'lc.title', DB::raw('COUNT(*) AS n')]);

        return [
            'library' => $thuVien->map($ra)->values()->all(),
            'mine' => $rieng->map($ra)->values()->all(),
            'failed' => $chuaDat->map(fn ($c) => ['id' => (int) $c->id, 'title' => (string) $c->title, 'count' => (int) $c->n])->values()->all(),
        ];
    }

    /** @return array<string, mixed> */
    public static function chiTiet(User $user, stdClass $b): array
    {
        $cau = self::cacCau((int) $b->id);

        if ($b->kind === 'tts') {
            $cau = self::mocAo($cau);
        }

        $tienDo = DB::table('listening_progress')->where('user_id', $user->id)->where('clip_id', $b->id)->get(['segment_id', 'passed', 'score']);
        $rieng = (int) ($b->owner_user_id ?? 0) === (int) $user->id;
        $hoi = $b->owner_user_id === null ? self::cauHoi((int) $b->id)->get(['id', 'kind', 'question', 'answer', 'distractors']) : collect();

        $ra = [
            ...self::tomTat($b, $tienDo->where('passed', 1)->count(), $hoi->count()),
            'audio_url' => $b->kind === 'file' && filled($b->audio_path) ? Storage::disk(self::O)->url((string) $b->audio_path) : null,
            'video_id' => $b->kind === 'youtube' ? $b->video_id : null,
            ...GoiYBaiHoc::nghe($b->code ?? null),
            'segments' => $cau,
            'segment_count' => count($cau),
            'progress' => (object) $tienDo->mapWithKeys(fn ($p) => [(int) $p->segment_id => ['passed' => (bool) $p->passed, 'score' => (int) $p->score]])->all(),
            'transcript' => $rieng ? LoiThoai::xuat($cau, (bool) $b->timed) : null,
        ];

        if ($hoi->isNotEmpty()) {
            $ra['questions'] = $hoi->map(fn ($q) => [
                'id' => (int) $q->id, 'kind' => (string) $q->kind, 'question' => (string) $q->question, 'options' => BaiDoc::luaChon($q),
            ])->values()->all();
        }

        return $ra;
    }

    /**
     * Mốc ảo cho bài giọng máy (Đức–Anh đợt 7b): app phát theo mốc như bài file, máy giọng đổi mốc ra số thứ tự câu.
     *
     * @param  list<array<string, mixed>>  $cau
     * @return list<array<string, mixed>>
     */
    public static function mocAo(array $cau): array
    {
        $ra = [];

        foreach ($cau as $i => $c) {
            $c['start_ms'] = $i * self::MOC_AO;
            $c['end_ms'] = $i * self::MOC_AO + self::MOC_AO - 1;
            $ra[] = $c;
        }

        return $ra;
    }

    /**
     * Lời thoại của các bài giọng máy để đọc tại chỗ (khối khoá học, bộ câu hỏi nghe): một truy vấn cho mọi bài.
     *
     * @param  list<int>  $ids
     * @return array<int, list<array{speaker: string|null, text: string}>>
     */
    public static function dongDoc(array $ids): array
    {
        if ($ids === []) {
            return [];
        }

        return DB::table('listening_segments')->whereIn('clip_id', $ids)->orderBy('clip_id')->orderBy('sort')->get(['clip_id', 'speaker', 'text'])
            ->groupBy('clip_id')->map(fn ($ds) => $ds->map(fn ($c) => ['speaker' => $c->speaker !== null ? (string) $c->speaker : null, 'text' => (string) $c->text])->values()->all())
            ->all();
    }

    /**
     * Âm thanh của các bài nghe (đã xuất bản) cho khối khoá học, bộ câu hỏi nghe: bài file có url; bài giọng máy (Đức–Anh
     * đợt 7b) có url null, tts true và lời thoại để đọc tại chỗ. Bài file chưa có file thì không có mục.
     *
     * @param  list<int>  $ids
     * @return array<int, array{url: string|null, tts?: true, lines?: list<array{speaker: string|null, text: string}>}>
     */
    public static function amThanh(array $ids): array
    {
        if ($ids === []) {
            return [];
        }

        $bai = self::thuVien()->whereIn('id', $ids)
            ->where(fn ($q) => $q->where('kind', 'tts')->orWhere(fn ($q) => $q->where('kind', 'file')->whereNotNull('audio_path')))
            ->get(['id', 'kind', 'audio_path']);
        $dong = self::dongDoc($bai->where('kind', 'tts')->pluck('id')->map(fn ($v) => (int) $v)->values()->all());
        $ra = [];

        foreach ($bai as $b) {
            $ra[(int) $b->id] = $b->kind === 'tts'
                ? ['url' => null, 'tts' => true, 'lines' => $dong[(int) $b->id] ?? []]
                : ['url' => Storage::disk(self::O)->url((string) $b->audio_path)];
        }

        return $ra;
    }
}
