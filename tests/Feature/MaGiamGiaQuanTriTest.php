<?php

use App\Filament\Resources\MaGiamGias\Pages\CreateMaGiamGia;
use App\Filament\Resources\MaGiamGias\Pages\EditMaGiamGia;
use App\Models\Coupon;
use Carbon\CarbonImmutable;
use Livewire\Livewire;

// G4 tuần 4 (docs/viec-g4-tuan-4.md 1.9, mục tự kiểm 8): trang Mã giảm giá.

beforeEach(function () {
    $this->seed();
    $this->actingAs(nhanVien('admin'), 'web');
});

function maMau(array $doi = []): array
{
    return ['code' => 'tet 2027', 'kind' => 'percent', 'value' => 20, 'plan_ids' => [], 'max_redemptions' => null, 'per_user_limit' => 1,
        'starts_at' => '2027-01-01', 'ends_at' => '2027-01-31', 'is_active' => true, ...$doi];
}

it('tạo: mã viết hoa, ngày lưu đầu ngày và cuối ngày giờ Việt Nam; sửa; xoá mềm', function () {
    Livewire::test(CreateMaGiamGia::class)->fillForm(maMau())->call('create')->assertHasNoFormErrors();
    $c = Coupon::query()->where('code', 'TET2027')->firstOrFail();
    expect($c->starts_at)->toBe(CarbonImmutable::parse('2027-01-01 00:00:00', 'Asia/Ho_Chi_Minh')->getTimestamp())
        ->and($c->ends_at)->toBe(CarbonImmutable::parse('2027-01-31 23:59:59', 'Asia/Ho_Chi_Minh')->getTimestamp())
        ->and($c->plan_ids)->toBeNull();

    Livewire::test(EditMaGiamGia::class, ['record' => $c->id])->assertFormSet(['starts_at' => '2027-01-01'])
        ->fillForm(['value' => 25])->call('save')->assertHasNoFormErrors();
    expect($c->fresh()->value)->toBe(25);

    $c->delete();
    expect(Coupon::query()->find($c->id))->toBeNull()->and(Coupon::withTrashed()->find($c->id))->not->toBeNull();
});

it('lỗi: mã trùng, phần trăm 91, số tiền 500, ngày sai khuôn, ngày không có thật', function (array $doi, string $o) {
    taoMa(['code' => 'TRUNG']);
    Livewire::test(CreateMaGiamGia::class)->fillForm(maMau($doi))->call('create')->assertHasFormErrors([$o]);
    expect(Coupon::query()->count())->toBe(1);
})->with([
    'trùng' => [['code' => 'trung'], 'code'],
    '91%' => [['value' => 91], 'value'],
    '500 đ' => [['kind' => 'fixed', 'value' => 500], 'value'],
    'sai khuôn' => [['starts_at' => '01/01/2027'], 'starts_at'],
    'không có thật' => [['ends_at' => '2027-02-30'], 'ends_at'],
]);
