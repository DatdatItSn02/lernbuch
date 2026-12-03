# G3 tuần 8: đăng nhập Google, tải và xoá dữ liệu, điều khoản; duyệt theo cổng, sổ giấy phép, đo việc học (danh sách việc)

Viết 04/12/2026. Nhánh `work/g3-tuan8` (đã có, tách từ `main` ở `64cbf5a`). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 8: quyết định đã chốt, bảng và chỗ sửa đã dò sẵn (mục 0, 1.1), luật từng phần, chữ giao diện hai tiếng (mục 1.10). Không dò lại, không tra web. Điểm cuối của Google ở 1.3 là địa chỉ chuẩn của OAuth 2.0 và OpenID Connect, dùng nguyên.

**Xong tuần này thì có gì:**

- **Đăng nhập Google** ở trang đăng nhập và đăng ký (chỉ hiện khi máy chủ có mã của Google). Người mới vào bằng Google có tài khoản ngay, không cần mật khẩu.
- **Tải dữ liệu của tôi** (một file JSON) và **xoá tài khoản** (chờ 7 ngày, huỷ được bằng đường dẫn trong thư) ở Cài đặt.
- **Điều khoản** (`/dieu-khoan`) và **Quyền riêng tư** (`/quyen-rieng-tu`), hai tiếng; đăng ký phải đánh dấu đồng ý; người cũ thấy một dòng mời đồng ý ở Hôm nay.
- **Duyệt theo cổng:** nút Duyệt của lượt nhập đòi ba mục kiểm (ngôn ngữ, sư phạm, giấy phép); nguồn cấm dùng thì không duyệt được.
- **Sổ giấy phép:** trang Nguồn có số mục từng nguồn, lọc nguồn chưa rõ quyền, tải sổ ra CSV; Kiểm tra chất lượng đếm mục đang hiện từ nguồn chưa rõ quyền.
- **Đo việc học:** trang quản trị và lệnh `app:do-viec-hoc`: người học mới, người học mỗi ngày, tỉ lệ quay lại D1 và D7 theo tuần đăng ký, phễu đăng ký → học thẻ đầu.

**Không làm tuần này:** Facebook, Apple; gỡ liên kết Google; đặt mật khẩu ngay trong Cài đặt (người chỉ có Google dùng "Quên mật khẩu" như cũ); xoá tài khoản nhân viên từ app; duyệt hai người (người tải lên khác người duyệt: chỉ có một quản trị); chấm lại các lượt nhập đã duyệt; banner cookie (web chỉ dùng cookie cần thiết); đổi gói alwaysdata; gói PHP hay npm mới (không thêm `laravel/socialite`); sửa `Fsrs.php`, `fsrs.ts`, `tests/chung/*.json`, `tools/hoc/*`, `app/Support/Push/*`; đọc, ghi hay cầm khoá; tự tạo mã Google; chạy `chuyen-fsrs.yml`, `dich-may.yml`, `dien-goi.yml`; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- `main` ở `64cbf5a` (tuần 7, deploy 04/12). Web thật vẫn ở **chế độ xem thử** (`KhachXemThu`): trang đăng nhập, đăng ký tự về trang chủ (`FortifyServiceProvider` dòng 41). Tài khoản thử của test trình duyệt dùng tới số 22 (`NguoiHocThuSeeder::SO_TAI_KHOAN_HOC`).
- **Tuần này không có migration.** Mọi bảng và cột đã có từ G0:

| Việc | Ở đâu | Tuần này |
| --- | --- | --- |
| `users.password` NULL được ("chỉ đăng nhập Google"), `users.status` có `pending_deletion`, `users.deletion_requested_at` | `schema.sql` dòng 27 đến 67 | dùng |
| `social_accounts` (`provider`, `provider_user_id`, `email`; khoá duy nhất `provider` + `provider_user_id`) | dòng 83 | chưa có model, chưa có code |
| `consents` (`kind`: terms, privacy…; `document_version`, `granted`, `source` web/app/admin, `ip`) | dòng 124 | chưa có code |
| `data_requests` (`kind` export/delete, `status` pending/processing/done/rejected/canceled, `due_at`, `completed_at`) | dòng 136 | chưa có code |
| `content_sources` (`license`, `commercial_use` allowed/licensed/forbidden/unknown, `attribution`, `url`); `source_id` trên thẻ, nghĩa, ví dụ, bài ngữ pháp, media; `content_imports.source_id`, `meta` JSON | dòng 319; `NguonResource` | thêm cột, lọc, CSV |
| Duyệt lượt nhập: `LuotNhap::duyet` dòng 118, nút ở `ViewLuotNhap` dòng 82 đến 88, quyền `content.review` | `app/Support/NhapNoiDung/LuotNhap.php` | thêm cổng |
| `user_daily_stats` (`reviews`, `new_cards`, `exercises`, `study_seconds`, `goal_met`, `day_start` theo múi giờ người học) | dòng 812 | nguồn số liệu của 1.8 |
| Đăng nhập: `Fortify::authenticateUsing` dòng 27 đến 38 (mật khẩu NULL thì không vào được bằng mật khẩu); lịch sử đăng nhập do `app/Listeners/GhiDangNhap.php` ghi theo sự kiện `Login` | `FortifyServiceProvider.php` | `Auth::login` tự ghi |
| Tài khoản không `active` còn phiên thì bị đăng xuất | `app/Http/Middleware/ConHoatDong.php` | lời báo riêng cho chờ xoá |
| Đường dẫn có chữ ký, trang không cần đăng nhập: mẫu `TatNhacEmailController`, `tai-khoan/tat-nhac-email.blade.php`, route `routes/web.php` dòng 23, 24 | tuần 7 | mẫu cho huỷ xoá |
| `.env` của web thật in bằng `.github/scripts/env-production.py` (dòng 24 đến 27, `BO` dòng 46), biến lấy từ secret ở `ci.yml` dòng 172 đến 176, mẫu `.env.production.example` dòng 49 đến 51 | | thêm hai khoá Google |

- Người dùng sẽ tự tạo mã OAuth trên Google Cloud và tự đặt `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (mục 1.3; cách làm đã ghi ở `docs/viec-cua-nguoi-dung.md`). Chưa có mã thì mọi thứ khác vẫn chạy, nút Google ẩn. Không chờ mã để làm xong tuần.

## 1. Quyết định đã chốt

### 1.1 File mới, file sửa

| File | Việc |
| --- | --- |
| `config/services.php` (khối `google`), `config/phap_ly.php` (mới), `phpunit.xml` (`PHAP_LY_HOI=false`), `.env.example`, `.env.production.example`, `.github/scripts/env-production.py`, `.github/workflows/ci.yml` | sửa, mới (1.2, 1.3) |
| `app/Models/SocialAccount.php`, `Consent.php`, `DataRequest.php` (mới; mẫu model dùng INT timestamp như `ContentSource`) | mới |
| `app/Support/TaiKhoan/DangNhapGoogle.php`, `DongY.php`, `XuatDuLieu.php`, `XoaTaiKhoan.php` | mới (1.3 đến 1.6) |
| `app/Http/Controllers/GoogleController.php`, `HuyXoaController.php`, `PhapLyController.php`; `app/Http/Controllers/Api/V1/ToiController.php` (thêm `duLieu`, `xoa`, `dongYDieuKhoan`; khoá `legal`, `google` trong `show`) | mới, sửa |
| `app/Console/Commands/XoaTaiKhoan.php` (`app:xoa-tai-khoan`), `DoViecHoc.php` (`app:do-viec-hoc`); `routes/console.php`; `routes/web.php`; `routes/api.php` | mới, sửa |
| `app/Actions/Fortify/CreateNewUser.php` (ô đồng ý), `app/Providers/FortifyServiceProvider.php` (lời báo chờ xoá), `app/Http/Middleware/ConHoatDong.php` | sửa |
| `app/Notifications/XoaTaiKhoanDaNhan.php` (mới; mẫu `NhacHocHomNay`, gửi ngay, không qua hàng đợi) | mới |
| `resources/views/tai-khoan/dang-nhap.blade.php`, `dang-ky.blade.php`, `huy-xoa.blade.php` (mới), `components/nut-google.blade.php` (mới), `resources/views/phap-ly/{vi,en}/{dieu-khoan,quyen-rieng-tu}.blade.php` (mới), `layouts/` (thêm hai link ở chân trang của bố cục trang tài khoản và trang chủ) | sửa, mới (1.3, 1.4) |
| `lang/vi/auth.php`, `lang/en/auth.php`, `lang/vi/api.php`, `lang/en/api.php`, `lang/vi/thu.php`, `lang/en/thu.php`, chuỗi `__()` của trang Blade | sửa (1.10) |
| `app/Support/NhapNoiDung/LuotNhap.php` (`duyet`), `app/Filament/Resources/LuotNhaps/Pages/ViewLuotNhap.php` (dòng 82 đến 88) | sửa (1.7) |
| `app/Filament/Resources/Nguons/NguonResource.php` (dòng 92 đến 110), `app/Support/QuanTri/KiemTraChatLuong.php` (mục mới, mẫu `dong_tu_thieu_dang` dòng 142) | sửa (1.7) |
| `app/Filament/Resources/NguoiHocs/NguoiHocResource.php` dòng 28 (`TRANG_THAI` thêm `pending_deletion` → "Chờ xoá"), `app/Filament/Pages/TrangDoViecHoc.php` (mới), `resources/views/filament/pages/` (mới, mẫu `TrangThongKeAi`), `app/Support/QuanTri/DoViecHoc.php` (mới) | sửa, mới (1.8) |
| `resources/js/app/lib/taiKhoanDuLieu.ts` (mới), `screens/CaiDat.tsx` (`TaiKhoanPhan` dòng 403 đến 468), `screens/HomNay.tsx`, `state/taiKhoan.tsx` (kiểu `legal`, `google`), `i18n/vi.ts`, `en.ts` | sửa, mới (1.9) |
| `database/seeders/NguoiHocThuSeeder.php` (tài khoản 23, 24; consents cho 1 đến 23), `tests/e2e/tuan8.spec.ts`, test ở mục 3 | sửa, mới |
| `docs/huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 8"), `docs/lo-trinh-g3.md`, `docs/viec-cua-nguoi-dung.md` | sửa |

### 1.2 Cấu hình

- `config/services.php`: `'google' => ['client_id' => env('GOOGLE_CLIENT_ID'), 'client_secret' => env('GOOGLE_CLIENT_SECRET')]`. `DangNhapGoogle::bat(): bool` = cả hai khác rỗng **và** `! KhachXemThu::bat()`.
- `.env.production.example`: thêm `GOOGLE_CLIENT_ID=__GOOGLE_CLIENT_ID__`, `GOOGLE_CLIENT_SECRET=__GOOGLE_CLIENT_SECRET__` kèm một dòng chú thích như khối Azure. `env-production.py`: thêm hai tên vào bộ ở dòng 25 và vào `BO` (bản diễn tập không có mã Google). `ci.yml`: thêm hai dòng `${{ secrets.GOOGLE_CLIENT_ID }}`, `${{ secrets.GOOGLE_CLIENT_SECRET }}` vào khối `env` của bước đóng gói. Test của `env-production.py` (đang có) thêm ca: hai khoá được điền, có ký tự đặc biệt vẫn bọc nháy; bản diễn tập không có hai dòng đó.
- `config/phap_ly.php`: `'phien_ban' => '2026-12-04'` (đổi chuỗi này là mọi người phải đồng ý lại), `'hoi' => (bool) env('PHAP_LY_HOI', true)`, `'cho_xoa_ngay' => 7`, `'lien_he' => env('MAIL_FROM_ADDRESS')`. `phpunit.xml`: `PHAP_LY_HOI=false` để khoá `legal` không làm đổi các test `toi` đang có; test của tuần này tự bật.

### 1.3 Đăng nhập Google (viết tay bằng `Http`, không gói ngoài)

Route (`routes/web.php`, nhóm `throttle:20,1`): `GET /dang-nhap/google` → `GoogleController@chuyen` (tên `google.chuyen`), `GET /dang-nhap/google/ve` → `@ve` (tên `google.ve`). Địa chỉ quay về trên web thật: `https://lernbuch.alwaysdata.net/dang-nhap/google/ve` (đã ghi cho người dùng).

- `chuyen`: `! DangNhapGoogle::bat()` → 404. Đã đăng nhập → `/app`. Tạo `state = Str::random(40)`, lưu session `google.state`; chuyển tới `https://accounts.google.com/o/oauth2/v2/auth` với `client_id`, `redirect_uri = route('google.ve')`, `response_type=code`, `scope=openid email profile`, `state`, `prompt=select_account`.
- `ve`: `! bat()` → 404. `state` thiếu hoặc khác (`hash_equals`, lấy ra bằng `session()->pull`) → về `/dang-nhap` với lỗi `auth.google_loi`. Có `error` (người dùng bấm huỷ) → về `/dang-nhap` với `auth.google_huy`. Đổi mã: `Http::asForm()->timeout(10)->post('https://oauth2.googleapis.com/token', [code, client_id, client_secret, redirect_uri, grant_type => authorization_code])`; lấy người: `Http::withToken($access)->timeout(10)->get('https://openidconnect.googleapis.com/v1/userinfo')`. Lỗi mạng hay mã khác 200 → `auth.google_loi`, ghi log (không ghi mã, không ghi token).
- `DangNhapGoogle::xuLy(array $info, Request): User|string` (chuỗi là mã lỗi `auth.*`), theo thứ tự:
  1. `email_verified !== true` hoặc thiếu `sub`, `email` → `google_chua_xac_minh`.
  2. Có `social_accounts` (`google`, `sub`) → người đó; cập nhật `email`, `updated_at` của dòng liên kết.
  3. Không có: tìm `users.email` = email Google viết thường (bỏ khách xem thử). Có → nhân viên (`is_staff`) thì `google_nhan_vien` (nhân viên đăng nhập bằng mật khẩu và 2FA); còn lại tạo dòng liên kết, `email_verified_at` đang NULL thì đặt bây giờ.
  4. Không có ai: giới hạn như `CreateNewUser` (cùng khoá `dang-ky:<ip>`, cùng trần) → quá thì `google_qua_nhieu`; tạo người (`name` = `name` của Google, rỗng thì phần trước `@`, cắt 100; `password` NULL; `email_verified_at` bây giờ; `ui_locale` như `CreateNewUser`), dòng liên kết, hai dòng `consents` (`terms`, `privacy`, `granted = 1`, `source = 'web'`): nút Google ở trang đăng ký và đăng nhập đều có câu "Tiếp tục là bạn đồng ý với Điều khoản và Quyền riêng tư" (1.10).
  5. Người tìm được không `active`: `pending_deletion` → `cho_xoa`, còn lại → `bi_khoa`. Nhân viên ở bước 2 cũng → `google_nhan_vien`.
  6. Đạt: `Auth::login($user, true)`, `session()->regenerate()`, `redirect()->intended('/app')`.
- Tất cả trong một transaction; tạo dòng liên kết trùng (hai request cùng lúc) thì đọc lại dòng đã có.
- Nút: `components/nut-google.blade.php` (link tới `google.chuyen`, chữ trắng nền giấy theo kiểu nút phụ đang có, biểu tượng chữ G bốn màu dạng SVG nội tuyến cao 18, `min-h-11`), đặt trên form ở `dang-nhap` và `dang-ky`, ngăn bằng một dòng "hoặc". Chỉ hiện khi `DangNhapGoogle::bat()`.
- `GET /toi` thêm `google: true` **chỉ khi** có liên kết. Cài đặt hiện một dòng `caiDat.daLienKetGoogle` dưới dòng email.

### 1.4 Điều khoản, quyền riêng tư, đồng ý

- Route `GET /dieu-khoan`, `GET /quyen-rieng-tu` (không cần đăng nhập, mở cả khi xem thử) → `PhapLyController` chọn `phap-ly.{vi|en}.*` theo tiếng giao diện đang dùng như trang chủ; tiếng khác về `en`. Bố cục trang tài khoản, đầu trang ghi "Phiên bản {phien_ban}".
- Nội dung (Opus viết, hai tiếng, câu ngắn, giọng thường; đầu trang một dòng "Bản nháp, chưa có luật sư đọc" chỉ khi `config('phap_ly.nhap')` true, mặc định true):
  - **Điều khoản:** Lernbuch là gì; đang thử nghiệm miễn phí, có thể đổi hay dừng; tài khoản một người, tự giữ mật khẩu; không dùng để phá, cào dữ liệu, lách giới hạn AI; nội dung học thuộc Lernbuch và các nguồn ghi ở từng mục; AI có thể sai, không thay giáo viên; khoá tài khoản khi vi phạm; xoá tài khoản bất cứ lúc nào; liên hệ `config('phap_ly.lien_he')`.
  - **Quyền riêng tư:** thu gì (email, tên, mật khẩu đã băm, múi giờ, ngày sinh nếu khai, tiến độ học, câu gửi cho AI, ghi âm phát âm không lưu sau khi chấm nếu đúng như code: Opus kiểm `AiPhatAmController` rồi viết đúng), lịch sử đăng nhập 90 ngày, địa chỉ IP; dùng để làm gì; nơi lưu (máy chủ alwaysdata ở Pháp); bên xử lý: Google Gemini (câu gửi AI; bậc miễn phí Google có thể dùng để cải thiện dịch vụ: nói thẳng như lời xin đồng ý AI đang có), Microsoft Azure (ghi âm khi chấm phát âm có điểm), Google khi đăng nhập Google (chỉ nhận tên, email); cookie chỉ để đăng nhập và nhớ tiếng; quyền của bạn: xem, tải (Cài đặt → Tải dữ liệu), sửa, xoá (Cài đặt → Xoá tài khoản, xoá hẳn sau 7 ngày, giữ lại gì: 1.6); tuổi: AI chỉ mở từ 18 tuổi; liên hệ.
- `DongY::ghi(User, array $kinds, string $source, ?string $ip)`: một dòng `consents` mỗi loại với `phien_ban`. `DongY::canHoi(User): bool` = `config('phap_ly.hoi')`, không phải khách, không phải nhân viên, và thiếu dòng `terms` hoặc `privacy` `granted = 1` của phiên bản hiện tại.
- Đăng ký (`CreateNewUser`): thêm `'dong_y' => ['accepted']` (lỗi `auth.can_dong_y`), tạo người xong thì `DongY::ghi(..., ['terms', 'privacy'], 'web', ip)`. `dang-ky.blade.php`: ô đánh dấu trước nút, nhãn có hai link mở tab mới.
- `GET /toi` thêm `legal: {version}` **chỉ khi** `DongY::canHoi`. `PUT /api/v1/toi/dong-y-dieu-khoan` (không thân) ghi hai dòng, trả 204; khách 403 `khach_khong_gui`.

### 1.5 Tải dữ liệu của tôi

`GET /api/v1/toi/du-lieu` (`throttle:3,60`) → `XuatDuLieu::tai(User)`: `StreamedResponse` JSON, `Content-Type: application/json`, `Content-Disposition: attachment; filename="lernbuch-du-lieu-YYYYMMDD.json"`. Khách 403 `khach_khong_gui`. Viết từng bảng một, đọc theo lô 1000 bằng `lazyById` hoặc `cursor` (đừng nạp cả `review_logs` vào bộ nhớ). Ghi một dòng `data_requests` (`export`, `done`, `requested_at` = `completed_at` = bây giờ).

Dạng: `{"format": "lernbuch-export-1", "exported_at": <unix>, "user": {...}, "<bảng>": [...]}`.

- `user`: `public_id`, `email`, `name`, `username`, `ui_locale`, `timezone`, `birth_date`, `status`, `created_at`, `last_login_at`. Không có `id`, mật khẩu, mã 2FA, `remember_token`.
- Các bảng, lọc theo `user_id` của người này, mỗi dòng bỏ `user_id` (cột khác giữ nguyên): `user_settings`, `user_courses`, `card_progress`, `review_logs`, `study_sessions`, `user_daily_stats`, `user_stats`, `coin_transactions`, `user_achievements`, `user_card_notes`, `search_history`, `user_lesson_progress`, `exercise_runs`, `user_exercise_stats`, `writing_submissions`, `ai_conversations` (kèm `ai_messages` lồng trong từng cuộc), `user_ai_lessons`, `pronunciation_attempts` (bỏ cột đường dẫn file âm thanh nếu có), `consents`, `login_events` (bỏ `ip`, `user_agent` giữ), `user_devices` (bỏ `last_ip`), `social_accounts` (chỉ `provider`, `email`, `created_at`), `support_tickets` (kèm `support_messages`), `content_reports`, `subscriptions`, `orders`, `decks` (của `owner_id` này, kèm danh sách `card_id` trong `deck_cards`).
- `push_subscriptions` chỉ ghi số máy: `"push_devices": 2` (endpoint là khoá gửi, không đưa ra).
- Bảng nào không có ở database đang chạy (`Schema::hasTable`) thì bỏ qua, không lỗi.

### 1.6 Xoá tài khoản

- `POST /api/v1/toi/xoa-tai-khoan` (`throttle:5,1`) nhận `email` (phải đúng email của mình, không phân biệt hoa thường) và `password` (bắt buộc khi tài khoản có mật khẩu; tài khoản chỉ có Google thì không cần). Khách 403 `khach_khong_gui`; nhân viên 422 `nhan_vien_khong_xoa`; sai email hay mật khẩu 422 lỗi ở ô tương ứng (`xoa_sai_email`, `xoa_sai_mat_khau`).
- Đạt → `XoaTaiKhoan::yeuCau(User)` trong transaction: `status = pending_deletion`, `deletion_requested_at` = bây giờ; một dòng `data_requests` (`delete`, `pending`, `due_at` = bây giờ + `cho_xoa_ngay` ngày); xoá mọi `push_subscriptions`, `sessions` của người này, `tokens()->delete()`; nhật ký `tai_khoan.xin_xoa`. Gửi ngay thư `XoaTaiKhoanDaNhan` (theo tiếng của người nhận): ngày sẽ xoá, nút "Giữ tài khoản" tới `URL::temporarySignedRoute('tai-khoan.huy-xoa', due_at, ['user' => $user])`. Đăng xuất phiên hiện tại (`Auth::guard('web')->logout()`, huỷ session). Trả 202 `{data: {due_at}}`.
- **Huỷ:** `GET /tai-khoan/huy-xoa/{user}` (`signed`) hiện trang hỏi lại một nút; `POST` cùng đường dẫn (`signed`, bỏ CSRF riêng route này như tuần 7) → `XoaTaiKhoan::huy`: chỉ khi `status = pending_deletion` và còn dòng `pending`: `status = active`, `deletion_requested_at` NULL, dòng `data_requests` → `canceled`; nhật ký. Trang báo đã giữ, link tới `/dang-nhap`. Không còn chờ xoá (đã huỷ hoặc đã xoá) → trang báo "không còn yêu cầu nào". Chữ ký sai hay hết hạn: 403.
- **Đăng nhập khi đang chờ xoá:** `authenticateUsing` (dòng 34) và Google báo `auth.cho_xoa` thay cho `bi_khoa`; `ConHoatDong` dùng cùng lời báo cho `pending_deletion`.
- **Xoá thật:** lệnh `app:xoa-tai-khoan {--thu}`, lịch `Schedule::command('app:xoa-tai-khoan')->dailyAt('03:37')->name('xoa-tai-khoan')`. Mỗi dòng `data_requests` `delete` `pending` có `due_at` đã qua, người vẫn `pending_deletion`: trong transaction, `status = processing`, rồi:
  - **Xoá dòng** theo `user_id`: `user_settings`, `social_accounts`, `user_devices`, `login_events`, `user_card_notes`, `search_history`, `user_courses`, `card_progress`, `review_logs`, `study_sessions`, `user_daily_stats`, `user_stats`, `coin_transactions`, `user_lesson_progress`, `exercise_runs`, `user_exercise_stats`, `writing_submissions`, `ai_requests`, `ai_messages` (của các cuộc thuộc người này) rồi `ai_conversations`, `user_ai_lessons`, `pronunciation_attempts`, `user_achievements`, `leaderboard_weeks`, `push_subscriptions`, `organization_members`, `classroom_members`, `assignment_progress`, `sessions`; `decks` của `owner_id` cùng `deck_cards` của chúng; `password_reset_tokens` theo email.
  - **Giữ, không xoá:** `consents`, `data_requests` (bằng chứng), `subscriptions`, `orders`, `coupon_redemptions` (sổ sách), `audit_logs`, `content_reports`, `support_tickets`, `support_messages`, `content_revisions`, `content_imports` (trỏ tới `users.id` đã ẩn danh).
  - **Ẩn danh dòng `users`:** `email = 'da-xoa-<id>@lernbuch.invalid'`, `name = 'Đã xoá'`, `username`, `avatar_path`, `birth_date`, `password`, `two_factor_*`, `remember_token`, `referral_code` NULL; `status` giữ `pending_deletion`; `deleted_at` = bây giờ. Dòng `data_requests` → `done`, `completed_at`. Nhật ký `tai_khoan.da_xoa` (chỉ ghi id).
  - Lỗi giữa chừng: rollback, dòng về `pending`, ghi log, lần chạy sau thử lại.
  - `--thu`: in số người sẽ xoá, không đổi gì. In số dòng đã xoá theo bảng.
- Quản trị: `NguoiHocResource::TRANG_THAI` thêm `pending_deletion` → "Chờ xoá" (chỉ để xem; nút khoá, mở khoá ẩn với trạng thái này).

### 1.7 Duyệt theo cổng, sổ giấy phép

- `LuotNhap::duyet(ContentImport $luot, User $nguoi, array $kiem)`. `$kiem` có `ngon_ngu`, `su_pham`, `giay_phep` (bool), và `chi_du_kien` khi nguồn chưa rõ quyền. Trước khi đổi trạng thái:
  - Thiếu hay `false` một trong ba mục → `InvalidArgumentException('Chưa đánh dấu đủ ba mục kiểm.')`.
  - Nguồn (`source_id`) có `commercial_use = forbidden` → `InvalidArgumentException('Nguồn này không được phép dùng: sửa Sổ giấy phép hoặc đổi nguồn.')`.
  - Nguồn NULL hoặc `unknown` và `chi_du_kien` không `true` → `InvalidArgumentException('Nguồn chưa rõ quyền: xác nhận chỉ lấy dữ kiện, không chép nguyên văn.')`.
  - Đạt: lưu vào `meta.duyet` = `{ngon_ngu, su_pham, giay_phep, chi_du_kien?, nguoi: id, luc: unix}` (giữ các khoá `meta` khác), nhật ký `nhap.duyet` thêm `kiem`.
- `ViewLuotNhap` nút Duyệt: bỏ `requiresConfirmation`, thay bằng `schema([...])` ba `Checkbox::make(...)->accepted()` với nhãn ở 1.10, thêm ô `chi_du_kien` chỉ hiện khi nguồn NULL hay `unknown`; dòng mô tả hiện tên nguồn, giấy phép, `commercial_use`. Nguồn `forbidden`: nút vẫn hiện nhưng modal chỉ có câu báo và không có nút xác nhận. Gọi `LuotNhap::duyet($luot, $nguoi, $data)`.
- Các test đang gọi `duyet` sửa để truyền đủ ba mục.
- **Sổ giấy phép** (`NguonResource`): cột `so_bai` (bài ngữ pháp), `so_vi_du` (`card_examples`) cạnh `so_the` (cùng cách `addSelect` đang có); lọc `commercial_use` (bốn giá trị, nhãn tiếng Việt); hành động đầu trang "Tải sổ giấy phép (CSV)" (quyền xem trang là đủ): cột `code`, `name`, `license`, `commercial_use`, `attribution`, `url`, `so_the`, `so_bai`, `so_vi_du`, UTF-8 có BOM để Excel mở đúng.
- **Kiểm tra chất lượng:** mục mới `nguon_chua_ro_quyen`: số thẻ và bài ngữ pháp **đang hiện** (`status = 'published'`, chưa xoá) có `source_id` NULL hoặc trỏ tới nguồn `unknown`, `forbidden`; mô tả "Kiểm ở Sổ giấy phép (trang Nguồn)". Chỉ đếm, không chặn.

### 1.8 Đo việc học

`App\Support\QuanTri\DoViecHoc::tinh(int $bay): array` (nhớ `Cache` 10 phút), dùng chung cho trang `TrangDoViecHoc` (quyền `users.view`, nhóm điều hướng như `TrangThongKeAi`) và lệnh `app:do-viec-hoc {--json}`.

- **Người học được đếm:** `is_staff = 0`, không phải khách xem thử, chưa xoá (`deleted_at` NULL), email không kết thúc bằng `@lernbuch.invalid` hay `@example.test` (tài khoản thử). Một **ngày học** là một dòng `user_daily_stats` có `reviews + new_cards + exercises > 0`.
- **Ngày đăng ký** `d0` = đầu ngày (theo múi giờ của người đó) chứa `created_at`.
- Số liệu:
  - `moi`: người học mới 7 ngày và 30 ngày qua.
  - `hang_ngay`: 30 dòng `{ngay: 'YYYY-MM-DD', nguoi: số người có ngày học}`, ngày tính theo `day_start` (mỗi người theo múi giờ riêng: chấp nhận lệch vài giờ, ghi chú dưới bảng).
  - `quay_lai`: 8 tuần đăng ký gần nhất (tuần ISO theo `created_at` giờ UTC), mỗi tuần `{tuan, so_nguoi, d1, d7}`: `d1` = tỉ lệ người có ngày học đúng `d0 + 1 ngày`; `d7` = tỉ lệ người có ngày học trong `[d0 + 7, d0 + 13]`. Tuần mà cửa sổ chưa qua hết cho mọi người thì giá trị là `null` (hiện "chưa đủ ngày"), không phải 0.
  - `pheu`: trong 30 ngày qua: đăng ký → đã xác minh email → có ít nhất một ngày học → có ngày học thứ hai.
  - `trung_binh`: số thẻ chấm và số phút học trung vị mỗi ngày học (30 ngày); tỉ lệ ngày học đạt mục tiêu.
- Trang: bốn khối số ở đầu, bảng `hang_ngay`, bảng `quay_lai` (phần trăm làm tròn một chữ số), bảng `pheu` (số và tỉ lệ so với bước đầu). Không vẽ biểu đồ tuần này.
- Lệnh: in bảng chữ; `--json` in JSON (tuần 9 dùng cho báo cáo cổng beta).

### 1.9 App

- `lib/taiKhoanDuLieu.ts`: `taiDuLieu()` gọi `GET toi/du-lieu` bằng `fetch` (đầu như `lib/api.ts`), nhận `blob`, tạo link tạm có `download` theo tên trong `Content-Disposition` (không có thì `lernbuch-du-lieu.json`), bấm, thu hồi URL. 429 → lỗi `caiDat.taiDuLieuQuaNhieu`. `xinXoa(email, password?)` gọi `POST toi/xoa-tai-khoan`, trả `due_at` hoặc ném `LoiApi`.
- **Cài đặt, `TaiKhoanPhan`** (chỉ người thật, không khách): dưới khối tài khoản (sau `MayDangNhap`, trước `CaiApp`) một `section` mới `caiDat.duLieu`:
  - Nút `caiDat.taiDuLieu` kèm dòng mô tả; đang tải thì `aria-busy`, chữ `caiDat.dangTai`; xong `caiDat.daTai` (`role="status"`).
  - Nút `caiDat.xoaTaiKhoan` (viền đỏ `text-danger`) mở phần xác nhận tại chỗ (không dùng hộp thoại của trình duyệt): đoạn `caiDat.xoaMoTa` (thay `{ngay}` = 7), ô email (`caiDat.xoaNhapEmail`), ô mật khẩu chỉ khi `toi.has_password` (thêm khoá này vào `GET /toi`: `true` khi `password` khác NULL; luôn có, vì app cần biết cả hai trường hợp), nút `caiDat.xoaXacNhan` và `caiDat.huy`. Lỗi ô hiện dưới ô như form tên. Đạt: thay cả trang Cài đặt bằng khối `caiDat.xoaDaNhan` (ngày `due_at` theo tiếng đang dùng) và một link thường `caiDat.veTrangChu` tới `/` (tải lại trang, vì phiên đã hết).
  - Dòng `caiDat.daLienKetGoogle` dưới dòng email khi `toi.google`.
- **Hôm nay:** khi `toi.legal` có giá trị, một dải trên cùng (kiểu dải thông báo đang có, không chặn học): `homNay.dieuKhoanMoi` có hai link mở tab mới, nút `homNay.dongY` gọi `PUT toi/dong-y-dieu-khoan` rồi bỏ `legal` khỏi `toi` trong store; lỗi thì `loi.chung` tại chỗ.
- `state/taiKhoan.tsx`: kiểu `Toi` thêm `legal?: {version: string}`, `google?: true`, `has_password: boolean` (bản ghi cũ trong bộ nhớ máy không có `has_password` thì coi là `true`).

### 1.10 Chữ giao diện

Trang Blade và thư (`lang/*.json` hoặc `lang/{vi,en}/*.php` theo chỗ đang dùng):

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| nút Google | Tiếp tục với Google | Continue with Google |
| dòng ngăn | hoặc | or |
| dưới nút Google | Tiếp tục là bạn đồng ý với :dieu_khoan và :rieng_tu. | By continuing you agree to the :dieu_khoan and the :rieng_tu. |
| tên link | Điều khoản · Quyền riêng tư | Terms · Privacy policy |
| ô đồng ý khi đăng ký | Tôi đồng ý với :dieu_khoan và :rieng_tu. | I agree to the :dieu_khoan and the :rieng_tu. |
| `auth.can_dong_y` | Bạn cần đồng ý với Điều khoản và Quyền riêng tư để tạo tài khoản. | You need to accept the Terms and Privacy policy to create an account. |
| `auth.google_loi` | Chưa đăng nhập được bằng Google. Thử lại sau ít phút. | Could not sign in with Google. Try again in a few minutes. |
| `auth.google_huy` | Bạn đã huỷ đăng nhập bằng Google. | Google sign-in was cancelled. |
| `auth.google_chua_xac_minh` | Email Google này chưa được xác minh. | This Google email address is not verified. |
| `auth.google_nhan_vien` | Tài khoản nhân viên đăng nhập bằng mật khẩu và mã hai bước. | Staff accounts sign in with a password and two-step code. |
| `auth.google_qua_nhieu` | Mạng này đã tạo quá nhiều tài khoản. Thử lại sau. | Too many accounts were created from this network. Try again later. |
| `auth.cho_xoa` | Tài khoản này đang chờ xoá. Muốn giữ lại, hãy mở thư chúng tôi đã gửi và bấm "Giữ tài khoản". | This account is scheduled for deletion. To keep it, open the email we sent and choose "Keep my account". |
| thư: tiêu đề | Lernbuch sẽ xoá tài khoản của bạn ngày :ngay | Lernbuch will delete your account on :ngay |
| thư: thân | Chúng tôi đã nhận yêu cầu xoá tài khoản :email. Ngày :ngay, tiến độ học và mọi dữ liệu học của bạn sẽ bị xoá hẳn. Nếu không phải bạn yêu cầu, hoặc bạn đổi ý, bấm nút dưới đây. | We received a request to delete the account :email. On :ngay, your progress and all your study data will be deleted permanently. If you did not ask for this, or you changed your mind, use the button below. |
| thư: nút | Giữ tài khoản | Keep my account |
| trang huỷ: hỏi | Giữ tài khoản :email? | Keep the account :email? |
| trang huỷ: xong | Đã giữ tài khoản. Bạn đăng nhập lại như bình thường. | Your account is kept. You can sign in as usual. |
| trang huỷ: không còn | Không còn yêu cầu xoá nào cho tài khoản này. | There is no pending deletion for this account. |

App (`vi.ts`, `en.ts`):

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `caiDat.daLienKetGoogle` | Đã liên kết với Google | Linked with Google |
| `caiDat.duLieu` | Dữ liệu của bạn | Your data |
| `caiDat.taiDuLieu` | Tải dữ liệu của tôi | Download my data |
| `caiDat.taiDuLieuMoTa` | Một file JSON gồm hồ sơ, tiến độ, lịch sử ôn, ghi chú và các cuộc trò chuyện với AI. | A JSON file with your profile, progress, review history, notes and AI conversations. |
| `caiDat.dangTai` | Đang chuẩn bị… | Preparing… |
| `caiDat.daTai` | Đã tải xong. | Download complete. |
| `caiDat.taiDuLieuQuaNhieu` | Bạn vừa tải nhiều lần. Thử lại sau một giờ. | You downloaded several times just now. Try again in an hour. |
| `caiDat.xoaTaiKhoan` | Xoá tài khoản | Delete account |
| `caiDat.xoaMoTa` | Tài khoản bị khoá ngay và xoá hẳn sau {ngay} ngày. Trong thời gian đó, bấm "Giữ tài khoản" trong thư để huỷ. Sau khi xoá thì không lấy lại được. | Your account is locked now and deleted permanently after {ngay} days. Until then, use "Keep my account" in the email to cancel. After that it cannot be recovered. |
| `caiDat.xoaNhapEmail` | Gõ email của bạn để xác nhận | Type your email to confirm |
| `caiDat.xoaMatKhau` | Mật khẩu | Password |
| `caiDat.xoaXacNhan` | Xoá tài khoản của tôi | Delete my account |
| `caiDat.huy` | Huỷ | Cancel |
| `caiDat.xoaDaNhan` | Đã nhận yêu cầu. Tài khoản sẽ bị xoá ngày {ngay}. Chúng tôi đã gửi thư để bạn huỷ nếu đổi ý. | Request received. Your account will be deleted on {ngay}. We sent an email in case you change your mind. |
| `caiDat.veTrangChu` | Về trang chủ | Go to the home page |
| `homNay.dieuKhoanMoi` | Lernbuch có {dieuKhoan} và {riengTu}. Bạn đọc và đồng ý để tiếp tục dùng. | Lernbuch has {dieuKhoan} and a {riengTu}. Please read and accept them to keep using it. |
| `homNay.dieuKhoan` | Điều khoản | Terms |
| `homNay.riengTu` | Quyền riêng tư | Privacy policy |
| `homNay.dongY` | Tôi đồng ý | I agree |

Mã lỗi API (`lang/*/api.php`): `nhan_vien_khong_xoa` "Tài khoản nhân viên được xoá từ trang quản trị." / "Staff accounts are removed from the admin panel."; `xoa_sai_email` "Email không khớp với tài khoản này." / "This email does not match your account."; `xoa_sai_mat_khau` "Mật khẩu chưa đúng." / "The password is not correct."

Nhãn quản trị (chỉ tiếng Việt): ba ô duyệt: "Ngôn ngữ: tiếng Đức, nghĩa, ví dụ đã đọc và đúng", "Sư phạm: đúng trình độ, có ví dụ, không trùng mục đang có", "Giấy phép: nguồn ghi đúng và được phép dùng"; ô thêm: "Nguồn chưa rõ quyền: chỉ lấy dữ kiện, không chép nguyên văn"; trang "Đo việc học".

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: pháp lý, đồng ý, Google

- [x] 1.2: cấu hình, `env-production.py`, `ci.yml`, test của script.
- [x] Ba model; `DongY`; trang `/dieu-khoan`, `/quyen-rieng-tu` hai tiếng; link ở chân trang; ô đồng ý khi đăng ký; khoá `legal`, `has_password`, `google` ở `GET /toi`; `PUT toi/dong-y-dieu-khoan`.
- [x] `DangNhapGoogle`, `GoogleController`, nút, chữ; lời báo `cho_xoa` (chuẩn bị cho đợt 2).

### Đợt 2: tải, xoá

- [x] `XuatDuLieu`, `GET toi/du-lieu`.
- [x] `XoaTaiKhoan` (`yeuCau`, `huy`, `xoaThat`), `POST toi/xoa-tai-khoan`, thư, trang huỷ, lệnh và lịch, nhãn "Chờ xoá" ở quản trị.

### Đợt 3: quản trị nội dung, đo

- [x] Cổng duyệt, sửa test cũ của `duyet`.
- [x] Sổ giấy phép (cột, lọc, CSV), mục Kiểm tra chất lượng.
- [x] `DoViecHoc`, trang, lệnh.

### Đợt 4: app, kiểm

- [x] App 1.9 và chữ 1.10.
- [x] Seeder: tài khoản 23 (tải, xoá; có mật khẩu), 24 (chưa đồng ý phiên bản hiện tại); thêm consents phiên bản hiện tại cho 1 đến 23 để các spec cũ không gặp dải đồng ý. `tuan8.spec.ts`: T17 (mục 3 dòng 14).
- [x] Chạy hết test, Impeccable, CI; `huong-dan-lam-viec.md` bảng "Có thêm từ tuần 8"; ghi chú mục 5. Không có migration: diễn tập không bắt buộc, nhưng vẫn chạy `dien-tap` một lần vì đổi đăng ký và đăng nhập.

## 3. Tự kiểm tuần 8 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | `env-production.py`: hai khoá Google được điền và bọc nháy; bản diễn tập không có; thiếu secret thì dòng rỗng, script không lỗi | test đang có của script |
| 2 | Google (`Http::fake` cho hai địa chỉ ở 1.3): `chuyen` có đủ tham số, lưu `state`; tắt (thiếu mã, hoặc đang xem thử) → 404 cả hai route; `state` sai, thiếu, dùng lại lần hai → `google_loi`; `error=access_denied` → `google_huy`; token 400, userinfo 500, lỗi mạng → `google_loi`, không tạo người | `GoogleDangNhapTest` (mới) |
| 3 | Google, từng ca của 1.3: người mới (có `consents` hai dòng, đã xác minh, mật khẩu NULL, tiếng đúng); đã liên kết (đăng nhập, không tạo thêm); email trùng người cũ chưa liên kết (liên kết, xác minh email nếu chưa); nhân viên → từ chối; `email_verified` false → từ chối; tài khoản khoá, chờ xoá → đúng lời báo; quá trần tạo tài khoản; hai lần gọi cùng `sub` không nhân đôi dòng; có dòng `login_events` | `GoogleDangNhapTest` |
| 4 | Đăng ký: thiếu ô đồng ý → lỗi `can_dong_y`, không tạo người; có → hai dòng `consents` đúng phiên bản. `GET /toi` (bật `phap_ly.hoi`): `legal` có khi thiếu đồng ý, mất sau `PUT dong-y-dieu-khoan`; đổi `phien_ban` → có lại; khách, nhân viên, công tắc tắt: không có; `has_password` đúng hai trường hợp; `google` chỉ có khi liên kết. Trang `/dieu-khoan`, `/quyen-rieng-tu` 200 ở hai tiếng, mở được khi xem thử | `PhapLyTest` (mới) |
| 5 | Tải dữ liệu: đủ khoá đã liệt kê, đúng `format`; không có `password`, `two_factor_secret`, `remember_token`, `ip`, endpoint push, `user_id`; không lộ dòng của người khác (tạo hai người); người không có dữ liệu vẫn ra JSON hợp lệ; tên file; ghi `data_requests`; khách 403; lần thứ 4 trong giờ 429 | `XuatDuLieuTest` (mới) |
| 6 | Xin xoá: sai email, thiếu hay sai mật khẩu → 422 đúng ô; tài khoản chỉ Google không cần mật khẩu; khách 403; nhân viên 422; đạt → 202, trạng thái, `data_requests`, push và token bị xoá, thư gửi đúng tiếng và có đường dẫn ký; phiên bị đăng xuất; đăng nhập bằng mật khẩu sau đó → `cho_xoa` | `XoaTaiKhoanTest` (mới) |
| 7 | Huỷ: chữ ký đúng → `GET` hiện nút, `POST` trả về `active`, dòng `canceled`; chữ ký sai, hết hạn (`travelTo` qua `due_at`), sửa mã người dùng → 403; huỷ lần hai → "không còn yêu cầu" | `XoaTaiKhoanTest` |
| 8 | Xoá thật (`travelTo`): chưa tới hạn không xoá; tới hạn → mọi bảng ở danh sách xoá không còn dòng của người này, dòng của người khác còn nguyên; bảng giữ lại còn dòng; `users` đã ẩn danh, email cũ đăng ký lại được; `--thu` không đổi gì; người đã huỷ không bị xoá; lỗi giữa chừng (giả bằng một bảng thiếu quyền hay ném lỗi trong test) → rollback, dòng về `pending`; lịch có `xoa-tai-khoan` | `XoaTaiKhoanTest` |
| 9 | Cổng duyệt: thiếu một mục → lỗi, trạng thái không đổi; nguồn `forbidden` → lỗi; nguồn `unknown` hoặc NULL thiếu `chi_du_kien` → lỗi, có thì đạt; `meta.duyet` lưu đúng, các khoá `meta` cũ còn; nhật ký có `kiem`; người thiếu quyền `content.review` vẫn bị chặn như cũ; test cũ của lượt nhập đạt sau khi sửa lời gọi | `NhapNoiDungTest` (hoặc file test lượt nhập đang có) |
| 10 | Sổ giấy phép: cột số đúng; lọc theo `commercial_use`; CSV có BOM, đủ cột, chữ có dấu phẩy được bọc nháy; Kiểm tra chất lượng: `nguon_chua_ro_quyen` đếm đúng (chỉ mục đang hiện, chưa xoá) | `QuanTriNoiDungTest`, `KiemTraChatLuongTest` |
| 11 | Đo việc học (dữ liệu dựng tay, `travelTo`): loại nhân viên, khách, tài khoản thử, người đã xoá; `d1`, `d7` đúng ở ranh giới (ngày 6 không tính, ngày 7 và 13 tính, ngày 14 không tính); tuần chưa đủ ngày → `null`; hai múi giờ; phễu đúng; `--json` hợp lệ; trang mở với `users.view`, 403 khi thiếu | `DoViecHocTest` (mới) |
| 12 | App: Cài đặt tải dữ liệu (giả `fetch` trả blob, kiểm tên file, 429), xoá (mở, huỷ, lỗi từng ô, có và không có ô mật khẩu, đạt thì hiện khối đã nhận), dòng Google; khách không có khối dữ liệu | `Tuan8.test.tsx` (mới), `taiKhoanDuLieu.test.ts` (mới) |
| 13 | App: dải đồng ý ở Hôm nay chỉ khi có `legal`, bấm thì gọi đúng API và mất dải, lỗi thì báo; `has_password` thiếu trong bản cũ coi là `true`; tiếng Anh | `Tuan8.test.tsx`, test của `taiKhoan` |
| 14 | Trình duyệt (T17, hai cỡ màn hình): đăng ký thiếu ô đồng ý bị chặn; trang điều khoản mở từ trang đăng ký; tài khoản 24 thấy dải và đồng ý được; tài khoản 23 tải được file JSON và xin xoá được (sau đó đăng nhập lại thấy lời báo chờ xoá); nút Google không hiện khi chưa có mã; các spec đang có đạt; Impeccable 0 lỗi | `tuan8.spec.ts` |

## 4. Xong tuần 8 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `nightly` đạt trên MySQL 8.4 và 9.7; Impeccable 0 lỗi; diễn tập đạt.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g3-tuan8`.
4. Báo người dùng tối đa 8 dòng: mười bốn mục tự kiểm kèm số test; việc lệch ở mục 5; hỏi đưa lên `main` (không có migration); việc của người dùng sau khi lên web: đọc hai trang pháp lý, tạo mã Google nếu chưa (mục 13 của `docs/viec-cua-nguoi-dung.md`), chốt người duyệt. Cập nhật `docs/viec-cua-nguoi-dung.md`, `docs/lo-trinh-g3.md`.

## 5. Ghi chú

- **Quyền của nguồn lúc duyệt (1.7):** nguồn trong file chưa có trong Sổ giấy phép thì lượt nhập chưa có `source_id` (nguồn mới chỉ được tạo ở bước Nhập). Khi đó quyền lấy từ `source.license` trong file (`LuotNhap::quyenNguon`); nguồn đã có thì theo Sổ giấy phép.
- **Nhật ký của người học (1.6):** `NhatKy::ghi` chỉ ghi việc của nhân viên, nên `tai_khoan.xin_xoa`, `tai_khoan.huy_xoa` (người làm là chính người học) và `tai_khoan.da_xoa` (lệnh, người làm NULL) ghi thẳng vào `audit_logs` trong `XoaTaiKhoan`.
- **Đồng ý từ dải ở Hôm nay** ghi `source = 'app'`; seeder ghi `'admin'` cho tài khoản thử.
- **Trang Đo việc học** đặt ở nhóm "Người dùng" (quyền `users.view`), không ở "Hệ thống".
- **`datLaiAi` của seeder** chỉ xoá đồng ý AI (`ai_processing`), không xoá đồng ý điều khoản; test seeder sửa theo.
- **Lệnh xoá thật bị lỗi giữa chừng** trả mã thoát 1 (lịch vẫn chạy lại hôm sau).
- **Đường dẫn "Giữ tài khoản"** phải truyền hạn dạng thời điểm (`CarbonImmutable`): số nguyên bị `temporarySignedRoute` hiểu là số giây tính từ bây giờ (test hết hạn bắt được).
- **Khoá `has_password`** làm test cũ `ApiTaiKhoanTest` (không được có chữ "password") hỏng: sửa test thành không có khoá `"password"` và không có mã băm `$2y$`.
- **Kết quả kiểm (04/12, commit `2e5fed7`):** php 19/19, web 10/10 (có `[anh]`), nightly đạt, Impeccable 0 lỗi trên 6 màn mới. Diễn tập đạt: không migration, `app:xoa-tai-khoan --thu` sẽ xoá 0 tài khoản, `app:do-viec-hoc` chạy được trên bản sao dữ liệu thật (3 người học mới trong 30 ngày).
