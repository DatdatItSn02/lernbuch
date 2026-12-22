<?php

namespace App\Support\TraTu;

/**
 * Dạng không suy ra được bằng cắt đuôi, viết tay (giao diện L đợt 18d, docs/viec-giao-dien-l-dot-18.md mục 6.2): mười động từ hay
 * gặp nhất, giới từ gộp với mạo từ, biến cách của mạo từ và đại từ sở hữu. Bấm "bin" thì ra "sein".
 */
final class DangBatQuyTac
{
    /** Nguyên mẫu → các dạng hiện tại, quá khứ, giả định hay gặp, phân từ hai. */
    private const DONG_TU = [
        'sein' => 'bin bist ist sind seid war warst waren wart sei seien wäre wärst wären wärt gewesen',
        'haben' => 'habe hast hat habt hatte hattest hatten hattet hätte hättest hätten hättet gehabt',
        'werden' => 'werde wirst wird werdet wurde wurdest wurden wurdet würde würdest würden würdet geworden worden',
        'können' => 'kann kannst könnt konnte konntest konnten konntet könnte könntest könnten könntet gekonnt',
        'müssen' => 'muss musst müsst musste musstest mussten musstet müsste müsstest müssten müsstet gemusst',
        'dürfen' => 'darf darfst dürft durfte durftest durften durftet dürfte dürftest dürften dürftet gedurft',
        'sollen' => 'soll sollst sollt sollte solltest sollten solltet gesollt',
        'wollen' => 'will willst wollt wollte wolltest wollten wolltet gewollt',
        'mögen' => 'mag magst mögt mochte mochtest mochten mochtet möchte möchtest möchten möchtet gemocht',
        'wissen' => 'weiß weißt wisst wusste wusstest wussten wusstet wüsste wüsstest wüssten wüsstet gewusst',
    ];

    /** Giới từ gộp với mạo từ → [giới từ, mạo từ]. */
    private const GOP = [
        'im' => ['in', 'dem'], 'ins' => ['in', 'das'], 'am' => ['an', 'dem'], 'ans' => ['an', 'das'], 'zum' => ['zu', 'dem'],
        'zur' => ['zu', 'der'], 'vom' => ['von', 'dem'], 'beim' => ['bei', 'dem'], 'aufs' => ['auf', 'das'], 'fürs' => ['für', 'das'],
    ];

    private const MAO_TU = ['die' => 'der', 'das' => 'der', 'den' => 'der', 'dem' => 'der', 'des' => 'der'];

    /** Mạo từ không xác định, phủ định và đại từ sở hữu: gốc → phần đứng trước đuôi biến cách. */
    private const SO_HUU = [
        'ein' => 'ein', 'kein' => 'kein', 'mein' => 'mein', 'dein' => 'dein', 'sein' => 'sein', 'ihr' => 'ihr', 'unser' => 'unser', 'euer' => 'eur',
    ];

    private const DUOI = ['e', 'en', 'em', 'er', 'es'];

    /** Nguyên mẫu của một dạng động từ trong bảng; không có thì null. $tu viết thường. */
    public static function dongTu(string $tu): ?string
    {
        static $bang = null;

        if ($bang === null) {
            $bang = [];
            foreach (self::DONG_TU as $goc => $dang) {
                foreach (explode(' ', $dang) as $d) {
                    $bang[$d] = $goc;
                }
            }
        }

        return $bang[$tu] ?? null;
    }

    /**
     * Tra mọi bảng: động từ, dạng gộp, biến cách.
     *
     * @return array{lemma: string, note: ?string}|null
     */
    public static function tra(string $tu): ?array
    {
        if (($goc = self::dongTu($tu)) !== null) {
            return ['lemma' => $goc, 'note' => null];
        }

        if (isset(self::GOP[$tu])) {
            return ['lemma' => self::GOP[$tu][0], 'note' => implode(' + ', self::GOP[$tu])];
        }

        if (isset(self::MAO_TU[$tu])) {
            return ['lemma' => self::MAO_TU[$tu], 'note' => null];
        }

        foreach (self::SO_HUU as $goc => $than) {
            if (str_starts_with($tu, $than) && in_array(substr($tu, strlen($than)), self::DUOI, true)) {
                return ['lemma' => $goc, 'note' => null];
            }
        }

        return null;
    }
}
