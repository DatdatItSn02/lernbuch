<?php

use App\Filament\Resources\LuotNhaps\LuotNhapResource;
use App\Filament\Resources\LuotNhaps\Pages\CreateLuotNhap;
use App\Filament\Resources\LuotNhaps\Pages\ViewLuotNhap;
use App\Models\ContentImport;
use App\Models\ContentImportItem;
use App\Support\NhapNoiDung\ChayThu;
use App\Support\NhapNoiDung\LuotNhap;
use Filament\Actions\Action;
use Illuminate\Http\UploadedFile;
use Livewire\Livewire;

// Mục tự kiểm 16 (trang quản trị Nhập nội dung): quyền, tải file lên, các nút theo trạng thái và quyền, chữ đã thoát HTML.

beforeEach(function () {
    $this->seed();
    $this->nv = nhanVien('content_reviewer');
});

function fileMauJson(?Closure $sua = null): string
{
    return (string) json_encode(fileMauNhap($sua), JSON_UNESCAPED_UNICODE);
}

it('thiếu content.edit thì 403 ở danh sách, trang tải, trang xem; biên tập viên vào được', function () {
    $luot = luotMau(nguoi: $this->nv);

    foreach (['/admin/nhap-noi-dung', '/admin/nhap-noi-dung/create', '/admin/nhap-noi-dung/'.$luot->id] as $trang) {
        $this->actingAs(nhanVien('support'))->get($trang)->assertForbidden();
        $this->actingAs(nhanVien('content_editor'))->get($trang)->assertOk();
    }

    $this->actingAs($this->nv)->get('/admin/nhap-noi-dung/'.$luot->id)->assertOk()->assertSee('Chờ duyệt')->assertSee('Số mục theo loại')->assertSee('der Apfel');
});

it('tải file mẫu: tạo lượt chờ duyệt rồi sang trang xem', function () {
    $this->actingAs($this->nv);

    Livewire::test(CreateLuotNhap::class)
        ->fillForm(['tep' => UploadedFile::fake()->createWithContent('a1-essen.lernbuch.json', fileMauJson())])
        ->call('create')
        ->assertHasNoFormErrors();

    $luot = ContentImport::query()->latest('id')->firstOrFail();
    expect($luot->status)->toBe('checked')->and($luot->file_name)->toBe('a1-essen.lernbuch.json')
        ->and(ContentImportItem::query()->where('import_id', $luot->id)->count())->toBe(count(ChayThu::lap(fileMauNhap())['items']));
});

it('file không phải JSON, sai đuôi, quá 2 MB: báo lỗi ở ô file, không tạo lượt', function (string $ten, string $chu) {
    $this->actingAs($this->nv);

    Livewire::test(CreateLuotNhap::class)
        ->fillForm(['tep' => UploadedFile::fake()->createWithContent($ten, $chu)])
        ->call('create')
        ->assertHasFormErrors(['tep']);

    expect(ContentImport::query()->count())->toBe(0);
})->with([
    'không phải JSON' => ['hong.json', '{ không phải json'],
    'sai đuôi' => ['a1.txt', '{}'],
    'quá 2 MB' => ['lon.json', str_repeat(' ', 2 * 1024 * 1024 + 1)],
]);

it('biên tập viên chỉ có content.edit: không thấy nút Chọn mục, Duyệt, Nhập, Xuất bản, Hoàn tác', function () {
    $luot = luotMau(nguoi: $this->nv);
    $this->actingAs(nhanVien('content_editor'));

    Livewire::test(ViewLuotNhap::class, ['record' => $luot->id])
        ->assertActionHidden('chon')->assertActionHidden('duyet')->assertActionHidden('nhap')
        ->assertActionHidden('xuat_ban')->assertActionHidden('hoan_tac');
});

it('người duyệt đi hết Chọn mục, Duyệt, Nhập, Xuất bản, Hoàn tác; nút ẩn đúng theo trạng thái; lời hỏi xuất bản ghi số từ thiếu audio', function () {
    $luot = luotMau(nguoi: $this->nv);
    $mo = fn () => Livewire::test(ViewLuotNhap::class, ['record' => $luot->id]);
    $giu = ContentImportItem::query()->where('import_id', $luot->id)->whereIn('kind', ['card', 'grammar', 'exercise', 'verb'])->where('item_key', '!=', 'de-milch')->pluck('id')->all();

    $mo()->assertActionVisible('duyet')->assertActionVisible('chon')->assertActionHidden('nhap')->assertActionHidden('xuat_ban')
        ->callAction('chon', data: ['chon' => $giu])->assertHasNoActionErrors();
    expect(LuotNhap::soMucNhan($luot))->toBe(count($giu));

    $mo()->callAction('duyet', data: LuotNhap::KIEM_DU)->assertHasNoActionErrors();
    expect($luot->refresh()->status)->toBe('approved');
    $mo()->assertActionHidden('duyet')->assertActionVisible('nhap')->callAction('nhap');
    expect($luot->refresh()->status)->toBe('imported');

    $thieu = count(LuotNhap::audio($luot)['thieu']);
    expect($thieu)->toBe(3);
    $mo()->assertActionHidden('nhap')
        ->assertActionExists('xuat_ban', fn (Action $a) => str_contains((string) $a->getModalDescription(), "Còn {$thieu} từ chưa có audio"));
    $mo()->callAction('xuat_ban');
    expect($luot->refresh()->status)->toBe('published');

    $mo()->assertActionHidden('xuat_ban')->assertActionVisible('hoan_tac')->callAction('hoan_tac');
    expect($luot->refresh()->status)->toBe('undone');
    $mo()->assertActionHidden('hoan_tac')->assertSee('Đã xoá 0 · đã ẩn');
});

it('trang xem hiện khác biệt cũ → mới của mục sửa, chữ trong file đã thoát HTML', function () {
    nhapLuot(luotMau(nguoi: $this->nv), $this->nv);
    $sua = luotMau(fn ($d) => $d->cards[0]->meanings->vi = ['<b>đậm</b>'], $this->nv);

    $this->actingAs($this->nv)->get(LuotNhapResource::getUrl('view', ['record' => $sua]))->assertOk()
        ->assertSee('nghia.vi: quả táo → &lt;b&gt;đậm&lt;/b&gt;', false)
        ->assertDontSee('<b>đậm</b>', false);
});
