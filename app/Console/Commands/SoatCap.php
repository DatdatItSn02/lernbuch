<?php

namespace App\Console\Commands;

use App\Support\MeoGiong;
use App\Support\NhapLernweb\GhiThe;
use App\Support\NoiDung;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Đếm độ đầy đủ của nội dung theo cấp trong database (docs/viec-hoan-thien-a1-a2.md, chặng 1): thẻ từ có nghĩa Việt, Anh, câu ví dụ,
 * bản dịch của ví dụ, mẹo giống từ, ảnh; chương, khối, bộ, câu của khoá học. Chỉ đọc, chỉ in số đếm và mã (chạy được trên web thật và bản diễn tập).
 */
class SoatCap extends Command
{
    protected $signature = 'app:soat-cap
        {--cap=* : cấp cần đếm, lặp lại được (mặc định A1 và A2)}
        {--json= : ghi kết quả ra file JSON}';

    protected $description = 'Đếm độ đầy đủ của nội dung theo cấp: thẻ từ, bản dịch, ảnh, khoá học (chỉ đọc)';

    public function handle(): int
    {
        $cap = array_values(array_unique(array_map(fn ($c) => strtoupper(trim((string) $c)), (array) $this->option('cap')))) ?: ['A1', 'A2'];

        foreach ($cap as $c) {
            if (! isset(GhiThe::CAP[$c])) {
                $this->error("✘ Cấp lạ: {$c}. Chọn trong: ".implode(', ', array_keys(GhiThe::CAP)));

                return self::FAILURE;
            }
        }

        $ra = [];

        foreach ($cap as $c) {
            $ra[$c] = ['the' => self::the(GhiThe::CAP[$c]), 'khoa' => self::khoa(GhiThe::CAP[$c])];
            $this->line("== {$c}");

            foreach ($ra[$c] as $nhom => $so) {
                $this->line(($nhom === 'the' ? '  Thẻ từ: ' : '  Khoá học: ').implode(' · ', array_map(
                    fn ($k, $v) => $k.' '.(is_array($v) ? ($v === [] ? 'không' : implode(', ', $v)) : number_format($v, 0, ',', '.')), array_keys($so), $so)));
            }
        }

        $json = trim((string) $this->option('json'));

        if ($json !== '' && file_put_contents($json, json_encode($ra, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)."\n") === false) {
            $this->error('✘ Không ghi được '.basename($json));

            return self::FAILURE;
        }

        return self::SUCCESS;
    }

    /**
     * Thẻ từ hệ thống đang xuất bản của cấp.
     *
     * @return array<string, int>
     */
    public static function the(int $cap): array
    {
        $q = fn () => DB::table('cards')->where('cards.lang', NoiDung::LANG)->whereNull('cards.owner_user_id')->where('cards.collection', 'vocab')
            ->where('cards.level', $cap)->where('cards.status', 'published')->whereNull('cards.deleted_at');
        $nghia = fn (string $l) => $q()->whereExists(fn ($c) => $c->selectRaw('1')->from('card_translations as t')->whereColumn('t.card_id', 'cards.id')
            ->where('t.lang', $l)->where('t.meaning', '<>', ''))->count();
        $viDu = $viDuVi = $viDuEn = $meo = 0;
        // Câu ví dụ (từng câu) chưa có bản dịch: tiếng Anh là tiếng mặc định của web nên phải là 0 (docs/viec-moi-tieng.md)
        $thieu = ['en' => 0, 'vi' => 0];

        // Thẻ có bản dịch khi một câu ví dụ bất kỳ của nó có (phiên học lấy câu có bản dịch tiếng giao diện); đọc theo lô, giải mã JSON
        // trong PHP (không phụ thuộc hàm JSON của database)
        $q()->select(['cards.id', 'cards.extra'])->orderBy('cards.id')->chunk(1000, function ($lo) use (&$viDu, &$viDuVi, &$viDuEn, &$meo, &$thieu) {
            $meo += $lo->filter(fn ($t) => MeoGiong::cuaExtra($t->extra) !== null)->count();

            foreach (DB::table('card_examples')->whereIn('card_id', $lo->pluck('id')->all())->get(['card_id', 'translations'])->groupBy('card_id') as $cau) {
                $dich = $cau->map(fn ($v) => is_string($v->translations) ? json_decode($v->translations, true) : null)->filter(fn ($d) => is_array($d));
                $co = fn (string $l) => $dich->contains(fn ($d) => trim((string) ($d[$l] ?? '')) !== '') ? 1 : 0;
                $viDu++;

                foreach (array_keys($thieu) as $l) {
                    $thieu[$l] += $cau->count() - $dich->filter(fn ($d) => trim((string) ($d[$l] ?? '')) !== '')->count();
                }

                $viDuVi += $co('vi');
                $viDuEn += $co('en');
            }
        });

        return [
            'tong' => $q()->count(), 'nghia_vi' => $nghia('vi'), 'nghia_en' => $nghia('en'), 'co_vi_du' => $viDu, 'vi_du_vi' => $viDuVi, 'vi_du_en' => $viDuEn,
            'cau_thieu_vi' => $thieu['vi'], 'cau_thieu_en' => $thieu['en'],
            'danh_tu' => $q()->where('cards.pos', 'noun')->count(), 'co_meo' => $meo,
            'co_anh' => $q()->where('cards.image', 'like', 'p-%')->count(),
            'danh_tu_chua_anh' => $q()->where('cards.pos', 'noun')->where(fn ($c) => $c->whereNull('cards.image')->orWhere('cards.image', 'not like', 'p-%'))->count(),
        ];
    }

    /**
     * Chương đang xuất bản của cấp và những gì nằm trong đó.
     *
     * @return array<string, int|list<string>>
     */
    public static function khoa(int $cap): array
    {
        $chuong = DB::table('course_chapters')->where('level', $cap)->where('status', 'published')->whereNull('deleted_at')->get(['id', 'code', 'title_vi', 'free_access']);
        $id = $chuong->pluck('id')->all();
        $khoi = DB::table('course_blocks')->whereIn('chapter_id', $id)->whereNull('deleted_at')->get(['code', 'body', 'exercise_set_id', 'topic_id', 'grammar_lesson_id', 'clip_id']);
        $bo = DB::table('exercise_sets')->whereIn('id', $khoi->pluck('exercise_set_id')->filter()->unique()->values()->all())
            ->where('status', 'published')->whereNull('deleted_at')->pluck('id')->map(fn ($v) => (int) $v)->all();
        $cau = DB::table('exercises')->whereIn('set_id', $bo)->where('status', 'published')->whereNull('deleted_at')
            ->selectRaw('set_id, COUNT(*) AS n')->groupBy('set_id')->pluck('n', 'set_id')->map(fn ($v) => (int) $v)->all();
        $coBo = $khoi->filter(fn ($k) => $k->exercise_set_id !== null);

        return [
            'chuong' => $chuong->count(), 'chuong_ten_vi' => $chuong->filter(fn ($c) => trim((string) $c->title_vi) !== '')->count(),
            'phan' => DB::table('course_sections')->whereIn('chapter_id', $id)->whereNull('deleted_at')->count(),
            'khoi' => $khoi->count(), 'bo' => count($bo), 'cau' => array_sum($cau),
            // Khối trỏ tới bộ bài không còn xuất bản hay không còn câu nào: người học thấy bước trống
            'khoi_bo_trong' => $coBo->filter(fn ($k) => ($cau[(int) $k->exercise_set_id] ?? 0) === 0)->pluck('code')->values()->all(),
            'khoi_khong_noi_dung' => $khoi->filter(fn ($k) => trim((string) $k->body) === '' && $k->exercise_set_id === null && $k->topic_id === null
                && $k->grammar_lesson_id === null && $k->clip_id === null)->pluck('code')->values()->all(),
            'mo_cho_free' => $chuong->filter(fn ($c) => $c->free_access !== null && (int) $c->free_access === 1)->pluck('code')->values()->all(),
        ];
    }
}
