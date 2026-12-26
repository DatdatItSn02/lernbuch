<?php

use App\Support\CongKhai\CongKhai;
use App\Support\NhapLernweb\NguonMacDinh;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 1 (docs/viec-de-en-dot-1.md, D): trang công khai nguồn và giấy phép.

beforeEach(function () {
    $this->seed();
});

it('200 ở hai tiếng kể cả khi công tắc trang công khai tắt; không cookie; tiếng lạ 404', function () {
    DB::table('settings')->where('name', CongKhai::TEN)->delete();
    expect(CongKhai::bat())->toBeFalse();
    $vi = $this->get('/vi/quellen')->assertOk()->assertSee('<h1 class="text-headline font-bold">Nguồn và giấy phép</h1>', false)
        ->assertSee('hreflang="en" href="'.url('/en/quellen').'"', false)->assertSee('<link rel="canonical" href="'.url('/vi/quellen').'">', false);
    expect($vi->headers->getCookies())->toBe([]);
    $this->get('/en/quellen')->assertOk()->assertSee('Sources and licences')->assertDontSee('Supertonic');
    $this->get('/de/quellen')->assertNotFound();
    $this->get('/xx/quellen')->assertNotFound();
});

it('liệt kê nguồn có lời ghi công: tên, giấy phép, lời ghi, liên kết; bỏ nguồn đã xoá hoặc không có lời ghi', function () {
    NguonMacDinh::bao('wiktionary-de', true);
    $wik = NguonMacDinh::DS['wiktionary-de'];
    DB::table('content_sources')->insert([
        ['code' => 'nguon-xoa', 'name' => 'Nguồn Đã Xoá', 'license' => 'CC0', 'attribution' => 'Ghi công cũ', 'url' => null, 'deleted_at' => time()],
        ['code' => 'nguon-trong', 'name' => 'Nguồn Không Ghi', 'license' => 'CC0', 'attribution' => '', 'url' => null, 'deleted_at' => null],
        ['code' => 'nguon-js', 'name' => 'Nguồn Liên Kết Lạ', 'license' => null, 'attribution' => 'Ghi <b>đậm</b>', 'url' => 'javascript:alert(1)', 'deleted_at' => null],
    ]);

    $this->get('/en/quellen')->assertOk()
        ->assertSee($wik['name'])->assertSee($wik['license'])->assertSee($wik['attribution'])
        ->assertSee('href="'.$wik['url'].'"', false)
        ->assertDontSee('Nguồn Đã Xoá')->assertDontSee('Nguồn Không Ghi')
        ->assertSee('Nguồn Liên Kết Lạ')->assertSee('Ghi &lt;b&gt;đậm&lt;/b&gt;', false)->assertDontSee('javascript:alert', false);
});

it('không có nguồn nào cần ghi công thì báo trống, vẫn 200', function () {
    DB::table('content_sources')->update(['attribution' => null]);
    $this->get('/vi/quellen')->assertOk()->assertSee('Hiện chưa có nguồn nào cần ghi công.');
});

it('điều khoản dẫn tới trang nguồn', function () {
    $this->get(route('dieu-khoan'))->assertOk()->assertSee(route('cong-khai.nguon', ['tieng' => 'vi']), false);
});
