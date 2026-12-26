<?php

use App\Console\Commands\NapAnhNgay;
use App\Models\DailyPhoto;
use App\Support\AnhNgay\AnhNgay;
use App\Support\AnhNgay\KhoAnhNgay;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Sleep;
use Illuminate\Support\Str;

// Giao diện L, đợt 3: lệnh app:nap-anh-ngay (nạp ảnh kèm từ vựng từ file JSON).

const MANIFEST_THU = 'tests/fixtures/anh-ngay/manifest-thu.json';

beforeEach(function () {
    Storage::fake(KhoAnhNgay::O);
    Http::preventStrayRequests();
});

/** Ghi một file JSON tạm, trả đường dẫn tuyệt đối. */
function fileNap(mixed $noiDung): string
{
    $duong = storage_path('framework/testing/nap-'.Str::random(6).'.json');
    @mkdir(dirname($duong), 0777, true);
    file_put_contents($duong, is_string($noiDung) ? $noiDung : json_encode($noiDung, JSON_UNESCAPED_UNICODE));

    return $duong;
}

function mucNap(array $doi = []): array
{
    return ['code' => 'thu-mot', 'title_vi' => 'Ảnh một', 'alt_vi' => 'Mô tả', 'url' => 'tests/fixtures/anh-ngay/rong-1920.jpg', 'words' => [['front' => 'der Baum', 'vi' => 'cái cây']], ...$doi];
}

it('nạp file mẫu: 2 ảnh nháp, đúng số từ, điểm giữ, từ chính', function () {
    $this->artisan('app:nap-anh-ngay', ['file' => MANIFEST_THU])->assertSuccessful()->expectsOutputToContain('Tạo mới 2, cập nhật 0, bỏ qua 0');

    $a = DailyPhoto::query()->where('code', 'thu-cay-suong')->first();
    expect(DailyPhoto::query()->count())->toBe(2)
        ->and($a->status)->toBe('draft')
        ->and($a->tu()->count())->toBe(3)
        ->and([$a->focus_x, $a->focus_y])->toBe([62, 40])
        ->and($a->tu()->where('is_main', true)->value('front'))->toBe('der Nebel')
        ->and($a->tu()->pluck('front')->all())->toBe(['der Baum', 'der Nebel', 'das Brötchen'])
        ->and(DailyPhoto::query()->where('code', 'thu-mat-troi')->first()->tu()->count())->toBe(1);
    Storage::disk(KhoAnhNgay::O)->assertExists(KhoAnhNgay::coGd() ? "{$a->file}-1920.jpg" : "{$a->file}.jpg");
});

it('--bat: ảnh đủ điều kiện được bật', function () {
    $this->artisan('app:nap-anh-ngay', ['file' => MANIFEST_THU, '--bat' => true])->assertSuccessful();
    expect(DailyPhoto::query()->pluck('status')->unique()->all())->toBe(['active']);
});

it('chạy lại: không tạo thêm, không tải lại ảnh, cập nhật chữ, giữ trạng thái; --tai-lai thì đổi file', function () {
    Http::fake(['anh.example/*' => Http::response(file_get_contents(base_path('tests/fixtures/anh-ngay/rong-1920.jpg')))]);
    $file = fileNap([mucNap(['url' => 'https://anh.example/a.jpg'])]);

    $this->artisan('app:nap-anh-ngay', ['file' => $file, '--bat' => true])->assertSuccessful();
    $anh = DailyPhoto::query()->where('code', 'thu-mot')->first();
    expect($anh->status)->toBe('active');
    $anh->update(['status' => 'off']);
    $tenCu = $anh->refresh()->file;

    $file = fileNap([mucNap(['url' => 'https://anh.example/a.jpg', 'title_vi' => 'Tên mới', 'words' => [['front' => 'die Sonne', 'vi' => 'mặt trời'], ['front' => 'der Mond', 'vi' => 'mặt trăng']]])]);
    $this->artisan('app:nap-anh-ngay', ['file' => $file, '--bat' => true])->assertSuccessful()->expectsOutputToContain('Tạo mới 0, cập nhật 1');
    Http::assertSentCount(1);
    $anh->refresh();
    expect(DailyPhoto::query()->count())->toBe(1)
        ->and($anh->title_vi)->toBe('Tên mới')->and($anh->status)->toBe('off')->and($anh->file)->toBe($tenCu)
        ->and($anh->tu()->pluck('front')->all())->toBe(['die Sonne', 'der Mond']);

    $this->artisan('app:nap-anh-ngay', ['file' => $file, '--tai-lai' => true])->assertSuccessful();
    Http::assertSentCount(2);
    expect($anh->refresh()->file)->not->toBe($tenCu);
});

it('ảnh lỗi (404, không phải ảnh, thiếu trường, quá 3 từ) bị bỏ qua, ảnh khác vẫn vào, mã thoát 0', function () {
    Http::fake(['anh.example/mat.jpg' => Http::response('không có', 404)]);
    $file = fileNap([
        mucNap(['code' => 'thu-404', 'url' => 'https://anh.example/mat.jpg']),
        mucNap(['code' => 'thu-chu', 'url' => 'tests/fixtures/anh-ngay/khong-phai-anh.jpg']),
        mucNap(['code' => 'thu-thieu', 'title_vi' => '']),
        mucNap(['code' => null]),
        mucNap(['code' => 'thu-nhieu', 'words' => array_fill(0, 4, ['front' => 'das Ding', 'vi' => 'vật'])]),
        mucNap(['code' => 'thu-tot']),
    ]);

    $this->artisan('app:nap-anh-ngay', ['file' => $file])->assertSuccessful()
        ->expectsOutputToContain('Bỏ qua thu-404: tải ảnh lỗi (HTTP 404)')
        ->expectsOutputToContain('Bỏ qua thu-chu: Không phải ảnh JPEG.')
        ->expectsOutputToContain('Bỏ qua thu-thieu: thiếu title_vi')
        ->expectsOutputToContain('thiếu hoặc sai code')
        ->expectsOutputToContain('Bỏ qua thu-nhieu: quá 3 từ')
        ->expectsOutputToContain('Tạo mới 1, cập nhật 0, bỏ qua 5');
    expect(DailyPhoto::query()->pluck('code')->all())->toBe(['thu-tot']);
});

it('--bat: ảnh hẹp, ảnh không có từ, ảnh thiếu mô tả vẫn là nháp', function () {
    $file = fileNap([
        mucNap(['code' => 'thu-hep', 'url' => 'tests/fixtures/anh-ngay/hep-1200.jpg']),
        mucNap(['code' => 'thu-khong-tu', 'words' => []]),
        mucNap(['code' => 'thu-khong-mo-ta', 'alt_vi' => null]),
    ]);
    $this->artisan('app:nap-anh-ngay', ['file' => $file, '--bat' => true])->assertSuccessful()->expectsOutputToContain('Tạo mới 3');
    expect(DailyPhoto::query()->pluck('status')->unique()->all())->toBe(['draft']);
});

it('file không có hay không phải mảng: mã thoát 1; --thu không ghi gì', function () {
    $this->artisan('app:nap-anh-ngay', ['file' => 'khong/co/file.json'])->assertFailed();
    $this->artisan('app:nap-anh-ngay', ['file' => fileNap('{"code": "x"}')])->assertFailed();
    $this->artisan('app:nap-anh-ngay', ['file' => fileNap('không phải json')])->assertFailed();

    $this->artisan('app:nap-anh-ngay', ['file' => MANIFEST_THU, '--thu' => true])->assertSuccessful()->expectsOutputToContain('sẽ tạo');
    expect(DailyPhoto::query()->count())->toBe(0)->and(Storage::disk(KhoAnhNgay::O)->allFiles())->toBe([]);
});

it('nhãn đứng cạnh vật (label): lưu kèm tâm vật; không có thì để trống; nạp lại không có label thì xoá; label sai dạng thì bỏ qua cả ảnh', function () {
    $tu = fn (array $doi) => ['words' => [['front' => 'die Sonne', 'vi' => 'mặt trời', 'x' => 50, 'y' => 40, ...$doi], ['front' => 'das Meer', 'vi' => 'biển', 'x' => 80, 'y' => 60]]];
    $this->artisan('app:nap-anh-ngay', ['file' => fileNap([mucNap($tu(['label' => [62, 41]]))])])->assertSuccessful();
    $lay = fn () => DailyPhoto::query()->where('code', 'thu-mot')->first()->tu()->get()->map->only(['x', 'y', 'label_x', 'label_y'])->all();
    expect($lay())->toBe([['x' => 50, 'y' => 40, 'label_x' => 62, 'label_y' => 41], ['x' => 80, 'y' => 60, 'label_x' => null, 'label_y' => null]]);

    foreach ([[62], [62, 41, 3], [62, 'giữa'], 62] as $sai) {
        $this->artisan('app:nap-anh-ngay', ['file' => fileNap([mucNap($tu(['label' => $sai]))])])->assertSuccessful()
            ->expectsOutputToContain('label của từ die Sonne phải là [x, y]')->expectsOutputToContain('bỏ qua 1');
    }
    expect($lay()[0]['label_x'])->toBe(62);

    $this->artisan('app:nap-anh-ngay', ['file' => fileNap([mucNap($tu([]))])])->assertSuccessful();
    expect($lay()[0])->toBe(['x' => 50, 'y' => 40, 'label_x' => null, 'label_y' => null]);
});

it('mục có status off (ảnh ngừng dùng): ảnh đã có thì tắt, chữ và từ giữ nguyên, không tải; chưa có thì không tạo; --thu chỉ báo', function () {
    $this->artisan('app:nap-anh-ngay', ['file' => fileNap([mucNap()]), '--bat' => true])->assertSuccessful();
    $anh = DailyPhoto::query()->where('code', 'thu-mot')->first();
    expect($anh->status)->toBe('active');

    // url không còn tải được: mục ngừng dùng không được đụng tới mạng
    $tep = fileNap([
        mucNap(['status' => 'off', 'title_vi' => 'Tên khác', 'url' => 'https://anh.test/da-mat.jpg', 'words' => [['front' => 'das Meer', 'vi' => 'biển']]]),
        mucNap(['code' => 'thu-hai', 'status' => 'off', 'url' => 'https://anh.test/da-mat.jpg']),
    ]);

    $this->artisan('app:nap-anh-ngay', ['file' => $tep, '--thu' => true])->assertSuccessful()->expectsOutputToContain('sẽ tắt');
    expect($anh->fresh()->status)->toBe('active');

    $this->artisan('app:nap-anh-ngay', ['file' => $tep, '--bat' => true])->assertSuccessful()
        ->expectsOutputToContain('đã tắt')->expectsOutputToContain('Tạo mới 0, cập nhật 0, bỏ qua 0');
    $sau = $anh->fresh();
    expect($sau->status)->toBe('off')
        ->and($sau->title_vi)->toBe('Ảnh một')
        ->and($sau->tu()->pluck('front')->all())->toBe(['der Baum'])
        ->and(filled($sau->file))->toBeTrue()
        ->and(DailyPhoto::query()->where('code', 'thu-hai')->exists())->toBeFalse();

    // Chạy lại: không còn gì để tắt
    $this->artisan('app:nap-anh-ngay', ['file' => $tep, '--bat' => true])->assertSuccessful()->expectsOutputToContain('không đổi');
    expect($anh->fresh()->status)->toBe('off');
});

it('thay cả bộ ảnh: ảnh mới vào kho và bật trước, ảnh cũ tắt sau dù đứng đầu file; ngày hôm nay chuyển sang ảnh mới', function () {
    $this->artisan('app:nap-anh-ngay', ['file' => fileNap([mucNap()]), '--bat' => true])->assertSuccessful();
    $ngay = AnhNgay::ngayCua(time(), 'Asia/Ho_Chi_Minh');
    expect(AnhNgay::cuaNgay($ngay)?->code)->toBe('thu-mot');

    // Lúc tắt ảnh cũ thì ảnh mới đã đang bật
    $luc = [];
    DailyPhoto::updated(function (DailyPhoto $a) use (&$luc) {
        if ($a->wasChanged('status')) {
            $luc[] = "{$a->code}:{$a->status}:".AnhNgay::dungDuoc()->count();
        }
    });

    $tep = fileNap([mucNap(['status' => 'off']), mucNap(['code' => 'thu-moi'])]);
    $this->artisan('app:nap-anh-ngay', ['file' => $tep, '--bat' => true])->assertSuccessful()->expectsOutputToContain('Tạo mới 1');
    expect($luc)->toBe(['thu-moi:active:2', 'thu-mot:off:1'])
        ->and(AnhNgay::cuaNgay($ngay)?->code)->toBe('thu-moi');
});

it('ảnh mới nạp hỏng mà kho chưa đủ ảnh thay: chưa tắt ảnh cũ nào; đủ ảnh thay rồi thì tắt', function () {
    $this->artisan('app:nap-anh-ngay', ['file' => fileNap([mucNap()]), '--bat' => true])->assertSuccessful();
    Http::fake(['anh.example/*' => Http::response('không có', 404)]);
    $tep = fileNap([mucNap(['status' => 'off']), mucNap(['code' => 'thu-hong', 'url' => 'https://anh.example/mat.jpg']), mucNap(['code' => 'thu-moi'])]);

    $this->artisan('app:nap-anh-ngay', ['file' => $tep, '--bat' => true])->assertSuccessful()
        ->expectsOutputToContain('Chưa tắt ảnh ngừng dùng nào')->expectsOutputToContain('Tạo mới 1, cập nhật 0, bỏ qua 1');
    expect(DailyPhoto::query()->where('code', 'thu-mot')->value('status'))->toBe('active');

    // Lịch chỉ cần hơn tranh_lap ảnh là không lặp: kho còn 1 ảnh mới đang bật, tranh_lap 0 thì đủ
    config(['anh_ngay.tranh_lap' => 0]);
    $this->artisan('app:nap-anh-ngay', ['file' => $tep, '--bat' => true])->assertSuccessful()
        ->expectsOutputToContain('đã tắt')->doesntExpectOutputToContain('Chưa tắt ảnh ngừng dùng nào');
    expect(DailyPhoto::query()->where('code', 'thu-mot')->value('status'))->toBe('off');
});

it('nguồn trả 429 khi tải dồn: chờ rồi tải lại; 404 thì không thử lại', function () {
    Sleep::fake();
    Http::fake([
        'anh.example/ban.jpg' => Http::sequence()->push('', 429)->push('', 503)->push((string) file_get_contents(base_path('tests/fixtures/anh-ngay/rong-1920.jpg'))),
        'anh.example/mat.jpg' => Http::response('không có', 404),
    ]);
    $tep = fileNap([mucNap(['code' => 'thu-ban', 'url' => 'https://anh.example/ban.jpg']), mucNap(['code' => 'thu-404', 'url' => 'https://anh.example/mat.jpg'])]);

    $this->artisan('app:nap-anh-ngay', ['file' => $tep, '--bat' => true])->assertSuccessful()->expectsOutputToContain('Tạo mới 1, cập nhật 0, bỏ qua 1');
    Http::assertSentCount(4);
    expect(DailyPhoto::query()->pluck('status', 'code')->all())->toBe(['thu-ban' => 'active']);
});

it('file mặc định database/data/anh-ngay.json: mã không trùng, đủ ảnh đang dùng cho lịch, mỗi ảnh 1 đến 3 từ, một từ chính, chạy thử không lỗi', function () {
    $ds = json_decode((string) file_get_contents(base_path('database/data/anh-ngay.json')), true);
    $dung = array_values(array_filter($ds, fn (array $a) => ($a['status'] ?? null) !== 'off'));

    // Lịch xếp trước 14 ngày và không lặp một ảnh trong 30 ngày trước sau: ít nhất chừng hai tháng ảnh
    expect(count($dung))->toBeGreaterThanOrEqual(62)
        ->and(array_unique(array_column($ds, 'code')))->toHaveCount(count($ds));

    foreach ($ds as $a) {
        expect(count($a['words']))->toBeGreaterThanOrEqual(1)->toBeLessThanOrEqual(3)
            ->and(collect($a['words'])->where('main', true)->count())->toBe(1, $a['code'])
            ->and($a['alt_vi'] ?? '')->not->toBe('', $a['code']);
    }

    $this->artisan('app:nap-anh-ngay', ['--thu' => true])->assertSuccessful()->expectsOutputToContain('bỏ qua 0');
});

it('tải ảnh qua mạng có ghi tên trình gửi (Wikimedia từ chối yêu cầu không tên)', function () {
    Http::fake(['anh.example/*' => Http::response(file_get_contents(base_path('tests/fixtures/anh-ngay/rong-1920.jpg')))]);

    $this->artisan('app:nap-anh-ngay', ['file' => fileNap([mucNap(['url' => 'https://anh.example/a.jpg'])])])->assertSuccessful();

    Http::assertSent(fn ($r) => $r->header('User-Agent') === [NapAnhNgay::TEN_TRINH_GUI]);
});
