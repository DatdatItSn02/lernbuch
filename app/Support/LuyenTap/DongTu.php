<?php

namespace App\Support\LuyenTap;

use App\Support\AmThanh;
use App\Support\BanDichAnh;
use App\Support\NoiDung;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use stdClass;

/**
 * Bảng động từ và luyện chia động từ theo Lernbuch (/verbs, /verbs/drill): tìm theo nguyên mẫu hoặc nghĩa (không cần dấu),
 * lọc cấp và động từ tách; câu luyện hỏi một dạng (du, er, Präteritum, Perfekt, hoặc một ngôi ở một thì).
 */
final class DongTu
{
    public const MOI_TRANG = 24;

    public const N_TOI_THIEU = 3;

    public const N_TOI_DA = 40;

    /** Một cấp có chừng này động từ trở lên mới mở sẵn được: C1 chỉ có vài từ, mở sẵn thì gần như trống. */
    public const DU_DE_MO = 20;

    /** Dạng hỏi khi luyện: cột → nhãn (Lernbuch: forms). */
    private const DANG = ['du' => ['form_du', 'du'], 'er' => ['form_er', 'er / sie / es'], 'prat' => ['preterite', 'Präteritum (er)'], 'perf' => ['perfect', 'Perfekt (er)']];

    /** Thì trong bảng chia: khoá → tên. */
    private const THI = ['pres' => 'Präsens', 'prat' => 'Präteritum', 'perf' => 'Perfekt'];

    /** Ngôi theo thứ tự của bảng chia. */
    private const NGOI = ['ich', 'du', 'er / sie / es', 'wir', 'ihr', 'sie / Sie'];

    public static function cacDongTu(): Builder
    {
        return DB::table('verbs')->where('lang', NoiDung::LANG)->where('status', 'published')->whereNull('deleted_at');
    }

    /** Cột của bảng động từ đủ cho ba dạng chính trên thẻ (gói tải nhiều thẻ không kéo theo bảng chia). */
    private const COT_GON = ['id', 'card_id', 'infinitive', 'form_er', 'preterite', 'perfect'];

    /**
     * Dòng động từ của từng thẻ (G3 tuần 6): nối bằng card_id trước; không có thì khớp nguyên mẫu (bỏ "sich " ở đầu) với
     * mặt trước của thẻ loại từ verb, sepverb. Nhiều dòng thì lấy id nhỏ nhất. $du: lấy mọi cột (bảng chia ở trang thẻ).
     *
     * @param  iterable<stdClass>  $the  dòng thẻ có id, front, pos
     * @return array<int, stdClass> id thẻ → dòng verbs
     */
    public static function cuaThe(iterable $the, bool $du = false): array
    {
        $ids = [];
        $goc = [];

        foreach ($the as $t) {
            $id = (int) $t->id;
            $ids[] = $id;

            if (in_array($t->pos ?? null, ['verb', 'sepverb'], true)) {
                $goc[$id] = self::boSich((string) $t->front);
            }
        }

        if ($ids === []) {
            return [];
        }

        $ten = [];

        foreach ($goc as $g) {
            if ($g !== '') {
                array_push($ten, $g, 'sich '.$g);
            }
        }

        $ten = array_values(array_unique($ten));
        $dong = self::cacDongTu()
            ->where(fn (Builder $w) => $w->whereIn('card_id', $ids)->when($ten !== [], fn (Builder $q) => $q->orWhereIn('infinitive', $ten)))
            ->orderBy('id')->get($du ? ['*'] : self::COT_GON);

        $theoThe = [];
        $theoTen = [];

        foreach ($dong as $v) {
            if ($v->card_id !== null) {
                $theoThe[(int) $v->card_id] ??= $v;
            }

            $theoTen[self::boSich((string) $v->infinitive)] ??= $v;
        }

        $ra = [];

        foreach ($ids as $id) {
            $v = $theoThe[$id] ?? (isset($goc[$id]) ? ($theoTen[$goc[$id]] ?? null) : null);

            if ($v !== null) {
                $ra[$id] = $v;
            }
        }

        return $ra;
    }

    private static function boSich(string $chu): string
    {
        return (string) preg_replace('/^sich\s+/u', '', mb_strtolower(trim($chu)));
    }

    /**
     * Số động từ của từng cấp có động từ, từ thấp lên cao (giao diện L đợt 27i).
     *
     * @return array<int, int> cấp → số động từ
     */
    public static function soTheoCap(): array
    {
        $so = [];

        foreach (self::cacDongTu()->whereBetween('level', [1, 6])->groupBy('level')->orderBy('level')->selectRaw('level, COUNT(*) AS so')->get() as $d) {
            $so[(int) $d->level] = (int) $d->so;
        }

        return $so;
    }

    /**
     * Cấp mở sẵn của bảng động từ: trình độ đang học, cấp đó ít động từ quá thì cấp gần nhất phía dưới; chưa chọn trình độ thì cấp thấp
     * nhất. Không cấp nào đủ DU_DE_MO động từ thì null: mọi cấp.
     *
     * @param  array<int, int>  $soTheoCap
     */
    public static function capMoSan(array $soTheoCap, ?int $dangHoc): ?int
    {
        $du = array_keys(array_filter($soTheoCap, fn (int $so) => $so >= self::DU_DE_MO));
        $toi = $dangHoc === null ? [] : array_filter($du, fn (int $cap) => $cap <= $dangHoc);

        return $toi !== [] ? max($toi) : ($du[0] ?? null);
    }

    /**
     * Một trang bảng động từ, theo thứ tự chữ cái. Tìm: mọi chữ gõ đều có trong nguyên mẫu hoặc nghĩa, không phân biệt dấu.
     *
     * @param  list<int>  $cap
     * @return array{verbs: list<array<string, mixed>>, total: int}
     */
    public static function danhSach(string $tim, array $cap, bool $chiTach, int $trang): array
    {
        $q = self::cacDongTu();

        if ($cap !== []) {
            $q->whereIn('level', $cap);
        }

        if ($chiTach) {
            $q->where('is_separable', 1);
        }

        $cacChu = array_map(fn (string $c) => self::boDau($c), NoiDung::cacChu($tim));
        $khop = [];

        foreach ($q->get(['id', 'infinitive', 'meanings']) as $v) {
            $nghia = json_decode((string) $v->meanings, true);
            $chu = mb_strtolower((string) $v->infinitive.' '.implode(' ', is_array($nghia) ? array_filter($nghia, 'is_string') : []));
            // Gõ "zahlen" hay "zaehlen" đều ra "zählen": so với cả hai cách bỏ dấu
            $boDau = self::boDau($chu).' '.mb_strtolower(Str::ascii($chu, 'de'));
            $du = true;

            foreach ($cacChu as $c) {
                $du = $du && str_contains($boDau, $c);
            }

            if ($du) {
                $khop[] = ['id' => (int) $v->id, 'key' => self::boDau((string) $v->infinitive), 'inf' => (string) $v->infinitive];
            }
        }

        usort($khop, fn (array $a, array $b) => [$a['key'], $a['inf']] <=> [$b['key'], $b['inf']]);
        $ids = array_column(array_slice($khop, ($trang - 1) * self::MOI_TRANG, self::MOI_TRANG), 'id');
        $dong = $ids === [] ? collect() : self::cacDongTu()->whereIn('id', $ids)->get()->keyBy('id');
        $dich = BanDichAnh::nap($dong->flatMap(function (stdClass $v): array {
            $them = self::themDongTu($v->extra);

            return [$them['note'], ...array_column($them['patterns'], 'meaning')];
        }));

        return [
            'verbs' => array_values(array_map(fn (int $id) => self::mot($dong[$id], $dich), array_filter($ids, fn (int $id) => isset($dong[$id])))),
            'total' => count($khop),
        ];
    }

    /**
     * @param  BanDichAnh  $dich  bản dịch của ghi chú và nghĩa mẫu giới từ (dữ liệu gốc bằng tiếng Anh) theo tiếng giao diện
     * @return array<string, mixed>
     */
    public static function mot(stdClass $v, BanDichAnh $dich): array
    {
        $chia = $v->conjugation !== null ? json_decode((string) $v->conjugation, true) : null;
        $nghia = $v->meanings !== null ? json_decode((string) $v->meanings, true) : null;
        $them = self::themDongTu($v->extra ?? null);
        $them['note'] = $dich->chu($them['note']);
        $them['patterns'] = array_map(fn (array $m) => isset($m['meaning']) ? [...$m, 'meaning' => (string) $dich->chu($m['meaning'])] : $m, $them['patterns']);

        return [
            'id' => (int) $v->id,
            'infinitive' => (string) $v->infinitive,
            'level' => NoiDung::CAP[(int) $v->level] ?? null,
            'is_separable' => (bool) $v->is_separable,
            'prefix' => $v->prefix !== null ? (string) $v->prefix : null,
            'auxiliary' => $v->auxiliary !== null ? (string) $v->auxiliary : null,
            'form_du' => $v->form_du !== null ? (string) $v->form_du : null,
            'form_er' => $v->form_er !== null ? (string) $v->form_er : null,
            'preterite' => $v->preterite !== null ? (string) $v->preterite : null,
            'perfect' => $v->perfect !== null ? (string) $v->perfect : null,
            'meanings' => (object) (is_array($nghia) ? array_filter($nghia, 'is_string') : []),
            'conjugation' => is_array($chia) ? $chia : null,
            'card_id' => $v->card_id !== null ? (int) $v->card_id : null,
            ...$them,
        ];
    }

    /**
     * Đức–Anh đợt 11: câu ví dụ, ghi chú ngữ pháp, mẫu giới từ trong verbs.extra; null hay hỏng thì giá trị mặc định.
     *
     * @return array{example: array{de: string, en: string|null, vi?: string}|null, note: string|null, patterns: list<array<string, string>>}
     */
    public static function themDongTu(mixed $extra): array
    {
        $x = is_string($extra) ? json_decode($extra, true) : null;
        $x = is_array($x) ? $x : [];
        $vd = is_array($x['example'] ?? null) && is_string($x['example']['de'] ?? null) && $x['example']['de'] !== ''
            ? ['de' => $x['example']['de'], 'en' => is_string($x['example']['en'] ?? null) ? $x['example']['en'] : null,
                ...(is_string($x['example']['vi'] ?? null) ? ['vi' => $x['example']['vi']] : [])] : null;
        $mau = [];

        foreach (is_array($x['patterns'] ?? null) ? $x['patterns'] : [] as $m) {
            if (is_array($m) && is_string($m['pattern'] ?? null)) {
                $mau[] = array_filter($m, fn ($v, $k) => is_string($k) && is_string($v), ARRAY_FILTER_USE_BOTH);
            }
        }

        return ['example' => $vd, 'note' => is_string($x['note'] ?? null) && $x['note'] !== '' ? $x['note'] : null, 'patterns' => $mau];
    }

    /**
     * Câu luyện chia (Lernbuch /verbs/drill): mỗi động từ một câu; nửa số câu (khi có bảng chia) hỏi một ngôi ở một thì.
     *
     * @param  list<int>  $cap
     * @return list<array<string, mixed>>
     */
    public static function luyen(array $cap, bool $chiTach, int $n): array
    {
        $n = max(self::N_TOI_THIEU, min(self::N_TOI_DA, $n));
        $q = self::cacDongTu()->whereNotNull('form_du')->whereNotNull('form_er')->whereNotNull('preterite')->whereNotNull('perfect');

        if ($cap !== []) {
            $q->whereIn('level', $cap);
        }

        if ($chiTach) {
            $q->where('is_separable', 1);
        }

        $dong = $q->inRandomOrder()->limit($n)->get();
        $audio = AmThanh::diaChi($dong->mapWithKeys(fn (stdClass $v) => [(int) $v->id => (string) $v->infinitive])->all());
        $ra = [];

        foreach ($dong as $v) {
            $dang = array_rand(self::DANG);
            [$cot, $nhan] = self::DANG[$dang];
            $dapAn = self::tachCach((string) $v->{$cot});
            $chia = $v->conjugation !== null ? json_decode((string) $v->conjugation, true) : null;

            if (is_array($chia) && mt_rand(0, 1) === 1) {
                $thi = array_rand(self::THI);
                $ngoi = mt_rand(0, 5);
                $o = $chia[$thi][$ngoi] ?? null;

                if (is_string($o) && trim($o) !== '') {
                    [$dang, $nhan, $dapAn] = [$thi.$ngoi, self::NGOI[$ngoi].' · '.self::THI[$thi], [trim($o)]];
                }
            }

            $nghia = $v->meanings !== null ? json_decode((string) $v->meanings, true) : null;
            $ra[] = [
                'sig' => 'v:'.$v->infinitive.':'.$dang,
                'kind' => 'fill',
                'prompt' => $v->infinitive.' → '.$nhan,
                'answers' => $dapAn,
                'explanation' => implode(' · ', [$v->form_du, $v->form_er, $v->preterite, $v->perfect]),
                'meanings' => (object) (is_array($nghia) ? array_filter($nghia, 'is_string') : []),
                'verb' => (string) $v->infinitive,
                'audio' => $audio[(int) $v->id] ?? null,
            ];
        }

        return $ra;
    }

    /**
     * Đáp án của một câu luyện chia theo mã câu "v:nguyên mẫu:dạng" (máy chủ chấm lại); mã sai hay động từ không còn thì null.
     *
     * @return list<string>|null
     */
    public static function dapAnLuyen(string $sig): ?array
    {
        if (preg_match('/^v:(.+):(du|er|prat|perf|(?:pres|prat|perf)[0-5])$/u', $sig, $m) !== 1) {
            return null;
        }

        $v = self::cacDongTu()->where('infinitive', $m[1])->first(['form_du', 'form_er', 'preterite', 'perfect', 'conjugation']);

        if ($v === null) {
            return null;
        }

        if (isset(self::DANG[$m[2]])) {
            $o = $v->{self::DANG[$m[2]][0]};

            return $o !== null && trim((string) $o) !== '' ? self::tachCach((string) $o) : null;
        }

        $chia = $v->conjugation !== null ? json_decode((string) $v->conjugation, true) : null;
        $o = is_array($chia) ? ($chia[substr($m[2], 0, -1)][(int) substr($m[2], -1)] ?? null) : null;

        return is_string($o) && trim($o) !== '' ? [trim($o)] : null;
    }

    /** "las / lasen" → ["las", "lasen"] (Lernbuch: tách theo dấu gạch chéo). @return list<string> */
    private static function tachCach(string $dang): array
    {
        $ds = array_values(array_filter(array_map('trim', preg_split('/\s*\/\s*/u', $dang) ?: []), fn (string $x) => $x !== ''));

        return $ds !== [] ? $ds : [$dang];
    }

    /** Viết thường, bỏ dấu (ä → a, ß → ss, đ → d). */
    private static function boDau(string $chu): string
    {
        return mb_strtolower(Str::ascii(mb_strtolower($chu)));
    }
}
