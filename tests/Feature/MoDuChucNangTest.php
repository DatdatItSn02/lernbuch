<?php

use App\Filament\Pages\TrangMoDuChucNang;
use App\Http\Middleware\KhachXemThu;
use App\Models\Role;
use App\Models\User;
use App\Support\QuanTri\MoDuChucNang;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Livewire\Livewire;

// G4 tuần 1 (docs/viec-g4-tuan-1.md 1.6 b, mục tự kiểm 10): xem trước khi tắt "mở đủ chức năng"; chưa có nút tắt.

beforeEach(function () {
    $this->seed();
});

it('xemTruoc đếm đúng người về Free, người có gói, người vượt hạn, nội dung Free; nhân viên và khách không tính', function () {
    $a = User::factory()->create();
    $b = User::factory()->create();
    $c = User::factory()->create();
    capGoi($c);
    nhanVien('admin');
    KhachXemThu::khach();
    User::factory()->create(['status' => 'suspended']);

    // a có 2 bài nghe riêng, b có 4 (hạn Free 3); c có gói nên không tính dù có 5
    foreach ([[$a, 2], [$b, 4], [$c, 5]] as [$u, $n]) {
        for ($i = 0; $i < $n; $i++) {
            taoBaiNghe(['owner_user_id' => $u->id, 'status' => 'draft']);
        }
    }

    taoBaiDoc();
    taoBaiDoc(['level' => 3]);
    taoBaiDoc(['level' => 4, 'access_tier' => 1]);

    $x = MoDuChucNang::xemTruoc();
    expect($x['nguoi'])->toBe(3)->and($x['co_goi'])->toBe(1)->and($x['ve_free'])->toBe(2)
        ->and($x['vuot']['dictation_links'])->toBe(['limit' => 3, 'nguoi' => 1])
        ->and($x['vuot']['custom_decks']['nguoi'])->toBe(0)
        ->and($x['noi_dung']['read'])->toMatchArray(['free' => 2, 'tong' => 3])
        ->and(array_keys($x['noi_dung']))->toHaveCount(9);
});

it('không có nút tắt; luu(false) ném lỗi; admin xem được, không đổi được; support 403', function () {
    taoBaiDoc(['level' => 3]);
    $this->actingAs($cao = nhanVien(Role::CAO_NHAT));
    $this->get('/admin/mo-du-chuc-nang')->assertOk()->assertSee('data-trang-thai="bat"', false)->assertSee('Chưa đạt: Chưa mở bán.')
        ->assertSee('data-noi-dung="read:0/1"', false)->assertSee('người Free không có gì');
    Livewire::test(TrangMoDuChucNang::class)->assertActionHidden('bat')->assertActionHidden('tat');
    expect(fn () => MoDuChucNang::luu(false, $cao))->toThrow(AuthorizationException::class)
        ->and(MoDuChucNang::bat())->toBeTrue();

    // Khi mở nút tắt (cổng mở bán): quản trị cao nhất tắt được, có nhật ký
    MoDuChucNang::$choTat = true;
    MoDuChucNang::luu(false, $cao);
    MoDuChucNang::$choTat = null;
    expect(MoDuChucNang::bat())->toBeFalse()->and(DB::table('audit_logs')->where('action', 'setting.update')->count())->toBe(1);

    $this->actingAs(nhanVien('admin'))->get('/admin/mo-du-chuc-nang')->assertOk();
    $this->actingAs(nhanVien('support'))->get('/admin/mo-du-chuc-nang')->assertForbidden();
});

it('công tắc đang tắt: quản trị cao nhất bật lại được, có nhật ký; admin không thấy nút, gọi thẳng thì ném lỗi', function () {
    datGoiMo(false);
    $admin = nhanVien('admin');
    $this->actingAs($admin);
    Livewire::test(TrangMoDuChucNang::class)->assertActionHidden('bat');
    expect(fn () => MoDuChucNang::luu(true, $admin))->toThrow(AuthorizationException::class);

    $this->actingAs(nhanVien(Role::CAO_NHAT));
    Livewire::test(TrangMoDuChucNang::class)->assertSee('data-trang-thai="tat"', false)->callAction('bat')->assertNotified('Đã bật mở đủ chức năng');
    expect(MoDuChucNang::bat())->toBeTrue()
        ->and(json_decode((string) dongNhatKy('setting.update')['changes'], true))->toEqual(['before' => ['plans.open_access' => false], 'after' => ['plans.open_access' => true]])
        ->and(DB::table('settings')->where('name', 'plans.open_access')->value('updated_by'))->not->toBeNull();
});

// Cổng mở bán (docs/viec-cong-mo-ban.md 1.4, mục tự kiểm 4): ngày tắt, ba điều kiện tắt, open_access_until.

it('cổng mở bán: đặt ngày cách dưới 7 ngày bị từ chối; nhân viên thường không đặt được; đổi ngày xoá mốc đã báo', function () {
    $cao = nhanVien(Role::CAO_NHAT);
    $this->travelTo(CarbonImmutable::parse('2027-01-10 09:00:00', 'Asia/Ho_Chi_Minh'));

    expect(fn () => MoDuChucNang::datNgayTat('2027-01-16', $cao))->toThrow(ValidationException::class)
        ->and(fn () => MoDuChucNang::datNgayTat('16/01/2027', $cao))->toThrow(ValidationException::class)
        ->and(fn () => MoDuChucNang::datNgayTat('2027-01-20', nhanVien('admin')))->toThrow(AuthorizationException::class);

    MoDuChucNang::datNgayTat('2027-01-17', $cao);
    expect(MoDuChucNang::ngayTat())->toBe(CarbonImmutable::parse('2027-01-17 00:00:00', 'Asia/Ho_Chi_Minh')->getTimestamp());
    MoDuChucNang::ghiDaBao($cao->id);
    expect(MoDuChucNang::daBao())->not->toBeNull();

    MoDuChucNang::datNgayTat('2027-01-20', $cao);
    expect(MoDuChucNang::daBao())->toBeNull();
    MoDuChucNang::datNgayTat(null, $cao);
    expect(MoDuChucNang::ngayTat())->toBeNull();
});

it('cổng mở bán: ba điều kiện, từng cái thiếu thì luu(false) ném đúng câu; đủ thì tắt được; bật lại luôn được', function () {
    $cao = nhanVien(Role::CAO_NHAT);
    $this->actingAs($cao);
    $this->travelTo(CarbonImmutable::parse('2027-01-10 09:00:00', 'Asia/Ho_Chi_Minh'));
    $loi = function () use ($cao): string {
        try {
            MoDuChucNang::luu(false, $cao);
        } catch (AuthorizationException $e) {
            return $e->getMessage();
        }

        return '';
    };

    expect($loi())->toContain('Chưa mở bán.')->toContain('Chưa đặt ngày tắt.')->toContain('Chưa gửi thư báo trước.');
    batBan();
    MoDuChucNang::datNgayTat('2027-01-20', $cao);
    MoDuChucNang::ghiDaBao($cao->id);
    expect($loi())->toContain('Chưa tới ngày tắt (20/01/2027).')->not->toContain('Chưa mở bán.');

    $this->travelTo(CarbonImmutable::parse('2027-01-20 00:00:01', 'Asia/Ho_Chi_Minh'));
    expect(MoDuChucNang::dieuKienTat())->toBe([]);
    Livewire::test(TrangMoDuChucNang::class)->assertActionVisible('tat');
    MoDuChucNang::luu(false, $cao);
    expect(MoDuChucNang::bat())->toBeFalse();
    MoDuChucNang::luu(true, $cao);
    expect(MoDuChucNang::bat())->toBeTrue();
});

it('cổng mở bán: thư báo trước gửi chưa đủ 7 ngày thì chưa tắt được', function () {
    $cao = nhanVien(Role::CAO_NHAT);
    batBan();
    $this->travelTo(CarbonImmutable::parse('2027-01-10 09:00:00', 'Asia/Ho_Chi_Minh'));
    MoDuChucNang::datNgayTat('2027-01-20', $cao);
    $this->travelTo(CarbonImmutable::parse('2027-01-15 09:00:00', 'Asia/Ho_Chi_Minh'));
    MoDuChucNang::ghiDaBao($cao->id);
    $this->travelTo(CarbonImmutable::parse('2027-01-21 09:00:00', 'Asia/Ho_Chi_Minh'));
    expect(MoDuChucNang::dieuKienTat())->toBe(['Thư báo trước gửi chưa đủ 7 ngày.']);
});

it('cổng mở bán: GET toi có open_access_until khi công tắc bật và có ngày; tắt thì null', function () {
    $u = User::factory()->create();
    $cao = nhanVien(Role::CAO_NHAT);
    $this->actingAs($u)->getJson('/api/v1/toi')->assertJsonPath('data.plan.open_access_until', null);
    MoDuChucNang::datNgayTat(now()->addDays(10)->setTimezone('Asia/Ho_Chi_Minh')->format('Y-m-d'), $cao);
    $this->getJson('/api/v1/toi')->assertJsonPath('data.plan.open_access_until', MoDuChucNang::ngayTat());
    datGoiMo(false);
    $this->getJson('/api/v1/toi')->assertJsonPath('data.plan.open_access_until', null);
});

