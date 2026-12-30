<?php

use App\Models\User;
use App\Support\Goi\Goi;
use App\Support\QuanTri\DangNhapWebsite;
use App\Support\TaiKhoan\TranDangKy;
use App\Support\TrangChu;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

// Cổng mở bán (docs/viec-cong-mo-ban.md 1.3), mục tự kiểm 3: trang bảng giá công khai.
// 27/12/2026 (docs/viec-trang-cong-khai.md): hai gói đặt cạnh nhau, một nút chính, bảng đủ gập lại, không ghi người bán.

beforeEach(function () {
    $this->seed();
});

/** Trang giá của một thứ tiếng. */
function trangGia(string $tieng = 'vi'): string
{
    return (string) test()->get("/{$tieng}/preise")->assertOk()->getContent();
}

/** Phần chữ của một thẻ gói (goi-free, goi-prem). */
function theGoi(string $html, string $ma): string
{
    preg_match('/<section class="lb-ck-'.$ma.'".*?<\/section>/s', $html, $m);

    return $m[0] ?? '';
}

function datO(string $ten, mixed $gt): void
{
    DB::table('settings')->upsert([['name' => $ten, 'value' => json_encode($gt), 'is_secret' => 0, 'updated_at' => time()]], ['name'], ['value']);
}

it('200 ở hai tiếng kể cả khi công tắc trang công khai tắt; không cookie; tiếng lạ 404', function () {
    $vi = $this->get('/vi/preise')->assertOk()->assertSee('<h1 class="lb-ck-tua">Bắt đầu miễn phí, nâng cấp khi bạn muốn</h1>', false)
        ->assertSee('<title>Bảng giá Lernbuch</title>', false)
        ->assertSee('hreflang="en" href="'.url('/en/preise').'"', false)->assertSee('<link rel="canonical" href="'.url('/vi/preise').'">', false);
    expect($vi->headers->getCookies())->toBe([]);
    $this->get('/en/preise')->assertOk()->assertSee('<title>Lernbuch pricing</title>', false)->assertSee('Start for free. Upgrade when you\'re ready.')->assertSee('Refund within 7 days');
    $this->get('/de/preise')->assertNotFound();
    $this->get('/xx/preise')->assertNotFound();
});

it('bảng 12 hàng khớp Goi::bangSoSanh, hai nhóm, nằm trong details', function () {
    $html = trangGia();
    $bang = Goi::bangSoSanh(User::factory()->create());
    expect(Goi::bangCongKhai()['compare'])->toBe($bang['compare'])
        ->and(substr_count($html, '<th scope="row"'))->toBe(12)
        ->and(substr_count($html, '<th scope="rowgroup"'))->toBe(2)
        ->and(preg_match('/<details[^>]*>.*<th scope="row".*<\/details>/s', $html))->toBe(1);

    // Từng ô số của hai gói, theo thứ tự trong bảng
    preg_match_all('/<tr>\s*<th scope="row">([^<]+)<\/th>\s*<td>([^<]*)<\/td>\s*<td>([^<]*)<\/td>/', $html, $m, PREG_SET_ORDER);
    $o = collect($m)->mapWithKeys(fn (array $x) => [$x[1] => [$x[2], $x[3]]])->all();
    $so = fn (int $n) => $n < 0 ? 'Không giới hạn' : ($n === 0 ? 'Không' : number_format($n, 0, ',', '.'));
    [$free, $prem] = [$bang['compare']['free']['entitlements'], $bang['compare']['premium']['entitlements']];
    expect($o)->toHaveCount(12)
        ->and($o['Nội dung'])->toBe(['Mọi bài trình độ A1 và các bài mẫu', 'Tất cả'])
        ->and($o['Chế độ học'])->toBe([(string) count($free['modes']), (string) count($prem['modes'])])
        ->and($o['Hỏi AI'])->toBe([$so($free['ai_daily']), $so($prem['ai_daily'])])
        ->and($o['Tải subtitle'])->toBe([$so($free['subtitle_fetches']), $so($prem['subtitle_fetches'])]);
});

it('bán tắt: không có giá, có câu sắp bán, không nút mua; nút chính là vào học miễn phí', function () {
    batBan('off');
    $html = trangGia();
    expect(Goi::bangCongKhai()['offers'])->toBe([])
        ->and($html)->toContain('Gói Premium sắp mở bán. Hiện mọi tính năng đều miễn phí.')->not->toContain('99.000')->not->toContain('Mua Premium')->not->toContain('/app/goi')
        ->and(substr_count($html, 'lb-ck-nut-chinh'))->toBe(1)
        ->and(theGoi($html, 'goi-free'))->toContain('lb-ck-nut-chinh')
        // Ba điều về thanh toán vẫn có
        ->and($html)->toContain('Thanh toán bằng mã QR')->toContain('Không tự gia hạn')->toContain('Hoàn tiền trong 7 ngày');
});

it('bán mở, một kỳ: giá, giá cũ gạch, một nút chính vào màn Gói; không có ô chọn kỳ', function () {
    batBan('on');
    DB::table('plans')->where('code', 'premium_1m')->update(['compare_at_price' => 149000]);
    $html = trangGia();
    $prem = theGoi($html, 'goi-prem');
    expect($html)->not->toContain('sắp mở bán')->not->toContain('name="ky"')
        ->and(substr_count($html, 'lb-ck-nut-chinh'))->toBe(1)
        ->and($prem)->toMatch('/<b>99\.000 đ<\/b> <span>\/ tháng<\/span>/')->toContain('<s>149.000 đ</s>')->toContain('Giá cũ')
        ->toContain('lb-ck-nut-chinh" href="'.url('/app/goi').'"')->toContain('Mua Premium')
        // Một tháng thì giá mỗi tháng trùng giá: không nhắc lại
        ->not->toContain('mỗi tháng')
        ->and(theGoi($html, 'goi-free'))->toContain('<b>0 đ</b>');

    expect(theGoi(trangGia('en'), 'goi-prem'))->toMatch('/<b>99\.000 VND<\/b> <span>\/ month<\/span>/')->toContain('Get Premium');
});

it('nhiều kỳ: mỗi kỳ một ô chọn và một giá, chọn sẵn kỳ như màn Gói, có tiết kiệm và giá mỗi tháng', function () {
    batBan('on');
    DB::table('plans')->where('code', 'premium_12m')->update(['price' => 899000, 'is_active' => 1, 'is_public' => 1, 'period_unit' => 'month', 'period_count' => 12]);
    $prem = theGoi(trangGia(), 'goi-prem');
    preg_match_all('/<label data-ky="(\w+)"><input type="radio" name="ky" value="(\d+)"[^>]*?( checked)?>([^<]+)/', $prem, $o, PREG_SET_ORDER);
    expect(array_map(fn (array $x) => [$x[1], $x[2], $x[3] !== '', $x[4]], $o))->toBe([['premium_1m', '0', false, '1 tháng'], ['premium_12m', '1', true, '12 tháng']])
        ->and(substr_count($prem, 'class="lb-ck-gia"'))->toBe(2)
        ->and($prem)->toContain('Tiết kiệm 24%')->toContain('75.000 đ mỗi tháng')->toContain('Chọn thời hạn');
});

it('nút của gói miễn phí: đang xem thử hay đã đăng nhập thì vào app, còn chỗ thì tạo tài khoản, hết chỗ thì đăng nhập', function () {
    $nut = fn () => preg_match('/<a class="lb-ck-nut[^"]*" href="([^"]+)">([^<]+)</', theGoi(trangGia(), 'goi-free'), $m) === 1 ? [$m[1], $m[2]] : null;
    batBan('on');
    datO(DangNhapWebsite::TEN, true);
    expect($nut())->toBe([route('register'), 'Tạo tài khoản']);

    datO(TranDangKy::TEN, 1);
    User::factory()->count(2)->create();
    expect($nut())->toBe([route('login'), 'Đăng nhập']);

    datO(DangNhapWebsite::TEN, false);
    expect($nut())->toBe([route('app'), 'Học miễn phí']);

    datO(DangNhapWebsite::TEN, true);
    $this->actingAs(User::factory()->create());
    expect($nut())->toBe([route('app'), 'Học miễn phí']);
});

it('chữ của gói miễn phí đi theo cấp gói đang mở, cả hai tiếng; không mở cấp nào thì chỉ còn các bài mẫu', function () {
    $free = DB::table('plans')->where('code', 'free')->value('id');
    $dat = fn (array $cap) => DB::table('plan_entitlements')->where(['plan_id' => $free, 'entitlement_code' => 'levels'])->update(['value' => json_encode($cap)]);

    foreach ([[[1], 'Mọi bài trình độ A1 và các bài mẫu'], [[1, 2, 3, 4], 'Mọi bài trình độ A1 đến B2 và các bài mẫu'], [[1, 3], 'Mọi bài trình độ A1, B1 và các bài mẫu'], [[], 'Các bài mẫu']] as [$cap, $chu]) {
        $dat($cap);
        // Trên thẻ gói và ở hàng Nội dung của bảng đủ
        expect(substr_count(trangGia(), $chu))->toBe(2);
    }
    $dat([1, 2, 3, 4]);
    $this->get('/en/preise')->assertOk()->assertSee('All A1 to B2 lessons and sample lessons')->assertDontSee('All A1 lessons');
});

it('bậc thang của hai gói: các cấp đang có chương, sáng tới cấp gói mở, ảnh có thật; chưa có chương thì đủ sáu', function () {
    $bac = function (string $the): array {
        preg_match_all('/<span class="lb-bac-mot"([^>]*)>/', $the, $m);

        return [count($m[0]), count(array_filter($m[1], fn (string $x) => str_contains($x, 'data-mo')))];
    };
    DB::table('course_chapters')->delete();
    Cache::forget(TrangChu::KHOA_NHO);
    $html = trangGia();
    $mo = Goi::bangCongKhai()['compare']['premium']['entitlements']['levels'];
    expect($mo)->toContain(1, 2, 4)
        ->and($bac(theGoi($html, 'goi-free')))->toBe([6, 1])->and($bac(theGoi($html, 'goi-prem')))->toBe([6, count($mo)]);

    foreach ([1, 2, 4] as $i => $cap) {
        DB::table('course_chapters')->insert(['course_id' => 900, 'code' => 'K0'.($i + 1), 'level' => $cap, 'title_de' => 'X', 'status' => 'published', 'sort' => $i, 'created_at' => time(), 'updated_at' => time()]);
    }
    Cache::forget(TrangChu::KHOA_NHO);
    $html = trangGia();
    expect($bac(theGoi($html, 'goi-free')))->toBe([3, 1])->and($bac(theGoi($html, 'goi-prem')))->toBe([3, 3]);

    preg_match_all('/src="([^"]+\.(?:jpg|webp))"/', $html, $anh);
    expect($anh[1])->not->toBe([]);
    foreach (array_unique($anh[1]) as $u) {
        expect(is_file(public_path(ltrim((string) parse_url($u, PHP_URL_PATH), '/'))))->toBeTrue($u);
    }
});

it('không ghi người bán ở trang giá dù đã điền, vẫn còn ở Điều khoản; link Bộ Công Thương chỉ hiện khi đã điền', function () {
    batBan('on', ['seller_tax_id' => '0101234567']);
    foreach (['vi', 'en'] as $l) {
        expect(trangGia($l))->not->toContain('Nguyễn Văn Thử')->not->toContain('1 Đường Thử')->not->toContain('0101234567')
            ->not->toContain('Người bán')->not->toContain('Seller')->not->toContain('online.gov.vn');
    }
    $this->get(route('dieu-khoan'))->assertOk()->assertSee('Nguyễn Văn Thử')->assertSee('1 Đường Thử');

    batBan('on', ['bct_url' => 'https://online.gov.vn/Home/WebDetails/1']);
    $this->get('/vi/preise')->assertSee('href="https://online.gov.vn/Home/WebDetails/1"', false)->assertSee('Đã thông báo Bộ Công Thương')->assertDontSee('Nguyễn Văn Thử');
});

it('không có gói bậc 2 nào công khai: chỉ thẻ miễn phí, bảng hai cột, không lỗi', function () {
    DB::table('plans')->where('tier', '>=', 2)->update(['is_public' => 0]);
    $html = trangGia();
    expect(theGoi($html, 'goi-free'))->not->toBe('')->and(theGoi($html, 'goi-prem'))->toBe('')
        ->and($html)->toContain('colspan="2"')->and(substr_count($html, 'lb-ck-nut-chinh'))->toBe(1);
});

it('có trong sitemap trang (khi công tắc bật), chân trang công khai và trang chủ có link', function () {
    $this->get('/')->assertSee('/preise', false);
    batCongKhai();
    expect((string) $this->get('/sitemap-trang.xml')->getContent())->toContain(url('/vi/preise'))->toContain(url('/en/preise'));
    $this->get('/vi/grammatik')->assertSee('href="'.url('/vi/preise').'"', false);
});
