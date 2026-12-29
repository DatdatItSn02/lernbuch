<?php

use App\Support\AnhTu\KhoAnhTu;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Sleep;
use Illuminate\Support\Str;

// Ảnh chụp thật cho thẻ từ: lệnh app:nap-anh-tu (docs/ke-hoach-anh-tu-vung.md).

beforeEach(function () {
    Storage::fake(KhoAnhTu::O);
    Http::preventStrayRequests();
    KhoAnhTu::$gdThu = null;
    Sleep::fake();
});

function theAnhTu(string $khoa, array $doi = []): int
{
    return DB::table('cards')->insertGetId(['lang' => 'de', 'collection' => 'vocab', 'card_key' => $khoa, 'front' => 'der Hund',
        'status' => 'published', 'created_at' => time(), ...$doi]);
}

function fileAnhTu(array $ds): string
{
    $duong = storage_path('framework/testing/anh-tu-'.Str::random(6).'.json');
    @mkdir(dirname($duong), 0777, true);
    file_put_contents($duong, json_encode($ds, JSON_UNESCAPED_UNICODE));

    return $duong;
}

function mucAnhTu(array $doi = []): array
{
    return ['card_key' => 'lw-v-00001-1', 'url' => 'tests/fixtures/anh-ngay/rong-1920.jpg', 'giay_phep' => 'CC0',
        'file_commons' => 'File:Dog.jpg', 'tac_gia' => 'Ai đó', 'trang' => 'https://commons.wikimedia.org/wiki/File:Dog.jpg', ...$doi];
}

it('gắn ảnh: thẻ có image p-…, image_quality 2, file trong kho, sổ media_assets có nguồn và ghi chú', function () {
    $id = theAnhTu('lw-v-00001-1');

    $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([mucAnhTu()])])->assertSuccessful()->expectsOutputToContain('Gắn 1, đã có ảnh 0, bỏ qua 0');

    $the = DB::table('cards')->find($id);
    $ma = KhoAnhTu::ma(file_get_contents(base_path('tests/fixtures/anh-ngay/rong-1920.jpg')));
    expect($the->image)->toBe('p-'.$ma)->and((int) $the->image_quality)->toBe(2);
    Storage::disk(KhoAnhTu::O)->assertExists("{$ma}.jpg");
    Storage::disk(KhoAnhTu::O)->assertExists("{$ma}-v.jpg");

    $tep = DB::table('media_assets')->where('kind', 'image')->where('disk', 'anh-tu')->first();
    expect($tep->path)->toBe("{$ma}.jpg")
        ->and($tep->text_content)->toContain('File:Dog.jpg')->toContain('CC0')
        ->and(DB::table('content_sources')->where('id', $tep->source_id)->value('code'))->toBe('wikimedia-commons');

    if (KhoAnhTu::coGd()) {
        // mọi ảnh cùng khung: ảnh thẻ 640 x 480 (4:3), ảnh nhỏ 96 x 96, dù ảnh gốc 3:2
        expect(array_slice(getimagesizefromstring(Storage::disk(KhoAnhTu::O)->get("{$ma}.jpg")), 0, 2))->toBe([640, 480])
            ->and(array_slice(getimagesizefromstring(Storage::disk(KhoAnhTu::O)->get("{$ma}-v.jpg")), 0, 2))->toBe([96, 96]);
    }
});

it('ảnh Pixabay (file trong kho mã nguồn): nguồn pixabay, giấy phép Pixabay được nhận; điểm giữ lệch vẫn ra đúng khung', function () {
    theAnhTu('lw-v-00001-1');

    $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([mucAnhTu(['nguon' => 'pixabay', 'giay_phep' => 'Pixabay Content License',
        'file_commons' => 'Pixabay 12345', 'tam' => [0, 100]])])])->assertSuccessful()->expectsOutputToContain('Gắn 1');

    $tep = DB::table('media_assets')->where('kind', 'image')->first();
    expect(DB::table('content_sources')->where('id', $tep->source_id)->value('code'))->toBe('pixabay')
        ->and($tep->text_content)->toStartWith('Pixabay');

    if (KhoAnhTu::coGd()) {
        expect(array_slice(getimagesizefromstring(Storage::disk(KhoAnhTu::O)->get($tep->path)), 0, 2))->toBe([640, 480]);
    }
});

it('không có GD: giữ nguyên file gốc cho cả ảnh thẻ và ảnh nhỏ', function () {
    KhoAnhTu::$gdThu = false;
    theAnhTu('lw-v-00001-1');

    $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([mucAnhTu()])])->assertSuccessful();

    $goc = file_get_contents(base_path('tests/fixtures/anh-ngay/rong-1920.jpg'));
    $ma = KhoAnhTu::ma($goc);
    expect(Storage::disk(KhoAnhTu::O)->get("{$ma}.jpg"))->toBe($goc)->and(Storage::disk(KhoAnhTu::O)->get("{$ma}-v.jpg"))->toBe($goc);
    KhoAnhTu::$gdThu = null;
});

it('chạy lại: thẻ đã có ảnh thì bỏ qua, không tải; --tai-lai thì thay ảnh và dọn file cũ không còn ai dùng', function () {
    Http::fake([
        'anh.example/a.jpg' => Http::response(file_get_contents(base_path('tests/fixtures/anh-ngay/rong-1920.jpg'))),
        'anh.example/b.jpg' => Http::response(file_get_contents(base_path('tests/fixtures/anh-ngay/rong-2400.jpg'))),
    ]);
    $id = theAnhTu('lw-v-00001-1');
    $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([mucAnhTu(['url' => 'https://anh.example/a.jpg'])])])->assertSuccessful();
    $cu = DB::table('cards')->find($id)->image;

    $file = fileAnhTu([mucAnhTu(['url' => 'https://anh.example/b.jpg'])]);
    $this->artisan('app:nap-anh-tu', ['file' => $file])->assertSuccessful()->expectsOutputToContain('Gắn 0, đã có ảnh 1');
    Http::assertSentCount(1);
    expect(DB::table('cards')->find($id)->image)->toBe($cu);

    $this->artisan('app:nap-anh-tu', ['file' => $file, '--tai-lai' => true])->assertSuccessful()->expectsOutputToContain('Gắn 1');
    $moi = DB::table('cards')->find($id)->image;
    expect($moi)->not->toBe($cu)->and(DB::table('media_assets')->where('kind', 'image')->count())->toBe(1);
    Storage::disk(KhoAnhTu::O)->assertMissing(substr($cu, 2).'.jpg');
    Storage::disk(KhoAnhTu::O)->assertMissing(substr($cu, 2).'-v.jpg');
    Storage::disk(KhoAnhTu::O)->assertExists(substr($moi, 2).'.jpg');
});

it('thay_cho: chỉ thay đúng ảnh cũ đã nêu, chạy lại không thay nữa, ảnh tự chọn thì để yên, sai dạng thì bỏ qua', function () {
    $cuTrang = 'https://commons.wikimedia.org/wiki/File:Dog.jpg';
    $moiTrang = 'https://commons.wikimedia.org/wiki/File:Cat.jpg';
    $id = theAnhTu('lw-v-00001-1');
    $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([mucAnhTu()])])->assertSuccessful();
    $cu = DB::table('cards')->find($id)->image;
    $moi = ['url' => 'tests/fixtures/anh-ngay/rong-2400.jpg', 'trang' => $moiTrang];

    // ảnh đang dùng không phải ảnh cũ đã nêu (kể cả khi chỉ giống phần đầu địa chỉ): để yên
    foreach (['https://commons.wikimedia.org/wiki/File:Khac.jpg', 'https://commons.wikimedia.org/wiki/File:Do'] as $khac) {
        $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([mucAnhTu([...$moi, 'thay_cho' => $khac])])])->assertSuccessful()->expectsOutputToContain('Gắn 0, đã có ảnh 1, bỏ qua 0');
    }

    $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([mucAnhTu([...$moi, 'thay_cho' => 'File:Dog.jpg'])])])->assertSuccessful()->expectsOutputToContain('Gắn 0, đã có ảnh 0, bỏ qua 1');
    expect(DB::table('cards')->find($id)->image)->toBe($cu);

    $file = fileAnhTu([mucAnhTu([...$moi, 'thay_cho' => $cuTrang])]);
    $this->artisan('app:nap-anh-tu', ['file' => $file, '--thu' => true])->assertSuccessful()->expectsOutputToContain('Sẽ gắn 1, đã có ảnh 0, bỏ qua 0, trong đó thay ảnh cũ 1');
    expect(DB::table('cards')->find($id)->image)->toBe($cu);

    $this->artisan('app:nap-anh-tu', ['file' => $file])->assertSuccessful()->expectsOutputToContain('Gắn 1, đã có ảnh 0, bỏ qua 0, trong đó thay ảnh cũ 1');
    $sau = DB::table('cards')->find($id)->image;
    expect($sau)->not->toBe($cu)->and(DB::table('media_assets')->where('kind', 'image')->pluck('text_content')->all())->toHaveCount(1)->{0}->toEndWith($moiTrang);
    Storage::disk(KhoAnhTu::O)->assertMissing(substr($cu, 2).'.jpg');

    $this->artisan('app:nap-anh-tu', ['file' => $file])->assertSuccessful()->expectsOutputToContain('Gắn 0, đã có ảnh 1');
    expect(DB::table('cards')->find($id)->image)->toBe($sau);
});

it('hai thẻ cùng một ảnh: một file, một dòng sổ', function () {
    theAnhTu('lw-v-00001-1');
    theAnhTu('lw-v-00002-1');

    $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([mucAnhTu(), mucAnhTu(['card_key' => 'lw-v-00002-1'])])])->assertSuccessful()
        ->expectsOutputToContain('Gắn 2');

    expect(DB::table('cards')->whereIn('card_key', ['lw-v-00001-1', 'lw-v-00002-1'])->pluck('image')->unique()->count())->toBe(1)
        ->and(DB::table('media_assets')->where('kind', 'image')->count())->toBe(1);
});

it('hai thẻ liền nhau cùng một địa chỉ ảnh: chỉ tải một lần', function () {
    Http::fake(['anh.example/a.jpg' => Http::response(file_get_contents(base_path('tests/fixtures/anh-ngay/rong-1920.jpg')))]);
    theAnhTu('lw-v-00001-1');
    theAnhTu('lw-s-00002-1');

    $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([
        mucAnhTu(['url' => 'https://anh.example/a.jpg']), mucAnhTu(['card_key' => 'lw-s-00002-1', 'url' => 'https://anh.example/a.jpg']),
    ])])->assertSuccessful()->expectsOutputToContain('Gắn 2');

    Http::assertSentCount(1);
});

it('nguồn ảnh bảo chờ (429): chờ theo Retry-After rồi tải lại; vẫn 429 sau bốn lần thì bỏ qua mục đó', function () {
    $anh = file_get_contents(base_path('tests/fixtures/anh-ngay/rong-1920.jpg'));
    Http::fake([
        'anh.example/cho.jpg' => Http::sequence()->push('chờ', 429, ['Retry-After' => '30'])->push($anh),
        'anh.example/chan.jpg' => Http::response('chờ', 429),
    ]);
    theAnhTu('k-cho');
    theAnhTu('k-chan');

    $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([
        mucAnhTu(['card_key' => 'k-cho', 'url' => 'https://anh.example/cho.jpg']), mucAnhTu(['card_key' => 'k-chan', 'url' => 'https://anh.example/chan.jpg']),
    ])])->assertSuccessful()->expectsOutputToContain('Gắn 1, đã có ảnh 0, bỏ qua 1')->expectsOutputToContain('HTTP 429');

    Sleep::assertSlept(fn ($nghi) => (int) $nghi->totalSeconds === 30, 1);
    Http::assertSentCount(6);
});

it('mục hỏng bị bỏ qua, mục khác vẫn vào, mã thoát 0: giấy phép buộc ghi tên, thẻ không có, 404, không phải ảnh, thẻ của người dùng, thẻ đã xoá', function () {
    Http::fake(['anh.example/mat.jpg' => Http::response('không có', 404)]);
    theAnhTu('k-404');
    theAnhTu('k-chu');
    theAnhTu('k-ok');
    theAnhTu('k-rieng', ['owner_user_id' => 5]);
    theAnhTu('k-xoa', ['deleted_at' => time()]);

    $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([
        mucAnhTu(['card_key' => 'k-ok', 'giay_phep' => 'CC BY-SA 4.0']),
        mucAnhTu(['card_key' => 'k-khong-co']),
        mucAnhTu(['card_key' => 'k-404', 'url' => 'https://anh.example/mat.jpg']),
        mucAnhTu(['card_key' => 'k-chu', 'url' => 'tests/fixtures/anh-ngay/khong-phai-anh.jpg']),
        mucAnhTu(['card_key' => 'k-rieng']),
        mucAnhTu(['card_key' => 'k-xoa']),
        'chuỗi',
        mucAnhTu(['card_key' => 'k-ok', 'giay_phep' => 'Public domain']),
    ])])->assertSuccessful()->expectsOutputToContain('Gắn 1, đã có ảnh 0, bỏ qua 7')
        ->expectsOutputToContain('giấy phép không thuộc CC0')->expectsOutputToContain('HTTP 404')->expectsOutputToContain('Không phải ảnh JPEG');

    expect(DB::table('cards')->where('card_key', 'k-ok')->value('image'))->toStartWith('p-')
        ->and(DB::table('cards')->whereIn('card_key', ['k-404', 'k-chu', 'k-rieng', 'k-xoa'])->whereNotNull('image')->count())->toBe(0);
});

it('--thu: chỉ kiểm, không tải, không ghi gì', function () {
    theAnhTu('lw-v-00001-1');

    $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([mucAnhTu(['url' => 'https://anh.example/a.jpg'])]), '--thu' => true])
        ->assertSuccessful()->expectsOutputToContain('Sẽ gắn 1');

    Http::assertNothingSent();
    expect(DB::table('cards')->where('card_key', 'lw-v-00001-1')->value('image'))->toBeNull()
        ->and(DB::table('media_assets')->count())->toBe(0)->and(DB::table('content_sources')->where('code', 'wikimedia-commons')->exists())->toBeFalse();
});

it('vượt trần kho thì bỏ qua mục đó, không để lại file', function () {
    config(['anh_tu.tran_mb' => 0]);
    theAnhTu('lw-v-00001-1');

    $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([mucAnhTu()])])->assertSuccessful()->expectsOutputToContain('Vượt trần');

    expect(Storage::disk(KhoAnhTu::O)->allFiles())->toBe([])->and(DB::table('cards')->where('card_key', 'lw-v-00001-1')->value('image'))->toBeNull();
});

it('file không đọc được thì mã thoát 1', function () {
    $this->artisan('app:nap-anh-tu', ['file' => 'khong/co.json'])->assertFailed();
});

it('url ảnh của thẻ: p-… ra /anh-tu/<mã>.jpg, mã OpenMoji thì null', function () {
    expect(KhoAnhTu::url('p-abc'))->toBe(Storage::disk(KhoAnhTu::O)->url('abc.jpg'))->and(KhoAnhTu::url('1F436'))->toBeNull()
        ->and(KhoAnhTu::url('p-abc', true))->toBe(Storage::disk(KhoAnhTu::O)->url('abc-v.jpg'))
        ->and(config('filesystems.disks.anh-tu.url'))->toBe('/anh-tu');
});

it('hình tự vẽ (số, giờ, thứ): nguồn lernbuch, chỉ nhận file ve-….jpg trong kho với giấy phép Lernbuch', function () {
    $ve = collect(glob(base_path('database/data/anh-tu/ve-*.jpg')))->map(fn ($d) => 'database/data/anh-tu/'.basename($d))->first();
    expect($ve)->not->toBeNull();
    $id = theAnhTu('lw-v-00001-1');
    $muc = ['card_key' => 'lw-v-00001-1', 'nguon' => 'lernbuch', 'url' => $ve, 'giay_phep' => 'Lernbuch'];

    foreach ([['url' => 'https://anh.example/ve-1.jpg'], ['url' => 'database/data/anh-tu/../../.env'], ['giay_phep' => 'CC BY'], ['nguon' => 'khac'], ['nguon' => ['x']]] as $sai) {
        $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([[...$muc, ...$sai]])])->assertSuccessful()->expectsOutputToContain('Gắn 0, đã có ảnh 0, bỏ qua 1');
    }
    expect(DB::table('cards')->find($id)->image)->toBeNull();

    $this->artisan('app:nap-anh-tu', ['file' => fileAnhTu([$muc])])->assertSuccessful()->expectsOutputToContain('Gắn 1');
    $tep = DB::table('media_assets')->where('kind', 'image')->first();
    expect(DB::table('cards')->find($id)->image)->toStartWith('p-')
        ->and(DB::table('content_sources')->where('id', $tep->source_id)->value('code'))->toBe('lernbuch-hinh');
});

it('file dữ liệu thật: mỗi thẻ một mục, giấy phép được nhận, ảnh Pixabay và hình tự vẽ có file trong repo, ảnh Wikimedia là địa chỉ của Wikimedia', function () {
    $ds = json_decode((string) file_get_contents(base_path('database/data/anh-tu.json')), true);
    expect(count($ds))->toBeGreaterThan(2000)->and(array_unique(array_column($ds, 'card_key')))->toHaveCount(count($ds));
    $loi = [];

    foreach ($ds as $m) {
        if (($m['nguon'] ?? null) === 'lernbuch') {
            if (preg_match('#^database/data/anh-tu/ve-[a-z0-9-]+\.jpg$#', $m['url']) !== 1 || ! is_file(base_path($m['url'])) || $m['giay_phep'] !== 'Lernbuch') {
                $loi[] = "{$m['card_key']} {$m['de']}";
            }

            continue;
        }

        $pixabay = ($m['nguon'] ?? 'wikimedia') === 'pixabay';
        $duoc = $pixabay
            ? preg_match('#^database/data/anh-tu/pixabay-\d+\.jpg$#', $m['url']) === 1 && is_file(base_path($m['url']))
            : preg_match('#^https://(thumb|upload)\.wikimedia\.org/wikipedia/commons/#', $m['url']) === 1;

        if (! $duoc || ! KhoAnhTu::giayPhepDuoc($m['giay_phep']) || trim($m['trang'] ?? '') === '') {
            $loi[] = "{$m['card_key']} {$m['de']}";
        }
    }

    expect($loi)->toBe([]);
});
