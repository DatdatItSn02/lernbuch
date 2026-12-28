<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

// docs/viec-moi-tieng.md bước 4 và 5: gói ban-dich, tên tiếng Việt lúc nhập, và các API của khoá học theo tiếng giao diện.
// Mẫu tests/fixtures/ban-dich/vi trên khoá học tests/fixtures/lernweb-v6.

beforeEach(function () {
    $this->seed();
    config(['lernweb.ban_dich' => base_path('tests/fixtures/ban-dich')]);

    foreach (['tu-vung', 'khoa-hoc', 'nghe'] as $goi) {
        nhapBanDich($goi);
    }
});

/**
 * @param  array<string, mixed>  $them
 * @return array<string, mixed>
 */
function nhapBanDich(string $goi = 'ban-dich', array $them = ['--ghi' => true], int $maThoat = 0): array
{
    $json = tempnam(sys_get_temp_dir(), 'lwbd');
    test()->artisan('app:nhap-lernweb', ['goi' => $goi, 'nguon' => base_path('tests/fixtures/lernweb-v6'), '--json' => $json, ...$them])->assertExitCode($maThoat)->run();

    return json_decode((string) file_get_contents($json), true) ?? [];
}

/** GET bằng một người học dùng giao diện tiếng này. */
function layTieng(string $tieng, string $duong): mixed
{
    test()->actingAs(User::factory()->create(['ui_locale' => $tieng]));

    return test()->getJson($duong)->assertOk()->json('data');
}

it('gói ban-dich: chạy thử không ghi; ghi rồi chạy lại 0 tạo 0 sửa; dòng người quản trị đã sửa hay duyệt thì giữ', function () {
    $thu = nhapBanDich('ban-dich', []);
    expect($thu['so'])->toMatchArray(['manh_vi' => 16, 'ban_dich_vi sẽ tạo' => 16, 'ban_dich_vi sẽ sửa' => 0])->and($thu['da_ghi'])->toBeFalse()
        ->and(DB::table('content_translations')->where('lang', 'vi')->count())->toBe(0);

    expect(nhapBanDich()['ghi'])->toBe(['ban_dich_vi' => ['tao' => 16, 'sua' => 0, 'giu' => 0]])
        ->and(nhapBanDich()['ghi'])->toBe(['ban_dich_vi' => ['tao' => 0, 'sua' => 0, 'giu' => 16]]);
    $dong = DB::table('content_translations')->where('lang', 'vi')->where('src_text', 'Hallo! | Hi!')->first();
    expect([$dong->text, $dong->kind, $dong->ref, $dong->origin, $dong->reviewed_at])->toBe(['Chào bạn!', 'lernweb', 'mau', 'machine', null])
        ->and(json_decode(dongNhatKy('noi_dung.nhap_lernweb')['changes'], true)['after']['goi'])->toBe('ban-dich');

    $sua = fn (string $goc, array $cot) => DB::table('content_translations')->where('lang', 'vi')->where('src_text', $goc)->update($cot);
    $sua('Hello!', ['text' => 'Chào!', 'updated_by' => nhanVien('content_editor')->id]);
    $sua('Greeting', ['text' => 'Lời chào', 'reviewed_at' => time()]);
    $sua('Zwei Formen.', ['text' => 'cũ']);
    $bc = nhapBanDich();
    expect($bc['ghi'])->toBe(['ban_dich_vi' => ['tao' => 0, 'sua' => 1, 'giu' => 15]])->and($bc['so']['nguoi_sua_vi'])->toBe(2)
        ->and(DB::table('content_translations')->where('src_text', 'Hello!')->value('text'))->toBe('Chào!')
        ->and(DB::table('content_translations')->where('src_text', 'Zwei Formen.')->value('text'))->toBe('Có hai dạng.');
});

it('gói ban-dich: file hỏng thì mã 1, không ghi; --ban-nhap không ghi; có --nguon-ma hay thiếu thư mục thì mã 2', function () {
    $goc = sys_get_temp_dir().'/bd-'.uniqid();
    mkdir("{$goc}/vi", 0777, true);
    file_put_contents("{$goc}/vi/k.jsonl", '{"en": "A", "vi": "B"}'."\n".'{"en": "C"}'."\n");
    config(['lernweb.ban_dich' => $goc]);
    expect(implode("\n", nhapBanDich('ban-dich', ['--ghi' => true], 1)['loi']))->toContain('vi/k.jsonl dòng 2: thiếu vi')
        ->and(DB::table('content_translations')->where('lang', 'vi')->count())->toBe(0);
    // Tên chủ đề lấy từ cùng file: hỏng thì gói nhập dừng, không ghi tên tiếng Anh đè lên tên đã dịch
    $this->artisan('app:nhap-lernweb', ['goi' => 'tu-vung', 'nguon' => base_path('tests/fixtures/lernweb-v6'), '--ghi' => true])->expectsOutputToContain('File bản dịch có lỗi')->assertExitCode(2);

    config(['lernweb.ban_dich' => base_path('tests/fixtures/ban-dich')]);
    expect(implode("\n", nhapBanDich('ban-dich', ['--ghi' => true, '--ban-nhap' => true])['canh_bao']))->toContain('--ban-nhap thì không ghi')
        ->and(DB::table('content_translations')->where('lang', 'vi')->count())->toBe(0);

    $goi = ['goi' => 'ban-dich', 'nguon' => base_path('tests/fixtures/lernweb-v6'), '--ghi' => true];
    $this->artisan('app:nhap-lernweb', [...$goi, '--nguon-ma' => 'lernweb'])->expectsOutputToContain('không gắn nguồn')->assertExitCode(2);
    config(['lernweb.ban_dich' => '/khong/co']);
    $this->artisan('app:nhap-lernweb', $goi)->expectsOutputToContain('Không thấy file .jsonl nào')->assertExitCode(2);
});

it('tên lúc nhập: chủ đề, chương, chương ngữ pháp, bài ngữ pháp có tên tiếng Việt; tên tiếng Anh giữ nguyên; chưa có bản dịch thì như cũ', function () {
    $chuDe = fn (string $ma) => (array) DB::table('topics')->where('code', $ma)->first(['name_vi', 'name_en']);
    expect($chuDe('lw-k01'))->toBe(['name_vi' => 'Hallo! · Xin chào!', 'name_en' => 'Hallo! · Hello!'])
        ->and($chuDe('lw-k01a'))->toBe(['name_vi' => 'Guten Tag! — Chào hỏi', 'name_en' => 'Guten Tag! — Greeting'])
        ->and($chuDe('lw-k03'))->toBe(['name_vi' => 'Dinge um uns · Things around us', 'name_en' => 'Dinge um uns · Things around us'])
        ->and(DB::table('course_chapters')->orderBy('code')->pluck('title_vi', 'code')->all())->toBe(['K01' => 'Xin chào!', 'K03' => null])
        ->and(DB::table('grammar_chapters')->where('code', 'A1-K01')->value('name_vi'))->toBe('K01 · Hallo! · Xin chào!')
        ->and(DB::table('grammar_lessons')->where('slug', 'lw-k01a-grammatik')->first(['title', 'title_vi', 'title_en']))
        ->toEqual((object) ['title' => 'K01A · Sie oder du? · Das Verb · sein', 'title_vi' => 'K01A · Dùng Sie hay du? · Das Verb · sein', 'title_en' => 'K01A · Sie oder du? · Das Verb · sein']);

    // Chạy lại không đổi gì
    expect(nhapBanDich('tu-vung')['ghi']['chu_de_tang_2'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 4])
        ->and(nhapBanDich('khoa-hoc')['ghi']['chuong'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 2]);
});

it('phần của khoá học: giao diện Việt hiện bản dịch trong lời mở đầu, mục tiêu, từ vựng, hội thoại, ngữ pháp; giao diện Anh nguyên văn', function () {
    nhapBanDich();
    $than = fn (string $tieng, string $phan) => collect(layTieng($tieng, "/api/v1/khoa-hoc/K01/{$phan}")['blocks'])->pluck('body', 'code')->all();
    $vi = $than('vi', 'S01');
    $en = $than('en', 'S01');

    expect(layTieng('vi', '/api/v1/khoa-hoc/K01/S00')['intro'])->toBe("**Chào mừng.** Tổng quan ngắn.\n\n| | |\n|---|---|\n| **Thời gian** | 8 tiếng |")
        ->and($vi['K01.S01.B00'])->toBe('- Ich kann grüßen. — *Tôi biết chào hỏi.*')->and($en['K01.S01.B00'])->toBe('- Ich kann grüßen. — *I can greet.*')
        ->and($vi['K01.S01.B01'])->toBe("| Deutsch | English |\n|---|---|\n| Hallo! | xin chào |")
        ->and($vi['K01.S01.B02'])->toContain('| Ana | Hallo! | Chào bạn! |')->and($en['K01.S01.B02'])->toContain('| Ana | Hallo! | Hi! |')
        ->and($vi['K01.S01.B03'])->toContain('**1. Dùng Sie hay du?** Có hai dạng.')->toContain('| Ví dụ |')->toContain('> **Mẹo:** Đọc to.')->toContain('**2. Das Verb.** Position 2.')
        ->and($en['K01.S01.B03'])->toContain('**1. Sie oder du?** Zwei Formen.');

    // Bài ngữ pháp của phần đó: cùng bản dịch; danh sách bài có tên tiếng Việt
    $bai = layTieng('vi', '/api/v1/ngu-phap/lw-k01a-grammatik');
    $khoi = collect($bai['blocks']);
    expect($khoi->where('t', 'h2')->pluck('x')->all())->toBe(['Dùng Sie hay du?', 'Das Verb', 'sein'])->and($khoi->pluck('x')->implode("\n"))->toContain('Có hai dạng.')->toContain('> **Mẹo:** Đọc to.')
        ->and($bai['title_local'])->toBe('K01A · Dùng Sie hay du? · Das Verb · sein')
        ->and(collect(layTieng('en', '/api/v1/ngu-phap/lw-k01a-grammatik')['blocks'])->pluck('x')->implode("\n"))->toContain('Zwei Formen.')->not->toContain('Có hai dạng.');
});

it('bài tập: lời dặn, đề, tình huống theo tiếng giao diện; lựa chọn, đáp án giữ nguyên nên vẫn chấm đúng', function () {
    nhapBanDich();
    $slug = 'lw-k01-s01-b04';
    $cau = fn (string $tieng) => collect(layTieng($tieng, "/api/v1/bai-tap/tai/{$slug}"));
    $vi = $cau('vi');
    $en = $cau('en');

    expect($vi->firstWhere('kind', 'mc')['instr'])->toBe('Was passt? — Câu nào hợp?')->and($en->firstWhere('kind', 'mc')['instr'])->toBe('Was passt? — What fits?')
        ->and($vi->firstWhere('mode', 'say')['prompt'])->toBe('Nói tên của bạn.')->and($en->firstWhere('mode', 'say')['prompt'])->toBe('Say your name.')
        ->and($vi->firstWhere('ctx', '!=', null)['ctx'])->toBe('**Tình huống:** Bạn gặp Ben.')
        ->and($vi->firstWhere('ctx', '!=', null)['instr'])->toBe('Sie → du. — Đổi từ Sie sang du.')
        ->and($vi->map(fn ($c) => [$c['id'], $c['answers'], collect($c['options'])->sort()->values()->all()])->all())
        ->toEqual($en->map(fn ($c) => [$c['id'], $c['answers'], collect($c['options'])->sort()->values()->all()])->all());
});

it('bài tập: lựa chọn viết bằng tiếng Anh có chữ để hiện ở tiếng giao diện, chữ gửi đi vẫn là chữ gốc', function () {
    nhapBanDich();
    $id = (int) DB::table('exercises')->where('sig', 'like', '%K01.S01.B04.Ü1.01')->value('id');
    DB::table('exercises')->where('id', $id)->update(['choices' => json_encode(['Hello!', 'Gute Nacht!']), 'answers' => json_encode(['Hello!'])]);
    $cau = fn (string $tieng) => collect(layTieng($tieng, '/api/v1/bai-tap/tai/lw-k01-s01-b04'))->firstWhere('id', $id);
    $vi = $cau('vi');

    expect($vi['options'])->toEqualCanonicalizing(['Hello!', 'Gute Nacht!'])->and($vi['answers'])->toBe(['Hello!'])
        ->and(array_combine($vi['options'], $vi['options_text']))->toEqual(['Hello!' => 'Xin chào!', 'Gute Nacht!' => 'Gute Nacht!'])
        // giao diện tiếng Anh, hay câu không có lựa chọn nào có bản dịch: không có trường này
        ->and($cau('en'))->not->toHaveKey('options_text')
        ->and(collect(layTieng('vi', '/api/v1/bai-tap/tai/lw-k01-s01-b04'))->where('id', '!=', $id)->filter(fn ($c) => array_key_exists('options_text', $c))->all())->toBe([]);
});

it('bài nghe: bản dịch của câu theo tiếng giao diện; ghi chú của thẻ từ dịch từng phần', function () {
    nhapBanDich();
    $id = DB::table('listening_clips')->where('code', 'K01.S01.B02')->value('id');
    $dich = fn (string $tieng) => array_column(layTieng($tieng, "/api/v1/nghe/{$id}")['segments'] ?? [], 'translation');
    expect($dich('vi'))->toBe(['Chào bạn!'])->and($dich('en'))->toBe(['Hi!']);

    $the = DB::table('cards')->where('card_key', 'lw-v-00003-1')->value('id');
    DB::table('cards')->where('id', $the)->update(['note' => 'Greeting · no article', 'extra' => json_encode(['patterns' => [['pattern' => 'x', 'meaning' => 'Greeting'], ['pattern' => 'y']]])]);
    $vi = layTieng('vi', "/api/v1/the/{$the}");
    expect($vi['note'])->toBe('Chào hỏi · no article')->and($vi['extra']['patterns'])->toEqual([['pattern' => 'x', 'meaning' => 'Chào hỏi'], ['pattern' => 'y']])
        ->and(layTieng('en', "/api/v1/the/{$the}")['note'])->toBe('Greeting · no article');

    // Ghi chú viết bằng tiếng Đức: bản dịch riêng của ghi chú
    DB::table('cards')->where('id', $the)->update(['note' => 'Greeting · der volle Name']);
    expect(layTieng('vi', "/api/v1/the/{$the}")['note'])->toBe('Chào hỏi · der volle Name = họ tên đầy đủ')
        ->and(layTieng('en', "/api/v1/the/{$the}")['note'])->toBe('Greeting · der volle Name');
});
