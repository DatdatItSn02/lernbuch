<?php

namespace App\Support\QuanTri;

use App\Models\Card;
use App\Models\User;
use App\Support\NhapLernbuch\BoNhapLernbuch;
use App\Support\NhapNoiDung\AnhXa;
use App\Support\NhatKy;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * Từ hay được tra bằng AI (kết quả Tra từ AI trong ai_cache): gộp theo từ gốc, xếp theo số lần tra. Biên tập viên tạo
 * thẻ nháp từ một kết quả, sửa lại, gắn chủ đề rồi xuất bản; AI không tự đưa gì vào kho thẻ.
 */
final class TuHayTra
{
    private const MAO_TU = ['m' => 'der', 'f' => 'die', 'n' => 'das'];

    /**
     * @return list<array{hash: string, lemma: string, tu: string, pos: string, nghia: string, so_lan: int, gan_nhat: int, co_the: bool}>
     */
    public static function danhSach(int $toiDa = 100): array
    {
        $bay = now()->getTimestamp();
        /** @var array<string, array{so_lan: int, gan_nhat: int, hits: int, hash: string, kq: array<string, mixed>}> $nhom */
        $nhom = [];

        foreach (DB::table('ai_cache')->where('kind', 'lookup')->where(fn ($query) => $query->whereNull('expires_at')->orWhere('expires_at', '>', $bay))
            ->get(['hash', 'response', 'hits', 'created_at', 'last_hit_at']) as $r) {
            $kq = json_decode((string) $r->response, true);
            $lemma = is_array($kq) && is_string($kq['lemma'] ?? null) ? trim($kq['lemma']) : '';

            if ($lemma === '') {
                continue; // kết quả hỏng: bỏ qua
            }

            $n = $nhom[$lemma] ?? ['so_lan' => 0, 'gan_nhat' => 0, 'hits' => -1, 'hash' => '', 'kq' => []];
            $n['so_lan'] += (int) $r->hits + 1;
            $n['gan_nhat'] = max($n['gan_nhat'], (int) ($r->last_hit_at ?? $r->created_at));

            if ((int) $r->hits > $n['hits']) {
                $n = [...$n, 'hits' => (int) $r->hits, 'hash' => (string) $r->hash, 'kq' => $kq];
            }

            $nhom[$lemma] = $n;
        }

        uasort($nhom, fn ($a, $b) => [$b['so_lan'], $b['gan_nhat']] <=> [$a['so_lan'], $a['gan_nhat']]);
        $nhom = array_slice($nhom, 0, $toiDa, true);
        $coThe = DB::table('word_forms')->where('lang', NoiDung::LANG)->whereIn('form', array_map(fn ($l) => mb_strtolower((string) $l), array_keys($nhom)))
            ->pluck('form')->flip()->all();
        $ra = [];

        foreach ($nhom as $lemma => $n) {
            $kq = $n['kq'];
            $ra[] = [
                'hash' => $n['hash'], 'lemma' => (string) $lemma, 'tu' => self::matTruoc((string) $lemma, $kq), 'pos' => (string) ($kq['pos'] ?? ''),
                'nghia' => (string) (($kq['meanings_vi'] ?? [])[0] ?? ''), 'so_lan' => $n['so_lan'], 'gan_nhat' => $n['gan_nhat'],
                'co_the' => isset($coThe[mb_strtolower((string) $lemma)]),
            ];
        }

        return $ra;
    }

    /** Tạo thẻ nháp từ một kết quả Tra từ AI; đã có thẻ cùng khoá thì trả thẻ đó, không tạo thêm. */
    public static function taoThe(string $hash, User $nguoi): Card
    {
        if (! $nguoi->can('content.edit')) {
            throw new InvalidArgumentException('Cần quyền content.edit.');
        }

        $r = DB::table('ai_cache')->where('hash', $hash)->where('kind', 'lookup')->first(['response']);
        $kq = $r !== null ? json_decode((string) $r->response, true) : null;
        $lemma = is_array($kq) && is_string($kq['lemma'] ?? null) ? trim($kq['lemma']) : '';

        if ($lemma === '') {
            throw new InvalidArgumentException('Không tìm thấy kết quả tra này (có thể đã hết hạn).');
        }

        $khoa = 'ai-'.Str::limit(Str::slug($lemma), 60, '');
        $co = Card::query()->where('lang', NoiDung::LANG)->where('collection', 'vocab')->where('card_key', $khoa)->whereNull('owner_user_id')->first();

        if ($co !== null) {
            return $co;
        }

        $pos = self::loaiTu((string) ($kq['pos'] ?? ''));
        $gioi = in_array($kq['gender'] ?? '', ['m', 'f', 'n'], true) ? (string) $kq['gender'] : null;
        $front = self::matTruoc($lemma, $kq);
        $forms = is_string($kq['plural'] ?? null) && trim($kq['plural']) !== '' ? mb_substr(trim($kq['plural']), 0, 255) : null;
        $nghia = ['vi' => mb_substr(implode('; ', array_filter(array_map('strval', is_array($kq['meanings_vi'] ?? null) ? $kq['meanings_vi'] : []))), 0, 500)];
        $cap = AnhXa::CAP[(string) ($kq['level'] ?? '')] ?? null;
        $bay = now()->getTimestamp();

        $the = DB::transaction(function () use ($khoa, $front, $gioi, $pos, $forms, $nghia, $cap, $kq, $hash, $nguoi, $bay, $lemma) {
            $id = (int) DB::table('cards')->insertGetId([
                'lang' => NoiDung::LANG, 'collection' => 'vocab', 'card_key' => $khoa, 'owner_user_id' => null, 'topic_id' => null, 'front' => $front,
                'article' => $gioi !== null ? self::MAO_TU[$gioi] : null, 'gender' => $gioi, 'pos' => $pos, 'forms' => $forms, 'level' => $cap,
                'level_min' => $cap, 'level_max' => $cap, 'extra' => json_encode(['origin' => 'ai', 'ai_hash' => $hash]),
                'search_text' => NoiDung::chuTim($front, $forms, $nghia), 'status' => 'draft', 'version' => 1,
                'source_id' => DB::table('content_sources')->where('code', 'ai_reviewed')->value('id'),
                'created_at' => $bay, 'created_by' => $nguoi->id, 'updated_at' => $bay, 'updated_by' => $nguoi->id,
            ]);

            if ($nghia['vi'] !== '') {
                DB::table('card_translations')->insert(['card_id' => $id, 'lang' => 'vi', 'meaning' => $nghia['vi'], 'is_verified' => 0, 'updated_at' => $bay, 'updated_by' => $nguoi->id]);
            }

            foreach (array_slice(is_array($kq['examples'] ?? null) ? $kq['examples'] : [], 0, 4) as $i => $v) {
                if (is_array($v) && is_string($v['de'] ?? null) && trim($v['de']) !== '') {
                    DB::table('card_examples')->insert([
                        'card_id' => $id, 'sort' => $i, 'sentence' => mb_substr(trim($v['de']), 0, 600),
                        'translations' => json_encode(['vi' => (string) ($v['vi'] ?? '')], JSON_UNESCAPED_UNICODE), 'is_manual' => 0,
                        'created_at' => $bay, 'updated_at' => $bay, 'updated_by' => $nguoi->id,
                    ]);
                }
            }

            $dang = BoNhapLernbuch::cacDang('vocab', $front, $forms, $pos === 'noun' ? 'Noun' : null);
            DB::table('word_forms')->insertOrIgnore(array_map(fn ($x) => ['lang' => NoiDung::LANG, 'form' => $x[0], 'card_id' => $id, 'kind' => $x[1]], $dang));

            return Card::query()->findOrFail($id);
        });

        NhatKy::ghi('the.tao_tu_ai', $the, [], ['card_key' => $khoa, 'lemma' => $lemma, 'status' => 'draft']);

        return $the;
    }

    /** @param array<string, mixed> $kq */
    private static function matTruoc(string $lemma, array $kq): string
    {
        $g = $kq['gender'] ?? '';

        return isset(self::MAO_TU[$g]) && ! preg_match('/^(der|die|das)\s/iu', $lemma) ? self::MAO_TU[$g].' '.$lemma : $lemma;
    }

    private static function loaiTu(string $pos): string
    {
        $p = mb_strtolower($pos);

        return match (true) {
            str_contains($p, 'nomen') || str_contains($p, 'noun') || str_contains($p, 'substantiv') || str_contains($p, 'danh') => 'noun',
            str_contains($p, 'adj') || str_contains($p, 'tính') => 'adj',
            str_contains($p, 'adv') || str_contains($p, 'trạng') => 'adv',
            str_contains($p, 'verb') || str_contains($p, 'động') => 'verb',
            default => 'other',
        };
    }
}
