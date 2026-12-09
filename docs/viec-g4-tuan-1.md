# G4 tuần 1: Quyền lợi theo gói ở máy chủ và quản trị (danh sách việc)

Viết 09/12/2026, sau khi cổng G5 đã lên `main` (`d9bbb2b`). Nhánh `work/g4-tuan1` (đã tạo từ `work/cong-g5`, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 1: quyết định đã chốt, luật khoá, API, quản trị, test. Không dò lại, không tra web. Chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng.

**Xong tuần này thì có gì:**

- Máy chủ biết **gói của một người** (gói, bậc, hạn, 13 quyền lợi) và trả nó ở `GET toi`.
- Máy chủ **từ chối** (403, mã `can_goi`) khi người có gói không đủ mở một nội dung bị khoá, học bằng chế độ không có trong gói, hay tải về máy khi gói không có học offline.
- Quản trị: sửa giá và quyền lợi của từng gói; xem trước việc tắt công tắc "mở đủ chức năng"; cấp và thu hồi gói bằng tay; đặt nội dung là Free hay Premium, từng dòng hoặc hàng loạt.

**Công tắc `plans.open_access` vẫn bật**, nên sau deploy **không người học nào thấy gì khác**. Đây là yêu cầu cứng: khi công tắc bật, mọi câu trả lời API giống hệt hôm nay (trừ khoá `plan` mới ở `GET toi`), và không có truy vấn thừa ở các route học.

**Không làm tuần này:** dấu khoá, màn mời nâng cấp, "Gói của tôi" trong app (tuần 2); cờ `locked` trong các danh sách (tuần 2, đi cùng app); lọc gợi ý ở Hôm nay và bản đồ lộ trình theo gói (tuần 2); đặt lại số hạn mức và giá (chờ quyết định 1, 3); đơn hàng, thanh toán, model cho `orders`, `payments` và 7 bảng còn lại (tuần 3); nút **tắt** công tắc (chỉ xem trước; nút tắt mở ở cổng mở bán); áp gói cho động từ, Điền câu, Viết câu, tra từ, trang thẻ; sửa app; đọc, ghi hay cầm khoá; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- `main` đang ở `45e1aec` nhưng web thật chạy `d9bbb2b`: CI trên `main` hỏng ngẫu nhiên ở `DeLuyen.test.tsx`. Bản sửa (`29b6a12`) có trên nhánh này, chưa lên `main` (chờ người dùng). Không phải việc của tuần này.
- Web thật đã bật đăng nhập: Lighthouse, đo tải, bước so API của khôi phục chưa chạy được (mục 5 của `viec-cong-g5.md`). Không phải việc của tuần này.
- **Chưa có dòng code nào đọc `access_tier`**, `levels`, `modes`, `offline`, `sample_topics`. Chưa có model nào cho bảng thương mại.
- Quyết định 2 và 10 của G4 chưa được người dùng trả lời; tuần này làm theo **đề xuất mặc định** (ghi ở 1.1). Vì công tắc còn bật, đổi sau không mất gì.
- Tuần này **có migration**: thêm cột `access_tier` cho `listening_clips` (bảng có bài riêng của người học) và `path_modules`. Chạy `dien-tap` trước khi hỏi đưa lên `main`.
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Gói đang chạy của một người, công tắc mở đủ, quyền lợi dạng số | `App\Support\QuyenLoi::so`, hằng `KHONG_GIOI_HAN` |
| Bật, tắt công tắc trong test | `datGoiMo(bool)` trong `tests/Pest.php`; mẫu test: `QuyenLoiG5Test` |
| Lỗi có mã cho app | `App\Support\Ai\TuChoiAi` (`ma`, `trangThai`, `them`); mẫu: `de_luyen_gioi_han` trong `LamDe::batDau` |
| Nội dung người học xem được | `NoiDung::cacChuDe()`, `NguPhap::cacBai()`, `BaiTap::cacBo()`, `BaiDoc::thuVien()`, `BaiNghe::thuVien()` (bài riêng: `owner_user_id` khác NULL), `DeViet::thuVien()`, `DeNoi::thuVien()`, `DeLuyen::thuVien()`, `LoTrinh` (module `published`) |
| Lập phiên học, chọn từ mới, chủ đề kế tiếp | `PhienHoc::tao`, `layTuMoi`, `chuDeDangHoc`, `thuTuChuDe`; `HocController::phamVi`, `chuDe` |
| Chế độ học | `CaiDatHoc::CHE_DO` (7 chế độ) |
| Công tắc chỉ quản trị cao nhất đổi được, có nhật ký, có trang riêng: **mẫu để chép** | `App\Support\QuanTri\DangNhapWebsite`, `TrangDangNhapWebsite`, view `filament.pages.dang-nhap-website`, test của nó |
| Trang cài đặt có form | `TrangCaiDatHoc` |
| Hành động trên trang một người học | `ViewNguoiHoc` (`khoa`, `cho-thu-ai`, `sua-ngay-sinh`), `KhoaTaiKhoan` |
| Quyền nội dung, ô và màu trạng thái | `App\Filament\QuyenNoiDung` (`sua`, `xuatBan`, `oTrangThai`) |
| Quyền đã có trong `seed.sql` | `plans.manage` (admin), `users.manage` (admin, support), `settings.manage` (chỉ super_admin) |
| Nhật ký | `NhatKy::ghi`, trait `GhiNhatKy`; helper test `dongNhatKy`, `nhanVien` |
| Khách xem thử | `KhachXemThu::la`, `BaiNghe::chanKhach` |
| Helper tạo nội dung trong test | `taoBaiDoc`, `taoBaiNghe`, `taoDeViet`, `taoDeNoi`, `taoDeLuyen`, `taoModule`, `(new NoiDungThuSeeder)->tao()->taoLuyenTap()` |

## 1. Quyết định đã chốt

### 1.1 Luật khoá

Với một người: **bậc** `T` = `plans.tier` lớn nhất trong các gói đang tính cho họ; **cấp** `L` = hợp các danh sách `levels` của các gói đó. "Gói đang tính" đúng như `QuyenLoi::so`: gói đang chạy, không có thì `free`; công tắc bật thì thêm gói ở `plans.open_access_plan`.

Một nội dung **mở** khi một trong hai điều đúng, còn lại là **khoá**:

1. `access_tier` của nó nhỏ hơn hoặc bằng `T` (0 và 1 coi như nhau: Free dùng được).
2. `level` của nó khác NULL và nằm trong `L`.

Hệ quả (đúng với đề xuất của quyết định 10): Free (`T` = 1, `L` = [1]) dùng mọi bài cấp A1 và mọi bài quản trị đặt là Free ("bài mẫu") ở cấp cao hơn; Premium (`T` = 2) dùng tất cả, danh sách `levels` của Premium không còn ý nghĩa.

| Loại (`kind`) | Bảng | Cột cấp | Ghi chú |
| --- | --- | --- | --- |
| `topic` | `topics`, `depth` 3 | không có | chỉ theo `access_tier` |
| `grammar` | `grammar_lessons` | `level` | |
| `exercise` | `exercise_sets` | `level` | |
| `read` | `reading_texts` | `level` | |
| `listen` | `listening_clips`, chỉ bài thư viện | `level` | bài riêng của người học không bao giờ khoá |
| `write` | `writing_tasks` | `level` | |
| `speak` | `speaking_tasks` | `level` | |
| `exam` | `exam_sets` | `level` | |
| `module` | `path_modules` | `level` (0 coi như 1) | |

Luật thêm:

- **Phần của đề luyện:** bài đọc, bài nghe, đề viết, đề nói đang khoá vẫn mở với một người nếu nó là phần (`exam_parts`) của một đề luyện đã xuất bản mà chính đề đó mở với người ấy. Chỉ truy vấn `exam_parts` khi nội dung lẽ ra bị khoá.
- **Thẻ đã học (quyết định 2, theo đề xuất "có"):** thẻ đến hạn ôn không bao giờ bị lọc theo gói. Chỉ **từ mới** bị giới hạn ở chủ đề mở.
- **Lượt chấm không bao giờ bị từ chối vì gói** (`POST hoc/luot-cham`, `POST bai-tap/ket-qua`): app gửi bù sau khi mất mạng, từ chối là mất dữ liệu học.
- **Lượt đang làm của đề luyện** (`de-luyen/luot/{luot}`) không kiểm gói.
- `sample_topics` **không áp** (chủ đề không có cấp); vẫn trả ở `GET toi`.
- Khách xem thử tính như người có gói `free`.

### 1.2 Lớp `App\Support\Goi\Goi` và `App\Support\Goi\KhoaNoiDung`

`QuyenLoi` (sửa, không đổi hành vi của `so`):

- Tách phần tìm gói thành `QuyenLoi::cacGoi(User $user): array` (`list<int>` mã gói đang tính, đã gồm gói mở tạm); `so` gọi nó.
- Thêm `QuyenLoi::moTam(): bool` (công tắc đang bật **và** `plans.open_access_plan` trỏ tới gói có thật).

`Goi::cua(User $user): array`, tối đa 3 truy vấn (`cacGoi`, `plans`, `plan_entitlements`), không lưu đệm giữa các request:

```
code, name      // gói riêng của người này (bậc cao nhất, rồi hạn xa nhất; không có gói đang chạy thì free)
tier            // T, đã tính gói mở tạm
ends_at         // hạn của gói riêng: Unix, null khi free hoặc trọn đời
open_access     // true khi quyền lợi đang lấy từ gói mở tạm
entitlements    // đủ 13 mã: số → như QuyenLoi::so; danh sách → hợp, xếp theo thứ tự chuẩn; bool → có gói nào true
```

Thứ tự chuẩn của `modes` là `CaiDatHoc::CHE_DO`; của `levels` là tăng dần. Mã quyền lợi lấy từ bảng `entitlements` (xếp `sort`), không viết cứng 13 mã.

`KhoaNoiDung`:

- Hằng `BANG`: `kind` → `[bảng, có cột level hay không]` theo bảng ở 1.1.
- `KhoaNoiDung::moHet(array $goi): bool`: `tier >= 2`. Mọi hàm dưới đây **trả ngay, không truy vấn** khi `moHet`.
- `KhoaNoiDung::biKhoa(array $goi, string $kind, stdClass $dong): bool`: `$dong` có `id`, `access_tier`, `level` (và `owner_user_id` với `listen`); áp luật 1.1 kể cả luật phần của đề luyện.
- `KhoaNoiDung::chan(array $goi, string $kind, stdClass $dong): void`: khoá thì `throw new TuChoiAi('can_goi', 403, ['kind' => $kind, 'need' => 'premium'])`.
- `KhoaNoiDung::loc(Builder $q, array $goi, string $kind): Builder`: thêm điều kiện "mở" vào truy vấn trên bảng của `kind` (ghi tên bảng trước tên cột; không áp luật phần của đề luyện).
- `KhoaNoiDung::chuDeKhoa(array $goi): array`: `id` các chủ đề `depth` 3 đã xuất bản đang khoá, dạng `[id => true]`.
- `KhoaNoiDung::canCheDo(array $goi, string $cheDo): void` và `canOffline(array $goi): void`: thiếu thì `TuChoiAi('can_goi', 403, ['kind' => 'mode' | 'offline', 'need' => 'premium'])`.

Thêm câu `api.can_goi` vào `lang/vi/api.php`, `lang/en/api.php` ("Nội dung này thuộc gói Premium." / "This is part of Premium."); `TuChoiAi` đã tự lấy câu theo mã, xem cách `de_luyen_gioi_han` làm.

### 1.3 Chỗ áp

Middleware mới `App\Http\Middleware\KiemGoi`, tên `goi`, tham số là `kind` (`goi:read`). Việc nó làm: lấy người dùng của request; `Goi::cua`; `moHet` thì đi tiếp; không thì đọc một dòng (`id`, `access_tier`, `level`, thêm `owner_user_id` với `listen`) của bảng theo tham số route (`id`, hoặc `slug` với `topic`, `grammar`); **không thấy dòng thì đi tiếp** (controller tự trả 404); thấy thì `KhoaNoiDung::chan`. Gắn trong `routes/api.php`:

| Route | Middleware |
| --- | --- |
| `chu-de/{slug}` | `goi:topic` |
| `ngu-phap/{slug}`, `ngu-phap/{slug}/da-doc` | `goi:grammar` |
| `doc/{id}` và ba route con | `goi:read` |
| `nghe/{id}`, `ket-qua`, `tra-loi`, `tu-vung`, `tu-vung/luu` (không gắn `PUT`, `DELETE`: chỉ bài riêng) | `goi:listen` |
| `viet/{id}` và ba route con | `goi:write` |
| `noi/{id}` và bốn route con | `goi:speak` |
| `de-luyen/{id}`, `de-luyen/{id}/bat-dau` | `goi:exam` |
| `lo-trinh/{id}` | `goi:module` |

Chỗ không dùng middleware được, sửa trong code (mỗi chỗ gọi `Goi::cua` một lần rồi truyền xuống):

- `HocController::taoPhien`: `canCheDo` với `mode`; có `topic` là chủ đề (không phải bộ thẻ) và `review_only` không bật thì `chan` chủ đề đó. `PhienHoc::layTuMoi`, nhánh không có chủ đề: bỏ qua chủ đề trong `chuDeKhoa` (cả chủ đề đang học lẫn vòng đi tiếp); mọi chủ đề đều khoá thì không có từ mới. `PhienHoc::tao` nhận thêm tham số cuối `?array $goi = null` (null = không lọc, để lệnh và test cũ không đổi).
- `HocController::taiChuDe`: `canOffline`; là chủ đề thì `chan`. Bộ thẻ tự tạo chỉ cần `canOffline`.
- `HocController::conLai`: không chặn, không lọc (tuần 2).
- `BaiTapController::phien`: có `bo` thì `chan` từng bộ nêu tên (bộ không có thật thì để code cũ xử lý); không có `bo` thì `loc` các bộ được chọn. `BaiTapController::tai`: `canOffline` rồi `chan` bộ đó.
- Không đụng: `luotCham`, `ketQua`, `dien-cau`, `viet-cau`, `dong-tu`, `tra-tu`, `the/{id}`, các danh sách, Hôm nay, `LoTrinh::banDo`, mọi route AI, trang công khai.

`GET toi`: thêm khoá `plan` = `Goi::cua($user)` trong `ToiController::duLieu`.

### 1.4 Migration `2027_03_23_000001_goi_noi_dung.php` (sửa `schema.sql` cùng lúc, chú thích giống hệt)

- `listening_clips`: thêm `access_tier TINYINT UNSIGNED NOT NULL DEFAULT 2 COMMENT 'như grammar_lessons; chỉ tính với bài thư viện'`, đặt sau `level`.
- `path_modules`: thêm `access_tier TINYINT UNSIGNED NOT NULL DEFAULT 2 COMMENT 'như grammar_lessons'`, đặt sau `level`.
- Sửa chú thích bốn cột đang ghi "chưa áp" (`reading_texts`, `writing_tasks`, `speaking_tasks`, `exam_sets`) thành `'như grammar_lessons'`, ở cả migration (`->change()`) và `schema.sql`.
- Không thêm bảng (vẫn 112), không đổi dữ liệu, không đổi `seed.sql`.

### 1.5 Model

`Plan` (`GhiNhatKy`, `SoftDeletes`; cast số và bool; quan hệ `quyenLoi()` hasMany `PlanEntitlement`), `PlanEntitlement` (khoá chính kép: không dùng `save()` của Eloquent, ghi bằng `DB::table(...)->upsert`; model chỉ để đọc), `Subscription` (`GhiNhatKy`; quan hệ `goi()`, `nguoi()`). Chép khuôn `ExamSet`, `ExamPart`. Không tạo model cho 9 bảng còn lại.

### 1.6 Quản trị

**a. Gói và quyền lợi** (`GoiResource`, nhóm "Hệ thống", nhãn "Gói và quyền lợi", quyền `plans.manage`; không có tạo, không có xoá):

- Bảng: tên, mã, bậc (Free, Premium), giá, chu kỳ, đang bán, số người đang dùng (đếm `subscriptions` đang chạy; `free` ghi "mọi người chưa có gói").
- Sửa được: `name`, `description`, `price`, `compare_at_price` (trống hoặc lớn hơn giá), `trial_days` (0 đến 30), `is_public`, `is_active`. Không sửa được: `code`, `tier`, `period_unit`, `period_count`, `currency`. Gói `free`: giá luôn 0, luôn đang bán (hai ô đó khoá).
- Khối "Quyền lợi" trong trang sửa, đủ 13 dòng theo `entitlements.sort`, tên lấy từ `entitlements.name`: loại `int` là ô số nguyên từ -1 đến 100000 kèm dòng "-1 = không giới hạn"; `levels` là 6 ô chọn A1 đến C2; `modes` là 7 ô chọn tên chế độ (ít nhất `flashcard`); `offline` là công tắc. Lưu bằng `upsert` vào `plan_entitlements`, ghi `updated_by`; chỉ dòng có đổi mới ghi nhật ký `plan.entitlement` (trước, sau).
- Dòng cảnh báo trên đầu trang sửa khi công tắc đang bật: "Đang mở đủ chức năng: mọi người dùng quyền lợi của gói {tên gói mở}. Số ở đây chỉ có hiệu lực với ai khi họ có gói này."

**b. Mở đủ chức năng** (`TrangMoDuChucNang`, slug `mo-du-chuc-nang`, nhóm "Hệ thống"; xem: `plans.manage`; đổi: chỉ `Role::CAO_NHAT`). Lớp `App\Support\QuanTri\MoDuChucNang` chép `DangNhapWebsite` (`bat`, `lanSuaCuoi`, `luu`, `xemTruoc`), hằng `CHO_TAT = false`.

- Trang hiện: trạng thái, gói đang mở tạm, người và lúc đổi cuối, và bảng **xem trước** `MoDuChucNang::xemTruoc()`:
  - số tài khoản người học đang hoạt động (không tính nhân viên, khách xem thử) **sẽ dùng quyền lợi Free** (không có gói bậc 2 đang chạy), và số người đang có gói bậc 2;
  - trong nhóm về Free: số người đang vượt hạn Free ở `custom_decks` (số bộ thẻ), `dictation_links` (số bài nghe riêng), `exam_prep` (số đề đã mở); câu ghi "Họ giữ nguyên cái đã có, chỉ không tạo thêm được.";
  - với mỗi loại ở 1.1: số nội dung đã xuất bản mà Free dùng được trên tổng số (dùng `KhoaNoiDung::loc` với gói `free`). Loại nào Free được 0 thì tô cảnh báo.
- `CHO_TAT` là `false`: **không có nút tắt**; thay bằng câu "Chưa tắt được: app chưa có màn khoá và mời nâng cấp (G4 tuần 2). Nút tắt mở ở cổng mở bán." `MoDuChucNang::luu(false, …)` ném `AuthorizationException` khi `CHO_TAT` là `false`. Nếu công tắc đang tắt (database thử, máy người dùng) thì có nút **bật lại**, có hỏi lại, ghi nhật ký `setting.update`.

**c. Cấp gói tay** ở `ViewNguoiHoc` (quyền `users.manage`; logic ở `App\Support\Goi\CapGoi`):

- Khối "Gói" trong trang: gói đang tính, hạn, và bảng các dòng `subscriptions` của người đó (gói, trạng thái, nguồn, từ, đến, ghi chú, người cấp).
- Hành động "Cấp gói": chọn gói bậc 2 không phải `seat_12m` (kể cả gói chưa bán); số ngày 1 đến 3660 (ẩn và bỏ qua khi chọn `lifetime`); ghi chú bắt buộc, tối đa 255. `CapGoi::cap`: thêm một dòng `status` `active`, `source` `admin`, `starts_at` = bây giờ, `ends_at` = (hạn xa nhất của các gói bậc 2 đang chạy, không có thì bây giờ) + số ngày; `lifetime` thì `ends_at` NULL. Nhật ký `subscription.grant`.
- Hành động "Thu hồi" trên từng dòng đang chạy: hỏi lại, lý do bắt buộc; `status` `revoked`, `canceled_at` = bây giờ, lý do nối vào `note`. Nhật ký `subscription.revoke`.
- Không cấp, không thu hồi được cho nhân viên và khách xem thử.

**d. Free hay Premium cho nội dung.** Trong `App\Filament\QuyenNoiDung` thêm bốn hàm dùng chung: `oGoi()` (Select "Gói": 1 "Free", 2 "Premium"; khoá khi không có `sua()`), `cotGoi()` (cột nhãn), `locGoi()` (bộ lọc), `datGoiHangLoat(string $bang)` (BulkAction "Đặt gói": chọn Free hoặc Premium, hỏi lại kèm số dòng, cần `sua()`, ghi **một** dòng nhật ký `content.access_tier` có tên bảng, giá trị và danh sách `id`). Gắn cả bốn vào 9 resource: `ChuDes`, `NguPhaps`, `BoBaiTaps`, `BaiDocs`, `BaiNghes`, `DeViets`, `DeNois`, `DeLuyens`, `LoTrinhs`. Riêng chủ đề: hành động hàng loạt đặt cho dòng được chọn **và mọi chủ đề con** của nó. Không gắn vào `DongTus`.

### 1.7 Dữ liệu thử

- Helper Pest trong `tests/Pest.php`: `capGoi(User $u, string $ma = 'premium_1m', ?int $ngay = 30): int` (thêm dòng `subscriptions` đang chạy; `$ngay` null là trọn đời); `nguoiFree(array $doi = []): User` (gọi `datGoiMo(false)` rồi tạo người học không có gói).
- Không thêm tài khoản thử, không sửa seeder, không thêm test trình duyệt (tuần này không đổi app).

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: lõi

- [x] 1.4: migration, `schema.sql`.
- [x] 1.5: ba model. 1.2: `QuyenLoi::cacGoi`, `moTam`; `Goi`; `KhoaNoiDung`; câu `api.can_goi`.
- [x] Helper và test dòng 1 đến 3 ở mục 3. `php -l`, sắp `use`, đẩy, đọc CI.

### Đợt 2: chỗ áp

- [x] 1.3: `KiemGoi`, gắn route, `HocController`, `PhienHoc`, `BaiTapController`, khoá `plan` ở `GET toi`; cập nhật bảng route của `RouteBaoVeTest` nếu nó đếm middleware.
- [x] Test dòng 4 đến 8. Đẩy, đọc CI. Mọi test cũ phải còn đạt mà **không sửa kỳ vọng** (trừ test so đủ khoá của `GET toi`).

### Đợt 3: quản trị

- [x] 1.6 a, b, c, d.
- [x] Test dòng 9 đến 12. Đẩy, đọc CI.

### Đợt 4: kiểm

- [x] `dien-tap` trên nhánh: migration chạy xong; không bảng nào đổi số dòng; `/api/v1/chu-de` vẫn 401 hoặc 200 như trước.
- [x] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính trên các trang quản trị mới (bỏ qua có lý do khung bảng của Filament như đã ghi ở `.impeccable/config.json`); `nightly`.
- [x] `huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 1 của G4"; bẫy mới nếu gặp), `lo-trinh-g4.md` (dòng tuần 1), `viec-cua-nguoi-dung.md` (việc mới ở mục 4), dòng "Việc đang làm" của `CLAUDE.md`, ghi chú mục 5.

## 3. Tự kiểm tuần 1 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | `Goi::cua`: không có gói thì `free`; có gói đang chạy thì đúng mã, hạn; gói hết hạn, chưa bắt đầu, `revoked` không tính; hai gói thì lấy bậc cao rồi hạn xa; trọn đời `ends_at` null; công tắc bật thì `open_access` true, `tier` 2, `entitlements` là số lớn hơn và hợp danh sách, `code` vẫn là gói riêng; `plans.open_access_plan` trỏ gói không có thì như tắt; đủ 13 mã; `QuyenLoi::so` cho đúng số như trước ở mọi ca | `GoiTest` (mới) |
| 2 | `KhoaNoiDung::biKhoa`, một ca mỗi dòng: Free với `access_tier` 2 cấp 1 mở; cấp 2 khoá; cấp NULL khoá; `access_tier` 1 cấp 4 mở; `access_tier` 0 mở; chủ đề `access_tier` 2 khoá, 1 mở; module cấp 0 mở; bài nghe riêng mở; Premium mở hết và **không chạy truy vấn nào** (đếm bằng `DB::listen`) | `KhoaNoiDungTest` (mới) |
| 3 | Phần của đề luyện: bài đọc cấp 2 khoá; gắn vào đề luyện cấp 1 đã xuất bản thì mở; đề nháp, đề đã xoá, đề cấp 2 thì vẫn khoá. `loc` trả đúng tập mở cho cả 9 loại; `chuDeKhoa` đúng | `KhoaNoiDungTest` |
| 4 | **Công tắc bật: không gì đổi.** Người không có gói gọi đủ các route ở bảng 1.3 với nội dung cấp 4, `access_tier` 2: 200 hoặc 201 như trước; `KiemGoi` không chạy truy vấn nội dung nào; `HieuNangHocTest`, `HieuNangG5Test` còn đạt | `KiemGoiTest` (mới) |
| 5 | Công tắc tắt, người Free: mỗi route ở bảng 1.3 trả 403, `code` `can_goi`, đúng `kind`, khi nội dung khoá; 200 khi nội dung cấp 1 hoặc `access_tier` 1; `id` không có thật vẫn 404; bài nghe riêng của chính họ 200; `PUT nghe/{id}` bài riêng không bị chặn; `de-luyen/luot/{luot}` của lượt đang làm 200; câu báo đúng tiếng theo `ui_locale` | `KiemGoiTest` |
| 6 | Người có gói Premium (công tắc tắt): mọi ca ở dòng 5 trả 200. Gói hết hạn một giây trước: lại 403. Gói bị thu hồi: 403 | `KiemGoiTest` |
| 7 | Phiên học, công tắc tắt, Free: `mode` `listening` 403 `kind` `mode`, `quiz` 201; chủ đề khoá 403, kèm `review_only` thì 201 và chỉ có thẻ ôn; không nêu chủ đề: từ mới chỉ từ chủ đề mở, chủ đề đang học bị khoá thì nhảy sang chủ đề mở kế tiếp, mọi chủ đề khoá thì 0 từ mới; **thẻ đến hạn của chủ đề khoá vẫn có trong phiên**; `hoc/tai/{slug}` 403 `kind` `offline`; `POST hoc/luot-cham` cho thẻ của chủ đề khoá và chế độ ngoài gói vẫn ghi | `GoiPhienHocTest` (mới) |
| 8 | Bài tập, công tắc tắt, Free: `bai-tap/phien?bo=` bộ khoá 403; không nêu bộ thì không có câu của bộ khoá; `bai-tap/tai/{slug}` 403 `offline`; `POST bai-tap/ket-qua` của bộ khoá vẫn ghi. `GET toi` có `plan` đúng với `Goi::cua` (ba ca: Free tắt công tắc, Premium, công tắc bật) | `GoiPhienHocTest`, test đang có của `GET toi` |
| 9 | Gói và quyền lợi: sửa giá, mô tả; giá gạch nhỏ hơn giá báo lỗi; `free` không đổi được giá; không có nút tạo, xoá; sửa một số quyền lợi thì chỉ dòng đó có nhật ký, `updated_by` đúng; `modes` bỏ `flashcard` báo lỗi; số ngoài khoảng báo lỗi; sau khi sửa `ai_daily` của `free`, `QuyenLoi::so` của người Free (công tắc tắt) ra số mới; vai trò không có `plans.manage` 403 | `GoiQuanTriTest` (mới) |
| 10 | Mở đủ chức năng: `xemTruoc` đếm đúng (người về Free, người có gói, người vượt hạn ở ba quyền lợi, nội dung Free theo loại; nhân viên và khách không tính); không có nút tắt và `luu(false)` ném lỗi khi `CHO_TAT` false; công tắc đang tắt thì quản trị cao nhất bật lại được, có nhật ký; `admin` xem được, không đổi được; `support` 403 | `MoDuChucNangTest` (mới) |
| 11 | Cấp gói: cấp 30 ngày ra dòng đúng (`source` `admin`, `created_by`, hạn); cấp lần hai nối tiếp hạn cũ; `lifetime` hạn NULL; thiếu ghi chú, số ngày 0, gói `free`, `seat_12m` báo lỗi; thu hồi đổi `status`, `canceled_at`, ghi lý do; sau cấp thì route khoá mở, sau thu hồi lại 403; nhân viên và khách xem thử không cấp được; `support` làm được, `content_editor` 403; hai nhật ký | `CapGoiTest` (mới) |
| 12 | Đặt gói cho nội dung: ô, cột, bộ lọc có ở cả 9 resource (một test bảng); hành động hàng loạt đổi đúng các dòng, một dòng nhật ký; chủ đề lớn kéo theo chủ đề con; người không có quyền sửa nội dung không thấy hành động; `DongTus` không có | `GoiNoiDungQuanTriTest` (mới) |

## 4. Xong tuần 1 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `dien-tap` và `nightly` đạt; Impeccable 0 lỗi chính.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g4-tuan1`; không tắt công tắc ở đâu ngoài test.
4. Báo người dùng tối đa 8 dòng: mười hai mục tự kiểm kèm số test; kết quả `dien-tap`; việc lệch ở mục 5; hỏi đưa lên `main` (có migration: hai cột mới, không đổi dữ liệu); nói rõ **sau deploy người học không thấy gì khác** vì công tắc còn bật. Việc của người dùng, ghi vào `viec-cua-nguoi-dung.md`: **36** mở `/admin` → Hệ thống → Mở đủ chức năng, đọc bảng xem trước; **37** đặt Free cho các chủ đề từ vựng và bài mẫu muốn cho người Free dùng (mọi nội dung đang là Premium; bài cấp A1 tự mở, chủ đề thì không); **38** trả lời quyết định 1, 2, 3, 10, 11 của G4 (`docs/lo-trinh-g4.md`). Việc kế tiếp: G4 tuần 2.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: lộ trình G4 ghi tuần 1 gồm "model cho 12 bảng" và "áp `levels`, `sample_topics`". Tuần này chỉ làm 3 model cần dùng; 9 model còn lại làm ở tuần 3, 4 cùng code dùng chúng. `sample_topics` không áp vì chủ đề từ vựng không có cấp: chủ đề Free do quản trị đặt tay.
- Fable, lúc soạn: cờ `locked` trong các danh sách, lọc Hôm nay và bản đồ lộ trình chuyển sang tuần 2, làm cùng màn hình dùng chúng. Tuần 1 chỉ có máy chủ từ chối.
- Fable, lúc soạn: động từ, Điền câu, Viết câu, tra từ, trang một thẻ không áp gói. Động từ mặc định đã là Free; các phần còn lại là tra cứu theo từng thẻ, khoá ở đây dễ lọt và làm tra từ kém đi.
- Fable, lúc soạn: gói của Free với từ vựng chỉ theo `access_tier` của chủ đề. Hiện mọi chủ đề đang là Premium, nên **nếu tắt công tắc mà chưa đặt chủ đề Free thì người Free không có từ mới nào**. Bảng xem trước ở 1.6 b sinh ra để thấy điều này; việc 37 của người dùng.
- Fable, lúc soạn: app tự tải chủ đề về máy sau mỗi phiên học; khi `offline` là false máy chủ sẽ trả 403 cho lần tải đó. Tuần 2 phải cho app bỏ qua êm lỗi này trước khi công tắc được tắt.
- Fable, lúc soạn: nút tắt công tắc bị khoá bằng hằng `CHO_TAT` để không ai tắt nhầm trên web thật khi app chưa có màn khoá.

- Opus, lúc làm: `Goi::cua` có 5 đến 6 truy vấn chứ không phải 3 (tìm gói riêng và gói mở tạm riêng). Chỗ áp luật dùng `Goi::bac` (2 truy vấn) để bỏ qua sớm khi đã mở hết, chỉ gộp quyền lợi khi còn khoá (`Goi::khiKhoa`). `HieuNangHocTest`, `HieuNangG5Test` vẫn đạt.
- Opus, lúc làm: `KiemGoi` tìm bài ngữ pháp bằng `NguPhap::cacBai()` và chủ đề bằng `NoiDung::cacChuDe()` (như controller), vì slug bài ngữ pháp chỉ duy nhất trong một tiếng giải thích.
- Opus, lúc làm: "Thu hồi" là một nút trên đầu trang người học, chọn dòng gói đang chạy trong hộp, thay cho nút trên từng dòng (khối "Gói" là chữ, không phải bảng con).
- Opus, lúc làm: `CHO_TAT` đọc qua `MoDuChucNang::choTat()` (thuộc tính tĩnh `$choTat` để test bật được nút tắt); Larastan báo "luôn đúng" khi so thẳng hằng.
- Opus, lúc làm: thêm `goi`, `mo-du-chuc-nang` vào danh sách trang của `tests/e2e/quan-tri.spec.ts` (axe hai nền, Impeccable).
- Opus, lúc làm (ngoài tuần này): Lighthouse 09/12 sau khi người dùng tắt đăng nhập: 18/19 trang đạt; `/app/hom-nay` P 88 vì CLS 0,21 (trang khác đạt). Ghi lại để xem cùng việc làm lại giao diện.
- Opus, lúc làm: `dien-tap` đạt (`559f545`): migration 2 giây, chỉ bảng `migrations` đổi số dòng, `/api/v1/chu-de` 200. `nightly` 5/5 và `windows` đạt. Impeccable 213 trang 0 lỗi (`docs/impeccable-g4-tuan1.json`); trang Mở đủ chức năng phải đổi bảng thứ hai thành danh sách lưới vì lỗi nhịp khoảng cách.
