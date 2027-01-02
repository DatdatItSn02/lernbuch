<?php

namespace App\Support\Doc;

use App\Models\User;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Từ khó được tô trong bài đọc (docs/viec-tu-kho-bai-doc.md): người học chỉ chạm được những chỗ này, và chỗ nào cũng có nghĩa vì nghĩa lấy từ
 * bảng từ của chính bài. Dữ liệu chọn tay ở database/data/tu-kho-bai-doc.json; gói doc và bo-sung gắn vào reading_texts.glossary:
 *   mark: {p: số thứ tự đoạn, at: [[đầu, cuối], …] theo ký tự trong đoạn, text: các mảnh nối bằng " … "}, base: nguyên mẫu (động từ đang chia)
 */
final class TuKho
{
    public const NOI = ' … ';

    /** @return array{bai: array<string, list<array<int, mixed>>>, them: array<string, list<array{de: string, en: string}>>} */
    public static function doc(string $tep): array
    {
        $d = json_decode((string) @file_get_contents($tep), true);

        if (! is_array($d) || ! is_array($d['bai'] ?? null)) {
            throw new RuntimeException("Không đọc được file từ khó \"{$tep}\".");
        }

        return ['bai' => $d['bai'], 'them' => is_array($d['them'] ?? null) ? $d['them'] : []];
    }

    /**
     * Gắn chỗ tô và mục viết thêm của một bài vào bảng từ. Mục không còn trong bảng từ hay chữ trong bài đã khác thì bỏ qua và đếm ở lech.
     *
     * @param  array{bai: array<string, list<array<int, mixed>>>, them: array<string, list<array{de: string, en: string}>>}  $du
     * @param  list<array<string, mixed>>  $bangTu
     * @return array{bang: list<array<string, mixed>>, to: int, them: int, lech: int}
     */
    public static function gan(array $du, string $ma, string $than, array $bangTu): array
    {
        $them = array_map(fn (array $m) => ['de' => (string) $m['de'], 'en' => (string) $m['en']], $du['them'][$ma] ?? []);
        $bang = [...$bangTu, ...$them];
        $doan = BaiDoc::doan($than);
        $to = 0;
        $lech = 0;

        foreach ($du['bai'][$ma] ?? [] as $m) {
            $mark = ['p' => $m[1] ?? null, 'at' => $m[3] ?? null, 'text' => $m[2] ?? null];
            $i = null;

            foreach ($bang as $k => $g) {
                if ($g['de'] === ($m[0] ?? null) && ! isset($g['mark'])) {
                    $i = $k;

                    break;
                }
            }

            if ($i === null || ! self::dung($doan, $mark)) {
                $lech++;

                continue;
            }

            $bang[$i] = [...$bang[$i], ...(is_string($m[4] ?? null) ? ['base' => $m[4]] : []), 'mark' => $mark];
            $to++;
        }

        return ['bang' => $bang, 'to' => $to, 'them' => count($them), 'lech' => $lech];
    }

    /**
     * Bảng từ trả cho app: chỗ tô không còn khớp chữ trong bài (bài vừa sửa ở trang quản trị) thì bỏ; mục được tô có thêm head (chữ làm đầu
     * thẻ nghĩa) và card {id, starred} khi từ điển có đúng từ đó, để lưu vào sổ tay và mở trang từ.
     *
     * @param  list<string>  $doan
     * @param  array<mixed>  $bangTu
     * @return list<array<string, mixed>>
     */
    public static function choApp(User $user, array $doan, array $bangTu): array
    {
        $ra = [];

        foreach ($bangTu as $g) {
            if (is_array($g) && is_string($g['de'] ?? null)) {
                if (isset($g['mark']) && ! self::dung($doan, $g['mark'])) {
                    unset($g['mark']);
                }
                if (isset($g['mark'])) {
                    $g['head'] = self::dau($g['de']);
                } else {
                    unset($g['base']);
                }
                $ra[] = $g;
            }
        }

        $the = self::the($user, array_values(array_filter($ra, fn (array $g) => isset($g['mark']))));

        return array_map(fn (array $g) => isset($g['mark'], $the[$g['base'] ?? $g['de']]) ? [...$g, 'card' => $the[$g['base'] ?? $g['de']]] : $g, $ra);
    }

    /** Chữ của mục cho gọn mắt: "drehte ... zu" → "drehte … zu", "...,. nehme ich an" → "nehme ich an". */
    public static function dau(string $de): string
    {
        $s = (string) preg_replace('/\s*(?:\.{3}|…)\s*/u', self::NOI, $de);
        $s = (string) preg_replace(['/^[\s…,.„“]+/u', '/\s*…\s*([?!.])?\s*$/u', '/\s+/u'], ['', '$1', ' '], $s);

        return trim($s) !== '' ? trim($s) : $de;
    }

    /**
     * @param  list<string>  $doan
     */
    private static function dung(array $doan, mixed $mark): bool
    {
        if (! is_array($mark) || ! is_int($mark['p'] ?? null) || ! is_array($mark['at'] ?? null) || $mark['at'] === [] || ! isset($doan[$mark['p']])) {
            return false;
        }

        $manh = [];
        $cuoi = 0;

        foreach ($mark['at'] as $o) {
            if (! is_array($o) || ! is_int($o[0] ?? null) || ! is_int($o[1] ?? null) || $o[0] < $cuoi || $o[1] <= $o[0]) {
                return false;
            }
            $manh[] = mb_substr($doan[$mark['p']], $o[0], $o[1] - $o[0]);
            $cuoi = $o[1];
        }

        return implode(self::NOI, $manh) === ($mark['text'] ?? null);
    }

    /**
     * Thẻ từ điển trùng đúng chữ với mục (kể cả hoa thường và mạo từ, để "bar" không thành "die Bar"): gói khoá học trước, mã nhỏ trước.
     *
     * @param  list<array<string, mixed>>  $muc
     * @return array<string, array{id: int, starred: bool}> nguyên mẫu hay chữ của mục → thẻ
     */
    private static function the(User $user, array $muc): array
    {
        $tim = [];

        foreach ($muc as $g) {
            $goc = (string) ($g['base'] ?? $g['de']);
            // "das Ehepaar, -e" → "das Ehepaar"; "Alles klar." → "Alles klar"
            $tim[$goc] = trim((string) preg_replace('/,\s.*$/u', '', $goc), ' .!?');
        }

        if ($tim === []) {
            return [];
        }

        $boMao = fn (string $s): string => (string) preg_replace('/^(der|die|das)\s+/u', '', $s);
        $dang = array_values(array_unique(array_map(fn (string $s) => mb_strtolower($boMao($s)), $tim)));
        $cac = NoiDung::cacThe($user)->join('word_forms', 'word_forms.card_id', '=', 'cards.id')->where('word_forms.lang', NoiDung::LANG)
            ->where('word_forms.kind', 'lemma')->whereIn('word_forms.form', $dang)
            ->orderByRaw("CASE WHEN cards.collection = 'vocab' THEN 0 ELSE 1 END")->orderBy('cards.id')->get(['cards.id', 'cards.front']);
        $theo = [];

        foreach ($cac as $c) {
            $front = trim((string) $c->front);
            $theo[$front] ??= (int) $c->id;
            $theo[$boMao($front)] ??= (int) $c->id;
        }

        $id = array_filter(array_map(fn (string $s): ?int => $theo[$s] ?? null, $tim));
        $sao = $id === [] ? [] : DB::table('user_card_notes')->where('user_id', $user->id)->whereIn('card_id', array_values($id))->where('is_starred', 1)
            ->pluck('card_id')->flip()->all();

        return array_map(fn (int $i) => ['id' => $i, 'starred' => isset($sao[$i])], $id);
    }
}
