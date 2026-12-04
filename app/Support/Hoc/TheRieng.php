<?php

namespace App\Support\Hoc;

use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\Nghe\RutTu;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use stdClass;

/**
 * Thẻ tự viết (G5 tuần 1): dòng cards có owner_user_id, luôn nằm trong ít nhất một bộ của chủ thẻ. Bỏ khỏi bộ cuối cùng
 * (hay xoá bộ cuối cùng chứa nó) thì thẻ bị xoá. Tiến độ và lịch sử học giữ lại; NoiDung::cacThe đã bỏ thẻ đã xoá.
 */
final class TheRieng
{
    public const THE_RIENG_TOI_DA = 1000;

    public const MAO_TU_GIONG = ['der' => 'm', 'die' => 'f', 'das' => 'n'];

    /** Luật kiểm ô; $suaThe: lúc sửa thì mọi ô đều tuỳ chọn. @return array<string, list<mixed>> */
    public static function luat(bool $suaThe = false): array
    {
        $buoc = $suaThe ? 'sometimes' : 'required';

        return [
            'front' => [$buoc, 'string', 'max:200', 'regex:/\p{L}/u'],
            'article' => ['sometimes', 'nullable', 'in:der,die,das'],
            'forms' => ['sometimes', 'nullable', 'string', 'max:120'],
            'meaning' => [$buoc, 'string', 'max:300'],
            'example' => ['sometimes', 'nullable', 'string', 'max:300'],
            'example_meaning' => ['sometimes', 'nullable', 'string', 'max:300'],
            'note' => ['sometimes', 'nullable', 'string', 'max:500'],
        ];
    }

    /** Bỏ ký tự điều khiển, gộp khoảng trắng, cắt hai đầu; rỗng thì null. */
    public static function sach(mixed $chu): ?string
    {
        if (! is_string($chu)) {
            return null;
        }

        $chu = trim((string) preg_replace('/\s+/u', ' ', (string) preg_replace('/[\p{Cc}\p{Cf}]/u', ' ', $chu)));

        return $chu === '' ? null : $chu;
    }

    /**
     * Viết thẻ mới trong một bộ. $tieng: tiếng của nghĩa (tiếng giao diện của người viết).
     *
     * @param  array<string, mixed>  $d
     */
    public static function tao(User $user, stdClass $bo, array $d, string $tieng): int
    {
        BoThe::chanKhach($user);
        $d = self::lamSach($d);

        self::batBuoc($d['front'] === null, $d['meaning'] === null);

        return DB::transaction(function () use ($user, $bo, $d, $tieng): int {
            DB::table('decks')->where('id', $bo->id)->lockForUpdate()->first(['id']);

            if (DB::table('cards')->where('owner_user_id', $user->id)->whereNull('deleted_at')->count() >= self::THE_RIENG_TOI_DA) {
                throw new TuChoiAi('the_rieng_du_so', 422, ['limit' => self::THE_RIENG_TOI_DA]);
            }

            if (BoThe::demThe((int) $bo->id) >= BoThe::THE_MOI_BO) {
                throw new TuChoiAi('bo_day', 422, ['limit' => BoThe::THE_MOI_BO]);
            }

            $bay = now()->getTimestamp();
            $d['front'] = self::ghepMaoTu($d['front'], $d['article']);
            $id = (int) DB::table('cards')->insertGetId([
                'lang' => NoiDung::LANG, 'collection' => 'vocab', 'card_key' => 'u'.$user->id.'-'.strtolower((string) Str::ulid()),
                'owner_user_id' => $user->id, 'topic_id' => null, 'front' => $d['front'], 'article' => $d['article'],
                'gender' => $d['article'] !== null ? self::MAO_TU_GIONG[$d['article']] : null, 'pos' => null, 'forms' => $d['forms'],
                'note' => $d['note'], 'status' => 'published', 'published_at' => $bay,
                'search_text' => NoiDung::chuTim($d['front'], $d['forms'], [$tieng => $d['meaning']]),
                'created_at' => $bay, 'created_by' => $user->id, 'updated_at' => $bay, 'updated_by' => $user->id,
            ]);
            DB::table('card_translations')->insert(['card_id' => $id, 'lang' => $tieng, 'meaning' => $d['meaning'], 'is_verified' => 0, 'updated_at' => $bay, 'updated_by' => $user->id]);
            self::ghiViDu($id, $d, $tieng, $bay);
            $sort = (int) DB::table('deck_cards')->where('deck_id', $bo->id)->max('sort');
            DB::table('deck_cards')->insert(['deck_id' => (int) $bo->id, 'card_id' => $id, 'sort' => $sort + 1, 'added_at' => $bay]);
            BoThe::capNhatDem($user, (int) $bo->id);

            return $id;
        });
    }

    /**
     * Sửa thẻ tự viết của chính mình (không phải của mình: 404). Chỉ ô được gửi đổi.
     *
     * @param  array<string, mixed>  $d
     */
    public static function sua(User $user, int $id, array $d, string $tieng): void
    {
        BoThe::chanKhach($user);
        $the = DB::table('cards')->where('id', $id)->where('owner_user_id', $user->id)->whereNull('deleted_at')->first() ?? abort(404);
        $sach = self::lamSach($d);

        self::batBuoc(array_key_exists('front', $d) && $sach['front'] === null, array_key_exists('meaning', $d) && $sach['meaning'] === null);

        DB::transaction(function () use ($user, $the, $d, $sach, $tieng): void {
            $bay = now()->getTimestamp();
            $doi = [];

            foreach (['front', 'forms', 'note'] as $o) {
                if (array_key_exists($o, $d)) {
                    $doi[$o] = $sach[$o];
                }
            }

            if (array_key_exists('article', $d)) {
                $doi['article'] = $sach['article'];
                $doi['gender'] = $sach['article'] !== null ? self::MAO_TU_GIONG[$sach['article']] : null;
            }

            if (array_key_exists('meaning', $d)) {
                DB::table('card_translations')->upsert(
                    [['card_id' => (int) $the->id, 'lang' => $tieng, 'meaning' => $sach['meaning'], 'is_verified' => 0, 'updated_at' => $bay, 'updated_by' => $user->id]],
                    ['card_id', 'lang'], ['meaning', 'updated_at', 'updated_by'],
                );
            }

            if (array_key_exists('example', $d)) {
                DB::table('card_examples')->where('card_id', $the->id)->delete();
                self::ghiViDu((int) $the->id, $sach, $tieng, $bay);
            }

            // Mặt trước có mạo từ đứng đầu như thẻ hệ thống ("die Brezel"); đổi mạo từ thì ghép lại
            $maoTu = array_key_exists('article', $doi) ? $doi['article'] : $the->article;
            $front = self::ghepMaoTu(isset($doi['front']) ? (string) $doi['front'] : NoiDung::boMaoTu((string) $the->front, $the->article), $maoTu);
            $doi['front'] = $front;
            $forms = array_key_exists('forms', $doi) ? $doi['forms'] : $the->forms;
            $nghia = NoiDung::nghia([(int) $the->id])[(int) $the->id] ?? [];
            $doi['search_text'] = NoiDung::chuTim($front, $forms !== null ? (string) $forms : null, $nghia);
            // G5 tuần 4: người học đã xem và sửa thẻ AI rút từ thì coi là đã duyệt (bỏ dấu origin)
            if (RutTu::laThe($the->extra ?? null)) {
                $doi['extra'] = null;
            }

            DB::table('cards')->where('id', $the->id)->update([...$doi, 'version' => DB::raw('version + 1'), 'updated_at' => $bay, 'updated_by' => $user->id]);
        });
    }

    /**
     * Xoá các thẻ tự viết (trong $ids) của người này không còn nằm trong bộ nào. Trả số thẻ đã xoá.
     *
     * @param  list<int>  $ids
     */
    public static function xoaNeuMoCoi(User $user, array $ids): int
    {
        if ($ids === []) {
            return 0;
        }

        $coi = DB::table('cards')->whereIn('id', $ids)->where('owner_user_id', $user->id)->whereNull('deleted_at')
            ->whereNotExists(fn ($q) => $q->selectRaw('1')->from('deck_cards as dc')->whereColumn('dc.card_id', 'cards.id'))
            ->pluck('id')->all();

        if ($coi === []) {
            return 0;
        }

        $bay = now()->getTimestamp();

        return DB::table('cards')->whereIn('id', $coi)->update(['deleted_at' => $bay, 'deleted_by' => $user->id, 'updated_at' => $bay, 'updated_by' => $user->id]);
    }

    /**
     * @param  array<string, mixed>  $d
     * @return array{front: string|null, article: string|null, forms: string|null, meaning: string|null, example: string|null, example_meaning: string|null, note: string|null}
     */
    private static function lamSach(array $d): array
    {
        $ra = [];

        foreach (['front', 'forms', 'meaning', 'example', 'example_meaning', 'note'] as $o) {
            $ra[$o] = self::sach($d[$o] ?? null);
        }

        $ra['article'] = isset($d['article']) && isset(self::MAO_TU_GIONG[$d['article']]) ? (string) $d['article'] : null;

        /** @var array{front: string|null, article: string|null, forms: string|null, meaning: string|null, example: string|null, example_meaning: string|null, note: string|null} */
        return $ra;
    }

    /** Mặt trước như thẻ hệ thống: có mạo từ thì đứng đầu ("die Brezel"); đã gõ sẵn mạo từ thì giữ nguyên. */
    public static function ghepMaoTu(string $front, ?string $article): string
    {
        return $article !== null && ! str_starts_with(mb_strtolower($front), $article.' ') ? $article.' '.$front : $front;
    }

    /** Sau khi làm sạch mà ô bắt buộc rỗng (vd chỉ có ký tự điều khiển): lỗi 422 đúng ô, như luật required. */
    private static function batBuoc(bool $thieuMatTruoc, bool $thieuNghia): void
    {
        $loi = array_filter([
            'front' => $thieuMatTruoc ? __('validation.required', ['attribute' => 'front']) : null,
            'meaning' => $thieuNghia ? __('validation.required', ['attribute' => 'meaning']) : null,
        ]);

        if ($loi !== []) {
            throw ValidationException::withMessages($loi);
        }
    }

    /** @param array<string, mixed> $d */
    private static function ghiViDu(int $theId, array $d, string $tieng, int $bay): void
    {
        if ($d['example'] === null) {
            return;
        }

        DB::table('card_examples')->insert([
            'card_id' => $theId, 'sort' => 0, 'sentence' => $d['example'],
            'translations' => $d['example_meaning'] !== null ? json_encode([$tieng => $d['example_meaning']], JSON_UNESCAPED_UNICODE) : null,
            'is_manual' => 1, 'created_at' => $bay, 'updated_at' => $bay,
        ]);
    }
}
