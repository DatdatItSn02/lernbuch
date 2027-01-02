<?php

use App\Models\User;
use App\Support\AmThanh;
use App\Support\NhapNoiDung\XoaNoiDung;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

// Bộ giọng Lernbuch (docs/viec-giong-lernbuch.md): bật tắt bằng file đánh dấu trong thư mục audio, trang app báo cho trình duyệt bằng thẻ
// meta, thẻ từ trả địa chỉ của giọng mới, và lệnh app:giong-xuat in đúng nội dung có chữ được đọc.

beforeEach(function () {
    $this->seed();
    $this->audio = sys_get_temp_dir().'/giong-'.uniqid();
    File::ensureDirectoryExists($this->audio.'/st3-f4/ab');
    config(['noi_dung.thu_muc_audio' => $this->audio, 'app.audio.giong' => 'de_DE-kerstin-low', 'app.audio.url' => '/audio/', 'app.audio.bo_giong' => null]);
});

afterEach(fn () => File::deleteDirectory($this->audio));

/** Các dòng app:giong-xuat in ra. @return list<array<string, mixed>> */
function giongXuat(): array
{
    expect(Artisan::call('app:giong-xuat'))->toBe(0);

    return array_map(fn (string $d) => json_decode($d, true, 64, JSON_THROW_ON_ERROR), array_values(array_filter(explode("\n", Artisan::output()))));
}

/** Chữ của các dòng kiểu $k. @return list<string> */
function giongChu(array $dong, string $k = 'cau'): array
{
    return array_values(array_map(fn (array $d) => $d['t'], array_filter($dong, fn (array $d) => $d['k'] === $k)));
}

it('chưa có file đánh dấu: giọng Piper như cũ, trang app không có thẻ meta; có rồi thì bật; AUDIO_BO_GIONG ép bật hay tắt', function () {
    $this->actingAs(User::factory()->create());
    expect(AmThanh::coBoGiong())->toBeFalse()->and(AmThanh::giong())->toBe('de_DE-kerstin-low');
    $this->get('/app')->assertOk()->assertDontSee('name="giong-doc"', false);

    file_put_contents($this->audio.'/'.AmThanh::DAU_BO_GIONG, '{}');
    expect(AmThanh::coBoGiong())->toBeTrue()->and(AmThanh::giong())->toBe('st3-f4');
    $this->get('/app')->assertOk()->assertSee('<meta name="giong-doc" content="/audio">', false);

    config(['app.audio.bo_giong' => 'false']);
    expect(AmThanh::coBoGiong())->toBeFalse();
    File::delete($this->audio.'/'.AmThanh::DAU_BO_GIONG);
    config(['app.audio.bo_giong' => 'true']);
    expect(AmThanh::coBoGiong())->toBeTrue();
});

it('đã bật: thẻ trả địa chỉ file của giọng chính theo đúng mặt trước như app tính, chưa có file thì null', function () {
    $m = (new NoiDungThuSeeder)->tao();
    $m->themThe('t-banh.v', 'die Eltern (Pl.)', 'noun', null, 1, 1, 1, ['vi' => 'bố mẹ']);
    file_put_contents($this->audio.'/'.AmThanh::DAU_BO_GIONG, '{}');
    $manifest = tempnam(sys_get_temp_dir(), 'manifest');
    $dong = array_map(function (array $c) {
        $h = AmThanh::hash($c[0], $c[1]);

        return json_encode(['hash' => $h, 'path' => AmThanh::duongDan($c[0], $h), 'text' => $c[1], 'voice' => $c[0], 'speed' => 'normal', 'bytes' => 9000, 'duration_ms' => 1800], JSON_UNESCAPED_UNICODE);
    }, [['st3-f4', 'die Eltern (Pl.)'], ['st3-m4', 'Guten Tag.']]);
    file_put_contents($manifest, implode("\n", $dong));
    $this->artisan('app:audio-dang-ky', ['manifest' => $manifest])->expectsOutputToContain('Đã ghi 2 file audio (2 mới), bỏ 0 dòng lỗi.')->assertSuccessful();

    $this->actingAs(User::factory()->create());
    expect($this->getJson('/api/v1/the/'.$m->the['die Eltern (Pl.)'])->assertOk()->json('data.audio'))->toBe('/audio/'.AmThanh::duongDan('st3-f4', AmThanh::hash('st3-f4', 'die Eltern (Pl.)')))
        ->and($this->getJson('/api/v1/the/'.$m->the['das Brot'])->json('data.audio'))->toBeNull()
        ->and(iterator_to_array(AmThanh::chuThieu(AmThanh::giong(), false), false))->toContain('das Brot')->not->toContain('die Eltern (Pl.)');
});

it('đã bật: trang Nguồn và giấy phép nói rõ giọng đọc do máy tạo, bằng mô hình nào, giấy phép gì', function () {
    DB::table('content_sources')->update(['attribution' => null]);
    $this->get('/vi/quellen')->assertOk()->assertDontSee('Supertonic');
    file_put_contents($this->audio.'/'.AmThanh::DAU_BO_GIONG, '{}');
    $this->get('/vi/quellen')->assertOk()->assertSee('giọng nhân tạo, tạo bằng mô hình Supertonic 3')->assertSee('BigScience Open RAIL-M')
        ->assertSee('href="'.AmThanh::NGUON_GIONG.'"', false)->assertDontSee('Hiện chưa có nguồn nào cần ghi công.');
    $this->get('/en/quellen')->assertOk()->assertSee('computer-generated with the Supertonic 3 model');
});

it('giọng lạ thì không nhận: manifest st4, st3-f6, có dấu / bị bỏ', function (string $giong) {
    $h = AmThanh::hash($giong, 'Hallo');
    $manifest = tempnam(sys_get_temp_dir(), 'manifest');
    file_put_contents($manifest, json_encode(['hash' => $h, 'path' => AmThanh::duongDan($giong, $h), 'text' => 'Hallo', 'voice' => $giong]));
    $this->artisan('app:audio-dang-ky', ['manifest' => $manifest])->expectsOutputToContain('bỏ 1 dòng lỗi')->assertFailed();
    expect(DB::table('media_assets')->count())->toBe(0);
})->with(['st4-f4', 'st3-f6', 'st3-f4/../x', 'F4']);

it('xoá sạch nội dung: xoá thư mục giọng và file đánh dấu, file khác giữ', function () {
    file_put_contents($this->audio.'/st3-f4/ab/a.mp3', 'x');
    file_put_contents($this->audio.'/'.AmThanh::DAU_BO_GIONG, '{}');
    file_put_contents($this->audio.'/ghi-chu.txt', 'giữ');

    expect(XoaNoiDung::xoaAudio())->toBe(['thu_muc' => 1, 'tep' => 2])
        ->and(is_dir($this->audio.'/st3-f4'))->toBeFalse()
        ->and(AmThanh::coBoGiong())->toBeFalse()
        ->and(is_file($this->audio.'/ghi-chu.txt'))->toBeTrue();
});

it('xuất thẻ: mặt trước nguyên văn, câu ví dụ, câu mẫu giới từ; bỏ thẻ nháp, thẻ riêng', function () {
    $m = (new NoiDungThuSeeder)->tao();
    $m->themThe('t-banh.v', 'warten (auf + Akk.)', 'verb', null, 1, 1, 1, ['vi' => 'đợi'], viDu: [['Ich warte <b> auf dich.', ['vi' => 'x']]],
        extra: ['patterns' => [['pattern' => 'warten auf', 'example' => 'Wir warten auf den Bus.'], ['pattern' => 'hỏng', 'example' => 5], 'hỏng']]);
    $m->themThe('t-banh.v', 'der Geheimsatz', 'noun', null, 1, 1, 1, ['vi' => 'x'], viDu: [['Das ist privat.', []]], chu: User::factory()->create()->id);
    $chu = giongChu(giongXuat());

    expect($chu)->toContain('das Brötchen')->toContain('warten (auf + Akk.)')->toContain('Ich warte <b> auf dich.')->toContain('Wir warten auf den Bus.')
        ->not->toContain('der Teig')->not->toContain('der Geheimsatz')->not->toContain('Das ist privat.');
});

it('xuất ngữ pháp, động từ, ảnh mỗi ngày: chỉ nội dung đang hiện', function () {
    (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    DB::table('verbs')->where('infinitive', 'lesen')->update(['extra' => json_encode(['example' => ['de' => 'Ich lese ein Buch.', 'en' => null]])]);
    DB::table('verbs')->where('infinitive', 'anrufen')->update(['conjugation' => json_encode(['example' => 'Ich rufe dich an.'])]);
    taoAnhNgay(soTu: 2);
    taoAnhNgay(['status' => 'off'], 3);
    $dong = giongXuat();
    $np = array_values(array_filter($dong, fn (array $d) => $d['k'] === 'np'));

    expect(giongChu($dong))->toContain('lesen')->toContain('Ich lese ein Buch.')->toContain('Ich rufe dich an.')->toContain('das Wort0')->toContain('das Wort1')->not->toContain('das Wort2')
        ->and($np)->toHaveCount(DB::table('grammar_lessons')->where('status', 'published')->count())
        ->and(collect($np)->flatMap(fn (array $d) => $d['b'])->pluck('x')->all())->toContain('Das Brot ist frisch.')->not->toContain('Chưa xuất bản.');
});

it('30/12 xuất bài đọc kèm bảng từ, bài mẫu viết, câu bài tập, lời mở của khoá học; nội dung nháp, câu mở, trắc nghiệm không chỗ trống thì không', function () {
    $this->artisan('app:nhap-lernweb', ['goi' => 'khoa-hoc', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    taoBaiDoc(['glossary' => json_encode([['de' => 'der Supermarkt', 'en' => 'supermarket'], ['en' => 'hỏng'], ['de' => 'kaufte ... ein', 'en' => 'bought', 'mark' => ['p' => 0]]])], "Anna kauft ein.\n\nSie geht.");
    taoBaiDoc(['status' => 'draft'], 'Das ist geheim.');
    taoDeViet(['sample' => 'Liebe Lena, komm bitte!']);
    taoDeViet(['sample' => 'Auch das ist geheim.', 'status' => 'draft']);
    taoDeViet(['kind' => 'rewrite', 'sample' => null, 'items' => json_encode([['id' => '1', 'sentence' => 'x', 'sample' => 'Trotz des Regens ging er.']])]);
    $bo = DB::table('exercises')->where('status', 'published')->value('set_id');
    $them = fn (array $d) => DB::table('exercises')->insert(['set_id' => $bo, 'sig' => uniqid('t'), 'status' => 'published', 'sort' => 99, 'created_at' => time(), 'updated_at' => time(), ...$d]);
    $them(['kind' => 'fill', 'prompt' => 'Ich ____ müde.', 'answers' => '["bin","war"]']);
    $them(['kind' => 'mc', 'prompt' => 'Er kommt ____ acht.', 'answers' => '["um"]', 'choices' => '["um","am"]']);
    $them(['kind' => 'mc', 'prompt' => 'Ist das richtig?', 'answers' => '["falsch"]', 'choices' => '["richtig","falsch"]']);
    $them(['kind' => 'open', 'prompt' => 'Schreiben Sie.', 'answers' => '["Bài mẫu mở"]']);
    $them(['kind' => 'fill', 'prompt' => 'Nháp ____', 'answers' => '["nháp"]', 'status' => 'draft']);
    $dong = collect(giongXuat());
    $bt = $dong->where('k', 'bt');

    expect($dong->where('k', 'bai')->pluck('d')->all())->toBe([['Anna kauft ein.', 'Sie geht.']])
        ->and(giongChu($dong->all()))->toContain('der Supermarkt')->toContain('kaufte ein')->toContain('Trotz des Regens ging er.')
        ->and(giongChu($dong->all(), 'mau'))->toContain('Liebe Lena, komm bitte!')->not->toContain('Auch das ist geheim.')
        ->and($bt->pluck('p')->all())->toContain('Ich ____ müde.')->toContain('Er kommt ____ acht.')->not->toContain('Ist das richtig?')->not->toContain('Schreiben Sie.')->not->toContain('Nháp ____')
        ->and($bt->firstWhere('p', 'Ich ____ müde.'))->toBe(['k' => 'bt', 'l' => 'fill', 'p' => 'Ich ____ müde.', 'a' => 'bin'])
        ->and($dong->where('k', 'mo')->pluck('l')->unique()->diff(['overview', 'pronunciation'])->all())->toBe([])
        ->and($dong->where('k', 'mo')->count())->toBeGreaterThan(0);
});

it('xuất khoá học, lời thoại, câu đọc theo, bài mẫu nói; bài riêng, bài không phải giọng máy, bộ nháp thì không', function () {
    foreach (['khoa-hoc', 'nghe', 'noi'] as $goi) {
        $this->artisan('app:nhap-lernweb', ['goi' => $goi, 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    }
    taoBaiNghe(['kind' => 'tts', 'owner_user_id' => User::factory()->create()->id], '0:00 Das ist geheim.');
    taoBaiNghe([], '0:00 Das ist ein Video.');
    taoDeNoi(['sample' => 'Ich heiße Mai. Ich wohne in Köln.']);
    DB::table('speaking_sets')->where('code', 'lw-sp-goe-b1-01')->update(['status' => 'draft']);
    $dong = collect(giongXuat());
    $loi = $dong->where('k', 'loi')->pluck('s')->all();
    $khoi = $dong->where('k', 'khoi');
    $choPhep = DB::table('speaking_parts')->whereNotNull('sample')->where('set_id', DB::table('speaking_sets')->where('code', 'lw-sp-goe-a1-01')->value('id'))->count();

    expect($loi)->toContain([['Ana', 'Hallo!']])->and(json_encode($loi))->not->toContain('geheim')->not->toContain('Video')
        ->and($khoi->pluck('l')->unique()->values()->all())->toContain('dialog')->toContain('vocab')->toContain('grammar')
        ->and($khoi->every(fn (array $d) => trim($d['b']) !== ''))->toBeTrue()
        ->and($dong->where('k', 'doc')->count())->toBe(DB::table('speaking_sentences')->where('status', 'published')->count())
        ->and($dong->where('k', 'mau')->pluck('t')->all())->toContain('Ich heiße Mai. Ich wohne in Köln.')
        ->and($dong->where('k', 'noi')->count())->toBe($choPhep)->toBeGreaterThan(0);
});
