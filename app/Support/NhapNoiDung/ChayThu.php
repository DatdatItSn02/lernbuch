<?php

namespace App\Support\NhapNoiDung;

use App\Support\NhapLernbuch\BoNhapLernbuch;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Bước chạy thử: tính xem file (đã qua KiemTep) sẽ thêm, sửa, giữ nguyên những gì. Chỉ đọc database, không ghi gì.
 * Mỗi mục: loại, khoá, việc (create, update, same), dòng đích, dòng sẽ ghi, khác biệt từng trường.
 */
final class ChayThu
{
    public const KHOA_HOC = 'tieng-duc';

    public const LOAI = ['topic', 'card', 'chapter', 'grammar', 'set', 'exercise', 'verb'];

    /** @var list<array<string, mixed>> */
    private array $muc = [];

    /** @var list<array{kind: string, code: string, path: string, message: string}> */
    private array $loi = [];

    private function __construct(private readonly stdClass $data) {}

    /**
     * @return array{items: list<array<string, mixed>>, errors: list<array{kind: string, code: string, path: string, message: string}>, stats: array<string, array<string, int>>}
     */
    public static function lap(stdClass $data): array
    {
        $ct = new self($data);
        $ct->kiemNguon();
        $ct->chuDeVaThe();
        $ct->nguPhap();
        $ct->baiTap();
        $ct->dongTu();

        $stats = array_fill_keys(self::LOAI, ['create' => 0, 'update' => 0, 'same' => 0]);

        foreach ($ct->muc as $m) {
            $stats[$m['kind']][$m['action']]++;
        }

        return ['items' => $ct->muc, 'errors' => $ct->loi, 'stats' => $stats];
    }

    private function bao(string $ma, string $duong, string $chu): void
    {
        $this->loi[] = KiemTep::muc('error', $ma, $duong, $chu);
    }

    /**
     * @param  array<string, mixed>  $dong
     * @param  array<string, mixed>  $moi  giá trị so sánh của bản trong file
     * @param  array<string, mixed>|null  $cu  giá trị so sánh của bản đang có (null: chưa có)
     * @param  array<string, mixed>  $con
     */
    private function them(string $loai, string $khoa, int $thuTu, ?int $dich, array $dong, array $moi, ?array $cu, mixed $goc, array $con = []): void
    {
        $khac = $cu === null ? [] : self::khac($cu, $moi);
        $this->muc[] = [
            'kind' => $loai, 'item_key' => $khoa, 'position' => $thuTu, 'target_id' => $dich,
            'action' => $cu === null ? 'create' : ($khac === [] ? 'same' : 'update'),
            'data' => ['goc' => $goc !== null ? json_decode((string) json_encode($goc), true) : null, 'dong' => $dong, 'con' => $con],
            'diff' => $khac === [] ? null : $khac,
        ];
    }

    /**
     * Các trường khác nhau giữa bản đang có và bản mới (mảng có khoá so không kể thứ tự khoá).
     *
     * @param  array<string, mixed>  $cu
     * @param  array<string, mixed>  $moi
     * @return list<array{field: string, old: mixed, new: mixed}>
     */
    public static function khac(array $cu, array $moi): array
    {
        $ra = [];

        foreach ($moi as $truong => $v) {
            $c = $cu[$truong] ?? null;

            if (json_encode(self::xep($c), JSON_UNESCAPED_UNICODE) !== json_encode(self::xep($v), JSON_UNESCAPED_UNICODE)) {
                $ra[] = ['field' => $truong, 'old' => $c, 'new' => $v];
            }
        }

        return $ra;
    }

    private static function xep(mixed $v): mixed
    {
        if (! is_array($v)) {
            return is_float($v) && floor($v) === $v ? (int) $v : $v;
        }

        if (! array_is_list($v)) {
            ksort($v);
        }

        return array_map(fn ($x) => self::xep($x), $v);
    }

    private function kiemNguon(): void
    {
        if ($this->data->course !== self::KHOA_HOC) {
            $this->bao('course', 'course', "Khoá học '{$this->data->course}' chưa có trên web; hiện chỉ có '".self::KHOA_HOC."'");
        }

        $quyen = DB::table('content_sources')->where('code', $this->data->source->code)->whereNull('deleted_at')->value('commercial_use');

        if ($quyen !== null && $quyen !== $this->data->source->license) {
            $this->bao('source_license', 'source/license', "Nguồn này đã có với quyền dùng '{$quyen}', file ghi '{$this->data->source->license}'; sửa ở Quản trị → Nguồn rồi tải lại");
        }
    }

    // ------------------------------------------------------------------ chủ đề và thẻ

    private function chuDeVaThe(): void
    {
        /** @var list<stdClass> $dsChuDe */
        $dsChuDe = is_array($this->data->topics ?? null) ? $this->data->topics : [];
        /** @var list<stdClass> $dsThe */
        $dsThe = is_array($this->data->cards ?? null) ? $this->data->cards : [];
        $theoKhoa = [];

        foreach ($dsChuDe as $i => $t) {
            $theoKhoa[(string) $t->key] = ['t' => $t, 'i' => $i];
        }

        $chuDeCo = DB::table('topics')->where('lang', NoiDung::LANG)->whereNull('deleted_at')
            ->get(['id', 'code', 'slug', 'depth', 'collection', 'parent_id', 'name_vi', 'name_en', 'status'])->keyBy('code');
        $maTheoId = $chuDeCo->mapWithKeys(fn ($t) => [(int) $t->id => (string) $t->code])->all();

        // Chủ đề gốc của từng chủ đề trong file, và nhóm của chủ đề gốc
        $goc = [];
        $nhom = [];

        foreach ($theoKhoa as $k => ['t' => $t, 'i' => $i]) {
            $cha = $t->parent ?? null;

            if ($cha === null || str_starts_with((string) $cha, '@')) {
                $goc[$k] = $k;
                $maNhom = $cha === null ? AnhXa::NHOM_MOI['code'] : substr((string) $cha, 1);
                $n = $chuDeCo[$maNhom] ?? null;

                if ($cha !== null && ($n === null || (int) $n->depth !== 1)) {
                    $this->bao('missing_ref', "topics/{$i}/parent", "nhóm chủ đề '{$cha}' không có trên web (chủ đề cha có sẵn phải là một nhóm)");
                }

                $nhom[$k] = $maNhom;
            } elseif (isset($theoKhoa[(string) $cha])) {
                $chaCuaCha = $theoKhoa[(string) $cha]['t']->parent ?? null;

                if ($chaCuaCha !== null && ! str_starts_with((string) $chaCuaCha, '@')) {
                    $this->bao('topic_depth', "topics/{$i}/parent", 'chủ đề trong file tối đa 2 tầng: chủ đề gốc và chủ đề con');
                }

                $goc[$k] = (string) $cha;
            }
        }

        $chuDeMoi = [];
        $dungNhom = [];

        foreach ($dsThe as $i => $c) {
            $loai = (string) $c->collection;
            $chuDe = (string) $c->topic;

            if (str_starts_with($chuDe, '@')) {
                $ma = substr($chuDe, 1);
                $nho = $chuDeCo[$ma.'.'.(BoNhapLernbuch::DUOI_LOAI[$loai] ?? '')] ?? $chuDeCo[$ma] ?? null;

                if ($nho === null || (int) $nho->depth !== 3) {
                    $coLoaiKhac = $chuDeCo->first(fn ($t) => str_starts_with((string) $t->code, $ma.'.') && (int) $t->depth === 3) !== null;
                    if ($coLoaiKhac) {
                        $this->bao('topic_collection', "cards/{$i}/topic", "chủ đề '{$chuDe}' có trên web nhưng không có phần cho loại thẻ '{$loai}'");
                    } else {
                        $this->bao('missing_ref', "cards/{$i}/topic", "chủ đề '{$chuDe}' không có trên web (cần một chủ đề nhỏ)");
                    }

                    continue;
                }

                if ((string) $nho->collection !== $loai) {
                    $this->bao('topic_collection', "cards/{$i}/topic", "chủ đề '{$chuDe}' dành cho loại thẻ '{$nho->collection}', thẻ này là '{$loai}'");

                    continue;
                }

                $c->{'_chu_de'} = (string) $nho->code;

                continue;
            }

            if (! isset($goc[$chuDe])) {
                continue; // chủ đề hỏng đã báo ở trên
            }

            $maNho = AnhXa::maChuDeNho($chuDe, $loai);
            $c->{'_chu_de'} = $maNho;
            $rootKhoa = $goc[$chuDe];
            $maNhom = $nhom[$rootKhoa] ?? AnhXa::NHOM_MOI['code'];
            $t = $theoKhoa[$chuDe];
            $r = $theoKhoa[$rootKhoa];
            $chuDeMoi[AnhXa::maChuDe($rootKhoa)] ??= [
                'goc' => $r['t'], 'i' => $r['i'], 'dong' => [
                    'depth' => 2, 'code' => AnhXa::maChuDe($rootKhoa), 'slug' => $rootKhoa, ...self::tenChuDe($r['t']),
                    'collection' => null, '_cha' => $maNhom, 'sort' => 90000 + $r['i'],
                ],
            ];
            $chuDeMoi[$maNho] ??= [
                'goc' => $t['t'], 'i' => $t['i'], 'dong' => [
                    'depth' => 3, 'code' => $maNho, 'slug' => $chuDe.'-'.BoNhapLernbuch::SLUG_LOAI[$loai], ...self::tenChuDe($t['t']),
                    'collection' => $loai, '_cha' => AnhXa::maChuDe($rootKhoa), 'sort' => 90000 + $t['i'],
                ],
            ];
            $dungNhom[$maNhom] = true;
        }

        if (isset($dungNhom[AnhXa::NHOM_MOI['code']])) {
            $chuDeMoi = [AnhXa::NHOM_MOI['code'] => ['goc' => null, 'i' => -1, 'dong' => [
                'depth' => 1, 'code' => AnhXa::NHOM_MOI['code'], 'slug' => AnhXa::NHOM_MOI['slug'], 'name_vi' => AnhXa::NHOM_MOI['name_vi'],
                'collection' => null, '_cha' => null, 'sort' => 90000,
            ]]] + $chuDeMoi;
        }

        $slugCo = $chuDeCo->mapWithKeys(fn ($t) => [(string) $t->slug => (string) $t->code])->all();
        $thuTu = 0;

        foreach ($chuDeMoi as $ma => $x) {
            $d = $x['dong'];

            if (isset($slugCo[$d['slug']]) && $slugCo[$d['slug']] !== $ma) {
                $this->bao('slug_taken', $x['i'] >= 0 ? "topics/{$x['i']}/key" : 'topics', "đường dẫn '{$d['slug']}' đã thuộc chủ đề '{$slugCo[$d['slug']]}' trên web; đổi khoá của chủ đề");
            }

            $co = $chuDeCo[$ma] ?? null;
            // Đức–Anh đợt 1b: chỉ so tên của tiếng có trong file (file tiếng Anh không báo sửa tên tiếng Việt và ngược lại)
            $coVi = $d['_co_vi'] ?? true;
            $coEn = ($d['name_en'] ?? null) !== null;
            $so = fn ($v) => [...['slug' => $v['slug']], ...($coVi ? ['name_vi' => $v['name_vi']] : []), ...($coEn ? ['name_en' => $v['name_en'] ?? null] : []),
                'depth' => (int) $v['depth'], 'collection' => $v['collection'], '_cha' => $v['_cha'], 'status' => $v['status']];
            $cu = $co === null ? null : $so([
                'slug' => (string) $co->slug, 'name_vi' => (string) $co->name_vi, 'name_en' => $co->name_en, 'depth' => (int) $co->depth,
                'collection' => $co->collection, '_cha' => $co->parent_id !== null ? ($maTheoId[(int) $co->parent_id] ?? null) : null, 'status' => (string) $co->status,
            ]);
            // Nhóm "Nội dung mới" có sẵn thì giữ nguyên (biên tập viên có thể đã đổi tên)
            $moi = $so([...$d, 'status' => 'published']);

            if ($co !== null && $ma === AnhXa::NHOM_MOI['code']) {
                $moi = $cu;
            }

            $this->them('topic', $ma, $thuTu++, $co !== null ? (int) $co->id : null, $d, $moi, $cu, $x['goc']);
        }

        $this->cacThe($dsThe);
    }

    /**
     * Tên chủ đề từ file (Đức–Anh đợt 1b): name_vi bắt buộc nên file tiếng Anh ghi bản tiếng Anh; _co_vi cho biết file có tên Việt.
     *
     * @return array{name_vi: string, name_en: string|null, _co_vi: bool}
     */
    private static function tenChuDe(stdClass $t): array
    {
        return [...AnhXa::tenChuDe($t), '_co_vi' => isset($t->title_vi) && trim((string) $t->title_vi) !== ''];
    }

    /** @param list<stdClass> $dsThe */
    private function cacThe(array $dsThe): void
    {
        $khoa = array_map(fn ($c) => (string) $c->key, $dsThe);
        $co = DB::table('cards')->where('cards.lang', NoiDung::LANG)->whereNull('cards.owner_user_id')->whereNull('cards.deleted_at')->whereIn('cards.card_key', $khoa)
            ->leftJoin('topics', 'topics.id', '=', 'cards.topic_id')
            ->get(['cards.id', 'cards.collection', 'cards.card_key', 'cards.front', 'cards.article', 'cards.gender', 'cards.pos', 'cards.forms', 'cards.level',
                'cards.note', 'cards.extra', 'cards.status', 'topics.code as ma_chu_de'])
            ->keyBy(fn ($c) => $c->collection.'|'.$c->card_key);
        $ids = $co->pluck('id')->map(fn ($v) => (int) $v)->all();
        $goc = (string) ($this->data->base_lang ?? 'vi');
        $dich = DB::table('card_translations')->whereIn('card_id', $ids)->get(['card_id', 'lang', 'meaning', 'note'])->groupBy('card_id');
        $viDu = DB::table('card_examples')->whereIn('card_id', $ids)->orderBy('sort')->get(['card_id', 'sentence', 'translations'])->groupBy('card_id');

        foreach ($dsThe as $i => $c) {
            if (! isset($c->{'_chu_de'})) {
                continue; // chủ đề lỗi, đã báo
            }

            $x = AnhXa::the($c, (string) $c->{'_chu_de'}, $goc);
            unset($c->{'_chu_de'});
            // Đức–Anh đợt 1b: chỉ so nghĩa và bản dịch ví dụ của tiếng có trong file
            $coVi = isset($x['con']['dich']['vi']);
            // File tiếng Anh không có ghi chú thì không đụng ghi chú đang có của thẻ (GhiNhap đọc _giu_note)
            $giuNote = $goc !== 'vi' && $x['dong']['note'] === null;
            $x['dong']['_giu_note'] = $giuNote;
            $coEn = isset($x['con']['dich']['en']);
            $tiengVd = array_values(array_unique(array_merge([], ...array_map(fn ($v) => array_keys($v['translations']), $x['con']['vi_du']))));
            sort($tiengVd);
            $banVd = fn (array $tr) => $tiengVd === ['vi'] ? ($tr['vi'] ?? null) : array_intersect_key($tr, array_flip($tiengVd));
            $tiengGiai = array_keys($x['con']['giai']);
            $so = function (array $d, array $dichCua, array $viDuCua, string $trangThai, array $giaiCua = []) use ($coVi, $coEn, $tiengGiai, $giuNote): array {
                $extra = array_intersect_key(is_array($d['extra']) ? $d['extra'] : [], array_flip(['lemma', 'tags', 'source_ref', 'origin']));
                $ra = [
                    'front' => $d['front'], 'article' => $d['article'], 'gender' => $d['gender'], 'pos' => $d['pos'], 'forms' => $d['forms'],
                    'level' => $d['level'] !== null ? (int) $d['level'] : null, 'note' => $d['note'], 'extra' => $extra, '_chu_de' => $d['_chu_de'],
                ];

                if ($giuNote) {
                    unset($ra['note']);
                }

                if ($coVi) {
                    $ra['nghia.vi'] = $dichCua['vi'] ?? null;
                }

                if ($coEn) {
                    $ra['nghia.en'] = $dichCua['en'] ?? null;
                }

                foreach ($tiengGiai as $l) {
                    $ra['giai_thich.'.$l] = $giaiCua[$l] ?? null;
                }

                return $ra + ['vi_du' => $viDuCua, 'status' => $trangThai];
            };
            $moi = $so($x['dong'], $x['con']['dich'], array_map(fn ($v) => [$v['sentence'], $banVd($v['translations'])], $x['con']['vi_du']), 'published', $x['con']['giai']);
            $hien = $co[$c->collection.'|'.$c->key] ?? null;
            $cu = null;

            if ($hien !== null) {
                $dichCu = collect($dich[$hien->id] ?? [])->pluck('meaning', 'lang')->all();
                $viDuCu = collect($viDu[$hien->id] ?? [])->map(fn ($v) => [(string) $v->sentence, $banVd(json_decode((string) $v->translations, true) ?: [])])->values()->all();
                $cu = $so([
                    'front' => $hien->front, 'article' => $hien->article, 'gender' => $hien->gender, 'pos' => $hien->pos, 'forms' => $hien->forms,
                    'level' => $hien->level, 'note' => $hien->note, 'extra' => json_decode((string) $hien->extra, true), '_chu_de' => $hien->ma_chu_de,
                ], $dichCu, $viDuCu, (string) $hien->status, collect($dich[$hien->id] ?? [])->filter(fn ($v) => $v->note !== null)->pluck('note', 'lang')->all());
            }

            $this->them('card', (string) $c->key, $i, $hien !== null ? (int) $hien->id : null, $x['dong'], $moi, $cu, $c, $x['con']);
        }
    }

    // ------------------------------------------------------------------ ngữ pháp

    private function nguPhap(): void
    {
        /** @var list<stdClass> $ds */
        $ds = is_array($this->data->grammar ?? null) ? $this->data->grammar : [];

        if ($ds === []) {
            return;
        }

        $chuong = DB::table('grammar_chapters')->where('lang', NoiDung::LANG)->whereNull('deleted_at')->get(['id', 'code', 'name_vi']);
        $maTheoId = $chuong->mapWithKeys(fn ($c) => [(int) $c->id => (string) $c->code])->all();
        $soLonNhat = [];
        $daCo = [];

        foreach ($chuong as $c) {
            [$cap, $so] = array_pad(explode('-', (string) $c->code, 2), 2, '0');
            $soLonNhat[$cap] = max($soLonNhat[$cap] ?? 9, (int) $so);
            $daCo[$cap.'|'.mb_strtolower((string) $c->name_vi)] = (string) $c->code;
        }

        $chuongMoi = [];
        // Đức–Anh đợt 1b: bài đã có tìm theo tiếng gốc của file (bài en và bài vi cùng slug là hai bài)
        $goc = (string) ($this->data->base_lang ?? 'vi');
        $baiCo = DB::table('grammar_lessons')->where('lang', NoiDung::LANG)->where('base_lang', $goc)->whereNull('deleted_at')
            ->whereIn('slug', array_map(fn ($g) => (string) $g->key, $ds))->get(['id', 'slug', 'title', 'level', 'blocks', 'chapter_id', 'status'])->keyBy('slug');

        foreach ($ds as $i => $g) {
            $cap = (string) $g->level;
            $tenKhoa = $cap.'|'.mb_strtolower((string) $g->chapter);

            if (! isset($daCo[$tenKhoa])) {
                $soLonNhat[$cap] = ($soLonNhat[$cap] ?? 9) + 1;
                $daCo[$tenKhoa] = $cap.'-'.$soLonNhat[$cap];
                $chuongMoi[$daCo[$tenKhoa]] = ['name_vi' => (string) $g->chapter, 'i' => $i];
            }

            $maChuong = $daCo[$tenKhoa];
            $dong = AnhXa::bai($g, $maChuong, $i, $goc);
            $so = fn (array $d, string $tt) => ['title' => $d['title'], 'level' => $d['level'] !== null ? (int) $d['level'] : null, 'blocks' => $d['blocks'], '_chuong' => $d['_chuong'], 'status' => $tt];
            $hien = $baiCo[(string) $g->key] ?? null;
            $cu = $hien === null ? null : $so([
                'title' => $hien->title, 'level' => $hien->level, 'blocks' => json_decode((string) $hien->blocks, true),
                '_chuong' => $hien->chapter_id !== null ? ($maTheoId[(int) $hien->chapter_id] ?? null) : null,
            ], (string) $hien->status);
            $this->them('grammar', (string) $g->key, $i, $hien !== null ? (int) $hien->id : null, $dong, $so($dong, 'published'), $cu, $g);
        }

        $thuTu = 0;

        foreach (array_unique(array_map(fn ($g) => $daCo[$g->level.'|'.mb_strtolower((string) $g->chapter)], $ds)) as $ma) {
            $moi = isset($chuongMoi[$ma]);
            $dong = ['code' => $ma, 'name_vi' => $moi ? $chuongMoi[$ma]['name_vi'] : null, 'name_en' => $moi && $goc === 'en' ? $chuongMoi[$ma]['name_vi'] : null, 'sort' => 30000 + $thuTu];
            $id = $moi ? null : (int) array_search($ma, $maTheoId, true);
            $this->them('chapter', $ma, $thuTu++, $id, $dong, ['code' => $ma], $moi ? null : ['code' => $ma], null);
        }
    }

    // ------------------------------------------------------------------ bài tập

    private function baiTap(): void
    {
        /** @var list<stdClass> $ds */
        $ds = is_array($this->data->exercises ?? null) ? $this->data->exercises : [];

        if ($ds === []) {
            return;
        }

        $baiTrongFile = [];
        $goc = (string) ($this->data->base_lang ?? 'vi');

        foreach (is_array($this->data->grammar ?? null) ? $this->data->grammar : [] as $g) {
            $baiTrongFile[(string) $g->key] = (string) ($g->{'title_'.$goc} ?? $g->title_vi ?? $g->title_en ?? '');
        }

        $slugCo = array_values(array_unique(array_filter(array_map(fn ($x) => isset($x->grammar) && str_starts_with((string) $x->grammar, '@') ? substr((string) $x->grammar, 1) : null, $ds))));
        $baiCo = DB::table('grammar_lessons')->where('lang', NoiDung::LANG)->where('base_lang', $goc)->whereNull('deleted_at')->whereIn('slug', $slugCo)->pluck('title', 'slug')->all();
        /** @var array<string, array{i: int, cap: int, bai: list<string|null>, so: int}> $bo */
        $bo = [];

        foreach ($ds as $i => $x) {
            $bai = null;

            if (isset($x->grammar)) {
                $bai = str_starts_with((string) $x->grammar, '@') ? substr((string) $x->grammar, 1) : (string) $x->grammar;

                if (str_starts_with((string) $x->grammar, '@') && ! isset($baiCo[$bai])) {
                    $this->bao('missing_ref', "exercises/{$i}/grammar", "bài ngữ pháp '{$x->grammar}' không có trên web");
                }
            }

            $khoaBo = (string) $x->set;
            $b = $bo[$khoaBo] ?? ['i' => $i, 'cap' => 9, 'bai' => [], 'so' => 0];
            $b['cap'] = min($b['cap'], AnhXa::CAP[(string) $x->level]);
            $b['bai'][] = $bai;
            $b['so']++;
            $bo[$khoaBo] = $b;
        }

        $boCo = DB::table('exercise_sets')->where('lang', NoiDung::LANG)->where('base_lang', $goc)->whereNull('deleted_at')
            ->whereIn('slug', array_map('strval', array_keys($bo)))->get(['id', 'slug', 'status'])->keyBy('slug');
        $thuTu = 0;

        foreach ($bo as $slug => $b) {
            $cacBai = array_values(array_unique($b['bai']));
            $baiChung = count($cacBai) === 1 ? $cacBai[0] : null;
            $ten = $baiChung !== null ? ($baiTrongFile[$baiChung] ?? $baiCo[$baiChung] ?? null) : null;
            $dong = [
                'slug' => (string) $slug, 'title' => mb_substr($ten ?? (string) $this->data->source->title, 0, 200), 'section' => 'level', 'level' => $b['cap'],
                '_bai' => $baiChung, 'group_name' => mb_substr((string) $this->data->source->title, 0, 160), 'sort' => 90000 + $thuTu, 'base_lang' => $goc,
            ];
            $hien = $boCo[(string) $slug] ?? null;
            $this->them('set', (string) $slug, $thuTu++, $hien !== null ? (int) $hien->id : null, $dong, ['status' => 'published'],
                $hien === null ? null : ['status' => (string) $hien->status], null);
        }

        $cauCo = DB::table('exercises')->whereIn('sig', array_map(fn ($x) => (string) $x->key, $ds))->leftJoin('exercise_sets', 'exercise_sets.id', '=', 'exercises.set_id')
            ->get(['exercises.id', 'exercises.sig', 'exercises.kind', 'exercises.prompt', 'exercises.answers', 'exercises.choices', 'exercises.explanation', 'exercises.extra',
                'exercises.status', 'exercise_sets.slug as bo'])->keyBy('sig');
        $soTrongBo = [];

        foreach ($ds as $i => $x) {
            $dong = AnhXa::cau($x, $soTrongBo[(string) $x->set] = ($soTrongBo[(string) $x->set] ?? -1) + 1, $goc);
            $so = fn (array $d, string $tt) => ['kind' => $d['kind'], 'prompt' => $d['prompt'], 'answers' => $d['answers'], 'choices' => $d['choices'],
                'explanation' => $d['explanation'], 'extra' => $d['extra'], '_bo' => $d['_bo'], 'status' => $tt];
            $hien = $cauCo[(string) $x->key] ?? null;
            $cu = $hien === null ? null : $so([
                'kind' => $hien->kind, 'prompt' => $hien->prompt, 'answers' => json_decode((string) $hien->answers, true),
                'choices' => $hien->choices !== null ? json_decode((string) $hien->choices, true) : null, 'explanation' => $hien->explanation,
                'extra' => $hien->extra !== null ? json_decode((string) $hien->extra, true) : null, '_bo' => $hien->bo,
            ], (string) $hien->status);
            $this->them('exercise', (string) $x->key, $i, $hien !== null ? (int) $hien->id : null, $dong, $so($dong, 'published'), $cu, $x);
        }
    }

    // ------------------------------------------------------------------ động từ

    private function dongTu(): void
    {
        /** @var list<stdClass> $ds */
        $ds = is_array($this->data->verbs ?? null) ? $this->data->verbs : [];

        if ($ds === []) {
            return;
        }

        $theTrongFile = [];

        foreach (is_array($this->data->cards ?? null) ? $this->data->cards : [] as $c) {
            if ($c->collection === 'vocab') {
                foreach (BoNhapLernbuch::cacCachViet((string) $c->front) as $v) {
                    $theTrongFile[mb_strtolower($v)] ??= (string) $c->key;
                }
            }
        }

        $inf = array_map(fn ($v) => (string) $v->infinitive, $ds);
        $co = DB::table('verbs')->where('lang', NoiDung::LANG)->whereNull('deleted_at')->whereIn('infinitive', $inf)
            ->get(['id', 'infinitive', 'level', 'meanings', 'form_du', 'form_er', 'preterite', 'perfect', 'auxiliary', 'conjugation', 'status'])->keyBy('infinitive');
        $theCo = DB::table('cards')->where('lang', NoiDung::LANG)->where('collection', 'vocab')->whereNull('owner_user_id')->where('status', 'published')
            ->whereIn('front', [...$inf, ...array_map(fn ($i) => 'sich '.$i, $inf)])->pluck('id', 'front')->all();

        foreach ($ds as $i => $v) {
            $d = AnhXa::dongTu($v);
            $ten = (string) $v->infinitive;
            $d['_the'] = $theTrongFile[$ten] ?? null;
            $d['_the_id'] = $d['_the'] === null ? ($theCo[$ten] ?? $theCo['sich '.$ten] ?? null) : null;
            // Đức–Anh đợt 1b: so nghĩa của từng tiếng có trong file (file tiếng Anh không báo sửa nghĩa tiếng Việt)
            $tiengNghia = array_keys($d['meanings']);
            $so = fn (array $x, string $tt) => [
                'level' => $x['level'] !== null ? (int) $x['level'] : null,
                ...array_combine(array_map(fn ($l) => 'nghia.'.$l, $tiengNghia), array_map(fn ($l) => $x['meanings'][$l] ?? null, $tiengNghia)),
                'form_du' => $x['form_du'], 'form_er' => $x['form_er'],
                'preterite' => $x['preterite'], 'perfect' => $x['perfect'], 'auxiliary' => $x['auxiliary'], 'chia.pres' => $x['conjugation']['pres'] ?? null, 'status' => $tt,
            ];
            $hien = $co[$ten] ?? null;
            $cu = $hien === null ? null : $so([
                'level' => $hien->level, 'meanings' => json_decode((string) $hien->meanings, true) ?: [], 'form_du' => $hien->form_du, 'form_er' => $hien->form_er,
                'preterite' => $hien->preterite, 'perfect' => $hien->perfect, 'auxiliary' => $hien->auxiliary, 'conjugation' => json_decode((string) $hien->conjugation, true) ?: [],
            ], (string) $hien->status);
            $this->them('verb', $ten, $i, $hien !== null ? (int) $hien->id : null, $d, $so($d, 'published'), $cu, $v);
        }
    }
}
