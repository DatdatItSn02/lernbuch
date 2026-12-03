<?php

use App\Models\User;
use App\Support\Hoc\LapLich;
use App\Support\QuanTri\DoViecHoc;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

// G3 tuần 8, mục tự kiểm 11: đo việc học (người mới, mỗi ngày, quay lại D1, D7, phễu).
// Giờ "bây giờ" là thứ Tư 30/12/2026 12:00 UTC; nhóm chính đăng ký thứ Ba 08/12/2026 03:00 UTC (tuần 2026-W50).

beforeEach(function () {
    $this->seed();
    $this->travelTo(CarbonImmutable::parse('2026-12-30 12:00:00', 'UTC'));
});

function nguoiDo(string $tz = 'Asia/Ho_Chi_Minh', string $luc = '2026-12-08 03:00:00', array $doi = []): User
{
    $u = User::factory()->create(['timezone' => $tz, ...$doi]);
    $u->forceFill(['created_at' => CarbonImmutable::parse($luc, 'UTC')])->saveQuietly();

    return $u->refresh();
}

/** Một ngày học thứ $k sau ngày đăng ký (theo múi giờ của người đó). */
function ngayHocThu(User $u, int $k, array $doi = []): void
{
    $d0 = LapLich::dauNgay($u->created_at->getTimestamp(), $u->timezone);
    DB::table('user_daily_stats')->insert(['user_id' => $u->id, 'day_start' => $d0 + $k * 86400, 'reviews' => 10, 'new_cards' => 0, 'study_seconds' => 600, ...$doi]);
}

it('D1, D7 đúng ranh giới; hai múi giờ; tuần chưa đủ ngày là null; người không được đếm bị loại', function () {
    $a = nguoiDo();
    ngayHocThu($a, 1, ['goal_met' => 1]);
    ngayHocThu($a, 6);                         // ngày 6: chưa tính D7
    ngayHocThu(nguoiDo(), 7);                  // ngày 7: tính
    ngayHocThu(nguoiDo(), 13);                 // ngày 13: tính
    ngayHocThu(nguoiDo(), 14);                 // ngày 14: không tính
    ngayHocThu(nguoiDo('America/New_York'), 7); // 07/12 22:00 ở New York: d0 là ngày 07/12 theo giờ New York

    // Không đếm: nhân viên, tài khoản thử, người đã xoá, chỉ làm bài tập 0 câu
    $nv = nhanVien('admin');
    $nv->forceFill(['created_at' => CarbonImmutable::parse('2026-12-08 03:00:00', 'UTC')])->saveQuietly();
    ngayHocThu($nv->refresh(), 7);
    ngayHocThu(nguoiDo(doi: ['email' => 'hoc-may-tinh-9@lernbuch.test']), 7);
    $xoa = nguoiDo();
    ngayHocThu($xoa, 7);
    $xoa->delete();

    // Tuần này: một người vừa đăng ký, chưa xác minh email
    nguoiDo(luc: '2026-12-29 05:00:00', doi: ['email_verified_at' => null]);

    $d = DoViecHoc::tinh(now()->getTimestamp());
    $tuan = collect($d['quay_lai'])->keyBy('tuan');

    expect($tuan['2026-W50'])->toBe(['tuan' => '2026-W50', 'so_nguoi' => 5, 'd1' => 0.2, 'd7' => 0.6])
        ->and($tuan[gmdate('o-\WW', strtotime('2026-12-28 UTC'))])->toMatchArray(['so_nguoi' => 1, 'd1' => null, 'd7' => null])
        ->and($tuan['2026-W49'])->toMatchArray(['so_nguoi' => 0, 'd1' => null, 'd7' => null])
        ->and($d['quay_lai'])->toHaveCount(DoViecHoc::SO_TUAN)
        ->and($d['moi'])->toBe(['bay_ngay' => 1, 'ba_muoi_ngay' => 6])
        ->and($d['pheu'])->toBe(['dang_ky' => 6, 'xac_minh' => 5, 'hoc_1' => 5, 'hoc_2' => 1])
        ->and($d['trung_binh'])->toBe(['the_moi_ngay' => 10.0, 'phut_moi_ngay' => 10.0, 'dat_muc_tieu' => 0.167]);

    $ngay = collect($d['hang_ngay'])->keyBy('ngay');
    expect($d['hang_ngay'])->toHaveCount(DoViecHoc::SO_NGAY)
        ->and($d['hang_ngay'][0]['ngay'])->toBe('2026-12-30')
        ->and($ngay['2026-12-14']['nguoi'])->toBe(2)   // người a ngày 6 (giờ Việt Nam) và người New York ngày 7
        ->and($ngay['2026-12-15']['nguoi'])->toBe(1)
        ->and($ngay['2026-12-10']['nguoi'])->toBe(0);
});

it('D1 null khi chưa qua hết ngày hôm sau; có khi đã qua', function () {
    $u = nguoiDo(luc: '2026-12-28 20:00:00'); // 29/12 03:00 giờ Việt Nam
    $tuan = fn () => collect(DoViecHoc::tinh(now()->getTimestamp())['quay_lai'])->first();

    expect($tuan()['d1'])->toBeNull();
    ngayHocThu($u, 1);
    $this->travelTo(CarbonImmutable::parse('2026-12-30 17:00:00', 'UTC')); // 31/12 00:00 giờ Việt Nam
    expect($tuan()['d1'])->toBe(1.0)->and($tuan()['d7'])->toBeNull();
});

it('chỉ làm bài tập cũng là ngày học; dòng toàn số 0 thì không', function () {
    $u = nguoiDo();
    ngayHocThu($u, 1, ['reviews' => 0, 'exercises' => 3]);
    ngayHocThu($u, 7, ['reviews' => 0]);
    $tuan = collect(DoViecHoc::tinh(now()->getTimestamp())['quay_lai'])->keyBy('tuan')['2026-W50'];
    expect($tuan)->toMatchArray(['so_nguoi' => 1, 'd1' => 1.0, 'd7' => 0.0]);
});

it('không có ai: số 0, trung bình null', function () {
    $d = DoViecHoc::tinh(now()->getTimestamp());
    expect($d['moi'])->toBe(['bay_ngay' => 0, 'ba_muoi_ngay' => 0])
        ->and($d['trung_binh'])->toBe(['the_moi_ngay' => null, 'phut_moi_ngay' => null, 'dat_muc_tieu' => null])
        ->and(collect($d['hang_ngay'])->sum('nguoi'))->toBe(0);
});

it('lệnh in bảng và --json hợp lệ', function () {
    ngayHocThu(nguoiDo(), 7);
    $this->artisan('app:do-viec-hoc')->assertSuccessful()->expectsOutputToContain('Quay lại theo tuần đăng ký')->expectsOutputToContain('2026-W50');

    expect(Artisan::call('app:do-viec-hoc', ['--json' => true]))->toBe(0);
    $json = json_decode(trim(Artisan::output()), true, 512, JSON_THROW_ON_ERROR);
    expect($json['quay_lai'][3])->toMatchArray(['tuan' => '2026-W50', 'so_nguoi' => 1])->and($json['quay_lai'][3]['d7'])->toEqual(1);
});

it('trang quản trị: users.view mở được, thấy số; thiếu quyền 403', function () {
    ngayHocThu(nguoiDo(), 7);
    $this->actingAs(nhanVien('admin'))->get('/admin/do-viec-hoc')->assertOk()
        ->assertSee('Đo việc học')->assertSee('2026-W50')->assertSee('Quay lại theo tuần đăng ký');
    $this->actingAs(nhanVien('content_editor'))->get('/admin/do-viec-hoc')->assertForbidden();
});
