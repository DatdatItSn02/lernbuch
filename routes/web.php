<?php

use App\Http\Controllers\DoiNgonNguController;
use App\Http\Controllers\ServiceWorkerController;
use App\Http\Controllers\TatNhacEmailController;
use Illuminate\Support\Facades\Route;

Route::view('/', 'welcome')->name('home');
Route::view('/kiem-chu', 'kiem-chu')->name('kiem-chu');

// App học React: mọi đường dẫn dưới /app trả cùng một khung, React lo phần còn lại.
// Cần đăng nhập và đã xác minh email; chưa thì về /dang-nhap hoặc /xac-minh-email (Fortify).
// Chế độ xem thử (XEM_THU=true): người chưa đăng nhập vào thẳng bằng tài khoản khách dùng chung.
Route::view('/app/{path?}', 'app')->where('path', '.*')->middleware(['khach-xem-thu', 'auth', 'con-hoat-dong', 'verified'])->name('app');

// Đổi tiếng ở trang chủ và các trang tài khoản (form có CSRF): ghi cookie ngon_ngu, người đã đăng nhập thì lưu vào tài khoản.
Route::post('/ngon-ngu', DoiNgonNguController::class)->middleware('throttle:30,1')->name('ngon-ngu');

// Service worker (PWA): cài được, mở app và học tiếp khi mất mạng. Không cần đăng nhập (trình duyệt tự hỏi bản mới).
Route::get('/sw.js', ServiceWorkerController::class)->name('sw');

// Tắt nhắc học qua email từ đường dẫn trong thư (G3 tuần 7): có chữ ký, không cần đăng nhập, POST không cần CSRF (bootstrap/app.php).
Route::get('/nhac-hoc/tat-email/{user}', [TatNhacEmailController::class, 'hoi'])->middleware(['signed', 'throttle:30,1'])->name('nhac-hoc.tat-email');
Route::post('/nhac-hoc/tat-email/{user}', [TatNhacEmailController::class, 'tat'])->middleware(['signed', 'throttle:30,1']);

