<?php

use App\Models\User;
use App\Support\Goi\Goi;
use App\Support\TrangChu;
use Illuminate\Support\Facades\DB;

// Cổng mở bán (docs/viec-cong-mo-ban.md 1.3), mục tự kiểm 3: trang bảng giá công khai.

beforeEach(function () {
    $this->seed();
});

it('200 ở hai tiếng kể cả khi công tắc trang công khai tắt; không cookie; tiếng lạ 404', function () {
    $vi = $this->get('/vi/preise')->assertOk()->assertSee('<h1 class="text-headline font-bold">Bảng giá Lernbuch</h1>', false)
        ->assertSee('hreflang="en" href="'.url('/en/preise').'"', false)->assertSee('<link rel="canonical" href="'.url('/vi/preise').'">', false);
    expect($vi->headers->getCookies())->toBe([]);
    $this->get('/en/preise')->assertOk()->assertSee('Lernbuch pricing')->assertSee('Refunds within 7 days.');
    $this->get('/de/preise')->assertNotFound();
    $this->get('/xx/preise')->assertNotFound();
});

it('bảng 12 hàng khớp Goi::bangSoSanh, cùng cách ghi số với màn Gói', function () {
    $html = (string) $this->get('/vi/preise')->getContent();
    $bang = Goi::bangSoSanh(User::factory()->create());
    expect(Goi::bangCongKhai()['compare'])->toBe($bang['compare'])
        ->and(substr_count($html, '<th scope="row"'))->toBe(12);

    $prem = $bang['compare']['premium']['entitlements'];
    $mong = is_int($prem['ai_daily']) && $prem['ai_daily'] < 0 ? 'Không giới hạn' : $prem['ai_daily'].' lượt mỗi ngày';
    expect($html)->toContain('Hỏi AI')->toContain('Tải subtitle')->toContain('Mọi bài cấp A1 và các bài mẫu')
        ->toContain(count($prem['modes']).' chế độ')->toContain($mong);
});

it('bán tắt: không có giá, có câu sắp bán, không nút mua; bán mở: có giá, giá cũ gạch, nút vào app', function () {
    batBan('off');
    $this->get('/vi/preise')->assertSee('Gói Premium sắp mở bán. Hiện mọi chức năng đang miễn phí.')->assertDontSee('99.000')->assertDontSee('Vào app để mua');
    expect(Goi::bangCongKhai()['offers'])->toBe([]);

    batBan('on');
    DB::table('plans')->where('code', 'premium_1m')->update(['compare_at_price' => 149000]);
    // Đợt 17a: khách thấy Tạo tài khoản và Đăng nhập; người đã vào thấy Vào app để mua
    $this->get('/vi/preise')->assertDontSee('sắp mở bán')->assertSee('99.000 đ / 1 tháng')->assertSee('<s>149.000</s>', false)
        ->assertSee('href="'.route('register').'"', false)->assertSee('Tạo tài khoản')->assertSee('href="'.route('login').'"', false)->assertDontSee('Vào app để mua');
    $this->actingAs(User::factory()->create())->get('/vi/preise')->assertSee('href="'.url('/app/goi').'"', false)->assertSee('Vào app để mua');
    $this->get('/en/preise')->assertSee('99.000 VND / 1 month');
});

// Giao diện L, đợt 17a: cùng thứ tự với màn Gói: ảnh đầu trang, ô giá có "Tiết kiệm n%", năm điều, bảng gập, ô tin cậy.
it('ô giá có tiết kiệm và giá mỗi tháng; năm điều; bảng nằm trong details; ô tin cậy có số ngày hoàn', function () {
    batBan('on');
    DB::table('plans')->where('code', 'premium_12m')->update(['price' => 899000, 'is_active' => 1, 'is_public' => 1, 'period_unit' => 'month', 'period_count' => 12]);
    $html = (string) $this->get('/vi/preise')->getContent();
    expect($html)->toContain('Tiết kiệm 24%')->toContain('75.000 đ mỗi tháng')->toContain('data-nam-dieu')
        ->toContain('Trả bằng chuyển khoản, quét mã QR.')->toContain('Hoàn tiền trong 7 ngày.')
        ->and(preg_match('/<details[^>]*>.*<th scope="row"/s', $html))->toBe(1);
});

it('ảnh đầu trang: có file thật, giữ đúng điểm nhìn của bia.json', function () {
    $bia = TrangChu::bia('dinh-nui');
    expect($bia)->not->toBeNull()
        ->and((string) $this->get('/vi/preise')->getContent())->toContain('src="'.asset('anh/bia/dinh-nui-1200.jpg').'"')
        ->toContain('object-position: '.$bia['focus'][0].'% '.$bia['focus'][1].'%')
        ->and(is_file(public_path('anh/bia/dinh-nui-1200.jpg')))->toBeTrue();
});

it('lỗi: chưa bán thì không có nút vào app hay tạo tài khoản, vẫn có ô tin cậy', function () {
    batBan('off');
    $this->get('/vi/preise')->assertDontSee('Tạo tài khoản')->assertDontSee('Vào app để mua')->assertSee('Trả bằng chuyển khoản, quét mã QR.');
});

it('người bán và link Bộ Công Thương chỉ hiện khi đã điền', function () {
    $this->get('/vi/preise')->assertDontSee('Người bán:')->assertDontSee('online.gov.vn');

    batBan('on', ['seller_tax_id' => '0101234567', 'bct_url' => 'https://online.gov.vn/Home/WebDetails/1']);
    $this->get('/vi/preise')->assertSee('Người bán: Nguyễn Văn Thử, 1 Đường Thử, Hà Nội, 0101234567')
        ->assertSee('href="https://online.gov.vn/Home/WebDetails/1"', false)->assertSee('Đã thông báo Bộ Công Thương');
});

it('có trong sitemap trang (khi công tắc bật), chân trang công khai và trang chủ có link', function () {
    $this->get('/')->assertSee('/preise', false);
    batCongKhai();
    expect((string) $this->get('/sitemap-trang.xml')->getContent())->toContain(url('/vi/preise'))->toContain(url('/en/preise'));
    $this->get('/vi/grammatik')->assertSee('href="'.url('/vi/preise').'"', false);
});
