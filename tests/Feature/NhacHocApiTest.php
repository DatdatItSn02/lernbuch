<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Models\UserSetting;
use App\Support\Hoc\LapLich;
use App\Support\Push\KhoaPush;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G3 tuần 7, mục tự kiểm 6, 7, 10: cài đặt nhắc học, máy nhận thông báo, câu chữ cho service worker.

beforeEach(function () {
    $this->seed();
    KhoaPush::quen();
    $this->u = User::factory()->create();
    $this->actingAs($this->u);
});

function mayThu(string $endpoint = 'https://fcm.googleapis.com/fcm/send/may-1'): array
{
    return ['endpoint' => $endpoint, 'keys' => ['p256dh' => 'BPkhoa', 'auth' => 'xac-thuc']];
}

it('mặc định tắt; lưu giờ và email, đọc lại; tắt hẳn bằng time null; không đổi cài đặt học đang có', function () {
    $d = $this->getJson('/api/v1/nhac-hoc')->assertOk()->json('data');
    expect($d)->toMatchArray(['time' => null, 'email' => false, 'devices' => 0, 'timezone' => 'Asia/Ho_Chi_Minh'])
        ->and($d['push_key'])->toBe(KhoaPush::lay()['public']);

    $this->putJson('/api/v1/nhac-hoc', ['time' => '19:30', 'email' => true])->assertOk()->assertJsonPath('data.time', '19:30')->assertJsonPath('data.email', true);
    expect(UserSetting::cua($this->u)['new_per_session'])->toBe(10)
        ->and($this->getJson('/api/v1/toi/cai-dat')->json('data'))->not->toHaveKey('reminder_time');

    $this->putJson('/api/v1/nhac-hoc', ['time' => null, 'email' => true])->assertOk()->assertJsonPath('data.time', null);
    expect(DB::table('user_settings')->where('user_id', $this->u->id)->value('reminder_time'))->toBeNull();
});

it('giờ sai dạng, phút 15, thiếu ô, email không phải boolean: 422 đúng ô', function (array $gui, string $o) {
    $this->putJson('/api/v1/nhac-hoc', $gui)->assertStatus(422)->assertJsonValidationErrors($o);
})->with([
    [['time' => '7:30', 'email' => true], 'time'],
    [['time' => '19:15', 'email' => true], 'time'],
    [['time' => '24:00', 'email' => true], 'time'],
    [['email' => true], 'time'],
    [['time' => '19:00', 'email' => 'co'], 'email'],
]);

it('máy nhận thông báo: đăng ký, đăng ký lại không nhân đôi và chuyển về người mới gọi; máy thứ 6 đẩy máy cũ nhất ra; xoá chỉ của mình', function () {
    $this->postJson('/api/v1/nhac-hoc/thiet-bi', mayThu())->assertCreated()->assertJsonPath('data.devices', 1);
    $this->postJson('/api/v1/nhac-hoc/thiet-bi', mayThu())->assertCreated()->assertJsonPath('data.devices', 1);

    $b = User::factory()->create();
    $this->actingAs($b)->postJson('/api/v1/nhac-hoc/thiet-bi', mayThu())->assertCreated();
    expect(DB::table('push_subscriptions')->count())->toBe(1)
        ->and(DB::table('push_subscriptions')->value('user_id'))->toBe($b->id);

    for ($i = 2; $i <= 6; $i++) {
        $this->travel(1)->minutes();
        $this->postJson('/api/v1/nhac-hoc/thiet-bi', mayThu("https://fcm.googleapis.com/fcm/send/may-{$i}"))->assertCreated();
    }
    expect(DB::table('push_subscriptions')->where('user_id', $b->id)->count())->toBe(5)
        ->and(DB::table('push_subscriptions')->where('endpoint', mayThu()['endpoint'])->exists())->toBeFalse();

    // Người khác xoá endpoint của b: không mất gì
    $this->actingAs($this->u)->deleteJson('/api/v1/nhac-hoc/thiet-bi', ['endpoint' => 'https://fcm.googleapis.com/fcm/send/may-2'])->assertOk();
    expect(DB::table('push_subscriptions')->count())->toBe(5);
    $this->actingAs($b)->deleteJson('/api/v1/nhac-hoc/thiet-bi', ['endpoint' => 'https://fcm.googleapis.com/fcm/send/may-2'])->assertOk()->assertJsonPath('data.devices', 4);
});

it('endpoint http, host lạ, đuôi giả, địa chỉ IP: 422 push_khong_nhan; thiếu khoá: 422 đúng ô', function () {
    foreach (['http://fcm.googleapis.com/x', 'https://evil.test/x', 'https://fcm.googleapis.com.evil.test/x', 'https://10.0.0.1/x'] as $e) {
        $this->postJson('/api/v1/nhac-hoc/thiet-bi', mayThu($e))->assertStatus(422)->assertJsonPath('code', 'push_khong_nhan');
    }
    $this->postJson('/api/v1/nhac-hoc/thiet-bi', ['endpoint' => 'https://fcm.googleapis.com/x'])->assertStatus(422)->assertJsonValidationErrors(['keys.p256dh', 'keys.auth']);
    expect(DB::table('push_subscriptions')->count())->toBe(0);
});

it('khách xem thử không bật được nhắc học, không đăng ký máy', function () {
    $this->actingAs(KhachXemThu::khach());
    $this->putJson('/api/v1/nhac-hoc', ['time' => '19:00', 'email' => true])->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    $this->postJson('/api/v1/nhac-hoc/thiet-bi', mayThu())->assertForbidden();
});

it('câu chữ cho thông báo: theo chuỗi và số thẻ đến hạn, theo tiếng của người gọi', function () {
    $m = (new NoiDungThuSeeder)->tao();
    $this->travelTo(lucHoc('2026-12-07 19:00:00'));
    $this->getJson('/api/v1/nhac-hoc/noi-dung')->assertOk()
        ->assertExactJson(['data' => ['title' => 'Lernbuch', 'body' => 'Dành vài phút cho từ mới hôm nay nhé.', 'url' => '/app/hom-nay']]);

    $homQua = lucHoc('2026-12-06 12:00:00')->getTimestamp();
    DB::table('user_stats')->insert(['user_id' => $this->u->id, 'streak_current' => 4, 'streak_longest' => 4,
        'streak_last_day' => LapLich::dauNgay($homQua, MUI_GIO_HOC)]);
    DB::table('card_progress')->insert(['user_id' => $this->u->id, 'card_id' => $m->the['das Brot'], 'box' => 2, 'due_at' => $homQua]);
    expect($this->getJson('/api/v1/nhac-hoc/noi-dung')->json('data.body'))->toBe('Học hôm nay để giữ chuỗi 4 ngày. Có 1 thẻ đang chờ ôn.');

    $this->u->forceFill(['ui_locale' => 'en'])->save();
    expect($this->getJson('/api/v1/nhac-hoc/noi-dung')->json('data.body'))->toBe('Study today to keep your 4-day streak. Cards waiting for review: 1.');
});
