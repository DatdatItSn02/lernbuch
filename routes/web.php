<?php

use App\Http\Controllers\DoiNgonNguController;
use App\Http\Controllers\GoogleController;
use App\Http\Controllers\HuyXoaController;
use App\Http\Controllers\ManifestController;
use App\Http\Controllers\NhipController;
use App\Http\Controllers\PhapLyController;
use App\Http\Controllers\ServiceWorkerController;
use App\Http\Controllers\TatNhacEmailController;
use App\Http\Controllers\TrangChuController;
use App\Http\Controllers\XemThuGiaoDienController;
use App\Support\NgonNgu;
use Illuminate\Support\Facades\Route;

Route::get('/', [TrangChuController::class, 'goc'])->name('home');
// Trang chủ theo tiếng trong đường dẫn (G5 tuần 2): máy tìm kiếm không mang cookie nên cần đường riêng cho từng tiếng
Route::get('/{tieng}', [TrangChuController::class, 'tieng'])->whereIn('tieng', NgonNgu::giaoDien())->name('home.tieng');

// Giám sát từ ngoài (cổng beta): lịch và hàng đợi còn chạy đều không
Route::get('/up/nhip', NhipController::class)->middleware('throttle:30,1')->name('up.nhip');
Route::view('/kiem-chu', 'kiem-chu')->name('kiem-chu');

// App học React: mọi đường dẫn dưới /app trả cùng một khung, React lo phần còn lại.
// Cần đăng nhập và đã xác minh email; chưa thì về /dang-nhap hoặc /xac-minh-email (Fortify).
// Chế độ xem thử (XEM_THU=true): người chưa đăng nhập vào thẳng bằng tài khoản khách dùng chung.
Route::view('/app/{path?}', 'app')->where('path', '.*')->middleware(['khach-xem-thu', 'auth', 'con-hoat-dong', 'verified'])->name('app');

// Đổi tiếng ở trang chủ và các trang tài khoản (form có CSRF): ghi cookie ngon_ngu, người đã đăng nhập thì lưu vào tài khoản.
Route::post('/ngon-ngu', DoiNgonNguController::class)->middleware('throttle:30,1')->name('ngon-ngu');

// Xem thử giao diện trên trình duyệt này (giao diện L, đợt 1): ghi cookie giao_dien; "chung" xoá cookie, về giao diện chung.
Route::get('/giao-dien/{ma}', XemThuGiaoDienController::class)->whereIn('ma', ['cu', 'l', 'chung'])->middleware('throttle:30,1,giao-dien')->name('giao-dien');

// Service worker (PWA): cài được, mở app và học tiếp khi mất mạng. Không cần đăng nhập (trình duyệt tự hỏi bản mới).
Route::get('/sw.js', ServiceWorkerController::class)->name('sw');

// Manifest của app (PWA): màu theo giao diện chung (giao diện L, đợt 5g). Không cần đăng nhập.
Route::get('/manifest.webmanifest', ManifestController::class)->name('manifest');

// Tắt nhắc học qua email từ đường dẫn trong thư (G3 tuần 7): có chữ ký, không cần đăng nhập, POST không cần CSRF (bootstrap/app.php).
Route::get('/nhac-hoc/tat-email/{user}', [TatNhacEmailController::class, 'hoi'])->middleware(['signed', 'throttle:30,1'])->name('nhac-hoc.tat-email');
Route::post('/nhac-hoc/tat-email/{user}', [TatNhacEmailController::class, 'tat'])->middleware(['signed', 'throttle:30,1']);

// Đăng nhập Google (G3 tuần 8): chỉ chạy khi có mã của Google và đăng nhập của website đang bật, không thì 404.
Route::middleware('throttle:20,1')->group(function () {
    Route::get('/dang-nhap/google', [GoogleController::class, 'chuyen'])->name('google.chuyen');
    Route::get('/dang-nhap/google/ve', [GoogleController::class, 've'])->name('google.ve');
});

// Điều khoản và Quyền riêng tư (G3 tuần 8): không cần đăng nhập, mở cả khi xem thử.
Route::get('/dieu-khoan', [PhapLyController::class, 'dieuKhoan'])->name('dieu-khoan');
Route::get('/quyen-rieng-tu', [PhapLyController::class, 'riengTu'])->name('quyen-rieng-tu');

// Giữ tài khoản đang chờ xoá từ đường dẫn trong thư (G3 tuần 8): có chữ ký hết hạn lúc xoá hẳn, POST không cần CSRF.
Route::get('/tai-khoan/huy-xoa/{user}', [HuyXoaController::class, 'hoi'])->middleware(['signed', 'throttle:30,1'])->name('tai-khoan.huy-xoa');
Route::post('/tai-khoan/huy-xoa/{user}', [HuyXoaController::class, 'huy'])->middleware(['signed', 'throttle:30,1']);
