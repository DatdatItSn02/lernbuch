<?php

namespace App\Support\DichMay;

use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\DB;
use Normalizer;

/**
 * Đọc bản dịch của chuỗi nội dung chỉ có tiếng Việt (bảng content_translations). Bản dịch khoá theo mã băm của chuỗi gốc:
 * sửa chuỗi gốc thì khoá đổi, chuỗi mới hiện tiếng Việt (cờ "vi") cho tới lần dịch sau.
 */
final class KhoBanDich
{
    /** Tiếng có bản dịch máy. */
    public const TIENG_DICH = ['en'];

    /**
     * Chữ chỉ tiếng Việt mới dùng (như VI ở resources/js/app/lib/nguPhap.ts, thêm ã õ ĩ ũ ì ò ù). Không có à á é í ó ú ý è
     * vì tiếng Đức, tiếng Pháp mượn cũng dùng (à la carte, Café).
     */
    private const CHU_VIET = '/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹãõĩũìòù]/iu';

    private const CHU_HAN = '/[\x{3000}-\x{9fff}\x{ff00}-\x{ffef}]/u';

    /** Tiếng giao diện của request có bản dịch máy không. */
    public static function bat(): bool
    {
        return in_array(App::getLocale(), self::TIENG_DICH, true);
    }

    /** Chuỗi viết bằng tiếng Việt (có chữ riêng của tiếng Việt, không có chữ Hán). */
    public static function laTiengViet(string $chu): bool
    {
        return self::coChuViet($chu) && ! self::coChuHan($chu);
    }

    /** Chuỗi có chữ riêng của tiếng Việt (dù có chữ Hán hay không). */
    public static function coChuViet(string $chu): bool
    {
        return preg_match(self::CHU_VIET, $chu) === 1;
    }

    /** Chuỗi có chữ Hán. */
    public static function coChuHan(string $chu): bool
    {
        return preg_match(self::CHU_HAN, $chu) === 1;
    }

    /** Khoá của chuỗi gốc: sha256 của chuỗi đã bỏ khoảng trắng hai đầu và chuẩn hoá NFC (khoảng trắng bên trong giữ nguyên). */
    public static function khoa(string $chu): string
    {
        $chu = trim($chu);
        $nfc = class_exists(Normalizer::class) ? Normalizer::normalize($chu, Normalizer::FORM_C) : $chu;

        return hash('sha256', is_string($nfc) ? $nfc : $chu);
    }

    /**
     * Bản dịch của các chuỗi, một truy vấn; danh sách rỗng thì không truy vấn.
     *
     * @param  list<string>  $chuoi
     * @return array<string, array{text: string, da_duyet: bool}> khoá (KhoBanDich::khoa) → bản dịch
     */
    public static function tra(array $chuoi, ?string $lang = null): array
    {
        $khoa = array_values(array_unique(array_map(self::khoa(...), array_filter($chuoi, fn ($c) => trim($c) !== ''))));

        if ($khoa === []) {
            return [];
        }

        $ra = [];

        foreach (DB::table('content_translations')->where('lang', $lang ?? App::getLocale())->whereIn('src_hash', $khoa)
            ->get(['src_hash', 'text', 'reviewed_at']) as $d) {
            $ra[(string) $d->src_hash] = ['text' => (string) $d->text, 'da_duyet' => $d->reviewed_at !== null];
        }

        return $ra;
    }

    /**
     * Chữ để hiện: bản đã duyệt ('ok'), bản chưa duyệt ('mt'), không có bản dịch mà là tiếng Việt ('vi'), còn lại giữ nguyên (null).
     *
     * @param  array<string, array{text: string, da_duyet: bool}>  $ban
     * @return array{0: string, 1: 'ok'|'mt'|'vi'|null}
     */
    public static function dich(string $chu, array $ban): array
    {
        $b = $ban[self::khoa($chu)] ?? null;

        if ($b !== null) {
            return [$b['text'], $b['da_duyet'] ? 'ok' : 'mt'];
        }

        return [$chu, self::laTiengViet($chu) ? 'vi' : null];
    }
}
