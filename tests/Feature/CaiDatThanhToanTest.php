<?php

use App\Models\User;
use App\Support\ThanhToan\CaiDatThanhToan;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

// G4 tuần 3 (docs/viec-g4-tuan-3.md 1.1, mục tự kiểm 2): cài đặt thanh toán, ai được mua.

beforeEach(function () {
    $this->seed();
});

const TK_MAU = ['bank_bin' => '970422', 'account_number' => '0123456789', 'account_name' => 'LERNBUCH THU'];

it('mặc định tắt bán, chưa có tài khoản, không ai mua được', function () {
    expect(CaiDatThanhToan::tatCa())->toBe(CaiDatThanhToan::MAC_DINH)
        ->and(CaiDatThanhToan::coTaiKhoan())->toBeFalse()
        ->and(CaiDatThanhToan::choMua(User::factory()->create()))->toBeFalse();
});

it('choMua đúng ở off, testers (email trong và ngoài danh sách, không kể hoa thường), on', function () {
    $a = User::factory()->create(['email' => 'An@Example.com']);
    $b = User::factory()->create(['email' => 'binh@example.com']);

    batBan('off');
    expect([CaiDatThanhToan::choMua($a), CaiDatThanhToan::choMua($b)])->toBe([false, false]);

    batBan('testers', ['tester_emails' => ['an@example.com']]);
    expect([CaiDatThanhToan::choMua($a), CaiDatThanhToan::choMua($b)])->toBe([true, false]);

    batBan('on');
    expect([CaiDatThanhToan::choMua($a), CaiDatThanhToan::choMua($b)])->toBe([true, true]);
});

it('thiếu tài khoản nhận tiền thì luôn false, kể cả khi mở bán', function () {
    batBan('on', ['account_number' => '']);
    expect(CaiDatThanhToan::choMua(User::factory()->create()))->toBeFalse();
});

it('lưu đủ năm ô: email chuẩn hoá chữ thường, số tài khoản bỏ dấu cách; nhật ký có dòng billing.settings', function () {
    config(['thanh-toan.sepay.secret' => 'khoa-live']);
    $nv = nhanVien('super_admin');
    $this->actingAs($nv, 'web');
    DB::table('plans')->where('code', 'premium_1m')->update(['price' => 99000, 'is_active' => 1]);

    CaiDatThanhToan::luu(['sales' => 'on', 'tester_emails' => "A@B.com\nc@d.com", ...TK_MAU, 'account_number' => '0123 456 789', 'seller_name' => 'A', 'seller_address' => 'B'], $nv->id);

    expect(CaiDatThanhToan::tatCa())->toMatchArray(['sales' => 'on', 'tester_emails' => ['a@b.com', 'c@d.com'], ...TK_MAU, 'trial' => false])
        ->and(dongNhatKy('billing.settings'))->not->toBeEmpty();
});

it('lỗi: trạng thái bán chưa đủ điều kiện hoặc ô sai khuôn thì từ chối, không ghi gì', function (array $vao, array $khoa, bool $coGoi, string $o) {
    config(['thanh-toan.sepay.secret' => $khoa['live'] ?? null, 'thanh-toan.sepay.secret_test' => $khoa['test'] ?? null]);
    DB::table('plans')->where('code', 'premium_1m')->update(['price' => $coGoi ? 99000 : 0, 'is_active' => 1]);

    try {
        CaiDatThanhToan::luu($vao, null);
        $this->fail('phải ném lỗi');
    } catch (ValidationException $e) {
        expect(array_keys($e->errors()))->toContain($o);
    }

    expect(DB::table('settings')->where('name', 'like', 'billing.%')->count())->toBe(0);
})->with([
    'testers không khoá' => [['sales' => 'testers', ...TK_MAU], [], true, 'sales'],
    'on không khoá Live' => [['sales' => 'on', ...TK_MAU], ['test' => 'khoa-test'], true, 'sales'],
    'on không gói bán' => [['sales' => 'on', ...TK_MAU], ['live' => 'khoa-live'], false, 'sales'],
    'on thiếu tài khoản' => [['sales' => 'on', ...TK_MAU, 'account_name' => ''], ['live' => 'khoa-live'], true, 'sales'],
    'số tài khoản sai' => [['sales' => 'off', ...TK_MAU, 'account_number' => '12-34'], [], true, 'account_number'],
    'tên có dấu' => [['sales' => 'off', ...TK_MAU, 'account_name' => 'NGUYỄN AN'], [], true, 'account_name'],
    'ngân hàng lạ' => [['sales' => 'off', ...TK_MAU, 'bank_bin' => '999999'], [], true, 'bank_bin'],
    'quá 20 email' => [['sales' => 'off', ...TK_MAU, 'tester_emails' => array_map(fn ($i) => "u{$i}@x.vn", range(1, 21))], [], true, 'tester_emails'],
    'email sai' => [['sales' => 'off', ...TK_MAU, 'tester_emails' => 'khong-phai-email'], [], true, 'tester_emails'],
]);

it('khoá đọc từ config, chuỗi rỗng là chưa đặt', function () {
    config(['thanh-toan.sepay.secret' => '', 'thanh-toan.sepay.secret_test' => 'x']);
    expect(CaiDatThanhToan::khoa())->toBe(['live' => null, 'test' => 'x']);
});
