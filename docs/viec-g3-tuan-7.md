# G3 tuần 7: mục tiêu ngày, chuỗi, xu, huy hiệu, nhắc học (danh sách việc)

Viết 04/12/2026. Nhánh `work/g3-tuan7` (đã có, tách từ `main` ở `cd94e80`). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 7: quyết định đã chốt, chỗ sửa đã ghi tên file và dòng, chữ giao diện hai tiếng đã soạn (mục 1.12), lớp ký VAPID đã viết và thử sẵn. Không dò lại, không tra web (các điều về web push ở 1.9 đã kiểm ngày 04/12).

**Xong tuần này thì có gì:**

- **Mục tiêu ngày** chỉnh được trong Cài đặt; Hôm nay báo khi đã đạt.
- **Chuỗi ngày học** không gãy vì ngày nghỉ theo lịch; **đóng băng chuỗi** mua bằng xu, tự dùng khi lỡ một ngày học.
- **Huy hiệu:** 10 huy hiệu, nhận thì được thưởng xu.
- **Trang Thành tích** (`/app/thanh-tich`): chuỗi, đóng băng, xu và sổ xu gần đây, huy hiệu.
- **Nhắc học** mỗi ngày một lần vào giờ người học chọn, qua email và thông báo của trình duyệt (web push). Mặc định tắt.

**Không làm tuần này:** đổi cách tính xu hay mục tiêu (mục tiêu vẫn đếm thẻ, bài tập không tính: quyết định 29/11); bảng xếp hạng tuần; xu giới thiệu bạn; trang quản trị sửa huy hiệu; nhắc học theo nhiều giờ trong ngày, nhắc khi vắng nhiều ngày; nội dung thông báo riêng từng người đi kèm trong push (push không mang nội dung, xem 1.9); web push cho trang quản trị; gói PHP hay npm mới (không thêm `minishlink/web-push`); sửa `Fsrs.php`, `fsrs.ts`, `tests/chung/*.json`, `tools/hoc/*`, `app/Support/Push/Vapid.php` (trừ khi Pint hay Larastan đòi); đọc, ghi hay cầm khoá; chạy `chuyen-fsrs.yml`, `dich-may.yml`, `dien-goi.yml`; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- `main` ở `cd94e80` (tuần 6, deploy 03/12). Web thật vẫn đang ở **chế độ xem thử**: ai chưa đăng nhập là tài khoản khách dùng chung (`KhachXemThu`). Vitest 643 test; tài khoản thử của test trình duyệt dùng tới số 21.
- **Đã có từ G0, G1, không viết lại:**

| Việc | Ở đâu | Tuần này |
| --- | --- | --- |
| Bảng `user_stats` (`coins_*`, `streak_*`, `freezes_available`), `user_daily_stats` (`goal_met`, `streak_frozen`), `coin_transactions`, `achievements`, `user_achievements`, `push_subscriptions`; cột `user_settings.reminder_time`, `reminder_channels` | `schema.sql` | chỉ thêm một cột (1.2) |
| Xu khi chấm thẻ và làm bài tập, sổ xu | `GhiLuotCham` dòng 204 đến 220, `ghiSoXu` dòng 462; `BaiTap` dòng 552 đến 568 | thêm lý do `streak_freeze`, `achievement` |
| Chuỗi: tính lúc chấm thẻ, ngày nào có ít nhất một thẻ thì tính | `GhiLuotCham::chuoi` dòng 411, `demChuoi` dòng 435; hiện ở `HomNay` dòng 40, `ketQua` dòng 518 | sửa luật (1.4) |
| Mục tiêu ngày: `user_settings.daily_goal` (API nhận 5 đến 500), `goal_met` ghi lúc chấm, thanh tiến độ ở Hôm nay | `CaiDatController` dòng 27, `capNhatNgay` dòng 383 | app chưa có ô chỉnh, chưa đồng bộ khoá này (1.3) |
| 4 huy hiệu trong `seed.sql` dòng 220 (`first_session`, `streak_7`, `streak_30`, `mastered_100`) | chưa có code nào đọc | 1.5 |
| Lịch chạy mỗi phút, hàng đợi chạy bằng tác vụ mỗi phút, thư gửi qua hộp thư alwaysdata | `routes/console.php`, `docs/huong-dan-alwaysdata.md` | thêm một lệnh theo lịch |

- **Fable đã commit sẵn trên nhánh:** `app/Support/Push/Vapid.php` (tạo khoá P-256, khoá công khai dạng trình duyệt cần, JWT ES256, đổi chữ ký DER sang 64 byte) và `tests/Feature/VapidTest.php` (4 test; CI đã chạy). Dùng nguyên, không viết lại.
- Tuần này **có migration** (thêm một cột): cuối tuần chạy `dien-tap` trước khi hỏi đưa lên `main`.
- Chưa rõ hộp thư alwaysdata gói Free cho gửi bao nhiêu thư mỗi ngày: nhắc học qua email có trần mỗi ngày, sửa được trong admin (1.11).

## 1. Quyết định đã chốt

### 1.1 File mới, file sửa

| File | Việc |
| --- | --- |
| `database/migrations/2027_01_05_000001_nhac_hoc.php`, `database/sql/schema.sql`, `database/sql/seed.sql` (6 huy hiệu) | mới, sửa (1.2, 1.5) |
| `config/hoc.php`, `config/push.php`, `phpunit.xml` (`HUY_HIEU=false`) | mới, sửa (1.5, 1.9) |
| `app/Support/Hoc/Chuoi.php`, `HuyHieu.php`, `ThanhTich.php`, `NhacHoc.php` | mới (1.4 đến 1.8) |
| `GhiLuotCham.php` (dòng 63, 204, 411, 435, 518), `HomNay.php` (dòng 38 đến 40, 63, 66), `BaiTap.php` (sau lệnh gọi `ghiNgay`, khoảng dòng 571), `CaiDatHoc.php` | sửa |
| `app/Support/Push/KhoaPush.php`, `GuiPush.php`; `app/Notifications/NhacHocHomNay.php`, `KenhPush.php`; `app/Console/Commands/NhacHoc.php`; `routes/console.php` | mới, sửa (1.8, 1.9) |
| `app/Http/Controllers/Api/V1/ThanhTichController.php`, `NhacHocController.php`; `app/Http/Controllers/TatNhacEmailController.php`; `resources/views/tai-khoan/tat-nhac-email.blade.php`; `routes/api.php`, `routes/web.php`; `lang/vi/api.php`, `lang/en/api.php`, `lang/vi/thu.php`, `lang/en/thu.php` | mới, sửa |
| `app/Filament/Pages/TrangCaiDatHoc.php` (khối Nhắc học) | sửa (1.11) |
| `resources/js/app/state/store.tsx`, `state/taiKhoan.tsx`, `lib/hoc.ts`, `lib/thanhTich.ts` (mới), `lib/nhacHoc.ts` (mới) | sửa, mới (1.3, 1.10) |
| `screens/CaiDat.tsx`, `HomNay.tsx`, `ThanhTich.tsx` (mới), `App.tsx`, `resources/sw/sw.js`, `i18n/vi.ts`, `en.ts` | sửa, mới (1.10, 1.12) |
| `database/seeders/NguoiHocThuSeeder.php` (tài khoản 22), `tests/e2e/tuan7.spec.ts`, `tests/e2e/phien.ts`, test ở mục 3 | sửa, mới |
| `docs/huong-dan-lam-viec.md`, `docs/huong-dan-alwaysdata.md` (một đoạn về nhắc học), `docs/lo-trinh-g3.md`, `docs/viec-cua-nguoi-dung.md` | sửa |

### 1.2 Migration (chỉ thêm)

Mẫu: `2026_12_29_000001_tam_ngung_va_cau_sai.php`. `user_settings.reminded_day INT UNSIGNED NULL`, sau `reminder_channels`, chú thích "đầu ngày (theo múi giờ người học) của lần nhắc gần nhất". Không thêm khoá. `down()` bỏ cột. Cùng nội dung trong `schema.sql`.

### 1.3 Mục tiêu ngày

- Máy chủ không đổi. App: `Settings.dailyGoal: number` (mặc định 20), `DAILY_GOALS = [10, 20, 30, 50, 100]`; `sanitizeSettings` nhận số nguyên 5 đến 500, sai thì 20; thêm vào `tuApi`, `veApi`, `khacNhau` (`daily_goal`).
- Cài đặt: một `Choice` đặt đầu khối `LichHoc` (dòng 171), `legend = caiDat.mucTieuNgay`, kèm dòng mô tả. Lựa chọn là `DAILY_GOALS`; giá trị đang lưu không nằm trong danh sách (vd 15) thì thêm nó vào, xếp tăng.
- Hôm nay (dòng 267): `reviewed_today >= goal` thì sau số đếm thêm ` · ` và `homNay.datMucTieu`.

### 1.4 Chuỗi ngày học và đóng băng

`App\Support\Hoc\Chuoi` (lớp `final`, hàm tĩnh). Hằng: `DONG_BANG_TOI_DA = 2`, `GIA_DONG_BANG = 300`, `NHIN_LAI = 60` (ngày).

**Luật.** Chuỗi là số **ngày có chấm ít nhất một thẻ** trong một dãy không đứt. Một ngày không học **không làm đứt** dãy khi nó là ngày nghỉ theo `study_days` **đang lưu** của người học, hoặc đã được đóng băng (`user_daily_stats.streak_frozen = 1`). Ngày nghỉ và ngày đóng băng không cộng vào số chuỗi. Học vào ngày nghỉ vẫn cộng. Bài tập không tính (như trước).

- `laNgayNghi(int $dauNgay, string $tz, array $ngayHoc): bool`: thứ ISO của ngày đó theo múi giờ người học không có trong `$ngayHoc`.
- `noiLien(int $userId, int $tu, int $den, string $tz, array $ngayHoc): bool`: mọi ngày nằm **giữa** `$tu` và `$den` (không kể hai đầu) đều là ngày nghỉ hoặc đã đóng băng; quá `NHIN_LAI` ngày thì `false`. Một truy vấn lấy các dòng `streak_frozen = 1` trong khoảng.
- `dongBo(User $user): array{streak: int, freezes: int}`: trong một transaction, khoá dòng `user_stats` (`lockForUpdate`). Chưa có dòng, `streak_last_day` null hoặc `streak_current = 0` thì trả 0. Đi từng ngày từ sau `streak_last_day` tới **hôm qua**: ngày nghỉ hoặc đã đóng băng thì qua; ngày học bị lỡ thì **tạm tính** một lượt đóng băng nếu còn, hết lượt (hoặc quá `NHIN_LAI`) thì chuỗi đứt.
  - Đứt: `streak_current = 0`, **không trừ lượt nào** (lượt chỉ bị trừ khi cứu được chuỗi).
  - Không đứt: trừ `freezes_available` đúng số lượt tạm tính, ghi `streak_frozen = 1` cho các ngày đó (chưa có dòng `user_daily_stats` thì thêm dòng toàn số 0). Gọi lại lần nữa không trừ thêm.
- `GhiLuotCham::ghi`: gọi `Chuoi::dongBo($user)` ngay sau `insertOrIgnore` ở dòng 63 (trước khi đọc `$tong`). `chuoi()` (dòng 411) nhận thêm `$ngayHoc`: ngày `$d` nối tiếp ngày cuối `$cuoi` khi `$d === $cuoi` hoặc `Chuoi::noiLien(...)`; không nối thì `$dai = 1`. `demChuoi()` (dòng 435, lượt chấm tới trễ) viết lại: lấy các dòng `user_daily_stats` của 400 ngày trước `$tu`, lùi từng ngày: có thẻ thì cộng, ngày nghỉ hoặc đóng băng thì qua, còn lại thì dừng.
- `HomNay::cua` (dòng 38 đến 40) và `ketQua` (dòng 518): số chuỗi lấy từ `Chuoi::dongBo($user)['streak']`.
- `HomNay::cua` thêm, **chỉ khi khác giá trị trung tính** (như `days[].rest`): `freezes` khi lớn hơn 0; `days[].frozen: true` cho ngày đóng băng; `badges_today` (danh sách mã) khi hôm nay có huy hiệu mới.
- **Người chưa đổi gì** (học mọi ngày, 0 lượt đóng băng): mọi kết quả bằng hệt trước tuần này; `HocApiTest` không sửa.

**Mua đóng băng.** `POST /api/v1/thanh-tich/dong-bang` → `Chuoi::mua(User)`: transaction, khoá `user_stats`; khách xem thử `TuChoiAi('khach_khong_gui', 403)`; đã đủ `DONG_BANG_TOI_DA` thì `TuChoiAi('dong_bang_day', 422)`; `coins_balance < GIA_DONG_BANG` thì `TuChoiAi('khong_du_xu', 422)`. Đạt: trừ `coins_balance` (không đụng `coins_total`), `freezes_available + 1`, một dòng `coin_transactions` (`amount = -300`, `reason = 'streak_freeze'`, `balance_after`). Trả như `GET thanh-tich`.

### 1.5 Huy hiệu

`App\Support\Hoc\HuyHieu`. `config/hoc.php`: `'huy_hieu' => (bool) env('HUY_HIEU', true)`; `phpunit.xml` đặt `HUY_HIEU=false` để các test đang có (xu, kết quả chấm) không đổi; test của huy hiệu tự bật `config(['hoc.huy_hieu' => true])`. Test trình duyệt và web thật chạy mặc định (bật).

- `xet(User $user): list<array{code: string, coins: int}>`: tắt công tắc hoặc khách xem thử thì `[]`. Xét mọi huy hiệu `is_active = 1`, chưa xoá, người này chưa có. Đạt thì `insertOrIgnore` vào `user_achievements`; **chỉ khi dòng được thêm** mới cộng `coins_reward` vào `coins_total`, `coins_balance` và ghi `coin_transactions` (`reason = 'achievement'`, `ref_type = 'achievement'`, `ref_id` = id huy hiệu).
- Giá trị theo `rule.type` (chỉ tính loại nào còn huy hiệu chưa nhận): `sessions` = số `study_sessions` có `done_new + done_review > 0`; `streak` = `streak_longest`; `mastered` = `cards_mastered`; `seen` = `cards_seen`; `goal_days` = số dòng `user_daily_stats` có `goal_met = 1`; `exercises` = tổng `exercise_runs.correct`. Loại lạ thì bỏ qua.
- Gọi ở: cuối `GhiLuotCham::ghi` (trước `return` dòng 222) và trong `BaiTap` ngay sau lệnh gọi `self::ghiNgay(...)` (khoảng dòng 571). Hai kết quả thêm khoá `achievements` **chỉ khi** danh sách khác rỗng. App tuần này không đọc khoá đó: huy hiệu mới hiện ở Hôm nay qua `badges_today`.
- `danhSach(User): list<array>` cho trang Thành tích: `code`, `name`, `description` (chữ Việt trong database, dùng khi app chưa có chữ cho mã đó), `icon`, `coins`, `earned_at` (null khi chưa có), `have` (không vượt `need`), `need`; xếp theo `sort`.
- `seed.sql`: thêm 6 dòng vào lệnh `INSERT INTO achievements` đang có (giữ `ON DUPLICATE KEY`):

| code | name_vi | description_vi | icon | rule | xu | sort |
| --- | --- | --- | --- | --- | --- | --- |
| `seen_100` | Trăm hạt giống | Học 100 thẻ | seed | seen 100 | 50 | 5 |
| `seen_500` | Luống đầy | Học 500 thẻ | leaf | seen 500 | 150 | 6 |
| `seen_1000` | Nghìn mầm xanh | Học 1000 thẻ | flower | seen 1000 | 300 | 7 |
| `goal_7` | Bảy ngày đủ nước | Đạt mục tiêu ngày 7 lần | bud | goal_days 7 | 50 | 8 |
| `exercises_100` | Tay làm vườn | Làm đúng 100 câu bài tập | leaf | exercises 100 | 50 | 9 |
| `streak_100` | Cây cổ thụ | Học 100 ngày liên tiếp | fruit | streak 100 | 500 | 10 |

Hình ở app: `icon` đổi thành mức của `LevelIcon`: seed 0, sprout 1, leaf 2, bud 3, flower 4, fruit 5, tree 5, lạ thì 5.

### 1.6 Trang Thành tích (API)

`App\Support\Hoc\ThanhTich::cua(User): array`, `GET /api/v1/thanh-tich`:

```json
{"data": {
  "coins": {"balance": 120, "total": 480},
  "streak": {"current": 5, "longest": 12, "freezes": 1, "freeze_max": 2, "freeze_price": 300},
  "badges": [{"code": "streak_7", "name": "…", "description": "…", "icon": "sprout", "coins": 50, "earned_at": null, "have": 5, "need": 7}],
  "coin_log": [{"amount": -300, "reason": "streak_freeze", "at": 1764800000}]
}}
```

`streak.current` qua `Chuoi::dongBo`. `coin_log`: 10 dòng `coin_transactions` mới nhất. Trước khi trả, gọi `HuyHieu::xet` (người cũ nhận huy hiệu đã đủ điều kiện ngay lần đầu mở trang).

### 1.7 Nhắc học: cài đặt của người học

`App\Support\Hoc\NhacHoc` và `NhacHocController`. Không đưa vào `UserSetting::cua` (để `toi`, `toi/cai-dat` giữ nguyên).

- `GET /api/v1/nhac-hoc` → `{time: "20:00"|null, email: bool, devices: int, push_key: string, timezone: string}`. `devices` = số dòng `push_subscriptions` của người này; `push_key` = `KhoaPush::lay()['public']`.
- `PUT /api/v1/nhac-hoc` nhận `time` (null hoặc `HH:MM`, phút chỉ `00` hoặc `30`) và `email` (boolean). Lưu `reminder_time`, `reminder_channels` (`['email']` hoặc `[]`; push không lưu ở đây, có máy đăng ký là có push). `time = null` là tắt hẳn mọi nhắc. Khách xem thử: 403 `khach_khong_gui`.
- `POST /api/v1/nhac-hoc/thiet-bi` nhận `endpoint` (chuỗi tối đa 2000), `keys.p256dh`, `keys.auth` (tối đa 255). **Chống gọi tới máy lạ:** `endpoint` phải là `https`, và host thuộc `config('push.dich_vu')`: `fcm.googleapis.com`, đuôi `.push.services.mozilla.com`, `.notify.windows.com`, `.push.apple.com`; không đạt thì 422 `push_khong_nhan`. Ghi đè theo `endpoint_hash` (sha256), gắn về người đang gọi. Mỗi người tối đa 5 máy: quá thì xoá máy cũ nhất. Khách: 403.
- `DELETE /api/v1/nhac-hoc/thiet-bi` nhận `endpoint`: xoá dòng của chính mình.
- `GET /api/v1/nhac-hoc/noi-dung` → `{title, body, url}` theo tiếng của người gọi: service worker gọi khi nhận push. `NhacHoc::noiDung(User)`: `title = 'Lernbuch'`; `body` ghép từ `thu.nhac_hoc.*`: chuỗi (qua `dongBo`) từ 2 trở lên thì câu `giu_chuoi`; có thẻ đến hạn thì câu `den_han`, không có thì `tu_moi`; `url = '/app/hom-nay'`.

### 1.8 Nhắc học: gửi

- Lệnh `app:nhac-hoc {--thu : chỉ đếm, không gửi}` (mẫu cách viết lệnh và in số liệu: `DichMay.php`), lịch `Schedule::command('app:nhac-hoc')->everyTenMinutes()->withoutOverlapping(15)->name('nhac-hoc')`.
- Chọn người: `reminder_time` khác null; tài khoản `status = 'active'`, đã xác minh email, không phải khách; có kênh email hoặc có ít nhất một máy đăng ký. Với từng người (theo lô 500), theo múi giờ của họ:
  1. Tới giờ: `0 <= phút hiện tại - phút nhắc < 60`.
  2. Hôm nay không phải ngày nghỉ (`Chuoi::laNgayNghi`).
  3. Hôm nay chưa chấm thẻ nào (`reviews + new_cards = 0`).
  4. Giành lượt: `UPDATE user_settings SET reminded_day = <đầu hôm nay> WHERE user_id = ? AND (reminded_day IS NULL OR reminded_day < <đầu hôm nay>)`; không đổi dòng nào thì bỏ qua (đã nhắc).
- Gửi `App\Notifications\NhacHocHomNay` (`ShouldQueue`, mẫu `TraLoiHoTro.php`): `via()` trả `['mail']` khi có kênh email và chưa chạm trần, cộng `KenhPush::class` khi có máy đăng ký.
  - Thư: tiêu đề `thu.nhac_hoc.tieu_de`, các câu của `NhacHoc::noiDung`, nút `nut` tới `/app/hom-nay`, dòng `loi_cuoi`, dòng `tat` kèm đường dẫn có chữ ký; tiêu đề thư `List-Unsubscribe: <đường dẫn đó>`.
  - Trần thư mỗi ngày: `CaiDatHoc::nhac()['email_moi_ngay']`, đếm bằng `Cache` theo ngày UTC (`nhac-hoc:email:Y-m-d`, giữ 2 ngày).
  - Công tắc chung `CaiDatHoc::nhac()['bat']`: tắt thì lệnh không làm gì.
- `--thu`: không giành lượt, không gửi; in số người xét, tới giờ, sẽ gửi email, sẽ gửi push, bị loại theo từng lý do.
- **Tắt email không cần đăng nhập:** `GET /nhac-hoc/tat-email/{user}` (route có chữ ký, `URL::signedRoute`, không hết hạn) hiện trang hỏi lại với một nút; `POST` cùng đường dẫn (cũng kiểm chữ ký, bỏ kiểm CSRF cho riêng route này) bỏ `email` khỏi `reminder_channels` rồi hiện câu đã tắt. Chữ ký sai: 403. Trang dùng bố cục của `resources/views/tai-khoan/`.

### 1.9 Web push (kiểm 04/12)

Push **không mang nội dung**: máy chủ chỉ gửi một yêu cầu rỗng có chữ ký VAPID tới `endpoint`; service worker nhận sự kiện `push` rồi tự hỏi `GET /api/v1/nhac-hoc/noi-dung`. Nhờ vậy không cần mã hoá nội dung (RFC 8291) và không cần gói ngoài.

- `KhoaPush::lay(): array{public: string, pem: string}`: đọc dòng `settings` tên `push.vapid` (`value` = `{"public": "...", "private": "<Crypt::encryptString(pem)>"}`, `is_secret = 1`). Chưa có, hoặc giải mã không được: `Vapid::taoKhoa()` rồi lưu (`insertOrIgnore` rồi đọc lại, để hai request cùng lúc dùng chung một khoá). Không ai cầm khoá này: nó sinh ra và nằm trên máy chủ.
- `GuiPush::gui(stdClass $dangKy): string` trả `'ok'`, `'het'`, `'loi'`. `Http::timeout(8)->withHeaders([...])->send('POST', $endpoint)` thân rỗng, tiêu đề: `TTL: 43200`, `Urgency: normal`, `Authorization: Vapid::tieuDe($jwt, $public)`. JWT: `Vapid::jwt($pem, Vapid::goc($endpoint), config('push.lien_he'), now)`, nhớ bằng `Cache` 1 giờ theo từng gốc (Apple yêu cầu không ký lại quá một lần mỗi giờ). Mã 200, 201, 202: `ok`. Mã 400, 401, 403, 404, 410: xoá dòng đăng ký, trả `het`. Còn lại và lỗi mạng: ghi log, trả `loi`. Kiểm host như ở 1.7 trước khi gửi.
- `config/push.php`: `'dich_vu' => [...]` (1.7), `'lien_he' => env('PUSH_LIEN_HE', 'mailto:'.env('MAIL_FROM_ADDRESS', 'hello@example.com'))`.
- `KenhPush::send($notifiable, $notification)`: gọi `GuiPush::gui` cho từng máy của người đó; không ném lỗi.
- `resources/sw/sw.js`, thêm hai trình nghe (dùng `voiHan` và `DAU_API` đang có):
  - `push`: `event.waitUntil` một hàm: nội dung mặc định `{title: 'Lernbuch', body: 'Time to study · Đến giờ học', url: '/app/hom-nay'}`; thử `voiHan(fetch('/api/v1/nhac-hoc/noi-dung', {headers: DAU_API, credentials: 'same-origin'}), 5000)`, trả 200 thì dùng `data` của nó; lỗi gì cũng giữ mặc định; **luôn** gọi `self.registration.showNotification(title, {body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', tag: 'nhac-hoc', data: {url}})` (Safari thu quyền nếu nhận push mà không hiện thông báo).
  - `notificationclick`: đóng thông báo; có cửa sổ của app đang mở thì `focus()` và `navigate(url)`, không có thì `clients.openWindow(url)`.
- Điều cần biết để viết chữ trợ giúp: iPhone, iPad chỉ nhận web push khi app đã thêm vào Màn hình chính (iOS 16.4 trở lên); Chrome, Edge, Firefox trên máy tính và Android nhận ngay trong trình duyệt.

### 1.10 App

- `lib/thanhTich.ts`: kiểu của 1.6. `lib/nhacHoc.ts`: `hoTroPush()` (`serviceWorker`, `PushManager`, `Notification` đều có), `batPush(khoa)`, `tatPush()`:
  - `batPush`: `Notification.requestPermission()` khác `'granted'` → `'bi-chan'`; `navigator.serviceWorker.getRegistration()` không có → `'khong-ho-tro'` (không dùng `serviceWorker.ready`: lúc dev và trong test trình duyệt không có service worker, lời hứa đó không bao giờ xong); đăng ký cũ có `applicationServerKey` khác `khoa` thì `unsubscribe()` trước; `pushManager.subscribe({userVisibleOnly: true, applicationServerKey})`; `POST nhac-hoc/thiet-bi` với `toJSON()`; lỗi → `'loi'`; đạt → `'bat'`.
  - `tatPush`: `unsubscribe()` rồi `DELETE nhac-hoc/thiet-bi`.
- **Cài đặt**, khối mới `NhacHocPhan` sau `LichHoc`, chỉ khi `theoTaiKhoan`: tiêu đề `caiDat.nhacHoc`, dòng mô tả; ô đánh dấu Email (`caiDat.nhacEmail` kèm địa chỉ); nút bật tắt `caiDat.nhacPush` (`aria-pressed`; đang bật khi máy này có đăng ký); ô chọn giờ gốc của trình duyệt (`<select>`, 05:00 đến 23:30 cách 30 phút) có nhãn `caiDat.nhacGio`, kèm `caiDat.nhacMuiGio`. Bật kênh đầu tiên khi chưa có giờ thì đặt 20:00; tắt cả hai kênh thì gửi `time: null`. Trạng thái `khong-ho-tro`, `bi-chan`, `loi` hiện câu tương ứng (`role="status"`). Mở khối mà máy này đang có đăng ký thì `POST` lại một lần (làm mới).
- **Hôm nay:** chuỗi và xu (dòng 63 đến 70) thành một `Link` tới `/thanh-tich` (`inline-flex min-h-11 items-center`, cuối có `span.sr-only` `homNay.xemThanhTich`); `badges_today` thì thêm dòng `homNay.huyHieuMoi` (tên theo mã, nối bằng dấu phẩy) là link tới Thành tích, đặt trong `ThemHomNay`; hôm qua có `frozen` thì dòng `homNay.dongBang`; dải 14 ngày: ngày `frozen` đọc là `homNay.ngayDongBang` (cách làm như `rest` của tuần 5).
- **Thành tích** (`screens/ThanhTich.tsx`, route `thanh-tich` trong `ShellLayout`, không thêm vào thanh điều hướng): `Sheet` rộng tối đa 720px, `h1` `thanhTich.tieuDe`, ba phần chia bằng `border-t`: Chuỗi (hiện tại, dài nhất, đóng băng `n/2`, mô tả, nút mua; khách xem thử không có nút; nút tắt khi đủ lượt hoặc thiếu xu, kèm câu lý do); Xu (số dư, tổng, 10 dòng gần đây: lý do, số có dấu, ngày); Huy hiệu (danh sách `ul`: hình `LevelIcon`, tên, mô tả, thưởng, "Đã nhận {ngày}" hoặc `{co}/{can}`; huy hiệu chưa nhận chữ `text-ink-2`). Tên huy hiệu lấy `t('huyHieu.<mã>.ten')`; mã app chưa có chữ thì dùng `name`, `description` của API. Mua xong: cập nhật tại chỗ, báo `thanhTich.daMua` (`role="status"`), gọi `quenDaTai()`.

### 1.11 Quản trị

`CaiDatHoc::nhac(): array{bat: bool, email_moi_ngay: int}` và `luuNhac()`, dòng `settings` tên `hoc.nhac_hoc`, mặc định `bat = true`, `email_moi_ngay = 100` (0 đến 2000). `TrangCaiDatHoc`: thêm `Section::make('Nhắc học')` với một `Toggle` và một `TextInput` số; lưu thì ghi nhật ký như hai khối đang có.

### 1.12 Chữ giao diện

App (`vi.ts`, `en.ts`):

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `homNay.datMucTieu` | Đã đạt mục tiêu hôm nay | Daily goal reached |
| `homNay.xemThanhTich` | Xem thành tích | See achievements |
| `homNay.huyHieuMoi` | Huy hiệu mới: {ten} | New badge: {ten} |
| `homNay.dongBang` | Hôm qua chuỗi được giữ nhờ một lượt đóng băng. | A streak freeze kept your streak yesterday. |
| `homNay.ngayDongBang` | đóng băng | frozen |
| `caiDat.mucTieuNgay` | Mục tiêu mỗi ngày | Daily goal |
| `caiDat.mucTieuNgayMoTa` | Số thẻ chấm mỗi ngày, cả ôn và từ mới. Bài tập không tính. | Cards graded per day, reviews and new words. Exercises do not count. |
| `caiDat.nhacHoc` | Nhắc học | Study reminders |
| `caiDat.nhacHocMoTa` | Mỗi ngày nhắc một lần vào giờ bạn chọn. Không nhắc vào ngày nghỉ và khi hôm đó bạn đã học. | One reminder a day at the time you choose. None on rest days or once you have studied that day. |
| `caiDat.nhacEmail` | Email tới {email} | Email to {email} |
| `caiDat.nhacPush` | Thông báo trên máy này | Notifications on this device |
| `caiDat.nhacGio` | Giờ nhắc | Reminder time |
| `caiDat.nhacMuiGio` | Theo múi giờ {tz}. | In the {tz} time zone. |
| `caiDat.nhacKhongHoTro` | Trình duyệt này chưa nhận được thông báo. Trên iPhone, iPad: thêm Lernbuch vào Màn hình chính rồi mở từ đó. | This browser cannot receive notifications yet. On iPhone and iPad, add Lernbuch to the Home Screen and open it from there. |
| `caiDat.nhacBiChan` | Bạn đã chặn thông báo của trang này. Mở lại trong phần cài đặt trang của trình duyệt. | Notifications are blocked for this site. Allow them in the browser's site settings. |
| `caiDat.nhacLoi` | Chưa bật được thông báo. Thử lại sau. | Could not turn notifications on. Try again later. |
| `thanhTich.tieuDe` | Thành tích | Achievements |
| `thanhTich.chuoi` | Chuỗi ngày học | Study streak |
| `thanhTich.chuoiHienTai` | Hiện tại: {n} ngày | Current: {n} day\|\|Current: {n} days |
| `thanhTich.chuoiDaiNhat` | Dài nhất: {n} ngày | Longest: {n} day\|\|Longest: {n} days |
| `thanhTich.dongBang` | Đóng băng chuỗi | Streak freeze |
| `thanhTich.dongBangMoTa` | Lỡ một ngày học thì một lượt đóng băng tự giữ chuỗi cho bạn. Ngày nghỉ theo lịch không cần đóng băng. | If you miss a study day, one freeze keeps your streak automatically. Rest days in your schedule need no freeze. |
| `thanhTich.dongBangCo` | Đang có {n}/{toiDa} lượt | You have {n} of {toiDa} |
| `thanhTich.mua` | Mua 1 lượt ({gia} xu) | Buy 1 freeze ({gia} coins) |
| `thanhTich.daMua` | Đã mua một lượt đóng băng. | Streak freeze bought. |
| `thanhTich.khongDuXu` | Chưa đủ xu. | Not enough coins. |
| `thanhTich.daDay` | Bạn đã có tối đa số lượt. | You already hold the maximum. |
| `thanhTich.xu` | Xu | Coins |
| `thanhTich.soDu` | Đang có {n} xu, đã nhận tổng cộng {tong} xu. | Balance: {n}. Earned in total: {tong}. |
| `thanhTich.ganDay` | Gần đây | Recent |
| `thanhTich.lyDoStudy` | Học thẻ | Studying cards |
| `thanhTich.lyDoExercise` | Bài tập | Exercises |
| `thanhTich.lyDoAchievement` | Huy hiệu | Badge |
| `thanhTich.lyDoFreeze` | Đóng băng chuỗi | Streak freeze |
| `thanhTich.lyDoKhac` | Khác | Other |
| `thanhTich.huyHieu` | Huy hiệu | Badges |
| `thanhTich.thuong` | +{n} xu | +{n} coin\|\|+{n} coins |
| `thanhTich.daNhan` | Đã nhận {ngay} | Earned {ngay} |

Huy hiệu, nhóm `huyHieu.<mã>` với `ten` và `moTa`:

| Mã | ten (vi / en) | moTa (vi / en) |
| --- | --- | --- |
| `first_session` | Gieo hạt / Seed sown | Học phiên đầu tiên / Study your first session |
| `streak_7` | Một tuần tưới cây / A week of watering | Học 7 ngày liên tiếp / Study 7 days in a row |
| `streak_30` | Vườn xanh / Green garden | Học 30 ngày liên tiếp / Study 30 days in a row |
| `streak_100` | Cây cổ thụ / Old oak | Học 100 ngày liên tiếp / Study 100 days in a row |
| `mastered_100` | Mùa gặt đầu / First harvest | 100 thẻ đạt mức Thành thạo / Bring 100 cards to Mastered |
| `seen_100` | Trăm hạt giống / A hundred seeds | Học 100 thẻ / Learn 100 cards |
| `seen_500` | Luống đầy / Full beds | Học 500 thẻ / Learn 500 cards |
| `seen_1000` | Nghìn mầm xanh / A thousand sprouts | Học 1000 thẻ / Learn 1000 cards |
| `goal_7` | Bảy ngày đủ nước / Seven days well watered | Đạt mục tiêu ngày 7 lần / Reach your daily goal on 7 days |
| `exercises_100` | Tay làm vườn / Gardener's hands | Làm đúng 100 câu bài tập / Answer 100 exercise questions correctly |

Máy chủ. `lang/*/api.php`: `khong_du_xu` (Chưa đủ xu. / Not enough coins.), `dong_bang_day` (Bạn đã có tối đa số lượt đóng băng. / You already hold the maximum number of streak freezes.), `push_khong_nhan` (Địa chỉ nhận thông báo không hợp lệ. / This notification address is not accepted.). `lang/*/thu.php`, nhóm `nhac_hoc`:

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `tieu_de` | Đến giờ học tiếng Đức | Time for your German |
| `giu_chuoi` | Học hôm nay để giữ chuỗi :n ngày. | Study today to keep your :n-day streak. |
| `den_han` | Có :n thẻ đang chờ ôn. | Cards waiting for review: :n. |
| `tu_moi` | Dành vài phút cho từ mới hôm nay nhé. | Take a few minutes for new words today. |
| `nut` | Học ngay | Study now |
| `loi_cuoi` | Bạn nhận thư này vì đã bật nhắc học qua email trong Cài đặt của Lernbuch. | You get this email because email reminders are on in your Lernbuch settings. |
| `tat` | Tắt nhắc học qua email: :link | Turn off email reminders: :link |
| `trang_hoi` | Tắt nhắc học qua email cho :email? | Turn off email reminders for :email? |
| `trang_nut` | Tắt nhắc học qua email | Turn off email reminders |
| `trang_xong` | Đã tắt. Bạn bật lại được trong Cài đặt của app. | Done. You can turn them back on in the app Settings. |

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: máy chủ, phần chuỗi, xu, huy hiệu

- [x] **T1. Migration, `schema.sql`, `config/hoc.php`, `phpunit.xml`.** 1.2, 1.5.
- [x] **T2. `Chuoi`** (`laNgayNghi`, `noiLien`, `dongBo`), sửa `GhiLuotCham`, `HomNay`. 1.4.
- [x] **T3. Mua đóng băng.** 1.4.
- [x] **T4. `HuyHieu`, 6 dòng `seed.sql`,** gọi ở `GhiLuotCham` và `BaiTap`. 1.5.
- [x] **T5. `ThanhTich`, `ThanhTichController`, route.** 1.6.
- [x] **Đẩy đợt 1.**

### Đợt 2: máy chủ, phần nhắc học

- [x] **T6. `NhacHoc`, `NhacHocController`** (cài đặt, nội dung). 1.7.
- [x] **T7. `config/push.php`, `KhoaPush`, `GuiPush`, API thiết bị.** 1.7, 1.9.
- [x] **T8. `NhacHocHomNay`, `KenhPush`, lệnh `app:nhac-hoc`, lịch, trang tắt email.** 1.8. Test `HangDoiTest` so `schedule:list` bằng regex: thêm việc mới không được làm nó hỏng.
- [x] **T9. Quản trị.** 1.11.
- [x] **Đẩy đợt 2.**

### Đợt 3: app

- [x] **T10. `dailyGoal` ở store và tài khoản, ô Mục tiêu ở Cài đặt.** 1.3.
- [x] **T11. Hôm nay.** 1.10.
- [x] **T12. Trang Thành tích.** 1.10.
- [x] **T13. `lib/nhacHoc.ts`, khối Nhắc học ở Cài đặt.** 1.10.
- [x] **T14. `sw.js`: `push`, `notificationclick`.** 1.9.
- [x] **Đẩy đợt 3.**

### Đợt 4: kiểm

- [x] **T15. Tài khoản 22.** `SO_TAI_KHOAN_HOC = 22`; hằng mới `TAI_KHOAN_TUAN_7 = [22]`: mỗi lần chạy seeder xoá `user_settings`, `card_progress`, `user_daily_stats`, `review_logs`, `study_sessions`, `coin_transactions`, `user_achievements`, `push_subscriptions` của nó, rồi đặt `user_stats` về `coins_balance = 400`, `coins_total = 400`, các cột khác 0 hoặc null. `NguoiHocThuSeederTest` 44 → 46.
- [x] **T16. Test trình duyệt** `tests/e2e/tuan7.spec.ts`, tài khoản 22 của mỗi cỡ màn hình, chạy nối tiếp. Mẫu axe: `tuan6.spec.ts`. (a) Cài đặt: chọn mục tiêu 10, tải lại vẫn giữ; Hôm nay ghi `0/10 thẻ`. (b) Cài đặt, Nhắc học: đánh dấu Email, chọn 19:30, tải lại vẫn giữ; bấm "Thông báo trên máy này" thì hiện một câu trạng thái, không lỗi trang (test trình duyệt không có service worker); axe. (c) Thành tích: 400 xu, đóng băng 0/2; mua một lượt: 1/2, còn 100 xu, sổ xu có dòng "Đóng băng chuỗi" −300; nút mua tắt và có câu "Chưa đủ xu."; axe; không tràn ngang. (d) Học một phiên Flashcard, chấm 2 thẻ rồi thoát; Hôm nay: "Chuỗi 1 ngày", dòng "Huy hiệu mới: Gieo hạt"; mở Thành tích: Gieo hạt "Đã nhận", xu tăng 20 cộng xu của hai thẻ; axe ở Hôm nay.
- [x] **T17. Tài liệu.** `huong-dan-lam-viec.md`: bảng "Có thêm từ tuần 7 của G3", bẫy mới. `huong-dan-alwaysdata.md`: một đoạn "Nhắc học" (lệnh theo lịch, công tắc và trần thư trong admin, khoá VAPID tự sinh trong bảng `settings`, đổi `APP_KEY` thì khoá sinh lại và mọi máy phải bật lại thông báo). `phien.ts`: tài khoản 22.
- [x] **Đẩy đợt 4**, thông điệp có `[anh]`. CI xanh rồi chạy bộ dò Impeccable và `nightly`. (04/12: CI xanh 19/19 + 10/10 ở `330112b`; Impeccable 177 trang, 0 lỗi; nightly đạt.)
- [x] **T18. Diễn tập:** `gh workflow run dien-tap.yml --ref work/g3-tuan7 -f lenh="app:nhac-hoc --thu"`. Đọc báo cáo: cột mới được thêm, không bảng nào đổi số dòng ngoài `migrations` (và `achievements` thêm 6 nếu bước seed chạy trong diễn tập), lệnh thử in số liệu và không gửi gì, các trang trả 200. (04/12: migration 29 ms; chỉ `migrations` 23 → 24, bước diễn tập không chạy `seed.sql` nên `achievements` không đổi; lệnh thử xét 0 người vì web thật chưa ai bật nhắc học; 6 trang đều 200.)

## 3. Tự kiểm tuần 7 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Migration lên, xuống sạch; `schema.sql` khớp; `seed.sql` chạy hai lần vẫn 10 huy hiệu, 4 dòng cũ không đổi | test schema và seed có sẵn |
| 2 | Chuỗi, từng ca: (a) học hai ngày liền, hôm sau chưa học: 2; lỡ một ngày, 0 lượt: 0, học lại: 1. (b) như (a) có 1 lượt: vẫn 2, còn 0 lượt, ngày lỡ có `streak_frozen`; học tiếp: 3; gọi `dongBo` lần nữa không trừ thêm. (c) lịch thứ Hai đến thứ Sáu: học thứ Sáu, xem thứ Hai: giữ, không tốn lượt; học thứ Hai: cộng 1. (d) lỡ hai ngày học, có 1 lượt: đứt, **lượt còn nguyên**. (e) lỡ hai ngày, có 2 lượt: giữ, còn 0. (f) học vào ngày nghỉ: cộng 1. (g) lượt chấm tới trễ cho ngày cũ: đếm lại đúng qua ngày nghỉ và ngày đóng băng. (h) cùng một lúc, hai múi giờ cho hai kết quả. (i) vắng quá 60 ngày toàn ngày nghỉ: đứt. (k) người mặc định: `HocApiTest`, `HomNayBoSungTest` không sửa vẫn đạt | `ChuoiTest` (mới) |
| 3 | Mua đóng băng: đủ xu thì trừ 300, cộng 1 lượt, sổ xu đúng `balance_after`, `coins_total` không đổi; thiếu xu 422 `khong_du_xu`; đủ 2 lượt 422 `dong_bang_day`; khách 403; hai request liền nhau không trừ quá số dư | `ChuoiTest` |
| 4 | Huy hiệu (test tự bật công tắc): mỗi loại luật đạt đúng ngưỡng thì nhận, dưới ngưỡng thì chưa; nhận một lần, thưởng một lần dù gọi `xet` nhiều lần; sổ xu có dòng `achievement`; kết quả chấm thẻ và bài tập có `achievements` chỉ khi có huy hiệu mới; công tắc tắt, khách xem thử, huy hiệu `is_active = 0`, luật lạ: không nhận gì, không lỗi | `HuyHieuTest` (mới) |
| 5 | `GET thanh-tich`: đủ khoá, `have` không vượt `need`, sổ xu 10 dòng mới nhất, không lộ dữ liệu người khác; Hôm nay: `freezes`, `days[].frozen`, `badges_today` chỉ có khi áp dụng | `ThanhTichApiTest` (mới), `HomNayBoSungTest` |
| 6 | Cài đặt nhắc học: lưu và đọc lại; `time` sai dạng, phút 15, `email` không phải boolean: 422; `time = null` giữ kênh nhưng không ai được nhắc; khách 403; người khác không đọc, không sửa được | `NhacHocApiTest` (mới) |
| 7 | Thiết bị: đăng ký, đăng ký lại cùng `endpoint` không nhân đôi và chuyển về người mới gọi; máy thứ 6 đẩy máy cũ nhất ra; `endpoint` là `http`, host lạ, host giả đuôi (`fcm.googleapis.com.evil.test`), địa chỉ IP: 422 `push_khong_nhan`; xoá chỉ xoá của mình | `NhacHocApiTest` |
| 8 | `KhoaPush`: lần đầu sinh khoá, lần sau trả đúng khoá đó; `value` không chứa PEM dạng đọc được; dòng hỏng thì sinh lại. `GuiPush` (`Http::fake`): thân rỗng, đủ ba tiêu đề, JWT xác minh được bằng khoá công khai, `aud` đúng gốc; 201 `ok`; 404, 410, 403 xoá dòng và trả `het`; 500 và lỗi mạng trả `loi`, dòng còn; JWT dùng lại trong một giờ | `PushTest` (mới) |
| 9 | Lệnh nhắc (`Notification::fake`, `travelTo`): đúng giờ thì gửi một lần, chạy lại trong ngày không gửi nữa; trước giờ và sau giờ quá 60 phút không gửi; ngày nghỉ, đã học hôm nay, tài khoản khoá, chưa xác minh, khách, công tắc tắt: không gửi; kênh đúng theo cài đặt (chỉ email, chỉ push, cả hai); chạm trần thư thì chỉ còn push; hai múi giờ; `--thu` không gửi, không ghi `reminded_day`; lịch có `nhac-hoc` | `NhacHocLenhTest` (mới) |
| 10 | Thư: tiêu đề và câu chữ theo tiếng của người nhận (vi, en), có đường dẫn tắt và `List-Unsubscribe`. Trang tắt: chữ ký đúng thì `GET` hiện nút, `POST` bỏ kênh email; chữ ký sai hoặc sửa mã người dùng: 403; `noi-dung` trả đúng câu theo chuỗi và số thẻ đến hạn | `NhacHocLenhTest`, `NhacHocApiTest` |
| 11 | Quản trị: lưu công tắc và trần, giá trị ngoài khoảng bị từ chối, có nhật ký, thiếu quyền 403 | `CaiDatHocTest` |
| 12 | App: `dailyGoal` qua `sanitizeSettings`, `tuApi`, `veApi`, `khacNhau`; ô Mục tiêu có giá trị lạ đang lưu; Hôm nay: đạt mục tiêu, link Thành tích, huy hiệu mới, dòng đóng băng, người chưa có gì thì không thêm dòng nào | test của `store`, `taiKhoan`, `Tuan7.test.tsx` (mới) |
| 13 | Thành tích: ba phần đủ số; mua được, thiếu xu, đủ lượt, lỗi máy chủ; khách không có nút; mã huy hiệu lạ dùng chữ của API; tiếng Anh | `Tuan7.test.tsx` |
| 14 | Nhắc học ở Cài đặt (giả `Notification`, `navigator.serviceWorker`, `PushManager`): bật email đặt giờ 20:00; đổi giờ; tắt hết gửi `time: null`; push: bật gửi `thiet-bi`, bị chặn, không hỗ trợ, khoá đổi thì đăng ký lại, tắt gửi `DELETE`; khách không có khối này | `Tuan7.test.tsx`, `nhacHoc.test.ts` (mới) |
| 15 | Service worker: nạp `resources/sw/sw.js` vào một `self` giả rồi gọi trình nghe `push`: máy chủ trả 200 thì hiện đúng tiêu đề và câu; 401, lỗi mạng, quá 5 giây vẫn hiện thông báo mặc định; `notificationclick` mở hoặc chuyển tới đúng đường dẫn | `tests/js/swPush.test.ts` (mới) |
| 16 | Trình duyệt: T16 đạt ở hai cỡ màn hình; các spec đang có đạt; Impeccable 0 lỗi; diễn tập đạt | `tuan7.spec.ts`, báo cáo `dien-tap` |

## 4. Xong tuần 7 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `nightly` đạt trên MySQL 8.4 và 9.7; Impeccable 0 lỗi; diễn tập đạt.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g3-tuan7`.
4. Báo người dùng tối đa 8 dòng: mười sáu mục tự kiểm kèm số test; số liệu diễn tập; việc lệch ở mục 5; hỏi đưa lên `main` (có migration thêm 1 cột nên deploy tự sao lưu trước); việc của người dùng sau khi lên web: bật thử nhắc học trên điện thoại của mình, xem `/admin` → Cài đặt học → Nhắc học. Cập nhật `docs/viec-cua-nguoi-dung.md`, `docs/lo-trinh-g3.md`.

## 5. Ghi chú

Mỗi quyết định tự chọn ngoài file này ghi một dòng ở đây: ngày, việc, chọn gì, vì sao.

- 04/12 (Fable): web push không mang nội dung, service worker tự hỏi câu chữ. Lý do: môi trường làm việc không cài được gói Composer mới, và mã hoá nội dung push tự viết thì khó kiểm. Đổi lại, máy đang mất mạng lúc nhận push chỉ hiện câu mặc định hai tiếng.
- 04/12 (Fable): khoá VAPID tự sinh trên máy chủ, lưu mã hoá trong bảng `settings`. Không ai phải tạo hay nhập khoá; khoá đi theo bản sao lưu database và chỉ giải mã được bằng `APP_KEY` của máy chủ.
- 04/12 (Fable): `endpoint` của máy đăng ký chỉ nhận host của bốn dịch vụ push lớn, vì máy chủ sẽ gửi yêu cầu tới địa chỉ do người dùng đưa.
- 04/12 (Fable): ngày nghỉ tính theo lịch đang lưu lúc xét, không lưu lịch sử lịch học. Người đổi lịch thì các ngày lỡ chưa xét được tính theo lịch mới.
- 04/12 (Fable): lượt đóng băng chỉ bị trừ khi cứu được chuỗi; lỡ nhiều ngày hơn số lượt thì chuỗi đứt và lượt giữ nguyên.
- 04/12 (Fable): đóng băng 300 xu, giữ tối đa 2 lượt. Người học 20 thẻ Flashcard mỗi ngày nhận khoảng 100 xu, tức khoảng ba ngày học cho một lượt.
- 04/12 (Fable): huy hiệu tắt trong `phpunit.xml` (như lịch FSRS: Pest mặc định chạy luật cũ), để hàng trăm phép so xu và kết quả chấm đang có không phải sửa.
- 04/12 (Fable): nhắc học không gửi khi hôm đó đã chấm ít nhất một thẻ, kể cả khi chưa đạt mục tiêu. Mỗi ngày tối đa một lần nhắc, không nhắc bù quá 60 phút sau giờ đã chọn.
- 04/12 (Fable): cài đặt nhắc học có API riêng, không nằm trong `toi/cai-dat`, vì push là chuyện của từng máy và để các test đang so nguyên khối cài đặt không đổi.
- 04/12 (Fable): khách xem thử (tài khoản dùng chung) không nhận huy hiệu, không mua đóng băng, không bật nhắc học.
- 04/12 (Opus): các khoá thêm vào kết quả bài tập (`achievements`) đặt đầu mảng; chỉ có khi có huy hiệu mới, test đang có không thấy.
- 04/12 (Opus): `Chuoi::demLai` thay `GhiLuotCham::demChuoi` (lượt chấm tới trễ), đặt trong `Chuoi` cho cùng chỗ với luật ngày nghỉ, đóng băng.
- 04/12 (Opus): `api.xoa` nhận thêm thân (tuỳ chọn) để `DELETE nhac-hoc/thiet-bi` gửi `endpoint`.
- 04/12 (Opus): giờ nhắc chỉ hiện ô chọn khi đã bật một kênh; bỏ kênh cuối cùng thì gửi `time: null`.
- 04/12 (Opus): ba test cũ sửa cách tìm (không đổi điều kiểm): `Tuan5.test.tsx`, `taiKhoan.test.tsx`, `tuan5.spec.ts` khoanh ô số trong nhóm vì Cài đặt có thêm nhóm Mục tiêu mỗi ngày; `tai-khoan-app.spec.ts` tìm "Máy này" đúng chữ vì có thêm nút "Thông báo trên máy này"; `CaiDat.test.tsx` chờ nút cài app 5 giây như mục 0 của tuần 5 đã dặn.

