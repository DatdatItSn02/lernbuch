<?php

use App\Filament\Resources\LoTrinhs\Pages\CreateLoTrinh;
use App\Filament\Resources\LoTrinhs\Pages\EditLoTrinh;
use App\Filament\Resources\LoTrinhs\Pages\ListLoTrinhs;
use App\Filament\Resources\LoTrinhs\RelationManagers\MucRelationManager;
use App\Models\PathItem;
use App\Models\PathModule;
use App\Models\User;
use App\Support\LoTrinh\KhungDeXuat;
use Database\Seeders\NoiDungThuSeeder;
use Filament\Actions\DeleteAction;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// G5 tuần 9, mục tự kiểm 8: trang quản trị "Lộ trình học", bảng con nội dung, nút nhập khung đề xuất.

beforeEach(function () {
    $this->seed();
    $this->actingAs(nhanVien('content_editor'));
});

function moduleDu(array $doi = []): array
{
    return ['code' => 'a1-m01', 'level' => 1, 'title_en' => '  Personal information  ', 'title_vi' => '  ', 'tracks' => ['general', 'daily'], 'sort' => 1, ...$doi];
}

function bangMuc(int $module)
{
    return Livewire::test(MucRelationManager::class, ['ownerRecord' => PathModule::query()->findOrFail($module), 'pageClass' => EditLoTrinh::class]);
}

it('tạo, sửa: chuẩn hoá; chưa có mục thì không xuất bản được, có mục thì được và có người duyệt; nhật ký', function () {
    $nguoi = nhanVien('content_reviewer');
    $this->actingAs($nguoi);
    Livewire::test(CreateLoTrinh::class)->fillForm(moduleDu(['status' => 'published']))->call('create')->assertHasFormErrors(['status']);
    expect(PathModule::query()->count())->toBe(0);

    Livewire::test(CreateLoTrinh::class)->fillForm(moduleDu())->call('create')->assertHasNoFormErrors();
    $m = PathModule::query()->sole();
    expect([$m->code, $m->title_en, $m->title_vi, $m->tracks, $m->status, $m->reviewed_at])->toBe(['A1-M01', 'Personal information', null, ['general', 'daily'], 'draft', null]);
    expect(dongNhatKy('path_module.create')['subject_id'])->toBe($m->id);

    bangMuc($m->id)->callTableAction('create', data: ['kind' => 'read', 'content_id' => taoBaiDoc(), 'sort' => 1])->assertHasNoTableActionErrors();
    Livewire::test(EditLoTrinh::class, ['record' => $m->id])->fillForm(['status' => 'published'])->call('save')->assertHasNoFormErrors();
    $m->refresh();
    expect([$m->status, $m->reviewed_by])->toBe(['published', $nguoi->id])->and($m->reviewed_at)->not->toBeNull()->and($m->published_at)->not->toBeNull();
    Livewire::test(ListLoTrinhs::class)->assertCanSeeTableRecords([$m]);
});

it('ô sai báo đúng chỗ, không lưu', function (array $doi, string $o) {
    PathModule::query()->create(['code' => 'A1-M09', 'level' => 1, 'title_en' => 'X', 'tracks' => ['general']]);
    Livewire::test(CreateLoTrinh::class)->fillForm(moduleDu($doi))->call('create')->assertHasFormErrors([$o]);
    expect(PathModule::query()->count())->toBe(1);
})->with([
    'mã trùng (khác hoa thường)' => [['code' => 'a1-m09'], 'code'],
    'mã có dấu cách' => [['code' => 'A1 M01'], 'code'],
    'mã quá dài' => [['code' => str_repeat('A', 17)], 'code'],
    'thiếu tên Anh' => [['title_en' => ''], 'title_en'],
    'không chọn nhánh' => [['tracks' => []], 'tracks'],
    'thiếu cấp' => [['level' => null], 'level'],
]);

it('mã trùng với module đã xoá mềm cũng báo', function () {
    PathModule::query()->create(['code' => 'A1-M01', 'level' => 1, 'title_en' => 'X', 'tracks' => ['general']])->delete();
    Livewire::test(CreateLoTrinh::class)->fillForm(moduleDu())->call('create')->assertHasFormErrors(['code']);
});

it('bảng con: thêm đủ bảy loại; sai loại, trùng, nội dung nháp báo lỗi; mục thứ 41 bị từ chối; bị ẩn hiện "không còn dùng được"', function () {
    $nd = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    $m = taoModule();
    $doc = taoBaiDoc(['title' => 'Mới']);
    $muc = [
        ['grammar', $nd->bai['g-A1-22']], ['topic', $nd->chuDe['t-banh.v']], ['read', $doc], ['listen', taoBaiNghe()],
        ['write', taoDeViet()], ['speak', taoDeNoi()], ['exam', taoDeLuyen()],
    ];

    foreach ($muc as $i => [$k, $id]) {
        bangMuc($m)->callTableAction('create', data: ['kind' => $k, 'content_id' => $id, 'sort' => $i + 2])->assertHasNoTableActionErrors();
    }

    expect(PathItem::query()->where('module_id', $m)->count())->toBe(8);
    bangMuc($m)->callTableAction('create', data: ['kind' => 'read', 'content_id' => $doc, 'sort' => 9])->assertHasTableActionErrors(['content_id']);
    bangMuc($m)->callTableAction('create', data: ['kind' => 'grammar', 'content_id' => $nd->bai['g-A1-99'], 'sort' => 9])->assertHasTableActionErrors(['content_id']);
    bangMuc($m)->callTableAction('create', data: ['kind' => 'topic', 'content_id' => $nd->chuDe['t-cu.v'], 'sort' => 9])->assertHasTableActionErrors(['content_id']);
    bangMuc($m)->callTableAction('create', data: ['kind' => 'speak', 'content_id' => 999999, 'sort' => 9])->assertHasTableActionErrors(['content_id']);
    expect(PathItem::query()->where('module_id', $m)->count())->toBe(8);

    DB::table('reading_texts')->where('id', $doc)->update(['status' => 'archived']);
    bangMuc($m)->assertSee('không còn dùng được');

    foreach (range(1, 32) as $i) {
        DB::table('path_items')->insert(['module_id' => $m, 'kind' => 'grammar', 'content_id' => 100000 + $i, 'sort' => 20 + $i]);
    }

    bangMuc($m)->callTableAction('create', data: ['kind' => 'grammar', 'content_id' => $nd->bai['g-A1-23'], 'sort' => 99])->assertNotified('Mỗi module tối đa 40 mục.');
    expect(PathItem::query()->where('module_id', $m)->count())->toBe(40);
});

it('nút nhập khung: lần đầu thêm 54 module nháp (A0 có 6), lần hai thêm 0, module đã có giữ nguyên', function () {
    PathModule::query()->create(['code' => 'A1-M01', 'level' => 1, 'title_en' => 'Sửa tay', 'tracks' => ['exam']]);
    Livewire::test(ListLoTrinhs::class)->callAction('nhap_khung')->assertNotified('Đã thêm 53 module nháp.');
    expect(PathModule::query()->count())->toBe(54)
        ->and(PathModule::query()->where('status', 'published')->count())->toBe(0)
        ->and(PathModule::query()->where('level', 0)->count())->toBe(6)
        ->and(PathModule::query()->where('code', 'A1-M01')->value('title_en'))->toBe('Sửa tay')
        ->and(PathModule::query()->where('code', 'B1-M08')->sole()->tracks)->toBe(['general', 'daily', 'work', 'academic', 'exam']);

    Livewire::test(ListLoTrinhs::class)->callAction('nhap_khung')->assertNotified('Khung đã có đủ, không thêm module nào.');
    expect(PathModule::query()->count())->toBe(54);
    $this->getJson('/api/v1/lo-trinh')->assertOk()->assertJsonPath('data.levels', []);
});

it('file khung hỏng: báo lỗi, không tạo gì', function () {
    $tep = 'storage/framework/testing-khung.json';
    file_put_contents(base_path($tep), json_encode(['modules' => [['code' => 'a b', 'level' => 1, 'title_en' => 'X', 'tracks' => ['general']]]]));

    try {
        expect(fn () => KhungDeXuat::nhap($tep))->toThrow(RuntimeException::class);
        expect(fn () => KhungDeXuat::nhap('storage/framework/khong-co.json'))->toThrow(RuntimeException::class);
    } finally {
        @unlink(base_path($tep));
    }

    expect(PathModule::query()->count())->toBe(0);
});

it('người không có quyền xuất bản không đổi được trạng thái; vai trò không có quyền nội dung 403', function () {
    Livewire::test(CreateLoTrinh::class)->fillForm(moduleDu())->assertFormFieldIsDisabled('status')->call('create')->assertHasNoFormErrors();
    expect(PathModule::query()->sole()->status)->toBe('draft');

    $this->actingAs(User::factory()->create())->get('/admin/lo-trinh')->assertForbidden();
    $this->actingAs(nhanVien('support'))->get('/admin/lo-trinh')->assertForbidden();
});

it('xoá module: xoá mềm, path_items giữ nguyên', function () {
    $m = taoModule();
    Livewire::test(EditLoTrinh::class, ['record' => $m])->callAction(DeleteAction::class);
    expect(PathModule::withTrashed()->find($m)->trashed())->toBeTrue()
        ->and(DB::table('path_items')->where('module_id', $m)->count())->toBe(1);
});
