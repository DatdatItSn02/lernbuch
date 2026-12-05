<?php

use App\Models\User;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\DanhSachThu;
use App\Support\Ai\DongYAi;
use App\Support\Ai\TrangThaiAi;
use App\Support\HoTro\LienHe;
use App\Support\Nghe\BaiNghe;
use App\Support\TaiKhoan\DongY;
use App\Support\TaiKhoan\XoaTaiKhoan;
use Database\Seeders\NguoiHocThuSeeder;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

// Tài khoản người học thử cho test trình duyệt: một tài khoản chung, và tài khoản riêng cho test có chấm thẻ.

// Nội dung mẫu ghi file nghe vào ổ nghe: dùng ổ giả, không ghi vào public/
beforeEach(fn () => Storage::fake(BaiNghe::O));

it('tạo tài khoản chung, tài khoản học riêng cho mỗi cỡ màn hình và một nhân viên quản trị, đã xác minh; chạy lại không nhân đôi', function () {
    $this->seed();
    $this->seed(NguoiHocThuSeeder::class);
    $this->seed(NguoiHocThuSeeder::class);

    $emails = [NguoiHocThuSeeder::EMAIL, NguoiHocThuSeeder::EMAIL_QUAN_TRI];
    foreach (NguoiHocThuSeeder::CO_MAN_HINH as $co) {
        for ($i = 1; $i <= NguoiHocThuSeeder::SO_TAI_KHOAN_HOC; $i++) {
            $emails[] = NguoiHocThuSeeder::emailHoc($co, $i);
        }
    }

    // Một tài khoản chung, 32 tài khoản học cho mỗi cỡ màn hình, một nhân viên (chỉ nhân viên này là nhân viên)
    expect(count($emails))->toBe(66)
        ->and(User::query()->count())->toBe(66)
        ->and(User::query()->whereIn('email', $emails)->whereNotNull('email_verified_at')->count())->toBe(66)
        ->and(User::query()->where('is_staff', true)->pluck('email')->all())->toBe([NguoiHocThuSeeder::EMAIL_QUAN_TRI])
        ->and(User::query()->where('email', NguoiHocThuSeeder::EMAIL_QUAN_TRI)->firstOrFail()->hasRole('super_admin'))->toBeTrue()
        ->and(NguoiHocThuSeeder::emailHoc('dien-thoai', 3))->toBe('hoc-dien-thoai-3@lernbuch.test');
    $this->post('/dang-nhap', ['email' => 'hoc-may-tinh-2@lernbuch.test', 'password' => NguoiHocThuSeeder::MAT_KHAU]);
    $this->assertAuthenticated();
});

it('tài khoản AI (12, 13) trong danh sách thử, chạy lại thì về lúc chưa khai ngày sinh, chưa đồng ý, chưa hỏi; AI bật cho danh sách thử', function () {
    $this->seed();
    $this->seed(NguoiHocThuSeeder::class);
    $ai = User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', 12))->firstOrFail();
    $thuong = User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', 11))->firstOrFail();
    $ai->forceFill(['birth_date' => gmmktime(0, 0, 0, 1, 1, 1990)])->save();
    DongYAi::ghi($ai, true);
    dongAi($ai, 2);

    $this->seed(NguoiHocThuSeeder::class);

    $ai->refresh();
    expect($ai->birth_date)->toBeNull()
        ->and(DanhSachThu::co($ai))->toBeTrue()
        ->and(DanhSachThu::co($thuong))->toBeFalse()
        ->and(DB::table('consents')->where('user_id', $ai->id)->where('kind', 'ai_processing')->count())->toBe(0)
        ->and(DB::table('ai_requests')->where('user_id', $ai->id)->count())->toBe(0)
        ->and(CaiDatAi::tatCa()['enabled'])->toBeTrue()
        ->and(CaiDatAi::tatCa()['audience'])->toBe('testers');
});

it('tài khoản 14, 15 dùng được AI ngay; chạy lại thì mất cuộc trò chuyện, bài học AI, câu đã viết, nhật ký AI', function () {
    $this->seed();
    $this->seed(NguoiHocThuSeeder::class);
    $u = User::query()->where('email', NguoiHocThuSeeder::emailHoc('dien-thoai', 14))->firstOrFail();
    expect(TrangThaiAi::choToi($u)['state'])->toBe('ready');
    // Gói Premium cấp tay: 50 lượt AI mỗi ngày (gói free chỉ 3)
    expect(TrangThaiAi::choToi($u)['limit'])->toBe(50);

    $ma = cuocTroChuyen($u);
    DB::table('ai_messages')->insert(['conversation_id' => DB::table('ai_conversations')->where('public_id', $ma)->value('id'), 'role' => 'user', 'content' => 'Hallo', 'created_at' => 1]);
    DB::table('user_ai_lessons')->insert(['user_id' => $u->id, 'cache_hash' => str_repeat('a', 64), 'title' => 'x', 'created_at' => 1]);
    DB::table('writing_submissions')->insert(['user_id' => $u->id, 'content' => 'x', 'created_at' => 1]);
    dongAi($u, 2);

    $this->seed(NguoiHocThuSeeder::class);

    expect(TrangThaiAi::choToi($u->refresh())['state'])->toBe('ready')
        ->and(DB::table('ai_conversations')->where('user_id', $u->id)->count())->toBe(0)
        ->and(DB::table('ai_messages')->count())->toBe(0)
        ->and(DB::table('user_ai_lessons')->where('user_id', $u->id)->count())->toBe(0)
        ->and(DB::table('writing_submissions')->where('user_id', $u->id)->count())->toBe(0)
        ->and(DB::table('ai_requests')->where('user_id', $u->id)->count())->toBe(0);
});

it('tài khoản 16 chấm phát âm được ngay; 16, 17 chạy lại thì mất lượt chấm, báo lỗi, yêu cầu Liên hệ, dấu đã đọc; tài khoản khác giữ nguyên', function () {
    $this->seed();
    $this->seed(NguoiHocThuSeeder::class);
    $u16 = User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', 16))->firstOrFail();
    $u17 = User::query()->where('email', NguoiHocThuSeeder::emailHoc('dien-thoai', 17))->firstOrFail();
    $khac = User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', 3))->firstOrFail();
    expect(TrangThaiAi::choToi($u16)['state'])->toBe('ready');

    foreach ([$u16, $u17, $khac] as $u) {
        DB::table('pronunciation_attempts')->insert(['user_id' => $u->id, 'reference_text' => 'das Brot', 'provider' => 'azure', 'status' => 'ok', 'created_at' => 1]);
        DB::table('content_reports')->insert(['user_id' => $u->id, 'target_type' => 'card', 'target_id' => 1, 'reason' => 'typo', 'created_at' => 1]);
        LienHe::gui($u, ['subject' => 'Hỏi', 'category' => 'other', 'body' => 'Nội dung']);
        DB::table('user_lesson_progress')->insert(['user_id' => $u->id, 'lesson_id' => 1, 'status' => 'read', 'read_at' => 1]);
    }

    $this->seed(NguoiHocThuSeeder::class);

    foreach (['pronunciation_attempts', 'content_reports', 'support_tickets', 'user_lesson_progress'] as $bang) {
        expect(DB::table($bang)->pluck('user_id')->all())->toBe([$khac->id], $bang);
    }
    expect(DB::table('support_messages')->count())->toBe(1);
});

it('không tạo gì trên máy chủ thật, kể cả khi chạy db:seed --force', function () {
    app()->detectEnvironment(fn () => 'production');
    // --force bỏ qua câu hỏi "chắc chắn chạy trên máy chủ thật?" của db:seed: chỉ còn chặn trong seeder
    $this->artisan('db:seed', ['--class' => NguoiHocThuSeeder::class, '--force' => true])
        ->expectsOutputToContain('Bỏ qua: không tạo tài khoản thử trên máy chủ thật.')
        ->assertSuccessful();

    expect(User::query()->count())->toBe(0);
});

it('tài khoản 19 dùng giao diện tiếng Anh, chạy lại thì về tiếng Anh; tài khoản khác giữ tiếng Việt', function () {
    $this->seed();
    $this->seed(NguoiHocThuSeeder::class);
    $anh = User::query()->where('email', NguoiHocThuSeeder::emailHoc('dien-thoai', 19))->firstOrFail();
    $anh->forceFill(['ui_locale' => 'vi'])->save();

    $this->seed(NguoiHocThuSeeder::class);

    expect($anh->fresh()->ui_locale)->toBe('en')
        ->and(User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', 19))->value('ui_locale'))->toBe('en')
        ->and(User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', 18))->value('ui_locale'))->toBe('vi');
});

it('G3 tuần 5: chạy lại seeder thì tài khoản 20 về lúc chưa đổi cài đặt, chưa có tiến độ, chưa có câu sai', function () {
    $this->seed();
    $this->seed(NguoiHocThuSeeder::class);
    $u = User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', 20))->firstOrFail();
    $khac = User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', 1))->firstOrFail();
    foreach ([$u, $khac] as $x) {
        DB::table('user_settings')->insert(['user_id' => $x->id, 'new_per_session' => 10, 'daily_goal' => 20, 'prefs' => '{"review_limit":50}', 'updated_at' => 1]);
        DB::table('card_progress')->insert(['user_id' => $x->id, 'card_id' => 1, 'box' => 1, 'reps' => 1, 'lapses' => 0, 'suspended_at' => 1]);
        DB::table('user_exercise_stats')->insert(['user_id' => $x->id, 'exercise_id' => 1, 'wrong_count' => 1]);
    }

    $this->seed(NguoiHocThuSeeder::class);

    foreach (['user_settings', 'card_progress', 'user_exercise_stats'] as $bang) {
        expect(DB::table($bang)->where('user_id', $u->id)->exists())->toBeFalse()
            ->and(DB::table($bang)->where('user_id', $khac->id)->exists())->toBeTrue();
    }
});

it('G3 tuần 6: tài khoản 21 có đúng hai dòng tiến độ mẫu (Brot mức 2 đến hạn, Mehl mức 5); chạy lại không nhân đôi', function () {
    $this->seed();
    $this->seed(NguoiHocThuSeeder::class);
    $this->seed(NoiDungThuSeeder::class);
    $this->seed(NguoiHocThuSeeder::class);   // xoá tiến độ của 20, 21
    $this->seed(NoiDungThuSeeder::class);    // đã có chủ đề: không thêm nội dung, chỉ ghi lại tiến độ mẫu

    foreach (NguoiHocThuSeeder::CO_MAN_HINH as $co) {
        $u = User::query()->where('email', NguoiHocThuSeeder::emailHoc($co, 21))->firstOrFail();
        $dong = DB::table('card_progress')->join('cards', 'cards.id', '=', 'card_progress.card_id')->where('user_id', $u->id)
            ->orderBy('cards.front')->get(['cards.front', 'box', 'due_at']);
        expect($dong->pluck('box', 'front')->all())->toBe(['das Brot' => 2, 'das Mehl' => 5])
            ->and((int) $dong[0]->due_at)->toBeLessThan(time())
            ->and((int) $dong[1]->due_at)->toBeGreaterThan(time() + 29 * 86400);
    }
    expect(DB::table('topics')->where('slug', 'banh-mi-tu-vung')->count())->toBe(1)
        ->and(DB::table('card_progress')->count())->toBe(8);   // 21 và 25 của hai cỡ màn hình, mỗi tài khoản hai dòng
});

it('G3 tuần 6: tiến độ mẫu không lỗi khi chưa có chủ đề mẫu hay chưa có tài khoản thử', function () {
    $this->seed();
    NoiDungThuSeeder::tienDoMau();
    expect(DB::table('card_progress')->count())->toBe(0);

    (new NoiDungThuSeeder)->tao();
    NoiDungThuSeeder::tienDoMau();
    expect(DB::table('card_progress')->count())->toBe(0);
});

it('G3 tuần 7: chạy lại seeder thì tài khoản 22 về 400 xu, không chuỗi, không huy hiệu, không máy nhận thông báo, không cài đặt', function () {
    $this->seed();
    $this->seed(NguoiHocThuSeeder::class);
    $u = User::query()->where('email', NguoiHocThuSeeder::emailHoc('dien-thoai', 22))->firstOrFail();
    DB::table('user_stats')->where('user_id', $u->id)->update(['coins_balance' => 5, 'streak_current' => 3, 'freezes_available' => 2]);
    DB::table('user_achievements')->insert(['user_id' => $u->id, 'achievement_id' => 1, 'earned_at' => 1]);
    DB::table('push_subscriptions')->insert(['user_id' => $u->id, 'endpoint_hash' => str_repeat('a', 64), 'endpoint' => 'https://fcm.googleapis.com/x']);
    DB::table('user_settings')->insert(['user_id' => $u->id, 'new_per_session' => 10, 'daily_goal' => 50, 'reminder_time' => '20:00']);

    $this->seed(NguoiHocThuSeeder::class);

    expect(DB::table('user_stats')->where('user_id', $u->id)->first())->toMatchObject(['coins_balance' => 400, 'coins_total' => 400, 'streak_current' => 0, 'freezes_available' => 0]);
    foreach (['user_achievements', 'push_subscriptions', 'user_settings'] as $bang) {
        expect(DB::table($bang)->where('user_id', $u->id)->exists())->toBeFalse();
    }
});

it('G3 tuần 8: tài khoản 1–23 và tài khoản chung đã đồng ý điều khoản phiên bản hiện tại, 24 thì chưa; 23 chờ xoá thì chạy lại về bình thường', function () {
    $this->seed();
    $this->seed(NguoiHocThuSeeder::class);
    $tim = fn (int $so) => User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', $so))->firstOrFail();

    foreach ([1, 12, 14, 22, 23] as $so) {
        expect(DongY::daDongY($tim($so)))->toBeTrue("tài khoản {$so}");
    }
    expect(DongY::daDongY(User::query()->where('email', NguoiHocThuSeeder::EMAIL)->firstOrFail()))->toBeTrue()
        ->and(DongY::daDongY($tim(24)))->toBeFalse();

    $u = $tim(23);
    XoaTaiKhoan::yeuCau($u);
    DongY::ghi($tim(24));
    $this->seed(NguoiHocThuSeeder::class);

    $u->refresh();
    expect($u->status)->toBe('active')->and($u->deletion_requested_at)->toBeNull()
        ->and(DB::table('data_requests')->where('user_id', $u->id)->exists())->toBeFalse()
        ->and(DongY::daDongY($tim(24)))->toBeFalse()
        ->and(DB::table('consents')->where('user_id', $tim(23)->id)->where('document_version', DongY::phienBan())->count())->toBe(2);
});

it('G3 tuần 9: tài khoản 25 đã đồng ý, có hai thẻ đã học đến hạn; chạy lại thì xoá sổ tay, bài đã đọc, kết quả bài tập và ghi lại tiến độ', function () {
    $this->seed();
    $this->seed(NguoiHocThuSeeder::class);
    $this->seed(NoiDungThuSeeder::class);
    $u = User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', 25))->firstOrFail();
    expect(DongY::daDongY($u))->toBeTrue()
        ->and(DB::table('card_progress')->where('user_id', $u->id)->where('box', 1)->where('due_at', '<', time())->count())->toBe(2);

    DB::table('user_card_notes')->insert(['user_id' => $u->id, 'card_id' => DB::table('card_progress')->where('user_id', $u->id)->value('card_id'), 'is_starred' => 1]);
    DB::table('user_lesson_progress')->insert(['user_id' => $u->id, 'lesson_id' => 1, 'status' => 'read', 'read_at' => 1]);
    DB::table('card_progress')->where('user_id', $u->id)->update(['box' => 4]);
    $this->seed(NguoiHocThuSeeder::class);
    $this->seed(NoiDungThuSeeder::class);

    foreach (['user_card_notes', 'user_lesson_progress'] as $bang) {
        expect(DB::table($bang)->where('user_id', $u->id)->exists())->toBeFalse();
    }
    expect(DB::table('card_progress')->where('user_id', $u->id)->pluck('box')->unique()->all())->toBe([1]);
});

it('G5 tuần 1: chạy lại thì tài khoản 26 hết bộ thẻ, thẻ tự viết và dữ liệu học; tài khoản khác giữ bộ của mình', function () {
    $this->seed();
    $this->seed(NguoiHocThuSeeder::class);
    $this->seed(NoiDungThuSeeder::class);
    $u = User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', 26))->firstOrFail();
    $khac = User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', 25))->firstOrFail();

    $this->actingAs($u);
    $bo = taoBo($this, 'Bộ thử');
    $the = (int) $this->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", ['front' => 'Brezel', 'article' => 'die', 'meaning' => 'bánh xoắn', 'example' => 'Die Brezel ist gut.'])->json('data.id');
    DB::table('card_progress')->insert(['user_id' => $u->id, 'card_id' => $the, 'box' => 1, 'due_at' => time()]);
    $this->actingAs($khac);
    $boKhac = taoBo($this, 'Bộ người khác');

    $this->seed(NguoiHocThuSeeder::class);

    expect(DB::table('decks')->where('owner_type', 'user')->where('owner_id', $u->id)->exists())->toBeFalse()
        ->and(DB::table('cards')->where('owner_user_id', $u->id)->exists())->toBeFalse()
        ->and(DB::table('card_translations')->where('card_id', $the)->exists())->toBeFalse()
        ->and(DB::table('card_examples')->where('card_id', $the)->exists())->toBeFalse()
        ->and(DB::table('card_progress')->where('user_id', $u->id)->exists())->toBeFalse()
        ->and(DB::table('decks')->where('id', $boKhac)->exists())->toBeTrue();
});

it('G5 tuần 3: nội dung mẫu có hai bài nghe đã xuất bản (file WAV 3 giây, YouTube), chạy lại không nhân đôi; chạy lại thì tài khoản 27 hết đường dẫn riêng và kết quả chép, tài khoản khác còn', function () {
    $this->seed();
    $this->seed(NguoiHocThuSeeder::class);
    $this->seed(NoiDungThuSeeder::class);
    $this->seed(NoiDungThuSeeder::class);

    $thuVien = DB::table('listening_clips')->whereNull('owner_user_id')->orderBy('sort')->get();
    expect($thuVien->pluck('title')->all())->toBe(['Im Café', 'Am Bahnhof'])
        ->and($thuVien->pluck('status')->unique()->all())->toBe(['published'])
        ->and($thuVien->pluck('segment_count')->all())->toBe([3, 2])
        ->and($thuVien->every(fn ($b) => $b->source_id !== null && (bool) $b->timed))->toBeTrue()
        ->and($thuVien[1]->video_id)->toBe('aaaaaaaaaaa');
    Storage::disk(BaiNghe::O)->assertExists((string) $thuVien[0]->audio_path);
    $wav = Storage::disk(BaiNghe::O)->get((string) $thuVien[0]->audio_path);
    expect(substr((string) $wav, 0, 4))->toBe('RIFF')->and(strlen((string) $wav))->toBe(44 + 24000)->and((int) $thuVien[0]->audio_bytes)->toBe(24044);

    $u = User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', 27))->firstOrFail();
    $khac = User::query()->where('email', NguoiHocThuSeeder::emailHoc('may-tinh', 26))->firstOrFail();
    $cau = (int) DB::table('listening_segments')->where('clip_id', $thuVien[0]->id)->value('id');
    foreach ([$u, $khac] as $nguoi) {
        $this->actingAs($nguoi)->postJson('/api/v1/nghe', ['url' => 'https://youtu.be/dQw4w9WgXcQ', 'transcript' => LOI_THOAI_MAU])->assertCreated();
        $this->postJson("/api/v1/nghe/{$thuVien[0]->id}/ket-qua", ['results' => [['segment_id' => $cau, 'passed' => true, 'score' => 100]]])->assertOk();
    }

    $this->seed(NguoiHocThuSeeder::class);

    expect(DB::table('listening_clips')->where('owner_user_id', $u->id)->exists())->toBeFalse()
        ->and(DB::table('listening_progress')->where('user_id', $u->id)->exists())->toBeFalse()
        ->and(DB::table('listening_clips')->where('owner_user_id', $khac->id)->count())->toBe(1)
        ->and(DB::table('listening_progress')->where('user_id', $khac->id)->count())->toBe(1)
        ->and(DB::table('listening_clips')->whereNull('owner_user_id')->count())->toBe(2);
});
