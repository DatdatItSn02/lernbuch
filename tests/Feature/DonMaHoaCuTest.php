<?php

use App\Models\User;
use Illuminate\Encryption\Encrypter;
use Illuminate\Support\Facades\DB;

// Máy chủ mới sinh APP_KEY mới (docs/huong-dan-may-ao.md): mã hai bước mã hoá bằng khoá cũ không đọc được nữa,
// lệnh app:don-ma-hoa-cu gỡ đúng những tài khoản đó để họ còn đăng nhập được bằng mật khẩu.

/** @return array{0: User, 1: User, 2: User, 3: User, 4: User} */
function taiKhoanHaiBuoc(): array
{
    $khoaCu = new Encrypter(str_repeat('k', 32), (string) config('app.cipher'));
    $dat = fn (array $cot): User => tap(User::factory()->create(), fn (User $u) => DB::table('users')->where('id', $u->id)->update($cot));

    return [
        // Mã hoá bằng khoá hiện tại: giữ
        $dat(['two_factor_secret' => encrypt('BIMATMOI'), 'two_factor_recovery_codes' => encrypt(json_encode(['a-b'])), 'two_factor_confirmed_at' => 100]),
        // Mã hoá bằng khoá cũ: gỡ
        $dat(['two_factor_secret' => $khoaCu->encrypt('BIMATCU'), 'two_factor_recovery_codes' => $khoaCu->encrypt(json_encode(['c-d'])), 'two_factor_confirmed_at' => 200]),
        // Không bật hai bước: không đụng tới
        $dat(['two_factor_confirmed_at' => null]),
        // Mã đọc được nhưng mã dự phòng là chuỗi hỏng: gỡ
        $dat(['two_factor_secret' => encrypt('BIMAT3'), 'two_factor_recovery_codes' => 'khong-phai-ma-hoa', 'two_factor_confirmed_at' => 300]),
        // Tài khoản đã xoá mềm cũng được soát
        $dat(['two_factor_secret' => $khoaCu->encrypt('BIMAT4'), 'two_factor_confirmed_at' => 400, 'deleted_at' => 500]),
    ];
}

function cotHaiBuoc(User $u): array
{
    return (array) DB::table('users')->where('id', $u->id)->first(['two_factor_secret', 'two_factor_recovery_codes', 'two_factor_confirmed_at']);
}

it('--thu chỉ đếm, không sửa tài khoản nào', function () {
    [$con, $cu] = taiKhoanHaiBuoc();
    $truoc = cotHaiBuoc($cu);

    $this->artisan('app:don-ma-hoa-cu', ['--thu' => true])
        ->expectsOutputToContain('Thử (chưa sửa): 3 tài khoản có mã hai bước không còn đọc được, 1 tài khoản còn dùng được')
        ->assertSuccessful();

    expect(cotHaiBuoc($cu))->toBe($truoc)->and(cotHaiBuoc($con)['two_factor_confirmed_at'])->toBe(100);
});

it('gỡ hai bước của tài khoản có mã không đọc được, giữ tài khoản còn đọc được; chạy lại thì không còn gì để gỡ', function () {
    [$con, $cu, $khong, $hongDuPhong, $daXoa] = taiKhoanHaiBuoc();
    $conTruoc = cotHaiBuoc($con);
    $matKhau = DB::table('users')->where('id', $cu->id)->value('password');

    $this->artisan('app:don-ma-hoa-cu')
        ->expectsOutputToContain('Đã gỡ xác thực hai bước của 3 tài khoản (mã không còn đọc được); 1 tài khoản còn dùng được')
        ->assertSuccessful();

    $rong = ['two_factor_secret' => null, 'two_factor_recovery_codes' => null, 'two_factor_confirmed_at' => null];
    expect(cotHaiBuoc($cu))->toBe($rong)
        ->and(cotHaiBuoc($hongDuPhong))->toBe($rong)
        ->and(cotHaiBuoc($daXoa))->toBe($rong)
        ->and(cotHaiBuoc($khong))->toBe($rong)
        // Tài khoản còn đọc được: nguyên vẹn, mã vẫn giải ra đúng
        ->and(cotHaiBuoc($con))->toBe($conTruoc)
        ->and(decrypt($conTruoc['two_factor_secret']))->toBe('BIMATMOI')
        // Mật khẩu và phần còn lại của tài khoản không bị đụng tới
        ->and(DB::table('users')->where('id', $cu->id)->value('password'))->toBe($matKhau)
        ->and(DB::table('users')->where('id', $daXoa->id)->value('deleted_at'))->toBe(500);

    $this->artisan('app:don-ma-hoa-cu')
        ->expectsOutputToContain('Đã gỡ xác thực hai bước của 0 tài khoản (mã không còn đọc được); 1 tài khoản còn dùng được')
        ->assertSuccessful();
});

it('không có tài khoản nào bật hai bước thì không làm gì', function () {
    User::factory()->count(2)->create();

    $this->artisan('app:don-ma-hoa-cu')
        ->expectsOutputToContain('Đã gỡ xác thực hai bước của 0 tài khoản (mã không còn đọc được); 0 tài khoản còn dùng được')
        ->assertSuccessful();
});
