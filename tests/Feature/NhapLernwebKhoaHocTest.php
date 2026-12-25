<?php

use App\Models\User;
use App\Support\NhapLernweb\ChuyenBaiTap;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 2, phần C: gói khoa-hoc của app:nhap-lernweb trên mẫu tự soạn tests/fixtures/lernweb (K01 đủ 11 loại khối,
// 8 dạng bài, 7 cách chấm; K03 một bài nhỏ; pathways.json hai tuyến).

beforeEach(fn () => $this->seed());

/**
 * Chạy gói (mặc định khoa-hoc) trên mẫu hoặc thư mục đã chép, trả báo cáo JSON.
 *
 * @param  array<string, mixed>  $them
 * @return array<string, mixed>
 */
function nhapGoiLw(array $them = [], int $maThoat = 0, ?string $nguon = null, string $goi = 'khoa-hoc'): array
{
    $json = tempnam(sys_get_temp_dir(), 'lwk');
    test()->artisan('app:nhap-lernweb', ['goi' => $goi, 'nguon' => $nguon ?? base_path('tests/fixtures/lernweb'), '--json' => $json, ...$them])
        ->assertExitCode($maThoat)->run();

    return json_decode((string) file_get_contents($json), true) ?? [];
}

/** Chép mẫu ra thư mục tạm, cho phép sửa K01 (mảng đã giải mã) hoặc ghi đè nguyên văn; trả thư mục raw_v7. */
function chepMauKhoaHoc(?callable $sua = null, ?string $nguyenVan = null): string
{
    $goc = base_path('tests/fixtures/lernweb/raw_v7');
    $dich = sys_get_temp_dir().'/lwk-'.uniqid();
    mkdir("{$dich}/raw_v7/chapters", 0777, true);
    copy("{$goc}/vocabulary_forms.json", "{$dich}/raw_v7/vocabulary_forms.json");
    copy("{$goc}/pathways.json", "{$dich}/raw_v7/pathways.json");
    copy("{$goc}/chapters/K03.json", "{$dich}/raw_v7/chapters/K03.json");
    $k01 = json_decode((string) file_get_contents("{$goc}/chapters/K01.json"), true);
    $k01 = $sua !== null ? $sua($k01) : $k01;
    file_put_contents("{$dich}/raw_v7/chapters/K01.json", $nguyenVan ?? json_encode($k01, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

    return "{$dich}/raw_v7";
}

function cauLw(string $ma): ?stdClass
{
    return DB::table('exercises')->where('sig', 'lw:'.$ma)->first();
}

/** @return array<string, mixed> */
function extraLw(string $ma): array
{
    return json_decode((string) cauLw($ma)?->extra, true) ?? [];
}

it('chạy thử: đếm chương, phần, khối, bài ngữ pháp, bộ, câu theo dạng; không ghi dòng nào', function () {
    $truoc = ['ex' => DB::table('exercises')->count(), 'ch' => DB::table('course_chapters')->count(), 'kh' => DB::table('courses')->count()];
    $bc = nhapGoiLw();

    expect($bc['loi'])->toBe([])->and($bc['da_ghi'])->toBeFalse()
        ->and($bc['so'])->toMatchArray([
            'chuong' => 2, 'cap A1' => 2, 'phan' => 10, 'bai_ngu_phap' => 3, 'bo' => 10, 'bo_co_ngu_canh' => 1, 'bo_co_loi_thoai' => 1,
            'cau mc' => 12, 'cau fill' => 7, 'cau order' => 2, 'cau open' => 4, 'cau_tu_cham' => 4,
            'khoi goals' => 1, 'khoi vocab' => 1, 'khoi dialog' => 1, 'khoi grammar' => 3, 'khoi exercises' => 6, 'khoi text' => 1,
            'khoi reading' => 1, 'khoi listening' => 1, 'khoi script' => 1, 'khoi writing' => 1, 'khoi speaking' => 1,
        ])
        ->and(['ex' => DB::table('exercises')->count(), 'ch' => DB::table('course_chapters')->count(), 'kh' => DB::table('courses')->count()])->toBe($truoc);
});

it('ghi: khoá học, chương, phần, khối, chương và bài ngữ pháp (h2 + md), bộ khoá học có ngữ cảnh và lời thoại', function () {
    $bc = nhapGoiLw(['--ghi' => true]);

    expect($bc['da_ghi'])->toBeTrue()->and($bc['loi'])->toBe([])
        ->and(collect($bc['canh_bao'])->contains(fn ($c) => str_contains($c, 'chạy gói tu-vung trước')))->toBeTrue();

    $khoa = DB::table('courses')->where('slug', 'deutsch-a1-c2')->first();
    expect($khoa)->toMatchObject(['target_lang' => 'de', 'base_lang' => 'en', 'level_max' => 6, 'status' => 'published']);

    $ch = DB::table('course_chapters')->where('course_id', $khoa->id)->where('code', 'K01')->first();
    expect($ch)->toMatchObject(['level' => 1, 'sublevel' => 'A1.1', 'title_de' => 'Hallo!', 'title_en' => 'Hello!', 'hours' => 8, 'status' => 'published', 'topic_id' => null])
        ->and($ch->published_at)->not->toBeNull()
        ->and(json_decode((string) $ch->meta, true))->toMatchArray(['theme' => 'Erste Kontakte', 'grammar' => ['sein'],
            'routes' => [['id' => 'R01', 'theme' => 'Erste Kontakte'], ['id' => 'R02', 'theme' => 'Dinge']]])
        ->and(DB::table('course_chapters')->where('course_id', $khoa->id)->count())->toBe(2);

    $phan = DB::table('course_sections')->where('chapter_id', $ch->id)->orderBy('sort')->get();
    expect($phan->pluck('kind')->all())->toBe(['overview', 'lesson', 'lesson', 'pronunciation', 'culture', 'skills', 'selftest'])
        ->and($phan[1])->toMatchObject(['code' => 'K01.S01', 'lesson_code' => 'K01A', 'title_de' => 'Guten Tag!', 'title_en' => 'Greeting'])
        ->and($phan[6])->toMatchObject(['title_de' => 'Selbsttest', 'title_en' => 'Self-check'])
        ->and($phan[0]->intro)->toStartWith('**Willkommen.**');

    $khoi = DB::table('course_blocks')->where('chapter_id', $ch->id)->get()->keyBy('code');
    expect($khoi)->toHaveCount(16)
        ->and($khoi['K01.S05.B02'])->toMatchObject(['kind' => 'script', 'title_de' => 'Hörtext', 'title_en' => 'Audio script', 'visibility' => 'after_submit'])
        ->and(json_decode((string) $khoi['K01.S05.B01']->meta, true))->toBe(['script' => 'K01.S05.B02'])
        ->and($khoi['K01.S01.B01']->body)->toContain('| Hallo! | Hello! |');

    $gc = DB::table('grammar_chapters')->where('code', 'A1-K01')->first();
    expect($gc->name_en)->toBe('K01 · Hallo! · Hello!');

    $bai = DB::table('grammar_lessons')->where('slug', 'lw-k01a-grammatik')->first();
    expect($bai)->toMatchObject(['base_lang' => 'en', 'chapter_id' => $gc->id, 'level' => 1, 'sort' => 11, 'status' => 'published', 'version' => 1,
        'title' => 'K01A · Sie oder du? · Das Verb · sein', 'title_en' => 'K01A · Sie oder du? · Das Verb · sein', 'is_public' => 0])
        ->and(json_decode((string) $bai->blocks, true))->toBe([
            ['t' => 'md', 'x' => 'Drei Punkte für den Anfang.'],
            ['t' => 'h2', 'x' => 'Sie oder du?'],
            ['t' => 'md', 'x' => "Zwei Formen.\n\n| | Beispiel |\n|---|---|\n| **Sie** | Wie heißen *Sie*? |"],
            ['t' => 'h2', 'x' => 'Das Verb'],
            ['t' => 'md', 'x' => "Position 2.\n\n> **Tipp:** Laut lesen."],
            ['t' => 'h2', 'x' => 'sein'],
            ['t' => 'md', 'x' => 'Ich bin, du bist.'],
        ])
        ->and($khoi['K01.S01.B03']->grammar_lesson_id)->toBe($bai->id)
        ->and(DB::table('grammar_lessons')->where('slug', 'like', 'lw-%')->count())->toBe(3);

    $bo = DB::table('exercise_sets')->where('slug', 'like', 'lw-%')->get()->keyBy('slug');
    expect($bo)->toHaveCount(10)
        ->and($bo['lw-k01-s01-b04'])->toMatchObject(['section' => 'course', 'base_lang' => 'en', 'title' => 'K01A · Übungen', 'group_name' => 'K01 · Hallo!',
            'group_name_en' => 'K01 · Hello!', 'grammar_lesson_id' => $bai->id, 'item_count' => 14, 'context' => null, 'status' => 'published'])
        ->and($bo['lw-k01-s05-b00'])->toMatchObject(['title' => 'K01 · Vier Fertigkeiten · Lesen', 'context' => '**Text:** Ich heiße Ana und wohne in Wien.', 'grammar_lesson_id' => null])
        ->and($bo['lw-k01-s05-b01']->script)->toBe("| Wer | Deutsch |\n|---|---|\n| Frau | Maier. |")
        ->and($khoi['K01.S01.B04']->exercise_set_id)->toBe($bo['lw-k01-s01-b04']->id);
});

it('ghi: mỗi dạng câu chuyển đúng bảng C4', function () {
    nhapGoiLw(['--ghi' => true]);
    $j = fn (string $ma, string $cot) => json_decode((string) cauLw($ma)->{$cot}, true);

    expect(cauLw('K01.S01.B04.Ü1.01'))->toMatchObject(['kind' => 'mc', 'prompt' => 'Es ist früh. Sie sagen:', 'status' => 'published'])
        ->and($j('K01.S01.B04.Ü1.01', 'answers'))->toBe(['Guten Morgen!'])
        ->and($j('K01.S01.B04.Ü1.01', 'choices'))->toBe(['Guten Morgen!', 'Gute Nacht!'])
        ->and(extraLw('K01.S01.B04.Ü1.01'))->toEqual(['instr' => 'Was passt? — What fits?', 'grp' => 'Ü1', 'fixed' => true])
        ->and(cauLw('K01.S01.B04.Ü1.02')->explanation)->toBe('Auf der Karte steht 4 €.')
        ->and(extraLw('K01.S01.B04.Ü2.01'))->toEqual(['instr' => 'Ergänzen Sie sein. — Complete.', 'grp' => 'Ü2', 'case_sensitive' => true])
        ->and(cauLw('K01.S01.B04.Ü2.01')->prompt)->toBe('Ich ____ Ana.')
        ->and($j('K01.S01.B04.Ü2.02', 'answers'))->toBe(['rot', 'blau'])->and(extraLw('K01.S01.B04.Ü2.02')['self'])->toBeTrue()
        ->and(extraLw('K01.S01.B04.Ü3.01'))->toMatchArray(['ctx' => '**Situation:** Sie treffen Ben.', 'self' => true])
        ->and($j('K01.S01.B04.Ü3.01', 'answers'))->toBe(['Wie heißt du?', 'Wie heißt du denn?'])
        ->and(cauLw('K01.S01.B04.Ü4.01'))->toMatchObject(['kind' => 'order', 'prompt' => '', 'hint' => null])
        ->and($j('K01.S01.B04.Ü4.01', 'answers'))->toBe(['Ich bin Ana'])->and(extraLw('K01.S01.B04.Ü4.01')['tokens'])->toBe(['bin', 'ich', 'Ana'])
        ->and(cauLw('K01.S01.B04.Ü4.02'))->toMatchObject(['kind' => 'order', 'hint' => 'Beginnen Sie mit dem Partizip II.'])
        ->and(extraLw('K01.S01.B04.Ü4.02')['tokens'])->toBe(['nicht', 'habe', 'ich', 'gelesen', 'das Buch'])
        ->and(cauLw('K01.S01.B04.Ü4.03'))->toMatchObject(['kind' => 'fill', 'prompt' => 'Tisch, Apfel'])->and(extraLw('K01.S01.B04.Ü4.03')['self'])->toBeTrue()
        ->and(cauLw('K01.S01.B04.Ü5.01')->kind)->toBe('open')->and(extraLw('K01.S01.B04.Ü5.01'))->toMatchArray(['mode' => 'say', 'example' => true])
        ->and($j('K01.S01.B04.Ü5.01', 'answers'))->toBe(['Ich heiße Mia.'])
        ->and($j('K01.S01.B04.Ü6.01', 'answers'))->toBe(['Aus Rom.'])->and($j('K01.S01.B04.Ü6.01', 'choices'))->toBe(['Aus Rom.', 'In Wien.'])
        ->and(extraLw('K01.S01.B04.Ü6.01')['instr'])->toBe('Welche Antwort passt? — Which fits?')
        ->and(cauLw('K01.S01.B04.Ü7.01'))->toMatchObject(['kind' => 'fill', 'prompt' => 'Der Zug ____ um 9 Uhr ____.', 'hint' => ChuyenBaiTap::GOI_Y_NHIEU_CHO])
        ->and($j('K01.S01.B04.Ü7.01', 'answers'))->toBe(['fährt ab'])
        ->and($j('K01.S01.B04.Ü8.02', 'answers'))->toBe(['Tschüss!'])->and(extraLw('K01.S01.B04.Ü8.01')['instr'])->toBe('Ordnen Sie das Gespräch. — Order it.')
        ->and($j('K01.S02.B01.Ü9.02', 'choices'))->toBe(['richtig', 'falsch'])->and($j('K01.S02.B01.Ü9.02', 'answers'))->toBe(['falsch'])
        ->and(extraLw('K01.S02.B01.Ü10.01'))->toMatchArray(['mode' => 'write'])->and(extraLw('K01.S02.B01.Ü10.01'))->not->toHaveKey('example')
        ->and(extraLw('K01.S05.B03.S3.01')['ctx'])->toBe('**Situation:** Anna hat Geburtstag.')
        ->and(DB::table('exercises')->where('sig', 'like', 'lw:%')->count())->toBe(25);
});

it('đã nhập từ vựng trước: chương, phần, khối từ vựng nối chủ đề; bài ngữ pháp nối chủ đề bài, không nhân đôi khi chạy lại', function () {
    nhapGoiLw(['--ghi' => true], goi: 'tu-vung');
    $bc = nhapGoiLw(['--ghi' => true]);
    $chuDe = DB::table('topics')->where('code', 'like', 'lw-%')->pluck('id', 'code');

    expect(collect($bc['canh_bao'])->contains(fn ($c) => str_contains($c, 'chạy gói tu-vung trước')))->toBeFalse()
        ->and(DB::table('course_chapters')->where('code', 'K01')->value('topic_id'))->toBe($chuDe['lw-k01'])
        ->and(DB::table('course_sections')->where('code', 'K01.S01')->value('topic_id'))->toBe($chuDe['lw-k01a'])
        ->and(DB::table('course_blocks')->where('code', 'K01.S01.B01')->value('topic_id'))->toBe($chuDe['lw-k01a']);

    $bai = DB::table('grammar_lessons')->where('slug', 'lw-k01a-grammatik')->value('id');
    nhapGoiLw(['--ghi' => true]);
    expect(DB::table('grammar_lesson_links')->where('lesson_id', $bai)->where('kind', 'topic')->pluck('target_topic_id')->all())->toBe([$chuDe['lw-k01a']]);
});

it('chạy lại: không tạo, không sửa; sửa một câu thì đúng một câu sửa; bỏ một câu thì chỉ báo, không xoá', function () {
    nhapGoiLw(['--ghi' => true]);
    $bc = nhapGoiLw(['--ghi' => true]);

    foreach ($bc['ghi'] as $muc => $g) {
        expect([$muc, $g['tao'], $g['sua']])->toBe([$muc, 0, 0]);
    }

    $thu = chepMauKhoaHoc(function (array $k) {
        $k['sections'][1]['blocks'][4]['exercises'][1]['items'][0]['answer_spec']['candidates'] = ['bin', 'Bin'];
        // Bỏ câu cuối của khối (không làm lệch thứ tự các câu khác)
        array_pop($k['sections'][1]['blocks'][4]['exercises'][7]['items']);

        return $k;
    });
    $bc = nhapGoiLw(['--ghi' => true], nguon: $thu);

    expect($bc['ghi']['cau'])->toBe(['tao' => 0, 'sua' => 1, 'giu' => 23])
        ->and(json_decode((string) cauLw('K01.S01.B04.Ü2.01')->answers, true))->toBe(['bin', 'Bin'])
        ->and(cauLw('K01.S01.B04.Ü8.02'))->not->toBeNull()
        ->and(collect($bc['canh_bao'])->contains('1 câu lw: trong database không còn trong file (giữ nguyên, không xoá).'))->toBeTrue()
        ->and($bc['ghi']['bo']['sua'])->toBe(1);
});

it('câu dịch lw:TR-… của gói viet không bị đếm là câu khoá học không còn trong file', function () {
    nhapGoiLw(['--ghi' => true]);
    $mau = (array) DB::table('exercises')->where('sig', 'like', 'lw:%')->first();
    DB::table('exercises')->insert([...array_diff_key($mau, ['id' => 0]), 'sig' => 'lw:TR-A1-01-01']);

    $bc = nhapGoiLw(['--ghi' => true]);
    expect(collect($bc['canh_bao'])->contains(fn ($c) => str_contains($c, 'câu lw:')))->toBeFalse()
        ->and(DB::table('exercises')->where('sig', 'lw:TR-A1-01-01')->exists())->toBeTrue();
});

it('--ban-nhap ghi nháp; chạy lại không --ban-nhap thì xuất bản; nội dung đã xuất bản không bị kéo về nháp', function () {
    nhapGoiLw(['--ghi' => true, '--ban-nhap' => true]);
    expect(DB::table('course_chapters')->where('code', 'K01')->value('status'))->toBe('draft')
        ->and(DB::table('exercises')->where('sig', 'like', 'lw:%')->where('status', 'published')->count())->toBe(0)
        ->and(DB::table('grammar_lessons')->where('slug', 'lw-k01a-grammatik')->value('published_at'))->toBeNull();

    nhapGoiLw(['--ghi' => true]);
    nhapGoiLw(['--ghi' => true, '--ban-nhap' => true]);
    expect(DB::table('exercise_sets')->where('slug', 'like', 'lw-%')->where('status', 'draft')->count())->toBe(0)
        ->and(DB::table('grammar_lessons')->where('slug', 'lw-k01a-grammatik')->value('status'))->toBe('published');
});

it('file chương hỏng: mã 2; câu sai dạng hay thiếu đáp án: mã 1, không ghi gì', function () {
    nhapGoiLw(['--ghi' => true], 2, chepMauKhoaHoc(nguyenVan: '{"meta": '));

    $thu = chepMauKhoaHoc(function (array $k) {
        $k['sections'][1]['blocks'][4]['exercises'][0]['items'][0]['answer_spec']['correct_option_id'] = 'z';
        $k['sections'][1]['blocks'][4]['exercises'][2]['type'] = 'essay';
        $k['sections'][2]['blocks'][1]['exercises'][0]['items'][0]['answer_spec']['correct_label'] = 'ja';

        return $k;
    });
    $bc = nhapGoiLw(['--ghi' => true], 1, $thu);

    expect($bc['loi'])->toHaveCount(3)
        ->and(implode("\n", $bc['loi']))->toContain('K01.S01.B04.Ü1.01')->toContain('"essay" lạ')->toContain('K01.S02.B01.Ü9.01')
        ->and(DB::table('course_chapters')->count())->toBe(0)->and(DB::table('exercises')->where('sig', 'like', 'lw:%')->count())->toBe(0);
});

it('người học: trang bài ngữ pháp có bộ khoá học; phiên theo slug bộ có lời dặn, ngữ cảnh câu, ngữ cảnh bộ', function () {
    nhapGoiLw(['--ghi' => true]);
    $this->actingAs(User::factory()->create(['ui_locale' => 'en']));

    $bai = $this->getJson('/api/v1/ngu-phap/lw-k01a-grammatik')->assertOk()->json('data');
    expect($bai['base_lang'])->toBe('en')->and($bai['blocks'][1])->toBe(['t' => 'h2', 'x' => 'Sie oder du?'])
        ->and(collect($bai['sets'])->pluck('slug')->all())->toBe(['lw-k01-s01-b04']);

    $cau = collect($this->getJson('/api/v1/bai-tap/phien?bo=lw-k01-s01-b04&thu_tu=1&n=60')->assertOk()->json('data'));
    $ctx = $cau->firstWhere('prompt', 'Wie heißen Sie?');
    expect($cau)->toHaveCount(14)->and($ctx)->toMatchArray(['self' => true, 'ctx' => '**Situation:** Sie treffen Ben.', 'grp' => 'Ü3'])
        ->and($cau->firstWhere('kind', 'open'))->toMatchArray(['mode' => 'say', 'example' => true]);

    $doc = collect($this->getJson('/api/v1/bai-tap/phien?bo=lw-k01-s05-b00&thu_tu=1&n=20')->assertOk()->json('data'));
    expect($doc->first()['set']['context'])->toBe('**Text:** Ich heiße Ana und wohne in Wien.');
});
