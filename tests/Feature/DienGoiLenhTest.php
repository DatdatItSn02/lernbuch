<?php

use App\Support\NhapNoiDung\DienGoi;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

// G3 tuần 1, tự kiểm 1 và 2: app:dien-goi chỉ điền ô đang trống, chạy thử không ghi gì, chạy lại không đổi gì thêm,
// không đụng tiến độ của người học; file hỏng thì mã 1 và không ghi gì.

const BANG_TIEN_DO = ['card_progress', 'review_logs', 'user_daily_stats', 'user_stats', 'user_card_notes', 'user_exercise_stats', 'user_lesson_progress', 'exercise_runs'];

const BANG_DIEN = ['topics', 'grammar_chapters', 'grammar_lessons', 'exercise_sets', 'grammar_lesson_links', 'audit_logs'];

beforeEach(function () {
    $this->seed();
    $this->nd = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
});

/** Mã băm toàn bảng (mọi dòng, mọi cột), để biết bảng có đổi không. */
function bamBang(string $bang): string
{
    return md5((string) json_encode(DB::table($bang)->orderBy(DB::raw('1'))->get()->map(fn ($d) => (array) $d)->all()));
}

/** @param  list<string>  $bang */
function bamCacBang(array $bang): array
{
    return array_combine($bang, array_map(fn ($b) => bamBang($b), $bang));
}

/** File dữ liệu nhỏ trên đĩa; $sua đổi dữ liệu trước khi ghi. */
function tepGoi(?Closure $sua = null): string
{
    $du = [
        'ghi_chu' => 'thử',
        'topics' => ['banh-mi-tu-vung' => 'Bread (gói)', 'chu-de-da-an-tu-vung' => 'Hidden topic', 'khong-co-chu-de' => 'Nothing'],
        'chapters' => ['A1-1' => 'Nouns & Articles', 'B9-9' => 'No chapter'],
        'subgroups' => ['A1-1' => [['code' => 'A1-1A', 'name_vi' => 'Giống', 'name_en' => 'Gender'], ['code' => 'A1-1B', 'name_vi' => 'Số nhiều', 'name_en' => 'Plural']]],
        'lessons' => [
            'g-A1-22' => ['role' => 'core', 'subgroup' => 'A1-1A', 'title_de' => 'Genus: der, die, das', 'title_vi' => 'Giống: der, die, das'],
            'a1-1' => ['role' => 'reference', 'title_vi' => 'Nền tảng: đại từ, mạo từ, chia động từ, trật tự câu'],
            'khong-co-bai' => ['role' => 'core', 'title_vi' => 'Không có'],
        ],
        'lesson_titles_en' => ['g-A1-22' => 'Gender: der, die, das', 'a1-1' => 'Basics: pronouns, articles', 'khong-co-bai' => 'Nothing'],
        'lesson_topics' => ['g-A1-22' => ['banh-mi-tu-vung', 'chu-de-da-an-tu-vung']],
        'sets' => [
            'bt-LB3' => ['session_size' => 10, 'title_en' => 'Noun gender & articles'],
            'dx-g1-1A' => ['session_size' => 15, 'needs_base_lang' => 'vi'],
            'khong-co-bo' => ['session_size' => 12],
        ],
    ];

    if ($sua !== null) {
        $du = $sua($du);
    }

    $tep = tempnam(sys_get_temp_dir(), 'goi').'.json';
    file_put_contents($tep, is_string($du) ? $du : json_encode($du, JSON_UNESCAPED_UNICODE));

    return $tep;
}

it('chạy thử: in số sẽ điền, đã có, không có trong database; không ghi gì vào bảng nào', function () {
    $truoc = bamCacBang([...BANG_DIEN, ...BANG_TIEN_DO]);

    expect(Artisan::call('app:dien-goi', ['--tep' => tepGoi()]))->toBe(0);
    $ra = Artisan::output();

    expect($ra)->toContain('Tên tiếng Anh của chủ đề: sẽ điền 1, 1 đã có nên bỏ qua, 1 không có trong database')
        ->toContain('không có trong database: khong-co-chu-de')
        ->toContain('Tên tiếng Anh của chương: sẽ điền 1, 0 đã có nên bỏ qua, 1 không có trong database')
        ->toContain('Vai trò, nhóm con, tên Đức và tên Việt của bài ngữ pháp: sẽ điền 2, 0 đã có nên bỏ qua, 1 không có')
        ->toContain('Tên tiếng Anh của bài ngữ pháp: sẽ điền 2, 0 đã có nên bỏ qua, 1 không có')
        ->toContain('Bộ bài chỉ hiện cho người học qua một tiếng: sẽ điền 1')
        ->toContain('Cỡ phiên của bộ bài: sẽ điền 2, 0 đã có nên bỏ qua, 1 không có')
        ->toContain('Liên kết bài ngữ pháp → chủ đề: sẽ điền 1, 0 đã có nên bỏ qua, 1 không có')
        ->toContain('g-A1-22 → chu-de-da-an-tu-vung')
        ->toContain('Chạy thử: không ghi gì.')
        ->and(bamCacBang([...BANG_DIEN, ...BANG_TIEN_DO]))->toBe($truoc);
});

it('--ghi: điền đúng ô trống, ghi nhật ký; chạy lại lần hai điền 0 dòng; cột khác và tiến độ người học không đổi', function () {
    DB::table('user_lesson_progress')->insert(['user_id' => 1, 'lesson_id' => $this->nd->bai['g-A1-22'], 'status' => 'read', 'read_at' => 1000]);
    $tienDo = bamCacBang(BANG_TIEN_DO);
    $cot = fn (string $bang, int $id) => (array) DB::table($bang)->where('id', $id)->first();
    $baiTruoc = $cot('grammar_lessons', $this->nd->bai['g-A1-22']);
    $boTruoc = $cot('exercise_sets', $this->nd->bo['bt-LB3']);

    expect(Artisan::call('app:dien-goi', ['--tep' => tepGoi(), '--ghi' => true]))->toBe(0)
        ->and(Artisan::output())->toContain('Đã ghi: 12 dòng.');

    $bai = $cot('grammar_lessons', $this->nd->bai['g-A1-22']);
    expect($bai['role'])->toBe('core')->and($bai['subgroup'])->toBe('A1-1A')->and($bai['title_de'])->toBe('Genus: der, die, das')
        ->and($bai['title_vi'])->toBe('Giống: der, die, das')->and($bai['title_en'])->toBe('Gender: der, die, das')->and($bai['title'])->toBe($baiTruoc['title'])
        ->and(array_diff_key($bai, array_flip(['role', 'subgroup', 'title_de', 'title_vi', 'title_en', 'updated_at'])))
        ->toBe(array_diff_key($baiTruoc, array_flip(['role', 'subgroup', 'title_de', 'title_vi', 'title_en', 'updated_at'])))
        ->and(DB::table('grammar_lessons')->where('slug', 'a1-1')->value('title_en'))->toBe('Basics: pronouns, articles')
        ->and(DB::table('grammar_lessons')->where('slug', 'slang')->value('title_en'))->toBeNull()
        ->and(DB::table('grammar_lessons')->where('slug', 'a1-1')->value('role'))->toBe('reference')
        ->and(DB::table('grammar_lessons')->where('slug', 'slang')->value('title_vi'))->toBeNull()
        ->and(DB::table('topics')->where('slug', 'banh-mi-tu-vung')->value('name_en'))->toBe('Bread · cake')
        ->and(DB::table('topics')->where('slug', 'chu-de-da-an-tu-vung')->value('name_en'))->toBe('Hidden topic')
        ->and(DB::table('grammar_chapters')->where('code', 'A1-1')->value('name_en'))->toBe('Nouns & Articles')
        ->and(json_decode((string) DB::table('grammar_chapters')->where('code', 'A1-1')->value('subgroups'), true))->toHaveCount(2);

    $bo = $cot('exercise_sets', $this->nd->bo['bt-LB3']);
    expect((int) $bo['session_size'])->toBe(10)->and($bo['title_en'])->toBe('Noun gender & articles')->and($bo['needs_base_lang'])->toBeNull()
        ->and(array_diff_key($bo, array_flip(['session_size', 'title_en', 'updated_at'])))->toBe(array_diff_key($boTruoc, array_flip(['session_size', 'title_en', 'updated_at'])))
        ->and(DB::table('exercise_sets')->where('slug', 'dx-g1-1A')->value('needs_base_lang'))->toBe('vi')
        ->and(DB::table('grammar_lesson_links')->where('lesson_id', $this->nd->bai['g-A1-22'])->get(['kind', 'target_topic_id'])->map(fn ($d) => (array) $d)->all())
        ->toEqual([['kind' => 'topic', 'target_topic_id' => $this->nd->chuDe['t-banh.v']]])
        ->and(json_decode((string) DB::table('audit_logs')->where('action', 'noi_dung.dien_goi')->value('changes'), true)['after'])
        // Đọc từ cột JSON: MySQL xếp lại khoá, so bằng toEqual
        ->toEqual(['chu_de' => 1, 'chuong' => 1, 'nhom_con' => 1, 'bai' => 2, 'bai_ten_anh' => 2, 'bo_ten' => 1, 'bo_tieng' => 1, 'bo_phien' => 2, 'lien_ket' => 1])
        ->and(bamCacBang(BANG_TIEN_DO))->toBe($tienDo);

    $sauLan1 = bamCacBang(['topics', 'grammar_chapters', 'grammar_lessons', 'exercise_sets', 'grammar_lesson_links']);
    expect(Artisan::call('app:dien-goi', ['--tep' => tepGoi(), '--ghi' => true]))->toBe(0)
        ->and(Artisan::output())->toContain('Đã ghi: 0 dòng.')
        ->and(bamCacBang(['topics', 'grammar_chapters', 'grammar_lessons', 'exercise_sets', 'grammar_lesson_links']))->toBe($sauLan1);
});

it('không đè chỗ người biên tập đã sửa: bài đã có tên Việt giữ nguyên cả vai trò, bộ đã có cỡ phiên giữ nguyên', function () {
    DB::table('grammar_lessons')->where('slug', 'a1-1')->update(['title_vi' => 'Tên sửa tay', 'role' => 'core']);
    DB::table('grammar_lessons')->where('slug', 'g-A1-22')->update(['title_en' => 'Edited by hand']);
    DB::table('exercise_sets')->where('slug', 'bt-LB3')->update(['session_size' => 20]);

    Artisan::call('app:dien-goi', ['--tep' => tepGoi(), '--ghi' => true]);

    expect((array) DB::table('grammar_lessons')->where('slug', 'a1-1')->first(['title_vi', 'role', 'title_de']))->toBe(['title_vi' => 'Tên sửa tay', 'role' => 'core', 'title_de' => null])
        ->and((array) DB::table('exercise_sets')->where('slug', 'bt-LB3')->first(['session_size', 'title_en']))->toEqual(['session_size' => 20, 'title_en' => 'Noun gender & articles'])
        // Tên tiếng Anh của bài: ô đã có giữ nguyên; bài đã có tên Việt (phần bài bỏ qua) vẫn được điền tên Anh còn trống
        ->and(DB::table('grammar_lessons')->where('slug', 'g-A1-22')->value('title_en'))->toBe('Edited by hand')
        ->and(DB::table('grammar_lessons')->where('slug', 'a1-1')->value('title_en'))->toBe('Basics: pronouns, articles');
});

it('file hỏng: mã 1, báo lý do, không ghi gì', function (Closure $tep, string $loi) {
    $truoc = bamCacBang(BANG_DIEN);

    expect(Artisan::call('app:dien-goi', ['--tep' => $tep(), '--ghi' => true]))->toBe(1)
        ->and(Artisan::output())->toContain('✘')->toContain($loi)->toContain('Không ghi gì.')
        ->and(bamCacBang(BANG_DIEN))->toBe($truoc);
})->with([
    'không có file' => [fn () => '/khong/co/goi.json', 'Không đọc được file'],
    'không phải JSON' => [fn () => tepGoi(fn () => '{ hỏng'), 'không phải JSON'],
    'khoá lạ ở gốc' => [fn () => tepGoi(fn ($d) => $d + ['cards' => []]), 'Khoá lạ ở gốc file: cards'],
    'vai trò lạ' => [fn () => tepGoi(fn ($d) => array_replace_recursive($d, ['lessons' => ['a1-1' => ['role' => 'extra']]])), 'lessons.a1-1: vai trò lạ'],
    'cỡ phiên 31' => [fn () => tepGoi(fn ($d) => array_replace_recursive($d, ['sets' => ['bt-LB3' => ['session_size' => 31]]])), 'sets.bt-LB3: cỡ phiên 31'],
    'cỡ phiên 4' => [fn () => tepGoi(fn ($d) => array_replace_recursive($d, ['sets' => ['bt-LB3' => ['session_size' => 4]]])), 'sets.bt-LB3: cỡ phiên 4'],
    'tên tiếng Anh của bài rỗng' => [fn () => tepGoi(fn ($d) => array_replace_recursive($d, ['lesson_titles_en' => ['a1-1' => '  ']])), 'lesson_titles_en.a1-1: tên phải là chữ'],
    'tên tiếng Anh của bài quá 200 ký tự' => [fn () => tepGoi(fn ($d) => array_replace_recursive($d, ['lesson_titles_en' => ['a1-1' => str_repeat('a', 201)]])), 'lesson_titles_en.a1-1: tên phải là chữ'],
    'tên tiếng Anh của bài không phải chữ' => [fn () => tepGoi(fn ($d) => array_replace_recursive($d, ['lesson_titles_en' => ['a1-1' => ['x']]])), 'lesson_titles_en.a1-1: tên phải là chữ'],
]);

it('file thật của gói: đọc được, đúng các con số đã ghi trong danh sách việc; chạy thử trên dữ liệu thử không lỗi', function () {
    $du = DienGoi::doc(base_path(DienGoi::TEP_MAC_DINH));
    $vaiTro = array_count_values(array_column($du['lessons'], 'role'));

    expect(count($du['topics']))->toBe(224)->and(count($du['chapters']))->toBe(33)->and(count($du['lessons']))->toBe(219)
        ->and($vaiTro)->toEqual(['reference' => 47, 'core' => 170, 'functional' => 2])
        ->and(count(array_filter($du['lessons'], fn ($b) => isset($b['title_de']))))->toBe(172)
        ->and(count(array_filter($du['lessons'], fn ($b) => isset($b['subgroup']))))->toBe(23)
        ->and($du['subgroups']['B2-6'])->toHaveCount(6)
        ->and($du['lesson_topics'])->toBe(['g-A1-34' => ['bo-phan-co-the-tu-vung'], 'g-A1-38' => ['phuong-huong-chi-duong-tu-vung']])
        ->and(count($du['sets']))->toBe(364)
        ->and(count(array_filter($du['sets'], fn ($s) => isset($s['title_en']))))->toBe(265)
        ->and(count(array_filter($du['sets'], fn ($s) => ($s['needs_base_lang'] ?? null) === 'vi')))->toBe(35)
        // Tên tiếng Anh: đủ 219 bài, cùng tập slug với lessons, không còn chữ có dấu tiếng Việt, không chấm cuối
        ->and(array_keys($du['lesson_titles_en']))->toBe(array_keys($du['lessons']))
        ->and(array_filter($du['lesson_titles_en'], fn ($t) => preg_match('/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/iu', $t) === 1 || str_ends_with($t, '.')))->toBe([])
        ->and(Artisan::call('app:dien-goi'))->toBe(0)
        ->and(Artisan::output())->toContain('Chạy thử: không ghi gì.');
});
