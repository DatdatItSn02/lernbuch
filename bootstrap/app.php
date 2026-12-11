<?php

use App\Http\Middleware\ConHoatDong;
use App\Http\Middleware\DatNgonNgu;
use App\Http\Middleware\DauBaoMat;
use App\Http\Middleware\DaXacMinhEmail;
use App\Http\Middleware\KhachXemThu;
use App\Http\Middleware\KiemGoi;
use App\Support\Loi\SoLoi;
use App\Support\LoiApi;
use Illuminate\Contracts\Auth\Middleware\AuthenticatesRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Support\Facades\Route;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        // Trang công khai cho tìm kiếm (G5 tuần 2): nhóm riêng, không phiên (mỗi lượt bot không thêm dòng sessions)
        then: function () {
            Route::middleware('cong-khai')->group(base_path('routes/cong-khai.php'));
        },
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // App học React cùng tên miền gọi /api bằng cookie phiên (Sanctum); sau này app di động dùng token.
        $middleware->statefulApi();
        // Giới hạn "api" đặt trong AppServiceProvider.
        $middleware->throttleApi();
        // Đổi mật khẩu hoặc "đăng xuất các máy khác" thì phiên trên máy khác hết hiệu lực, kể cả máy đã chọn "Ghi nhớ".
        $middleware->authenticateSessions();
        // Đầu bảo mật (CSP, HSTS…) cho mọi phản hồi, kể cả /up
        $middleware->append(DauBaoMat::class);
        $middleware->web(append: [DatNgonNgu::class]);
        // Trang công khai: không phiên, không CSRF; giới hạn theo IP; nhớ đệm ở trình duyệt và máy trung gian, ETag để trả 304
        $middleware->group('cong-khai', [
            SubstituteBindings::class,
            'throttle:cong-khai',
            'cache.headers:public;max_age=3600;etag',
        ]);
        // Cookie chỉ chứa mã tiếng; app học đọc bằng JS trước khi vẽ nên không mã hoá
        $middleware->encryptCookies(except: ['ngon_ngu', 'giao_dien']);
        // Tắt nhắc học (G3 tuần 7), giữ tài khoản chờ xoá (tuần 8) từ đường dẫn có chữ ký trong thư: chữ ký thay cho mã CSRF
        $middleware->validateCsrfTokens(except: ['nhac-hoc/tat-email/*', 'tai-khoan/huy-xoa/*']);
        $middleware->alias(['da-xac-minh' => DaXacMinhEmail::class, 'ngon-ngu' => DatNgonNgu::class, 'con-hoat-dong' => ConHoatDong::class, 'khach-xem-thu' => KhachXemThu::class, 'goi' => KiemGoi::class]);
        // Chế độ xem thử phải chạy trước bước kiểm đăng nhập (auth, auth:sanctum), sau khi phiên đã mở
        $middleware->prependToPriorityList(AuthenticatesRequests::class, KhachXemThu::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
        $exceptions->render(fn (Throwable $e, Request $request) => LoiApi::tuNgoaiLe($e, $request));
        // Sổ lỗi (G3 tuần 9): ghi thêm vào error_events, log file vẫn ghi như cũ. 404, validation, chưa đăng nhập, 419, 429 không tới đây
        $exceptions->report(function (Throwable $e): void {
            SoLoi::ghiNgoaiLe($e);
        });
    })->create();
