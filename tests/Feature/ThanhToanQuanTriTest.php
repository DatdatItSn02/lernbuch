<?php

use App\Filament\Pages\TrangThanhToan;
use App\Support\ThanhToan\CaiDatThanhToan;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// G4 tuần 3 (docs/viec-g4-tuan-3.md 1.7, mục tự kiểm 9): trang Thanh toán trong quản trị.

beforeEach(function () {
    $this->seed();
    config(['thanh-toan.sepay.secret' => 'khoa-live', 'thanh-toan.sepay.secret_test' => 'khoa-test']);
});

it('nhân viên không có plans.manage không vào được; admin xem được; trang không lộ khoá', function () {
    $this->actingAs(nhanVien('support'))->get('/admin/thanh-toan')->assertForbidden();
    $this->actingAs(nhanVien('content_editor'))->get('/admin/thanh-toan')->assertForbidden();

    $r = $this->actingAs(nhanVien('super_admin'))->get('/admin/thanh-toan')->assertOk()
        ->assertSee('Trạng thái bán')->assertSee('api/webhook/sepay')->assertSee('Đã đặt');
    expect($r->getContent())->not->toContain('khoa-live')->not->toContain('khoa-test');
});

it('quản trị cao nhất lưu được; nhật ký có billing.settings', function () {
    DB::table('plans')->where('code', 'premium_1m')->update(['price' => 99000, 'is_active' => 1]);
    $this->actingAs(nhanVien('super_admin'));

    Livewire::test(TrangThanhToan::class)
        ->fillForm(['sales' => 'testers', 'tester_emails' => "Thu@Example.com\n", 'bank_bin' => '970422', 'account_number' => '0123456789', 'account_name' => 'LERNBUCH THU'])
        ->call('save')
        ->assertHasNoFormErrors();

    expect(CaiDatThanhToan::tatCa()['sales'])->toBe('testers')->and(CaiDatThanhToan::tatCa()['tester_emails'])->toBe(['thu@example.com'])
        ->and(dongNhatKy('billing.settings'))->not->toBeEmpty();
});

it('lỗi hiện ở ô, không lưu gì', function () {
    $this->actingAs(nhanVien('super_admin'));

    Livewire::test(TrangThanhToan::class)
        ->fillForm(['sales' => 'on', 'tester_emails' => '', 'bank_bin' => '970422', 'account_number' => '01-23', 'account_name' => 'LERNBUCH THU'])
        ->call('save')
        ->assertHasFormErrors(['account_number']);

    expect(DB::table('settings')->where('name', 'like', 'billing.%')->count())->toBe(0);
});

it('lỗi: admin không phải quản trị cao nhất không lưu được', function () {
    $this->actingAs(nhanVien('admin'));
    Livewire::test(TrangThanhToan::class)->call('save')->assertForbidden();
});
