<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\SocialAccount;
use App\Models\User;
use App\Support\TaiKhoan\DongY;
use Illuminate\Support\Facades\DB;

// G3 tuần 8, mục tự kiểm 4: đồng ý khi đăng ký, khoá legal của GET /toi, hai trang pháp lý.

beforeEach(function () {
    $this->seed();
    config(['phap_ly.hoi' => true]);
});

/** @return array<string, string> */
function dangKyDongY(array $doi = []): array
{
    return array_merge(['name' => 'Lan', 'email' => 'lan.dk@example.com', 'password' => 'hoc-tieng-duc-1', 'password_confirmation' => 'hoc-tieng-duc-1', 'dong_y' => '1'], $doi);
}

it('đăng ký thiếu ô đồng ý: lỗi can_dong_y, không tạo người; có thì hai dòng consents đúng phiên bản', function () {
    $mau = dangKyDongY();
    unset($mau['dong_y']);
    $this->from('/dang-ky')->post('/dang-ky', $mau)->assertRedirect('/dang-ky')->assertSessionHasErrors(['dong_y' => __('auth.can_dong_y')]);
    expect(User::query()->where('email', 'lan.dk@example.com')->exists())->toBeFalse();

    $this->post('/dang-ky', dangKyDongY())->assertRedirect('/app/khoa-hoc');
    $u = User::query()->where('email', 'lan.dk@example.com')->firstOrFail();
    $dong = DB::table('consents')->where('user_id', $u->id)->orderBy('kind')->get();
    expect($dong->pluck('kind')->all())->toBe(['privacy', 'terms'])
        ->and($dong->pluck('document_version')->unique()->all())->toBe([config('phap_ly.phien_ban')])
        ->and($dong->pluck('granted')->map(fn ($g) => (int) $g)->all())->toBe([1, 1])
        ->and($dong->first()->ip)->not->toBeNull();
});

it('trang đăng ký có ô đồng ý và hai link', function () {
    $this->get('/dang-ky')->assertOk()->assertSee('name="dong_y"', false)
        ->assertSee(route('dieu-khoan'), false)->assertSee(route('quyen-rieng-tu'), false);
});

it('GET /toi: legal có khi chưa đồng ý, mất sau khi đồng ý; đổi phiên bản thì có lại', function () {
    $u = User::factory()->create();
    $this->actingAs($u);

    $this->getJson('/api/v1/toi')->assertOk()->assertJsonPath('data.legal', ['version' => config('phap_ly.phien_ban')]);
    $this->putJson('/api/v1/toi/dong-y-dieu-khoan')->assertNoContent();
    expect($this->getJson('/api/v1/toi')->json('data'))->not->toHaveKey('legal')
        ->and(DB::table('consents')->where('user_id', $u->id)->where('source', 'app')->count())->toBe(2);

    config(['phap_ly.phien_ban' => '2027-01-01']);
    $this->getJson('/api/v1/toi')->assertJsonPath('data.legal.version', '2027-01-01');
});

it('rút đồng ý (dòng mới nhất granted = 0) thì hỏi lại', function () {
    $u = User::factory()->create();
    DongY::ghi($u);
    expect(DongY::canHoi($u))->toBeFalse();

    $this->travel(1)->seconds();
    DB::table('consents')->insert(['user_id' => $u->id, 'kind' => 'terms', 'document_version' => DongY::phienBan(), 'granted' => 0, 'source' => 'web', 'created_at' => now()->getTimestamp()]);
    expect(DongY::canHoi($u))->toBeTrue();
});

it('công tắc tắt, nhân viên: không có legal', function () {
    $u = User::factory()->create();
    config(['phap_ly.hoi' => false]);
    expect($this->actingAs($u)->getJson('/api/v1/toi')->json('data'))->not->toHaveKey('legal');

    config(['phap_ly.hoi' => true]);
    expect($this->actingAs(nhanVien('admin'))->getJson('/api/v1/toi')->json('data'))->not->toHaveKey('legal');
});

it('khách xem thử: không có legal, không gửi được đồng ý', function () {
    config(['app.xem_thu' => true]);
    $d = $this->getJson('/api/v1/toi')->assertOk()->json('data');
    expect($d)->not->toHaveKey('legal')->and($d['guest'])->toBeTrue();
    $this->putJson('/api/v1/toi/dong-y-dieu-khoan')->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    expect(DB::table('consents')->where('user_id', KhachXemThu::khach()->id)->exists())->toBeFalse();
});

it('has_password đúng hai trường hợp; google chỉ có khi đã liên kết', function () {
    $u = User::factory()->create();
    $d = $this->actingAs($u)->getJson('/api/v1/toi')->json('data');
    expect($d['has_password'])->toBeTrue()->and($d)->not->toHaveKey('google');

    $g = User::factory()->create(['password' => null]);
    SocialAccount::query()->create(['user_id' => $g->id, 'provider' => 'google', 'provider_user_id' => 'sub-1', 'email' => $g->email]);
    $d = $this->actingAs($g)->getJson('/api/v1/toi')->json('data');
    expect($d['has_password'])->toBeFalse()->and($d['google'])->toBeTrue();
});

it('hai trang pháp lý mở được ở hai tiếng, cả khi xem thử; có phiên bản, dòng bản nháp, số ngày chờ xoá', function () {
    $this->get('/dieu-khoan')->assertOk()->assertSee('Điều khoản sử dụng')->assertSee(config('phap_ly.phien_ban'))->assertSee('Bản nháp')->assertSee('sau 7 ngày');
    $this->get('/quyen-rieng-tu')->assertOk()->assertSee('Quyền riêng tư')->assertSee('alwaysdata')->assertSee('Gemini')
        ->assertSee('Lỗi kỹ thuật của app (thông điệp lỗi, trang đang mở, loại trình duyệt), giữ 90 ngày.');

    $this->withUnencryptedCookie('ngon_ngu', 'en');
    $this->get('/dieu-khoan')->assertOk()->assertSee('Terms of use')->assertSee('Draft')->assertDontSee('Điều khoản sử dụng');
    $this->get('/quyen-rieng-tu')->assertOk()->assertSee('Privacy policy')->assertSee('after 7 days')
        ->assertSee('Technical errors in the app (error message, page open, browser type), kept 90 days.');

    $this->unencryptedCookies = [];
    config(['app.xem_thu' => true, 'phap_ly.nhap' => false]);
    $this->get('/dieu-khoan')->assertOk()->assertDontSee('Bản nháp');
});

it('trang chủ và trang tài khoản có link tới hai trang', function () {
    $this->get('/')->assertOk()->assertSee(route('dieu-khoan'), false)->assertSee(route('quyen-rieng-tu'), false);
    $this->get('/dang-nhap')->assertOk()->assertSee(route('dieu-khoan'), false);
});

// Cổng G5 (docs/viec-cong-g5.md 1.8): bản 2026-12-08 phủ bốn kỹ năng, đề luyện, lộ trình
it('cổng G5: hai trang có các ý mới ở hai tiếng; vẫn còn dòng bản nháp', function () {
    expect(config('phap_ly.phien_ban'))->toBe('2026-12-10');
    $this->get('/dieu-khoan')->assertOk()->assertSee('Điểm và đề luyện')->assertSee('không phải chứng chỉ')->assertSee('Nội dung bạn đưa lên')
        ->assertSee('trình phát của YouTube')->assertSee('lộ trình học')->assertSee('Bản nháp');
    $this->get('/quyen-rieng-tu')->assertOk()->assertSee('khi làm bài nói')->assertSee('chỉ nằm trên máy của bạn')->assertSee('bị xoá sau 30 ngày')
        ->assertSee('ở ngoài Việt Nam')->assertSee('Trang công khai')->assertSee('nhánh lộ trình học');

    $this->withUnencryptedCookie('ngon_ngu', 'en');
    $this->get('/dieu-khoan')->assertOk()->assertSee('Scores and practice tests')->assertSee('not a certificate')->assertSee('Content you add')->assertSee('Draft');
    $this->get('/quyen-rieng-tu')->assertOk()->assertSee('speaking tasks')->assertSee('stay on your own device')->assertSee('after 30 days')
        ->assertSee('outside Vietnam')->assertSee('Public pages');
});

it('cổng G5: người đã đồng ý bản 2026-12-04 được hỏi lại đúng một lần', function () {
    $u = User::factory()->create();
    DB::table('consents')->insert(['user_id' => $u->id, 'kind' => 'terms', 'document_version' => '2026-12-04', 'granted' => 1, 'source' => 'app', 'created_at' => time()]);
    $this->actingAs($u);

    $this->getJson('/api/v1/toi')->assertJsonPath('data.legal.version', config('phap_ly.phien_ban'));
    $this->putJson('/api/v1/toi/dong-y-dieu-khoan')->assertNoContent();
    expect($this->getJson('/api/v1/toi')->json('data'))->not->toHaveKey('legal');
});
