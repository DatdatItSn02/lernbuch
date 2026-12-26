<?php

namespace App\Support\NhapNoiDung;

use App\Models\ContentImport;
use App\Models\ContentImportItem;
use App\Models\Topic;
use App\Support\AmThanh;
use App\Support\NoiDung;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use LogicException;

/**
 * Ghi một lượt nhập vào database (gọi trong job ChayLuotNhap, bên trong một transaction):
 * - nhap: mục tạo mới vào bảng đích ở trạng thái nháp; mục sửa chưa đụng tới;
 * - xuatBan: nháp thành đã xuất bản, mục sửa được áp dụng (giữ bản trước), đếm lại số thẻ, số câu;
 * - hoanTac: trước khi xuất bản thì xoá nháp; sau khi xuất bản thì ẩn mục mới, trả mục sửa về bản trước.
 */
final class GhiNhap
{
    /** Loại người duyệt chọn được; chủ đề, chương, bộ bài tập đi theo mục dùng chúng. */
    public const CHON_DUOC = ['card', 'grammar', 'exercise', 'verb'];

    private const BANG = [
        'topic' => 'topics', 'card' => 'cards', 'chapter' => 'grammar_chapters', 'grammar' => 'grammar_lessons',
        'set' => 'exercise_sets', 'exercise' => 'exercises', 'verb' => 'verbs',
    ];

    /** Thứ tự ghi (cha trước con); hoàn tác đi ngược lại. */
    private const THU_TU = ['topic', 'card', 'chapter', 'grammar', 'set', 'exercise', 'verb'];

    /** Kiểu dạng từ do thẻ tự sinh (BoNhapLernbuch::cacDang); dạng chia của bảng động từ (conj) giữ nguyên khi sửa thẻ. */
    private const DANG_CUA_THE = ['lemma', 'plural', 'comparative'];

    private int $bay;

    /** @var Collection<int, ContentImportItem> */
    private Collection $muc;

    private function __construct(private readonly ContentImport $luot, private readonly ?int $nguoi)
    {
        $this->bay = now()->getTimestamp();
        $this->muc = $luot->muc()->orderBy('id')->get();
    }

    // ------------------------------------------------------------------ bước 4: nhập

    public static function nhap(ContentImport $luot, ?int $nguoi): void
    {
        $g = new self($luot, $nguoi);
        $can = $g->cacMucCan();
        $nguon = $g->nguon();
        $id = ['topic' => [], 'card' => [], 'chapter' => [], 'grammar' => [], 'set' => []];

        foreach ($g->muc as $m) {
            if ($m->target_id !== null) {
                $id[$m->kind][$m->item_key] = $m->target_id;
            }
        }

        foreach (self::THU_TU as $loai) {
            $cacMuc = $g->muc->where('kind', $loai);

            if ($loai === 'topic') {
                $cacMuc = $cacMuc->sortBy(fn (ContentImportItem $m) => $m->data['dong']['depth']);
            }

            foreach ($cacMuc as $m) {
                if (! isset($can[$m->kind.'|'.$m->item_key])) {
                    $m->update(['state' => 'skipped']);

                    continue;
                }

                if ($m->action !== 'create') {
                    $m->update(['state' => $m->action === 'same' ? 'skipped' : 'pending']);

                    continue;
                }

                $dong = $g->dongTao($m, $id, $nguon);
                $moiId = (int) DB::table(self::BANG[$loai])->insertGetId($dong);

                if ($loai === 'card') {
                    $g->ghiCon($moiId, $m->data['con'], $nguon);
                }

                if (isset($id[$loai])) {
                    $id[$loai][$m->item_key] = $moiId;
                }

                $m->update(['target_id' => $moiId, 'state' => 'drafted']);
            }
        }

        $luot->update(['status' => 'imported', 'imported_at' => $g->bay, 'dry_run' => false, 'finished_at' => $g->bay]);
    }

    /**
     * Mục được nhận ở bước Duyệt, cộng chủ đề, chương, bộ bài tập mà chúng dùng (khoá "loại|khoá").
     *
     * @return array<string, true>
     */
    private function cacMucCan(): array
    {
        $can = [];
        $theoKhoa = $this->muc->keyBy(fn (ContentImportItem $m) => $m->kind.'|'.$m->item_key);

        foreach ($this->muc as $m) {
            if (! in_array($m->kind, self::CHON_DUOC, true) || ! $m->selected || $m->action === 'same') {
                continue;
            }

            $can[$m->kind.'|'.$m->item_key] = true;
            $d = $m->data['dong'];
            $cha = match ($m->kind) {
                'card' => ['topic', $d['_chu_de'] ?? null],
                'grammar' => ['chapter', $d['_chuong'] ?? null],
                'exercise' => ['set', $d['_bo'] ?? null],
                default => [null, null],
            };

            // Đi ngược lên: chủ đề nhỏ → chủ đề vừa → nhóm
            while ($cha[0] !== null && $cha[1] !== null && isset($theoKhoa[$cha[0].'|'.$cha[1]])) {
                $can[$cha[0].'|'.$cha[1]] = true;
                $chaMuc = $theoKhoa[$cha[0].'|'.$cha[1]];
                $cha = $cha[0] === 'topic' ? ['topic', $chaMuc->data['dong']['_cha'] ?? null] : [null, null];
            }
        }

        return $can;
    }

    /** Id nguồn của lượt; chưa có thì tạo (ghi meta.nguon_moi để hoàn tác xoá được). */
    private function nguon(): int
    {
        $meta = $this->luot->meta ?? [];
        $s = $meta['source'];
        $id = DB::table('content_sources')->where('code', $s['code'])->whereNull('deleted_at')->value('id');

        if ($id === null) {
            $tacGia = implode(', ', array_filter([$s['author'] ?? null, $s['publisher'] ?? null, isset($s['year']) ? (string) $s['year'] : null]));
            $id = DB::table('content_sources')->insertGetId([
                'code' => $s['code'], 'name' => mb_substr((string) $s['title'], 0, 160), 'commercial_use' => $s['license'],
                'license' => isset($s['license_note']) ? mb_substr((string) $s['license_note'], 0, 60) : null,
                'attribution' => $tacGia !== '' ? $tacGia : null,
                'notes' => 'Tạo khi nhập file '.$this->luot->file_name.' (lượt #'.$this->luot->id.')',
                'created_at' => $this->bay, 'created_by' => $this->nguoi,
            ]);
            $meta['nguon_moi'] = (int) $id;
        }

        $this->luot->update(['source_id' => (int) $id, 'meta' => $meta]);

        return (int) $id;
    }

    /**
     * @param  array<string, array<string, int>>  $id
     * @return array<string, mixed>
     */
    private function dongTao(ContentImportItem $m, array $id, int $nguon): array
    {
        $d = $m->data['dong'];
        $chung = ['created_at' => $this->bay, 'created_by' => $this->nguoi, 'updated_at' => $this->bay, 'updated_by' => $this->nguoi];
        // Đức–Anh đợt 1b: tiếng gốc của mục (lượt nhập cũ không có khoá này: vi)
        $goc = (string) ($d['base_lang'] ?? $d['_goc'] ?? 'vi');
        $tim = function (string $loai, ?string $khoa, bool $batBuoc = true) use ($id, $goc): ?int {
            if ($khoa === null) {
                return null;
            }

            $ra = $id[$loai][$khoa] ?? match ($loai) {
                'topic' => DB::table('topics')->where('lang', NoiDung::LANG)->where('code', $khoa)->value('id'),
                'grammar' => DB::table('grammar_lessons')->where('lang', NoiDung::LANG)->where('base_lang', $goc)->where('slug', $khoa)->value('id'),
                default => null,
            };

            if ($ra === null && ! $batBuoc) {
                return null;
            }

            if ($ra === null) {
                throw new LogicException("Lượt nhập #{$this->luot->id}: không tìm thấy {$loai} '{$khoa}'");
            }

            return (int) $ra;
        };

        return match ($m->kind) {
            'topic' => [
                'lang' => NoiDung::LANG, 'parent_id' => $tim('topic', $d['_cha']), 'depth' => $d['depth'], 'collection' => $d['collection'],
                'code' => $d['code'], 'slug' => $d['slug'], 'name_vi' => $d['name_vi'], 'name_en' => $d['name_en'] ?? null, 'sort' => $d['sort'], 'card_count' => 0, 'status' => 'draft', ...$chung,
            ],
            'card' => [
                'lang' => NoiDung::LANG, 'collection' => $d['collection'], 'card_key' => $d['card_key'], 'owner_user_id' => null,
                'topic_id' => $tim('topic', $d['_chu_de']), 'front' => $d['front'], 'article' => $d['article'], 'gender' => $d['gender'], 'pos' => $d['pos'],
                'forms' => $d['forms'], 'level' => $d['level'], 'level_min' => $d['level'], 'level_max' => $d['level'], 'note' => $d['note'],
                'extra' => $d['extra'] !== [] ? json_encode($d['extra'], JSON_UNESCAPED_UNICODE) : null, 'search_text' => $d['search_text'],
                'status' => 'draft', 'source_id' => $nguon, 'version' => 1, ...$chung,
            ],
            'chapter' => ['lang' => NoiDung::LANG, 'code' => $d['code'], 'name_vi' => $d['name_vi'], 'name_en' => $d['name_en'] ?? null, 'sort' => $d['sort'], ...$chung],
            'grammar' => [
                'lang' => NoiDung::LANG, 'base_lang' => $goc, 'chapter_id' => $tim('chapter', $d['_chuong']), 'slug' => $d['slug'], 'level' => $d['level'],
                'title' => $d['title'], 'blocks' => json_encode($d['blocks'], JSON_UNESCAPED_UNICODE), 'status' => 'draft', 'source_id' => $nguon,
                'sort' => $d['sort'], 'version' => 1, ...$chung,
            ],
            'set' => [
                'lang' => NoiDung::LANG, 'base_lang' => $goc, 'slug' => $d['slug'], 'title' => $d['title'], 'section' => $d['section'], 'level' => $d['level'],
                'grammar_lesson_id' => $tim('grammar', $d['_bai'], false), 'group_name' => $d['group_name'], 'item_count' => 0, 'status' => 'draft',
                'source_id' => $nguon, 'sort' => $d['sort'], ...$chung,
            ],
            'exercise' => [
                'set_id' => $tim('set', $d['_bo']), 'sig' => $d['sig'], 'kind' => $d['kind'], 'prompt' => $d['prompt'],
                'answers' => json_encode($d['answers'], JSON_UNESCAPED_UNICODE), 'choices' => $d['choices'] !== null ? json_encode($d['choices'], JSON_UNESCAPED_UNICODE) : null,
                'explanation' => $d['explanation'], 'extra' => $d['extra'] !== null ? json_encode($d['extra'], JSON_UNESCAPED_UNICODE) : null,
                'sort' => $d['sort'], 'status' => 'draft', 'source_id' => $nguon, ...$chung,
            ],
            'verb' => [
                'lang' => NoiDung::LANG, 'card_id' => $d['_the'] !== null ? ($id['card'][$d['_the']] ?? null) : $d['_the_id'], 'infinitive' => $d['infinitive'],
                'level' => $d['level'], 'auxiliary' => $d['auxiliary'], 'form_du' => $d['form_du'], 'form_er' => $d['form_er'], 'preterite' => $d['preterite'],
                'perfect' => $d['perfect'], 'meanings' => json_encode($d['meanings'], JSON_UNESCAPED_UNICODE),
                'conjugation' => json_encode($d['conjugation'], JSON_UNESCAPED_UNICODE), 'status' => 'draft', 'source_id' => $nguon, ...$chung,
            ],
            default => throw new LogicException("Loại mục lạ: {$m->kind}"),
        };
    }

    /**
     * Nghĩa, câu ví dụ, dạng để tra của một thẻ mới.
     *
     * @param  array<string, mixed>  $con
     */
    private function ghiCon(int $the, array $con, ?int $nguon): void
    {
        foreach ($con['dich'] as $l => $nghia) {
            DB::table('card_translations')->insert(['card_id' => $the, 'lang' => $l, 'meaning' => $nghia, 'note' => $con['giai'][$l] ?? null, 'is_verified' => 0, 'source_id' => $nguon, 'updated_at' => $this->bay, 'updated_by' => $this->nguoi]);
        }

        $this->ghiViDuVaDang($the, $con, $nguon);
    }

    /** @param array<string, mixed> $con */
    private function ghiViDuVaDang(int $the, array $con, ?int $nguon): void
    {
        foreach ($con['vi_du'] as $i => $v) {
            DB::table('card_examples')->insert([
                'card_id' => $the, 'sort' => $i, 'sentence' => $v['sentence'], 'translations' => json_encode($v['translations'], JSON_UNESCAPED_UNICODE),
                'is_manual' => $v['is_manual'], 'source_id' => $nguon, 'created_at' => $this->bay, 'updated_at' => $this->bay, 'updated_by' => $this->nguoi,
            ]);
        }

        DB::table('word_forms')->insertOrIgnore(array_map(fn ($x) => ['lang' => NoiDung::LANG, 'form' => $x[0], 'card_id' => $the, 'kind' => $x[1]], $con['dang']));
    }

    // ------------------------------------------------------------------ bước 6: xuất bản

    public static function xuatBan(ContentImport $luot, ?int $nguoi): void
    {
        $g = new self($luot, $nguoi);
        $chuDe = [];
        $bo = [];

        foreach (self::THU_TU as $loai) {
            foreach ($g->muc->where('kind', $loai) as $m) {
                if ($m->state === 'drafted' && $m->target_id !== null) {
                    $cot = ['updated_at' => $g->bay, 'updated_by' => $nguoi];

                    if ($loai !== 'chapter') {
                        $cot['status'] = 'published';
                    }

                    if (in_array($loai, ['card', 'grammar'], true)) {
                        $cot['published_at'] = $g->bay;
                    }

                    $q = DB::table(self::BANG[$loai])->where('id', $m->target_id);

                    if ($loai !== 'chapter') {
                        $q->where('status', 'draft');
                    }

                    $q->update($cot);
                    $m->update(['state' => 'applied']);
                } elseif ($m->state === 'pending' && $m->action === 'update' && $m->target_id !== null) {
                    $truoc = $g->banTruoc($m);
                    $g->apDung($m);
                    $m->update(['state' => 'applied', 'before' => $truoc]);

                    if ($loai === 'card') {
                        $chuDe[] = $truoc['dong']['topic_id'] ?? null;
                    }

                    if ($loai === 'exercise') {
                        $bo[] = $truoc['dong']['set_id'] ?? null;
                    }
                } else {
                    continue;
                }

                if ($loai === 'card') {
                    $chuDe[] = DB::table('cards')->where('id', $m->target_id)->value('topic_id');
                }

                if ($loai === 'exercise') {
                    $bo[] = DB::table('exercises')->where('id', $m->target_id)->value('set_id');
                }
            }
        }

        $g->demLai($chuDe, $bo);
        $meta = $luot->meta ?? [];
        $meta['thieu_audio'] = array_map(fn ($chu) => ['text' => $chu, 'ly_do' => 'chưa chạy workflow '.AmThanh::workflow()], LuotNhap::audio($luot)['thieu']);
        $luot->update(['status' => 'published', 'published_by' => $nguoi, 'published_at' => $g->bay, 'meta' => $meta, 'finished_at' => $g->bay]);
    }

    /**
     * Bản đang có của dòng đích (các cột lượt nhập có thể đổi), kèm nghĩa, câu ví dụ, dạng từ của thẻ: để hoàn tác.
     *
     * @return array<string, mixed>
     */
    private function banTruoc(ContentImportItem $m): array
    {
        $dong = (array) DB::table(self::BANG[$m->kind])->where('id', $m->target_id)->first();
        $cot = match ($m->kind) {
            'topic' => ['parent_id', 'slug', 'name_vi', 'name_en', 'status'],
            'card' => ['topic_id', 'front', 'article', 'gender', 'pos', 'forms', 'level', 'note', 'extra', 'search_text', 'status', 'version', 'published_at'],
            'grammar' => ['chapter_id', 'title', 'level', 'blocks', 'status', 'version', 'published_at'],
            'set' => ['status'],
            'exercise' => ['set_id', 'kind', 'prompt', 'answers', 'choices', 'explanation', 'extra', 'status'],
            'verb' => ['card_id', 'level', 'meanings', 'form_du', 'form_er', 'preterite', 'perfect', 'auxiliary', 'conjugation', 'status'],
            default => [],
        };
        $ra = ['dong' => array_intersect_key($dong, array_flip($cot))];

        if ($m->kind === 'card') {
            $lay = fn (string $bang) => DB::table($bang)->where('card_id', $m->target_id)->get()->map(fn ($r) => (array) $r)->all();
            $ra['dich'] = $lay('card_translations');
            $ra['vi_du'] = array_map(fn ($r) => array_diff_key($r, ['id' => 0]), $lay('card_examples'));
            $ra['dang'] = array_map(fn ($r) => array_diff_key($r, ['id' => 0]), $lay('word_forms'));
        }

        return $ra;
    }

    /** Ghi bản mới của một mục sửa lên dòng đích. */
    private function apDung(ContentImportItem $m): void
    {
        $d = $m->data['dong'];
        $id = (int) $m->target_id;
        $bang = self::BANG[$m->kind];
        $chung = ['status' => 'published', 'updated_at' => $this->bay, 'updated_by' => $this->nguoi];
        $timId = fn (string $b, array $dieuKien) => DB::table($b)->where($dieuKien)->value('id');

        switch ($m->kind) {
            case 'topic':
                DB::table($bang)->where('id', $id)->update([
                    'parent_id' => $d['_cha'] !== null ? $timId('topics', ['lang' => NoiDung::LANG, 'code' => $d['_cha']]) : null,
                    'slug' => $d['slug'],
                    // Đức–Anh đợt 1b: chỉ ghi tên của tiếng có trong file
                    ...(($d['_co_vi'] ?? true) ? ['name_vi' => $d['name_vi']] : []),
                    ...(($d['name_en'] ?? null) !== null ? ['name_en' => $d['name_en']] : []), ...$chung,
                ]);
                break;
            case 'card':
                $cu = DB::table($bang)->where('id', $id)->first(['extra', 'version']);
                $extra = [...(json_decode((string) ($cu->extra ?? ''), true) ?: []), ...$d['extra']];

                foreach (['lemma', 'tags', 'source_ref', 'origin'] as $k) {
                    if (! array_key_exists($k, $d['extra'])) {
                        unset($extra[$k]);
                    }
                }

                foreach ($m->data['con']['dich'] as $l => $nghia) {
                    DB::table('card_translations')->updateOrInsert(['card_id' => $id, 'lang' => $l], ['meaning' => $nghia, 'updated_at' => $this->bay, 'updated_by' => $this->nguoi]);
                }

                // Lượt nhập cũ (trước khi có lời giải thích) không có khoá giai
                foreach ($m->data['con']['giai'] ?? [] as $l => $giai) {
                    DB::table('card_translations')->where('card_id', $id)->where('lang', $l)->update(['note' => $giai]);
                }

                $nghiaTatCa = DB::table('card_translations')->where('card_id', $id)->pluck('meaning', 'lang')->map(fn ($v) => (string) $v)->all();
                DB::table($bang)->where('id', $id)->update([
                    'topic_id' => $timId('topics', ['lang' => NoiDung::LANG, 'code' => $d['_chu_de']]), 'front' => $d['front'], 'article' => $d['article'],
                    'gender' => $d['gender'], 'pos' => $d['pos'], 'forms' => $d['forms'], 'level' => $d['level'],
                    ...(($d['_giu_note'] ?? false) ? [] : ['note' => $d['note']]),
                    'extra' => $extra !== [] ? json_encode($extra, JSON_UNESCAPED_UNICODE) : null,
                    'search_text' => NoiDung::chuTim((string) $d['front'], $d['forms'], $nghiaTatCa),
                    'version' => (int) ($cu->version ?? 1) + 1, 'published_at' => DB::raw('COALESCE(published_at, '.$this->bay.')'), ...$chung,
                ]);
                // Đức–Anh đợt 1b: câu ví dụ trùng câu cũ giữ bản dịch của tiếng không có trong file (bản trong file thắng)
                $dichCu = DB::table('card_examples')->where('card_id', $id)->get(['sentence', 'translations'])
                    ->mapWithKeys(fn ($v) => [(string) $v->sentence => json_decode((string) $v->translations, true) ?: []])->all();
                $con = $m->data['con'];
                $con['vi_du'] = array_map(fn (array $v) => [...$v, 'translations' => [...($dichCu[$v['sentence']] ?? []), ...$v['translations']]], $con['vi_du']);
                DB::table('card_examples')->where('card_id', $id)->delete();
                DB::table('word_forms')->where('card_id', $id)->whereIn('kind', self::DANG_CUA_THE)->delete();
                $this->ghiViDuVaDang($id, $con, (int) $this->luot->source_id);
                break;
            case 'grammar':
                DB::table($bang)->where('id', $id)->update([
                    'chapter_id' => $timId('grammar_chapters', ['lang' => NoiDung::LANG, 'code' => $d['_chuong']]), 'title' => $d['title'], 'level' => $d['level'],
                    'blocks' => json_encode($d['blocks'], JSON_UNESCAPED_UNICODE), 'version' => DB::raw('version + 1'),
                    'published_at' => DB::raw('COALESCE(published_at, '.$this->bay.')'), ...$chung,
                ]);
                break;
            case 'set':
                DB::table($bang)->where('id', $id)->update($chung);
                break;
            case 'exercise':
                DB::table($bang)->where('id', $id)->update([
                    'set_id' => $timId('exercise_sets', ['lang' => NoiDung::LANG, 'base_lang' => $d['_goc'] ?? 'vi', 'slug' => $d['_bo']]), 'kind' => $d['kind'], 'prompt' => $d['prompt'],
                    'answers' => json_encode($d['answers'], JSON_UNESCAPED_UNICODE),
                    'choices' => $d['choices'] !== null ? json_encode($d['choices'], JSON_UNESCAPED_UNICODE) : null, 'explanation' => $d['explanation'],
                    'extra' => $d['extra'] !== null ? json_encode($d['extra'], JSON_UNESCAPED_UNICODE) : null, ...$chung,
                ]);
                break;
            case 'verb':
                $cu = DB::table($bang)->where('id', $id)->first(['meanings', 'conjugation', 'card_id']);
                $nghia = [...(json_decode((string) ($cu->meanings ?? ''), true) ?: []), ...$d['meanings']];
                $chia = [...(json_decode((string) ($cu->conjugation ?? ''), true) ?: []), ...$d['conjugation']];
                $theId = $cu->card_id ?? ($d['_the'] !== null ? $timId('cards', ['lang' => NoiDung::LANG, 'collection' => 'vocab', 'card_key' => $d['_the']]) : $d['_the_id']);
                DB::table($bang)->where('id', $id)->update([
                    'card_id' => $theId, 'level' => $d['level'], 'form_du' => $d['form_du'], 'form_er' => $d['form_er'], 'preterite' => $d['preterite'],
                    'perfect' => $d['perfect'], 'auxiliary' => $d['auxiliary'], 'meanings' => json_encode($nghia, JSON_UNESCAPED_UNICODE),
                    'conjugation' => json_encode($chia, JSON_UNESCAPED_UNICODE), ...$chung,
                ]);
                break;
        }
    }

    /**
     * Đếm lại card_count của chủ đề và item_count của bộ bài tập bị đụng tới.
     *
     * @param  list<mixed>  $chuDe
     * @param  list<mixed>  $bo
     */
    private function demLai(array $chuDe, array $bo): void
    {
        foreach (array_unique(array_filter(array_map(fn ($v) => $v !== null ? (int) $v : null, $chuDe))) as $id) {
            Topic::demLaiThe($id);
        }

        foreach (array_unique(array_filter(array_map(fn ($v) => $v !== null ? (int) $v : null, $bo))) as $id) {
            DB::table('exercise_sets')->where('id', $id)->update([
                'item_count' => DB::table('exercises')->where('set_id', $id)->where('status', 'published')->whereNull('deleted_at')->count(),
            ]);
        }
    }

    // ------------------------------------------------------------------ hoàn tác

    /** @return array{xoa: int, an: int, tra_ve: int, giu: int} */
    public static function hoanTac(ContentImport $luot, ?int $nguoi): array
    {
        $g = new self($luot, $nguoi);
        $kq = ['xoa' => 0, 'an' => 0, 'tra_ve' => 0, 'giu' => 0];
        $chuDe = [];
        $bo = [];

        foreach (array_reverse(self::THU_TU) as $loai) {
            foreach ($g->muc->where('kind', $loai)->sortByDesc('id') as $m) {
                if ($m->target_id === null) {
                    continue;
                }

                $bang = self::BANG[$loai];

                if ($m->state === 'drafted') {
                    // Trước khi xuất bản: xoá hẳn dòng nháp; dòng đã bị đổi trạng thái bằng tay thì để lại
                    $q = DB::table($bang)->where('id', $m->target_id);

                    if ($loai === 'chapter') {
                        $q->whereNotExists(fn ($query) => $query->from('grammar_lessons')->whereColumn('grammar_lessons.chapter_id', 'grammar_chapters.id'));
                    } else {
                        $q->where('status', 'draft');
                    }

                    if ($q->exists()) {
                        if ($loai === 'card') {
                            foreach (['card_translations', 'card_examples', 'word_forms'] as $con) {
                                DB::table($con)->where('card_id', $m->target_id)->delete();
                            }
                        }

                        $q->delete();
                        $kq['xoa']++;
                    } else {
                        $kq['giu']++;
                    }
                } elseif ($m->state === 'applied' && $m->action === 'create') {
                    // Sau khi xuất bản: mục mới chuyển sang lưu trữ, không xoá (có thể đã có người học)
                    if ($loai !== 'chapter') {
                        DB::table($bang)->where('id', $m->target_id)->update(['status' => 'archived', 'updated_at' => $g->bay, 'updated_by' => $nguoi]);
                        $kq['an']++;
                    }
                } elseif ($m->state === 'applied' && $m->action === 'update' && is_array($m->before)) {
                    $g->traVe($m);
                    $kq['tra_ve']++;
                } else {
                    continue;
                }

                if ($loai === 'card') {
                    $chuDe[] = $m->data['dong']['_chu_de'] ?? null;
                    $chuDe[] = $m->before['dong']['topic_id'] ?? null;
                }

                if ($loai === 'exercise') {
                    $bo[] = $m->before['dong']['set_id'] ?? null;
                    $bo[] = isset($m->data['dong']['_bo']) ? [(string) $m->data['dong']['_bo'], (string) ($m->data['dong']['_goc'] ?? 'vi')] : null;
                }

                $m->update(['state' => 'reverted']);
            }
        }

        $chuDeId = array_map(fn ($v) => is_string($v) ? DB::table('topics')->where('lang', NoiDung::LANG)->where('code', $v)->value('id') : $v, $chuDe);
        $boId = array_map(fn ($v) => is_array($v) ? DB::table('exercise_sets')->where('lang', NoiDung::LANG)->where('base_lang', $v[1])->where('slug', $v[0])->value('id') : $v, $bo);
        $g->demLai($chuDeId, $boId);

        // Nguồn do lượt này tạo mà không còn dòng nào dùng thì xoá
        $meta = $luot->meta ?? [];

        if (isset($meta['nguon_moi'])) {
            $con = collect(['cards', 'grammar_lessons', 'exercise_sets', 'exercises', 'verbs', 'card_translations', 'card_examples'])
                ->contains(fn ($b) => DB::table($b)->where('source_id', $meta['nguon_moi'])->exists());

            if (! $con) {
                DB::table('content_sources')->where('id', $meta['nguon_moi'])->delete();
            }
        }

        $meta['hoan_tac'] = $kq;
        $luot->update(['status' => 'undone', 'undone_by' => $nguoi, 'undone_at' => $g->bay, 'meta' => $meta, 'finished_at' => $g->bay]);

        return $kq;
    }

    private function traVe(ContentImportItem $m): void
    {
        $truoc = $m->before ?? [];
        DB::table(self::BANG[$m->kind])->where('id', $m->target_id)->update($truoc['dong'] ?? []);

        if ($m->kind === 'card') {
            foreach (['card_translations' => 'dich', 'card_examples' => 'vi_du', 'word_forms' => 'dang'] as $bang => $k) {
                DB::table($bang)->where('card_id', $m->target_id)->delete();

                foreach (array_chunk($truoc[$k] ?? [], 500) as $lo) {
                    DB::table($bang)->insert($lo);
                }
            }
        }
    }
}
