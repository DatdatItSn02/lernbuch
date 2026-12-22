<?php

use App\Support\Push\GuiPush;
use App\Support\Push\KhoaPush;
use App\Support\Push\Vapid;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

// G3 tuần 7, mục tự kiểm 8: khoá VAPID tự sinh và lưu mã hoá; gửi push rỗng có chữ ký, endpoint hết hạn thì xoá đăng ký.

beforeEach(function () {
    $this->seed();
    KhoaPush::quen();
    Cache::flush();
});

function dangKyThu(string $endpoint = 'https://fcm.googleapis.com/fcm/send/abc'): stdClass
{
    $id = DB::table('push_subscriptions')->insertGetId(['user_id' => 1, 'endpoint_hash' => hash('sha256', $endpoint), 'endpoint' => $endpoint,
        'public_key' => 'p', 'auth_token' => 'a', 'created_at' => time(), 'updated_at' => time()]);

    return DB::table('push_subscriptions')->where('id', $id)->first();
}

it('khoá: lần đầu sinh, lần sau trả đúng khoá đó; lưu mã hoá; dòng hỏng thì sinh lại', function () {
    $k = KhoaPush::lay();
    KhoaPush::quen();
    $dong = DB::table('settings')->where('name', KhoaPush::TEN)->first();

    // 40 ký tự đầu của phần thân khoá; không soi 'MII' vì ba chữ đó có thể nằm sẵn trong khoá công khai ngẫu nhiên
    $thanKhoa = substr((string) preg_replace('/-----[^-]+-----|\s+/', '', $k['pem']), 0, 40);
    expect(strlen($thanKhoa))->toBe(40);

    expect(KhoaPush::lay())->toBe($k)
        ->and($k['public'])->toBe(Vapid::congKhai($k['pem']))
        ->and((int) $dong->is_secret)->toBe(1)
        ->and((string) $dong->value)->not->toContain('PRIVATE KEY')->not->toContain($thanKhoa);

    DB::table('settings')->where('name', KhoaPush::TEN)->update(['value' => json_encode(['public' => $k['public'], 'private' => 'hỏng'])]);
    KhoaPush::quen();
    expect(KhoaPush::lay()['public'])->not->toBe($k['public'])
        ->and(DB::table('settings')->where('name', KhoaPush::TEN)->count())->toBe(1);
});

it('gửi: POST thân rỗng, TTL, Urgency, Authorization vapid có JWT xác minh được với aud đúng gốc; 201 là ok', function () {
    Http::fake(['*' => Http::response('', 201)]);
    $k = KhoaPush::lay();

    expect(GuiPush::gui(dangKyThu()))->toBe('ok');
    Http::assertSent(function (Request $r) use ($k) {
        preg_match('/^vapid t=([^,]+), k=(.+)$/', $r->header('Authorization')[0], $m);
        [$dau, $than, $ky] = explode('.', $m[1]);
        $congKhai = openssl_pkey_get_details(openssl_pkey_get_private($k['pem']))['key'];

        return $r->method() === 'POST' && $r->url() === 'https://fcm.googleapis.com/fcm/send/abc' && $r->body() === ''
            && $r->header('TTL')[0] === '43200' && $r->header('Urgency')[0] === 'normal' && $m[2] === $k['public']
            && json_decode(Vapid::giaiB64($than), true)['aud'] === 'https://fcm.googleapis.com'
            && openssl_verify($dau.'.'.$than, Vapid::rawSangDer(Vapid::giaiB64($ky)), $congKhai, OPENSSL_ALGO_SHA256) === 1;
    });
});

it('JWT dùng lại trong một giờ cho cùng dịch vụ', function () {
    Http::fake(['*' => Http::response('', 201)]);
    GuiPush::gui(dangKyThu());
    GuiPush::gui(dangKyThu('https://fcm.googleapis.com/fcm/send/xyz'));
    $ds = Http::recorded()->map(fn ($c) => $c[0]->header('Authorization')[0])->all();

    expect($ds)->toHaveCount(2)->and($ds[0])->toBe($ds[1]);
});

it('404, 410, 403: xoá đăng ký, trả het; 500, 429: trả loi, giữ đăng ký', function (int $ma, string $kq, bool $con) {
    Http::fake(['*' => Http::response('', $ma)]);
    $d = dangKyThu();

    expect(GuiPush::gui($d))->toBe($kq)
        ->and(DB::table('push_subscriptions')->where('id', $d->id)->exists())->toBe($con);
})->with([[404, 'het', false], [410, 'het', false], [403, 'het', false], [500, 'loi', true], [429, 'loi', true]]);

it('lỗi mạng: loi, giữ đăng ký; host lạ: xoá, không gửi', function () {
    Http::fake(fn () => throw new ConnectionException('mất mạng'));
    $d = dangKyThu();
    expect(GuiPush::gui($d))->toBe('loi')->and(DB::table('push_subscriptions')->where('id', $d->id)->exists())->toBeTrue();

    Http::fake();
    $la = dangKyThu('https://may-la.example.com/push');
    expect(GuiPush::gui($la))->toBe('het')->and(DB::table('push_subscriptions')->where('id', $la->id)->exists())->toBeFalse();
    Http::assertNothingSent();
});

it('host được nhận: đúng bốn dịch vụ, chỉ https, không cổng, không đuôi giả', function () {
    foreach (['https://fcm.googleapis.com/x', 'https://updates.push.services.mozilla.com/wpush/v2/a', 'https://wns2-par02p.notify.windows.com/w/?token=a',
        'https://web.push.apple.com/QG'] as $ok) {
        expect(GuiPush::hostHopLe($ok))->toBeTrue();
    }
    foreach (['http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.test/x', 'https://evilfcm.googleapis.com/x', 'https://push.apple.com/x',
        'https://127.0.0.1/x', 'https://fcm.googleapis.com:8443/x', 'https://a@fcm.googleapis.com/x', 'không phải url'] as $sai) {
        expect(GuiPush::hostHopLe($sai))->toBeFalse();
    }
});
