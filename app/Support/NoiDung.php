<?php

namespace App\Support;

use App\Models\User;
use App\Support\Ai\GiaiThichTu;
use App\Support\AnhTu\KhoAnhTu;
use App\Support\Hoc\TienDoThe;
use App\Support\LuyenTap\DongTu;
use App\Support\Nghe\RutTu;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use stdClass;

/**
 * Đọc nội dung học (thẻ, chủ đề, loại thẻ) cho API. Chỉ nội dung đã xuất bản; thẻ riêng của người dùng (G5) chỉ chủ của nó thấy.
 * Tên theo ngôn ngữ giao diện của người học, thiếu bản dịch thì dùng tiếng Việt.
 */
final class NoiDung
{
    /** Ngôn ngữ đang học (G1 có một khoá học: tiếng Đức). */
    public const LANG = 'de';

    public const MOI_TRANG = 20;

    /** Mã cấp 1–6 = A1–C2; 0 = chưa xếp cấp. */
    public const CAP = [1 => 'A1', 2 => 'A2', 3 => 'B1', 4 => 'B2', 5 => 'C1', 6 => 'C2'];

    public const MAO_TU = ['der', 'die', 'das'];

    /** Sắc thái của thẻ (cột extra.register, chữ Việt từ Lernbuch) → mã gửi cho app (G3 tuần 6). */
    public const SAC_THAI = ['trang trọng' => 'formal', 'thân mật' => 'informal'];

    /** Thẻ người này được xem: thẻ hệ thống đã xuất bản, và thẻ riêng của chính họ. */
    public static function cacThe(User $user): Builder
    {
        return DB::table('cards')->where('cards.lang', self::LANG)->where('cards.status', 'published')->whereNull('cards.deleted_at')
            ->where(fn (Builder $q) => $q->whereNull('cards.owner_user_id')->orWhere('cards.owner_user_id', $user->id));
    }

    /** Thứ tự thẻ trong một chủ đề, như Lernbuch: có cấp trước, cấp thấp trước, rồi theo thứ tự nhập. */
    public static function xepThe(Builder $q): Builder
    {
        return $q->orderByRaw('cards.level IS NULL')->orderBy('cards.level_min')->orderBy('cards.id');
    }

    public static function cacChuDe(): Builder
    {
        return DB::table('topics')->where('topics.lang', self::LANG)->where('topics.status', 'published')->whereNull('topics.deleted_at');
    }

    /**
     * Lọc theo cấp: thẻ có cấp mà khoảng cấp chứa một trong các cấp chọn; 0 là thẻ chưa xếp cấp.
     *
     * @param  list<int>  $cap
     */
    public static function locCap(Builder $q, array $cap): Builder
    {
        if ($cap === []) {
            return $q;
        }

        return $q->where(function (Builder $q) use ($cap): void {
            foreach ($cap as $c) {
                $c === 0
                    ? $q->orWhereNull('cards.level')
                    : $q->orWhere(fn (Builder $q) => $q->whereNotNull('cards.level')->where('cards.level_min', '<=', $c)->where('cards.level_max', '>=', $c));
            }
        });
    }

    /**
     * Tìm trong chủ đề hay sổ tay: mọi chữ gõ vào đều phải có trong search_text (đã có bản bỏ dấu); so khớp không phân biệt hoa thường, dấu.
     */
    public static function locChu(Builder $q, ?string $chu): Builder
    {
        foreach (self::cacChu($chu) as $tu) {
            $q->where('cards.search_text', 'like', '%'.self::choLike($tu).'%');
        }

        return $q;
    }

    /**
     * Chữ để tìm của một thẻ (cột search_text): mặt trước, dạng từ và nghĩa, viết thường; thêm bản bỏ dấu
     * (gõ "banh mi", "brotchen") và bản viết ä, ö, ü, ß thành ae, oe, ue, ss ("broetchen").
     *
     * @param  array<string, string>  $nghia
     */
    public static function chuTim(string $front, ?string $forms, array $nghia): string
    {
        $chuDuc = mb_strtolower(implode(' ', array_filter([$front, $forms !== '–' ? $forms : null], fn ($v) => $v !== null && $v !== '')));
        $chu = mb_strtolower(implode(' ', array_filter([$chuDuc, ...array_values($nghia)], fn ($v) => $v !== '')));
        $boDau = [mb_strtolower(Str::ascii($chu))];

        if (preg_match('/[äöüß]/u', $chuDuc) === 1) {
            $boDau[] = mb_strtolower(Str::ascii($chuDuc, 'de'));
        }

        $ds = array_values(array_unique(array_filter([$chu, ...$boDau], fn ($v) => trim($v) !== '')));

        return Str::limit(trim(implode(' ', array_map('trim', $ds))), 1500, '');
    }

    /** @return list<string> tối đa 6 chữ, viết thường */
    public static function cacChu(?string $chu): array
    {
        $ds = preg_split('/\s+/u', mb_strtolower(trim((string) $chu)), -1, PREG_SPLIT_NO_EMPTY) ?: [];

        return array_slice(array_values(array_unique($ds)), 0, 6);
    }

    /** Bỏ khoảng trắng và dấu câu ở hai đầu ("Brötchen," → "Brötchen"), theo ký tự Unicode chứ không theo byte. */
    public static function catDauCau(string $chu): string
    {
        return (string) preg_replace('/^[\s.,;:!?…"\'«»„“”]+|[\s.,;:!?…"\'«»„“”]+$/u', '', $chu);
    }

    /** Thoát % _ \ để chữ người dùng gõ không thành ký tự đại diện của LIKE. */
    public static function choLike(string $chu): string
    {
        return addcslashes($chu, '%_\\');
    }

    /** Đếm thẻ theo cấp (1–6 và 0 = chưa xếp); thẻ có khoảng cấp được đếm ở mọi cấp trong khoảng. @return list<array{level: int, count: int}> */
    public static function demTheoCap(Builder $q): array
    {
        $cot = ['SUM(CASE WHEN cards.level IS NULL THEN 1 ELSE 0 END) AS c0'];

        foreach (array_keys(self::CAP) as $c) {
            $cot[] = "SUM(CASE WHEN cards.level IS NOT NULL AND cards.level_min <= {$c} AND cards.level_max >= {$c} THEN 1 ELSE 0 END) AS c{$c}";
        }

        $dem = (array) (clone $q)->selectRaw(implode(', ', $cot))->first();
        $ra = [];

        foreach ([...array_keys(self::CAP), 0] as $c) {
            if ((int) ($dem["c{$c}"] ?? 0) > 0) {
                $ra[] = ['level' => $c, 'count' => (int) $dem["c{$c}"]];
            }
        }

        return $ra;
    }

    /** @return list<array{pos: string, count: int}> nhiều thẻ trước */
    public static function demTheoLoaiTu(Builder $q): array
    {
        return (clone $q)->whereNotNull('cards.pos')->selectRaw('cards.pos AS pos, COUNT(*) AS n')->groupBy('cards.pos')->orderByDesc('n')->orderBy('pos')->get()
            ->map(fn ($d) => ['pos' => (string) $d->pos, 'count' => (int) $d->n])->values()->all();
    }

    /**
     * Nghĩa chính của một thẻ (Đức–Anh đợt 1): tiếng giao diện, rồi tiếng Anh, rồi tiếng Việt, rồi nghĩa đầu tiên có.
     * Thẻ Đức–Anh chỉ có nghĩa tiếng Anh nên giao diện tiếng Việt cũng hiện tiếng Anh.
     *
     * @param  array<string, string>  $nghia  tiếng => nghĩa
     */
    public static function nghiaChinh(array $nghia, ?string $tieng = null): string
    {
        $l = self::tiengChinh($nghia, $tieng);

        return $l !== null ? (string) $nghia[$l] : '';
    }

    /**
     * Tiếng của nghĩa chính (nghiaChinh); thẻ không có nghĩa nào thì null.
     *
     * @param  array<string, string>  $nghia  tiếng => nghĩa
     */
    public static function tiengChinh(array $nghia, ?string $tieng = null): ?string
    {
        foreach (array_unique([$tieng ?? App::getLocale(), 'en', 'vi', ...array_keys($nghia)]) as $l) {
            if (isset($nghia[$l]) && trim((string) $nghia[$l]) !== '') {
                return (string) $l;
            }
        }

        return null;
    }

    /**
     * Xếp câu ví dụ của một thẻ theo tiếng giao diện: câu có bản dịch tiếng đó đứng trước, trong mỗi nhóm giữ thứ tự cũ (sort). Thẻ có
     * câu dịch tiếng Anh và câu dịch tiếng Việt thì mỗi người gặp câu mình đọc được bản dịch.
     *
     * @param  iterable<stdClass>  $cau  dòng card_examples có cột translations, đã theo sort
     * @return list<stdClass>
     */
    public static function xepViDu(iterable $cau, ?string $tieng = null): array
    {
        $tieng ??= App::getLocale();
        $co = $khong = [];

        foreach ($cau as $c) {
            $dich = is_string($c->translations) ? json_decode($c->translations, true) : null;

            if (is_array($dich) && is_string($dich[$tieng] ?? null) && trim($dich[$tieng]) !== '') {
                $co[] = $c;
            } else {
                $khong[] = $c;
            }
        }

        return [...$co, ...$khong];
    }

    public static function tenTheoNgonNgu(?string $vi, ?string $en): string
    {
        return App::getLocale() === 'en' && filled($en) ? (string) $en : (string) $vi;
    }

    /** @return array{code: string, name: string} */
    public static function boThe(string $ma): array
    {
        $ten = DB::table('card_collections')->where('code', $ma)->first(['name_vi', 'name_en']);

        return ['code' => $ma, 'name' => $ten !== null ? self::tenTheoNgonNgu($ten->name_vi, $ten->name_en) : $ma];
    }

    /** @return array{slug: string, name: string} */
    public static function tenGon(stdClass $t): array
    {
        return ['slug' => (string) $t->slug, 'name' => self::tenTheoNgonNgu($t->name_vi, $t->name_en)];
    }

    /** "A1", "A1–B2"; null khi chưa xếp cấp. */
    public static function chuCap(stdClass $t): ?string
    {
        if ($t->level === null) {
            return null;
        }

        $thap = self::CAP[(int) $t->level_min] ?? self::CAP[(int) $t->level] ?? null;
        $cao = self::CAP[(int) $t->level_max] ?? null;

        return $thap === null ? null : ($cao === null || $cao === $thap ? $thap : "{$thap}–{$cao}");
    }

    /** Mặt trước bỏ mạo từ đứng đầu (để tô màu mạo từ riêng): "der Gruß" → "Gruß". Không có mạo từ thì giữ nguyên. */
    public static function boMaoTu(string $front, ?string $article): string
    {
        return $article !== null && str_starts_with($front, $article.' ') ? mb_substr($front, mb_strlen($article) + 1) : $front;
    }

    /**
     * Tóm tắt thẻ cho danh sách: mặt trước, mạo từ, loại từ, dạng, cấp, hình, nghĩa các thứ tiếng, đã đánh dấu sao chưa.
     *
     * @param  iterable<stdClass>  $the
     * @return list<array<string, mixed>>
     */
    public static function tomTat(iterable $the, User $user): array
    {
        $ds = [];

        foreach ($the as $t) {
            $ds[(int) $t->id] = $t;
        }

        if ($ds === []) {
            return [];
        }

        $ids = array_keys($ds);
        [$nghia, $giai] = self::nghiaVaGiaiThich($ids);
        $audio = AmThanh::diaChi(array_map(fn (stdClass $t) => (string) $t->front, $ds));
        $dongTu = DongTu::cuaThe($ds);
        $muc = TienDoThe::muc($user, $ids);
        $sao = DB::table('user_card_notes')->where('user_id', $user->id)->whereIn('card_id', $ids)->where('is_starred', 1)->pluck('card_id')
            ->map(fn ($v) => (int) $v)->flip()->all();
        // Từ nào AI đã giải thích và lưu cho mọi người: mở ra xem không trừ lượt AI (thẻ tự viết không có)
        $aiCoSan = GiaiThichTu::coSan(array_map(fn (stdClass $t) => ['front' => (string) $t->front, 'meanings' => $nghia[(int) $t->id] ?? []],
            array_filter($ds, fn (stdClass $t) => ($t->owner_user_id ?? null) === null)));
        $ra = [];

        foreach ($ds as $id => $t) {
            $ra[] = [
                'id' => $id,
                'collection' => (string) $t->collection,
                ...self::matTruoc($t),
                'pos' => $t->pos !== null ? (string) $t->pos : null,
                'forms' => $t->forms !== null ? (string) $t->forms : null,
                'level' => self::chuCap($t),
                'image' => $t->image !== null ? (string) $t->image : null,
                // Giao diện L, đợt 14: ảnh chụp thật (mã p-…, docs/ke-hoach-anh-tu-vung.md): ảnh thẻ 4:3 và ảnh nhỏ vuông; chỉ có khi thẻ có ảnh
                ...(($anh = KhoAnhTu::url((string) $t->image)) !== null ? ['image_url' => $anh, 'image_thumb' => KhoAnhTu::url((string) $t->image, true)] : []),
                'meanings' => (object) ($nghia[$id] ?? []),
                // File đọc tạo sẵn (AmThanh); null thì app tự tính địa chỉ hoặc đọc bằng giọng của máy
                'audio' => $audio[$id] ?? null,
                'starred' => isset($sao[$id]),
                // G3 tuần 6: chỉ có khi áp dụng, để danh sách cũ không đổi
                ...(isset($dongTu[$id]) && (string) $dongTu[$id]->perfect !== '' ? ['stems' => [
                    'er' => self::khacRong($dongTu[$id]->form_er),
                    'prat' => self::khacRong($dongTu[$id]->preterite),
                    'perf' => (string) $dongTu[$id]->perfect,
                ]] : []),
                ...(($sac = self::sacThai($t->extra ?? null)) !== null ? ['register' => $sac] : []),
                // Đức–Anh đợt 1: phiên âm IPA, chỉ có khi thẻ có
                ...(($ipa = self::ipa($t->extra ?? null)) !== null ? ['ipa' => $ipa] : []),
                // Hoàn thiện A1, A2 chặng 3: mẹo giống từ (dạng mã, app viết thành câu), chỉ có khi thẻ có
                ...(($meo = MeoGiong::cuaExtra($t->extra ?? null)) !== null ? ['gender_tip' => $meo] : []),
                // Việc từ, nghe, đọc C2: lời giải thích theo tiếng giao diện, chỉ có khi thẻ có
                ...(isset($giai[$id]) ? ['explain' => $giai[$id]] : []),
                // 01/01/2027: đã có lời giải thích AI lưu sẵn theo tiếng giao diện, xem miễn phí; chỉ có khi đúng
                ...(isset($aiCoSan[$id]) ? ['ai_explained' => true] : []),
                ...(isset($muc[$id]) ? ['box' => $muc[$id]] : []),
                // G5 tuần 1: thẻ tự viết của người học (chỉ chủ thẻ thấy)
                ...(($t->owner_user_id ?? null) !== null ? ['own' => true] : []),
                // G5 tuần 4: thẻ AI rút từ bài nghe, chưa sửa lần nào (nhãn "AI, chưa duyệt")
                ...(($t->owner_user_id ?? null) !== null && RutTu::laThe($t->extra ?? null) ? ['ai' => true] : []),
            ];
        }

        return $ra;
    }

    /** Mã sắc thái của thẻ từ cột extra (JSON): 'formal', 'informal'; không có hoặc không nhận ra thì null. */
    /** Phiên âm IPA trong cards.extra (Đức–Anh đợt 1); không có thì null. */
    public static function ipa(mixed $extra): ?string
    {
        $du = is_string($extra) ? json_decode($extra, true) : $extra;
        $ipa = is_array($du) && ! array_is_list($du) ? ($du['ipa'] ?? null) : null;

        return is_string($ipa) && trim($ipa) !== '' ? trim($ipa) : null;
    }

    public static function sacThai(mixed $extra): ?string
    {
        $du = is_string($extra) ? json_decode($extra, true) : null;
        $reg = is_array($du) && ! array_is_list($du) ? ($du['register'] ?? null) : null;

        return is_string($reg) ? (self::SAC_THAI[mb_strtolower(trim($reg))] ?? null) : null;
    }

    private static function khacRong(mixed $chu): ?string
    {
        return $chu !== null && (string) $chu !== '' ? (string) $chu : null;
    }

    /**
     * Mặt trước tách mạo từ để app tô màu. Mạo từ chỉ đưa ra khi nó đứng đầu mặt trước ("der Gruß");
     * câu như "Das ist nett." không có mạo từ.
     *
     * @return array{front: string, article: string|null, word: string, gender: string|null}
     */
    public static function matTruoc(stdClass $t): array
    {
        $article = in_array($t->article, self::MAO_TU, true) ? (string) $t->article : null;
        $front = (string) $t->front;
        $coMaoTu = $article !== null && str_starts_with($front, $article.' ');

        return [
            'front' => $front,
            'article' => $coMaoTu ? $article : null,
            'word' => $coMaoTu ? self::boMaoTu($front, $article) : $front,
            'gender' => $coMaoTu && $t->gender !== null ? (string) $t->gender : null,
        ];
    }

    /**
     * @param  list<int>  $ids
     * @return array<int, array<string, string>> id thẻ → {vi, en, zh}
     */
    public static function nghia(array $ids): array
    {
        return self::nghiaVaGiaiThich($ids)[0];
    }

    /** Tiếng của lời giải thích thẻ: tiếng giao diện nếu là vi hay en, không thì en (việc từ, nghe, đọc C2). */
    public static function tiengGiaiThich(): string
    {
        $l = app()->getLocale();

        return in_array($l, ['vi', 'en'], true) ? $l : 'en';
    }

    /**
     * Nghĩa mọi tiếng và lời giải thích (card_translations.note) theo tiếng giao diện, cùng một truy vấn.
     * Thẻ không có lời giải thích tiếng đó thì không có trong mảng thứ hai (không lấy tiếng khác thay).
     *
     * @param  list<int>  $ids
     * @return array{0: array<int, array<string, string>>, 1: array<int, string>}
     */
    public static function nghiaVaGiaiThich(array $ids): array
    {
        $nghia = [];
        $giai = [];

        if ($ids === []) {
            return [$nghia, $giai];
        }

        $tieng = self::tiengGiaiThich();

        foreach (DB::table('card_translations')->whereIn('card_id', $ids)->orderBy('lang')->get(['card_id', 'lang', 'meaning', 'note']) as $d) {
            $nghia[(int) $d->card_id][(string) $d->lang] = (string) $d->meaning;

            if ((string) $d->lang === $tieng && $d->note !== null && trim((string) $d->note) !== '') {
                $giai[(int) $d->card_id] = (string) $d->note;
            }
        }

        return [$nghia, $giai];
    }

    /** Cột cần cho tóm tắt thẻ. @return list<string> */
    public static function cotTomTat(): array
    {
        return ['cards.id', 'cards.collection', 'cards.front', 'cards.article', 'cards.gender', 'cards.pos', 'cards.forms', 'cards.level', 'cards.level_min', 'cards.level_max', 'cards.image', 'cards.extra', 'cards.owner_user_id'];
    }

    /**
     * Đọc ?cap=1,2,0 thành danh sách cấp hợp lệ; sai dạng thì báo lỗi 422 ở ô cap.
     *
     * @return list<int>
     */
    public static function docCap(?string $chu): array
    {
        if ($chu === null || trim($chu) === '') {
            return [];
        }

        $ds = [];

        foreach (explode(',', $chu) as $c) {
            $c = trim($c);

            if (! ctype_digit($c) || (int) $c > 6) {
                throw ValidationException::withMessages(['cap' => __('validation.in', ['attribute' => 'cap'])]);
            }

            $ds[(int) $c] = (int) $c;
        }

        return array_values($ds);
    }
}
