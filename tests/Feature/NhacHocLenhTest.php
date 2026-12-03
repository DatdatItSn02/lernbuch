<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Models\UserSetting;
use App\Notifications\KenhPush;
use App\Notifications\NhacHocHomNay;
use App\Support\Hoc\CaiDatHoc;
use App\Support\Hoc\LapLich;
use App\Support\Hoc\NhacHoc;
use App\Support\Push\KhoaPush;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Symfony\Component\Mime\Email;

// G3 tuần 7, mục tự kiểm 9 và 10: lệnh app:nhac-hoc gửi đúng giờ, mỗi ngày một lần, đúng kênh; thư theo tiếng người nhận,
// có đường dẫn tắt (chữ ký). 2026-12-07 là thứ Hai.

beforeEach(function () {
    $this->seed();
    KhoaPush::quen();
    Cache::flush();
    Notification::fake();
});

function nguoiNhac(string $gio = '20:00', bool $email = true, bool $may = false, array $doi = []): User
{
    $u = User::factory()->create($doi);
    NhacHoc::luu($u, $gio, $email);

    if ($may) {
        NhacHoc::dangKy($u, 'https://fcm.googleapis.com/fcm/send/'.$u->id, 'p', 'a', null);
    }

    return $u;
}

function chayNhac(string $luc, bool $thu = false): string
{
    test()->travelTo(lucHoc($luc));
    Artisan::call('app:nhac-hoc', $thu ? ['--thu' => true] : []);

    return Artisan::output();
}

it('đúng giờ thì nhắc một lần; chạy lại trong ngày không nhắc nữa; hôm sau lại nhắc', function () {
    $u = nguoiNhac();

    chayNhac('2026-12-07 19:50:00');
    Notification::assertNothingSent();
    chayNhac('2026-12-07 20:00:00');
    Notification::assertSentToTimes($u, NhacHocHomNay::class, 1);
    chayNhac('2026-12-07 20:10:00');
    Notification::assertSentToTimes($u, NhacHocHomNay::class, 1);
    expect(DB::table('user_settings')->where('user_id', $u->id)->value('reminded_day'))->toBe(LapLich::dauNgay(lucHoc('2026-12-07 20:00:00')->getTimestamp(), MUI_GIO_HOC));
    chayNhac('2026-12-08 20:20:00');
    Notification::assertSentToTimes($u, NhacHocHomNay::class, 2);
});

it('quá 60 phút sau giờ đã chọn thì không nhắc bù', function () {
    $u = nguoiNhac('08:00');
    chayNhac('2026-12-07 09:00:00');
    Notification::assertNotSentTo($u, NhacHocHomNay::class);
});

it('không nhắc: ngày nghỉ, đã học hôm nay, tài khoản khoá, chưa xác minh, khách, chưa chọn giờ, công tắc tắt', function () {
    $nghi = nguoiNhac();
    UserSetting::luu($nghi, ['study_days' => [2, 3, 4, 5, 6]]);   // nghỉ thứ Hai
    $daHoc = nguoiNhac();
    DB::table('user_daily_stats')->insert(['user_id' => $daHoc->id, 'day_start' => LapLich::dauNgay(lucHoc('2026-12-07 12:00:00')->getTimestamp(), MUI_GIO_HOC), 'new_cards' => 1]);
    $chiBaiTap = nguoiNhac();
    DB::table('user_daily_stats')->insert(['user_id' => $chiBaiTap->id, 'day_start' => LapLich::dauNgay(lucHoc('2026-12-07 12:00:00')->getTimestamp(), MUI_GIO_HOC), 'exercises' => 5]);
    $khoa = nguoiNhac();
    $khoa->forceFill(['status' => 'locked'])->save();
    $chuaXacMinh = nguoiNhac(doi: ['email_verified_at' => null]);
    $khach = KhachXemThu::khach();
    DB::table('user_settings')->updateOrInsert(['user_id' => $khach->id], ['reminder_time' => '20:00', 'reminder_channels' => '["email"]', 'new_per_session' => 10, 'daily_goal' => 20]);
    $tat = nguoiNhac();
    NhacHoc::luu($tat, null, true);

    chayNhac('2026-12-07 20:00:00');
    Notification::assertSentTo($chiBaiTap, NhacHocHomNay::class);   // bài tập không tính là đã học
    foreach ([$nghi, $daHoc, $khoa, $chuaXacMinh, $khach, $tat] as $u) {
        Notification::assertNotSentTo($u, NhacHocHomNay::class);
    }

    CaiDatHoc::luuNhac(false, 100, null);
    $moi = nguoiNhac('21:00');
    chayNhac('2026-12-07 21:00:00');
    Notification::assertNotSentTo($moi, NhacHocHomNay::class);
});

it('kênh theo cài đặt: chỉ email, chỉ máy, cả hai; không có kênh nào thì không gửi', function () {
    $email = nguoiNhac();
    $may = nguoiNhac(email: false, may: true);
    $caHai = nguoiNhac(may: true);
    $khong = nguoiNhac(email: false);

    chayNhac('2026-12-07 20:00:00');
    $kenh = fn (User $u) => Notification::sent($u, NhacHocHomNay::class)->first()?->via($u);
    expect($kenh($email))->toBe(['mail'])
        ->and($kenh($may))->toBe([KenhPush::class])
        ->and($kenh($caHai))->toBe(['mail', KenhPush::class]);
    Notification::assertNotSentTo($khong, NhacHocHomNay::class);
});

it('chạm trần thư mỗi ngày thì chỉ còn thông báo trên máy', function () {
    CaiDatHoc::luuNhac(true, 1, null);
    $a = nguoiNhac(may: true);
    $b = nguoiNhac(may: true);

    chayNhac('2026-12-07 20:00:00');
    $kenh = fn (User $u) => Notification::sent($u, NhacHocHomNay::class)->first()->via($u);
    expect([$kenh($a), $kenh($b)])->toBe([['mail', KenhPush::class], [KenhPush::class]]);
});

it('giờ nhắc theo múi giờ người học', function () {
    $vn = nguoiNhac();
    $la = nguoiNhac(doi: ['timezone' => 'America/Los_Angeles']);

    chayNhac('2026-12-07 20:00:00');   // 05:00 ở Los Angeles
    Notification::assertSentTo($vn, NhacHocHomNay::class);
    Notification::assertNotSentTo($la, NhacHocHomNay::class);
    chayNhac('2026-12-08 11:00:00');   // 20:00 ngày 07 ở Los Angeles
    Notification::assertSentTo($la, NhacHocHomNay::class);
});

it('--thu: in số liệu, không gửi, không ghi reminded_day; lịch có nhac-hoc', function () {
    $u = nguoiNhac(may: true);
    nguoiNhac('09:00');

    $ra = chayNhac('2026-12-07 20:05:00', thu: true);
    expect($ra)->toContain('Chạy thử: xét 2 người, tới giờ 1; sẽ gửi 1 email, 1 thông báo')
        ->and(DB::table('user_settings')->where('user_id', $u->id)->value('reminded_day'))->toBeNull();
    Notification::assertNothingSent();

    Artisan::call('schedule:list');
    expect(Artisan::output())->toMatch('/\*\/10\s+\*\s+\*\s+\*\s+\*\s+.*nhac-hoc/');
});

it('thư: tiêu đề và câu theo tiếng người nhận, nút học, đường dẫn tắt có chữ ký và List-Unsubscribe', function () {
    $u = nguoiNhac(doi: ['ui_locale' => 'en']);
    $this->travelTo(lucHoc('2026-12-07 20:00:00'));
    app()->setLocale('en');
    $thu = (new NhacHocHomNay(['email']))->toMail($u);

    expect($thu->subject)->toBe('Time for your German')
        ->and($thu->introLines[0])->toBe('Take a few minutes for new words today.')
        ->and($thu->actionText)->toBe('Study now')
        ->and($thu->actionUrl)->toBe(url('/app/hom-nay'))
        ->and(end($thu->outroLines))->toContain('/nhac-hoc/tat-email/'.$u->id.'?signature=');
    app()->setLocale('vi');
    expect((new NhacHocHomNay(['email']))->toMail($u)->subject)->toBe('Đến giờ học tiếng Đức');

    $sym = new Email;
    foreach ($thu->callbacks as $cb) {
        $cb($sym);
    }
    expect($sym->getHeaders()->get('List-Unsubscribe')->getBodyAsString())->toBe('<'.NhacHocHomNay::duongTat($u->id).'>');
});

it('trang tắt email: chữ ký đúng thì hỏi rồi tắt; chữ ký sai hay sửa mã người dùng thì 403', function () {
    $u = nguoiNhac();
    $duong = NhacHocHomNay::duongTat($u->id);

    $this->get($duong)->assertOk()->assertSee('Tắt nhắc học qua email cho '.$u->email.'?');
    $this->post($duong)->assertOk()->assertSee('Đã tắt.');
    expect(NhacHoc::cua($u)['email'])->toBeFalse();

    $this->get($duong.'x')->assertForbidden();
    $khac = nguoiNhac();
    $this->post(str_replace('/tat-email/'.$u->id, '/tat-email/'.$khac->id, $duong))->assertForbidden();
    expect(NhacHoc::cua($khac)['email'])->toBeTrue();
});

it('kênh push gửi tới mọi máy của người nhận', function () {
    Http::fake(['*' => Http::response('', 201)]);
    $u = nguoiNhac(email: false, may: true);
    NhacHoc::dangKy($u, 'https://web.push.apple.com/may-hai', 'p', 'a', null);

    (new KenhPush)->send($u, new NhacHocHomNay(['push']));
    Http::assertSentCount(2);
});
