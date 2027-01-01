<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Ai\DongYAi;
use App\Support\Goi\Goi;
use App\Support\QuyenLoi;
use App\Support\TaiKhoan\KhachRieng;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

// Khách xem thử dùng đủ tính năng (người dùng 24/12/2026, config app.khach_day_du): tài khoản khách dùng chung học, làm đề,
// nộp bài, tạo bộ thẻ và dùng AI như người có gói cao nhất. Vẫn giữ: phần tài khoản đóng; ngày sinh và lời đồng ý AI theo
// từng trình duyệt (cookie khach_ai); lượt theo ngày có trần. phpunit.xml đặt KHACH_DAY_DU=false cho các test cũ của khách
// hạn chế, nên file này tự bật.

beforeEach(function () {
    $this->seed();
    config(['app.xem_thu' => true, 'app.khach_day_du' => true]);
    // Quyền lợi phải đến từ chính chế độ khách đủ tính năng, không nhờ công tắc "mở đủ chức năng"
    datGoiMo(false);
    // getJson, putJson... chỉ gửi cookie khi bật withCredentials (trình duyệt thật thì luôn gửi cookie cùng nguồn)
    $this->withCredentials();
});

/** Trình duyệt của khách: nhận cookie khach_ai từ câu trả lời và gửi lại ở các yêu cầu sau. */
function khachNhanCookie(TestResponse $r): TestResponse
{
    foreach ($r->headers->getCookies() as $c) {
        if ($c->getName() === KhachRieng::COOKIE) {
            test()->withUnencryptedCookie(KhachRieng::COOKIE, (string) $c->getValue());
        }
    }

    return $r;
}

function khachKhaiVaDongY(string $ngaySinh = '1990-01-01'): void
{
    khachNhanCookie(test()->putJson('/api/v1/toi/ngay-sinh', ['birth_date' => $ngaySinh])->assertOk());
    khachNhanCookie(test()->putJson('/api/v1/toi/dong-y-ai', ['granted' => true, 'version' => DongYAi::phienBan()])->assertOk());
}

it('GET toi: có shared, không có guest, có chuỗi ngày; quyền lợi như người có Premium dù công tắc mở đủ chức năng tắt', function () {
    // Không actingAs: đi qua middleware KhachXemThu như người vào web thật
    $d = $this->getJson('/api/v1/toi')->assertOk()->json('data');
    $premium = Goi::cua(tap(User::factory()->create(), fn (User $u) => capGoi($u)))['entitlements'];

    expect($d['email'])->toBe(KhachXemThu::EMAIL)->and($d['shared'] ?? null)->toBeTrue()->and($d)->not->toHaveKey('guest')
        ->and($d)->toHaveKeys(['streak', 'streak_today'])
        ->and($d['plan']['tier'])->toBe(2)
        ->and($d['plan']['entitlements'])->toBe($premium)
        ->and($d['plan']['entitlements']['exam_prep'])->toBe(QuyenLoi::KHONG_GIOI_HAN)
        ->and($d['plan']['entitlements']['ai_daily'])->toBeGreaterThan(0);
});

it('tắt khach_day_du: về khách chỉ xem (guest, không shared, bậc 1, không tạo bộ thẻ, không khai ngày sinh)', function () {
    config(['app.khach_day_du' => false]);
    $d = $this->getJson('/api/v1/toi')->assertOk()->json('data');

    expect($d['guest'] ?? null)->toBeTrue()->and($d)->not->toHaveKey('shared')->and($d)->not->toHaveKey('streak')->and($d['plan']['tier'])->toBe(1);
    $this->postJson('/api/v1/bo-cua-toi', ['name' => 'Khách'])->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    $this->putJson('/api/v1/toi/ngay-sinh', ['birth_date' => '1990-01-01'])->assertForbidden()->assertJsonPath('code', 'ai_chua_mo');
});

it('làm đề: bắt đầu, nộp Đọc và Nghe, chốt lượt; kết quả lưu cho tài khoản khách; chi tiết đề có lượt và quota', function () {
    $doc = taoBaiDoc();
    $d1 = taoCauHoiDoc($doc);
    $nghe = taoBaiNghe();
    $n1 = taoCauHoiNghe($nghe);
    $de = taoDeLuyen([['read', $doc], ['listen', $nghe]]);
    $phan = DB::table('exam_parts')->where('set_id', $de)->orderBy('sort')->pluck('id', 'skill')->map(fn ($i) => (int) $i)->all();
    $khach = KhachXemThu::khach();

    $l = $this->postJson("/api/v1/de-luyen/{$de}/bat-dau")->assertCreated()->json('data');
    $this->postJson("/api/v1/doc/{$doc}/tra-loi", ['answers' => [['question_id' => $d1, 'choice' => 'die Milch']], 'exam_attempt' => $l['id'], 'exam_part' => $phan['read']])
        ->assertOk()->assertJsonPath('data.exam.recorded', true)->assertJsonPath('data.saved', true);
    $this->postJson("/api/v1/nghe/{$nghe}/tra-loi", ['answers' => [['question_id' => $n1, 'choice' => 'einen Kaffee']], 'exam_attempt' => $l['id'], 'exam_part' => $phan['listen']])
        ->assertOk()->assertJsonPath('data.exam.recorded', true);
    $xong = $this->postJson("/api/v1/de-luyen/luot/{$l['id']}/nop")->assertOk()->json('data');

    expect([$xong['status'], $xong['percent'], $xong['passed']])->toBe(['done', 100, true])
        ->and(DB::table('exam_attempts')->where('user_id', $khach->id)->where('status', 'done')->count())->toBe(1)
        ->and((int) DB::table('reading_progress')->where('user_id', $khach->id)->where('text_id', $doc)->value('quiz_correct'))->toBe(1);

    $ct = $this->getJson("/api/v1/de-luyen/{$de}")->assertOk()->json('data');
    expect($ct['attempts'])->toHaveCount(1)->and($ct['doing'])->toBeNull()->and($ct['quota'])->not->toBeNull();
});

it('bộ thẻ riêng: khách tạo được và thấy trong danh sách', function () {
    $id = $this->postJson('/api/v1/bo-cua-toi', ['name' => 'Bộ của khách'])->assertCreated()->json('data.id');

    $ds = $this->getJson('/api/v1/bo-cua-toi')->assertOk();
    expect(array_column($ds->json('data'), 'id'))->toContain($id)->and($ds->json('meta.can_create'))->toBeTrue();
});

it('AI: chưa khai thì cần ngày sinh, rồi cần đồng ý, rồi dùng được; ngày sinh và lời đồng ý nằm ở cookie, không ghi vào tài khoản chung', function () {
    batAi();
    $khach = KhachXemThu::khach();
    expect($this->getJson('/api/v1/toi')->json('data.ai.state'))->toBe('need_birth_date');

    $r = khachNhanCookie($this->putJson('/api/v1/toi/ngay-sinh', ['birth_date' => '1990-01-01'])->assertOk());
    expect($r->json('data.ai.state'))->toBe('need_consent')->and($this->getJson('/api/v1/toi')->json('data.ai.state'))->toBe('need_consent');
    // Cookie: ngày sinh, chưa có lời đồng ý, rồi chữ ký của máy chủ
    expect((string) $r->getCookie(KhachRieng::COOKIE, false)?->getValue())->toMatch('/^'.gmmktime(0, 0, 0, 1, 1, 1990).'\|\|[0-9a-f]{32}$/');

    $r = khachNhanCookie($this->putJson('/api/v1/toi/dong-y-ai', ['granted' => true, 'version' => DongYAi::phienBan()])->assertOk());
    expect($r->json('data.ai.state'))->toBe('ready')->and($r->json('data.ai.limit'))->toBeGreaterThan(0)
        ->and($this->getJson('/api/v1/toi')->json('data.ai.state'))->toBe('ready')
        // Dòng users dùng chung không mang ngày sinh của ai; dòng consents chỉ là dấu vết
        ->and(DB::table('users')->where('id', $khach->id)->value('birth_date'))->toBeNull()
        ->and(DB::table('consents')->where('user_id', $khach->id)->where('kind', DongYAi::LOAI)->where('granted', 1)->count())->toBe(1);

    // Khai lại: 409 như tài khoản thật
    $this->putJson('/api/v1/toi/ngay-sinh', ['birth_date' => '1980-05-05'])->assertStatus(409)->assertJsonPath('code', 'ngay_sinh_da_khai');

    // Rút đồng ý: trình duyệt này về lại bước cần đồng ý
    $r = khachNhanCookie($this->putJson('/api/v1/toi/dong-y-ai', ['granted' => false, 'version' => DongYAi::phienBan()])->assertOk());
    expect($r->json('data.ai.state'))->toBe('need_consent')->and($this->getJson('/api/v1/toi')->json('data.ai.state'))->toBe('need_consent');
});

it('AI: trình duyệt khác (không có cookie) không được hưởng lời đồng ý của người trước; cookie sai khuôn coi như chưa khai', function () {
    batAi();
    khachKhaiVaDongY();
    expect($this->getJson('/api/v1/toi')->json('data.ai.state'))->toBe('ready');

    $that = (string) collect($this->unencryptedCookies)->get(KhachRieng::COOKIE);
    $tuViet = [
        '', 'abc', '631152000', '631152000|v 1', str_repeat('9', 12).'|x', '|'.DongYAi::phienBan(),
        // Tự viết "đã khai, đã đồng ý" không có chữ ký, chữ ký bịa, và cookie thật bị sửa ngày sinh
        '631152000|'.DongYAi::phienBan(),
        '631152000|'.DongYAi::phienBan().'|'.str_repeat('0', 32),
        preg_replace('/^[^|]*/', '0', $that),
    ];

    foreach ($tuViet as $sai) {
        $this->withUnencryptedCookie(KhachRieng::COOKIE, $sai);
        expect($this->getJson('/api/v1/toi')->json('data.ai.state'))->toBe('need_birth_date', "cookie: {$sai}");
    }

    // Cookie thật đặt lại thì vẫn dùng được
    $this->withUnencryptedCookie(KhachRieng::COOKIE, $that);
    expect($that)->toMatch('/^631152000\|[^|]+\|[0-9a-f]{32}$/')->and($this->getJson('/api/v1/toi')->json('data.ai.state'))->toBe('ready');
});

it('AI: khách chưa đủ tuổi bị từ chối; chưa đồng ý thì bài viết không được gửi cho AI', function () {
    batAi();
    $viet = taoDeViet();
    khachNhanCookie($this->putJson('/api/v1/toi/ngay-sinh', ['birth_date' => now()->subYears(10)->format('Y-m-d')])->assertOk()->assertJsonPath('data.ai.state', 'underage'));
    $this->postJson("/api/v1/viet/{$viet}/nop", ['text' => BAI_VIET_MAU])->assertForbidden()->assertJsonPath('code', 'ai_chua_du_tuoi');

    // Người khác (trình duyệt khác, chưa có cookie), đủ tuổi nhưng chưa đồng ý
    $this->unencryptedCookies = [];
    khachNhanCookie($this->putJson('/api/v1/toi/ngay-sinh', ['birth_date' => '1990-01-01'])->assertOk()->assertJsonPath('data.ai.state', 'need_consent'));
    $this->postJson("/api/v1/viet/{$viet}/nop", ['text' => BAI_VIET_MAU])->assertForbidden()->assertJsonPath('code', 'ai_can_dong_y');
    expect(DB::table('writing_submissions')->count())->toBe(0);
});

it('AI: đã khai và đồng ý thì AI chấm bài viết của khách, bài được lưu, lượt AI được đếm', function () {
    batAi();
    $viet = taoDeViet();
    khachKhaiVaDongY();
    $khach = KhachXemThu::khach();

    $this->postJson("/api/v1/viet/{$viet}/nop", ['text' => BAI_VIET_MAU])->assertCreated()->assertJsonPath('data.score', 16);

    expect(DB::table('writing_submissions')->where('user_id', $khach->id)->count())->toBe(1)
        ->and($this->getJson('/api/v1/toi')->json('data.ai.used'))->toBeGreaterThanOrEqual(1);
});

it('AI: khách đầu tiên hỏi một từ thì tốn một lượt của tài khoản chung; khách sau, chưa khai gì, xem bản đã lưu mà lượt chung không giảm, kể cả khi lượt chung đã hết', function () {
    (new NoiDungThuSeeder)->tao();
    batAi();
    $brot = theMau('das Brot');
    khachKhaiVaDongY();
    giaiThich($brot)->assertOk()->assertJsonPath('meta.cached', false)->assertJsonPath('meta.used', 1);

    // Người khác: trình duyệt khác, chưa khai ngày sinh, chưa đồng ý
    $this->unencryptedCookies = [];
    $khach = KhachXemThu::khach();
    dongAi($khach, 60);
    $this->getJson('/api/v1/toi')->assertJsonPath('data.ai.state', 'need_birth_date');
    expect($this->getJson("/api/v1/the/{$brot}")->assertOk()->json('data'))->toHaveKey('ai_explain')
        ->and(collect($this->getJson('/api/v1/chu-de/banh-mi-tu-vung')->assertOk()->json('data.cards'))->firstWhere('id', $brot)['ai_explained'] ?? null)->toBeTrue();
    giaiThich($brot)->assertOk()->assertJsonPath('meta.cached', true)->assertJsonPath('meta.used', 61);
    expect(aiGia()->daNhan)->toHaveCount(1)->and(DB::table('ai_requests')->where('user_id', $khach->id)->count())->toBe(61);
});

it('AI của khách qua lớp cookie của trình duyệt (yêu cầu từ app, Sanctum): cookie khach_ai đi về nguyên dạng, khai và đồng ý xong thì dùng được', function () {
    batAi();
    // Có Referer của app thì Sanctum coi là yêu cầu từ trình duyệt: lớp mã hoá cookie và phiên chạy như trên web thật.
    // Cookie khach_ai phải nằm trong danh sách không mã hoá (bootstrap/app.php), nếu không lần sau máy chủ đọc ra rỗng.
    $this->withHeaders(['Referer' => rtrim((string) config('app.url'), '/').'/app/hoi-ai']);
    khachKhaiVaDongY();

    expect((string) collect($this->unencryptedCookies)->get(KhachRieng::COOKIE))->toMatch('/^631152000\|[^|]+\|[0-9a-f]{32}$/')
        ->and($this->getJson('/api/v1/toi')->json('data.ai.state'))->toBe('ready');
});

it('AI tắt chung thì khách cũng không thấy AI', function () {
    khachKhaiVaDongY();
    expect($this->getJson('/api/v1/toi')->json('data.ai.state'))->toBe('hidden');
});

it('lượt theo ngày ghi "không giới hạn" thành trần của khách; người thật giữ nguyên; quyền lợi không theo ngày giữ nguyên', function () {
    DB::table('plan_entitlements')->whereIn('entitlement_code', array_keys(QuyenLoi::TRAN_NGAY_KHACH))
        ->whereIn('plan_id', DB::table('plans')->where('tier', '>=', 2)->pluck('id'))->update(['value' => '-1']);
    $khach = KhachXemThu::khach();
    $that = tap(User::factory()->create(), fn (User $u) => capGoi($u));

    foreach (QuyenLoi::TRAN_NGAY_KHACH as $ma => $tran) {
        expect(QuyenLoi::so($khach, $ma))->toBe($tran, $ma)->and(QuyenLoi::so($that, $ma))->toBe(QuyenLoi::KHONG_GIOI_HAN, $ma);
    }

    expect(QuyenLoi::so($khach, 'exam_prep'))->toBe(QuyenLoi::KHONG_GIOI_HAN)
        ->and($this->getJson('/api/v1/toi')->json('data.plan.entitlements.ai_daily'))->toBe(QuyenLoi::TRAN_NGAY_KHACH['ai_daily']);
});

it('phần tài khoản vẫn đóng với khách đủ tính năng', function () {
    batBan();
    $khach = KhachXemThu::khach();
    $ten = $khach->name;

    $this->getJson('/api/v1/toi/du-lieu')->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    $this->postJson('/api/v1/toi/xoa-tai-khoan', ['email' => KhachXemThu::EMAIL])->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    $this->putJson('/api/v1/toi/dong-y-dieu-khoan')->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    $this->postJson('/api/v1/don', ['plan' => 'premium_1m'])->assertForbidden()->assertJsonPath('code', 'khach_khong_mua');
    $this->putJson('/api/v1/nhac-hoc', ['time' => '19:00', 'email' => true])->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    $this->postJson('/api/v1/lien-he', ['subject' => 'Thử', 'category' => 'bug', 'body' => 'Nội dung thử.'])->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');

    // Tên và cài đặt của tài khoản chung không đổi theo một người
    $this->putJson('/api/v1/toi/ho-so', ['name' => 'Tên của một khách'])->assertOk();
    $this->putJson('/api/v1/toi/cai-dat', ['font_size' => 'lg'])->assertOk();

    expect($khach->refresh()->name)->toBe($ten)
        ->and($this->getJson('/api/v1/toi/cai-dat')->assertOk()->json('data.font_size'))->not->toBe('lg')
        ->and(DB::table('users')->where('id', $khach->id)->whereNull('deleted_at')->where('status', 'active')->exists())->toBeTrue()
        ->and(DB::table('orders')->count())->toBe(0)
        ->and(DB::table('support_tickets')->count())->toBe(0);
});
