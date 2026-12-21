<?php

// G3 tuần 2, mục tự kiểm 3: chữ ở máy chủ có đủ bản tiếng Anh (lang/en cùng khoá, cùng tham số với lang/vi; mọi chuỗi __('...')
// của view và app/Actions có trong lang/en.json); trang chủ, đăng nhập, đăng ký hiện tiếng Anh khi chọn tiếng Anh.

/**
 * @param  array<mixed>  $mang
 * @return array<string, string> khoá dạng a.b.c → chữ
 */
function phangKhoa(array $mang, string $dau = ''): array
{
    $ra = [];

    foreach ($mang as $k => $v) {
        if (is_array($v)) {
            $ra += phangKhoa($v, $dau.$k.'.');
        } else {
            $ra[$dau.$k] = (string) $v;
        }
    }

    return $ra;
}

/** @return list<string> tham số :ten trong một câu, xếp theo chữ cái */
function thamSoLang(string $chu): array
{
    preg_match_all('/:([a-z_]+)/i', $chu, $m);
    $ds = array_map('strtolower', $m[1]);
    sort($ds);

    return $ds;
}

it('lang/en có đủ năm file, cùng khoá và cùng tham số với lang/vi', function (string $tep) {
    $vi = phangKhoa(require lang_path("vi/{$tep}.php"));
    $en = phangKhoa(require lang_path("en/{$tep}.php"));

    expect(array_keys($en))->toEqualCanonicalizing(array_keys($vi));
    foreach ($vi as $k => $chu) {
        expect(thamSoLang($en[$k]))->toBe(thamSoLang($chu), "{$tep}.{$k}")
            ->and(preg_match('/[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/iu', $en[$k]))->toBe(0, "{$tep}.{$k} còn chữ Việt");
    }
})->with(['api', 'auth', 'passwords', 'thu', 'validation']);

it('mọi chuỗi __() của trang tài khoản, trang chủ và app/Actions có bản tiếng Anh, cùng tham số', function () {
    $en = json_decode((string) file_get_contents(lang_path('en.json')), true);
    $tep = [...glob(resource_path('views/*.blade.php')), ...glob(resource_path('views/*/*.blade.php')), ...glob(app_path('Actions/*/*.php'))];
    $thieu = [];
    $so = 0;

    foreach ($tep as $f) {
        if (str_contains($f, '/filament/')) {
            continue;
        }

        preg_match_all("/__\\(\\s*'((?:[^'\\\\]|\\\\.)*)'/", (string) file_get_contents($f), $m);

        foreach ($m[1] as $chu) {
            $chu = stripslashes($chu);

            if (str_contains($chu, '.') && ! str_contains($chu, ' ')) {
                continue; // khoá dạng nhom.ten (lang/<mã>/*.php)
            }

            $so++;

            if (! isset($en[$chu])) {
                $thieu[] = basename($f).': '.$chu;
            } else {
                expect(thamSoLang($en[$chu]))->toBe(thamSoLang($chu), $chu);
            }
        }
    }

    expect($so)->toBeGreaterThan(30)->and($thieu)->toBe([]);
});

it('trang chủ, đăng nhập, đăng ký, quên mật khẩu hiện tiếng Anh khi chọn tiếng Anh; có nút đổi tiếng', function (string $duong, string $chu) {
    $this->withUnencryptedCookie('ngon_ngu', 'en')->get($duong)->assertOk()
        ->assertSee('<html lang="en"', false)
        ->assertSee($chu)
        ->assertSee('action="'.route('ngon-ngu').'"', false)
        ->assertSee('value="en" lang="en"', false)
        ->assertSee('aria-current="true"', false)
        ->assertSee('Tiếng Việt');
})->with([
    ['/', 'Tomorrow morning in Germany, what will you say?'],
    ['/dang-nhap', 'Keep me signed in on this device'],
    ['/dang-ky', 'Create an account'],
    ['/quen-mat-khau', 'Send reset link'],
]);

it('trang chủ vẫn ghi "Bản <tên bản>" ở mọi tiếng (bước deploy dò chữ này)', function () {
    config(['app.release' => '20261215000000-abc1234']);
    $this->withUnencryptedCookie('ngon_ngu', 'en')->get('/')->assertSee('Bản 20261215000000-abc1234');
});

it('đăng nhập sai bằng tiếng Anh: thông báo lỗi tiếng Anh', function () {
    $this->withUnencryptedCookie('ngon_ngu', 'en')->from('/dang-nhap')
        ->post('/dang-nhap', ['email' => 'khong-co@example.com', 'password' => 'sai-mat-khau-1'])
        ->assertRedirect('/dang-nhap')->assertSessionHasErrors(['email' => 'The email or password is incorrect.']);
});
