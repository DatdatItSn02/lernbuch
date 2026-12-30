<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\Role;
use App\Models\User;
use App\Notifications\SapMoBan;
use App\Support\Goi\BaoMoBan;
use App\Support\QuanTri\MoDuChucNang;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

// Cổng mở bán (docs/viec-cong-mo-ban.md 1.5, mục tự kiểm 5): thư báo trước và quà cho người beta.

beforeEach(function () {
    $this->seed();
    Notification::fake();
    $this->cao = nhanVien(Role::CAO_NHAT);
    $this->actingAs($this->cao, 'web');
    $this->travelTo(CarbonImmutable::parse('2027-01-10 09:00:00', 'Asia/Ho_Chi_Minh'));
});

it('gui: đúng người (không khách, nhân viên, chưa xác minh, đã khoá); gọi lần hai bị từ chối; chưa có ngày bị từ chối', function () {
    $a = User::factory()->create();
    $chua = User::factory()->unverified()->create();
    $khoa = User::factory()->create(['status' => 'suspended']);
    $nv = nhanVien('support');
    $khach = KhachXemThu::khach();

    expect(fn () => BaoMoBan::gui($this->cao))->toThrow(ValidationException::class);
    MoDuChucNang::datNgayTat('2027-01-20', $this->cao);
    expect(fn () => BaoMoBan::gui(nhanVien('admin')))->toThrow(AuthorizationException::class);

    $so = BaoMoBan::gui($this->cao);
    expect($so)->toBe(BaoMoBan::demNhan())->and(MoDuChucNang::daBao())->not->toBeNull();
    Notification::assertSentTo($a, SapMoBan::class);
    foreach ([$chua, $khoa, $nv, $khach] as $x) {
        Notification::assertNotSentTo($x, SapMoBan::class);
    }
    expect(fn () => BaoMoBan::gui($this->cao))->toThrow(ValidationException::class)
        ->and(dongNhatKy('plans.notice'))->not->toBeEmpty();
});

it('thư đúng chữ hai tiếng, nút tới trang bảng giá', function () {
    $ngay = CarbonImmutable::parse('2027-01-20 00:00:00', 'Asia/Ho_Chi_Minh')->getTimestamp();
    $u = User::factory()->create();
    app()->setLocale('vi');
    $m = (new SapMoBan($ngay))->toMail($u);
    expect($m->subject)->toBe('Lernbuch: thay đổi từ ngày 20/01/2027')->and($m->actionUrl)->toEndWith('/vi/preise')
        ->and((string) $m->introLines[1])->toContain('Bạn vẫn ôn được các thẻ đã học');
    // Giao diện L, đợt 17c: khung chung của thư về gói
    expect((string) $m->render())->toContain('<h1')->toContain('Lernbuch: thay đổi từ ngày 20/01/2027')->toContain('>Xem bảng giá</a>');
    app()->setLocale('en');
    $m = (new SapMoBan($ngay))->toMail($u);
    expect($m->subject)->toBe('Lernbuch: changes from 20/01/2027')->and($m->actionUrl)->toEndWith('/en/preise');
    app()->setLocale('vi');
});

it('tangQua: đúng người, đúng số ngày; bấm lại không tặng thêm; người đang có gói không nhận', function () {
    $a = User::factory()->create(['created_at' => now()->subDay()]);
    $coGoi = User::factory()->create(['created_at' => now()->subDay()]);
    capGoi($coGoi, 'premium_1m', 20, ['starts_at' => now()->getTimestamp() - 60, 'ends_at' => now()->getTimestamp() + 20 * 86400]);
    $nv = nhanVien('support');

    $so = BaoMoBan::tangQua(30, $this->cao);
    $s = DB::table('subscriptions')->where('user_id', $a->id)->where('note', BaoMoBan::QUA)->first();
    expect($so)->toBeGreaterThanOrEqual(1)->and($s)->not->toBeNull()
        ->and((int) $s->ends_at - (int) $s->starts_at)->toBe(30 * 86400)
        ->and(DB::table('subscriptions')->where('user_id', $coGoi->id)->where('note', BaoMoBan::QUA)->exists())->toBeFalse()
        ->and(DB::table('subscriptions')->where('user_id', $nv->id)->exists())->toBeFalse();

    // 40 ngày sau: người đã nhận không nhận lại; gói của $coGoi đã hết nên lần này họ nhận (một lần)
    $this->travel(40)->days();
    expect(BaoMoBan::tangQua(30, $this->cao))->toBe(1)
        ->and(BaoMoBan::tangQua(30, $this->cao))->toBe(0)
        ->and(DB::table('subscriptions')->where('user_id', $coGoi->id)->where('note', BaoMoBan::QUA)->count())->toBe(1)
        ->and(DB::table('subscriptions')->where('user_id', $a->id)->where('note', BaoMoBan::QUA)->count())->toBe(1)
        ->and(dongNhatKy('plans.gift'))->not->toBeEmpty();
});

it('lỗi tangQua: số ngày ngoài 1 đến 365, không phải quản trị cao nhất', function () {
    expect(fn () => BaoMoBan::tangQua(0, $this->cao))->toThrow(ValidationException::class)
        ->and(fn () => BaoMoBan::tangQua(366, $this->cao))->toThrow(ValidationException::class)
        ->and(fn () => BaoMoBan::tangQua(30, nhanVien('admin')))->toThrow(AuthorizationException::class);
});
