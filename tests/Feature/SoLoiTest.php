<?php

use App\Models\ErrorEvent;
use App\Models\User;
use App\Notifications\LoiMoi;
use App\Support\Loi\SoLoi;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Route;
use Illuminate\Validation\ValidationException;

// G3 tuần 9, mục tự kiểm 2, 3, 5: Sổ lỗi thay Sentry (lỗi máy chủ, lệnh, app; thư tóm tắt mỗi sáng).

beforeEach(function () {
    $this->seed();
    config(['loi.ghi' => true]);
    SoLoi::quenChoTest();

    Route::middleware('web')->get('/api/thu-loi/{so}', function (string $so) {
        throw new RuntimeException('Hỏng ở bước '.$so.' của an@example.com');
    })->name('thu.loi');
    Route::middleware('web')->get('/api/thu-loi-bi-mat', function () {
        $ham = function (string $matKhau): never {
            throw new LogicException('hỏng khi kiểm');
        };
        $ham('mat-khau-bi-mat-123');
    });
    Route::middleware('web')->get('/api/thu-loi-kiem', fn () => throw ValidationException::withMessages(['x' => 'sai']));
});

it('lỗi máy chủ: một dòng đúng nguồn, lớp, vị trí, bối cảnh; lần hai đếm thêm; email bị che', function () {
    $u = User::factory()->create();
    $this->actingAs($u)->getJson('/api/thu-loi/1?bi=mat')->assertStatus(500);

    $l = ErrorEvent::query()->sole();
    expect($l->source)->toBe('server')
        ->and($l->class)->toBe(RuntimeException::class)
        ->and($l->location)->toStartWith('tests/Feature/SoLoiTest.php:')
        ->and($l->message)->toBe('Hỏng ở bước 1 của [email]')
        ->and($l->context)->toMatchArray(['method' => 'GET', 'path' => '/api/thu-loi/1', 'route' => 'thu.loi', 'user_id' => $u->id])
        ->and(json_encode($l->context))->not->toContain('bi=mat')
        ->and($l->count)->toBe(1)
        ->and($l->build)->not->toBeNull();

    $this->travel(5)->minutes();
    $this->getJson('/api/thu-loi/2')->assertStatus(500);
    $l->refresh();
    expect(ErrorEvent::query()->count())->toBe(1)->and($l->count)->toBe(2)->and($l->message)->toBe('Hỏng ở bước 2 của [email]')
        ->and($l->last_seen_at)->toBeGreaterThan($l->first_seen_at);
});

it('ngăn xếp không có đối số của hàm', function () {
    $this->getJson('/api/thu-loi-bi-mat')->assertStatus(500);
    $l = ErrorEvent::query()->sole();
    expect($l->stack)->toContain('SoLoiTest.php')->not->toContain('mat-khau-bi-mat-123')
        ->and(json_encode($l->toArray()))->not->toContain('mat-khau-bi-mat-123');
});

it('lỗi đã xử lý mà gặp lại thì mở lại và báo lại', function () {
    $this->getJson('/api/thu-loi/1')->assertStatus(500);
    ErrorEvent::query()->update(['resolved_at' => time(), 'resolved_by' => 1, 'notified_at' => time()]);
    $this->getJson('/api/thu-loi/1')->assertStatus(500);
    $l = ErrorEvent::query()->sole();
    expect($l->resolved_at)->toBeNull()->and($l->resolved_by)->toBeNull()->and($l->notified_at)->toBeNull()->and($l->count)->toBe(2);
});

it('404, validation, chưa đăng nhập, 429 không vào sổ', function () {
    $this->getJson('/api/v1/khong-co')->assertNotFound();
    $this->getJson('/api/thu-loi-kiem')->assertStatus(422);
    config(['app.xem_thu' => false]);
    $this->getJson('/api/v1/toi')->assertUnauthorized();
    expect(ErrorEvent::query()->count())->toBe(0);
});

it('lỗi ngoài request (lệnh, lịch) là nguồn command', function () {
    report(new RuntimeException('lệnh hỏng'));
    expect(ErrorEvent::query()->sole()->only(['source', 'message']))->toBe(['source' => 'command', 'message' => 'lệnh hỏng']);
});

it('công tắc tắt thì không ghi; quá trần mỗi phút thì không ghi thêm', function () {
    config(['loi.ghi' => false]);
    $this->getJson('/api/thu-loi/1')->assertStatus(500);
    expect(ErrorEvent::query()->count())->toBe(0);

    config(['loi.ghi' => true, 'loi.moi_phut' => 2]);
    foreach (['a', 'b', 'c'] as $chu) {
        report(new RuntimeException($chu));
        report(new LogicException($chu));
    }
    expect(ErrorEvent::query()->count())->toBe(2)->and((int) ErrorEvent::query()->sum('count'))->toBe(2);
});

it('ghi sổ hỏng thì request vẫn trả 500 dạng JSON như cũ', function () {
    DB::listen(function ($q) {
        if (str_contains($q->sql, 'error_events')) {
            throw new RuntimeException('sổ hỏng');
        }
    });
    $this->getJson('/api/thu-loi/1')->assertStatus(500)->assertJsonStructure(['message']);
});

it('app báo lỗi: hợp lệ thì ghi dòng client; lỗi chỉ khác số gộp một dòng', function () {
    $u = User::factory()->create();
    $this->actingAs($u)->withHeader('User-Agent', 'Thu/1.0')
        ->postJson('/api/v1/loi-may', ['kind' => 'error', 'message' => 'Cannot read 12 of undefined', 'stack' => 'at f (app.js:1)', 'path' => '/app/tu/12'])
        ->assertNoContent();
    $this->postJson('/api/v1/loi-may', ['kind' => 'error', 'message' => 'Cannot read 345 of undefined', 'path' => '/app/tu/99'])->assertNoContent();

    $l = ErrorEvent::query()->sole();
    expect($l->source)->toBe('client')->and($l->class)->toBe('error')->and($l->count)->toBe(2)
        ->and($l->context)->toMatchArray(['ua' => 'Thu/1.0', 'user_id' => $u->id])
        ->and($l->build)->not->toBeNull();
});

it('app báo lỗi sai dạng: 422', function (array $gui) {
    $this->actingAs(User::factory()->create())
        ->postJson('/api/v1/loi-may', array_merge(['kind' => 'error', 'message' => 'x', 'path' => '/app'], $gui))->assertStatus(422);
    expect(ErrorEvent::query()->count())->toBe(0);
})->with([
    'kind lạ' => [['kind' => 'lạ']],
    'thiếu message' => [['message' => '']],
    'message dài' => [['message' => str_repeat('a', 1001)]],
    'path ngoài app' => [['path' => '/admin']],
    'path có truy vấn' => [['path' => '/app/tu?x=1']],
]);

it('app báo lỗi: khách xem thử gửi được, chưa đăng nhập 401, lần 11 trong phút 429', function () {
    config(['app.xem_thu' => true]);
    $this->postJson('/api/v1/loi-may', ['kind' => 'react', 'message' => 'm'])->assertNoContent();
    expect(ErrorEvent::query()->value('source'))->toBe('client');

    config(['app.xem_thu' => false]);
    $this->app['auth']->forgetGuards();
    $this->postJson('/api/v1/loi-may', ['kind' => 'react', 'message' => 'm'])->assertUnauthorized();

    $u = User::factory()->create();
    for ($i = 0; $i < 10; $i++) {
        $this->actingAs($u)->postJson('/api/v1/loi-may', ['kind' => 'promise', 'message' => 'p'.$i])->assertNoContent();
    }
    $this->actingAs($u)->postJson('/api/v1/loi-may', ['kind' => 'promise', 'message' => 'p'])->assertStatus(429);
});

it('app:so-loi: thư tới nhân viên có quyền, đặt notified_at, chạy lại không gửi; xoá dòng quá 90 ngày; --thu không đổi gì', function () {
    Notification::fake();
    $admin = nhanVien('super_admin');
    $thieuQuyen = nhanVien('admin');
    $khoa = nhanVien('super_admin');
    $khoa->forceFill(['status' => 'suspended'])->save();
    $hocVien = User::factory()->create();

    report(new RuntimeException('mới 1'));
    report(new LogicException('mới 2'));
    $cu = ErrorEvent::query()->create(['fingerprint' => str_repeat('c', 40), 'source' => 'server', 'message' => 'cũ', 'count' => 1,
        'first_seen_at' => now()->subDays(100)->getTimestamp(), 'last_seen_at' => now()->subDays(91)->getTimestamp(), 'resolved_at' => time()]);

    $this->artisan('app:so-loi --thu')->assertSuccessful()->expectsOutputToContain('Sẽ xoá 1 lỗi cũ, sẽ báo 2 lỗi mới');
    Notification::assertNothingSent();
    expect(ErrorEvent::query()->count())->toBe(3);

    $this->artisan('app:so-loi')->assertSuccessful();
    Notification::assertSentTo($admin, LoiMoi::class, function (LoiMoi $n) use ($admin) {
        $thu = $n->toMail($admin);

        return $n->loi->count() === 2 && str_contains((string) $thu->subject, '2') && str_contains((string) $thu->actionUrl, '/admin/so-loi');
    });
    Notification::assertNotSentTo([$thieuQuyen, $khoa, $hocVien], LoiMoi::class);
    expect(ErrorEvent::query()->whereKey($cu->id)->exists())->toBeFalse()
        ->and(ErrorEvent::query()->whereNull('notified_at')->count())->toBe(0);

    Notification::fake();
    $this->artisan('app:so-loi')->assertSuccessful();
    Notification::assertNothingSent();
});

it('thư chỉ liệt kê 10 lỗi nhiều lần nhất', function () {
    $ds = collect(range(1, 12))->map(fn (int $i) => new ErrorEvent(['source' => 'client', 'message' => 'lỗi số '.$i, 'count' => $i, 'location' => '/app']));
    $thu = (new LoiMoi($ds))->toMail(nhanVien('admin'));
    $chu = implode("\n", $thu->introLines);
    expect($chu)->toContain('lỗi số 12')->toContain('lỗi số 3')->not->toContain('lỗi số 2 ')->and(count($thu->introLines))->toBe(11);
});

it('lịch có so-loi', function () {
    $this->artisan('schedule:list')->assertSuccessful()->expectsOutputToContain('app:so-loi');
});

it('app:so-loi --thu in lỗi đang mở theo nguồn, lớp, vị trí; không in thông điệp; lỗi đã xử lý không tính', function () {
    foreach ([1, 2] as $lan) {
        report(new RuntimeException('Hỏng của an@example.com'));
    }
    ErrorEvent::query()->create(['fingerprint' => str_repeat('d', 40), 'source' => 'client', 'class' => 'react', 'location' => 'app.js:1',
        'message' => 'bí mật trong thông điệp', 'count' => 4, 'first_seen_at' => time(), 'last_seen_at' => time()]);
    ErrorEvent::query()->create(['fingerprint' => str_repeat('e', 40), 'source' => 'server', 'class' => 'DaXuLyException', 'message' => 'x',
        'count' => 9, 'first_seen_at' => time(), 'last_seen_at' => time(), 'resolved_at' => time()]);

    $this->artisan('app:so-loi --thu')->assertSuccessful()
        ->expectsOutputToContain('Lỗi đang mở: 2 dòng, 6 lần.')
        ->expectsOutputToContain('client | react | app.js:1 | 4 lần')
        ->expectsOutputToContain('command | RuntimeException | tests/Feature/SoLoiTest.php:')
        ->doesntExpectOutputToContain('bí mật')
        ->doesntExpectOutputToContain('DaXuLyException');
});
