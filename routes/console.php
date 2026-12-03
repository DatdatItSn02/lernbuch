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

// Sổ lỗi (G3 tuần 9): dọn dòng cũ, gửi thư tóm tắt lỗi mới mỗi sáng.
Schedule::command('app:so-loi')->dailyAt('07:13')->name('so-loi');
