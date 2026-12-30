<?php

use App\Models\DataRequest;
use App\Models\User;
use App\Notifications\XoaTaiKhoanDaNhan;
use App\Support\TaiKhoan\XoaTaiKhoan;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Testing\TestResponse;

// G3 tuần 8, mục tự kiểm 6, 7, 8: xin xoá, giữ lại bằng đường dẫn trong thư, xoá hẳn sau 7 ngày.

beforeEach(function () {
    $this->seed();
    Notification::fake();
});

function xinXoa(User $u, array $gui = []): TestResponse
{
    return test()->actingAs($u)->postJson('/api/v1/toi/xoa-tai-khoan', array_merge(['email' => $u->email, 'password' => 'password'], $gui));
}

/** Đường dẫn "Giữ tài khoản" trong thư đã gửi. */
function duongGiu(User $u): string
{
    $duong = null;
    Notification::assertSentTo($u, XoaTaiKhoanDaNhan::class, function (XoaTaiKhoanDaNhan $n) use ($u, &$duong) {
        $duong = $n->toMail($u)->actionUrl;

        return true;
    });

    return (string) $duong;
}

it('sai email, thiếu hay sai mật khẩu: 422 đúng ô, không đổi gì', function (array $gui, string $o) {
    $u = User::factory()->create(['email' => 'xoa@example.com']);
    xinXoa($u, $gui)->assertStatus(422)->assertJsonValidationErrors($o);
    expect($u->refresh()->status)->toBe('active')->and(DataRequest::query()->count())->toBe(0);
    Notification::assertNothingSent();
})->with([
    'email khác' => [['email' => 'khac@example.com'], 'email'],
    'thiếu email' => [['email' => ''], 'email'],
    'thiếu mật khẩu' => [['password' => ''], 'password'],
    'sai mật khẩu' => [['password' => 'sai-roi-1'], 'password'],
]);

it('đạt: 202, chờ xoá, yêu cầu có hạn 7 ngày, push bị xoá, thư đúng tiếng có đường dẫn ký; phiên bị đăng xuất', function () {
    $this->freezeTime();
    $u = User::factory()->create(['email' => 'Xoa@Example.com', 'ui_locale' => 'en']);
    dienDuLieuHoc($u);

    $han = now()->addDays(7)->getTimestamp();
    xinXoa($u, ['email' => ' xoa@example.COM '])->assertStatus(202)->assertJsonPath('data.due_at', $han);

    $u->refresh();
    expect($u->status)->toBe(XoaTaiKhoan::CHO_XOA)
        ->and($u->deletion_requested_at)->not->toBeNull()
        ->and(DataRequest::query()->where('user_id', $u->id)->first()?->only(['kind', 'status', 'due_at']))->toBe(['kind' => 'delete', 'status' => 'pending', 'due_at' => $han])
        ->and(DB::table('push_subscriptions')->where('user_id', $u->id)->count())->toBe(0)
        ->and(DB::table('audit_logs')->where('action', 'tai_khoan.xin_xoa')->where('subject_id', $u->id)->value('actor_id'))->toBe($u->id);

    Notification::assertSentTo($u, XoaTaiKhoanDaNhan::class, function (XoaTaiKhoanDaNhan $n, array $kenh, User $nguoi, ?string $tieng) use ($u) {
        $thu = $n->toMail($u);

        return $tieng === 'en' && str_contains((string) $thu->subject, 'will delete your account')
            && str_contains((string) $thu->actionUrl, '/tai-khoan/huy-xoa/'.$u->id) && str_contains((string) $thu->actionUrl, 'signature=');
    });
    $this->assertGuest('web');
});

it('tài khoản chỉ có Google: không cần mật khẩu', function () {
    $u = User::factory()->create(['password' => null]);
    xinXoa($u, ['password' => null])->assertStatus(202);
    expect($u->refresh()->status)->toBe(XoaTaiKhoan::CHO_XOA);
});

it('khách xem thử 403, nhân viên 422', function () {
    $nv = nhanVien('admin');
    $this->actingAs($nv)->postJson('/api/v1/toi/xoa-tai-khoan', ['email' => $nv->email, 'password' => 'password'])
        ->assertStatus(422)->assertJsonPath('code', 'nhan_vien_khong_xoa');
    expect($nv->refresh()->status)->toBe('active');
});

it('khách xem thử không xin xoá được', function () {
    config(['app.xem_thu' => true]);
    $this->postJson('/api/v1/toi/xoa-tai-khoan', ['email' => 'khach-xem-thu@lernbuch.invalid'])->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
});

it('đang chờ xoá: đăng nhập bằng mật khẩu báo cho_xoa; phiên còn lại bị đăng xuất với cùng lời báo', function () {
    $u = User::factory()->create(['email' => 'cho@example.com']);
    XoaTaiKhoan::yeuCau($u);

    $this->post('/dang-nhap', ['email' => 'cho@example.com', 'password' => 'password'])->assertSessionHasErrors(['email' => __('auth.cho_xoa')]);
    $this->assertGuest();

    $this->actingAs($u->refresh())->getJson('/api/v1/toi')->assertForbidden()->assertJsonPath('code', 'tai_khoan_bi_khoa');
});

it('giữ tài khoản: GET hiện nút, POST trả về active, yêu cầu canceled; lần hai báo không còn', function () {
    $u = User::factory()->create(['email' => 'giu@example.com']);
    XoaTaiKhoan::yeuCau($u);
    $duong = duongGiu($u);

    $this->get($duong)->assertOk()->assertSee('Giữ tài khoản giu@example.com?')->assertSee('<form method="POST"', false);
    $this->post($duong)->assertOk()->assertSee('Tài khoản của bạn được giữ lại');

    expect($u->refresh()->status)->toBe('active')
        ->and($u->deletion_requested_at)->toBeNull()
        ->and(DataRequest::query()->where('user_id', $u->id)->value('status'))->toBe('canceled');

    $this->get($duong)->assertOk()->assertSee('Không còn yêu cầu xoá nào');
    $this->post($duong)->assertOk()->assertSee('Không còn yêu cầu xoá nào');

    // Đăng nhập lại như thường
    $this->post('/dang-nhap', ['email' => 'giu@example.com', 'password' => 'password'])->assertSessionHasNoErrors();
});

it('chữ ký sai, sửa mã người dùng, hết hạn: 403', function () {
    $u = User::factory()->create();
    $khac = User::factory()->create();
    XoaTaiKhoan::yeuCau($u);
    $duong = duongGiu($u);

    $this->get($duong.'x')->assertForbidden();
    $this->post(str_replace('/huy-xoa/'.$u->id, '/huy-xoa/'.$khac->id, $duong))->assertForbidden();

    $this->travel(8)->days();
    $this->get($duong)->assertForbidden();
    $this->post($duong)->assertForbidden();
    expect($u->refresh()->status)->toBe(XoaTaiKhoan::CHO_XOA);
});

it('xoá hẳn khi tới hạn: dữ liệu học của người này hết, người khác còn nguyên, sổ sách giữ lại, users ẩn danh; email đăng ký lại được', function () {
    $u = User::factory()->create(['email' => 'het@example.com']);
    $khac = User::factory()->create();
    dienDuLieuHoc($u, 'u');
    dienDuLieuHoc($khac, 'k');
    // Đức–Anh đợt 6: tiến độ đọc theo và bộ đề nói (BANG_XOA kiểm ở dưới)
    DB::table('user_speaking_progress')->insert(['user_id' => $u->id, 'kind' => 'sentence', 'item_id' => 5, 'attempts' => 1, 'updated_at' => time()]);
    XoaTaiKhoan::yeuCau($u);

    $this->artisan('app:xoa-tai-khoan')->assertSuccessful()->expectsOutputToContain('Đã xoá 0 tài khoản');
    expect(DB::table('review_logs')->where('user_id', $u->id)->count())->toBe(1);

    $this->travel(7)->days();
    $this->travel(1)->minutes();
    $this->artisan('app:xoa-tai-khoan --thu')->assertSuccessful()->expectsOutputToContain('Sẽ xoá 1 tài khoản');
    expect(DB::table('review_logs')->where('user_id', $u->id)->count())->toBe(1);

    $this->artisan('app:xoa-tai-khoan')->assertSuccessful()->expectsOutputToContain('Đã xoá 1 tài khoản');

    foreach (XoaTaiKhoan::BANG_XOA as $bang) {
        expect(DB::table($bang)->where('user_id', $u->id)->count())->toBe(0, $bang);
    }
    expect(DB::table('decks')->where('owner_type', 'user')->where('owner_id', $u->id)->count())->toBe(0)
        ->and(DB::table('ai_messages')->where('content', 'Hallo u')->count())->toBe(0)
        ->and(DB::table('deck_cards')->where('card_id', 900000 + $u->id)->count())->toBe(0);

    // Người khác còn nguyên
    foreach (['review_logs', 'card_progress', 'login_events', 'push_subscriptions', 'ai_conversations', 'user_card_notes'] as $bang) {
        expect(DB::table($bang)->where('user_id', $khac->id)->count())->toBeGreaterThan(0, $bang);
    }
    expect(DB::table('ai_messages')->where('content', 'Hallo k')->count())->toBe(1);

    // Giữ lại: đồng ý, yêu cầu dữ liệu, hỗ trợ
    expect(DB::table('consents')->where('user_id', $u->id)->count())->toBe(1)
        ->and(DB::table('support_tickets')->where('user_id', $u->id)->count())->toBe(1)
        ->and(DataRequest::query()->where('user_id', $u->id)->first()?->only(['status']))->toBe(['status' => 'done']);

    $dong = DB::table('users')->where('id', $u->id)->first();
    expect($dong->email)->toBe('da-xoa-'.$u->id.'@lernbuch.invalid')
        ->and($dong->name)->toBe('Đã xoá')
        ->and($dong->password)->toBeNull()
        ->and($dong->deleted_at)->not->toBeNull()
        ->and(DB::table('audit_logs')->where('action', 'tai_khoan.da_xoa')->where('subject_id', $u->id)->exists())->toBeTrue();

    auth()->logout();
    $this->post('/dang-ky', ['name' => 'Lại', 'email' => 'het@example.com', 'password' => 'hoc-tieng-duc-1', 'password_confirmation' => 'hoc-tieng-duc-1', 'dong_y' => '1'])
        ->assertRedirect('/app/khoa-hoc');
});

it('người đã giữ tài khoản không bị xoá khi tới hạn', function () {
    $u = User::factory()->create();
    dienDuLieuHoc($u);
    XoaTaiKhoan::yeuCau($u);
    expect(XoaTaiKhoan::huy($u))->toBeTrue();

    $this->travel(8)->days();
    $this->artisan('app:xoa-tai-khoan')->assertSuccessful()->expectsOutputToContain('Đã xoá 0 tài khoản');
    expect(DB::table('review_logs')->where('user_id', $u->id)->count())->toBe(1)->and($u->refresh()->status)->toBe('active');
});

it('lỗi giữa chừng: lùi lại cả người đó, yêu cầu về pending, lần sau thử lại được', function () {
    $u = User::factory()->create();
    dienDuLieuHoc($u);
    XoaTaiKhoan::yeuCau($u);
    $this->travel(8)->days();

    $hong = true;
    DB::listen(function ($q) use (&$hong) {
        if ($hong && str_starts_with(strtolower($q->sql), 'update `users`')) {
            throw new RuntimeException('giả lỗi');
        }
    });

    $this->artisan('app:xoa-tai-khoan')->assertFailed()->expectsOutputToContain('lỗi 1');
    expect(DB::table('review_logs')->where('user_id', $u->id)->count())->toBe(1)
        ->and(DataRequest::query()->where('user_id', $u->id)->value('status'))->toBe('pending')
        ->and($u->refresh()->status)->toBe(XoaTaiKhoan::CHO_XOA);

    $hong = false;
    $this->artisan('app:xoa-tai-khoan')->assertSuccessful()->expectsOutputToContain('Đã xoá 1 tài khoản');
    expect(DB::table('review_logs')->where('user_id', $u->id)->count())->toBe(0);
});

it('lịch có xoa-tai-khoan mỗi ngày', function () {
    $this->artisan('schedule:list')->assertSuccessful()->expectsOutputToContain('app:xoa-tai-khoan');
});

it('G5 tuần 1: xoá hẳn xoá thẻ tự viết cùng nghĩa, câu ví dụ của chúng; thẻ tự viết của người khác còn nguyên', function () {
    (new NoiDungThuSeeder)->tao();
    $u = User::factory()->create();
    $khac = User::factory()->create();
    $vietCho = function (User $nguoi, string $chu): int {
        $this->actingAs($nguoi);
        $bo = taoBo($this);

        return (int) $this->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", ['front' => $chu, 'meaning' => 'nghĩa', 'example' => $chu.' ist gut.'])->assertCreated()->json('data.id');
    };
    $theU = $vietCho($u, 'Brezel');
    $theKhac = $vietCho($khac, 'Semmel');

    XoaTaiKhoan::yeuCau($u);
    $this->travel(8)->days();
    $this->artisan('app:xoa-tai-khoan')->assertSuccessful()->expectsOutputToContain('Đã xoá 1 tài khoản');

    expect(DB::table('cards')->where('owner_user_id', $u->id)->count())->toBe(0)
        ->and(DB::table('card_translations')->where('card_id', $theU)->count())->toBe(0)
        ->and(DB::table('card_examples')->where('card_id', $theU)->count())->toBe(0)
        ->and(DB::table('cards')->find($theKhac))->not->toBeNull()
        ->and(DB::table('card_translations')->where('card_id', $theKhac)->count())->toBe(1)
        ->and(DB::table('card_examples')->where('card_id', $theKhac)->count())->toBe(1);
});

it('G5 tuần 3: xoá hẳn xoá đường dẫn nghe riêng, câu và kết quả chép của người này; của người khác và bài thư viện còn nguyên', function () {
    $thuVien = taoBaiNghe();
    $u = User::factory()->create();
    $khac = User::factory()->create();
    $taoCho = function (User $nguoi) use ($thuVien): int {
        $this->actingAs($nguoi);
        $id = (int) $this->postJson('/api/v1/nghe', ['url' => 'https://youtu.be/dQw4w9WgXcQ', 'transcript' => LOI_THOAI_MAU])->assertCreated()->json('data.id');
        foreach ([$id, $thuVien] as $bai) {
            $cau = (int) DB::table('listening_segments')->where('clip_id', $bai)->value('id');
            $this->postJson("/api/v1/nghe/{$bai}/ket-qua", ['results' => [['segment_id' => $cau, 'passed' => true, 'score' => 100]]])->assertOk();
        }

        return $id;
    };
    $cuaU = $taoCho($u);
    $cuaKhac = $taoCho($khac);

    XoaTaiKhoan::yeuCau($u);
    $this->travel(8)->days();
    $this->artisan('app:xoa-tai-khoan')->assertSuccessful()->expectsOutputToContain('Đã xoá 1 tài khoản');

    expect(DB::table('listening_clips')->where('owner_user_id', $u->id)->count())->toBe(0)
        ->and(DB::table('listening_segments')->where('clip_id', $cuaU)->count())->toBe(0)
        ->and(DB::table('listening_progress')->where('user_id', $u->id)->count())->toBe(0)
        ->and(DB::table('listening_clips')->find($cuaKhac))->not->toBeNull()
        ->and(DB::table('listening_segments')->where('clip_id', $cuaKhac)->count())->toBe(3)
        ->and(DB::table('listening_progress')->where('user_id', $khac->id)->count())->toBe(2)
        ->and(DB::table('listening_clips')->find($thuVien))->not->toBeNull()
        ->and(DB::table('listening_segments')->where('clip_id', $thuVien)->count())->toBe(3);
});

it('G5 tuần 4: xoá hẳn giữ dòng phụ đề video dùng chung, chỉ bỏ người đã bấm', function () {
    $u = User::factory()->create();
    $khac = User::factory()->create();
    $bay = time();
    DB::table('video_subtitles')->insert([
        ['video_id' => 'aaaaaaaaaaa', 'lang' => 'de', 'provider' => 'supadata', 'status' => 'none', 'created_at' => $bay, 'created_by' => $u->id],
        ['video_id' => 'bbbbbbbbbbb', 'lang' => 'de', 'provider' => 'supadata', 'status' => 'none', 'created_at' => $bay, 'created_by' => $khac->id],
    ]);

    XoaTaiKhoan::yeuCau($u);
    $this->travel(8)->days();
    $this->artisan('app:xoa-tai-khoan')->assertSuccessful();

    expect(DB::table('video_subtitles')->count())->toBe(2)
        ->and(DB::table('video_subtitles')->where('video_id', 'aaaaaaaaaaa')->value('created_by'))->toBeNull()
        ->and((int) DB::table('video_subtitles')->where('video_id', 'bbbbbbbbbbb')->value('created_by'))->toBe($khac->id);
});

it('G5 tuần 5: xoá hẳn xoá reading_progress của người đó, không đụng người khác', function () {
    $u = User::factory()->create();
    $khac = User::factory()->create();
    $bai = taoBaiDoc();
    DB::table('reading_progress')->insert([['user_id' => $u->id, 'text_id' => $bai, 'read_at' => time()], ['user_id' => $khac->id, 'text_id' => $bai, 'read_at' => time()]]);

    XoaTaiKhoan::yeuCau($u);
    $this->travel(8)->days();
    $this->artisan('app:xoa-tai-khoan')->assertSuccessful();

    expect(DB::table('reading_progress')->pluck('user_id')->all())->toBe([$khac->id]);
});

it('G5 tuần 6: xoá hẳn xoá bài viết theo đề của người đó, không đụng người khác', function () {
    $u = User::factory()->create();
    $khac = User::factory()->create();
    $de = taoDeViet();
    foreach ([$u, $khac] as $ai) {
        DB::table('writing_submissions')->insert(['user_id' => $ai->id, 'kind' => 'exam_writing', 'content' => 'x', 'task_id' => $de, 'attempt' => 1, 'created_at' => time()]);
    }

    XoaTaiKhoan::yeuCau($u);
    $this->travel(8)->days();
    $this->artisan('app:xoa-tai-khoan')->assertSuccessful();

    expect(DB::table('writing_submissions')->pluck('user_id')->all())->toBe([$khac->id]);
});

it('G5 tuần 7: xoá hẳn xoá lượt nói của người đó, không đụng người khác', function () {
    $u = User::factory()->create();
    $khac = User::factory()->create();
    $de = taoDeNoi();
    foreach ([$u, $khac] as $ai) {
        DB::table('speaking_attempts')->insert(['user_id' => $ai->id, 'task_id' => $de, 'provider' => 'azure', 'status' => 'ok', 'transcript' => 'x', 'created_at' => time()]);
    }

    XoaTaiKhoan::yeuCau($u);
    $this->travel(8)->days();
    $this->artisan('app:xoa-tai-khoan')->assertSuccessful();

    expect(DB::table('speaking_attempts')->pluck('user_id')->all())->toBe([$khac->id]);
});
