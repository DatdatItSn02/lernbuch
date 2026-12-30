<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Application Name
    |--------------------------------------------------------------------------
    |
    | This value is the name of your application, which will be used when the
    | framework needs to place the application's name in a notification or
    | other UI elements where an application name needs to be displayed.
    |
    */

    'name' => env('APP_NAME', 'Laravel'),

    /*
    | Mã bản đang chạy: file RELEASE do workflow deploy ghi vào thư mục bản phát hành;
    | máy dev dùng APP_RELEASE trong .env (mặc định "dev").
    */

    'release' => env('APP_RELEASE') ?? (is_file(base_path('RELEASE')) ? trim((string) file_get_contents(base_path('RELEASE'))) : 'dev'),

    /*
    |--------------------------------------------------------------------------
    | Application Environment
    |--------------------------------------------------------------------------
    |
    | This value determines the "environment" your application is currently
    | running in. This may determine how you prefer to configure various
    | services the application utilizes. Set this in your ".env" file.
    |
    */

    'env' => env('APP_ENV', 'production'),

    /*
    |--------------------------------------------------------------------------
    | Application Debug Mode
    |--------------------------------------------------------------------------
    |
    | When your application is in debug mode, detailed error messages with
    | stack traces will be shown on every error that occurs within your
    | application. If disabled, a simple generic error page is shown.
    |
    */

    'debug' => (bool) env('APP_DEBUG', false),

    /*
    |--------------------------------------------------------------------------
    | Application URL
    |--------------------------------------------------------------------------
    |
    | This URL is used by the console to properly generate URLs when using
    | the Artisan command line tool. You should set this to the root of
    | the application so that it's available within Artisan commands.
    |
    */

    'url' => env('APP_URL', 'http://localhost'),

    /*
    |--------------------------------------------------------------------------
    | Application Timezone
    |--------------------------------------------------------------------------
    |
    | Here you may specify the default timezone for your application, which
    | will be used by the PHP date and date-time functions. The timezone
    | is set to "UTC" by default as it is suitable for most use cases.
    |
    */

    'timezone' => 'UTC',

    /*
    |--------------------------------------------------------------------------
    | Application Locale Configuration
    |--------------------------------------------------------------------------
    |
    | The application locale determines the default locale that will be used
    | by Laravel's translation / localization methods. This option can be
    | set to any locale for which you plan to have translation strings.
    |
    */

    // Tiếng Việt là ngôn ngữ gốc của Lernbuch: chữ thiếu bản dịch ở ngôn ngữ khác thì hiện tiếng Việt, không hiện mã khoá.
    // Ngôn ngữ dự phòng cố định (không lấy từ .env) để máy nào cũng giống nhau.
    'locale' => env('APP_LOCALE', 'vi'),

    'fallback_locale' => 'vi',

    // Ngôn ngữ giao diện đã có bản dịch (lang/<mã>/, lang/<mã>.json và từ điển của app học). Thêm 'zh' khi đã dịch xong.
    'ngon_ngu_giao_dien' => ['en', 'vi'],

    // Tiếng của người chưa chọn (chưa đăng nhập, chưa có cookie ngon_ngu): tiếng Anh, không dò tiếng của trình duyệt.
    // Web thật không đặt NGON_NGU_MAC_DINH; chỉ test (phpunit.xml, máy chủ của Playwright) đặt 'vi' để test cũ giữ tiếng Việt.
    'ngon_ngu_mac_dinh' => env('NGON_NGU_MAC_DINH', 'en'),

    // Số lần gọi API mỗi phút cho một người (chưa đăng nhập thì theo IP). Test trình duyệt cho nhiều test chạy song song
    // trên cùng một tài khoản thử nên đặt cao hơn qua API_MOI_PHUT.
    'api_moi_phut' => (int) env('API_MOI_PHUT', 120),

    // Số lần mở trang công khai (trang từ, ngữ pháp, sitemap) mỗi phút cho một IP (G5 tuần 2)
    'cong_khai_moi_phut' => (int) env('CONG_KHAI_MOI_PHUT', 120),

    // Giá trị ban đầu của chế độ xem thử (đăng nhập tắt), dùng khi quản trị cao nhất chưa bấm nút ở trang "Đăng nhập của website".
    // Xem App\Support\QuanTri\DangNhapWebsite và App\Http\Middleware\KhachXemThu.
    'xem_thu' => (bool) env('XEM_THU', false),

    // Người học tải nội dung về máy để học khi mất mạng (chủ đề, bộ thẻ, chương ngữ pháp). Người dùng 31/12/2026: tắt, "không cho
    // người học tải tài liệu về". Tắt thì app không có nút tải, máy chủ từ chối gói tải, bảng giá không kể quyền lợi này.
    'tai_ve' => (bool) env('TAI_VE', false),

    // Khách xem thử dùng đủ tính năng (người dùng 24/12/2026): tài khoản khách dùng chung được học, làm bài, lưu tiến độ như
    // người có gói cao nhất và được dùng AI (vẫn hỏi ngày sinh và lời đồng ý, theo từng trình duyệt). false thì về kiểu cũ:
    // chỉ xem, không lưu, không AI. Phần tài khoản (hồ sơ, mua gói, xoá, hỗ trợ, nhắc học) luôn đóng với khách.
    // Xem App\Http\Middleware\KhachXemThu::hanChe.
    'khach_day_du' => (bool) env('KHACH_DAY_DU', true),

    // File đọc tiếng Đức tạo sẵn (App\Support\AmThanh). bo_giong: bộ giọng Lernbuch (Supertonic 3, workflow giong-doc) đọc mọi chữ
    // trong app; để trống thì tự bật khi thư mục audio có file bo-giong.json. giong: giọng Piper cũ, chỉ đọc từ, dùng khi chưa có bộ
    // giọng Lernbuch. Thư mục audio dùng chung nối vào public/audio khi deploy; chuyển sang kho file khác (R2) thì chép file, đổi
    // AUDIO_URL và đặt AUDIO_BO_GIONG=true.
    'audio' => [
        'bo_giong' => env('AUDIO_BO_GIONG'),
        'giong' => env('AUDIO_GIONG', 'de_DE-thorsten-medium'),
        'url' => env('AUDIO_URL', '/audio'),
    ],

    'faker_locale' => env('APP_FAKER_LOCALE', 'en_US'),

    /*
    |--------------------------------------------------------------------------
    | Encryption Key
    |--------------------------------------------------------------------------
    |
    | This key is utilized by Laravel's encryption services and should be set
    | to a random, 32 character string to ensure that all encrypted values
    | are secure. You should do this prior to deploying the application.
    |
    */

    'cipher' => 'AES-256-CBC',

    'key' => env('APP_KEY'),

    'previous_keys' => [
        ...array_filter(
            explode(',', (string) env('APP_PREVIOUS_KEYS', ''))
        ),
    ],

    /*
    |--------------------------------------------------------------------------
    | Maintenance Mode Driver
    |--------------------------------------------------------------------------
    |
    | These configuration options determine the driver used to determine and
    | manage Laravel's "maintenance mode" status. The "cache" driver will
    | allow maintenance mode to be controlled across multiple machines.
    |
    | Supported drivers: "file", "cache", "array"
    |
    */

    'maintenance' => [
        'driver' => env('APP_MAINTENANCE_DRIVER', 'file'),
        'store' => env('APP_MAINTENANCE_STORE', 'database'),
    ],

];
