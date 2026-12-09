<?php

use App\Filament\Resources\Gois\Pages\EditGoi;
use App\Filament\Resources\Gois\Pages\ListGois;
use App\Models\Plan;
use App\Models\User;
use App\Support\Goi\SuaGoi;
use App\Support\QuyenLoi;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Livewire\Livewire;

// G4 tuần 1 (docs/viec-g4-tuan-1.md 1.6 a, mục tự kiểm 9): trang Gói và quyền lợi.

beforeEach(function () {
    $this->seed();
    $this->free = Plan::query()->where('code', 'free')->firstOrFail();
    $this->prem = Plan::query()->where('code', 'premium_1m')->firstOrFail();
});

it('danh sách có 5 gói, không có nút tạo, xoá; vai trò không có plans.manage 403', function () {
    $this->actingAs(nhanVien('admin'));
    Livewire::test(ListGois::class)->assertCanSeeTableRecords(Plan::all())->assertSee('mọi người chưa có gói')->assertActionDoesNotExist('create');
    $this->get('/admin/goi')->assertOk();
    $this->get("/admin/goi/{$this->prem->id}/edit")->assertOk()->assertSee('Lượt AI mỗi ngày')->assertSee('Đang mở đủ chức năng');

    foreach (['support', 'content_editor', 'accountant'] as $vt) {
        $this->actingAs(nhanVien($vt))->get('/admin/goi')->assertForbidden();
    }

    $this->actingAs(User::factory()->create())->get('/admin/goi')->assertForbidden();
});

it('sửa giá, mô tả, một quyền lợi: chỉ dòng đó có nhật ký, updated_by đúng; QuyenLoi::so của người Free ra số mới', function () {
    $this->actingAs($nv = nhanVien('admin'));
    Livewire::test(EditGoi::class, ['record' => $this->prem->id])
        ->fillForm(['price' => 99000, 'compare_at_price' => 129000, 'description' => ' Học không giới hạn ', 'ql_ai_daily' => 40])
        ->call('save')->assertHasNoFormErrors();

    $this->prem->refresh();
    expect($this->prem->price)->toBe(99000)->and($this->prem->compare_at_price)->toBe(129000)->and($this->prem->description)->toBe('Học không giới hạn')
        ->and(json_decode((string) DB::table('plan_entitlements')->where('plan_id', $this->prem->id)->where('entitlement_code', 'ai_daily')->value('value')))->toBe(40)
        ->and((int) DB::table('plan_entitlements')->where('plan_id', $this->prem->id)->where('entitlement_code', 'ai_daily')->value('updated_by'))->toBe($nv->id)
        ->and(DB::table('audit_logs')->where('action', 'plan.entitlement')->count())->toBe(1)
        ->and(json_decode((string) dongNhatKy('plan.entitlement')['changes'], true))->toEqual(['before' => ['ai_daily' => 50], 'after' => ['ai_daily' => 40]]);

    Livewire::test(EditGoi::class, ['record' => $this->free->id])->fillForm(['ql_ai_daily' => 7])->call('save')->assertHasNoFormErrors();
    expect(QuyenLoi::so(nguoiFree(), 'ai_daily'))->toBe(7);
});

it('lỗi: giá gạch không lớn hơn giá; số ngoài khoảng; modes thiếu flashcard; free không đổi được giá', function () {
    $this->actingAs(nhanVien('admin'));
    Livewire::test(EditGoi::class, ['record' => $this->prem->id])->fillForm(['price' => 99000, 'compare_at_price' => 99000])->call('save')
        ->assertHasFormErrors(['compare_at_price']);
    Livewire::test(EditGoi::class, ['record' => $this->prem->id])->fillForm(['ql_ai_daily' => -2])->call('save')->assertHasFormErrors(['ql_ai_daily']);
    Livewire::test(EditGoi::class, ['record' => $this->prem->id])->fillForm(['ql_ai_daily' => 100001])->call('save')->assertHasFormErrors(['ql_ai_daily']);
    Livewire::test(EditGoi::class, ['record' => $this->prem->id])->fillForm(['ql_modes' => ['quiz']])->call('save')->assertHasErrors();

    Livewire::test(EditGoi::class, ['record' => $this->free->id])->fillForm(['price' => 50000, 'name' => 'Miễn phí'])->call('save');
    expect($this->free->refresh()->price)->toBe(0)->and($this->free->is_active)->toBeTrue()
        ->and(DB::table('audit_logs')->where('action', 'plan.entitlement')->count())->toBe(0);
});

it('SuaGoi::luu kiểm từng loại; không đổi thì không ghi; levels xếp tăng dần', function () {
    expect(fn () => SuaGoi::luu($this->free, ['ql_levels' => ['7']], 1))->toThrow(ValidationException::class)
        ->and(fn () => SuaGoi::luu($this->free, ['ql_modes' => ['flashcard', 'bay']], 1))->toThrow(ValidationException::class)
        ->and(fn () => SuaGoi::luu($this->free, ['ql_exam_prep' => 'abc'], 1))->toThrow(ValidationException::class)
        ->and(SuaGoi::luu($this->free, SuaGoi::choForm($this->free), 1))->toBe(0)
        ->and(SuaGoi::luu($this->free, ['ql_levels' => ['2', '1'], 'ql_offline' => true], 1))->toBe(2)
        ->and(SuaGoi::choForm($this->free)['ql_levels'])->toBe(['1', '2'])
        ->and(SuaGoi::choForm($this->free)['ql_offline'])->toBeTrue();
});
