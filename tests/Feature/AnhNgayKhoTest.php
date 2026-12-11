<?php

use App\Models\DailyPhoto;
use App\Support\AnhNgay\AnhNgay;
use App\Support\AnhNgay\KhoAnhNgay;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

// Giao diện L, đợt 3: kho file ảnh mỗi ngày (ba cỡ khi có GD, một file khi không), trần, xoá.

beforeEach(function () {
    Storage::fake(KhoAnhNgay::O);
});

afterEach(function () {
    KhoAnhNgay::$gdThu = null;
});

function fileAnhMau(string $ten): string
{
    return (string) file_get_contents(base_path("tests/fixtures/anh-ngay/{$ten}"));
}

function canGd(): void
{
    if (! extension_loaded('gd')) {
        test()->markTestSkipped('Máy này không có GD');
    }
}

function rongCua(string $duong): int
{
    return (int) getimagesizefromstring((string) Storage::disk(KhoAnhNgay::O)->get($duong))[0];
}

function anhRong(): DailyPhoto
{
    return DailyPhoto::query()->create(['title_vi' => 'Ảnh kho', 'status' => 'draft']);
}

it('JPEG 2400 rộng: ba file đúng bề rộng, has_sizes, bytes bằng tổng', function () {
    canGd();
    $anh = anhRong();
    KhoAnhNgay::nhan($anh, fileAnhMau('rong-2400.jpg'));
    $anh->refresh();

    expect($anh->has_sizes)->toBeTrue()->and($anh->width)->toBe(1920)->and($anh->height)->toBe(1280);
    $tong = 0;
    foreach ([1920 => 1920, 960 => 960, 480 => 480] as $co => $rong) {
        $duong = "{$anh->file}-{$co}.jpg";
        Storage::disk(KhoAnhNgay::O)->assertExists($duong);
        expect(rongCua($duong))->toBe($rong);
        $tong += Storage::disk(KhoAnhNgay::O)->size($duong);
    }
    expect($anh->bytes)->toBe($tong)
        ->and(KhoAnhNgay::url($anh, 960))->toEndWith("/anh-ngay/{$anh->file}-960.jpg");
});

it('ảnh 1200 rộng: cỡ 1920 giữ 1200, không phóng to', function () {
    canGd();
    $anh = anhRong();
    KhoAnhNgay::nhan($anh, fileAnhMau('hep-1200.jpg'));
    $anh->refresh();

    expect(rongCua("{$anh->file}-1920.jpg"))->toBe(1200)
        ->and(rongCua("{$anh->file}-960.jpg"))->toBe(960)
        ->and($anh->width)->toBe(1200);
});

it('không có GD: một file nguyên bản, url ba cỡ trả cùng một đường', function () {
    KhoAnhNgay::$gdThu = false;
    $anh = anhRong();
    KhoAnhNgay::nhan($anh, fileAnhMau('rong-1920.jpg'));
    $anh->refresh();

    Storage::disk(KhoAnhNgay::O)->assertExists("{$anh->file}.jpg");
    expect($anh->has_sizes)->toBeFalse()->and($anh->width)->toBe(1920)
        ->and($anh->bytes)->toBe(strlen(fileAnhMau('rong-1920.jpg')))
        ->and(KhoAnhNgay::url($anh, 480))->toBe(KhoAnhNgay::url($anh, 1920))
        ->and(count(Storage::disk(KhoAnhNgay::O)->allFiles()))->toBe(1);
});

it('file chữ: ném lỗi, không ghi file, bản ghi không đổi', function () {
    $anh = anhRong();
    expect(fn () => KhoAnhNgay::nhan($anh, fileAnhMau('khong-phai-anh.jpg')))->toThrow(InvalidArgumentException::class, 'Không phải ảnh JPEG.');
    expect(Storage::disk(KhoAnhNgay::O)->allFiles())->toBe([])
        ->and($anh->refresh()->file)->toBeNull();
});

it('quá cỡ file và vượt trần kho: ném lỗi, không ghi gì', function () {
    $anh = anhRong();
    config(['anh_ngay.file_toi_da_kb' => 5]);
    expect(fn () => KhoAnhNgay::nhan($anh, fileAnhMau('rong-1920.jpg')))->toThrow(InvalidArgumentException::class, 'Ảnh quá');

    config(['anh_ngay.file_toi_da_kb' => 3072, 'anh_ngay.tran_mb' => 0]);
    expect(fn () => KhoAnhNgay::nhan($anh, fileAnhMau('rong-1920.jpg')))->toThrow(InvalidArgumentException::class, 'Vượt trần');
    expect(Storage::disk(KhoAnhNgay::O)->allFiles())->toBe([])->and($anh->refresh()->file)->toBeNull();
});

it('nhận lần hai thì xoá file cũ', function () {
    KhoAnhNgay::$gdThu = false;
    $anh = anhRong();
    KhoAnhNgay::nhan($anh, fileAnhMau('rong-1920.jpg'));
    $cu = $anh->refresh()->file;
    KhoAnhNgay::nhan($anh, fileAnhMau('rong-2400.jpg'));
    $moi = $anh->refresh()->file;

    expect($moi)->not->toBe($cu);
    Storage::disk(KhoAnhNgay::O)->assertMissing("{$cu}.jpg");
    Storage::disk(KhoAnhNgay::O)->assertExists("{$moi}.jpg");
});

it('xoá ảnh: file mất, tắt ảnh, bỏ lịch từ hôm nay, giữ lịch hôm qua', function () {
    KhoAnhNgay::$gdThu = false;
    $anh = anhRong();
    KhoAnhNgay::nhan($anh, fileAnhMau('rong-1920.jpg'));
    $file = $anh->refresh()->file;
    $homNay = AnhNgay::ngayCua(time(), (string) config('anh_ngay.mui_gio_khach'));
    foreach ([-1, 0, 3] as $i) {
        DB::table('daily_photo_days')->insert(['day' => AnhNgay::congNgay($homNay, $i), 'photo_id' => $anh->id, 'pinned' => 0]);
    }

    $anh->delete();

    Storage::disk(KhoAnhNgay::O)->assertMissing("{$file}.jpg");
    $sau = DailyPhoto::withTrashed()->find($anh->id);
    expect($sau->status)->toBe('off')->and($sau->file)->toBeNull()
        ->and(DB::table('daily_photo_days')->where('photo_id', $anh->id)->pluck('day')->all())->toBe([AnhNgay::congNgay($homNay, -1)]);
});
