<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Notifications\GoiDaHetHan;
use App\Notifications\GoiSapHetHan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

// G4 tuần 4 (docs/viec-g4-tuan-4.md 1.8, mục tự kiểm 7): gói hết hạn, thư báo, nhắc gia hạn.

beforeEach(function () {
    $this->seed();
    datGoiMo(false);
    Notification::fake();
});

function chayHetHan(): void
{
    test()->artisan('app:goi-het-han')->assertSuccessful();
}

it('đúng giây ends_at thì GET toi về bậc 1 khi chưa chạy lệnh; lệnh đổi sang expired và gửi một thư báo', function () {
    $u = User::factory()->create();
    $id = capGoi($u, 'premium_1m', 1);
    $this->travel(86400 + 1)->seconds();

    $this->actingAs($u)->getJson('/api/v1/toi')->assertJsonPath('data.plan.tier', 1);
    chayHetHan();
    expect(DB::table('subscriptions')->where('id', $id)->value('status'))->toBe('expired');
    Notification::assertSentToTimes($u, GoiDaHetHan::class, 1);

    chayHetHan();
    Notification::assertSentToTimes($u, GoiDaHetHan::class, 1);
});

it('người còn dòng khác đang chạy thì không nhận thư hết hạn', function () {
    $u = User::factory()->create();
    capGoi($u, 'premium_1m', 1);
    capGoi($u, 'premium_12m', 60);
    $this->travel(2)->days();
    chayHetHan();
    Notification::assertNotSentTo($u, GoiDaHetHan::class);
});

it('nhắc: còn 8 ngày không gửi; 7 ngày gửi một lần; 1 ngày gửi lần hai; mua thêm thì nhắc theo dòng mới', function () {
    $u = User::factory()->create();
    $id = capGoi($u, 'premium_1m', 8);

    chayHetHan();
    Notification::assertNotSentTo($u, GoiSapHetHan::class);

    $this->travel(1)->days();
    $this->travel(60)->seconds();
    chayHetHan();
    chayHetHan();
    Notification::assertSentToTimes($u, GoiSapHetHan::class, 1);
    Notification::assertSentTo($u, GoiSapHetHan::class, fn (GoiSapHetHan $n) => $n->soNgay === 7);
    expect(DB::table('subscriptions')->where('id', $id)->value('reminded_stage'))->toBe(1);

    $this->travel(6)->days();
    chayHetHan();
    Notification::assertSentToTimes($u, GoiSapHetHan::class, 2);

    $v = User::factory()->create();
    capGoi($v, 'premium_1m', 5, ['reminded_stage' => 1]);
    capGoi($v, 'premium_1m', 40);
    chayHetHan();
    Notification::assertNotSentTo($v, GoiSapHetHan::class);
});

it('trọn đời, khách xem thử, nhân viên không nhắc; dùng thử chỉ nhận thư 1 ngày', function () {
    $tronDoi = User::factory()->create();
    capGoi($tronDoi, 'lifetime', null);
    capGoi($tronDoi, 'premium_1m', 3);
    capGoi(KhachXemThu::khach(), 'premium_1m', 3);
    $nv = nhanVien('support');
    DB::table('subscriptions')->insert(['user_id' => $nv->id, 'plan_id' => 2, 'status' => 'active', 'source' => 'admin', 'starts_at' => time() - 60, 'ends_at' => time() + 3 * 86400]);
    $thu = User::factory()->create();
    capGoi($thu, 'premium_1m', 5, ['status' => 'trialing', 'source' => 'trial', 'reminded_stage' => 1]);

    chayHetHan();
    Notification::assertNothingSent();

    $this->travel(4)->days();
    chayHetHan();
    Notification::assertSentToTimes($thu, GoiSapHetHan::class, 1);
    Notification::assertSentTo($thu, GoiSapHetHan::class, fn (GoiSapHetHan $n) => $n->soNgay === 1);
    Notification::assertNotSentTo($tronDoi, GoiSapHetHan::class);
});

it('--thu không gửi, không ghi; lệnh có trong lịch', function () {
    $u = User::factory()->create();
    $id = capGoi($u, 'premium_1m', 3);
    $this->artisan('app:goi-het-han --thu')->expectsOutputToContain('nhắc 7 ngày 1')->assertSuccessful();
    Notification::assertNothingSent();
    expect(DB::table('subscriptions')->where('id', $id)->value('reminded_stage'))->toBe(0);
    $this->artisan('schedule:list')->assertSuccessful()->expectsOutputToContain('app:goi-het-han');
});

it('thư nhắc và thư hết hạn đúng chữ hai tiếng', function () {
    $u = User::factory()->create(['timezone' => 'Asia/Ho_Chi_Minh']);
    app()->setLocale('vi');
    $m = (new GoiSapHetHan('Premium 1 tháng', 1799466000, 1))->toMail($u);
    expect($m->subject)->toBe('Gói Premium 1 tháng của bạn hết hạn ngày mai')->and((string) $m->introLines[0])->toContain('Gói của bạn dùng đến ');
    expect((new GoiDaHetHan('Premium 1 tháng'))->toMail($u)->subject)->toBe('Gói Premium 1 tháng của bạn đã hết hạn');

    app()->setLocale('en');
    expect((new GoiSapHetHan('Premium', 1799466000, 7))->toMail($u)->subject)->toBe('Your Premium plan ends in 7 days')
        ->and((new GoiDaHetHan('Premium'))->toMail($u)->subject)->toBe('Your Premium plan has ended');
    app()->setLocale('vi');
});

// Giao diện L, đợt 17c: ba thư về gói dùng khung chung (resources/views/thu/goi.blade.php): một h1, một ô, một nút.
it('thư về gói: h1, ô sự việc, nút đúng; bản chữ thường có link', function () {
    $u = User::factory()->create(['ui_locale' => 'vi']);
    app()->setLocale('vi');
    $sap = (new GoiSapHetHan('Premium 1 tháng', 1799466000, 7))->toMail($u);
    $html = (string) $sap->render();
    expect($html)->toContain('Premium còn 7 ngày')->toContain('Gói của bạn dùng đến ')->toContain('>Gia hạn</a>')->toContain('href="'.url('/app/goi').'"')
        ->and(substr_count($html, '<h1'))->toBe(1)
        ->and(view('thu.goi-text', $sap->viewData)->render())->toContain('Gia hạn: '.url('/app/goi'));
    expect((string) (new GoiSapHetHan('Premium 1 tháng', 1799466000, 1))->toMail($u)->render())->toContain('Premium hết hạn ngày mai');

    $het = (string) (new GoiDaHetHan('Premium 1 tháng'))->toMail($u)->render();
    expect($het)->toContain('Premium đã hết hạn')->toContain('>Mua lại Premium</a>')->toContain('bài đã học vẫn được giữ nguyên');

    app()->setLocale('en');
    expect((string) (new GoiDaHetHan('Premium'))->toMail($u)->render())->toContain('Buy Premium again')->toContain('Premium has ended');
    app()->setLocale('vi');
});

it('lỗi: thư về gói không có nút thừa hay chữ người bán', function () {
    batBan('off', ['seller_tax_id' => '0101234567']);
    $u = User::factory()->create(['ui_locale' => 'vi']);
    $html = (string) (new GoiDaHetHan('Premium 1 tháng'))->toMail($u)->render();
    expect(substr_count($html, '<a '))->toBe(1)->and($html)->not->toContain('Nguyễn Văn Thử');
});
