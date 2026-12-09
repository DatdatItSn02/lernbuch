<?php

use App\Models\Order;
use App\Models\User;
use App\Support\ThanhToan\DoanhThu;
use App\Support\ThanhToan\HoanTien;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

// G4 tuần 4 (docs/viec-g4-tuan-4.md 1.9, mục tự kiểm 9): báo cáo doanh thu, CSV.

beforeEach(function () {
    $this->seed();
    batBan();
    Notification::fake();
});

it('số của tháng đúng; ranh giới tháng theo giờ Việt Nam; đơn tháng trước không tính', function () {
    // 2027-01-31 23:30 giờ Việt Nam là 16:30 UTC: vẫn thuộc tháng 1
    $this->travelTo(CarbonImmutable::parse('2027-01-31 23:30:00', 'Asia/Ho_Chi_Minh'));
    $a = donDaTraQuaWebhook(User::factory()->create(['email' => '=hack@x.vn']));
    $this->travelTo(CarbonImmutable::parse('2027-02-01 00:30:00', 'Asia/Ho_Chi_Minh'));
    $b = donDaTraQuaWebhook(User::factory()->create());
    $c = donDaTraQuaWebhook(User::factory()->create(), ['tien' => 100000]);
    HoanTien::ghi($c, 30000, 'Bù', false, nhanVien('accountant')->id);
    goiSePay(thanSePay(9001, 5000, 'khong ma'))->assertOk();

    $t2 = DoanhThu::thang('2027-02');
    expect([$t2['so_don'], $t2['tien_vao'], $t2['tien_hoan'], $t2['thuan'], $t2['chua_khop'], $t2['tien_chua_khop']])->toBe([2, 199000, 30000, 169000, 1, 5000])
        ->and($t2['theo_goi'])->toBe([['goi' => 'Premium 1 tháng', 'so_don' => 2, 'tien' => 198000]]);
    expect(DoanhThu::thang('2027-01')['so_don'])->toBe(1);

    $csv = DoanhThu::csv('2027-01');
    expect(str_starts_with($csv, "\u{FEFF}ma_don,ngay_tra,email,"))->toBeTrue()
        ->and(substr_count($csv, "\r\n"))->toBe(2)
        ->and($csv)->toContain($a->code.',2027-01-31 23:30,\'=hack@x.vn,Premium 1 tháng,99000,0,99000,99000,0,,');
    expect(substr_count(DoanhThu::csv('2027-02'), "\r\n"))->toBe(3)->and(DoanhThu::tenFile('2027-02'))->toBe('doanh-thu-2027-02.csv');
    unset($b);
});

it('tháng sai khuôn dùng tháng này', function () {
    $this->travelTo(CarbonImmutable::parse('2027-03-15 12:00:00', 'Asia/Ho_Chi_Minh'));
    expect(DoanhThu::thang('2027-13')['thang'])->toBe('2027-03')->and(DoanhThu::thangHopLe(null))->toBe('2027-03');
});
