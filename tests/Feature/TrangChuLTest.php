<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\DailyPhotoWord;
use App\Models\User;
use App\Support\GiaoDien;
use App\Support\TaiKhoan\TranDangKy;
use App\Support\TrangChu;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

// Giao diện L, đợt 2: trang chủ mới (trang-chu-l.blade.php) khi giao diện là L; trang tài khoản, trang công khai thêm lớp lb-*.

const ANH_TRANG_CHU_L = 'anh/trang-chu-l.jpg';
const H1_L_VI = 'Sáng mai ở Đức, bạn sẽ nói gì?';
const H1_CU_VI = 'Học tiếng Đức từ A1 đến B2: từ vựng, ngữ pháp và bài tập trong một cuốn sổ.';

beforeEach(function () {
    $this->seed();
    Cache::forget(TrangChu::KHOA_NHO);
    config(['app.xem_thu' => false]);
    batCongKhai();
});

afterEach(function () {
    @unlink(public_path(ANH_TRANG_CHU_L));
});

/** GET với cookie tiếng Việt và cookie giao diện (null: không đặt cookie giao diện). */
function moTrangL(object $test, string $duong, ?string $giaoDien = 'l', string $tieng = 'vi'): string
{
    $test->withUnencryptedCookie('ngon_ngu', $tieng);
    if ($giaoDien !== null) {
        $test->withUnencryptedCookie(GiaoDien::COOKIE, $giaoDien);
    }

    return (string) $test->get($duong)->assertOk()->getContent();
}

function h1Cua(string $html): string
{
    preg_match('/<h1[^>]*>(.*?)<\/h1>/s', $html, $m);

    return trim(html_entity_decode(strip_tags($m[1] ?? '')));
}

it('giao diện cũ: "/" vẫn là trang chủ cũ, không có lb-logo', function () {
    $html = moTrangL($this, '/', null);
    expect(h1Cua($html))->toBe(H1_CU_VI)->and($html)->not->toContain('lb-logo')->not->toContain('data-skin');
});

it('cookie giao diện L: trang chủ mới, có số liệu, dòng Bản, canonical, hreflang; không ảnh khi chưa có file', function () {
    config(['app.release' => '20261211000000-abc1234']);
    $html = moTrangL($this, '/');
    $so = TrangChu::soLieu();
    $s = fn (int $n) => number_format($n, 0, ',', '.');

    expect($html)->toMatch('/<html[^>]*\sdata-skin="l"/')
        ->and(h1Cua($html))->toBe(H1_L_VI)
        ->and($html)->toContain('lb-logo')
        ->toContain('data-so-lieu')
        ->toContain('<dd class="text-headline font-bold">'.$s($so['the']).'</dd>')
        ->toContain('<dd class="text-headline font-bold">'.$s($so['bai']).'</dd>')
        ->toContain('<dd class="text-headline font-bold">'.$s($so['cau']).'</dd>')
        ->toContain('Bản 20261211000000-abc1234')
        ->toContain('<link rel="canonical" href="'.url('/').'">')
        ->toContain('hreflang="x-default"')
        ->toContain('hreflang="vi"')
        ->toContain('hreflang="en"')
        ->toContain('<meta name="theme-color" content="#161a25">')
        ->not->toContain('<img');
});

it('/en và /vi với cookie L: đúng tiếng', function () {
    $en = moTrangL($this, '/en', 'l', 'vi');
    expect(h1Cua($en))->toBe('Tomorrow morning in Germany, what will you say?')->and($en)->toContain('<html lang="en" data-skin="l">');

    $vi = moTrangL($this, '/vi', 'l', 'en');
    expect(h1Cua($vi))->toBe(H1_L_VI)->and($vi)->toContain('<html lang="vi" data-skin="l">');
});

it('cài đặt chung L, không cookie: trang chủ mới; cookie cu: trang chủ cũ', function () {
    DB::table('settings')->upsert([['name' => GiaoDien::TEN, 'value' => json_encode('l'), 'is_secret' => 0, 'updated_at' => time()]], ['name'], ['value']);
    expect(h1Cua(moTrangL($this, '/', null)))->toBe(H1_L_VI);
    expect(h1Cua(moTrangL($this, '/', 'cu')))->toBe(H1_CU_VI);
});

it('đăng nhập bật, còn chỗ: Tạo tài khoản và Đăng nhập, không có Xem thử', function () {
    $html = moTrangL($this, '/');
    expect($html)->toContain('href="'.route('register').'"')->toContain('Tạo tài khoản')
        ->toContain('href="'.route('login').'"')->not->toContain('Xem thử ngay')->not->toContain('data-du-cho');
});

it('đủ trần đăng ký: câu báo đủ chỗ thay nút Tạo tài khoản; vẫn có Đăng nhập', function () {
    DB::table('settings')->upsert([['name' => TranDangKy::TEN, 'value' => json_encode(1), 'is_secret' => 0, 'updated_at' => time()]], ['name'], ['value']);
    User::factory()->create(['email' => 'that@gmail.com']);

    $html = moTrangL($this, '/');
    expect($html)->toContain('data-du-cho')->toContain(e(__('auth.beta_du_cho', [], 'vi')))
        ->not->toContain('href="'.route('register').'"')->toContain('href="'.route('login').'"');
});

it('đăng nhập tắt (xem thử): Xem thử ngay vào app, không có link đăng nhập', function () {
    config(['app.xem_thu' => true]);
    $html = moTrangL($this, '/');
    expect($html)->toContain('Xem thử ngay')->toContain('href="'.route('app').'"')
        ->not->toContain('href="'.route('login').'"')->not->toContain('href="'.route('register').'"');
});

it('người học đã đăng nhập: Mở app học; khách xem thử không tính là đã đăng nhập', function () {
    $this->actingAs(User::factory()->create());
    expect(moTrangL($this, '/'))->toContain('Mở app học')->not->toContain('Tạo tài khoản');

    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    expect(moTrangL($this, '/'))->toContain('Xem thử ngay')->not->toContain('Mở app học');
});

it('có file ảnh nền: đúng một ảnh, alt rỗng', function () {
    @mkdir(public_path('anh'), 0777, true);
    file_put_contents(public_path(ANH_TRANG_CHU_L), 'jpg');

    $html = moTrangL($this, '/');
    expect(substr_count($html, '<img'))->toBe(1)
        ->and($html)->toContain('src="'.asset(ANH_TRANG_CHU_L).'" alt=""');
});

it('trang đăng nhập và trang công khai có lớp lb-dau, lb-logo, lb-vo; ở giao diện cũ vẫn mở được', function (?string $giaoDien) {
    foreach (['/dang-nhap', '/vi/grammatik'] as $duong) {
        $html = moTrangL($this, $duong, $giaoDien);
        expect($html)->toMatch('/<header class="lb-dau /')->toContain('lb-logo')->toContain('lb-vo');
    }
})->with(['l', null]);

it('mọi chuỗi __() của trang chủ L có bản tiếng Anh', function () {
    $en = json_decode((string) file_get_contents(lang_path('en.json')), true);
    preg_match_all("/__\\(\\s*'((?:[^'\\\\]|\\\\.)*)'/", (string) file_get_contents(resource_path('views/trang-chu-l.blade.php')), $m);
    $thieu = array_values(array_filter(array_map('stripslashes', $m[1]), fn (string $c) => ! (str_contains($c, '.') && ! str_contains($c, ' ')) && ! isset($en[$c])));

    expect(count($m[1]))->toBeGreaterThan(15)->and($thieu)->toBe([]);
});

it('có ảnh của ngày: ảnh nền ba cỡ, điểm giữ, danh sách từ tiếng Đức; /en nghĩa tiếng Anh', function () {
    $anh = taoAnhNgay(['title_vi' => 'Rặng cây', 'title_en' => 'Trees', 'focus_x' => 62, 'focus_y' => 40], 0);
    DailyPhotoWord::query()->create(['photo_id' => $anh->id, 'sort' => 0, 'front' => 'der Nebel', 'meaning_vi' => 'sương mù', 'meaning_en' => 'fog']);
    DailyPhotoWord::query()->create(['photo_id' => $anh->id, 'sort' => 1, 'front' => 'der Baum', 'meaning_vi' => 'cái cây', 'meaning_en' => 'tree']);

    $html = moTrangL($this, '/');
    expect(substr_count($html, '<img'))->toBe(1)
        ->and($html)->toMatch('/srcset="[^"]*-480\.jpg 480w, [^"]*-960\.jpg 960w, [^"]*-1920\.jpg 1920w"/')
        ->toContain('object-position: 62% 40%')
        ->toContain('data-tu-anh')
        ->toContain('<b lang="de" class="font-semibold">der Nebel</b> sương mù')
        ->toContain('<b lang="de" class="font-semibold">der Baum</b> cái cây')
        ->toContain('Ảnh hôm nay: Rặng cây');

    $en = moTrangL($this, '/en');
    expect($en)->toContain('der Nebel</b> fog')->toContain("Today&#039;s photo: Trees");
});

it('kho có ảnh nhưng giao diện cũ: không có danh sách từ của ảnh', function () {
    taoAnhNgay();
    expect(moTrangL($this, '/', null))->not->toContain('data-tu-anh');
});
