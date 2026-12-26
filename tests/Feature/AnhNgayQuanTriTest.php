<?php

use App\Filament\Resources\AnhNgays\Pages\CreateAnhNgay;
use App\Filament\Resources\AnhNgays\Pages\EditAnhNgay;
use App\Filament\Resources\AnhNgays\Pages\LichAnhNgay;
use App\Filament\Resources\AnhNgays\Pages\ListAnhNgays;
use App\Models\DailyPhoto;
use App\Models\User;
use App\Support\AnhNgay\AnhNgay;
use App\Support\AnhNgay\KhoAnhNgay;
use Filament\Actions\DeleteAction;
use Filament\Forms\Components\Repeater;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Livewire\Livewire;

// Giao diện L, đợt 3: trang quản trị "Ảnh mỗi ngày" (danh sách, tạo, sửa) và "Lịch ảnh".

beforeEach(function () {
    $this->seed();
    Storage::fake(KhoAnhNgay::O);
    Storage::fake('local');
    $this->hoanTac = Repeater::fake();
    $this->actingAs(nhanVien('content_editor'));
});

afterEach(fn () => ($this->hoanTac)());

function jpg(string $mau = 'rong-1920.jpg'): UploadedFile
{
    return UploadedFile::fake()->createWithContent('anh.jpg', (string) file_get_contents(base_path('tests/fixtures/anh-ngay/'.$mau)));
}

/** @return array<string, mixed> */
function formAnh(array $doi = []): array
{
    return [
        'anh' => jpg(), 'title_vi' => 'Rặng cây', 'alt_vi' => 'Rặng cây trong sương', 'focus_x' => 50, 'focus_y' => 50, 'status' => 'draft',
        'tu' => [
            ['front' => 'der Baum', 'meaning_vi' => 'cái cây', 'meaning_en' => 'tree', 'x' => 20, 'y' => 30, 'is_main' => false],
            ['front' => 'der Nebel', 'meaning_vi' => 'sương mù', 'meaning_en' => null, 'x' => 60, 'y' => 40, 'is_main' => true],
        ],
        ...$doi,
    ];
}

it('quyền: người sửa nội dung mở được ba trang; vai trò khác 403', function () {
    $this->get('/admin/anh-ngays')->assertOk();
    $this->get('/admin/anh-ngays/create')->assertOk();
    $this->get('/admin/anh-ngays/lich')->assertOk()->assertSee('Chưa có ảnh nào đang bật.');

    $this->actingAs(User::factory()->create())->get('/admin/anh-ngays')->assertForbidden();
    $this->actingAs(nhanVien('support'))->get('/admin/anh-ngays')->assertForbidden();
    $this->actingAs(nhanVien('support'))->get('/admin/anh-ngays/lich')->assertForbidden();
});

it('tạo ảnh đang bật: lưu file, 2 từ đúng thứ tự, từ chính, file tạm bị xoá', function () {
    Livewire::test(CreateAnhNgay::class)->fillForm(formAnh(['status' => 'active']))->call('create')->assertHasNoFormErrors();

    $anh = DailyPhoto::query()->sole();
    expect($anh->status)->toBe('active')->and($anh->width)->toBe(1920)
        ->and($anh->tu()->pluck('front')->all())->toBe(['der Baum', 'der Nebel'])
        ->and($anh->tu()->where('is_main', true)->value('front'))->toBe('der Nebel')
        ->and(Storage::disk('local')->allFiles('anh-ngay-tam'))->toBe([]);
    Storage::disk(KhoAnhNgay::O)->assertExists(KhoAnhNgay::coGd() ? "{$anh->file}-480.jpg" : "{$anh->file}.jpg");
});

it('bật khi thiếu mô tả, thiếu từ, hay ảnh hẹp: lỗi ở ô trạng thái, nêu rõ thiếu gì, không lưu', function () {
    Livewire::test(CreateAnhNgay::class)->fillForm(formAnh(['status' => 'active', 'alt_vi' => null]))->call('create')
        ->assertHasFormErrors(['status'])->assertSee('thiếu mô tả ảnh');
    Livewire::test(CreateAnhNgay::class)->fillForm(formAnh(['status' => 'active', 'tu' => []]))->call('create')
        ->assertHasFormErrors(['status'])->assertSee('chưa gắn từ nào');
    Livewire::test(CreateAnhNgay::class)->fillForm(formAnh(['status' => 'active', 'anh' => jpg('hep-1200.jpg')]))->call('create')
        ->assertHasFormErrors(['status'])->assertSee('1200px');
    expect(DailyPhoto::query()->count())->toBe(0);

    // Ảnh nháp đã lưu, sửa sang đang bật khi còn thiếu: giữ trạng thái cũ
    Livewire::test(CreateAnhNgay::class)->fillForm(formAnh(['alt_vi' => null]))->call('create')->assertHasNoFormErrors();
    $anh = DailyPhoto::query()->sole();
    Livewire::test(EditAnhNgay::class, ['record' => $anh->id])->fillForm(['status' => 'active'])->call('save')->assertHasFormErrors(['status']);
    expect($anh->refresh()->status)->toBe('draft');
});

it('tải file không phải ảnh: lỗi, không tạo bản ghi', function () {
    $chu = UploadedFile::fake()->createWithContent('anh.jpg', 'chỉ là chữ');
    Livewire::test(CreateAnhNgay::class)->fillForm(formAnh(['anh' => $chu]))->call('create')->assertHasFormErrors();
    expect(DailyPhoto::query()->count())->toBe(0);
});

it('sửa: đổi thứ tự và toạ độ từ được lưu; hai từ chính thì giữ dòng đầu; xem trước có chấm số', function () {
    Livewire::test(CreateAnhNgay::class)->fillForm(formAnh())->call('create')->assertHasNoFormErrors();
    $anh = DailyPhoto::query()->sole();

    Livewire::test(EditAnhNgay::class, ['record' => $anh->id])
        ->assertSee('vòng nét đứt')
        ->fillForm(['tu' => [
            ['front' => 'der Nebel', 'meaning_vi' => 'sương mù', 'meaning_en' => null, 'x' => 70, 'y' => 15, 'is_main' => true],
            ['front' => 'der Baum', 'meaning_vi' => 'cái cây', 'meaning_en' => 'tree', 'x' => 5, 'y' => 95, 'is_main' => true],
        ]])->call('save')->assertHasNoFormErrors();

    $tu = $anh->tu()->get();
    expect($tu->pluck('front')->all())->toBe(['der Nebel', 'der Baum'])
        ->and([$tu[0]->x, $tu[0]->y, $tu[1]->x, $tu[1]->y])->toBe([70, 15, 5, 95])
        ->and($tu->where('is_main', true)->pluck('front')->all())->toBe(['der Nebel']);
});

it('nhãn đứng cạnh vật: lưu đủ hai số và hiện ở xem trước, mép gần vật ở đúng chỗ đó; chỉ điền một số thì báo lỗi, không lưu; xoá cả hai thì nhãn về ngay trên vật', function () {
    Livewire::test(CreateAnhNgay::class)->fillForm(formAnh())->call('create')->assertHasNoFormErrors();
    $anh = DailyPhoto::query()->sole();
    $mo = fn () => Livewire::test(EditAnhNgay::class, ['record' => $anh->id]);
    $tu = fn (?int $x, ?int $y) => ['tu' => [['front' => 'die Sonne', 'meaning_vi' => 'mặt trời', 'meaning_en' => null, 'x' => 50, 'y' => 40, 'label_x' => $x, 'label_y' => $y, 'is_main' => true]]];

    $mo()->assertDontSeeHtml('left: 62%; top: 41%')->fillForm($tu(62, 41))->call('save')->assertHasNoFormErrors();
    expect($anh->tu()->sole()->only(['x', 'y', 'label_x', 'label_y']))->toBe(['x' => 50, 'y' => 40, 'label_x' => 62, 'label_y' => 41]);
    // Mở lại: form nhận đủ hai số, bản xem trước vẽ ô chữ bên phải vật, mép trái của ô ở 62%
    $mo()->assertSeeHtml('left: 62%; top: 41%; transform: translate(0, -50%)')->assertSeeHtml('left: 50%; top: 40%');
    // Bên trái và phía trên vật: ô chữ toả ra xa vật
    $mo()->fillForm($tu(38, 41))->assertSeeHtml('left: 38%; top: 41%; transform: translate(-100%, -50%)');
    $mo()->fillForm($tu(50, 20))->assertSeeHtml('left: 50%; top: 20%; transform: translate(-50%, -100%)');

    $mo()->fillForm($tu(70, null))->call('save')->assertHasFormErrors();
    expect($anh->tu()->sole()->label_x)->toBe(62);

    $mo()->fillForm($tu(null, null))->call('save')->assertHasNoFormErrors();
    expect($anh->tu()->sole()->only(['label_x', 'label_y']))->toBe(['label_x' => null, 'label_y' => null]);
});

it('danh sách: hàng loạt "Bật" bỏ qua ảnh thiếu điều kiện; "Tắt"', function () {
    $tot = taoAnhNgay(['status' => 'draft']);
    $thieu = taoAnhNgay(['status' => 'draft'], 0);

    Livewire::test(ListAnhNgays::class)->assertCanSeeTableRecords([$tot, $thieu])
        ->callTableBulkAction('bat', [$tot, $thieu])->assertNotified('Đã bật 1 ảnh; bỏ qua 1 ảnh chưa đủ điều kiện');
    expect($tot->refresh()->status)->toBe('active')->and($thieu->refresh()->status)->toBe('draft');

    Livewire::test(ListAnhNgays::class)->callTableBulkAction('tat', [$tot]);
    expect($tot->refresh()->status)->toBe('off');
});

it('lịch: 15 dòng; Đổi ảnh ghim đúng ngày; Bỏ ghim; Bốc lại', function () {
    $a = taoAnhNgay(['title_vi' => 'Ảnh A']);
    $b = taoAnhNgay(['title_vi' => 'Ảnh B']);
    $homNay = LichAnhNgay::homNay();
    $mai = AnhNgay::congNgay($homNay, 1);

    $trang = Livewire::test(LichAnhNgay::class);
    expect(substr_count($trang->html(), 'wire:key="ngay-'))->toBe(15)
        ->and(DB::table(AnhNgay::BANG)->whereBetween('day', [$homNay, AnhNgay::congNgay($homNay, 14)])->count())->toBe(15);

    $khac = (int) DB::table(AnhNgay::BANG)->where('day', $mai)->value('photo_id') === $a->id ? $b : $a;
    $trang->callAction('doiAnh', ['photo_id' => $khac->id], ['ngay' => $mai])->assertHasNoActionErrors();
    $dong = DB::table(AnhNgay::BANG)->where('day', $mai)->first();
    expect((int) $dong->photo_id)->toBe($khac->id)->and((int) $dong->pinned)->toBe(1);
    $trang->assertSee('Ghim');

    $trang->callAction('boGhim', [], ['ngay' => $mai]);
    expect((int) DB::table(AnhNgay::BANG)->where('day', $mai)->value('pinned'))->toBe(0);

    $trang->callAction('bocLai', [], ['ngay' => $mai]);
    expect(DB::table(AnhNgay::BANG)->where('day', $mai)->exists())->toBeTrue();

    // Ngày ngoài 15 ngày: không cho đổi
    $trang->callAction('bocLai', [], ['ngay' => AnhNgay::congNgay($homNay, 20)]);
    expect(DB::table(AnhNgay::BANG)->where('day', AnhNgay::congNgay($homNay, 20))->exists())->toBeFalse();
});

it('xoá ảnh: file mất, lịch từ hôm nay bỏ', function () {
    Livewire::test(CreateAnhNgay::class)->fillForm(formAnh(['status' => 'active']))->call('create')->assertHasNoFormErrors();
    $anh = DailyPhoto::query()->sole();
    $file = (string) $anh->file;
    AnhNgay::xepTruoc();

    Livewire::test(EditAnhNgay::class, ['record' => $anh->id])->callAction(DeleteAction::class);

    expect(Storage::disk(KhoAnhNgay::O)->allFiles())->toBe([])
        ->and(DB::table(AnhNgay::BANG)->where('photo_id', $anh->id)->where('day', '>=', LichAnhNgay::homNay())->count())->toBe(0)
        ->and($file)->not->toBe('');
});
