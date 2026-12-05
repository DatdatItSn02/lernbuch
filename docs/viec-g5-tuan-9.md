# G5 tuần 9: Lộ trình học (danh sách việc)

Viết 05/12/2026, sau khi tuần 8 đã lên `main` (`2fccdba8`). Nhánh `work/g5-tuan9` (đã tạo, có sẵn file này và `database/du-lieu/khung-lo-trinh.json`). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 9: quyết định đã chốt, bảng, API, chữ giao diện hai tiếng, bài mẫu. Không dò lại, không tra web, không mở gói 29/11. Chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng.

**Xong tuần này thì có gì:**

- **Module của lộ trình** do quản trị soạn: mỗi module có mã, cấp (A0 đến C2), tên hai tiếng, các nhánh nó thuộc về, và danh sách nội dung đã có gắn vào (bài ngữ pháp, chủ đề từ vựng, bài đọc, bài nghe, đề viết, đề nói, đề luyện).
- **Nút "Nhập khung đề xuất"** ở trang quản trị: tạo 54 module **nháp** từ file dữ liệu. Người học không thấy module nháp.
- **Màn Lộ trình** cho người học: chọn 1 trong 5 nhánh, các module theo cấp, phần trăm đã làm của từng module, mục nên làm tiếp, và bảng "Theo kỹ năng".
- **Màn một module**: các mục nội dung, trạng thái từng mục, bấm là tới đúng màn đã có.
- **Hôm nay** có một dòng dẫn tới mục tiếp theo của lộ trình; thanh bên (máy tính) có mục "Lộ trình". Cả hai chỉ hiện khi đã có module được duyệt.

Tiến độ **không lưu riêng**: tính từ tiến độ sẵn có của từng nội dung. Vì vậy gỡ một bài khỏi module, đổi nhánh, sửa module đều không làm mất gì.

**Không làm tuần này:** kiểm tra xếp lớp; khoá module theo thứ tự (module nào cũng mở được); chứng nhận hay câu "bạn đã đạt A1"; AI gợi ý lộ trình; tự gắn nội dung vào module; soạn nội dung cho A0, C1, C2; bộ bài tập thành một loại mục riêng (đi theo bài ngữ pháp như hiện nay); kéo thả sắp xếp; áp `access_tier`; đọc, ghi hay cầm khoá; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- Chưa có bảng nào cho lộ trình. `user_courses` đã có `goal` (6 mục tiêu), `placement_level`, `level_goal`; tuần này thêm một cột `track`.
- Khung 54 module và 5 nhánh là **đề xuất của một AI khác, chưa ai duyệt** (quyết định 6 của G5 còn chờ người dùng). Cách làm đã chọn: dựng đủ công cụ; khung chỉ vào database dưới dạng **nháp** khi quản trị bấm nút; module chỉ hiện với người học khi người có quyền xuất bản đổi sang "Đã xuất bản" (coi là đã duyệt) **và** module có ít nhất một nội dung còn xem được. Không được ghi ở đâu là khung đã duyệt.
- File dữ liệu đã có sẵn, không sửa: `database/du-lieu/khung-lo-trinh.json` (`tracks`: 5 nhánh; `modules`: 54 dòng `code`, `level` 0 đến 6, `sort`, `title_en`, `title_vi`, `tracks`). A0 có 6 module, mỗi cấp A1 đến C2 có 8.
- Tuần này **có migration**: hai bảng mới và một cột mới ở `user_courses` (bảng của người học). Chạy `dien-tap` trước khi hỏi đưa lên `main`.
- Không thêm quyền lợi, không thêm lời nhắc AI, không thêm loại AI.
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Thư viện ghép từ nội dung đã có, phần mất nội dung thì coi như không có, luật khi xuất bản, bảng con chọn kỹ năng rồi chọn nội dung: **mẫu để chép** | `DeLuyen` (`noiDung`, `cacPhan`, `lay`, `loiXuatBan`), `DeLuyenResource`, `PhanRelationManager`, `DeLuyenQuanTriTest`, `DeLuyenApiTest` |
| Nội dung người học xem được của từng loại | `NguPhap::cacBai()`, `NoiDung::cacChuDe()` (lấy `depth` 3), `BaiDoc::thuVien()`, `BaiNghe::thuVien()`, `DeViet::thuVien()`, `DeNoi::thuVien()`, `DeLuyen::thuVien()` kèm `DeLuyen::cacPhan` khác rỗng |
| Tên bài ngữ pháp theo tiếng, tên chủ đề theo tiếng | `NguPhap::truongTen`, `NguPhap::tenTheoTieng`, `NguPhap::COT_TEN`, `NoiDung::tenGon` |
| Tiến độ sẵn có | `user_lesson_progress` (có dòng là đã đọc), `card_progress.box > 0` (thẻ đã học), `reading_progress`, `listening_progress.passed` và `listening_clips.segment_count`, `writing_submissions` (`kind` `exam_writing`, `task_id`, `score`), `speaking_attempts` (`task_id`, `status` `ok` hoặc `old`), `exam_attempts` (`status` `done`) |
| Mục tiêu và khoá học của người học | `KhoaHoc::hienTai`, `KhoaHoc::luuMucTieu`, `KhoaHoc::MUC_TIEU` |
| Tài khoản có dùng được AI không | hằng `AI_DUNG_DUOC` trong `KyNangYeu` (đang `private`) |
| Người duyệt và ngày duyệt khi xuất bản | `ReadingQuestion::booted` (`reviewed_at`, `reviewed_by`) |
| Quyền, ô trạng thái, màu trạng thái | `QuyenNoiDung` (`sua`, `xuatBan`, `oTrangThai`, `mauTrangThai`, `TRANG_THAI`) |
| Chặn khách, lỗi có mã | `BaiNghe::chanKhach`, `TuChoiAi` |
| Hôm nay: khoá phụ chỉ thêm khi có, dòng phụ là link | `HomNay::cua` (xem `skill_tip`), `ThemHomNay` trong `screens/HomNay.tsx` |
| Mục điều hướng chỉ hiện theo điều kiện | `NAV` và cờ `ai` trong `components/Shell.tsx`; khoá có điều kiện của `GET toi` (`guest`, `google`) trong `ToiController::duLieu` |
| Thanh tiến độ | `role="progressbar"` trong `screens/HomNay.tsx` |
| App: danh sách, màn chi tiết, hộp chọn, nạp dữ liệu, báo lỗi | `screens/de/DanhSachDe.tsx`, `screens/de/DeLuyen.tsx`, `useApi`, `LoiTai`, `DangTai`, `KhongThay` |
| Đọc file dữ liệu trong `database/du-lieu` | `App\Support\NhapNoiDung\DienGoi` |
| Tài khoản thử, nội dung mẫu, test trình duyệt | `NguoiHocThuSeeder` (`TAI_KHOAN_G5_TUAN_8`), `NoiDungThuSeeder` (chủ đề `banh-mi-tu-vung`, `so-dem-tu-vung`; bài `g-A1-22`, `g-A1-23`, bài nháp `g-A1-99`; "Im Supermarkt", "Im Café", "E-Mail: Einladung zum Geburtstag", "Sich vorstellen", "Übungstest A1"), `tests/e2e/g5-tuan8.spec.ts` |

## 1. Quyết định đã chốt

### 1.1 Bảng (migration `2027_03_16_000001_lo_trinh.php`; sửa `schema.sql` cùng lúc, chú thích cột giống hệt nhau)

Hai bảng mới đặt ngay sau `exam_part_results`.

**`path_modules`** ("Module của lộ trình học"):

| Cột | Kiểu | Chú thích |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED, khoá chính | |
| `lang` | như `exam_sets.lang` | |
| `code` | VARCHAR(16) ascii NOT NULL | "mã module, vd A1-M01" |
| `level` | TINYINT UNSIGNED NOT NULL | "0–6 = A0–C2" |
| `title_en` | VARCHAR(160) NOT NULL | |
| `title_vi` | VARCHAR(160) NULL | |
| `summary_en` | VARCHAR(500) NULL | |
| `summary_vi` | VARCHAR(500) NULL | |
| `tracks` | JSON NOT NULL | "các nhánh có module này: general, daily, work, academic, exam" |
| `status` | như `exam_sets.status` | |
| `sort` | INT NOT NULL DEFAULT 0 | |
| `reviewed_at` | INT UNSIGNED NULL | "lúc được duyệt (lần xuất bản gần nhất)" |
| `reviewed_by` | BIGINT UNSIGNED NULL | |
| `published_at`, 6 cột audit | như `exam_sets` | |

`UNIQUE KEY uq_pmodules_code (lang, code)`, `ix_pmodules_browse (status, level, sort)`, `ix_pmodules_reviewed_by`, `ix_pmodules_created_by`, `ix_pmodules_updated_by`, `ix_pmodules_deleted_by`.

**`path_items`** ("Nội dung gắn vào module của lộ trình"): `id`; `module_id` BIGINT UNSIGNED NOT NULL; `sort` SMALLINT NOT NULL DEFAULT 0; `kind` VARCHAR(10) ascii NOT NULL, chú thích "grammar, topic, read, listen, write, speak, exam"; `content_id` BIGINT UNSIGNED NOT NULL, chú thích "mã bài ngữ pháp, chủ đề nhỏ, bài đọc, bài nghe, đề viết, đề nói hoặc đề luyện, theo kind"; `created_at`, `updated_at` INT UNSIGNED NULL. `UNIQUE KEY uq_pitems (module_id, kind, content_id)`, `ix_pitems_module (module_id, sort)`, `ix_pitems_content (content_id)`.

**Cột mới** ở cuối `user_courses` (sau `last_studied_at`): `track` VARCHAR(10) ascii NULL, chú thích "nhánh lộ trình người học tự chọn: general, daily, work, academic, exam; NULL = theo goal".

**Số đếm phải sửa:** `tools/schema/test_compare_schema.py` 110 thành 112. Không đổi `php-checks.sh`, `test_schema.py`, `AiPromptBan2Test`.

### 1.2 Lớp `App\Support\LoTrinh\LoTrinh` (và model `PathModule`, `PathItem`)

- `PathModule`: chép `ExamSet` (`GhiNhatKy`, `SoftDeletes`; cast `tracks` `array`, `level`, `sort` `integer`; `saving`: `trim` các ô chữ, ô rỗng thành NULL, `code` viết hoa, `published_at` lần đầu; **mỗi lần đổi sang `published`** thì đặt `reviewed_at`, `reviewed_by` như `ReadingQuestion`); quan hệ `muc()` (hasMany `PathItem`, `module_id`). `PathItem`: chép `ExamPart`.
- Hằng: `CAP` (`0 => 'A0'` rồi tới `NoiDung::CAP`); `NHANH` (`general` "Tiếng Đức tổng quát", `daily` "Tiếng Đức đời sống", `work` "Tiếng Đức công việc", `academic` "Tiếng Đức học thuật", `exam` "Luyện thi"); `LOAI` (`grammar` "Bài ngữ pháp", `topic` "Chủ đề từ vựng", `read` "Bài đọc", `listen` "Bài nghe", `write` "Đề viết", `speak` "Đề nói", `exam` "Đề luyện"); `THEO_MUC_TIEU` (`study_abroad` → `academic`, `vocational` → `work`, `work` → `work`, `exam` → `exam`, `travel` → `daily`, `other` → `general`); `KY_NANG` (`topic` → `vocab`, `grammar` → `grammar`, `listen`, `read`, `write`, `speak` giữ nguyên; `exam` không thuộc kỹ năng nào); `MUC_TOI_DA` 40; `MA_TOI_DA` 16.
- `LoTrinh::noiDung(string $kind): Builder`: nội dung người học xem được của loại đó, theo bảng ở mục 0 (`topic` thêm `depth = 3`; `exam` dùng `DeLuyen::thuVien()`). `LoTrinh::cotTen(string $kind): string`: `name_vi` cho `topic`, `title` cho loại khác.
- `KyNangYeu::coAi(User $user): bool` (mới, `public`, từ hằng `AI_DUNG_DUOC`); `KyNangYeu::cua` gọi nó.
- `LoTrinh::coModule(): bool`: có module `published`, chưa xoá, đúng `lang` hay không (một truy vấn `exists`).
- `LoTrinh::nhanh(User $user, array $soTheoNhanh): string`: nhánh đang dùng = `user_courses.track` nếu khác NULL; không thì nhánh theo `goal` (`THEO_MUC_TIEU`, không có `goal` thì `general`), nhưng nếu nhánh đó chưa có module nào hiện được thì `general`.
- **Mục hiện được** của một module với một người: nội dung còn trong `noiDung($kind)`; `topic` phải có ít nhất một thẻ hệ thống đã xuất bản; `exam` phải có `DeLuyen::cacPhan` khác rỗng; `write`, `speak` chỉ khi `KyNangYeu::coAi($user)`. **Module hiện được**: `published`, chưa xoá, đúng `lang`, có ít nhất một mục hiện được.
- **Phần đã làm của một mục** (số từ 0 đến 1; khách xem thử luôn 0, không truy vấn tiến độ):

| `kind` | Tính | `progress` trả cho app |
| --- | --- | --- |
| `grammar` | 1 khi có dòng `user_lesson_progress` | null |
| `topic` | số thẻ hệ thống đã xuất bản của chủ đề có `card_progress.box > 0` chia tổng số thẻ đó | `{x, n}` |
| `read` | 1 khi `reading_progress.read_at` hoặc `quiz_at` khác NULL | null |
| `listen` | số câu `passed = 1` chia `segment_count` (kẹp tối đa 1; `segment_count` 0 thì 0) | `{x, n}` |
| `write` | 1 khi có `writing_submissions` `exam_writing` của đề đó có `score` | null |
| `speak` | 1 khi có `speaking_attempts` của đề đó `status` `ok` hoặc `old` | null |
| `exam` | 1 khi có `exam_attempts` của đề đó `status` `done` | null |

- Mục **xong** khi phần đã làm bằng 1. `percent` của module = làm tròn `100 × tổng phần đã làm / số mục`. `summary.percent` tính y vậy trên mọi mục của mọi module đang hiện; module xong khi `percent` bằng 100.
- `LoTrinh::banDo(User $user): ?array` (dùng cho cả ba nơi dưới đây): truy vấn đầu tiên lấy module `published`; **không có module nào thì trả null ngay, không truy vấn gì thêm**. Có thì: một truy vấn lấy mọi `path_items` của các module đó; mỗi loại nội dung một truy vấn `whereIn` để lọc cái còn xem được và lấy tên; mỗi loại tiến độ một truy vấn `whereIn`. Không truy vấn trong vòng lặp, trừ `DeLuyen::cacPhan` cho các mục `exam` (ít).
- Thứ tự module: `level`, `sort`, `id`. Thứ tự mục: `sort`, `id`.
- `next`: module đầu tiên (theo thứ tự) của nhánh đang dùng chưa xong, và mục đầu tiên chưa xong của nó.
- Bảng kỹ năng (`skills`), tính trên các module của nhánh đang dùng: với mỗi kỹ năng có mục (thứ tự `vocab`, `grammar`, `listen`, `read`, `write`, `speak`), lấy **cấp thấp nhất còn mục chưa xong**; mọi cấp đều xong thì lấy cấp cao nhất. Trả `{skill, level, done, total}`: `done`, `total` là số mục xong và tổng số mục của kỹ năng đó **ở cấp đó**.
- Tên module theo tiếng giao diện (`App::getLocale()`): `vi` lấy `title_vi`, không có thì `title_en`; tiếng khác lấy `title_en`. `title_lang` là `vi` hoặc `en` theo ô đã lấy. `summary` cũng vậy (có thể null).
- Tên mục: `grammar` lấy `title_de`, không có thì `tenTheoTieng`, không có thì `title`; `de` true khi dùng `title_de`. `topic` lấy `NoiDung::tenGon`, `de` false. Loại khác lấy `title`, `de` true.
- Đường tới màn của mục (`to`): `/ngu-phap/{slug}`, `/chu-de/{slug}`, `/doc/{id}`, `/nghe/{id}`, `/viet/{id}`, `/noi/{id}`, `/de-luyen/{id}`.

### 1.3 API (`LoTrinhController`, trong nhóm đăng nhập như các route học)

| Route | Việc | Lỗi |
| --- | --- | --- |
| `GET lo-trinh` | bản đồ của nhánh đang dùng | |
| `GET lo-trinh/{id}` | một module hiện được (thuộc nhánh nào cũng xem được) và các mục | 404 |
| `PUT lo-trinh/nhanh` (`throttle:30,1,lo-trinh`) | lưu `track`, trả như `GET lo-trinh` | 422; 403 |

`GET lo-trinh` trả `data`:

```
track: 'general', chosen: false,
tracks: [{code, modules}],            // đủ 5 nhánh theo thứ tự NHANH; modules = số module hiện được của nhánh
summary: {modules, done, percent},    // của nhánh đang dùng
next: {module_id, module_title, kind, title, de, to} | null,
levels: [{level: 'A1', modules: [{id, code, title, title_lang, summary, items, done, percent}]}],   // chỉ cấp có module
skills: [{skill, level, done, total}]
```

- Chưa có module nào hiện được ở bất kỳ nhánh nào: `tracks` đủ 5 với `modules` 0, `summary` toàn 0, `next` null, `levels`, `skills` rỗng.
- `GET lo-trinh/{id}` trả `data`: `id`, `code`, `level`, `title`, `title_lang`, `summary`, `tracks` (các mã nhánh), `items` (số mục), `done`, `percent`, `list`: `[{kind, id, title, de, to, done, progress}]`. Module nháp, đã ẩn, đã xoá, không có mục nào hiện được: 404. Không bao giờ trả mục không hiện được.
- `PUT lo-trinh/nhanh`: `track` bắt buộc, thuộc `LoTrinh::NHANH`; khách xem thử 403 (`BaiNghe::chanKhach`); không có khoá học (`KhoaHoc::hienTai` null) thì 422 ở `track` với `__('api.chua_co_khoa_hoc')`; lưu bằng `KhoaHoc::luuMucTieu($user, $khoa, ['track' => …])` (sửa chú thích kiểu của hàm đó).
- `GET toi` thêm `'path' => true` **chỉ khi** `LoTrinh::coModule()`.
- `GET hom-nay` thêm `path` **chỉ khi** không phải khách và nhánh đang dùng có module hiện được: `{percent, next: {module_id, title} | null}` (`title` là tên module; `next` null khi mọi module đã xong).
- Thêm vào `ROUTE_THAM_SO` của `DuLieuNguoiKhacTest`: `GET api/v1/lo-trinh/{id}` (tên test ở mục 3).
- Không thêm mã lỗi mới.

### 1.4 Quản trị

- `LoTrinhResource` (model `PathModule`, slug `lo-trinh`, nhóm "Nội dung", `navigationSort` 9, nhãn "Lộ trình học", nhãn số ít "module"; quyền như `DeLuyenResource`). Form: Mã (bắt buộc, tối đa 16, chỉ chữ cái, số, gạch nối; trùng mã thì báo ở ô Mã); Cấp (`Select` `LoTrinh::CAP`, bắt buộc); Tên tiếng Anh (bắt buộc, 160); Tên tiếng Việt (160); Nhánh (`CheckboxList` `LoTrinh::NHANH`, bắt buộc ít nhất một); Trạng thái (`QuyenNoiDung::oTrangThai`; luật xuất bản: module phải có ít nhất một nội dung còn xem được, câu báo "Gắn ít nhất một nội dung đã xuất bản rồi mới xuất bản module."; khi tạo mới chưa có mục nên chưa xuất bản được); Thứ tự; Mô tả tiếng Anh, Mô tả tiếng Việt (`Textarea`, 500).
- Dưới ô Trạng thái một dòng chú thích: "Xuất bản nghĩa là module đã được duyệt và người học sẽ thấy."
- Bảng: Mã, Tên (tiếng Việt, không có thì tiếng Anh), Cấp, Nhánh (tên nhánh, cách nhau dấu phẩy), Số mục (`DB::table` trong `state()`), Trạng thái, Người duyệt (tên, hoặc "—"). Lọc theo Cấp, Trạng thái. Xếp mặc định `level` rồi `sort`.
- `MucRelationManager` (quan hệ `muc`, tiêu đề "Nội dung của module"; chép `PhanRelationManager`): Loại (`Select` `LoTrinh::LOAI`, `live()`, đổi loại thì xoá lựa chọn); Nội dung (`Select` có tìm kiếm, lựa chọn là `LoTrinh::noiDung($kind)` xếp theo `LoTrinh::cotTen($kind)`, tối đa 1000; phải thuộc đúng loại và còn xem được, không thì báo ở ô "Nội dung không thuộc loại đã chọn hoặc chưa xuất bản."; trùng trong module thì báo "Nội dung này đã có trong module."); Thứ tự. Mục thứ 41 bị từ chối bằng thông báo "Mỗi module tối đa 40 mục.". Bảng: Thứ tự, Loại, Nội dung (tên; không còn xem được thì chữ "không còn dùng được").
- **Nút "Nhập khung đề xuất"** ở đầu trang danh sách (`ListLoTrinhs`, cần hỏi lại): mô tả hộp hỏi "Thêm 54 module nháp theo khung đề xuất (chưa ai duyệt). Module đã có mã trùng thì giữ nguyên. Người học không thấy module nháp.". Gọi `App\Support\LoTrinh\KhungDeXuat::nhap(): int`: đọc `database/du-lieu/khung-lo-trinh.json`, với mỗi dòng chưa có mã (kể cả mã của module đã xoá mềm) thì tạo `PathModule` `status` `draft` (qua model để có nhật ký); **không sửa, không xuất bản** module đã có. Thông báo "Đã thêm {n} module nháp." (0 thì "Khung đã có đủ, không thêm module nào."). File hỏng hay thiếu thì thông báo lỗi, không tạo gì.
- Xoá module (mềm): các dòng `path_items` giữ nguyên; tiến độ của người học không đổi.

### 1.5 Màn hình

- Route trong `App.tsx`: `lo-trinh` (`screens/loTrinh/LoTrinh.tsx`), `lo-trinh/:id` (`screens/loTrinh/ModuleLoTrinh.tsx`). `Shell`: thêm vào `NAV`, ngay sau `/hom-nay`, `{ to: '/lo-trinh', khoa: 'khung.loTrinh', icon: Route, dienThoai: false, loTrinh: true }` (biểu tượng `Route` của lucide; đặt tên khác khi nhập để khỏi trùng `Route` của react-router); mục có `loTrinh` chỉ hiện khi `toi.path === true`. Kiểu `Toi` thêm `path?: true`. Trên điện thoại vào Lộ trình từ dòng ở Hôm nay.
- `lib/loTrinh.ts`: kiểu dữ liệu; `apiLoTrinh.doiNhanh(track)` (`PUT`, gọi `quenDaTai()`).
- **`LoTrinh.tsx`**:
  1. Link về Hôm nay, `h1` "Lộ trình học", câu mô tả.
  2. Hộp chọn "Nhánh" (`<select>` có `label`): 5 lựa chọn, chữ "Tiếng Đức tổng quát (2 module)". Đổi là gọi `doiNhanh` rồi hiện dữ liệu mới; đang gửi thì khoá hộp chọn; lỗi thì `role="alert"` câu `doiLoi` và giữ lựa chọn cũ. Khách xem thử: hộp chọn bị khoá.
  3. Mọi nhánh đều 0 module: chỉ câu `chuaCo`. Nhánh đang dùng 0 module mà nhánh khác có: câu `trong`.
  4. Dòng tổng `tong` kèm thanh tiến độ (`role="progressbar"`, có `aria-label`).
  5. Khối "Tiếp theo" (khi `next` khác null): tên module, rồi link tới `next.to` với chữ "{loại}: {tên}" (`lang="de"` cho tên khi `de`).
  6. Mỗi cấp một `section`: `h2` theo `capModule`; danh sách module: tên là link tới `/lo-trinh/{id}` (đặt `lang` khi `title_lang` khác tiếng giao diện), dòng phụ `moduleTienDo`, thanh tiến độ. Module xong có thêm chữ "Xong" (không chỉ màu).
  7. `section` "Theo kỹ năng" (khi `skills` khác rỗng): bảng ba cột Kỹ năng, Đang học phần ("Nội dung A1"), Đã xong ("3/8"); dưới bảng câu `kyNangGhiChu`. **Không có chữ nào nói người học đã đạt một cấp.**
- **`ModuleLoTrinh.tsx`**: link "Về lộ trình"; `h1` tên module; dòng "A1 · 2/7 mục · 29%" kèm thanh tiến độ; mô tả (khi có); module xong thì câu `moduleXong`; danh sách mục (`<ol>`): nhãn loại bằng chữ, tên là link tới `to` (`lang="de"` khi `de`), trạng thái bằng chữ: "Xong", "Chưa làm", hoặc khi có `progress` mà chưa xong: `tienDoTu` (chủ đề), `tienDoCau` (bài nghe). 404 thì `KhongThay`.
- Mở lại hai màn (kể cả quay về từ màn của một mục) thì lấy dữ liệu mới, không dùng bản đã nhớ.
- **Hôm nay**: `HomNayData` thêm `path?`; `ThemHomNay` thêm một dòng là link, đặt **trước** dòng gợi ý kỹ năng: có `next` thì `homNay.loTrinhTiep` tới `/lo-trinh/{module_id}`, không thì `homNay.loTrinhXong` tới `/lo-trinh`.
- Dùng lớp và token đang có; không thêm màu, cỡ chữ mới; khoảng trên tiêu đề lớn hơn khoảng dưới (Impeccable `heading-rhythm`). Không chạy `prettier`.

### 1.6 Dữ liệu riêng

- Không có bảng mới của người học. `user_courses` đã nằm trong `XoaTaiKhoan::BANG_XOA` và `XuatDuLieu::BANG`; kiểm file tải dữ liệu có cột `track`.
- Trang Quyền riêng tư: không đổi.

### 1.7 Chữ giao diện

App (`vi.ts`, `en.ts`). Số nhiều tiếng Anh viết kiểu `một||nhiều`.

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `khung.loTrinh` | Lộ trình | Path |
| `homNay.loTrinhTiep` | Lộ trình học ({p}%): tiếp theo là {ten}. | Learning path ({p}%): next is {ten}. |
| `homNay.loTrinhXong` | Lộ trình học: bạn đã xong mọi module đang có. | Learning path: you have finished every module available. |

Nhóm `loTrinh`:

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `tieuDe` | Lộ trình học | Learning path |
| `moTa` | Các module xếp theo cấp. Mỗi module gom bài ngữ pháp, từ vựng và bài kỹ năng nên học cùng nhau. | Modules by level. Each module groups the grammar, vocabulary and skill tasks that belong together. |
| `veHomNay` | Về Hôm nay | Back to Today |
| `nhanh` | Nhánh | Track |
| `nhanhTen.general` | Tiếng Đức tổng quát | General German |
| `nhanhTen.daily` | Tiếng Đức đời sống | Everyday German |
| `nhanhTen.work` | Tiếng Đức công việc | German for Work |
| `nhanhTen.academic` | Tiếng Đức học thuật | Academic German |
| `nhanhTen.exam` | Luyện thi | Exam Preparation |
| `nhanhSo` | {ten} ({n} module) | {ten} ({n} module)\|\|{ten} ({n} modules) |
| `doiLoi` | Chưa đổi được nhánh. Thử lại. | Could not change the track. Try again. |
| `chuaCo` | Lộ trình đang được soạn. | The learning path is being prepared. |
| `trong` | Nhánh này chưa có module nào. Hãy chọn nhánh khác. | This track has no modules yet. Choose another track. |
| `tong` | Đã xong {x}/{n} module · {p}% nội dung | {x} of {n} modules done · {p}% of the content |
| `tienDo` | Tiến độ: {p}% | Progress: {p}% |
| `tiepTheo` | Tiếp theo | Next |
| `mucTiep` | {loai}: {ten} | {loai}: {ten} |
| `capModule` | {cap} · {x}/{n} module đã xong | {cap} · {x}/{n} modules done |
| `moduleTienDo` | {x}/{n} mục · {p}% | {x}/{n} items · {p}% |
| `moduleDong` | {cap} · {x}/{n} mục · {p}% | {cap} · {x}/{n} items · {p}% |
| `xong` | Xong | Done |
| `chuaLam` | Chưa làm | Not done |
| `theoKyNang` | Theo kỹ năng | By skill |
| `cotKyNang` | Kỹ năng | Skill |
| `cotCap` | Đang học phần | Working on |
| `cotXong` | Đã xong | Done |
| `capNoiDung` | Nội dung {cap} | {cap} content |
| `kyNangGhiChu` | Bảng này đếm phần nội dung bạn đã làm ở từng cấp. Đây không phải chứng nhận trình độ. | This table counts the content you have done at each level. It is not a certificate of your level. |
| `kyNang.vocab` | Từ vựng | Vocabulary |
| `kyNang.grammar` | Ngữ pháp | Grammar |
| `kyNang.listen` | Nghe | Listening |
| `kyNang.read` | Đọc | Reading |
| `kyNang.write` | Viết | Writing |
| `kyNang.speak` | Nói | Speaking |
| `loai.grammar` | Ngữ pháp | Grammar |
| `loai.topic` | Từ vựng | Vocabulary |
| `loai.read` | Đọc | Reading |
| `loai.listen` | Nghe | Listening |
| `loai.write` | Viết | Writing |
| `loai.speak` | Nói | Speaking |
| `loai.exam` | Đề luyện | Practice test |
| `veLoTrinh` | Về lộ trình | Back to the learning path |
| `cacMuc` | Nội dung của module | In this module |
| `tienDoTu` | {x}/{n} từ đã học | {x}/{n} words studied |
| `tienDoCau` | {x}/{n} câu đã đạt | {x}/{n} sentences passed |
| `moduleXong` | Bạn đã xong module này. | You have finished this module. |
| `canMang` | Cần có mạng để xem lộ trình. | You need a connection to see the learning path. |

Chữ của trang quản trị chỉ có tiếng Việt, đã ghi ở 1.2 và 1.4.

### 1.8 Bài mẫu và tài khoản thử

- `NoiDungThuSeeder::loTrinhMau()` (gọi cuối `run()`; chạy lại không nhân đôi, theo `code`):

| Mã | Cấp | Trạng thái | Nhánh | Tên Anh / Việt | Mục, theo thứ tự |
| --- | --- | --- | --- | --- | --- |
| `A1-M01` | 1 | published | general, daily, exam | Personal information and introductions / Thông tin cá nhân và giới thiệu | `grammar` g-A1-22; `topic` banh-mi-tu-vung; `read` "Im Supermarkt"; `listen` "Im Café"; `write` "E-Mail: Einladung zum Geburtstag"; `speak` "Sich vorstellen"; `exam` "Übungstest A1" |
| `A1-M04` | 1 | published | general | Food, shopping and money / Ăn uống, mua sắm và tiền | `topic` so-dem-tu-vung; `grammar` g-A1-23 |
| `A1-M02` | 1 | **draft** | general | Family, relationships and appearance / Gia đình, các mối quan hệ và ngoại hình | `grammar` g-A1-23 |
| `A2-M01` | 2 | published | general | Travel and transport / Du lịch và phương tiện đi lại | (không có mục) |

  `sort` theo số trong mã. Người học chỉ thấy hai module đầu.
- Tài khoản 33: `TAI_KHOAN_G5_TUAN_9 = [33]`, `SO_TAI_KHOAN_HOC = 33`; làm như tài khoản 32 (dùng được AI ngay); mỗi lần chạy xoá `user_lesson_progress`, `reading_progress` của nó và đặt `user_courses.track` về NULL. Sửa số đếm ở `NguoiHocThuSeederTest` (66 thành 68) và chú thích ở `phien.ts`.
- Helper Pest trong `tests/Pest.php`: `taoModule(array $muc = [], array $doi = []): int` (module đã xuất bản, cấp 1, nhánh `general`, mã tự tăng; `$muc` là danh sách `[kind, content_id]`, trống thì tự gắn một bài đọc từ `taoBaiDoc()`). Chủ đề và bài ngữ pháp cho test: lấy từ `(new NoiDungThuSeeder)->tao()->taoLuyenTap()` (thuộc tính `chuDe`, `bai`, `the`).

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: máy chủ

- [x] 1.1: migration, `schema.sql`, số đếm.
- [x] 1.2: hai model, `LoTrinh`, `KyNangYeu::coAi`.
- [x] 1.3: `LoTrinhController`, 3 route, `KhoaHoc::luuMucTieu`, khoá `path` ở `GET toi` và `GET hom-nay`, bảng route của test.
- [x] 1.4: `LoTrinhResource`, `MucRelationManager`, `KhungDeXuat`, nút nhập khung.
- [x] Helper và test Pest ở mục 3 (dòng 1 đến 8). `php -l`, đẩy, đọc CI.

### Đợt 2: app

- [x] 1.5: `lib/loTrinh.ts`, hai màn, route, mục ở `Shell`, dòng ở Hôm nay; chữ ở 1.7.
- [x] Test Vitest ở mục 3 (dòng 9 đến 11). `eslint`, `tsc`, `vitest`, đẩy, đọc CI.

### Đợt 3: kiểm

- [x] Seeder: tài khoản 33, `loTrinhMau()` (1.8).
- [x] `tests/e2e/g5-tuan9.spec.ts` (mục 3 dòng 12); thêm `/app/lo-trinh` vào `tests/e2e/bao-mat.spec.ts`. Test trình duyệt cũ còn đạt (Hôm nay của các tài khoản thử nay có thêm dòng lộ trình; thanh bên có thêm mục).
- [x] `dien-tap` trên nhánh: migration chạy xong; hai bảng mới 0 dòng; `user_courses` không đổi số dòng; bảng khác của người học không đổi.
- [x] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính trên hai màn mới, hai cỡ màn hình (cảnh báo `body-text-viewport-edge` của bản DOM đã lưu là nền, bỏ qua); `nightly`.
- [x] `huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 9 của G5"; bẫy mới nếu gặp), `lo-trinh-g5.md`, `viec-cua-nguoi-dung.md` (việc mới: chọn người duyệt khung; bấm "Nhập khung đề xuất"; gắn nội dung vào vài module A1 rồi xuất bản; xem màn Lộ trình), dòng "Việc đang làm" của `CLAUDE.md`, ghi chú mục 5.

## 3. Tự kiểm tuần 9 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Bản đồ: test tên **"module nháp, đã ẩn, đã xoá, module không còn mục nào hiện được: không có trong bản đồ và 404 ở route có {id}"**; không có module nào thì `tracks` đủ 5 với 0, `levels` rỗng; xếp theo cấp rồi `sort`; chỉ cấp có module mới có trong `levels`; đủ khoá; tên theo tiếng giao diện (`vi` thiếu tên Việt thì ra tên Anh, `title_lang` `en`); khách xem được, phần trăm 0 | `LoTrinhApiTest` (mới) |
| 2 | Mục hiện được: bài ngữ pháp nháp, chủ đề đã ẩn, chủ đề không có thẻ, bài đọc nháp, bài nghe riêng của người khác, đề luyện không còn phần nào: mục biến mất, `items` giảm, không lộ tên; người không dùng được AI không thấy mục `write`, `speak` và vẫn lên được 100%; API không bao giờ trả `content_id` của mục bị ẩn | `LoTrinhApiTest` |
| 3 | Tiến độ từng loại: bảy loại ở 1.2 mỗi loại một ca (trước 0, sau khi làm thì đúng số); chủ đề 2/5 thẻ ra `progress` `{x: 2, n: 5}` và module tính 0,4; bài nghe 1/3 câu; `percent` làm tròn đúng (1/7 ra 14, 2/7 ra 29); `done`, `summary`, `next` đúng; mọi mục xong thì `next` sang module sau, hết thì null; tiến độ của người khác không lẫn | `LoTrinhTienDoTest` (mới) |
| 4 | Không mất tiến độ: gỡ một mục thì dòng tiến độ của nội dung còn nguyên và phần trăm tính lại; gắn lại thì mục xong ngay; xoá mềm module rồi khôi phục cũng vậy; đổi nhánh không ghi, không xoá bảng tiến độ nào | `LoTrinhTienDoTest` |
| 5 | Nhánh: chưa chọn thì theo `goal` (bảng `THEO_MUC_TIEU`, một ca mỗi dòng); nhánh theo `goal` chưa có module thì ra `general` và `chosen` false; `PUT` lưu, `chosen` true, bản đồ chỉ còn module của nhánh đó, `tracks[].modules` đúng; `track` lạ 422; khách 403 và không ghi; chưa ghi danh khoá học thì `PUT` tạo dòng `user_courses`; `GET lo-trinh/{id}` của module ngoài nhánh đang dùng vẫn 200 | `LoTrinhNhanhTest` (mới) |
| 6 | Kỹ năng: lấy cấp thấp nhất còn mục chưa xong; xong hết thì cấp cao nhất; `exam` không tính; chỉ tính module của nhánh đang dùng; kỹ năng không có mục thì không có dòng | `LoTrinhTienDoTest` |
| 7 | `GET toi` có `path` chỉ khi có module đã xuất bản; `GET hom-nay` có `path` chỉ khi nhánh đang dùng có module hiện được (đúng `percent`, `next`), khách không có; **không có module nào thì `LoTrinh::banDo` chạy đúng một truy vấn** (đếm bằng `DB::listen`); `HieuNangHocTest` còn đạt | `LoTrinhApiTest`, `HieuNangHocTest` |
| 8 | Quản trị: tạo, sửa; mã trùng, mã có dấu cách, thiếu tên Anh, không chọn nhánh báo đúng ô; chưa có mục thì không xuất bản được, có mục thì được và có `reviewed_at`, `reviewed_by`; người không có quyền xuất bản không đổi được trạng thái; vai trò không có quyền nội dung 403; bảng con: thêm đủ bảy loại, sai loại và trùng báo lỗi, mục thứ 41 bị từ chối, nội dung bị ẩn hiện "không còn dùng được"; nút nhập khung: lần đầu thêm 54 module nháp (A0 có 6), không module nào `published`, lần hai thêm 0, module đã sửa tay giữ nguyên; xoá module giữ `path_items` | `LoTrinhQuanTriTest` (mới) |
| 9 | Màn Lộ trình: hộp chọn 5 nhánh có số module, đổi nhánh gọi `PUT` và hiện dữ liệu mới, lỗi thì báo và giữ nhánh cũ, khách bị khoá; hai câu báo trống; dòng tổng và thanh tiến độ có tên; khối Tiếp theo; các cấp và module có link; module xong có chữ "Xong"; bảng kỹ năng và câu ghi chú; **trang không có chữ "Trình độ" hay "bạn đã đạt"** | `screens/loTrinh/LoTrinh.test.tsx` (mới) |
| 10 | Màn module: dòng tổng, danh sách mục đúng thứ tự, link đúng `to`, `lang="de"` đúng chỗ, trạng thái bốn dạng (Xong, Chưa làm, từ đã học, câu đã đạt), câu module xong, 404 | `screens/loTrinh/ModuleLoTrinh.test.tsx` (mới) |
| 11 | Hôm nay: có `path` với `next` thì dòng `loTrinhTiep` dẫn tới module; `next` null thì dòng `loTrinhXong`; không có `path` thì không có dòng. Thanh bên: có mục "Lộ trình" chỉ khi `toi.path` | `HomNay.test.tsx`, `components/Shell.test.tsx` (hoặc file test đang kiểm thanh bên) |
| 12 | Trình duyệt (tài khoản 33, hai cỡ màn hình): Hôm nay có dòng lộ trình → bấm tới module "Thông tin cá nhân và giới thiệu" → 7 mục, "0/7 mục · 0%" → mở mục Ngữ pháp, bấm "Đánh dấu đã đọc" → quay lại module thấy mục đó "Xong" và "1/7 mục · 14%" → mở mục Đọc, đánh dấu đã đọc → "2/7 mục · 29%" → Về lộ trình: thấy cấp A1, hai module, không thấy "Gia đình, các mối quan hệ và ngoại hình" và "Du lịch và phương tiện đi lại"; bảng kỹ năng có dòng Ngữ pháp "Nội dung A1" · "1/2" → đổi nhánh sang "Luyện thi (1 module)": còn một module, module đó vẫn "2/7 mục · 29%" → đổi lại "Tiếng Đức tổng quát (2 module)": hai module, module đó vẫn "2/7 mục · 29%" → `GET /api/v1/lo-trinh/{id của A1-M02}` trả 404. Hai màn mới đạt axe WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console, không vi phạm CSP; `chupDu` màn lộ trình và màn module | `tests/e2e/g5-tuan9.spec.ts` (mới) |

## 4. Xong tuần 9 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `dien-tap` và `nightly` đạt; Impeccable 0 lỗi chính.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g5-tuan9`.
4. Báo người dùng tối đa 8 dòng: mười hai mục tự kiểm kèm số test; kết quả `dien-tap`; việc lệch ở mục 5; hỏi đưa lên `main` (có migration: hai bảng mới, một cột mới ở `user_courses`); nói rõ **sau deploy người học chưa thấy Lộ trình** cho tới khi có module được xuất bản; việc của người dùng: chọn người duyệt khung, bấm "Nhập khung đề xuất", gắn nội dung vào vài module A1 rồi xuất bản; việc kế tiếp theo `docs/lo-trinh-g5.md` (việc lẻ "cổng G5").

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Opus, lúc làm: **không thêm mục "Lộ trình" lên thanh trên**. Thêm mục thứ chín làm thanh trên của máy tính (1280 px, có Hỏi AI) chật, đè lên nút Góp ý; axe báo lỗi tương phản ở 11 test trình duyệt. Lộ trình vào từ dòng ở Hôm nay; đang ở Lộ trình thì mục Hôm nay sáng (`cung`). Khoá `path` của `GET toi` vẫn giữ để sau dùng.
- Opus, lúc làm: module "xong" khi mọi mục xong (không dựa vào `percent` làm tròn bằng 100).
- Opus, lúc làm: test trình duyệt không gọi thẳng API (Sanctum cần Referer của app); kiểm module nháp và module không có mục bằng chữ không hiện trên trang.
- Opus, lúc làm: `dien-tap` đạt (`71c6e9e`): migration 3 giây, hai bảng mới 0 dòng, `user_courses` và các bảng khác không đổi số dòng.

- Fable, lúc soạn: khung 54 module chỉ có tên tiếng Anh trong gói; tên tiếng Việt trong `khung-lo-trinh.json` do Fable dịch, chưa ai duyệt. Nhánh của từng module đặt máy móc theo cấp mà gói ghi cho nhánh (vd nhánh công việc gồm mọi module A2 đến C1), nên lúc đầu các nhánh chỉ khác nhau ở khoảng cấp; người duyệt bỏ bớt nhánh ở từng module trong quản trị.
- Fable, lúc soạn: "trình độ từng kỹ năng" làm thành bảng đếm nội dung đã làm ở từng cấp, vì kế hoạch G5 yêu cầu không hiện phần trăm hoàn thành thành cấp CEFR. Muốn có xếp lớp thật thì cần bài kiểm tra xếp lớp, để việc sau.
- Fable, lúc soạn: chủ đề từ vựng tính "đã học" khi thẻ có mức từ 1 trở lên (đã học ít nhất một lần), không đòi mức "Đã thuộc", để module lên được 100% trong thời gian hợp lý.
- Fable, lúc soạn: người không dùng được AI không thấy mục Viết, Nói trong module; khi họ bật AI thì các mục đó hiện ra và phần trăm của module giảm xuống. Đây là hành vi chủ ý.
- Fable, lúc soạn: 6 mục tiêu ở Cài đặt (`goal`) vẫn giữ; nhánh mặc định suy từ mục tiêu, người học đổi được ở màn Lộ trình. Hai chỗ chưa gộp làm một.
