<?php

use App\Support\GiaoDien;
use App\Support\NgonNgu;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\View;

// Giao diện L, đợt 7 (docs/viec-giao-dien-l-dot-7.md mục 1.1): trang lỗi của web dùng khung trang tài khoản, hai tiếng, theo giao diện.

beforeEach(function () {
    $this->seed();
    Route::middleware('web')->get('/_thu-loi/{ma}', fn (int $ma) => abort($ma));
    Route::middleware('web')->get('/_thu-loi-no', fn () => throw new RuntimeException('bí mật nội bộ'));
});

function ghiGiaoDienTrangLoi(mixed $gt): void
{
    DB::table('settings')->upsert(
        [['name' => GiaoDien::TEN, 'value' => json_encode($gt), 'is_secret' => 0, 'updated_at' => now()->getTimestamp(), 'updated_by' => null]],
        ['name'],
        ['value', 'updated_at', 'updated_by'],
    );
}

it('đường dẫn không có: trang 404 tiếng Việt có khung Lernbuch, nút về trang chủ, không có form đổi tiếng', function () {
    $this->get('/khong-co-trang-nay')->assertNotFound()
        ->assertSee('Không tìm thấy trang')
        ->assertSee('Mã lỗi: 404')
        ->assertSee('Về trang chủ')
        ->assertSee('href="'.route('home').'"', false)
        ->assertSee('lang="vi"', false)
        ->assertDontSee('Not Found')
        ->assertDontSee('name="_token"', false);
});

it('cookie tiếng Anh: trang 404 tiếng Anh', function () {
    $this->withUnencryptedCookie(NgonNgu::COOKIE, 'en')->get('/khong-co-trang-nay')->assertNotFound()
        ->assertSee('Page not found')
        ->assertSee('Back to home')
        ->assertSee('lang="en"', false);
});

it('trang lỗi theo giao diện chung', function () {
    $this->get('/khong-co-trang-nay')->assertNotFound()->assertDontSee('data-skin="l"', false);
    ghiGiaoDienTrangLoi('l');
    $this->get('/khong-co-trang-nay')->assertNotFound()->assertSee('data-skin="l"', false);
});

it('mỗi mã lỗi có tiêu đề riêng và mã trạng thái đúng', function (int $ma, string $tieuDe) {
    $this->get("/_thu-loi/{$ma}")->assertStatus($ma)->assertSee($tieuDe)->assertSee("Mã lỗi: {$ma}");
})->with([
    [401, 'Bạn không có quyền mở trang này'],
    [403, 'Bạn không có quyền mở trang này'],
    [402, 'Không mở được trang'],
    [405, 'Không mở được trang'],
    [429, 'Quá nhiều lần thử'],
    [503, 'Lernbuch đang bảo trì'],
    [500, 'Có lỗi ở phía Lernbuch'],
]);

it('419: nút chính quay lại trang trước, link phụ về trang chủ', function () {
    $html = $this->from('/dang-nhap')->get('/_thu-loi/419')->assertStatus(419)
        ->assertSee('Trang đã hết hạn')
        ->assertSee('Quay lại trang trước')
        ->assertSee('Về trang chủ')
        ->getContent();

    expect($html)->toMatch('#href="[^"]*/dang-nhap"#');
});

it('lỗi máy chủ: trang 500 không lộ chi tiết lỗi', function () {
    config(['app.debug' => false]);

    $this->get('/_thu-loi-no')->assertStatus(500)
        ->assertSee('Có lỗi ở phía Lernbuch')
        ->assertDontSee('bí mật nội bộ')
        ->assertDontSee('RuntimeException');
});

it('khung trang lỗi hỏng: vẫn trả đúng mã lỗi bằng trang mặc định', function () {
    config(['app.debug' => false]);
    View::composer('layouts.tai-khoan', fn () => throw new RuntimeException('khung hỏng'));

    $this->get('/khong-co-trang-nay')->assertNotFound()->assertDontSee('Về trang chủ');
});

it('lỗi của API giữ dạng JSON', function () {
    $this->getJson('/api/v1/khong-co')->assertNotFound()->assertJsonPath('code', 'khong_thay');
});

it('trang tài khoản thường vẫn có form đổi tiếng', function () {
    $this->get('/dang-nhap')->assertOk()->assertSee('action="'.route('ngon-ngu').'"', false);
});
