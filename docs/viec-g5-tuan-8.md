# G5 tuần 8: Đề luyện (danh sách việc)

Viết 05/12/2026, sau khi tuần 7 đã lên `main` (`7859fde`). Nhánh `work/g5-tuan8` (đã tạo, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 8: quyết định đã chốt, bảng, API, chữ giao diện hai tiếng, bài mẫu. Không dò lại, không tra web. Chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng.

**Xong tuần này thì có gì:**

- **Câu hỏi nghe hiểu** cho bài nghe của thư viện (trắc nghiệm, máy chủ chấm): quản trị soạn ở trang Bài nghe; người học vào "Nghe hiểu" từ danh sách bài nghe.
- **Đề luyện** do quản trị ghép từ nội dung đã có: mỗi đề gồm nhiều phần, mỗi phần là một bài đọc, bài nghe có câu hỏi, đề viết hoặc đề nói, kèm điểm tối đa. Đề có thời gian làm và mức đạt.
- **Người học làm đề:** bấm bắt đầu, đồng hồ đếm ngược, làm từng phần ở chính các màn đã có (Đọc, Nghe hiểu, Viết, Nói), quay lại đề, nộp đề; thấy điểm từng phần, từng kỹ năng, tổng phần trăm và "Đạt" hay "Chưa đạt".
- **Hôm nay** có một dòng gợi ý kỹ năng nên luyện, tính từ 7 ngày gần nhất.
- Mục Đề luyện mở từ trang Bài tập (ai cũng thấy; phần Viết, Nói cần tài khoản dùng được AI).

**Không làm tuần này:** đề theo đúng cấu trúc từng kỳ thi (Goethe, telc…); giới hạn số lần nghe; khoá từng phần theo giờ riêng; trộn câu hỏi; chứng chỉ; AI soạn câu hỏi nghe; lưu điểm nghe hiểu ngoài đề; nội dung chỉ dành riêng cho đề (mọi phần trỏ tới nội dung đã xuất bản của thư viện); Lộ trình (tuần 9); áp `access_tier`; đọc, ghi hay cầm khoá; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- Quyền lợi `exam_prep` ("Đề luyện thi") đã có từ đầu: gói miễn phí 1, gói khác -1. Tuần này mới dùng: **số đề khác nhau một người được làm**. Không thêm quyền lợi, không thêm lời nhắc AI, không thêm loại AI.
- Tuần này **có migration**: năm bảng mới, không sửa bảng cũ. Chạy `dien-tap` trước khi hỏi đưa lên `main`.
- Cách làm rẻ nhất đã chọn: **đề không có màn làm bài riêng cho từng kỹ năng**. Người học làm mỗi phần ở màn đã có, mở kèm `?de=<mã đề>&luot=<mã lượt>&phan=<mã phần>`; các route nộp đã có nhận thêm hai tham số tuỳ chọn và ghi kết quả vào lượt làm đề. Chỉ lần nộp đầu tiên của mỗi phần được tính.
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Câu hỏi trắc nghiệm của bài đọc: bảng, model, bảng con ở quản trị, thứ tự lựa chọn, chấm: **mẫu để chép cho bài nghe** | `reading_questions`, `ReadingQuestion`, `CauHoiRelationManager` (bài đọc), `BaiDoc::cauHoi`, `BaiDoc::luaChon`, `BaiDoc::cham`, test `BaiDocApiTest`, `BaiDocTraLoiTest`, phần câu hỏi của `BaiDocQuanTriTest` |
| Form câu hỏi ở app (radio, Nộp, kết quả từng câu, Làm lại) | hàm `CauHoi` trong `screens/doc/BaiDoc.tsx`, chữ nhóm `doc` |
| Trình phát bài nghe (file và YouTube); `timed: false` thì hiện điều khiển của trình phát | `components/nghe/TrinhPhat.tsx` |
| Bài nghe người học xem được, chi tiết, tóm tắt | `BaiNghe::lay($user, $id)`, `chiTiet`, `tomTat`, `NgheController::show` |
| Các route nộp sẽ nhận tham số của đề | `BaiDocController::traLoi`, `BaiVietController::nop`, `BaiNoiController::nop`, `nopDuPhong` |
| Điểm của từng nơi | `BaiDoc::cham` (`correct`, `total`); `ChamBaiViet::nop` (`bai.score`, `bai.max`, `bai.id`); `ChamBaiNoi::nop` (`luot.scores.overall`, `luot.id`) |
| Thư viện do quản trị đưa lên, bảng con sửa trong trang cha, luật khi xuất bản, quyền | `DeVietResource`, `CauHoiRelationManager`, `QuyenNoiDung` |
| Quyền lợi, chặn khách | `QuyenLoi::so($user, 'exam_prep')`, `BaiNghe::chanKhach`, `TuChoiAi` |
| Hôm nay: máy chủ và các dòng phụ | `HomNay::cua` (khoá mới chỉ thêm khi có giá trị), `ThemHomNay` trong `screens/HomNay.tsx`, kiểu `HomNayData` |
| Tài khoản có dùng được AI không | `TrangThaiAi::choToi($user)['state']` (`need_birth_date`, `need_consent`, `ready` là dùng được) |
| App: danh sách, màn chi tiết, các lần làm, ngày ngắn | `screens/viet/DanhSachViet.tsx`, `BaiViet.tsx` (`ngayNgan`, danh sách các lần nộp) |
| Xoá tài khoản, tải dữ liệu, bảng route có tham số | `XoaTaiKhoan::BANG_XOA`, `XuatDuLieu::BANG`, `DuLieuNguoiKhacTest` (`ROUTE_THAM_SO`) |
| Tài khoản thử dùng được AI, bài mẫu, test trình duyệt có micro giả | `NguoiHocThuSeeder` (`TAI_KHOAN_G5_TUAN_7`), `NoiDungThuSeeder` (`baiDocMau`, `baiNgheMau`, `deVietMau`, `deNoiMau`), `tests/e2e/g5-tuan5.spec.ts`, `g5-tuan6.spec.ts`, `g5-tuan7.spec.ts` |

## 1. Quyết định đã chốt

### 1.1 Bảng (migration `2027_03_09_000001_de_luyen.php`; sửa `schema.sql` cùng lúc, chú thích cột giống hệt nhau)

**`listening_questions`** (đặt ngay sau `listening_progress`; chú thích bảng "Câu hỏi nghe hiểu trắc nghiệm"): y hệt `reading_questions`, chỉ đổi `text_id` thành `clip_id`, chú thích `evidence` thành "câu trong lời thoại chứng minh đáp án", tên chỉ mục `ix_lquestions_clip (clip_id, status, sort)`, `ix_lquestions_reviewed_by`, `ix_lquestions_created_by`, `ix_lquestions_updated_by`, `ix_lquestions_deleted_by`.

Bốn bảng còn lại đặt ngay sau `speaking_attempts`:

**`exam_sets`** ("Đề luyện"):

| Cột | Kiểu | Chú thích |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED, khoá chính | |
| `lang` | như `reading_texts.lang` | |
| `title` | VARCHAR(160) NOT NULL | |
| `intro` | VARCHAR(1000) NULL | "giới thiệu đề, tiếng Việt" |
| `level` | TINYINT UNSIGNED NULL | "1–6 = A1–C2" |
| `minutes` | SMALLINT UNSIGNED NOT NULL DEFAULT 60 | "thời gian làm đề, phút" |
| `pass_percent` | TINYINT UNSIGNED NOT NULL DEFAULT 60 | "từ bao nhiêu phần trăm thì đạt" |
| `access_tier`, `status`, `sort`, `published_at`, 6 cột audit | y như `reading_texts` | |

Chỉ mục `ix_esets_browse (status, level, sort)`, `ix_esets_created_by`, `ix_esets_updated_by`, `ix_esets_deleted_by`.

**`exam_parts`** ("Phần của đề luyện"): `id`; `set_id` BIGINT UNSIGNED NOT NULL; `sort` SMALLINT NOT NULL DEFAULT 0; `skill` VARCHAR(10) ascii NOT NULL, chú thích "read, listen, write, speak"; `content_id` BIGINT UNSIGNED NOT NULL, chú thích "mã bài đọc, bài nghe, đề viết hoặc đề nói, theo skill"; `points` SMALLINT UNSIGNED NOT NULL DEFAULT 25, chú thích "điểm tối đa của phần"; `title` VARCHAR(160) NULL, chú thích "tên phần; trống thì lấy tên nội dung"; `created_at`, `updated_at` INT UNSIGNED NULL. Chỉ mục `ix_eparts_set (set_id, sort)`, `ix_eparts_content (content_id)`.

**`exam_attempts`** ("Lượt làm đề luyện"): `id`; `user_id`; `set_id`; `status` VARCHAR(10) ascii NOT NULL, chú thích "doing, done"; `started_at` INT UNSIGNED NOT NULL; `deadline_at` INT UNSIGNED NOT NULL; `finished_at` INT UNSIGNED NULL; `score`, `score_max` SMALLINT UNSIGNED NULL; `percent` TINYINT UNSIGNED NULL; `passed` TINYINT(1) NULL; `created_at` INT UNSIGNED NOT NULL. Chỉ mục `ix_eattempts_user (user_id, set_id, id)`, `ix_eattempts_set (set_id)`.

**`exam_part_results`** ("Kết quả từng phần của một lượt làm đề"): `id`; `attempt_id`; `part_id`; `user_id`; `skill` VARCHAR(10) ascii NOT NULL; `points` SMALLINT UNSIGNED NOT NULL, chú thích "điểm tối đa lúc nộp"; `score` SMALLINT UNSIGNED NOT NULL; `detail` JSON NULL, chú thích "đọc, nghe: correct, total; viết: submission_id; nói: attempt_id"; `created_at` INT UNSIGNED NOT NULL. `UNIQUE KEY uq_epresults (attempt_id, part_id)`, `ix_epresults_part (part_id)`, `ix_epresults_user (user_id)`.

**Số đếm phải sửa:** `tools/schema/test_compare_schema.py` 105 thành 110. Không đổi `php-checks.sh`, `test_schema.py`, `AiPromptBan2Test`.

### 1.2 Câu hỏi nghe hiểu

- Model `ListeningQuestion`: chép `ReadingQuestion` (đổi bảng, `clip_id`). `ListeningClip` thêm quan hệ `cauHoi()` (hasMany `clip_id`).
- `BaiDoc::chamCauHoi(Collection $cau, mixed $traLoi): array{correct, total, results}`: tách phần kiểm và chấm ra khỏi `BaiDoc::cham` (ném `ValidationException` ở `answers` y như cũ); `BaiDoc::cham` gọi hàm này rồi ghi `reading_progress` như cũ. `$cau` là các dòng có `id`, `answer`, `distractors`, `evidence`, đã `keyBy('id')`.
- `BaiNghe::cauHoi(int $clipId)`: câu `published`, chưa xoá, xếp `sort`, `id`. `BaiNghe::chiTiet` thêm `questions` (`[{id, kind, question, options}]`, dùng `BaiDoc::luaChon`) **chỉ khi có câu và là bài thư viện**; `BaiNghe::tomTat` (hoặc nơi dựng danh sách thư viện) thêm `questions` (số câu) **chỉ khi lớn hơn 0**. Không bao giờ trả `answer`, `evidence`, `distractors`.
- `POST nghe/{id}/tra-loi` (`throttle:60,1,nghe-hoi`; `NgheController::traLoi`): `answers` như của bài đọc (`required`, `array`, tối đa 20). Lấy bài bằng `BaiNghe::lay`; bài không có câu hỏi (kể cả đường dẫn riêng) thì 422 ở `answers`. Trả `{data: {correct, total, results: [{question_id, correct, answer, evidence}]}}`. **Không lưu gì** ngoài kết quả của đề (mục 1.4). Khách xem thử được chấm.
- Quản trị: `CauHoiNgheRelationManager` ở `BaiNgheResource` (chép `CauHoiRelationManager` của bài đọc, bỏ nhãn AI; tiêu đề "Câu hỏi nghe hiểu"; tối đa 20 câu); `BaiNgheResource::getRelations` trả nó.
- App: route `nghe/:id/cau-hoi` → `screens/nghe/NgheHieu.tsx`: link về danh sách nghe, tên bài (`h1`, `lang="de"`), `TrinhPhat` với `timed: false` (không hiện lời thoại), rồi form câu hỏi. Bài không có câu hỏi: câu `nghe.hieuKhongCo`. Ở danh sách thư viện của `Nghe.tsx`, bài có `questions` thì thêm link "Nghe hiểu ({n} câu hỏi)" dưới dòng phụ.
- Form câu hỏi dùng chung: chuyển hàm `CauHoi` của `BaiDoc.tsx` thành `components/CauHoiTracNghiem.tsx` (`{ cauHoi, lanTruoc, nop: (answers) => Promise<KetQuaDoc>, khiGo, khiNop: (kq) => void }`); `BaiDoc.tsx` và `NgheHieu.tsx` cùng dùng; chữ vẫn là nhóm `doc`. Test của `BaiDoc.test.tsx` phải đạt nguyên.

### 1.3 Đề luyện (`ExamSet`, `ExamPart`; `App\Support\De\DeLuyen`)

- `ExamSet`: chép `WritingTask` (`GhiNhatKy`, `SoftDeletes`; `saving`: `trim`, ô rỗng thành NULL, `published_at`); quan hệ `phan()` (hasMany `ExamPart`, `set_id`, xếp `sort`, `id`). `ExamPart`: model thường, `$dateFormat = 'U'`.
- Hằng của `DeLuyen`: `TEN_TOI_DA` 160, `GIOI_THIEU_TOI_DA` 1000, `PHUT_MIN` 5, `PHUT_MAX` 240, `PHAN_TOI_DA` 12, `DIEM_MIN` 1, `DIEM_MAX` 100, `GIA_HAN_GIAY` 60, `DANH_SACH_TOI_DA` 300, `KY_NANG` (`read` "Đọc", `listen` "Nghe", `write` "Viết", `speak` "Nói"), `BANG` (`read` → `reading_texts`, `listen` → `listening_clips`, `write` → `writing_tasks`, `speak` → `speaking_tasks`).
- `DeLuyen::noiDung(string $skill): Builder`: nội dung người học xem được của kỹ năng đó (`published`, chưa xoá, đúng `lang`; `listen` thêm `owner_user_id IS NULL` và có ít nhất một câu hỏi nghe đã xuất bản).
- `DeLuyen::cacPhan(int $setId): list<array{id, skill, title, points, content_id}>`: các phần mà nội dung còn xem được, xếp `sort`, `id`; `title` là `exam_parts.title`, trống thì tên nội dung.
- `DeLuyen::thuVien()`: đề `published`, chưa xoá, đúng `lang`. Đề không còn phần nào xem được thì không có trong danh sách và 404. `DeLuyen::lay(int $id)`.
- Luật xuất bản (báo ở ô `status`): đề phải có ít nhất một phần mà nội dung còn xem được. Câu báo: "Thêm ít nhất một phần có nội dung đã xuất bản rồi mới xuất bản đề."

### 1.4 Làm đề (`App\Support\De\LamDe`)

- `batDau(User $user, stdClass $de): array`: `BaiNghe::chanKhach`. Đã có lượt `doing` của đề này (sau khi `capNhat`) thì trả lượt đó. Chưa có: kiểm `exam_prep` (đếm số `set_id` khác nhau trong `exam_attempts` của người này, không kể đề này; `limit` khác -1 và số đó `>= limit` thì `TuChoiAi('de_luyen_gioi_han', 403, ['limit' => …])`); tạo lượt `doing`, `deadline_at = started_at + minutes * 60`.
- `capNhat(stdClass $luot): stdClass`: lượt `doing` mà `now > deadline_at + GIA_HAN_GIAY` thì chốt với `finished_at = deadline_at`. Gọi ở mọi nơi đọc lượt.
- `chot(stdClass $luot, ?int $luc = null): stdClass`: `score` = tổng `exam_part_results.score` của các phần còn trong `cacPhan`; `score_max` = tổng `points` của `cacPhan`; `percent` = làm tròn `score * 100 / score_max` (0 khi `score_max` là 0); `passed` = `percent >= pass_percent`; `status` `done`; `finished_at`. Chốt hai lần thì lần hai không đổi gì.
- `ghiNeuCo(Request $request, User $user, string $skill, int $contentId, float $tiLe, array $chiTiet): ?array`: không có cả hai tham số `exam_attempt`, `exam_part` (số nguyên dương) thì trả null. Có thì trả `['recorded' => bool]`; ghi được khi: lượt của chính người này, `doing`, chưa quá `deadline_at + GIA_HAN_GIAY`; phần thuộc đề của lượt, đúng `skill`, đúng `content_id`; phần chưa có kết quả. Ghi bằng `insertOrIgnore` (khoá `uq_epresults`): `score = round(points * tiLe)` với `tiLe` kẹp trong 0 đến 1. **Không bao giờ ném lỗi và không làm hỏng lượt nộp chính.**
- Bốn nơi gọi (mỗi controller thêm luật `'exam_attempt' => ['sometimes', 'integer', 'min:1']`, `'exam_part'` tương tự; kết quả khác null thì thêm khoá `exam` vào JSON trả về):

| Route | `skill` | `tiLe` | `chiTiet` |
| --- | --- | --- | --- |
| `POST doc/{id}/tra-loi` | `read` | `correct / total` | `{correct, total}` |
| `POST nghe/{id}/tra-loi` | `listen` | `correct / total` | `{correct, total}` |
| `POST viet/{id}/nop` | `write` | `score / max` | `{submission_id, score, max}` |
| `POST noi/{id}/nop`, `nop/du-phong` | `speak` | `overall / 100` | `{attempt_id, overall}` |

- `luot(stdClass $luot): array` cho API: `{id, set_id, status, started_at, deadline_at, finished_at, parts: [{id, skill, title, points, content_id, done, score, detail}], skills, score, max, percent, passed}`. `score` của phần chưa nộp là null. `skills` (`[{skill, score, max, percent}]`, theo thứ tự `read`, `listen`, `write`, `speak`, chỉ kỹ năng có trong đề) và `score`, `max`, `percent`, `passed` chỉ có giá trị khi `done`, còn lại null (mảng rỗng với `skills`). `detail` đặt lại thứ tự khoá khi đọc (MySQL xếp lại khoá JSON).

### 1.5 API (`DeLuyenController`, trong nhóm đăng nhập như các route học)

| Route | Việc | Lỗi |
| --- | --- | --- |
| `GET de-luyen` | danh sách (tối đa 300), xếp `level` (NULL cuối), `sort`, `id` | |
| `GET de-luyen/{id}` | đề, các phần, các lượt của người này | 404 |
| `POST de-luyen/{id}/bat-dau` (`throttle:10,1,de-luyen`) | lượt đang làm (200) hoặc lượt mới (201) | 404; 403 |
| `GET de-luyen/luot/{luot}` | một lượt của chính mình (đã `capNhat`) | 404 |
| `POST de-luyen/luot/{luot}/nop` (cùng throttle) | chốt lượt; lượt đã chốt thì trả nguyên | 404 |

- Một đề trong danh sách: `id`, `title`, `level`, `minutes`, `parts` (số phần), `skills` (các kỹ năng có trong đề, theo thứ tự chuẩn), `attempts` (số lượt đã chốt), `best` (`{percent, passed}` của lượt cao điểm nhất, hoặc null), `doing` (bool).
- Chi tiết: `id`, `title`, `intro`, `level`, `minutes`, `pass_percent`, `max`, `parts` (`cacPhan`), `attempts` (`[{id, no, finished_at, percent, passed}]`, mới nhất trước, `no` đếm từ 1 theo thứ tự làm), `doing` (lượt đang làm đầy đủ hoặc null), `quota` (`{limit, used}`; `used` là số đề khác nhau đã làm). Khách xem thử: `attempts` rỗng, `doing` null.
- Lượt của đề đã ẩn hay đã xoá: `GET …/luot/{luot}` và `nop` trả 404.
- Thêm vào `ROUTE_THAM_SO` của `DuLieuNguoiKhacTest`: 2 route có `{id}`, 2 route có `{luot}`, và `POST nghe/{id}/tra-loi` (tên test ở mục 3).

Mã lỗi mới (`lang/vi/api.php`, `lang/en/api.php`):

| Mã | HTTP | Tiếng Việt | English |
| --- | --- | --- | --- |
| `de_luyen_gioi_han` | 403 | Gói của bạn làm được :limit đề luyện và bạn đã dùng hết. Bạn vẫn làm lại được đề đã mở. | Your plan includes :limit practice tests and you have used them all. You can still retake the tests you have opened. |

### 1.6 Quản trị

- `DeLuyenResource` (slug `de-luyen`, nhóm "Nội dung", `navigationSort` 8, nhãn "Đề luyện"; quyền như `DeVietResource`). Form: Tiêu đề; Cấp; Thời gian làm (phút, 5 đến 240, mặc định 60); Mức đạt (phần trăm, 1 đến 100, mặc định 60); Trạng thái (luật xuất bản ở 1.3; khi tạo mới chưa có phần nên chưa xuất bản được); Thứ tự; Giới thiệu (`Textarea`, 1000). Bảng: Đề, Cấp, Số phần, Phút, Số lượt làm (`DB::table` trong `state()`), Trạng thái.
- `PhanRelationManager` (quan hệ `phan`, tiêu đề "Các phần của đề"): Kỹ năng (`Select` `DeLuyen::KY_NANG`, `live()`); Nội dung (`Select` có tìm kiếm, lựa chọn là `DeLuyen::noiDung($skill)` theo `title`, đổi kỹ năng thì xoá lựa chọn; phải thuộc đúng kỹ năng, không thì báo ở ô); Điểm tối đa (1 đến 100, mặc định 25); Tên phần (không bắt buộc, 160); Thứ tự. Một nội dung của một kỹ năng chỉ có một lần trong đề (báo ở ô Nội dung). Phần thứ 13 bị từ chối như câu thứ 21 của bài đọc. Bảng: Thứ tự, Kỹ năng, Nội dung (tên; nội dung không còn xem được thì chữ "không còn dùng được"), Điểm.
- Xoá đề (mềm): lượt làm của người học giữ nguyên.

### 1.7 Gợi ý kỹ năng ở Hôm nay (`App\Support\Hoc\KyNangYeu`)

- `cua(User $user): ?array{skill, reason, score, to}`. Bảy ngày: từ `now - 7 * 86400`.
- Kỹ năng được xét, theo thứ tự `listen`, `read`, `write`, `speak`, khi thư viện có ít nhất một nội dung xem được (`listen`: bài nghe thư viện đã xuất bản, không cần có câu hỏi; ba kỹ năng kia như `DeLuyen::noiDung`); `write`, `speak` chỉ xét khi tài khoản dùng được AI.
- Số liệu 7 ngày của từng kỹ năng (`n` lượt, `tb` điểm trung bình 0 đến 100, null khi không có điểm):
  - `listen`: `listening_progress` theo `updated_at`; `tb` là trung bình `score`.
  - `read`: `reading_progress` có `read_at` hoặc `quiz_at` trong 7 ngày; `tb` là trung bình `quiz_correct * 100 / quiz_total` của các dòng có `quiz_at` trong 7 ngày.
  - `write`: `writing_submissions` `kind` `exam_writing` theo `created_at`; `tb` là trung bình `score * 100 / score_max`.
  - `speak`: `speaking_attempts` `status` `ok` hoặc `old` theo `created_at`; `tb` là trung bình `overall_score`.
- Chọn: kỹ năng đầu tiên có `n = 0` → `reason` `none`, `score` null. Không có thì kỹ năng có `tb` thấp nhất (bỏ qua `tb` null; bằng nhau thì theo thứ tự trên) nếu `tb < 70` → `reason` `low`, `score` là `tb` làm tròn. Còn lại trả null. `to`: `/nghe`, `/doc`, `/viet`, `/noi`.
- `HomNay::cua` thêm khoá `skill_tip` **chỉ khi khác null**. Khách xem thử: không có.
- App: `HomNayData` thêm `skill_tip?`; `ThemHomNay` thêm một dòng là link tới `to` (đặt sau dòng câu sai): `homNay.kyNangChuaLuyen` hoặc `homNay.kyNangThap`.

### 1.8 Màn hình

- Route trong `App.tsx`: `de-luyen` (`screens/de/DanhSachDe.tsx`), `de-luyen/:id` (`screens/de/DeLuyen.tsx`), `nghe/:id/cau-hoi` (`NgheHieu`). `Shell`: thêm `'/de-luyen'` vào `cung` của `/bai-tap`. `BaiTap.tsx`: thêm `<O to="/de-luyen" Icon={ClipboardCheck} …>` ngay sau ô Bài đọc (ngoài khối `coAi`).
- `lib/deLuyen.ts`: kiểu dữ liệu; `apiDe.batDau(id)`, `apiDe.luot(luotId)`, `apiDe.nop(luotId)` (gọi `quenDaTai()`); `useThamSoDe(): { de, luot, phan } | null` (đọc ba số nguyên dương từ `useSearchParams`; thiếu hay sai một số thì null); `thanDe(d)` trả `{ exam_attempt, exam_part }` hoặc `{}`; `duongPhan(de, luot, p)` trả đường tới màn của phần (`/doc/{content_id}`, `/nghe/{content_id}/cau-hoi`, `/viet/{content_id}`, `/noi/{content_id}`) kèm ba tham số.
- `components/DaiDeLuyen.tsx` (`{ d, ghi }`, `ghi` là `null`, `true` hoặc `false`): dải ở đầu màn của phần khi `useThamSoDe()` khác null. `ghi` null: câu `dangLamDe` và link "Quay lại đề" (`/de-luyen/{de}`). `true`: `role="status"` câu `daGhi` và link. `false`: `role="status"` câu `khongGhi` và link.
- Bốn màn của phần (`BaiDoc`, `NgheHieu`, `BaiViet`, `BaiNoi`): hiện `DaiDeLuyen`; lời gọi nộp thêm `thanDe(d)` vào thân (`apiDoc.traLoi`, `apiNghe.traLoi`, `apiViet.nop`, `apiNoi.nop`, `apiNoi.nopDuPhong` nhận thêm tham số tuỳ chọn); `ghi` lấy từ `exam.recorded` của câu trả lời. Không có tham số của đề thì bốn màn chạy y như cũ.
- **`DanhSachDe.tsx`** (chép `DanhSachViet`): dòng phụ "A1 · 20 phút · 4 phần · Chưa làm", "… · Đang làm", hoặc "… · 2 lượt · cao nhất 82% · Đạt" (chưa đạt thì "Chưa đạt"). Tên đề không đặt `lang`.
- **`DeLuyen.tsx`**, ba trạng thái:
  1. **Chưa làm** (không có `doing`, không xem lượt nào): giới thiệu; "Thời gian: N phút · Đạt từ P%"; danh sách phần (`<ol>`: tên kỹ năng bằng chữ, tên phần, điểm tối đa); nút "Bắt đầu làm" (khách xem thử: không có nút); lỗi 403 hiện `message`. Dưới cùng "Các lượt đã làm" (khi có): nút "Lượt 2 · 82% · Đạt · 05/12/2026", bấm thì xem kết quả lượt đó.
  2. **Đang làm:** đồng hồ `role="timer"` "Còn mm:ss" (tính từ `deadline_at` và giờ máy, cập nhật mỗi giây, không `aria-live`); còn đúng 5 phút và khi hết giờ thì một dòng `role="status"` (`con5Phut`, `hetGio`). Danh sách phần: mỗi phần có trạng thái bằng chữ "Chưa làm" hoặc "Đã nộp · 17/25", và link "Làm phần này" (`duongPhan`) khi chưa nộp. Nút "Nộp đề": bấm thì hỏi lại ngay tại chỗ (`role="group"`: còn phần chưa làm thì câu `conPhan`, không thì `nopHoi`; hai nút "Nộp đề", "Làm tiếp"). Hết giờ: tải lại lượt (`apiDe.luot`), máy chủ đã chốt thì sang kết quả. Mở lại màn (kể cả quay về từ màn của phần) thì lấy dữ liệu mới, không dùng bản đã nhớ.
  3. **Kết quả** (lượt `done`): `h2` "Kết quả lượt n", đưa tiêu điểm tới đây sau khi nộp; "Tổng: 82% (82/100)"; chữ **"Đạt"** hoặc **"Chưa đạt"** (không chỉ màu) kèm "mức đạt P%"; "Thời gian làm: m phút"; bảng kỹ năng (Kỹ năng, Điểm `x/max`, Phần trăm); bảng phần (Phần, Kỹ năng, Điểm; phần chưa nộp ghi "Không làm · 0/25"; phần Viết, Nói đã nộp có link "Xem bài đã nộp" tới `/viet/{content_id}`, `/noi/{content_id}`); nút "Làm lại đề" (gọi `batDau`).
- Dùng lớp và token đang có; không thêm màu, cỡ chữ mới; khoảng trên tiêu đề lớn hơn khoảng dưới (Impeccable `heading-rhythm`). Không chạy `prettier`.

### 1.9 Dữ liệu riêng và quyền riêng tư

- `XoaTaiKhoan::BANG_XOA` thêm `exam_attempts`, `exam_part_results`. `XuatDuLieu::BANG` thêm hai bảng đó.
- Trang Quyền riêng tư (vi, en), không tăng phiên bản: thêm "các lượt làm đề luyện và điểm" / "your practice test attempts and scores".

### 1.10 Chữ giao diện

App (`vi.ts`, `en.ts`). Số nhiều tiếng Anh viết kiểu `một||nhiều`.

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `baiTap.deLuyen` | Đề luyện | Practice tests |
| `baiTap.deLuyenMoTa` | Làm đề nhiều kỹ năng, có giờ và điểm | Timed multi-skill tests with a score |
| `nghe.hieu` | Nghe hiểu ({n} câu hỏi) | Comprehension ({n} question)\|\|Comprehension ({n} questions) |
| `nghe.hieuTieuDe` | Nghe hiểu: {ten} | Comprehension: {ten} |
| `nghe.hieuMoTa` | Nghe rồi trả lời câu hỏi. Nghe lại bao nhiêu lần cũng được. | Listen, then answer the questions. Replay as often as you like. |
| `nghe.hieuKhongCo` | Bài này chưa có câu hỏi nghe hiểu. | This clip has no comprehension questions yet. |
| `homNay.kyNangChuaLuyen` | Nên luyện {kyNang}: 7 ngày qua bạn chưa luyện. | Practise {kyNang}: you have not practised it in the last 7 days. |
| `homNay.kyNangThap` | Nên luyện {kyNang}: 7 ngày qua bạn đạt trung bình {x}%. | Practise {kyNang}: your 7-day average is {x}%. |

Nhóm `deLuyen`:

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `tieuDe` | Đề luyện | Practice tests |
| `moTa` | Mỗi đề gồm vài phần Đọc, Nghe, Viết, Nói. Làm trong giờ rồi xem điểm từng kỹ năng. | Each test has reading, listening, writing and speaking parts. Finish in time and see your score per skill. |
| `kyNang.read` | Đọc | Reading |
| `kyNang.listen` | Nghe | Listening |
| `kyNang.write` | Viết | Writing |
| `kyNang.speak` | Nói | Speaking |
| `soPhut` | {n} phút | {n} minute\|\|{n} minutes |
| `soPhan` | {n} phần | {n} part\|\|{n} parts |
| `chuaLam` | Chưa làm | Not started |
| `dangLam` | Đang làm | In progress |
| `daLam` | {n} lượt · cao nhất {x}% | {n} attempt · best {x}%\|\|{n} attempts · best {x}% |
| `dat` | Đạt | Passed |
| `chuaDat` | Chưa đạt | Not passed |
| `trong` | Chưa có đề luyện nào. | No practice tests yet. |
| `veDanhSach` | Về danh sách đề luyện | Back to the practice tests |
| `thoiGian` | Thời gian: {n} phút · Đạt từ {p}% | Time: {n} minutes · Pass mark {p}% |
| `cacPhan` | Các phần | Parts |
| `diemToiDa` | {n} điểm | {n} point\|\|{n} points |
| `batDau` | Bắt đầu làm | Start the test |
| `con` | Còn {gio} | {gio} left |
| `con5Phut` | Còn 5 phút. | 5 minutes left. |
| `hetGio` | Hết giờ. Đề đã được nộp. | Time is up. Your test has been submitted. |
| `phanChuaLam` | Chưa làm | Not done |
| `phanDaNop` | Đã nộp · {x}/{m} | Submitted · {x}/{m} |
| `lamPhan` | Làm phần này | Do this part |
| `nop` | Nộp đề | Submit the test |
| `nopHoi` | Nộp đề bây giờ? | Submit the test now? |
| `conPhan` | Còn {n} phần chưa làm. Phần chưa làm tính 0 điểm. Nộp đề bây giờ? | {n} part is not done and will score 0. Submit now?\|\|{n} parts are not done and will score 0. Submit now? |
| `lamTiep` | Làm tiếp | Keep going |
| `ketQua` | Kết quả lượt {n} | Result of attempt {n} |
| `tong` | Tổng: {p}% ({x}/{m}) | Total: {p}% ({x}/{m}) |
| `mucDat` | mức đạt {p}% | pass mark {p}% |
| `daDung` | Thời gian làm: {n} phút | Time used: {n} minute\|\|Time used: {n} minutes |
| `bangKyNang` | Điểm từng kỹ năng | Score per skill |
| `bangPhan` | Điểm từng phần | Score per part |
| `cotKyNang` | Kỹ năng | Skill |
| `cotPhan` | Phần | Part |
| `cotDiem` | Điểm | Score |
| `cotPhanTram` | Phần trăm | Percent |
| `khongLam` | Không làm · 0/{m} | Not done · 0/{m} |
| `xemBai` | Xem bài đã nộp | Open your submission |
| `lamLai` | Làm lại đề | Retake the test |
| `cacLuot` | Các lượt đã làm | Your attempts |
| `luot` | Lượt {n} · {x}% · {kq} · {ngay} | Attempt {n} · {x}% · {kq} · {ngay} |
| `dangLamDe` | Bạn đang làm một đề luyện. Nộp phần này xong thì quay lại đề. Chỉ lần nộp đầu tiên được tính. | You are taking a practice test. Submit this part, then go back to the test. Only your first submission counts. |
| `daGhi` | Đã ghi kết quả phần này vào đề. | This part has been recorded in your test. |
| `khongGhi` | Kết quả này không được ghi vào đề: phần này đã có kết quả, hoặc đề đã hết giờ. | This result was not recorded: the part already has a result, or the test has ended. |
| `quayLai` | Quay lại đề | Back to the test |
| `canMang` | Cần có mạng để làm đề luyện. | You need a connection to take practice tests. |

Chữ của trang quản trị chỉ có tiếng Việt, đã ghi ở 1.3 và 1.6.

### 1.11 Bài mẫu và tài khoản thử

- `NoiDungThuSeeder::cauHoiNgheMau()` (gọi sau `baiNgheMau()`): bài "Im Café" có hai câu đã xuất bản, chạy lại không nhân đôi:
  1. `main`, `sort` 1: `Was möchte die Person?` · đáp án `einen Kaffee` · sai `einen Tee`, `ein Wasser` · chứng minh `Ich hätte gern einen Kaffee.`
  2. `detail`, `sort` 2: `Welche Tageszeit ist es?` · đáp án `Morgen` · sai `Abend`, `Nacht` · chứng minh `Guten Morgen.`
- `NoiDungThuSeeder::deLuyenMau()` (gọi cuối `run()`): đề **"Übungstest A1"** (A1, 20 phút, mức đạt 60, `sort` 1, đã xuất bản, giới thiệu `Đề mẫu bốn kỹ năng.`), bốn phần mỗi phần 25 điểm theo thứ tự: `read` "Im Supermarkt", `listen` "Im Café", `write` "E-Mail: Einladung zum Geburtstag", `speak` "Sich vorstellen". Chạy lại không nhân đôi (theo `title`).
- Tài khoản 32: `TAI_KHOAN_G5_TUAN_8 = [32]`, `SO_TAI_KHOAN_HOC = 32`; làm như tài khoản 31, mỗi lần chạy xoá `exam_attempts`, `exam_part_results`, `writing_submissions`, `speaking_attempts`, `reading_progress` của nó. Sửa số đếm ở `NguoiHocThuSeederTest` (64 thành 66) và chú thích ở `phien.ts`.
- Helper Pest trong `tests/Pest.php`: `taoCauHoiNghe(int $clipId, array $doi = []): int` (câu đã xuất bản); `taoDeLuyen(array $phan = [], array $doi = []): int` (đề đã xuất bản; `$phan` là danh sách `[skill, content_id, points]`, trống thì tự tạo một phần `read` 25 điểm từ `taoBaiDoc()` có một câu hỏi).

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: nghe hiểu

- [x] 1.1: migration (cả năm bảng), `schema.sql`, số đếm.
- [x] 1.2: `ListeningQuestion`, `BaiDoc::chamCauHoi`, `BaiNghe` (`cauHoi`, `questions`), route `tra-loi`, `CauHoiNgheRelationManager`.
- [x] App: `CauHoiTracNghiem`, `NgheHieu`, link ở `Nghe.tsx`, chữ. Test mục 3 dòng 1, 2, 9. Đẩy, đọc CI.

### Đợt 2: đề luyện, máy chủ

- [x] 1.3: hai model, `DeLuyen`. 1.4: `LamDe`, bốn nơi gọi `ghiNeuCo`.
- [x] 1.5: `DeLuyenController`, 5 route, mã lỗi, bảng route của test. 1.6: `DeLuyenResource`, `PhanRelationManager`. 1.9.
- [x] 1.7: `KyNangYeu`, `HomNay::cua`.
- [x] Helper và test Pest ở mục 3 (dòng 3 đến 8). `php -l`, đẩy, đọc CI.

### Đợt 3: đề luyện, app

- [x] 1.8: `lib/deLuyen.ts`, `DaiDeLuyen`, bốn màn của phần, hai màn mới, route, ô ở `BaiTap.tsx`, `Shell`, dòng ở Hôm nay; chữ ở 1.10.
- [x] Test Vitest ở mục 3 (dòng 10 đến 12); sửa test cũ so danh sách ô của Bài tập (`LuyenTap.test.tsx`). `eslint`, `tsc`, `vitest`, đẩy, đọc CI.

### Đợt 4: kiểm

- [x] Seeder: tài khoản 32, `cauHoiNgheMau()`, `deLuyenMau()` (1.11).
- [x] `tests/e2e/g5-tuan8.spec.ts` (mục 3 dòng 13); thêm `/app/de-luyen` vào `tests/e2e/bao-mat.spec.ts`. Test trình duyệt cũ còn đạt (Hôm nay của các tài khoản thử nay có dòng gợi ý kỹ năng).
- [x] `dien-tap` trên nhánh: migration chạy xong; năm bảng mới 0 dòng; bảng của người học không đổi số dòng.
- [x] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính trên ba màn mới, hai cỡ màn hình (cảnh báo `body-text-viewport-edge` của bản DOM đã lưu là nền, bỏ qua); `nightly`.
- [x] `huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 8 của G5"; bẫy mới nếu gặp), `lo-trinh-g5.md`, `viec-cua-nguoi-dung.md` (việc mới: soạn câu hỏi nghe hiểu cho vài bài nghe; ghép 1 đề luyện mỗi cấp A1 đến B1 rồi làm thử), dòng "Việc đang làm" của `CLAUDE.md`, ghi chú mục 5.

## 3. Tự kiểm tuần 8 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Nghe hiểu, API: chi tiết bài thư viện có `questions` (chỉ câu đã xuất bản, không có `answer`, `evidence`, `distractors`), bài không có câu và đường dẫn riêng không có khoá `questions`; danh sách có số câu chỉ khi lớn hơn 0; test tên **"nghe hiểu: bài nháp, bài riêng của người khác 404; bài không có câu hỏi 422"**; chấm đúng, sai; thiếu câu, thừa câu, `choice` lạ đều 422; không ghi bảng nào; khách xem thử được chấm. `BaiDocTraLoiTest` cũ đạt nguyên sau khi tách `chamCauHoi` | `NgheHieuTest` (mới) |
| 2 | Nghe hiểu, quản trị: tạo, sửa, xoá câu trong bảng con của bài nghe; lựa chọn sai trùng đáp án báo lỗi; câu thứ 21 bị từ chối; xuất bản câu thì có người duyệt | `NgheHieuTest` |
| 3 | Thư viện đề: test tên **"đề nháp, đã ẩn, đã xoá, đề không còn phần nào dùng được: không có trong danh sách và 404 ở cả hai route có {id}"**; xếp đúng; `parts`, `skills` chỉ tính phần còn dùng được (bài đọc bị ẩn thì phần đó biến mất; bài nghe không còn câu hỏi cũng vậy); `attempts`, `best`, `doing` theo từng người; chi tiết đủ khoá, `no` đúng thứ tự, `quota` đúng; khách xem được đề | `DeLuyenApiTest` (mới) |
| 4 | Lượt: test tên **"lượt làm đề của người khác, lượt của đề đã ẩn: 404 ở cả hai route có {luot}"**; bắt đầu 201 rồi gọi lại 200 cùng lượt; `deadline_at` đúng; khách 403; `exam_prep` (`datGoiMo(false)`): đề thứ hai 403 `de_luyen_gioi_han` kèm `limit`, làm lại đề đã mở vẫn được | `LamDeTest` (mới) |
| 5 | Ghi kết quả qua bốn route (bộ chấm giả, AI giả): đọc 2/3 câu đúng ra 17/25; nghe 2/2 ra 25/25; viết 16/20 ra 20/25; nói 78 ra 20/25; câu trả lời có `exam.recorded` true; `detail` đúng khoá; nộp lại cùng phần thì `recorded` false và điểm cũ giữ nguyên; lượt của người khác, phần của đề khác, sai kỹ năng, sai `content_id`, lượt đã chốt, quá hạn hơn 60 giây: `recorded` false, **lượt nộp chính vẫn thành công**; không có tham số thì không có khoá `exam` (các test cũ của bốn route đạt nguyên); tham số sai kiểu 422 | `LamDeTest` |
| 6 | Chốt: nộp đề tính đúng tổng 82/100, 82%, đạt; bảng kỹ năng đúng; phần chưa làm tính 0; mức đạt 90 thì chưa đạt; nộp hai lần không đổi; quá hạn thì `GET` tự chốt với `finished_at = deadline_at`; phần bị gỡ nội dung sau khi nộp không tính vào `score` và `score_max`; sau khi chốt bắt đầu lại ra lượt mới | `LamDeTest` |
| 7 | Quản trị đề: tạo, sửa; phút 4 và 241, mức đạt 0 báo lỗi; chưa có phần thì không xuất bản được, có phần thì được; bảng con: thêm phần đủ bốn kỹ năng, nội dung sai kỹ năng báo lỗi, trùng nội dung báo lỗi, phần thứ 13 bị từ chối, điểm 0 và 101 báo lỗi; quyền; xoá đề giữ lượt làm | `DeLuyenQuanTriTest` (mới) |
| 8 | Gợi ý kỹ năng: không có nội dung nào thì null; chưa luyện gì thì `listen` `none`; đã luyện nghe thì sang `read`; người không dùng được AI không bao giờ ra `write`, `speak`; mọi kỹ năng đã luyện thì ra kỹ năng trung bình thấp nhất dưới 70 (`low`, đúng số); mọi trung bình từ 70 thì null; lượt cũ hơn 7 ngày không tính; `GET hom-nay` có `skill_tip` khi có, không có khoá khi null; khách không có. Dữ liệu riêng: xoá tài khoản xoá hai bảng lượt, file tải dữ liệu có hai bảng, `ROUTE_THAM_SO` đủ | `KyNangYeuTest` (mới), `XoaTaiKhoanTest`, `XuatDuLieuTest`, `DuLieuNguoiKhacTest` |
| 9 | Màn Nghe hiểu: trình phát, câu hỏi, nộp, kết quả; bài không có câu hỏi; link "Nghe hiểu (2 câu hỏi)" ở danh sách chỉ có khi bài có câu. `BaiDoc.test.tsx` đạt nguyên với `CauHoiTracNghiem` | `screens/nghe/NgheHieu.test.tsx` (mới), `Nghe.test.tsx` |
| 10 | Danh sách đề: dòng phụ bốn dạng (chưa làm, đang làm, đạt, chưa đạt), lọc cấp, câu báo trống; Bài tập có ô Đề luyện | `screens/de/DanhSachDe.test.tsx` (mới) |
| 11 | Màn đề: chưa làm (các phần, nút, 403 hiện câu của máy chủ, khách không có nút); đang làm (đồng hồ đếm với đồng hồ giả, câu "Còn 5 phút.", link từng phần có đủ ba tham số, phần đã nộp không có link, hỏi lại khi nộp có số phần chưa làm, "Làm tiếp"); hết giờ thì tải lại lượt và sang kết quả; kết quả ("Đạt"/"Chưa đạt" bằng chữ, hai bảng, "Không làm", link "Xem bài đã nộp", tiêu điểm); xem lượt cũ; "Làm lại đề" | `screens/de/DeLuyen.test.tsx` (mới) |
| 12 | Dải đề ở màn của phần: có tham số thì hiện dải và gửi `exam_attempt`, `exam_part`; `recorded` true, false đổi câu; không có tham số thì không có dải và thân gửi đi như cũ (một ca cho mỗi màn `BaiDoc`, `BaiViet`, `BaiNoi`, `NgheHieu`). Hôm nay: có `skill_tip` thì hiện đúng dòng và link, không có thì không | thêm vào bốn file test của bốn màn, `HomNay.test.tsx` |
| 13 | Trình duyệt (tài khoản 32, hai cỡ màn hình, micro giả, bộ chấm giả, AI giả): Bài tập → Đề luyện → "Übungstest A1" → Bắt đầu làm, thấy đồng hồ; phần Đọc: hai câu đúng một câu sai, nộp, thấy "Đã ghi kết quả", Quay lại đề, thấy "Đã nộp · 17/25"; phần Nghe: hai câu đúng, 25/25; phần Viết: bài không có "deshalb", 20/25; phần Nói: nói 2 giây, 20/25; Nộp đề bằng bàn phím; thấy "Tổng: 82% (82/100)", "Đạt", hai bảng; về danh sách thấy "1 lượt · cao nhất 82% · Đạt"; Hôm nay có dòng gợi ý kỹ năng. Ba màn mới đạt axe WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console, không vi phạm CSP; `chupDu` danh sách đề, màn đang làm, màn kết quả, màn Nghe hiểu | `tests/e2e/g5-tuan8.spec.ts` (mới) |

## 4. Xong tuần 8 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `dien-tap` và `nightly` đạt; Impeccable 0 lỗi chính.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g5-tuan8`.
4. Báo người dùng tối đa 8 dòng: mười ba mục tự kiểm kèm số test; kết quả `dien-tap`; việc lệch ở mục 5; hỏi đưa lên `main` (có migration: năm bảng mới, không sửa bảng cũ); việc của người dùng sau deploy: soạn câu hỏi nghe hiểu cho vài bài nghe, ghép một đề luyện mỗi cấp A1 đến B1 ở quản trị → Đề luyện, rồi làm thử một đề; việc kế tiếp theo `docs/lo-trinh-g5.md`.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Opus, lúc làm: khách xem thử nhận `quota: null` ở chi tiết đề (khách không mở lượt nào), thay vì `{limit, used}`.
- Opus, lúc làm: lượt nộp chỉ có một trong hai tham số `exam_attempt`, `exam_part` thì trả `exam.recorded` false (không phải null), để app biết là không ghi.
- Opus, lúc làm: dòng "Còn 5 phút." hiện suốt 5 phút cuối (vùng `role="status"`), không chỉ đúng một lần; thêm khoá `deLuyen.nopLoi` cho lỗi nộp, bắt đầu.
- Opus, lúc làm: `KyNangYeu` coi `need_birth_date`, `need_consent`, `ready` là dùng được AI, như mục 0.
- Opus, lúc làm: `dien-tap` đạt (fbf03c2): migration 2 giây, năm bảng mới 0 dòng, không bảng nào khác đổi số dòng. Bộ dò Impeccable trên bốn màn mới, hai cỡ: 0 lỗi chính, chỉ cảnh báo nền `body-text-viewport-edge` của DOM đã lưu.

- Fable, lúc soạn: đề chỉ ghép từ nội dung đã xuất bản của thư viện, nên người học cũng thấy các bài đó ngoài đề. Muốn nội dung chỉ dành cho đề thì cần thêm một trạng thái hiển thị; để việc sau (Trung tâm thi, sau G5).
- Fable, lúc soạn: giờ làm đề chỉ chặn ở mức cả đề (quá hạn 60 giây thì không ghi thêm phần nào). Ở màn của phần không có đồng hồ; người học xem giờ ở màn đề.
- Fable, lúc soạn: phần Viết và Nói trong đề vẫn trừ `writing_daily`, `speaking_daily`, `ai_daily` như thường. Hết lượt thì phần đó không nộp được và tính 0 điểm; gói miễn phí (mỗi loại 1 lượt mỗi ngày) vẫn làm đủ một đề mẫu mỗi ngày.
- Fable, lúc soạn: `exam_prep` đếm số đề khác nhau đã mở, không đếm số lượt. Trong lúc công tắc mở đủ chức năng còn bật thì mọi người làm không giới hạn.
- Fable, lúc soạn: `KyNangYeu` chạy tối đa tám truy vấn nhỏ mỗi lần mở Hôm nay (bốn kiểm thư viện, bốn đếm 7 ngày). `HieuNangAiTest` hay test hiệu năng của Hôm nay báo chậm thì gộp truy vấn, không bỏ tính năng.
