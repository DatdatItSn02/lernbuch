<?php

namespace App\Support\CongKhai;

use App\Models\Role;
use App\Models\User;
use App\Support\LuyenTap\NguPhap;
use App\Support\NgonNgu;
use App\Support\NhatKy;
use App\Support\NoiDung;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Trang công khai cho tìm kiếm (G5 tuần 2, docs/viec-g5-tuan-2.md): trang từ, trang bài ngữ pháp, mục lục, sitemap.
 * Mở không cần đăng nhập khi công tắc "Trang công khai" bật (mặc định tắt). Chỉ thẻ hệ thống đã xuất bản, thuộc chủ đề đang
 * xuất bản và có nguồn được dùng thương mại; bài ngữ pháp is_public = 0 chỉ đưa ra phần mở đầu.
 */
final class CongKhai
{
    public const TEN = 'he_thong.cong_khai';

    /** Số thẻ trong mỗi file sitemap từ. */
    public const SITEMAP_MOI_FILE = 2000;

    /** Số khối tối đa của phần mở đầu một bài ngữ pháp chưa hiện đủ. */
    public const MO_DAU_TOI_DA = 10;

    /** Số từ cùng chủ đề mỗi bên (id nhỏ hơn, id lớn hơn). */
    public const LANG_GIENG = 4;

    /** Nguồn được dùng thương mại. */
    public const NGUON_DUOC = ['allowed', 'licensed'];

    /** Thứ tự nghĩa sau tiếng của trang. */
    public const THU_TU_NGHIA = ['vi', 'en', 'zh'];

    // ---------------------------------------------------------------- công tắc

    public static function bat(): bool
    {
        $gt = DB::table('settings')->where('name', self::TEN)->value('value');

        return $gt !== null && json_decode((string) $gt, true) === true;
    }

    /**
     * Lần đổi cuối: người đổi và lúc đổi (Unix), null khi chưa ai đổi.
     *
     * @return array{ten: string, luc: int}|null
     */
    public static function lanSuaCuoi(): ?array
    {
        $dong = DB::table('settings')->where('name', self::TEN)->first(['updated_at', 'updated_by']);

        if ($dong === null || $dong->updated_at === null) {
            return null;
        }

        $ten = $dong->updated_by !== null ? DB::table('users')->where('id', (int) $dong->updated_by)->value('name') : null;

        return ['ten' => is_string($ten) ? $ten : 'Không rõ', 'luc' => (int) $dong->updated_at];
    }

    /** Chỉ quản trị cao nhất đổi được; giá trị không đổi thì không ghi gì. */
    public static function luu(bool $bat, User $nguoiSua): void
    {
        self::chiCaoNhat($nguoiSua);
        $truoc = self::bat();

        if ($truoc === $bat && DB::table('settings')->where('name', self::TEN)->exists()) {
            return;
        }

        DB::table('settings')->upsert(
            [['name' => self::TEN, 'value' => json_encode($bat), 'is_secret' => 0, 'updated_at' => now()->getTimestamp(), 'updated_by' => $nguoiSua->id]],
            ['name'],
            ['value', 'updated_at', 'updated_by'],
        );

        if ($truoc !== $bat) {
            NhatKy::ghi('setting.update', null, [self::TEN => $truoc], [self::TEN => $bat]);
        }
    }

    /** Đặt is_public = 1 cho mọi bài A1 đang 0; trả số bài đã mở. */
    public static function moA1(User $nguoiSua): int
    {
        self::chiCaoNhat($nguoiSua);
        $n = DB::table('grammar_lessons')->where('lang', NoiDung::LANG)->where('level', 1)->where('is_public', 0)->whereNull('deleted_at')
            ->update(['is_public' => 1, 'updated_at' => now()->getTimestamp(), 'updated_by' => $nguoiSua->id]);

        if ($n > 0) {
            NhatKy::ghi('cong_khai.mo_a1', null, [], ['so_bai' => $n]);
        }

        return $n;
    }

    private static function chiCaoNhat(User $nguoi): void
    {
        if (! $nguoi->hasRole(Role::CAO_NHAT)) {
            throw new AuthorizationException('Chỉ quản trị cao nhất được đổi trang công khai.');
        }
    }

    // ---------------------------------------------------------------- thẻ

    /** Thẻ được có trang công khai: thẻ hệ thống đã xuất bản, chủ đề đang xuất bản (hoặc không chủ đề), nguồn được phép. */
    public static function cacThe(): Builder
    {
        return DB::table('cards')
            ->leftJoin('content_sources as ns', 'ns.id', '=', 'cards.source_id')
            ->leftJoin('topics as cd', 'cd.id', '=', 'cards.topic_id')
            ->where('cards.lang', NoiDung::LANG)->where('cards.status', 'published')->whereNull('cards.deleted_at')
            ->whereNull('cards.owner_user_id')
            ->where(fn (Builder $q) => $q->whereNull('cards.source_id')->orWhereIn('ns.commercial_use', self::NGUON_DUOC))
            ->where(fn (Builder $q) => $q->whereNull('cards.topic_id')
                ->orWhere(fn (Builder $c) => $c->where('cd.status', 'published')->whereNull('cd.deleted_at')));
    }

    /** Thẻ công khai có nghĩa ở một tiếng. */
    public static function cacTheCoNghia(string $tieng): Builder
    {
        return self::cacThe()->whereExists(fn (Builder $q) => $q->from('card_translations as ct')
            ->whereColumn('ct.card_id', 'cards.id')->where('ct.lang', $tieng));
    }

    /** "12-das-broetchen": mã thẻ và đường dẫn đọc được từ mặt trước. */
    public static function khoaThe(int $id, string $front): string
    {
        $slug = rtrim(mb_substr(Str::slug($front, '-', 'de'), 0, 60), '-');

        return $slug === '' ? (string) $id : "{$id}-{$slug}";
    }

    public static function duongThe(string $tieng, int $id, string $front): string
    {
        return url("/{$tieng}/wort/".self::khoaThe($id, $front));
    }

    public static function duongBai(string $tieng, string $slug): string
    {
        return url("/{$tieng}/grammatik/{$slug}");
    }

    public static function duongMucLuc(string $tieng): string
    {
        return url("/{$tieng}/grammatik");
    }

    public static function duongChu(string $tieng): string
    {
        return url("/{$tieng}");
    }

    /**
     * Một thẻ cho trang từ ở một tiếng; null khi thẻ không công khai hoặc không có nghĩa ở tiếng đó.
     *
     * @return array<string, mixed>|null
     */
    public static function the(int $id, string $tieng): ?array
    {
        $t = self::cacThe()->where('cards.id', $id)->first([
            'cards.id', 'cards.collection', 'cards.front', 'cards.article', 'cards.gender', 'cards.forms', 'cards.level', 'cards.level_min',
            'cards.level_max', 'cards.topic_id', 'cards.updated_at', 'cd.name_vi as topic_vi', 'cd.name_en as topic_en',
        ]);

        if ($t === null) {
            return null;
        }

        $nghia = NoiDung::nghia([$id])[$id] ?? [];

        if (! isset($nghia[$tieng])) {
            return null;
        }

        $thuTu = array_values(array_unique([$tieng, ...self::THU_TU_NGHIA, ...array_keys($nghia)]));
        $cacNghia = [];

        foreach ($thuTu as $l) {
            if (isset($nghia[$l])) {
                $cacNghia[] = ['lang' => $l, 'text' => $nghia[$l]];
            }
        }

        $forms = trim((string) $t->forms);
        $ten = NoiDung::matTruoc($t);

        return [
            'id' => (int) $t->id,
            'front' => $ten['front'],
            'article' => $ten['article'],
            'word' => $ten['word'],
            'forms' => $forms === '' || $forms === '–' || $forms === '-' ? null : $forms,
            'level' => NoiDung::chuCap($t),
            'collection' => NoiDung::boThe((string) $t->collection)['name'],
            'topic' => $t->topic_id !== null ? NoiDung::tenTheoNgonNgu($t->topic_vi, $t->topic_en) : null,
            'meanings' => $cacNghia,
            'meaning' => $nghia[$tieng],
            'example' => self::viDu($id, $tieng),
            'neighbors' => $t->topic_id !== null ? self::langGieng($id, (int) $t->topic_id, $tieng) : [],
            'alternates' => self::cacTiengCuaThe($id, (string) $t->front, array_keys($nghia)),
            'updated_at' => (int) $t->updated_at,
        ];
    }

    /** @return array{sentence: string, translation: string|null}|null */
    private static function viDu(int $id, string $tieng): ?array
    {
        $v = NoiDung::xepViDu(DB::table('card_examples')->leftJoin('content_sources as ns', 'ns.id', '=', 'card_examples.source_id')
            ->where('card_examples.card_id', $id)
            ->where(fn (Builder $q) => $q->whereNull('card_examples.source_id')->orWhereIn('ns.commercial_use', self::NGUON_DUOC))
            ->orderBy('card_examples.sort')->get(['card_examples.sentence', 'card_examples.translations']), $tieng)[0] ?? null;

        if ($v === null) {
            return null;
        }

        $dich = json_decode((string) $v->translations, true);
        $ban = is_array($dich) && is_string($dich[$tieng] ?? null) && $dich[$tieng] !== '' ? $dich[$tieng] : null;

        return ['sentence' => (string) $v->sentence, 'translation' => $ban];
    }

    /** @return list<array{front: string, url: string}> */
    private static function langGieng(int $id, int $chuDe, string $tieng): array
    {
        $q = fn () => self::cacTheCoNghia($tieng)->where('cards.topic_id', $chuDe);
        $truoc = $q()->where('cards.id', '<', $id)->orderByDesc('cards.id')->limit(self::LANG_GIENG)->get(['cards.id', 'cards.front'])->reverse();
        $sau = $q()->where('cards.id', '>', $id)->orderBy('cards.id')->limit(self::LANG_GIENG)->get(['cards.id', 'cards.front']);

        return $truoc->concat($sau)->map(fn ($t) => ['front' => (string) $t->front, 'url' => self::duongThe($tieng, (int) $t->id, (string) $t->front)])
            ->values()->all();
    }

    /**
     * @param  list<string>  $coNghia
     * @return array<string, string>
     */
    private static function cacTiengCuaThe(int $id, string $front, array $coNghia): array
    {
        $ra = [];

        foreach (NgonNgu::giaoDien() as $l) {
            if (in_array($l, $coNghia, true)) {
                $ra[$l] = self::duongThe($l, $id, $front);
            }
        }

        return $ra;
    }

    // ---------------------------------------------------------------- ngữ pháp

    /** Bài ngữ pháp được công khai: đã xuất bản, nguồn được phép. */
    public static function cacBai(): Builder
    {
        // Truy vấn con thay cho join: NguPhap::cacBai() lọc deleted_at không ghi tên bảng, join content_sources sẽ trùng tên cột
        return NguPhap::cacBai()->where(fn (Builder $q) => $q->whereNull('grammar_lessons.source_id')
            ->orWhereIn('grammar_lessons.source_id', DB::table('content_sources')->whereIn('commercial_use', self::NGUON_DUOC)->select('id')));
    }

    /**
     * Một bài cho trang bài ở một tiếng (gọi sau App::setLocale). Bài chưa hiện đủ chỉ mang phần mở đầu.
     *
     * @return array<string, mixed>|null
     */
    public static function bai(string $slug, string $tieng): ?array
    {
        $dong = self::cacBai()->where('grammar_lessons.slug', $slug)->first(['grammar_lessons.is_public', 'grammar_lessons.updated_at']);

        if ($dong === null) {
            return null;
        }

        $b = NguPhap::bai($slug);

        if ($b === null) {
            return null;
        }

        $du = (int) $dong->is_public === 1;
        $khoi = $b['blocks'];
        // Tên các phần (tiêu đề h2) của cả bài, để người đọc biết trong app còn những gì; nội dung phần chưa hiện vẫn không ra HTML
        $phan = array_values(array_map(fn (array $k) => ThanBai::boMa(ChuNguPhap::tieuDePhan((string) ($k['x'] ?? ''))),
            array_filter($khoi, fn ($k) => is_array($k) && ($k['t'] ?? null) === 'h2')));
        $conLai = 0;

        if (! $du) {
            [$khoi, $conLai] = self::moDau($khoi);
        }

        $daHien = count($phan) - $conLai;

        $daCongKhai = self::cacBai()->whereIn('grammar_lessons.slug', array_filter([$b['prev']['slug'] ?? null, $b['next']['slug'] ?? null]))
            ->pluck('grammar_lessons.slug')->all();
        $ben = fn (?array $x) => $x !== null && in_array($x['slug'], $daCongKhai, true)
            ? ['url' => self::duongBai($tieng, $x['slug']), 'ten' => MucLucNguPhap::tenGon(ChuNguPhap::tenBai(['title' => $x['title']]), $x['slug'])] : null;

        return [
            'slug' => $b['slug'],
            'ten' => MucLucNguPhap::tenGon(ChuNguPhap::tenBai($b), $b['slug']),
            'level' => $b['level'],
            'chapter' => MucLucNguPhap::cacY((string) ($b['chapter']['name'] ?? ''))[0] ?? null,
            'parts' => array_map(fn (string $ten, int $i) => ['ten' => $ten, 'co' => $i < $daHien], $phan, array_keys($phan)),
            'blocks' => $khoi,
            // Chương khác được nhắc trong bài ("see K20") thành link: chỉ tra khi bài có mã chương
            'chuong' => preg_match('/\bK\d{2}/', (string) json_encode($khoi)) === 1
                ? ThanBai::cacBaiTheoChuong(self::cacBai()->where('grammar_lessons.slug', 'like', 'lw-k%')->pluck('grammar_lessons.slug'), fn (string $s) => self::duongBai($tieng, $s)) : [],
            'full' => $du,
            'rest' => $conLai,
            'machine' => collect($khoi)->contains(fn ($k) => is_array($k) && ($k['mt'] ?? false) === true),
            'prev' => $ben($b['prev']),
            'next' => $ben($b['next']),
            'updated_at' => (int) $dong->updated_at,
        ];
    }

    /**
     * Phần mở đầu: các khối trước tiêu đề h2 thứ hai (bài không có h2 thứ hai: nửa đầu), tối đa MO_DAU_TOI_DA khối.
     * Số thứ hai là số tiêu đề h2 nằm trong phần bị cắt.
     *
     * @param  list<mixed>  $khoi
     * @return array{0: list<mixed>, 1: int}
     */
    public static function moDau(array $khoi): array
    {
        $h2 = array_keys(array_filter($khoi, fn ($k) => is_array($k) && ($k['t'] ?? null) === 'h2'));
        $cat = isset($h2[1]) ? $h2[1] : max(1, intdiv(count($khoi), 2));
        $cat = min($cat, self::MO_DAU_TOI_DA, count($khoi));
        $conLai = count(array_filter($h2, fn (int $i) => $i >= $cat));

        return [array_slice($khoi, 0, $cat), $conLai];
    }

    /**
     * Mục lục theo nhóm: theo cấp rồi theo chương; bài không thuộc chương vào nhóm cuối.
     *
     * @return list<array{ten: string, cap: string|null, bai: list<array{ten: array<string, mixed>, level: string|null, url: string}>}>
     */
    public static function mucLuc(string $tieng): array
    {
        $ds = NguPhap::danhSach();
        $duoc = array_flip(self::cacBai()->pluck('grammar_lessons.slug')->all());
        $chuong = collect($ds['chapters'])->keyBy('code');
        $nhom = [];
        $khac = [];

        foreach ($ds['lessons'] as $b) {
            if (! isset($duoc[$b['slug']])) {
                continue;
            }

            $muc = ['ten' => ChuNguPhap::tenBai($b), 'level' => $b['level'], 'url' => self::duongBai($tieng, $b['slug'])];

            if ($b['chapter'] !== null && $chuong->has($b['chapter'])) {
                $nhom[$b['chapter']][] = $muc;
            } else {
                $khac[] = $muc;
            }
        }

        $ra = [];

        foreach ($chuong as $ma => $c) {
            if (isset($nhom[$ma])) {
                $ra[] = ['ten' => $c['name'], 'cap' => $c['level'], 'bai' => $nhom[$ma]];
            }
        }

        if ($khac !== []) {
            $ra[] = ['ten' => __('Chuyên đề và tra cứu'), 'cap' => null, 'bai' => $khac];
        }

        return $ra;
    }

    // ---------------------------------------------------------------- số liệu

    /** @return array{the: array<string, int>, bai_du: int, bai: int} */
    public static function dem(): array
    {
        $the = [];

        foreach (NgonNgu::giaoDien() as $l) {
            $the[$l] = self::cacTheCoNghia($l)->count();
        }

        return ['the' => $the, 'bai_du' => self::cacBai()->where('grammar_lessons.is_public', 1)->count(), 'bai' => self::cacBai()->count()];
    }
}
