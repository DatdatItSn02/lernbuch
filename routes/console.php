<?php

use App\Jobs\GhiNhip;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Nhịp mỗi phút đi qua hàng đợi: đủ nhịp nghĩa là cả lịch (schedule:run) và worker (queue:work) đang chạy.
Schedule::job(new GhiNhip)->everyMinute()->name('ghi-nhip');

// AI: xoá đoạn trích câu hỏi quá 30 ngày và cache AI đã hết hạn.
Schedule::command('app:ai-don')->dailyAt('03:17')->name('ai-don');

// Nhắc học hằng ngày (G3 tuần 7): người đã chọn giờ nhắc, qua email và thông báo trình duyệt.
Schedule::command('app:nhac-hoc')->everyTenMinutes()->withoutOverlapping(15)->name('nhac-hoc');

// Xoá hẳn tài khoản đã quá 7 ngày chờ xoá (G3 tuần 8).
Schedule::command('app:xoa-tai-khoan')->dailyAt('03:37')->name('xoa-tai-khoan');

// Sổ lỗi (G3 tuần 9): dọn dòng cũ, gửi thư tóm tắt lỗi mới mỗi sáng, 07:13 giờ Việt Nam (lịch theo UTC).
Schedule::command('app:so-loi')->dailyAt('00:13')->name('so-loi');

// Sao lưu database mỗi đêm, 02:47 giờ Việt Nam (lịch theo UTC; cổng beta): mất dữ liệu thì mất tối đa một ngày. Dùng chung chỗ với bản sao lưu lúc deploy, giữ 7 bản.
Schedule::command('app:sao-luu --ten=hang-ngay --giu=7')->dailyAt('19:47')->withoutOverlapping(60)->name('sao-luu');

// AI chép lời thoại video không có phụ đề (G5 tuần 4): mỗi lượt có thể mất vài phút nên đặt cuối lịch.
Schedule::command('app:chep-loi-thoai')->everyMinute()->withoutOverlapping(10)->name('chep-loi-thoai');

// Đơn mua gói còn chờ mà quá 24 giờ thì thành hết hạn (G4 tuần 3).
Schedule::command('app:don-het-han')->hourlyAt(23)->name('don-het-han');

// Gói hết hạn, thư báo và nhắc gia hạn trước 7 ngày, 1 ngày (G4 tuần 4).
Schedule::command('app:goi-het-han')->hourlyAt(37)->withoutOverlapping(30)->name('goi-het-han');

// Đối soát với SePay (cổng mở bán); tự thôi khi đối soát tắt hoặc chưa có token.
Schedule::command('app:doi-soat-sepay')->everyThirtyMinutes()->withoutOverlapping(25)->name('doi-soat-sepay');

// Giao diện L, đợt 3: xếp sẵn lịch ảnh mỗi ngày cho 14 ngày tới
Schedule::command('app:xep-anh-ngay')->dailyAt('16:43')->name('xep-anh-ngay');
