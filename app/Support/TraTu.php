<?php

namespace App\Support;

use App\Models\User;
use App\Support\Hoc\TienDoThe;
use App\Support\TraTu\DangBatQuyTac;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use stdClass;

/**
 * Tra từ: gõ tiếng Đức, Việt, Anh hay Trung, có dấu hay không dấu đều ra. Thứ tự kết quả:
 * đúng dạng từ đã gõ (zahlen ≠ zählen) → đúng dạng khác (số nhiều, dạng chia) → mặt trước trùng khi bỏ dấu →
 * nghĩa trùng → mặt trước bắt đầu bằng chữ gõ → có chứa chữ gõ. Cùng hạng thì Từ vựng trước, chữ ngắn trước.
 */
final class TraTu
{
    public const KET_QUA_TOI_DA = 30;

    /** Số gợi ý tối đa khi gõ sai (G3 tuần 6). */
    public const GOI_Y_TOI_DA = 3;

    /** Cùng cách tách chữ với tachChu ở resources/js/app/components/CauBamDuoc.tsx. */
    public const CHU = "/[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/u";

    /** Chữ đầu có hay không có dấu hai chấm: gõ "a" vẫn tìm cả "ä", và ngược lại (gợi ý khi gõ sai). */
    private const DAU_CHAM = ['a' => ['ä'], 'o' => ['ö'], 'u' => ['ü'], 'ä' => ['a'], 'ö' => ['o'], 'ü' => ['u']];

    /** Kiểu đuôi động từ thường gặp → đuôi nguyên mẫu, để bấm "wohnst" trong câu ra "wohnen" (như Lernbuch). */
    private const DUOI_DONG_TU = [['en', ''], ['e', 'en'], ['st', 'en'], ['t', 'en'], ['te', 'en'], ['n', ''], ['ten', 'en'], ['test', 'en']];

    private const KHONG_KHOP = ['khop' => [], 'buoc' => null, 'lemma' => null, 'note' => null];

    /**
     * $tienDo: lọc theo tiến độ (TienDoThe::LOC). Không có kết quả và không lọc thì kèm gợi ý cho chữ gõ sai.
     *
     * @return array{cards: list<array<string, mixed>>, total: int, suggestions?: list<string>}
     */
    public static function tim(User $user, string $chu, int $toiDa = self::KET_QUA_TOI_DA, ?string $tienDo = null): array
    {
        $thuong = mb_strtolower(trim((string) preg_replace('/\s+/u', ' ', $chu)));
        $cacChu = NoiDung::cacChu($thuong);

        // Một chữ cái Latin thì ra quá nhiều; một chữ Hán thì đã là một từ
        if ($cacChu === [] || (mb_strlen($thuong) < 2 && preg_match('/\p{Han}/u', $thuong) !== 1)) {
            return ['cards' => [], 'total' => 0];
        }

        $dang = self::dangTrungKhop($thuong);
        $q = NoiDung::cacThe($user)->where(function (Builder $w) use ($cacChu, $dang): void {
            $w->where(function (Builder $w) use ($cacChu): void {
                foreach ($cacChu as $tu) {
                    $w->where('cards.search_text', 'like', '%'.NoiDung::choLike($tu).'%');
                }
            });

            if ($dang['ids'] !== []) {
                $w->orWhereIn('cards.id', $dang['ids']);
            }
        });
        TienDoThe::loc($q, $user, $tienDo);

        $tong = (clone $q)->count();

        if ($tong === 0) {
            $goiY = $tienDo === null || $tienDo === '' ? self::goiY($user, $thuong) : [];

            return $goiY !== [] ? ['cards' => [], 'total' => 0, 'suggestions' => $goiY] : ['cards' => [], 'total' => 0];
        }

        [$hang, $thamSo] = self::hang($thuong, $dang);
        $dong = $q->select(NoiDung::cotTomTat())->selectRaw("{$hang} AS hang", $thamSo)
            ->orderBy('hang')->orderByRaw("CASE WHEN cards.collection = 'vocab' THEN 0 ELSE 1 END")->orderByRaw('CHAR_LENGTH(cards.front)')->orderBy('cards.id')
            ->limit($toiDa)->get();

        return ['cards' => self::kemHang(NoiDung::tomTat($dong, $user), $dong), 'total' => $tong];
    }

    /**
     * Bấm một chữ trong câu (giao diện L đợt 18d): tìm thẻ của chữ qua timKhop, gộp thẻ trùng từ thành một mục.
     *
     * @param  bool  $dauCau  chữ đứng đầu câu (viết hoa không nói lên gì)
     * @return array{items: list<array<string, mixed>>, kind: 'ok'|'name'|'none', lemma: ?string, note: ?string} items tối đa 3 mục
     */
    public static function traChu(User $user, string $chu, bool $dauCau = false): array
    {
        $goc = self::chuTrongCau($chu);
        $kq = $goc === '' || mb_strlen($goc) > 120 ? self::KHONG_KHOP : self::timKhop($user, $goc, $dauCau);

        if ($kq['khop'] === []) {
            $ten = $goc !== '' && $kq['lemma'] === null && ! $dauCau && preg_match('/^\p{Lu}/u', $goc) === 1;

            return ['items' => [], 'kind' => $ten ? 'name' : 'none', 'lemma' => $kq['lemma'], 'note' => $kq['note']];
        }

        $khop = $kq['khop'];
        $dong = NoiDung::cacThe($user)->whereIn('cards.id', array_keys($khop))->get(NoiDung::cotTomTat())
            ->sortBy([
                fn ($a, $b) => ($khop[(int) $a->id] === 'lemma' ? 0 : 1) <=> ($khop[(int) $b->id] === 'lemma' ? 0 : 1),
                fn ($a, $b) => ($a->collection === 'vocab' ? 0 : 1) <=> ($b->collection === 'vocab' ? 0 : 1),
                fn ($a, $b) => (int) $a->id <=> (int) $b->id,
            ])->values();

        return ['items' => self::gopThe($user, NoiDung::tomTat($dong, $user)), 'kind' => 'ok', 'lemma' => $kq['lemma'], 'note' => $kq['note']];
    }

    /**
     * Chữ nào trong câu bấm vào thì có nghĩa (docs/viec-tu-kho-bai-doc.md): lời thoại, câu ví dụ, chép chính tả chỉ cho bấm những chữ này. Hỏi theo
     * từ điển chung, không kể thẻ riêng của người học; kết quả mỗi chữ nhớ một ngày.
     *
     * @param  list<string>  $cau
     * @return list<list<int>> mỗi câu: thứ tự (từ 0) của các chữ có nghĩa, đếm như tachChu của CauBamDuoc.tsx
     */
    public static function chuCoNghia(array $cau): array
    {
        $chu = [];
        $khoa = [];

        foreach ($cau as $i => $c) {
            preg_match_all(self::CHU, $c, $m, PREG_OFFSET_CAPTURE);
            $chu[$i] = [];
            foreach ($m[0] as [$tu, $viTri]) {
                if (preg_match('/\p{N}/u', $tu) === 1 || mb_strlen($tu) > 120) {
                    $chu[$i][] = null;

                    continue;
                }
                $k = 'co-nghia:'.md5($tu.'|'.(self::oDauCau($c, $viTri) ? '1' : '0'));
                $khoa[$k] = [$tu, self::oDauCau($c, $viTri)];
                $chu[$i][] = $k;
            }
        }

        $co = $khoa === [] ? [] : Cache::many(array_keys($khoa));
        $moi = [];
        $khach = new User;

        foreach ($khoa as $k => [$tu, $dau]) {
            if (! isset($co[$k])) {
                $co[$k] = $moi[$k] = self::timKhop($khach, $tu, $dau)['khop'] !== [] ? 1 : 0;
            }
        }

        if ($moi !== []) {
            Cache::putMany($moi, 86400);
        }

        return array_values(array_map(fn (array $ds): array => array_keys(array_filter($ds, fn (?string $k) => $k !== null && (int) $co[$k] === 1)), $chu));
    }

    /** Chữ ở vị trí (byte) này đứng đầu câu: viết hoa ở đó không nói lên là tên riêng. */
    public static function oDauCau(string $cau, int $viTri): bool
    {
        return preg_match('/(^|[.!?:]["“”„»«\s–-]*)$/u', substr($cau, 0, $viTri)) === 1;
    }

    /** Chữ bấm trong câu, bỏ dấu câu và số, giữ hoa thường. */
    private static function chuTrongCau(string $chu): string
    {
        return (string) preg_replace('/[^\p{L}\p{M}\-]/u', '', $chu);
    }

    /**
     * Các bước tìm thẻ cho một chữ, dừng ở bước đầu có thẻ xem được: 1 đúng dạng từ; 2 bảng dạng bất quy tắc; 3 bảng động từ;
     * 4 cắt đuôi động từ; 5 cắt đuôi tính từ. Riêng động từ bất quy tắc luôn được cộng vào bước 1 ("weiß" vừa là trắng vừa là wissen).
     *
     * @return array{khop: array<int, string>, buoc: ?int, lemma: ?string, note: ?string} khop: id thẻ → kiểu dạng
     */
    public static function timKhop(User $user, string $chu, bool $dauCau = false): array
    {
        $goc = self::chuTrongCau($chu);
        $tu = mb_strtolower($goc);

        if ($tu === '') {
            return self::KHONG_KHOP;
        }

        $khop = self::xemDuoc($user, self::dangTu([$tu]));

        if ($khop !== []) {
            $dongTu = DangBatQuyTac::dongTu($tu);

            return ['khop' => $khop + ($dongTu !== null ? self::theGoc($user, $dongTu) : []), 'buoc' => 1, 'lemma' => null, 'note' => null];
        }

        $bang = DangBatQuyTac::tra($tu);

        if ($bang !== null) {
            return ['khop' => self::theGoc($user, $bang['lemma']), 'buoc' => 2, ...$bang];
        }

        foreach (self::nguyenMauTheoBang($tu) as $nguyenMau => $theId) {
            $khop = self::theGoc($user, (string) $nguyenMau) + ($theId !== null ? self::xemDuoc($user, [$theId => 'lemma']) : []);

            if ($khop !== []) {
                return ['khop' => $khop, 'buoc' => 3, 'lemma' => (string) $nguyenMau, 'note' => null];
            }
        }

        foreach (self::DUOI_DONG_TU as [$cat, $them]) {
            if (str_ends_with($tu, $cat) && mb_strlen($tu) - mb_strlen($cat) >= 3) {
                $nguyenMau = mb_substr($tu, 0, mb_strlen($tu) - mb_strlen($cat)).$them;

                if (($khop = self::theGoc($user, $nguyenMau)) !== []) {
                    return ['khop' => $khop, 'buoc' => 4, 'lemma' => $nguyenMau, 'note' => null];
                }
            }
        }

        // Tính từ biến cách không bao giờ viết hoa giữa câu: "Müller" không phải "der Müll"
        if ($dauCau || preg_match('/^\p{Lu}/u', $goc) !== 1) {
            foreach (['en', 'er', 'es', 'em', 'e'] as $cat) {
                $than = mb_substr($tu, 0, -mb_strlen($cat));

                if (str_ends_with($tu, $cat) && mb_strlen($than) >= 3 && ($khop = self::theGoc($user, $than, boDanhTu: true)) !== []) {
                    return ['khop' => $khop, 'buoc' => 5, 'lemma' => $than, 'note' => null];
                }
            }
        }

        return self::KHONG_KHOP;
    }

    /** @return array<int, string> thẻ người học xem được có nguyên mẫu đúng bằng chữ này */
    private static function theGoc(User $user, string $tu, bool $boDanhTu = false): array
    {
        return self::xemDuoc($user, array_filter(self::dangTu([$tu]), fn ($kieu) => $kieu === 'lemma'), $boDanhTu);
    }

    /**
     * @param  array<int, string>  $khop
     * @return array<int, string>
     */
    private static function xemDuoc(User $user, array $khop, bool $boDanhTu = false): array
    {
        if ($khop === []) {
            return [];
        }

        $id = NoiDung::cacThe($user)->whereIn('cards.id', array_keys($khop))
            ->when($boDanhTu, fn (Builder $q) => $q->where(fn (Builder $q) => $q->whereNull('cards.pos')->orWhere('cards.pos', '!=', 'noun')))->pluck('cards.id')->all();

        return array_intersect_key($khop, array_flip(array_map(intval(...), $id)));
    }

    /**
     * Nguyên mẫu theo bảng Động từ: dạng du, er, quá khứ (cả khi chia: kamen, kamst → kam), phân từ hai.
     *
     * @return array<string, ?int> nguyên mẫu → id thẻ gắn với động từ
     */
    private static function nguyenMauTheoBang(string $tu): array
    {
        $quaKhu = [$tu];
        foreach (['en', 'st', 't', 'n'] as $cat) {
            if (str_ends_with($tu, $cat) && mb_strlen($tu) - mb_strlen($cat) >= 3) {
                $quaKhu[] = mb_substr($tu, 0, -mb_strlen($cat));
            }
        }

        $ra = [];
        $dong = DB::table('verbs')->where('lang', NoiDung::LANG)->where('status', 'published')->whereNull('deleted_at')
            ->where(fn (Builder $q) => $q->where('form_du', $tu)->orWhere('form_er', $tu)->orWhereIn('preterite', $quaKhu)->orWhere('perfect', 'like', '% '.NoiDung::choLike($tu)))
            ->orderBy('id')->get(['infinitive', 'card_id', 'form_du', 'form_er', 'preterite', 'perfect']);

        foreach ($dong as $d) {
            // Cột không phân biệt dấu ("zahlt" bằng "zählt"): so lại đúng từng chữ
            $dang = array_map(fn ($x) => mb_strtolower((string) $x), [$d->form_du, $d->form_er, last(explode(' ', (string) $d->perfect))]);

            if (in_array($tu, $dang, true) || in_array(mb_strtolower((string) $d->preterite), $quaKhu, true)) {
                $ra[(string) $d->infinitive] ??= $d->card_id !== null ? (int) $d->card_id : null;
            }
        }

        return $ra;
    }

    /**
     * Gộp các thẻ cùng mạo từ và từ (gói khoá học và gói chủ đề có thể cùng một từ) thành một mục: thẻ đại diện là thẻ người học
     * đã có tiến độ, không thì thẻ đứng trước; nghĩa là hợp các nghĩa, bỏ trùng.
     *
     * @param  list<array<string, mixed>>  $the
     * @return list<array<string, mixed>>
     */
    private static function gopThe(User $user, array $the): array
    {
        $nhom = [];
        foreach ($the as $t) {
            $nhom[mb_strtolower($t['article'].' '.$t['word'])][] = $t;
        }

        $nhom = array_slice(array_values($nhom), 0, 3);
        $muc = TienDoThe::muc($user, array_column(array_merge(...$nhom), 'id'));

        return array_map(function (array $ds) use ($muc): array {
            $daiDien = collect($ds)->first(fn (array $t) => isset($muc[$t['id']])) ?? $ds[0];

            if (count($ds) > 1) {
                $nghia = [];
                foreach ($ds as $t) {
                    foreach ((array) $t['meanings'] as $lang => $chu) {
                        $nghia[$lang][] = (string) $chu;
                    }
                }
                $daiDien['meanings'] = (object) array_map(self::gopNghia(...), $nghia);
                $daiDien['forms'] ??= collect($ds)->pluck('forms')->filter()->first();
            }

            return [...$daiDien, 'card_ids' => array_column($ds, 'id')];
        }, $nhom);
    }

    /**
     * "football, soccer" + "football" + "football / soccer" thành "football, soccer"; dấu phẩy trong ngoặc không tách.
     *
     * @param  list<string>  $cacNghia
     */
    private static function gopNghia(array $cacNghia): string
    {
        $ra = [];
        foreach ($cacNghia as $chu) {
            foreach (preg_split('/\s*[,;\/，；、]\s*(?![^(（]*[)）])/u', $chu) ?: [] as $n) {
                $n = trim($n);

                if ($n !== '') {
                    $ra[mb_strtolower($n)] ??= $n;
                }
            }
        }

        return implode(', ', array_slice(array_values($ra), 0, 6));
    }

    /**
     * Gợi ý khi gõ sai một từ tiếng Đức (G3 tuần 6): nguyên mẫu cùng chữ đầu, khoảng cách Levenshtein (bỏ dấu, ß thành ss)
     * không quá 1 (đến 3 chữ), 2 (đến 8 chữ), 3 (dài hơn). Gần nhất trước, Từ vựng trước, chênh độ dài nhỏ trước.
     *
     * @return list<string> tối đa GOI_Y_TOI_DA từ, bỏ mạo từ, không trùng
     */
    public static function goiY(User $user, string $thuong): array
    {
        $tu = NoiDung::catDauCau($thuong);

        if (preg_match('/^(der|die|das|sich)\s+(.+)$/u', $tu, $m) === 1) {
            $tu = $m[2];
        }

        $dai = mb_strlen($tu);

        if ($dai < 3 || $dai > 40 || preg_match('/^[\p{Latin}\-]+$/u', $tu) !== 1) {
            return [];
        }

        $chuan = fn (string $c): string => mb_strtolower(Str::ascii($c));
        $goc = $chuan($tu);
        $n = strlen($goc);
        $nguong = $n <= 3 ? 1 : ($n <= 8 ? 2 : 3);
        $dau = mb_substr($tu, 0, 1);
        $cacDau = array_values(array_unique([$dau, ...(self::DAU_CHAM[$dau] ?? [])]));

        $dong = NoiDung::cacThe($user)->join('word_forms as w', 'w.card_id', '=', 'cards.id')
            ->where('w.lang', NoiDung::LANG)->where('w.kind', 'lemma')
            ->whereRaw('CHAR_LENGTH(w.form) BETWEEN ? AND ?', [max(1, $dai - $nguong), $dai + $nguong])
            ->where(function (Builder $w) use ($cacDau): void {
                foreach ($cacDau as $d) {
                    $w->orWhere('w.form', 'like', NoiDung::choLike($d).'%');
                }
            })
            ->orderBy('cards.id')->limit(3000)
            ->get(['cards.id', 'cards.front', 'cards.article', 'cards.collection', 'w.form']);

        $ung = [];

        foreach ($dong as $d) {
            $kc = levenshtein($goc, $chuan((string) $d->form));

            if ($kc <= $nguong) {
                $ung[] = [$kc, $d->collection === 'vocab' ? 0 : 1, abs(mb_strlen((string) $d->form) - $dai), (int) $d->id,
                    NoiDung::boMaoTu((string) $d->front, $d->article !== null ? (string) $d->article : null)];
            }
        }

        sort($ung);
        $ra = [];

        foreach ($ung as $u) {
            $ra[mb_strtolower($u[4])] ??= $u[4];

            if (count($ra) === self::GOI_Y_TOI_DA) {
                break;
            }
        }

        return array_values($ra);
    }

    /**
     * Thẻ có dạng từ đúng như chữ đã gõ (so khớp từng ký tự, phân biệt ä với a); thử cả khi bỏ mạo từ hay "sich" ở đầu.
     *
     * @return array{ids: list<int>, lemma: list<int>, khac: list<int>}
     */
    private static function dangTrungKhop(string $thuong): array
    {
        $tim = [NoiDung::catDauCau($thuong)];

        if (preg_match('/^(der|die|das|sich)\s+(.+)$/u', $tim[0], $m) === 1) {
            $tim[] = $m[2];
        }

        $khop = self::dangTu($tim);
        $lemma = array_keys(array_filter($khop, fn ($k) => $k === 'lemma'));
        $khac = array_keys(array_filter($khop, fn ($k) => $k !== 'lemma'));

        return ['ids' => [...$lemma, ...$khac], 'lemma' => $lemma, 'khac' => $khac];
    }

    /**
     * @param  list<string>  $dang
     * @return array<int, string> id thẻ → kiểu dạng tốt nhất (lemma trước)
     */
    private static function dangTu(array $dang): array
    {
        $dang = array_values(array_filter($dang, fn ($d) => $d !== '' && mb_strlen($d) <= 120));

        if ($dang === []) {
            return [];
        }

        $ra = [];
        foreach (DB::table('word_forms')->where('lang', NoiDung::LANG)->whereIn('form', $dang)->get(['card_id', 'kind']) as $d) {
            $id = (int) $d->card_id;
            $ra[$id] = ($ra[$id] ?? null) === 'lemma' ? 'lemma' : (string) $d->kind;
        }

        return $ra;
    }

    /**
     * Biểu thức SQL tính hạng kết quả (số nhỏ đứng trước) và tham số của nó.
     *
     * @param  array{ids: list<int>, lemma: list<int>, khac: list<int>}  $dang
     * @return array{string, list<int|string>}
     */
    private static function hang(string $thuong, array $dang): array
    {
        $khi = [];
        $thamSo = [];

        foreach (['lemma' => 0, 'khac' => 1] as $k => $so) {
            if ($dang[$k] !== []) {
                $khi[] = 'WHEN cards.id IN ('.implode(', ', array_fill(0, count($dang[$k]), '?')).") THEN {$so}";
                array_push($thamSo, ...$dang[$k]);
            }
        }

        $like = NoiDung::choLike($thuong);
        // Collation utf8mb4_unicode_ci không phân biệt hoa thường và dấu: "zahlen" bằng "zählen", "banh mi" bằng "bánh mì"
        $khi[] = 'WHEN cards.front = ? OR cards.front = ? OR cards.front = ? OR cards.front = ? THEN 2';
        array_push($thamSo, $thuong, "der {$thuong}", "die {$thuong}", "das {$thuong}");
        $khi[] = 'WHEN EXISTS (SELECT 1 FROM card_translations ct WHERE ct.card_id = cards.id AND (ct.meaning = ? OR ct.meaning = ? '
            .'OR ct.meaning LIKE ? OR ct.meaning LIKE ? OR ct.meaning LIKE ? OR ct.meaning LIKE ?)) THEN 3';
        array_push($thamSo, $thuong, "to {$thuong}", "{$like},%", "{$like} (%", "{$like};%", "to {$like},%");
        $khi[] = 'WHEN cards.front LIKE ? OR cards.front LIKE ? OR cards.front LIKE ? OR cards.front LIKE ? THEN 4';
        array_push($thamSo, "{$like}%", "der {$like}%", "die {$like}%", "das {$like}%");

        return ['CASE '.implode(' ', $khi).' ELSE 5 END', $thamSo];
    }

    /**
     * Gắn hạng khớp vào kết quả: 'exact' (đúng dạng từ), 'form' (dạng khác), 'close' (gần đúng), 'contains'.
     *
     * @param  list<array<string, mixed>>  $the
     * @param  iterable<stdClass>  $dong
     * @return list<array<string, mixed>>
     */
    private static function kemHang(array $the, iterable $dong): array
    {
        $hang = [];
        foreach ($dong as $d) {
            $hang[(int) $d->id] = (int) $d->hang;
        }

        return array_map(fn (array $t) => [...$t, 'match' => match ($hang[$t['id']] ?? 5) {
            0 => 'exact',
            1 => 'form',
            2, 3 => 'close',
            default => 'contains',
        }], $the);
    }
}
