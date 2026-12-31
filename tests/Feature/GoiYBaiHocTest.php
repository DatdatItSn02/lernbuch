<?php

use App\Models\User;
use App\Support\GoiYBaiHoc;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Gợi ý kèm bài học (docs/viec-giai-thich.md đợt 2, phần dữ liệu): database/data/goi-y-bai-hoc/*.json qua các API có sẵn.

beforeEach(fn () => $this->seed());

function goiYTheo(string $tieng, string $duong): array
{
    test()->actingAs(User::factory()->create(['ui_locale' => $tieng]));

    return test()->getJson($duong)->assertOk()->json();
}

it('bài ngữ pháp của khoá học có thẻ tóm tắt theo tiếng giao diện; bài khác thì không có trường cards', function () {
    test()->artisan('app:nhap-lernweb', ['goi' => 'khoa-hoc', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    $vi = goiYTheo('vi', '/api/v1/ngu-phap/lw-k01a-grammatik')['data']['cards'];
    $en = goiYTheo('en', '/api/v1/ngu-phap/lw-k01a-grammatik')['data']['cards'];

    expect($vi)->toHaveCount(3)->and($vi[0]['title'])->toBe('Sie hay du?')->and($en[0]['title'])->toBe('Sie or du?')
        ->and($vi[0]['examples'][1])->toBe(['de' => 'Wie heißt du?', 'gloss' => 'Bạn tên gì?'])
        ->and($en[0]['examples'][1]['gloss'])->toBe('What’s your name? (informal)');

    DB::table('grammar_lessons')->where('slug', 'lw-k01a-grammatik')->update(['slug' => 'bai-khac']);
    expect(goiYTheo('vi', '/api/v1/ngu-phap/bai-khac')['data'])->not->toHaveKey('cards');
});

it('bài đọc có focus, đề nói và đề viết có plan theo mã; mã không có trong file thì không có trường', function () {
    $doc = taoBaiDoc(['code' => 'lesen-a1-03']);
    $noi = taoDeNoi(['code' => 'sprechen-lw-sp-goe-a1-01-long-01']);
    $viet = taoDeViet(['code' => 'schreiben-goethe-a1-new-09']);

    expect(goiYTheo('vi', "/api/v1/doc/{$doc}")['data']['focus'])->toBe('Ai đang học gì? Chuyện gì xảy ra với cà phê?')
        ->and(goiYTheo('en', "/api/v1/doc/{$doc}")['data']['focus'])->toStartWith('Identify who studies what')
        ->and(goiYTheo('vi', "/api/v1/noi/{$noi}")['data']['plan'])->toBe(['text' => 'Từ lúc thức dậy đến buổi tối, kể theo thứ tự. Dùng danach để nối hai việc.', 'example' => 'Nach dem Frühstück fahre ich mit dem Bus zur Arbeit.'])
        ->and(goiYTheo('vi', "/api/v1/viet/{$viet}")['data']['plan'])->toBe(['text' => 'Familienname là họ. Postleitzahl là mã bưu chính, cần giữ đủ từng chữ số.']);

    foreach (['doc' => taoBaiDoc(['code' => 'khac']), 'noi' => taoDeNoi(), 'viet' => taoDeViet()] as $loai => $id) {
        expect(goiYTheo('vi', "/api/v1/{$loai}/{$id}")['data'])->not->toHaveKey('focus')->not->toHaveKey('plan');
    }
});

it('câu bài tập hỏi về hội thoại thì có refs là mã khối; câu khác, mã lạ thì không', function () {
    expect(GoiYBaiHoc::nguLieu('lw:K20.S01.B04.Ü7.02'))->toBe(['refs' => ['dialog' => 'K20.S01.B02']])
        ->and(GoiYBaiHoc::nguLieu('lw:K20.S01.B04.Ü1.01'))->toBe([])->and(GoiYBaiHoc::nguLieu('lw:'))->toBe([])
        ->and(GoiYBaiHoc::nguLieu('x-1'))->toBe([])->and(GoiYBaiHoc::nguLieu(null))->toBe([]);

    test()->artisan('app:nhap-lernweb', ['goi' => 'khoa-hoc', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    DB::table('exercises')->where('sig', 'lw:K01.S01.B04.Ü1.01')->update(['sig' => 'lw:K20.S01.B04.Ü7.01']);
    $cau = collect(goiYTheo('vi', '/api/v1/bai-tap/phien?bo=lw-k01-s01-b04&n=50')['data']);

    expect($cau->filter(fn ($c) => isset($c['refs']))->pluck('refs')->all())->toBe([['dialog' => 'K20.S01.B02']])->and($cau->count())->toBeGreaterThan(5);
});

it('Điền câu: chưa có câu từ thẻ thì kèm câu tự luyện đúng cấp; có rồi thì không kèm', function () {
    $this->seed(NoiDungThuSeeder::class);
    expect(goiYTheo('vi', '/api/v1/bai-tap/dien-cau'))->not->toHaveKey('quick');

    $r = goiYTheo('vi', '/api/v1/bai-tap/dien-cau?cap=2');
    expect($r['data'])->toBe([])->and($r['quick'])->toHaveCount(10)->and(array_unique(array_column($r['quick'], 'level')))->toBe(['A2']);

    DB::table('cards')->update(['cloze' => null]);
    $r = goiYTheo('en', '/api/v1/bai-tap/dien-cau');
    expect($r['quick'])->toHaveCount(10)->and($r['quick'][0])->toMatchArray(['id' => 'a1-01', 'level' => 'A1', 'options' => ['heißt', 'heiße', 'heißen'], 'correct' => 2])
        ->and($r['quick'][0]['feedback'])->toBe('Formal Sie takes heißen. With du, use heißt.');
});

it('dữ liệu thật: đủ số, chỗ giải thích nào cũng có tiếng Anh và tiếng Việt, câu điền có đúng một chỗ trống', function () {
    $doc = fn (string $t) => json_decode((string) file_get_contents(database_path("data/goi-y-bai-hoc/{$t}.json")), true);
    $so = [];
    $kiem = function (array $v) use (&$kiem): void {
        if (array_key_exists('en', $v) || array_key_exists('vi', $v)) {
            expect(trim($v['en']))->not->toBe('')->and(trim($v['vi']))->not->toBe('')->and($v['en'])->not->toBe($v['vi']);

            return;
        }

        array_map($kiem, array_filter($v, 'is_array'));
    };

    foreach (['ngu-phap', 'doc', 'noi', 'viet', 'ngu-lieu', 'dien-cau'] as $t) {
        $so[$t] = count($doc($t));
        $kiem($doc($t));
    }

    expect($so)->toBe(['ngu-phap' => 216, 'doc' => 100, 'noi' => 30, 'viet' => 32, 'ngu-lieu' => 283, 'dien-cau' => 60]);

    foreach ($doc('dien-cau') as $c) {
        expect(substr_count($c['sentence'], '____'))->toBe(1)->and($c['options'])->toHaveKey($c['correct'])->and(count(array_unique($c['options'])))->toBe(3);
    }
    foreach ($doc('ngu-lieu') as $nhom => $r) {
        foreach ($r as $loai => $khoi) {
            expect(['dialog', 'text'])->toContain($loai)->and($khoi)->toMatch('/^K\d\d\.S\d\d\.B\d\d$/')->and(substr($khoi, 0, 7))->toBe(substr($nhom, 0, 7));
        }
    }
});
