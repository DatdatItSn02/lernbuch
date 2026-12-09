<?php

use App\Models\User;
use App\Support\TaiKhoan\DongY;
use Illuminate\Support\Facades\DB;

// Cổng mở bán (docs/viec-cong-mo-ban.md 1.2): bản 2026-12-10 thêm Mua gói Premium, Hoàn tiền, SePay.

beforeEach(function () {
    $this->seed();
    config(['phap_ly.hoi' => true]);
});

it('hai trang, hai tiếng có các ý mua bán; vẫn còn dòng bản nháp', function () {
    expect(config('phap_ly.phien_ban'))->toBe('2026-12-10');
    $this->get('/dieu-khoan')->assertOk()->assertSee('Mua gói Premium')->assertSee('Hoàn tiền')->assertSee('không tự gia hạn')
        ->assertSee('chưa phải hoá đơn')->assertSee('mỗi tài khoản một lần')->assertSee('không đổi thành tiền')->assertSee('Bản nháp');
    $this->get('/quyen-rieng-tu')->assertOk()->assertSee('qua SePay')->assertSee('SePay (Việt Nam)')->assertSee('không lưu số thẻ')->assertSee('sổ sách đơn hàng');
});

it('bản tiếng Anh có cùng các ý', function () {
    $dk = view('phap-ly.en.dieu-khoan', ['phienBan' => 'x', 'nhap' => true, 'lienHe' => 'a@b.c', 'choXoa' => 7, 'nguoiBan' => null, 'hoanNgay' => 7])->render();
    $rt = view('phap-ly.en.quyen-rieng-tu', ['phienBan' => 'x', 'nhap' => true, 'lienHe' => 'a@b.c', 'choXoa' => 7, 'nguoiBan' => null, 'hoanNgay' => 7])->render();
    expect($dk)->toContain('Buying Premium')->toContain('Refunds')->toContain('do not renew')->toContain('not a tax invoice')
        ->toContain('once per account')->toContain('cannot be exchanged for cash')->not->toContain('Seller:')
        ->and($rt)->toContain('through SePay')->toContain('SePay (Vietnam)')->toContain('never receive or store card numbers')->toContain('order records');
});

it('số ngày hoàn đổi theo config', function () {
    $this->get('/dieu-khoan')->assertSee('trong 7 ngày kể từ ngày thanh toán');
    config(['thanh-toan.hoan_ngay' => 14]);
    $this->get('/dieu-khoan')->assertSee('trong 14 ngày kể từ ngày thanh toán')->assertSee('Sau 14 ngày không hoàn tiền');
});

it('người bán: chưa điền thì không có dòng; điền thì có tên, địa chỉ, mã số thuế', function () {
    $this->get('/dieu-khoan')->assertOk()->assertDontSee('Người bán:');

    batBan('off', ['seller_tax_id' => '0101234567']);
    $this->get('/dieu-khoan')->assertSee('Người bán: Nguyễn Văn Thử, 1 Đường Thử, Hà Nội, mã số thuế 0101234567.')->assertDontSee('điện thoại');

    batBan('off', ['seller_address' => '']);
    $this->get('/dieu-khoan')->assertDontSee('Người bán:');
});

it('người đã đồng ý bản 2026-12-08 được hỏi lại; đồng ý xong thì hết', function () {
    $u = User::factory()->create();
    config(['phap_ly.phien_ban' => '2026-12-08']);
    DongY::ghi($u);
    config(['phap_ly.phien_ban' => '2026-12-10']);
    $this->actingAs($u);

    $this->getJson('/api/v1/toi')->assertOk()->assertJsonPath('data.legal', ['version' => '2026-12-10']);
    $this->putJson('/api/v1/toi/dong-y-dieu-khoan')->assertNoContent();
    expect($this->getJson('/api/v1/toi')->json('data'))->not->toHaveKey('legal')
        ->and(DB::table('consents')->where('user_id', $u->id)->where('document_version', '2026-12-10')->count())->toBe(2);
});
