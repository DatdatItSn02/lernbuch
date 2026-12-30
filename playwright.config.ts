import { defineConfig, devices } from '@playwright/test';
import { PHIEN_NGUOI_HOC } from './tests/e2e/phien';

// Test trình duyệt thật cho các trang đã build (npm run build trước khi chạy).
// Cỡ máy tính và cỡ điện thoại đều dùng Chromium để đọc được font máy đã vẽ qua DevTools.
const port = Number(process.env.E2E_PORT ?? 8002);
// Máy chủ thứ hai chạy chế độ xem thử (đăng nhập tắt, XEM_THU=true) cho dự án "khach": ai vào cũng là khách dùng chung như
// trên web thật. Bài học 24/12/2026: lỗi chỉ có ở vai khách thì test bằng tài khoản thử không bao giờ thấy.
const portKhach = port + 1;
// Yêu cầu mạng của service worker cũng đi qua context.route và setOffline (tests/e2e/pwa.spec.ts giả mất mạng thật)
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS ??= '1';

/** Các file test chạy ở vai khách (dự án "khach"), không chạy bằng tài khoản thử. */
const VAI_KHACH = /(?:khach|giong-lernbuch)\.spec\.ts/;

const MICRO_GIA = {
    permissions: ['microphone'],
    launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
};

export default defineConfig({
    testDir: 'tests/e2e',
    fullyParallel: true,
    // CI: hai worker như máy 4 nhân trước đây; repo private chạy trên máy 2 nhân, mặc định chỉ còn 1 worker và job web quá 20 phút
    workers: process.env.CI ? 2 : undefined,
    forbidOnly: !!process.env.CI,
    retries: 0,
    // CI: máy của GitHub có lúc chậm, `php artisan serve` làm từng yêu cầu một nên yêu cầu sau chờ yêu cầu lâu của test chạy song song.
    // Chờ lâu hơn 5 giây mặc định chỉ đổi lúc báo hỏng, không bỏ qua lỗi nào (26/12: hai test hết giờ chờ, chạy lại thì đạt)
    expect: { timeout: process.env.CI ? 15_000 : 5_000 },
    reporter: [['list']],
    use: {
        baseURL: `http://127.0.0.1:${port}`,
        trace: 'retain-on-failure',
        // Đợt 27k: app có chuyển màn mờ dần; đo tương phản và vị trí giữa lúc đang chuyển thì sai. Test cần chuyển động tự bật lại
        // bằng page.emulateMedia({ reducedMotion: 'no-preference' })
        contextOptions: { reducedMotion: 'reduce' },
        // Service worker (PWA) chặn ở mọi test để page.route giả API được; chỉ pwa.spec.ts bật lại
        serviceWorkers: 'block',
        // Máy không tải được Chromium của Playwright thì dùng Chrome đã cài: PW_CHANNEL=chrome
        ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
    },
    // App học cần đăng nhập: dự án dang-nhap đăng nhập một lần bằng tài khoản thử, hai cỡ màn hình dùng lại phiên đó.
    // Micro giả của Chromium (tiếng bíp) cho test chấm phát âm: cho phép micro sẵn, không hiện hộp hỏi quyền.
    projects: [
        { name: 'dang-nhap', testMatch: /dang-nhap\.setup\.ts/ },
        {
            name: 'may-tinh',
            testIgnore: VAI_KHACH,
            use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, storageState: PHIEN_NGUOI_HOC, ...MICRO_GIA },
            dependencies: ['dang-nhap'],
        },
        { name: 'dien-thoai', testIgnore: VAI_KHACH, use: { ...devices['Pixel 7'], storageState: PHIEN_NGUOI_HOC, ...MICRO_GIA }, dependencies: ['dang-nhap'] },
        // Vai khách xem thử: không đăng nhập, cỡ điện thoại, máy chủ xem thử. Sau dang-nhap để database đã có tài khoản thử
        {
            name: 'khach',
            testMatch: VAI_KHACH,
            use: { ...devices['Pixel 7'], baseURL: `http://127.0.0.1:${portKhach}`, storageState: { cookies: [], origins: [] } },
            dependencies: ['dang-nhap'],
        },
        // Giao diện L, đợt 18f: máy tính bảng chỉ chạy bộ rà ba cỡ màn của các màn luyện tập
        {
            name: 'may-tinh-bang',
            testMatch: /luyen-tap-ba-co\.spec\.ts/,
            use: { ...devices['Desktop Chrome'], viewport: { width: 820, height: 1180 }, hasTouch: true, storageState: PHIEN_NGUOI_HOC, ...MICRO_GIA },
            dependencies: ['dang-nhap'],
        },
    ],
    webServer: [
        {
            command: `php artisan serve --host=127.0.0.1 --port=${port} --no-ansi`,
            // Web thật mặc định tiếng Anh; test trình duyệt mặc định tiếng Việt (test tiếng Anh dùng tài khoản hoặc cookie riêng)
            env: { ...process.env, NGON_NGU_MAC_DINH: 'vi', TAI_VE: 'true' } as Record<string, string>,
            url: `http://127.0.0.1:${port}/up`,
            reuseExistingServer: !process.env.CI,
            timeout: 60_000,
        },
        {
            command: `php artisan serve --host=127.0.0.1 --port=${portKhach} --no-ansi`,
            // Cùng mã, cùng database; chỉ khác là đăng nhập tắt. KHACH_DAY_DU để mặc định (bật) như web thật
            env: { ...process.env, NGON_NGU_MAC_DINH: 'vi', XEM_THU: 'true', TAI_VE: 'true' } as Record<string, string>,
            url: `http://127.0.0.1:${portKhach}/up`,
            reuseExistingServer: !process.env.CI,
            timeout: 60_000,
        },
    ],
});
