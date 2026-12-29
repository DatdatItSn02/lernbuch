<?php

use App\Support\CauKyNang;
use App\Support\Chang;
use App\Support\TrangChu;

// Sáu chặng leo núi dùng chung cho trang giới thiệu, ngữ pháp công khai và bảng giá (docs/viec-trang-cong-khai.md).

it('sáu chặng: ảnh hai cỡ có file thật, điểm giữ trong 0–100, câu tiếng Đức có file đọc sẵn; cấp lạ thì không có gì', function () {
    expect(array_keys(Chang::CAU))->toBe(Chang::CAC)->and(array_keys(TrangChu::CAP))->toBe(Chang::CAC);

    foreach (Chang::CAC as $cap) {
        $a = Chang::anh($cap);
        expect($a)->not->toBeNull()
            ->and(is_file(public_path(ltrim((string) parse_url($a['nho'], PHP_URL_PATH), '/'))))->toBeTrue("ảnh nhỏ của cấp {$cap}")
            ->and(is_file(public_path(ltrim((string) parse_url($a['lon'], PHP_URL_PATH), '/'))))->toBeTrue("ảnh lớn của cấp {$cap}")
            ->and(getimagesize(public_path(ltrim((string) parse_url($a['nho'], PHP_URL_PATH), '/')))[0])->toBe($a['rongNho'])
            ->and(getimagesize(public_path(ltrim((string) parse_url($a['lon'], PHP_URL_PATH), '/')))[0])->toBe($a['rongLon'])
            ->and($a['x'])->toBeBetween(0, 100)->and($a['y'])->toBeBetween(0, 100)
            ->and($a['mau'])->toMatch('/^#[0-9a-f]{6}$/')
            ->and(Chang::viec($cap))->not->toBe('')->and(Chang::dich($cap))->not->toBe('')
            ->and(Chang::amThanh(Chang::CAU[$cap]))->not->toBeNull("câu của cấp {$cap} chưa có file đọc");
    }

    expect(Chang::anh(0))->toBeNull()->and(Chang::anh(7))->toBeNull()->and(Chang::viec(9))->toBe('')->and(Chang::dich(0))->toBe('')
        ->and(Chang::amThanh('Dieser Satz hat keine Datei.'))->toBeNull();
});

it('public/am-thanh chỉ có file của các câu đang dùng: đổi câu thì tạo file mới và bỏ file cũ', function () {
    $can = array_map(fn (string $c) => basename((string) Chang::amThanh($c)), [...array_values(Chang::CAU), ...array_map(CauKyNang::cau(...), array_keys(CauKyNang::CAC)), ...array_map(CauKyNang::mau(...), array_keys(CauKyNang::CAC))]);
    $co = array_map('basename', glob(public_path('am-thanh/*')) ?: []);
    sort($can);
    sort($co);
    expect($co)->toBe($can);
});

it('mọi chuỗi __() của trang công khai và các thành phần dùng chung có bản tiếng Anh; khoá gia.* có ở cả hai tiếng', function () {
    $en = json_decode((string) file_get_contents(lang_path('en.json')), true);
    $file = [...(glob(resource_path('views/cong-khai/*.blade.php')) ?: []), resource_path('views/layouts/cong-khai.blade.php'), resource_path('views/components/bac-thang.blade.php'), app_path('Support/Chang.php'), app_path('Support/CauKyNang.php')];
    $thieu = [];
    $dem = 0;

    foreach ($file as $f) {
        preg_match_all("/(?:__|trans_choice)\\(\\s*'((?:[^'\\\\]|\\\\.)*)'\\s*[,)]/", (string) file_get_contents($f), $m);

        foreach (array_map('stripslashes', $m[1]) as $c) {
            $dem++;

            if (preg_match('/^(gia|nguon)\\.[\\w.]+$/', $c) === 1) {
                foreach (['vi', 'en'] as $l) {
                    if (! trans()->has($c, $l, false)) {
                        $thieu[] = "{$l}: {$c}";
                    }
                }
            } elseif (! isset($en[$c])) {
                $thieu[] = $c;
            }
        }
    }

    expect($dem)->toBeGreaterThan(60)->and($thieu)->toBe([]);
});

it('lang/vi/gia.php và lang/en/gia.php có cùng khoá', function () {
    $khoa = fn (array $m, string $truoc = '') => collect($m)->flatMap(fn ($v, $k) => is_array($v) ? collect($v)->map(fn ($x, $y) => "{$k}.{$y}")->values()->all() : [$k])->sort()->values()->all();
    expect($khoa(require lang_path('vi/gia.php')))->toBe($khoa(require lang_path('en/gia.php')));
});

it('câu của phần Kỹ năng đổi theo ngày: hai ngày liền nhau khác câu, qua tháng, qua năm cũng vậy; bảy ngày thì đủ bảy câu', function () {
    $ngay = [20261228, 20261229, 20261230, 20261231, 20270101, 20270102, 20270103, 20270104];
    $so = array_map(CauKyNang::soCua(...), $ngay);
    expect(array_unique(array_slice($so, 0, 7)))->toHaveCount(7)->and($so[7])->toBe($so[0])
        ->and(CauKyNang::soCua(20280229))->not->toBe(CauKyNang::soCua(20280301));
});

it('mỗi câu của phần Kỹ năng: ảnh có thật, file đọc có thật, mốc bảy từ tăng dần, chữ có ở cả hai tiếng', function () {
    foreach (CauKyNang::CAC as $i => $c) {
        $moc = $c['luc'];
        $tang = $moc;
        sort($tang);
        expect(TrangChu::bia($c['anh']))->not->toBeNull()
            ->and(is_file(public_path("anh/bia/{$c['anh']}-600.jpg")))->toBeTrue()->and(is_file(public_path("anh/bia/{$c['anh']}-1200.jpg")))->toBeTrue()
            ->and($c['y'])->toBeBetween(0, 100)
            ->and(Chang::amThanh(CauKyNang::cau($i)))->not->toBeNull()->and(Chang::amThanh(CauKyNang::mau($i)))->not->toBeNull()
            ->and($moc)->toHaveCount(7)->toBe($tang);
        app()->setLocale('vi');
        $vi = CauKyNang::chu($i);
        app()->setLocale('en');
        $en = CauKyNang::chu($i);
        expect($en['dich'])->not->toBe($vi['dich'])->and($en['noi'])->not->toBe($vi['noi'])->and($en['die'])->not->toBe('')->and($vi['meo'])->not->toBe('');
    }
});
