<?php

use App\Models\User;
use App\Support\Ai\BoNoi\LoiBoNoi;
use App\Support\Nghe\PhuDe\TaiPhuDe;
use App\Support\PhatAm\BoChamAzure;
use App\Support\PhatAm\CaiDatPhatAm;
use App\Support\QuanTri\TongQuan;
use Carbon\CarbonImmutable;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

// Mục tự kiểm 1, 5 (phần Tổng quan): số liệu theo quyền, năm cảnh báo bật và tắt đúng lúc, trang không lộ khoá.

beforeEach(function () {
    $this->seed();
    $this->travelTo(CarbonImmutable::parse('2026-11-29 10:00', 'Asia/Ho_Chi_Minh'));
    $this->qt = nhanVien('super_admin');
});

/** Câu của các cảnh báo hiện có (bỏ đường dẫn). */
function chuCanhBao(User $u): array
{
    return array_column(TongQuan::canhBao($u), 'chu');
}

function coCanhBao(User $u, string $doan): bool
{
    return collect(chuCanhBao($u))->contains(fn (string $c) => str_contains($c, $doan));
}

function nguoiHocLuc(int $luc): User
{
    $u = User::factory()->create();
    DB::table('users')->where('id', $u->id)->update(['created_at' => $luc]);

    return $u;
}

it('bốn khối số liệu đúng với dữ liệu dựng sẵn; người mới sát nửa đêm giờ Việt Nam nằm đúng ngày', function () {
    $nuaDem = CarbonImmutable::parse('2026-11-29 00:00', 'Asia/Ho_Chi_Minh')->getTimestamp();
    $a = nguoiHocLuc($nuaDem);
    $b = nguoiHocLuc($nuaDem - 1);
    nguoiHocLuc($nuaDem - 7 * 86400);
    $c = nguoiHocLuc($nuaDem - 3 * 86400);

    DB::table('user_daily_stats')->insert([
        ['user_id' => $a->id, 'day_start' => $nuaDem],
        ['user_id' => $b->id, 'day_start' => CarbonImmutable::parse('2026-11-29 00:00', 'UTC')->getTimestamp()],
        ['user_id' => $c->id, 'day_start' => $nuaDem - 86400],
        ['user_id' => $c->id, 'day_start' => $nuaDem - 8 * 86400],
    ]);
    DB::table('content_reports')->insert([['target_type' => 'card', 'target_id' => 1, 'reason' => 'typo', 'status' => 'open'], ['target_type' => 'card', 'target_id' => 1, 'reason' => 'typo', 'status' => 'accepted'], ['target_type' => 'card', 'target_id' => 1, 'reason' => 'typo', 'status' => 'fixed']]);
    DB::table('support_tickets')->insert([['subject' => 'a', 'status' => 'open'], ['subject' => 'b', 'status' => 'open'], ['subject' => 'c', 'status' => 'solved']]);
    dongAi(null, 3, ['cost_micro_usd' => 1500]);
    dongAi(null, 1, ['cache_hit' => 1]);
    luotMau(nguoi: nhanVien('content_reviewer'));

    $so = TongQuan::so($this->qt);

    expect($so['nguoi_hoc']['moi_hom_nay'])->toBe(1)
        ->and($so['nguoi_hoc']['moi_7_ngay'])->toBe(3)
        ->and($so['nguoi_hoc']['hoc_theo_ngay'])->toBe(['23/11' => 0, '24/11' => 0, '25/11' => 0, '26/11' => 0, '27/11' => 0, '28/11' => 1, '29/11' => 2])
        ->and($so['ai']['luot'])->toBe(3)->and($so['ai']['chi_phi_micro'])->toBe(4500)
        ->and($so['bao_loi'])->toBe(2)->and($so['yeu_cau'])->toBe(2)
        ->and($so['noi_dung']['luot_cho'])->toBe(1);

    $this->actingAs($this->qt)->get('/admin')->assertOk()
        ->assertSee('Đăng ký mới hôm nay')->assertSee('Báo lỗi đang chờ')->assertSee('Yêu cầu đang mở')->assertSee('AI hôm nay');
});

it('người chỉ có tickets.handle chỉ thấy khối Hỗ trợ, không thấy cảnh báo của người khác', function () {
    $u = User::factory()->create();
    $u->forceFill(['is_staff' => true])->save();
    $u->givePermissionTo('tickets.handle');
    DB::table('failed_jobs')->insert(['uuid' => 'x', 'connection' => 'database', 'queue' => 'default', 'payload' => '{}', 'exception' => 'loi']);

    expect(array_keys(TongQuan::so($u)))->toBe(['yeu_cau'])->and(TongQuan::canhBao($u))->toBe([]);
    $this->actingAs($u)->get('/admin')->assertOk()->assertSee('Yêu cầu đang mở')
        ->assertDontSee('Đăng ký mới hôm nay')->assertDontSee('Báo lỗi đang chờ')->assertDontSee('Cần xử lý');
});

it('cảnh báo 1: AI báo lỗi cấu hình thì có; lượt trả lời được kế tiếp thì hết', function () {
    (new NoiDungThuSeeder)->tao();
    batAi();
    aiGia()->kich([new LoiBoNoi(LoiBoNoi::CAU_HINH)]);
    $this->actingAs(nguoiHocAi());

    giaiThich(theMau('das Brötchen'))->assertStatus(503);
    expect(coCanhBao($this->qt, 'AI báo lỗi cấu hình lúc 10:00 29/11'))->toBeTrue();

    giaiThich(theMau('das Brötchen'))->assertOk();
    expect(coCanhBao($this->qt, 'báo lỗi cấu hình'))->toBeFalse();
});

it('cảnh báo 1: Azure trả 401 thì có; lượt chấm được kế tiếp thì hết', function () {
    $mau = json_decode((string) file_get_contents(base_path('tests/chung/azure-phat-am.json')), true)['dung'];
    Http::fake(['*' => Http::sequence()->push(['x' => 1], 401)->push($mau)]);
    $bo = new BoChamAzure('khoa-gia', BoChamAzure::diaChi('westeurope', ''), 15);

    $bo->cham(wavMau(1.0), 'Ich möchte zwei Brötchen');
    expect(coCanhBao($this->qt, 'Chấm phát âm (Azure) báo lỗi cấu hình'))->toBeTrue();

    $bo->cham(wavMau(1.0), 'Ich möchte zwei Brötchen');
    expect(coCanhBao($this->qt, 'báo lỗi cấu hình'))->toBeFalse();
});

it('cảnh báo 2: AI bật, thiếu khoá, nhà cung cấp không phải AI giả (chỉ ở production)', function () {
    config(['ai.bo_noi' => 'gemini', 'ai.gemini.khoa' => '']);
    batAi();
    app()->detectEnvironment(fn () => 'production');

    expect(coCanhBao($this->qt, 'thiếu khoá của nhà cung cấp gemini'))->toBeTrue();

    config(['ai.gemini.khoa' => 'khoa-gia']);
    expect(coCanhBao($this->qt, 'thiếu khoá'))->toBeFalse();

    config(['ai.gemini.khoa' => '']);
    batAi(['enabled' => false]);
    expect(coCanhBao($this->qt, 'thiếu khoá'))->toBeFalse();
    app()->detectEnvironment(fn () => 'testing');
});

it('cảnh báo 3: lượt bị chặn hôm nay thì có, hôm qua (giờ Thái Bình Dương) thì không; 80% trần lượt có, 79% không', function () {
    batAi(['rpd_cap' => 100]);
    $dauNgay = CarbonImmutable::now('America/Los_Angeles')->startOfDay()->getTimestamp();

    dongAi(null, 1, ['status' => 'blocked', 'created_at' => $dauNgay - 1]);
    dongAi(null, 79);
    expect(coCanhBao($this->qt, 'AI hôm nay'))->toBeFalse();

    dongAi(null, 1);
    expect(coCanhBao($this->qt, 'AI hôm nay đã dùng từ 80% trần'))->toBeTrue();

    DB::table('ai_requests')->delete();
    dongAi(null, 1, ['status' => 'blocked', 'created_at' => $dauNgay]);
    expect(coCanhBao($this->qt, 'AI hôm nay đã chạm trần hệ thống'))->toBeTrue();
});

it('cảnh báo 4: Azure dùng tới ngưỡng giây của tháng thì báo đang dùng bản dự phòng', function () {
    config(['ai.azure.khoa' => 'khoa-gia', 'ai.azure.vung' => 'westeurope']);
    CaiDatPhatAm::luu(['switch_at_seconds' => 10], null);
    $u = User::factory()->create();
    $them = fn (int $ms) => DB::table('pronunciation_attempts')->insert(['user_id' => $u->id, 'reference_text' => 'a', 'provider' => 'azure', 'status' => 'ok', 'audio_ms' => $ms, 'created_at' => now()->getTimestamp()]);

    $them(9000);
    expect(coCanhBao($this->qt, 'bản dự phòng'))->toBeFalse();

    $them(1000);
    expect(coCanhBao($this->qt, 'bản dự phòng'))->toBeTrue();
});

it('cảnh báo 5: job lỗi và lượt nhập hỏng; không cảnh báo nào thì trang không có vùng alert; trang không lộ khoá', function () {
    config(['ai.gemini.khoa' => 'KHOA-GIA-gemini-987', 'ai.azure.khoa' => 'KHOA-GIA-azure-654', 'ai.openai.khoa' => 'KHOA-GIA-openai-321']);
    $this->actingAs($this->qt)->get('/admin')->assertOk()->assertDontSee('Cần xử lý')
        ->assertDontSee('KHOA-GIA-gemini-987')->assertDontSee('KHOA-GIA-azure-654')->assertDontSee('KHOA-GIA-openai-321');

    DB::table('failed_jobs')->insert(['uuid' => 'x', 'connection' => 'database', 'queue' => 'default', 'payload' => '{}', 'exception' => 'loi']);
    $luot = luotMau(nguoi: nhanVien('content_reviewer'));
    $luot->forceFill(['status' => 'failed'])->save();

    expect(coCanhBao($this->qt, 'Có 1 việc chạy nền bị lỗi.'))->toBeTrue()->and(coCanhBao($this->qt, 'lượt nhập nội dung bị hỏng'))->toBeTrue()
        ->and(coCanhBao(nhanVien('content_editor'), 'việc chạy nền'))->toBeFalse()
        ->and(coCanhBao(nhanVien('content_editor'), 'lượt nhập nội dung bị hỏng'))->toBeTrue();

    $this->actingAs($this->qt)->get('/admin')->assertOk()->assertSee('Cần xử lý')->assertSee('Mở trang xử lý')
        ->assertDontSee('KHOA-GIA-gemini-987')->assertDontSee('KHOA-GIA-azure-654');
});

it('G5 việc lẻ 0: trần chi phí tháng: dưới 80% không báo, từ 80% báo, chạm thì báo đã chạm; người không có ai.manage không thấy', function () {
    batAi(['monthly_spend_cap_usd' => 10, 'daily_spend_cap_usd' => 1000]);
    $dauThang = CarbonImmutable::now('America/Los_Angeles')->startOfMonth()->getTimestamp();

    dongAi(null, 1, ['cost_micro_usd' => 7_900_000, 'created_at' => $dauThang]);
    expect(coCanhBao($this->qt, 'trần chi phí tháng'))->toBeFalse();

    dongAi(null, 1, ['cost_micro_usd' => 100_000, 'created_at' => $dauThang]);
    expect(coCanhBao($this->qt, 'AI tháng này đã dùng từ 80% trần chi phí tháng'))->toBeTrue()
        ->and(coCanhBao($this->qt, 'AI đã chạm trần chi phí tháng'))->toBeFalse();

    dongAi(null, 1, ['cost_micro_usd' => 2_000_000, 'created_at' => $dauThang]);
    expect(coCanhBao($this->qt, 'AI đã chạm trần chi phí tháng'))->toBeTrue()
        ->and(coCanhBao($this->qt, 'đã dùng từ 80% trần chi phí tháng'))->toBeFalse()
        ->and(coCanhBao(nhanVien('support'), 'trần chi phí tháng'))->toBeFalse();
});

it('G5 tuần 4: Supadata từ chối khoá thì báo; lượt subtitle tháng từ 80% trần thì báo, dưới thì không', function () {
    expect(coCanhBao($this->qt, 'Supadata'))->toBeFalse()->and(coCanhBao($this->qt, 'Subtitle:'))->toBeFalse();

    Cache::put(TaiPhuDe::DAU_LOI_CAU_HINH, ['luc' => time(), 'nha' => 'supadata'], 600);
    expect(coCanhBao($this->qt, 'Supadata từ chối khoá'))->toBeTrue()->and(coCanhBao(nhanVien('support'), 'Supadata'))->toBeFalse();

    config(['nghe.phu_de.luot_thang' => 10]);
    $bay = time();
    DB::table('video_subtitles')->insert(array_map(fn (int $i) => ['video_id' => sprintf('v%010d', $i), 'lang' => 'de', 'provider' => 'supadata', 'status' => 'none', 'credits' => 1, 'created_at' => $bay], range(1, 7)));
    expect(coCanhBao($this->qt, 'Subtitle:'))->toBeFalse();
    DB::table('video_subtitles')->insert(['video_id' => 'v0000000008', 'lang' => 'de', 'provider' => 'supadata', 'status' => 'none', 'credits' => 1, 'created_at' => $bay]);
    expect(coCanhBao($this->qt, 'Subtitle: đã dùng 8/10 lượt tháng này.'))->toBeTrue();
});
