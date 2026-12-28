<?php

namespace App\Support;

use App\Support\DichMay\KhoBanDich;
use Illuminate\Support\Facades\App;

/**
 * Bản dịch của nội dung soạn bằng tiếng Anh (khoá học Đức–Anh, ghi chú của thẻ) sang tiếng giao diện khác (docs/viec-moi-tieng.md bước 5).
 * Chiều ngược của KhoBanDich (nội dung cũ chỉ có tiếng Việt), cùng bảng content_translations: khoá là mã băm của chữ gốc, nên chữ gốc đổi
 * thì chỗ đó hiện lại tiếng Anh, không bao giờ hiện bản dịch của câu khác. Gói ban-dich của app:nhap-lernweb ghi bảng này.
 *
 * Markdown dịch theo mảnh, giữ nguyên khung: một mảnh là chữ của một dòng (bỏ dấu đầu dòng "- ", "> ", "1. "), tên của điểm
 * "**1. Tên.**" và phần sau nó, cả hàng của bảng ("a | b | c") hay từng ô. Mảnh "tiếng Đức — tiếng Anh" không có bản dịch riêng thì dịch phần
 * sau gạch. Mảnh không có bản dịch thì giữ nguyên văn.
 */
final class BanDichAnh
{
    /** Tiếng giao diện có bản dịch (thư mục database/data/ban-dich/<tiếng>). */
    public const TIENG = ['vi'];

    private const DAU_DONG = '/^(\s*(?:>\s?)*(?:[-•]\s+|\d+\.\s+)?)(.*)$/us';

    private const DIEM = '/^\*\*(\d+)\. (.+?)\*\*(?!\*)\s*(.*)$/us';

    private const GACH = ' — ';

    /** Phần thứ hai trong khoá của ghi chú tiếng Đức ở thẻ từ (ghiChu). */
    public const GHI_CHU = 'note';

    /** @param  array<string, array{text: string, da_duyet: bool}>  $ban  KhoBanDich::khoa → bản dịch */
    public function __construct(private readonly array $ban) {}

    /** Tiếng giao diện của request có bản dịch của nội dung tiếng Anh không. */
    public static function bat(): bool
    {
        return in_array(App::getLocale(), self::TIENG, true);
    }

    /**
     * Bản dịch cho các đoạn chữ sắp hiện, một truy vấn. Giao diện không có bản dịch thì không truy vấn và mọi hàm dưới trả nguyên văn.
     *
     * @param  iterable<mixed>  $chuoi  đoạn chữ (markdown hay chữ trơn); không phải chuỗi thì bỏ qua
     */
    public static function nap(iterable $chuoi): self
    {
        if (! self::bat()) {
            return new self([]);
        }

        $manh = [];

        foreach ($chuoi as $c) {
            foreach (is_string($c) ? self::manh($c) : [] as $m) {
                $manh[$m] = true;
            }
        }

        return new self(KhoBanDich::tra(array_map(strval(...), array_keys($manh))));
    }

    /**
     * Mọi mảnh có thể có bản dịch của một đoạn chữ.
     *
     * @return list<string>
     */
    public static function manh(string $chu): array
    {
        $ra = [];
        $them = function (string $s) use (&$ra): void {
            $s = trim($s);

            if (preg_match('/\p{L}/u', $s) !== 1) {
                return;
            }

            $ra[] = $s;

            if (($g = self::tachGach($s)) !== null) {
                $ra[] = $g['sau'];
            }
        };

        foreach (explode("\n", $chu) as $dong) {
            if (($o = self::oCuaHang($dong)) !== null) {
                $them(implode(' | ', $o));

                if (count($o) === 3) {
                    $them(self::khoaCap($o[1], $o[2]));
                }

                array_map($them, $o);

                continue;
            }

            [, $con] = self::tachDauDong($dong);

            if (preg_match(self::DIEM, $con, $m) === 1) {
                $them(self::tenDiem($m[2]));
                $con = $m[3];
            }

            $them($con);
        }

        return array_values(array_unique($ra));
    }

    /** Khoá của một câu tiếng Đức kèm bản tiếng Anh (hội thoại, lời thoại): "câu Đức | câu Anh", không có dấu * và chỉ dẫn "*(…)*". */
    public static function khoaCap(string $de, string $en): string
    {
        $gon = fn (string $s) => trim((string) preg_replace('/\s+/u', ' ', str_replace('*', '', (string) preg_replace('/\*\([^)]*\)\*\s*/u', '', $s))));

        return $gon($de).' | '.$gon($en);
    }

    /** Một chuỗi trơn (tên, lời dặn, đề bài). */
    public function chu(?string $s): ?string
    {
        return $s === null || $this->ban === [] ? $s : $this->mot($s);
    }

    /** Một đoạn markdown. */
    public function md(?string $s): ?string
    {
        return $s === null || $this->ban === [] ? $s : implode("\n", array_map($this->dong(...), explode("\n", $s)));
    }

    /** Tên ghép từ nhiều phần cách nhau bằng " · " ("K11A · Weather with es · Temperatures"): dịch từng phần. */
    public function cum(?string $s): ?string
    {
        return $s === null || $this->ban === [] ? $s : implode(' · ', array_map($this->mot(...), explode(' · ', $s)));
    }

    /** Bản dịch của một câu có kèm câu tiếng Đức; không có thì thử câu tiếng Anh đứng một mình. */
    public function cap(string $de, ?string $en): ?string
    {
        return $en === null || $this->ban === [] ? $en : ($this->tim(self::khoaCap($de, $en)) ?? $this->mot($en));
    }

    /**
     * Dịch các trường chữ của một mảng sắp trả cho app, ở mọi tầng, một truy vấn: trường tên nằm trong $truong là chữ trơn; trường 'en' nằm
     * cạnh câu tiếng Đức ('de' hay 'text') là cặp (câu đọc theo, bảng từ của bài đọc, bài mẫu). Chữ chưa có bản dịch giữ nguyên.
     *
     * @param  array<array-key, mixed>  $d
     * @param  list<string>  $truong
     * @return array<array-key, mixed>
     */
    public static function cay(array $d, array $truong): array
    {
        if (! self::bat()) {
            return $d;
        }

        $chuoi = [];
        self::duyet($d, $truong, function (string $s, ?string $de) use (&$chuoi): string {
            array_push($chuoi, $s, ...($de !== null ? [self::khoaCap($de, $s)] : []));

            return $s;
        });
        $dich = self::nap($chuoi);

        return self::duyet($d, $truong, fn (string $s, ?string $de): string => (string) ($de !== null ? $dich->cap($de, $s) : $dich->chu($s)));
    }

    /**
     * @param  array<array-key, mixed>  $d
     * @param  list<string>  $truong
     * @param  callable(string, string|null): string  $lam
     * @return array<array-key, mixed>
     */
    private static function duyet(array $d, array $truong, callable $lam): array
    {
        $de = $d['de'] ?? $d['text'] ?? null;

        foreach ($d as $k => $v) {
            if (is_array($v)) {
                $d[$k] = self::duyet($v, $truong, $lam);
            } elseif (is_string($v) && $v !== '' && $k === 'en' && is_string($de)) {
                $d[$k] = $lam($v, $de);
            } elseif (is_string($v) && $v !== '' && is_string($k) && in_array($k, $truong, true)) {
                $d[$k] = $lam($v, null);
            }
        }

        return $d;
    }

    /**
     * Ghi chú cách dùng của thẻ, từng phần như cum(). Ghi chú viết bằng tiếng Đức ("zu Fuß gehen") có bản dịch riêng, khoá là cặp với chữ
     * "note", để cùng chữ đó trong bài học và bài tập không bị thay theo.
     */
    public function ghiChu(?string $s): ?string
    {
        return $s === null || $this->ban === [] ? $s
            : implode(' · ', array_map(fn (string $p): string => $this->tim(self::khoaCap($p, self::GHI_CHU)) ?? $this->mot($p), explode(' · ', $s)));
    }

    /** Các mảnh cần cho ghiChu(). @return list<string> */
    public static function phanGhiChu(?string $s): array
    {
        $phan = self::phan($s);

        return [...$phan, ...array_map(fn (string $p): string => self::khoaCap($p, self::GHI_CHU), $phan)];
    }

    /** Các mảnh cần cho cum(). @return list<string> */
    public static function phan(?string $s): array
    {
        return $s === null ? [] : explode(' · ', $s);
    }

    private function dong(string $dong): string
    {
        if (($o = self::oCuaHang($dong)) !== null) {
            $ca = $this->tim(implode(' | ', $o));

            if ($ca !== null) {
                return "| {$ca} |";
            }

            $moi = array_map($this->mot(...), $o);

            if (count($o) === 3 && ($cap = $this->tim(self::khoaCap($o[1], $o[2]))) !== null) {
                $moi[2] = $cap;
            }

            return $moi === $o ? $dong : '| '.implode(' | ', $moi).' |';
        }

        [$dau, $con] = self::tachDauDong($dong);

        if (preg_match(self::DIEM, $con, $m) === 1) {
            $ten = $this->tim(self::tenDiem($m[2]));
            $cham = str_ends_with(rtrim($m[2], '* '), '.') ? '.' : '';

            return $dau.'**'.$m[1].'. '.($ten !== null ? $ten.$cham : $m[2]).'**'.($m[3] !== '' ? ' '.$this->mot($m[3]) : '');
        }

        return $dau.$this->mot($con);
    }

    private function mot(string $s): string
    {
        $ca = $this->tim($s);

        if ($ca !== null) {
            return $ca;
        }

        $g = self::tachGach($s);
        $sau = $g !== null ? $this->tim($g['sau']) : null;

        return $g !== null && $sau !== null ? $g['truoc'].$g['sao'].$sau.$g['sao'] : $s;
    }

    private function tim(string $s): ?string
    {
        return $this->ban[KhoBanDich::khoa($s)]['text'] ?? null;
    }

    /**
     * "Ergänzen Sie. — Complete." hay "Ich kann grüßen. — *I can greet people.*" tại gạch cuối cùng.
     *
     * @return array{truoc: string, sao: string, sau: string}|null
     */
    private static function tachGach(string $s): ?array
    {
        $i = mb_strrpos($s, self::GACH);

        if ($i === false) {
            return null;
        }

        $sau = trim(mb_substr($s, $i + mb_strlen(self::GACH)));
        $nghieng = preg_match('/^\*([^*](?:.*[^*])?)\*$/us', $sau, $m) === 1;

        return $sau === '' ? null : ['truoc' => mb_substr($s, 0, $i).self::GACH, 'sao' => $nghieng ? '*' : '', 'sau' => $nghieng ? $m[1] : $sau];
    }

    /** @return array{0: string, 1: string} dấu đầu dòng, phần chữ */
    private static function tachDauDong(string $dong): array
    {
        return preg_match(self::DAU_DONG, $dong, $m) === 1 ? [$m[1], trim($m[2])] : ['', $dong];
    }

    private static function tenDiem(string $ten): string
    {
        return rtrim(trim(str_replace('*', '', $ten)), '.');
    }

    /** @return list<string>|null các ô của một hàng bảng; không phải hàng (hay là hàng kẻ) thì null */
    private static function oCuaHang(string $dong): ?array
    {
        $d = trim($dong);

        if (! str_starts_with($d, '|') || preg_match('/^[\s|:\-]+$/', $d) === 1) {
            return null;
        }

        return array_map(trim(...), explode('|', substr($d, 1, str_ends_with($d, '|') && strlen($d) > 1 ? -1 : null)));
    }
}
