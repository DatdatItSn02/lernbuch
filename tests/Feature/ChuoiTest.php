<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Models\UserSetting;
use App\Support\Hoc\Chuoi;
use App\Support\Hoc\LapLich;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G3 tuần 7, mục tự kiểm 2 và 3: chuỗi ngày học không gãy vì ngày nghỉ theo lịch, ngày lỡ dùng lượt đóng băng (chỉ trừ khi cứu
// được chuỗi); mua đóng băng bằng xu. Lịch: 2026-12-07 là thứ Hai.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
    $this->the = DB::table('cards')->where('topic_id', $this->m->chuDe['t-so.v'])->orderBy('id')->pluck('id')->all();
    $this->u = User::factory()->create();
});

function ngayVn(string $ngay): int
{
    return LapLich::dauNgay(lucHoc("{$ngay} 12:00:00")->getTimestamp(), MUI_GIO_HOC);
}

/** Chuỗi đang có, học lần cuối vào $cuoi, $luot lượt đóng băng. */
function datChuoi(User $u, int $dai, string $cuoi, int $luot = 0, int $xu = 0): void
{
    DB::table('user_stats')->insert(['user_id' => $u->id, 'streak_current' => $dai, 'streak_longest' => $dai, 'streak_last_day' => ngayVn($cuoi),
        'freezes_available' => $luot, 'coins_balance' => $xu, 'coins_total' => $xu]);
    DB::table('user_daily_stats')->insert(['user_id' => $u->id, 'day_start' => ngayVn($cuoi), 'reviews' => 3]);
}

function xem(User $u, string $luc): array
{
    test()->travelTo(lucHoc($luc));

    return Chuoi::dongBo($u->refresh());
}

function chamNgay(User $u, int $the, string $luc): int
{
    test()->travelTo(lucHoc($luc));

    return (int) test()->actingAs($u)->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($the, 2, lucHoc($luc))]])->assertOk()->json('data.today.streak');
}

it('(a) lỡ một ngày học, không có lượt: đứt; học lại thì 1', function () {
    expect(chamNgay($this->u, $this->the[0], '2026-12-07 20:00:00'))->toBe(1)
        ->and(chamNgay($this->u, $this->the[1], '2026-12-08 20:00:00'))->toBe(2)
        ->and(xem($this->u, '2026-12-09 21:00:00'))->toBe(['streak' => 2, 'freezes' => 0])
        ->and(xem($this->u, '2026-12-10 08:00:00'))->toBe(['streak' => 0, 'freezes' => 0])
        ->and(chamNgay($this->u, $this->the[2], '2026-12-10 08:00:00'))->toBe(1);
});

it('(b) lỡ một ngày, có lượt: giữ chuỗi, trừ một lượt, ngày lỡ ghi đóng băng; gọi lại không trừ thêm; học tiếp thì cộng', function () {
    datChuoi($this->u, 2, '2026-12-08', luot: 2);

    expect(xem($this->u, '2026-12-10 08:00:00'))->toBe(['streak' => 2, 'freezes' => 1])
        ->and(DB::table('user_daily_stats')->where('user_id', $this->u->id)->where('day_start', ngayVn('2026-12-09'))->value('streak_frozen'))->toBe(1)
        ->and(xem($this->u, '2026-12-10 09:00:00'))->toBe(['streak' => 2, 'freezes' => 1])
        ->and(chamNgay($this->u, $this->the[0], '2026-12-10 09:00:00'))->toBe(3)
        ->and(DB::table('user_stats')->where('user_id', $this->u->id)->value('freezes_available'))->toBe(1);
});

it('(c) lịch thứ Hai đến thứ Sáu: cuối tuần không học không làm đứt, không tốn lượt; học thứ Hai thì cộng', function () {
    UserSetting::luu($this->u, ['study_days' => [1, 2, 3, 4, 5]]);
    datChuoi($this->u, 4, '2026-12-04', luot: 1);   // thứ Sáu

    expect(xem($this->u, '2026-12-07 07:00:00'))->toBe(['streak' => 4, 'freezes' => 1])
        ->and(chamNgay($this->u, $this->the[0], '2026-12-07 07:00:00'))->toBe(5);
});

it('(d) lỡ hai ngày học, chỉ có một lượt: đứt, lượt còn nguyên; (e) có hai lượt: giữ, hết lượt', function () {
    datChuoi($this->u, 6, '2026-12-08', luot: 1);
    expect(xem($this->u, '2026-12-11 08:00:00'))->toBe(['streak' => 0, 'freezes' => 1])
        ->and(DB::table('user_daily_stats')->where('user_id', $this->u->id)->where('streak_frozen', 1)->count())->toBe(0);

    $v = User::factory()->create();
    datChuoi($v, 6, '2026-12-08', luot: 2);
    expect(xem($v, '2026-12-11 08:00:00'))->toBe(['streak' => 6, 'freezes' => 0])
        ->and(DB::table('user_daily_stats')->where('user_id', $v->id)->where('streak_frozen', 1)->count())->toBe(2);
});

it('(f) học vào ngày nghỉ vẫn cộng', function () {
    UserSetting::luu($this->u, ['study_days' => [1, 2, 3, 4, 5]]);
    expect(chamNgay($this->u, $this->the[0], '2026-12-04 20:00:00'))->toBe(1)
        ->and(chamNgay($this->u, $this->the[1], '2026-12-05 20:00:00'))->toBe(2)
        ->and(chamNgay($this->u, $this->the[2], '2026-12-07 20:00:00'))->toBe(3);
});

it('(g) lượt chấm tới trễ cho ngày cũ: đếm lại qua ngày nghỉ và ngày đóng băng', function () {
    UserSetting::luu($this->u, ['study_days' => [1, 2, 3, 4, 5]]);
    chamNgay($this->u, $this->the[0], '2026-12-04 20:00:00');       // thứ Sáu
    DB::table('user_stats')->where('user_id', $this->u->id)->update(['freezes_available' => 1]);
    expect(chamNgay($this->u, $this->the[1], '2026-12-08 20:00:00'))->toBe(2);   // thứ Ba; thứ Hai lỡ, đóng băng

    // Máy offline gửi lượt của thứ Năm 03/12: Thứ Ba, (Hai đóng băng), (CN, Bảy nghỉ), Sáu, Năm = 3
    expect((int) $this->actingAs($this->u)->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($this->the[2], 2, lucHoc('2026-12-03 20:00:00'))]])
        ->assertOk()->json('data.today.streak'))->toBe(3);
});

it('(h) cùng một lúc, hai múi giờ: người ở Việt Nam đã lỡ một ngày, người ở Los Angeles chưa', function () {
    $la = User::factory()->create(['timezone' => 'America/Los_Angeles']);
    chamNgay($this->u, $this->the[0], '2026-12-07 20:00:00');
    chamNgay($la, $this->the[1], '2026-12-07 20:00:00');            // 07/12 05:00 ở Los Angeles

    // 09/12 03:00 ở Việt Nam là 08/12 12:00 ở Los Angeles
    expect(xem($this->u, '2026-12-09 03:00:00')['streak'])->toBe(0)
        ->and(xem($la, '2026-12-09 03:00:00')['streak'])->toBe(1);
});

it('(i) vắng quá 60 ngày thì đứt, kể cả khi mọi ngày học đều đã đóng băng', function () {
    UserSetting::luu($this->u, ['study_days' => [1]]);
    datChuoi($this->u, 9, '2026-12-07', luot: 2);
    for ($d = 1; $d <= 10; $d++) {
        DB::table('user_daily_stats')->insert(['user_id' => $this->u->id, 'day_start' => ngayVn('2026-12-07') + $d * 7 * 86400, 'streak_frozen' => 1]);
    }

    expect(xem($this->u, '2027-02-20 08:00:00'))->toBe(['streak' => 0, 'freezes' => 2]);
});

it('mua đóng băng: trừ 300 xu, cộng một lượt, sổ xu đúng; thiếu xu, đủ lượt thì 422; khách 403', function () {
    datChuoi($this->u, 1, '2026-12-07', xu: 700);
    $this->travelTo(lucHoc('2026-12-07 20:00:00'));
    $this->actingAs($this->u);

    $this->postJson('/api/v1/thanh-tich/dong-bang')->assertOk()->assertJsonPath('data.streak.freezes', 1)->assertJsonPath('data.coins', ['balance' => 400, 'total' => 700]);
    $this->postJson('/api/v1/thanh-tich/dong-bang')->assertOk()->assertJsonPath('data.streak.freezes', 2)->assertJsonPath('data.coins.balance', 100);
    $this->postJson('/api/v1/thanh-tich/dong-bang')->assertStatus(422)->assertJsonPath('code', 'dong_bang_day');
    expect(DB::table('coin_transactions')->where('user_id', $this->u->id)->orderBy('id')->get(['amount', 'reason', 'balance_after'])->map(fn ($r) => (array) $r)->all())
        ->toBe([['amount' => -300, 'reason' => 'streak_freeze', 'balance_after' => 400], ['amount' => -300, 'reason' => 'streak_freeze', 'balance_after' => 100]]);

    DB::table('user_stats')->where('user_id', $this->u->id)->update(['freezes_available' => 0]);
    $this->postJson('/api/v1/thanh-tich/dong-bang')->assertStatus(422)->assertJsonPath('code', 'khong_du_xu');
    expect(DB::table('user_stats')->where('user_id', $this->u->id)->value('coins_balance'))->toBe(100);

    $this->actingAs(KhachXemThu::khach())->postJson('/api/v1/thanh-tich/dong-bang')->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
});

it('mua liền hai lần chỉ với 400 xu: lần hai thiếu xu, số dư không âm', function () {
    datChuoi($this->u, 1, '2026-12-07', xu: 400);
    $this->actingAs($this->u);
    $this->postJson('/api/v1/thanh-tich/dong-bang')->assertOk();
    $this->postJson('/api/v1/thanh-tich/dong-bang')->assertStatus(422);
    expect(DB::table('user_stats')->where('user_id', $this->u->id)->value('coins_balance'))->toBe(100);
});

// Giao diện L đợt 27: lửa chuỗi ở thanh trên lấy số chuỗi và "hôm nay đã học chưa" từ /toi
it('GET /toi: streak và streak_today; chấm một thẻ thì đổi, sang ngày mới thì chưa học, lỡ ngày thì về 0; khách không có', function () {
    $toi = fn (string $luc) => collect(tap(test(), fn () => test()->travelTo(lucHoc($luc)))->actingAs($this->u->refresh())
        ->getJson('/api/v1/toi')->assertOk()->json('data'))->only(['streak', 'streak_today'])->all();

    expect($toi('2026-12-07 08:00:00'))->toBe(['streak' => 0, 'streak_today' => false]);
    chamNgay($this->u, $this->the[0], '2026-12-07 23:50:00');
    expect($toi('2026-12-07 23:55:00'))->toBe(['streak' => 1, 'streak_today' => true])
        ->and($toi('2026-12-08 00:05:00'))->toBe(['streak' => 1, 'streak_today' => false])
        ->and($toi('2026-12-09 08:00:00'))->toBe(['streak' => 0, 'streak_today' => false]);

    // Ngày giữ bằng đóng băng không tính là đã học
    datChuoi($v = User::factory()->create(), 6, '2026-12-07', luot: 1);
    test()->travelTo(lucHoc('2026-12-09 08:00:00'));
    $this->actingAs($v)->getJson('/api/v1/toi')->assertJsonPath('data.streak', 6)->assertJsonPath('data.streak_today', false);

    $khach = $this->actingAs(KhachXemThu::khach())->getJson('/api/v1/toi')->assertOk()->json('data');
    expect($khach)->not->toHaveKey('streak')->and($khach)->not->toHaveKey('streak_today');
});
