<?php

namespace App\Support\CongKhai;

use App\Support\TrangChu;
use Illuminate\Support\Str;

/**
 * Mục lục ngữ pháp của trang công khai (làm lại 27/12/2026, docs/viec-trang-cong-khai.md): bài xếp theo sáu chặng, tên bài gọn
 * (bỏ mã K01A, một ý làm tên, các ý còn lại đứng sau), tám chủ đề và ô tìm. Tìm và chủ đề dùng chung một cách: so từng ý trong tên
 * bài, bài nào có ý khớp thì ý đó thành tên, để người tìm "Dativ" thấy ngay bài nói về Dativ chỗ nào.
 *
 * @phpstan-type Bai array{chinh: string, phu: string, duc: bool, cap: int|null, url: string}
 */
final class MucLucNguPhap
{
    /** Độ dài tối đa của chữ tìm. */
    public const TIM_TOI_DA = 60;

    /**
     * Tám chủ đề ở đầu trang, xếp như người mới gặp: mã trên địa chỉ => mẫu so với từng ý của tên bài (chữ thường, không dấu).
     * Tên bài có bài tiếng Anh, có bài tiếng Đức; ở trang tiếng Việt bài A1 đến B1 có tên tiếng Việt (docs/viec-moi-tieng.md), nên mẫu gồm cả ba.
     */
    public const CHU_DE = [
        'artikel' => '/\bartikel|\barticles?\b|\bgenus\b|\bgenders?\b|\bmao tu\b|\bgiong\b(?! nhau| va khac)/',
        'kasus' => '/akkusativ|accusative|dativ|genitiv|\bkasus\b|\bcases\b|\bcach [1-4]\b|mao tu va cac cach|(cau hoi|nhan xung) - (hai|ba) cach$/',
        'wortstellung' => '/word order|wortstellung|satzbau|satzstellung|satzglied|\bverb position|position 1\b|vorfeld|mittelfeld|nachfeld|drei felder|(verb|sentence) frame|satzklammer|where does nicht|order of the objects|position of sich|trat tu tu|vi tri cua (dong tu|sich)|vi tri 1\b|nicht dung o dau|thu tu cac tan ngu|khung cau/',
        'nebensatz' => '/nebensa|subordinate|\bclauses?\b|\bweil\b|\bdass\b|\bobwohl\b|\bnachdem\b|\bdamit\b|\bindem\b|\bsodass\b|\bfalls\b|relativ|konjunktion|konditionalsatz|folgesa|cau phu|\bmenh de\b|dai tu quan he/',
        'vergangenheit' => '/(perfekt|perfect)(?!.infinitiv)|prateritum|\bpast\b|vergangen|forming the partizip|partizip ii - useful|erzahltempora|qua khu|cach tao partizip|partizip ii - cac dang/',
        'adjektiv' => '/adjective (before|endings)|adjektivdeklination|adjektive als nomen|adjectives used as nouns|adjektive nach|after (der|ein) \/|without an article -|before a noun|partizipialattribut|vor dem nomen|duoi tinh tu|^sau (der|ein) \/|truoc danh tu|tinh tu dung nhu danh tu/',
        'praeposition' => '/preposition|praposition|\b(in|zu|mit|von|bei|seit|gegen|fur|aus|nach) \+ (dativ|accusative|akkusativ|cach [234]\b)|contractions|\bdang rut gon\b|um - am - von|gioi tu/',
        'konjunktiv' => '/konjunktiv|unreal|irreal|\bals ob\b|^wishes$|^wunsche$|\bkhong co that\b|^mong uoc$/',
    ];

    /** Chữ người học hay gõ (không dấu, chữ thường) => mẫu tương ứng trong tên bài, vì tên bài phần lớn là tiếng Anh hay tiếng Đức. */
    private const DONG_NGHIA = [
        'mao tu' => self::CHU_DE['artikel'], 'der die das' => self::CHU_DE['artikel'], 'giong' => self::CHU_DE['artikel'],
        'tat ca cac cach' => self::CHU_DE['kasus'], 'case' => self::CHU_DE['kasus'], 'cases' => self::CHU_DE['kasus'], 'cac cach' => self::CHU_DE['kasus'],
        'dative' => '/dativ|\bcach 3\b/', 'cach 3' => '/dativ|\bcach 3\b/', 'accusative' => '/akkusativ|accusative|\bcach 4\b/', 'akkusativ' => '/akkusativ|accusative|\bcach 4\b/', 'cach 4' => '/akkusativ|accusative|\bcach 4\b/', 'genitive' => '/genitiv|\bcach 2\b/', 'cach 2' => '/genitiv|\bcach 2\b/',
        'trat tu tu' => self::CHU_DE['wortstellung'], 'trat tu cau' => self::CHU_DE['wortstellung'], 'word order' => self::CHU_DE['wortstellung'], 'wortstellung' => self::CHU_DE['wortstellung'],
        'cau phu' => self::CHU_DE['nebensatz'], 'menh de phu' => self::CHU_DE['nebensatz'], 'nebensatz' => self::CHU_DE['nebensatz'], 'nebensatze' => self::CHU_DE['nebensatz'],
        'menh de quan he' => '/relativ|(menh de|dai tu) quan he/', 'dai tu quan he' => '/relativ|(menh de|dai tu) quan he/', 'relativsatz' => '/relativ|(menh de|dai tu) quan he/', 'relativsatze' => '/relativ|(menh de|dai tu) quan he/',
        'qua khu' => self::CHU_DE['vergangenheit'], 'past' => self::CHU_DE['vergangenheit'], 'past tense' => self::CHU_DE['vergangenheit'], 'perfect' => '/perfekt|perfect|hoan thanh/', 'perfekt' => '/perfekt|perfect|hoan thanh/',
        'tuong lai' => '/futur|zukunft|tuong lai/', 'future' => '/futur|zukunft|tuong lai/',
        'tinh tu' => '/adje[ck]tiv|\btinh tu\b/', 'adjective' => '/adje[ck]tiv|\btinh tu\b/', 'adjectives' => '/adje[ck]tiv|\btinh tu\b/', 'adjektiv' => '/adje[ck]tiv|\btinh tu\b/', 'duoi tinh tu' => self::CHU_DE['adjektiv'], 'adjektivdeklination' => self::CHU_DE['adjektiv'],
        'gioi tu' => self::CHU_DE['praeposition'], 'preposition' => self::CHU_DE['praeposition'], 'prepositions' => self::CHU_DE['praeposition'], 'praposition' => self::CHU_DE['praeposition'], 'prapositionen' => self::CHU_DE['praeposition'],
        'bi dong' => '/passiv|bi dong/', 'passive' => '/passiv|bi dong/', 'passive voice' => '/passiv|bi dong/',
        'so sanh' => '/kompara|comparative|superlative?|vergleich|compar|\bso sanh\b/', 'comparison' => '/kompara|comparative|superlative?|vergleich|compar|\bso sanh\b/',
        'phu dinh' => '/\bnicht\b|\bkein|negation|verneinung|phu dinh/', 'negation' => '/\bnicht\b|\bkein|negation|verneinung|phu dinh/',
        'dong tu khuyet thieu' => '/modal|khuyet thieu/', 'modal' => '/modal|khuyet thieu/', 'modalverb' => '/modal|khuyet thieu/', 'modalverben' => '/modal|khuyet thieu/',
        'dong tu tach' => '/separable|trennbar|vorsilbe|dong tu tach/', 'separable' => '/separable|trennbar|vorsilbe|dong tu tach/', 'trennbare verben' => '/separable|trennbar|vorsilbe|dong tu tach/',
        'phan than' => '/reflexiv|phan than/', 'reflexive' => '/reflexiv|phan than/', 'so nhieu' => '/plural|so nhieu/', 'menh lenh' => '/imperativ|menh lenh/', 'imperative' => '/imperativ|menh lenh/',
        'cau dieu kien' => '/\bwenn\b|konditional|bedingung|condition|\bfalls\b|dieu kien/', 'conditional' => '/\bwenn\b|konditional|bedingung|condition|\bfalls\b|dieu kien/',
        'cau hoi' => '/question|frage|cau hoi|tu hoi/', 'dai tu' => '/pronoun|pronomen|dai tu/', 'pronoun' => '/pronoun|pronomen|dai tu/', 'pronouns' => '/pronoun|pronomen|dai tu/',
        'tu noi' => '/konnektor|connector|konjunktion|tu noi/', 'lien tu' => '/konnektor|connector|konjunktion|tu noi/', 'so dem' => '/\bnumbers?\b|zahlen|^so \d|\bdoc so\b|\bso thu tu\b|\bcon so\b/', 'numbers' => '/\bnumbers?\b|zahlen|^so \d|\bdoc so\b|\bso thu tu\b|\bcon so\b/',
        'cau gian tiep' => '/indirekt|redewiedergabe|reported|konjunktiv i\b/', 'reported speech' => '/indirekt|redewiedergabe|reported|konjunktiv i\b/',
    ];

    /** Bài mà ý đầu trong tên quá chung chung để làm tên: đặt theo nội dung bài (đã đọc từng bài). */
    private const TEN_RIENG = [
        'lw-k40c-grammatik' => 'Grund, Zweck und Folge',
        'lw-k41a-grammatik' => 'Modalverben: zwei Bedeutungen',
        'lw-k61a-grammatik' => 'Nominalstil: vom Verb zum Nomen',
        'lw-k62b-grammatik' => 'sein + zu, haben + zu, sich lassen',
        'lw-k63c-grammatik' => 'Vorgangspassiv oder Zustandspassiv',
        'lw-k65b-grammatik' => 'Reflexive Verben',
        'lw-k66b-grammatik' => 'Modalverben und ihre Umschreibungen',
        'lw-k68a-grammatik' => 'Vergleiche: so wie, als, am meisten',
    ];

    /**
     * Các ý trong tên một bài: "K01A · Sie or du? · Verb position …" thành ["Sie or du?", "Verb position"]. Bỏ mã bài, chỗ dẫn sang bài
     * khác ("(K22B)", "from K20"), ghi chú soạn bài ("[recognise]") và dấu câu thừa ở cuối. Tên không có dấu " · " là một ý.
     *
     * @return list<string>
     */
    public static function cacY(string $ten): array
    {
        $ten = (string) preg_replace('/^K\d{2}[A-Z]?\s*·\s*/u', '', $ten);
        $ra = [];

        foreach (preg_split('/\s+(?:·\s+)+/u', $ten) ?: [] as $y) {
            $y = ThanBai::boMa($y);

            if ($y !== '') {
                $ra[] = $y;
            }
        }

        return $ra;
    }

    /**
     * Tên gọn của một bài: ý đầu làm tên, các ý sau là phần phụ.
     *
     * @param  array{chinh: string, duc: bool, phu: string|null}  $ten  kết quả ChuNguPhap::tenBai
     * @return array{chinh: string, phu: string, duc: bool, y: list<string>}
     */
    public static function tenGon(array $ten, string $slug = ''): array
    {
        $y = self::cacY($ten['chinh']);
        $chinh = self::TEN_RIENG[$slug] ?? ($y[0] ?? $ten['chinh']);
        $sau = isset(self::TEN_RIENG[$slug]) ? $y : array_slice($y, 1);

        if (is_string($ten['phu']) && $ten['phu'] !== '') {
            $sau[] = $ten['phu'];
            $y[] = $ten['phu'];
        }

        return ['chinh' => $chinh, 'phu' => implode(' · ', $sau), 'duc' => $ten['duc'] || isset(self::TEN_RIENG[$slug]), 'y' => $y];
    }

    /**
     * Mọi bài theo chặng: cấp tăng dần, bài không có cấp hay không thuộc chương ở nhóm cuối (cap null).
     *
     * @return list<array{cap: int|null, bai: list<Bai>}>
     */
    public static function theoChang(string $tieng): array
    {
        $nhom = [];
        $khac = [];

        foreach (self::cacBai($tieng) as [$bai]) {
            if ($bai['cap'] !== null) {
                $nhom[$bai['cap']][] = $bai;
            } else {
                $khac[] = $bai;
            }
        }

        ksort($nhom);
        $ra = [];

        foreach ($nhom as $cap => $ds) {
            $ra[] = ['cap' => $cap, 'bai' => $ds];
        }

        if ($khac !== []) {
            $ra[] = ['cap' => null, 'bai' => $khac];
        }

        return $ra;
    }

    /** Chữ tìm đã dọn: gộp khoảng trắng, cắt ở TIM_TOI_DA; chuỗi rỗng khi không phải chữ. */
    public static function donChuTim(mixed $q): string
    {
        return is_string($q) ? mb_substr(trim((string) preg_replace('/\s+/u', ' ', $q)), 0, self::TIM_TOI_DA) : '';
    }

    /**
     * Bài có ý khớp chữ tìm, theo chặng như theoChang; ý khớp đầu tiên thành tên bài. Chữ thường gặp thì tìm theo đồng nghĩa, không thì
     * mọi từ của chữ tìm phải có trong cùng một tên bài.
     *
     * @return list<array{cap: int|null, bai: list<Bai>}>
     */
    public static function tim(string $tieng, string $q): array
    {
        $chu = self::khongDau($q);

        if ($chu === '') {
            return [];
        }

        if (isset(self::DONG_NGHIA[$chu])) {
            return self::loc($tieng, fn (string $y) => preg_match(self::DONG_NGHIA[$chu], $y) === 1);
        }

        $tu = array_values(array_filter(preg_split('/[^\p{L}\p{N}]+/u', $chu) ?: [], fn (string $t) => $t !== ''));

        if ($tu === []) {
            return [];
        }

        $coTu = fn (string $y, string $t) => preg_match('/\b'.preg_quote($t, '/').'/u', $y) === 1;

        return self::loc(
            $tieng,
            fn (string $y) => array_filter($tu, fn (string $t) => ! $coTu($y, $t)) === [],
            // Không ý nào có đủ các từ thì nhận bài có đủ các từ trong cả tên
            fn (string $ten) => array_filter($tu, fn (string $t) => ! $coTu($ten, $t)) === [],
        );
    }

    /**
     * Bài của một chủ đề; danh sách rỗng khi mã lạ.
     *
     * @return list<array{cap: int|null, bai: list<Bai>}>
     */
    public static function chuDe(string $tieng, string $ma): array
    {
        $mau = self::CHU_DE[$ma] ?? null;

        return $mau === null ? [] : self::loc($tieng, fn (string $y) => preg_match($mau, $y) === 1);
    }

    /** Số bài trong kết quả của tim, chuDe, theoChang. @param  list<array{cap: int|null, bai: list<Bai>}>  $nhom */
    public static function soBai(array $nhom): int
    {
        return array_sum(array_map(fn (array $n) => count($n['bai']), $nhom));
    }

    /** Chữ thường không dấu để so: "Präteritum" → "prateritum", "Động từ" → "dong tu"; mọi loại gạch thành "-". */
    public static function khongDau(string $chu): string
    {
        return trim((string) preg_replace('/\s+/u', ' ', Str::lower(Str::ascii(strtr($chu, ['–' => '-', '—' => '-', '…' => ' ', 'ß' => 'ss'])))));
    }

    /**
     * @param  callable(string): bool  $hopY  một ý (không dấu) có khớp không
     * @param  (callable(string): bool)|null  $hopTen  cả tên (không dấu) có khớp không, khi không ý nào khớp
     * @return list<array{cap: int|null, bai: list<Bai>}>
     */
    private static function loc(string $tieng, callable $hopY, ?callable $hopTen = null): array
    {
        $nhom = [];

        foreach (self::cacBai($tieng) as [$bai, $cacY]) {
            $khop = null;

            foreach ([$bai['chinh'], ...$cacY] as $y) {
                if ($hopY(self::khongDau($y))) {
                    $khop = $y;
                    break;
                }
            }

            if ($khop === null && ($hopTen === null || ! $hopTen(self::khongDau($bai['chinh'].' '.implode(' ', $cacY))))) {
                continue;
            }

            if ($khop !== null && $khop !== $bai['chinh']) {
                $bai['phu'] = implode(' · ', array_values(array_unique(array_filter([$bai['chinh'], ...$cacY], fn (string $y) => $y !== $khop))));
                $bai['chinh'] = $khop;
            }

            $nhom[$bai['cap'] ?? 0][] = $bai;
        }

        // Bài không có cấp (khoá 0) đứng cuối
        uksort($nhom, fn (int $a, int $b) => ($a ?: 99) <=> ($b ?: 99));

        return array_map(fn (int $cap, array $ds) => ['cap' => $cap ?: null, 'bai' => $ds], array_keys($nhom), $nhom);
    }

    /** @return list<array{0: Bai, 1: list<string>}> mọi bài công khai theo thứ tự mục lục, kèm các ý trong tên */
    private static function cacBai(string $tieng): array
    {
        $capCua = array_flip(TrangChu::CAP);
        $ra = [];

        foreach (CongKhai::mucLuc($tieng) as $nhom) {
            foreach ($nhom['bai'] as $b) {
                $g = self::tenGon($b['ten'], basename($b['url']));
                $ra[] = [['chinh' => $g['chinh'], 'phu' => $g['phu'], 'duc' => $g['duc'], 'cap' => $nhom['cap'] !== null ? ($capCua[$b['level'] ?? ''] ?? null) : null, 'url' => $b['url']], $g['y']];
            }
        }

        return $ra;
    }
}
