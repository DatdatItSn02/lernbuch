<?php

use App\Filament\Resources\BanDichs\Pages\CreateBanDich;
use App\Filament\Resources\BanDichs\Pages\EditBanDich;
use App\Filament\Resources\BanDichs\Pages\ListBanDichs;
use App\Models\BanDich;
use App\Models\User;
use App\Support\DichMay\KhoBanDich;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// G3 tuần 3, mục 1.10: trang Bản dịch. Quyền content.edit; sửa chữ thì thành người sửa, đã duyệt; duyệt từng dòng và hàng loạt;
// xoá là xoá thật; tạo tay tính khoá từ chuỗi gốc, trùng thì báo lỗi; mọi thao tác ghi nhật ký.

function banDich(string $goc, string $dich, bool $daDuyet = false, string $kind = 'grammar_text'): BanDich
{
    $bay = time();
    $id = DB::table('content_translations')->insertGetId([
        'lang' => 'en', 'src_hash' => KhoBanDich::khoa($goc), 'src_text' => $goc, 'text' => $dich, 'kind' => $kind, 'ref' => 'g-A1-22',
        'origin' => 'machine', 'model' => 'gia', 'reviewed_at' => $daDuyet ? $bay : null, 'created_at' => $bay, 'updated_at' => $bay,
    ]);

    return BanDich::query()->findOrFail($id);
}

beforeEach(function () {
    $this->seed();
    $this->bienTap = nhanVien('content_editor');
    $this->a = banDich('Học danh từ kèm mạo từ.', 'Learn nouns with articles.');
    $this->b = banDich('Ví dụ', 'Examples', true, 'grammar_text');
    $this->c = banDich('Giống đực', 'Masculine', false, 'grammar_cell');
});

it('trang cần content.edit: biên tập viên xem được, nhân viên hỗ trợ và người học thì 403', function () {
    $this->actingAs($this->bienTap)->get('/admin/ban-dich')->assertOk()
        ->assertSee('Bản dịch')->assertSee('Learn nouns with articles.')->assertSee('Chưa duyệt')->assertSee('Đã duyệt');

    $this->actingAs(nhanVien('support'))->get('/admin/ban-dich')->assertForbidden();
    $this->actingAs(User::factory()->create())->get('/admin/ban-dich')->assertForbidden();
    $this->actingAs(nhanVien('support'))->get('/admin/ban-dich/'.$this->a->id.'/edit')->assertForbidden();
});

it('lọc theo trạng thái, theo loại; tìm theo chuỗi gốc và bản dịch', function () {
    $this->actingAs($this->bienTap);

    Livewire::test(ListBanDichs::class)->filterTable('trang_thai', 'chua')
        ->assertCanSeeTableRecords([$this->a, $this->c])->assertCanNotSeeTableRecords([$this->b]);
    Livewire::test(ListBanDichs::class)->filterTable('trang_thai', 'da')
        ->assertCanSeeTableRecords([$this->b])->assertCountTableRecords(1);
    Livewire::test(ListBanDichs::class)->filterTable('kind', 'grammar_cell')
        ->assertCanSeeTableRecords([$this->c])->assertCountTableRecords(1);
    Livewire::test(ListBanDichs::class)->searchTable('Masculine')->assertCanSeeTableRecords([$this->c])->assertCountTableRecords(1);
    Livewire::test(ListBanDichs::class)->searchTable('mạo từ')->assertCanSeeTableRecords([$this->a])->assertCountTableRecords(1);
});

it('chiều dịch: mặc định chỉ hiện Việt sang Anh; lọc Anh sang Việt thì thấy bản dịch của khoá học', function () {
    $this->actingAs($this->bienTap);
    $id = DB::table('content_translations')->insertGetId(['lang' => 'vi', 'src_hash' => KhoBanDich::khoa('Hello!'), 'src_text' => 'Hello!', 'text' => 'Xin chào!',
        'kind' => 'lernweb', 'ref' => 'khoa-k01', 'origin' => 'machine', 'created_at' => time(), 'updated_at' => time()]);
    $vi = BanDich::query()->findOrFail($id);

    Livewire::test(ListBanDichs::class)->assertCanSeeTableRecords([$this->a, $this->b, $this->c])->assertCanNotSeeTableRecords([$vi]);
    Livewire::test(ListBanDichs::class)->filterTable('lang', 'vi')->assertCanSeeTableRecords([$vi])->assertCountTableRecords(1)
        ->assertSee('Anh sang Việt')->assertSee('Khoá học Đức–Anh, ghi chú thẻ từ');
    Livewire::test(EditBanDich::class, ['record' => $id])->assertSee('Chuỗi gốc (tiếng Anh)')->assertSee('Bản dịch (tiếng Việt)');
});

it('sửa: đổi chữ thì thành người sửa và đã duyệt, ghi nhật ký; không đổi chữ thì giữ nguyên; chuỗi gốc không sửa được', function () {
    $this->actingAs($this->bienTap);

    Livewire::test(EditBanDich::class, ['record' => $this->c->id])
        ->assertFormFieldDisabled('src_text')
        ->fillForm(['src_text' => 'đổi gốc', 'text' => 'Masculine'])->call('save')->assertHasNoFormErrors();
    $c = $this->c->fresh();
    expect($c->src_text)->toBe('Giống đực')->and($c->origin)->toBe('machine')->and($c->reviewed_at)->toBeNull();

    Livewire::test(EditBanDich::class, ['record' => $this->a->id])
        ->fillForm(['text' => '  Always learn nouns with their article.  '])->call('save')->assertHasNoFormErrors();
    $a = $this->a->fresh();
    expect($a->text)->toBe('Always learn nouns with their article.')
        ->and($a->origin)->toBe('human')
        ->and($a->reviewed_at)->toBeInt()->toBeGreaterThan(0)
        ->and($a->reviewed_by)->toBe($this->bienTap->id)
        ->and($a->src_hash)->toBe(KhoBanDich::khoa('Học danh từ kèm mạo từ.'));
    $nk = dongNhatKy('content_translation.update');
    expect($nk['subject_id'])->toBe($a->id)
        ->and(json_decode((string) $nk['changes'], true)['before'])->toMatchArray(['text' => 'Learn nouns with articles.', 'origin' => 'machine']);

    // Lỗi: để trống, quá 5.000 ký tự
    Livewire::test(EditBanDich::class, ['record' => $this->a->id])->fillForm(['text' => ''])->call('save')->assertHasFormErrors(['text' => 'required']);
    Livewire::test(EditBanDich::class, ['record' => $this->a->id])->fillForm(['text' => str_repeat('a', 5001)])->call('save')->assertHasFormErrors(['text' => 'max']);
    expect($this->a->fresh()->text)->toBe('Always learn nouns with their article.');
});

it('duyệt từng dòng và hàng loạt: không đổi chữ, không đổi nguồn; dòng đã duyệt không có nút Duyệt', function () {
    $this->actingAs($this->bienTap);
    $d = banDich('Giống cái', 'Feminine', false, 'grammar_cell');

    Livewire::test(ListBanDichs::class)
        ->assertTableActionHidden('duyet', $this->b)
        ->callTableAction('duyet', $this->a);
    $a = $this->a->fresh();
    expect($a->reviewed_at)->not->toBeNull()->and($a->reviewed_by)->toBe($this->bienTap->id)
        ->and($a->text)->toBe('Learn nouns with articles.')->and($a->origin)->toBe('machine');
    expect(dongNhatKy('content_translation.update')['subject_id'])->toBe($a->id);

    $giuLuc = $this->b->reviewed_at;
    Livewire::test(ListBanDichs::class)->callTableBulkAction('duyet-nhieu', [$this->b, $this->c, $d]);
    expect($this->c->fresh()->reviewed_at)->not->toBeNull()
        ->and($d->fresh()->reviewed_by)->toBe($this->bienTap->id)
        ->and($this->b->fresh()->reviewed_at)->toBe($giuLuc)      // đã duyệt từ trước: không đụng
        ->and(BanDich::query()->whereNull('reviewed_at')->count())->toBe(0);
});

it('xoá là xoá thật, có nhật ký; chuỗi đó lại thành cần dịch', function () {
    $this->actingAs($this->bienTap);

    Livewire::test(ListBanDichs::class)->callTableAction('delete', $this->a);
    expect(DB::table('content_translations')->where('id', $this->a->id)->exists())->toBeFalse()
        ->and(dongNhatKy('content_translation.delete')['subject_id'])->toBe($this->a->id)
        ->and(KhoBanDich::tra(['Học danh từ kèm mạo từ.'], 'en'))->toBe([]);

    Livewire::test(EditBanDich::class, ['record' => $this->b->id])->callAction('delete');
    expect(BanDich::query()->find($this->b->id))->toBeNull();
});

it('tạo tay: khoá tính từ chuỗi gốc, người tạo là người duyệt; trùng khoá (kể cả khác khoảng trắng hai đầu) thì báo lỗi ở ô chuỗi gốc', function () {
    $this->actingAs($this->bienTap);

    Livewire::test(CreateBanDich::class)->fillForm(['src_text' => '  Ví dụ ', 'text' => 'For example'])->call('create')
        ->assertHasFormErrors(['src_text']);
    Livewire::test(CreateBanDich::class)->fillForm(['src_text' => '', 'text' => ''])->call('create')
        ->assertHasFormErrors(['src_text' => 'required', 'text' => 'required']);
    expect(BanDich::query()->count())->toBe(3);

    Livewire::test(CreateBanDich::class)->fillForm(['src_text' => 'Giống trung', 'text' => ' Neuter '])->call('create')->assertHasNoFormErrors();
    $moi = BanDich::query()->where('src_hash', KhoBanDich::khoa('Giống trung'))->firstOrFail();
    expect($moi->only(['lang', 'text', 'kind', 'origin', 'reviewed_by', 'created_by']))->toBe([
        'lang' => 'en', 'text' => 'Neuter', 'kind' => 'tao_tay', 'origin' => 'human', 'reviewed_by' => $this->bienTap->id, 'created_by' => $this->bienTap->id,
    ])->and($moi->reviewed_at)->not->toBeNull();
    expect(dongNhatKy('content_translation.create')['subject_id'])->toBe($moi->id)
        ->and(KhoBanDich::tra(['Giống trung'], 'en')[KhoBanDich::khoa('Giống trung')])->toBe(['text' => 'Neuter', 'da_duyet' => true]);
});
