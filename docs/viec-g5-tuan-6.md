# G5 tuần 6: Viết (danh sách việc)

Viết 05/12/2026, sau khi tuần 5 đã lên `main` (`edb78ac`). Nhánh `work/g5-tuan6` (đã tạo, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 6: quyết định đã chốt, bảng, API, lời nhắc AI, chữ giao diện hai tiếng, bài mẫu. Không dò lại, không tra web. Chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng. Phần B của tuần 4 (phép đo) là việc riêng, không làm ở đây.

**Xong tuần này thì có gì:**

- **Đề viết** do quản trị đưa lên: đề bài tiếng Đức, các ý cần có, số từ gợi ý, bảng tiêu chí chấm, bài mẫu (nếu có).
- **Người học viết rồi nộp:** AI chấm từng tiêu chí (điểm và nhận xét), chỉ lỗi, đưa bài đã sửa và gợi ý cho lần sau.
- **Sửa và nộp lại:** so điểm từng tiêu chí với lần trước và tô chữ đã đổi giữa hai bài. Giữ 10 lần nộp gần nhất mỗi đề.
- Mục Bài viết mở từ trang Bài tập (cạnh Viết câu, chỉ hiện khi tài khoản dùng được AI).

**Không làm tuần này:** người học tự ra đề; chấm bài viết tay (ảnh); AI viết hộ hay ba phiên bản câu trả lời (tuần 7); đề theo dạng kỳ thi và bấm giờ (tuần 8); xu, chuỗi ngày, mục tiêu ngày cho bài viết; đọc khi mất mạng; lưu nháp trên máy chủ; sửa `ai-thu`; áp `access_tier` (để G4); đọc, ghi hay cầm khoá; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- `writing_submissions` và model `WritingSubmission` đã có (đang dùng cho Viết câu, `kind` `sentence`). Tuần này **có migration**: một bảng mới `writing_tasks`, thêm 5 cột vào `writing_submissions` (bảng của người học), một quyền lợi, một dòng `ai_prompts`. Phải chạy `dien-tap` trước khi hỏi đưa lên `main`.
- Bài viết theo đề dùng `kind` `exam_writing` đã ghi sẵn trong chú thích cột. **Không sửa chú thích cột `kind`** (khỏi `->change()`).
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Thư viện do quản trị đưa lên: model, luật xuất bản phải có nguồn, trang quản trị, API chỉ bài đã xuất bản, 404 cho nháp, ẩn, xoá: **mẫu để chép** | `ReadingText`, `BaiDoc` (`thuVien`, `lay`, `danhSach`, `chiTiet`, `loiXuatBan`, `chuanThan`, `soTu`, `cap`), `BaiDocResource` (+ `Pages/`), `BaiDocController`, test `BaiDocApiTest`, `BaiDocQuanTriTest` |
| Gọi AI cho người học: cổng, khoá mỗi người, lượt `ai_daily`, trần, nhật ký | `HoiAi::hoiKem`, `TrangThaiAi::kiem`, `TuChoiAi`; mẫu gần nhất: `RutTu::goiY` |
| Thêm một loại AI có dòng `ai_prompts` | `SoanLoiNhac::THAM_SO`, `KhuonAi::KHUON`, `CaiDatAi::LOAI_GOI_MODEL`, `PromptAi::LOAI`, `BoNoiGia::mau`; migration mẫu `2027_02_09_000001_prompt_rut_tu.php`; `seed.sql` (khối `ai_prompts`) |
| Quyền lợi mới và đếm lượt theo ngày của người học | migration `2027_02_02_000001_phu_de_video.php` (`QUYEN_LOI`), `seed.sql`, `TaiPhuDe::kiemLuotNgay` (`QuyenLoi::so`, `LapLich::dauNgay`, `dauNgayMai`) |
| Chặn khách xem thử khi gửi | `BaiNghe::chanKhach` (`khach_khong_gui`, 403) |
| Luật cho chữ người học gõ | `ChuNhap::luat($toiDa)` |
| App: ô nhập, trạng thái hỏi, số lượt còn, danh sách lỗi, mục kết quả | `components/ai/OHoiAi.tsx` (xem để chép kiểu, không dùng thẳng vì cần đếm từ), `KetQuaAi.tsx` (`useHoiAi`, `TrangThaiHoi`, `ConLuotAi`, `DsLoi`, `MucAiKq`, `DoanAi`, `NUT_AI`, `NUT_PHU_AI`, `KHONG_THU_LAI`), `CongAi`, `coTabAi`; màn mẫu `screens/ai/SuaNguPhap.tsx`, `screens/nghe/TuVungBaiNghe.tsx` |
| App: màn danh sách có lọc cấp, màn chi tiết, ô ở Bài tập, `cung` của `Shell` | `screens/doc/DanhSachDoc.tsx`, `BaiDoc.tsx`, `BaiTap.tsx` (khối `coAi` có ô Viết câu), `Shell.tsx` |
| Xoá tài khoản, tải dữ liệu | `writing_submissions` đã nằm trong `XoaTaiKhoan::BANG_XOA` và `XuatDuLieu::BANG` (xuất mọi cột) |
| Dọn máy khi đăng xuất | `donMay` trong `lib/offline.ts` |
| Tài khoản thử dùng được AI ngay, bài mẫu | `NguoiHocThuSeeder` (`TAI_KHOAN_G5_TUAN_4`: `datLaiAi`, ngày sinh, `DongYAi::ghi`, `goiPremium`), `NoiDungThuSeeder::baiDocMau`, `tests/e2e/g5-tuan5.spec.ts`, `tests/e2e/g5-tuan4.spec.ts` |

## 1. Quyết định đã chốt

### 1.1 Bảng (migration `2027_02_23_000001_bai_viet.php`; sửa `schema.sql` cùng lúc, chú thích cột giống hệt nhau)

**`writing_tasks`** (đặt trong `schema.sql` ngay trước `writing_submissions`; chú thích bảng "Đề viết"):

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED, khoá chính | |
| `lang` | như `reading_texts.lang` | mặc định `de` |
| `title` | VARCHAR(160) NOT NULL | tiếng Đức |
| `prompt` | TEXT NOT NULL | chú thích "đề bài, tiếng Đức" |
| `prompt_note` | VARCHAR(1000) NULL | "giải thích đề bằng tiếng Việt" |
| `points` | JSON NULL | "các ý bài viết cần có, tối đa 6" |
| `min_words` | SMALLINT UNSIGNED NOT NULL DEFAULT 30 | "số từ gợi ý" |
| `criteria` | JSON NOT NULL | "bảng tiêu chí: [{code, name, max, desc}], 1 đến 6" |
| `sample` | TEXT NULL | "bài mẫu, tiếng Đức" |
| `level`, `access_tier`, `status`, `source_id`, `sort`, `published_at`, 6 cột audit | y như `reading_texts` | cùng kiểu, cùng chú thích |

Chỉ mục: `ix_wtasks_browse (status, level, sort)`, `ix_wtasks_source (source_id)`, `ix_wtasks_created_by`, `ix_wtasks_updated_by`, `ix_wtasks_deleted_by`.

**`writing_submissions`** thêm ở cuối bảng (sau `created_at`), mọi cột NULL để dòng Viết câu cũ không đổi:

| Cột | Kiểu | Chú thích |
| --- | --- | --- |
| `task_id` | BIGINT UNSIGNED NULL | "đề viết (kind exam_writing)" |
| `attempt` | SMALLINT UNSIGNED NULL | "lần nộp thứ mấy của người này cho đề này" |
| `score` | SMALLINT UNSIGNED NULL | |
| `score_max` | SMALLINT UNSIGNED NULL | |
| `word_count` | SMALLINT UNSIGNED NULL | |

Chỉ mục mới: `ix_writing_task (task_id, user_id, id)`. `down()` bỏ chỉ mục, 5 cột, bảng mới, quyền lợi.

**Quyền lợi `writing_daily`** ("Lượt AI chấm bài viết mỗi ngày", `int`, sort 12, mô tả "-1 = không giới hạn"): `free` 1, `lifetime` 0, gói khác 10. Thêm trong cùng migration theo mẫu `QUYEN_LOI` của `phu_de_video`, và vào `seed.sql` (dòng `entitlements`, hai dòng `CASE`, thêm `writing_daily` vào danh sách `lifetime ... IN (...)`).

**Số đếm phải sửa:** `tools/schema/test_compare_schema.py` 102 thành 103; chuỗi trong `.github/scripts/php-checks.sh` `5 55 11` thành `5 60 12`.

### 1.2 Model và luật của đề (`WritingTask`; `App\Support\Viet\DeViet`)

- `WritingTask`: chép `ReadingText` (`GhiNhatKy`, `SoftDeletes`, `$dateFormat = 'U'`, quan hệ `nguon()`); cast `points`, `criteria` thành mảng; `saving`: `trim` các ô chữ, `prompt` và `sample` qua `BaiDoc::chuanThan`, ô rỗng thành NULL, đặt `published_at` khi lần đầu xuất bản.
- `WritingSubmission`: thêm cast `result` thành mảng. Không đổi gì khác.
- Hằng của `DeViet`: `TEN_TOI_DA` 160, `DE_TOI_DA` 2000, `GHI_CHU_TOI_DA` 1000, `Y_TOI_DA` 6 (mỗi ý 200 ký tự), `TIEU_CHI_TOI_DA` 6, `MAU_TOI_DA` 4000, `SO_TU` 10 đến 500, `BAI_TOI_DA` 2500 (ký tự bài nộp), `BAI_TU_TOI_THIEU` 10, `LAN_GIU` 10, `DANH_SACH_TOI_DA` 300.
- **Bảng tiêu chí nhập bằng chữ, mỗi dòng một tiêu chí:** `mã | tên | điểm tối đa | mô tả`. `DeViet::docTieuChi(string $chu): array{0: list<array{code, name, max, desc}>, 1: ?string}` (phần tử thứ hai là lời báo lỗi tiếng Việt, có số dòng). Luật: 1 đến 6 dòng (bỏ dòng trống); `mã` khớp `^[a-z][a-z0-9_]{1,19}$`, không trùng; `tên` 1 đến 60 ký tự; `điểm tối đa` số nguyên 1 đến 10; `mô tả` 0 đến 300 ký tự (được có dấu `|` bên trong: tách tối đa 4 phần). `DeViet::vietTieuChi(array): string` làm ngược lại.
- `DeViet::TIEU_CHI_MAC_DINH` (chữ điền sẵn ở ô khi tạo đề):

```
task | Đúng yêu cầu đề | 5 | Viết đủ các ý của đề, đúng thể loại và người nhận.
coherence | Mạch lạc | 5 | Bố cục rõ, có mở và kết, dùng từ nối hợp lý.
vocab | Từ vựng | 5 | Từ đủ dùng, đúng nghĩa, hợp trình độ.
grammar | Ngữ pháp và chính tả | 5 | Cấu trúc câu, chia động từ, cách, chính tả.
```

- Các ý cần có cũng nhập bằng chữ, mỗi dòng một ý: `DeViet::docY(string): list<string>` (bỏ dòng trống, `trim`); quá 6 dòng hay dòng quá 200 ký tự là lỗi ở ô.
- `DeViet::loiNguon(?int $nguonId): ?string`: cùng điều kiện và cùng câu báo với phần nguồn của `BaiDoc::loiXuatBan` (đổi "Bài" thành "Đề"). Xuất bản chỉ cần thêm điều kiện này; tiêu chí hợp lệ thì bắt buộc cả khi nháp.
- `DeViet::thuVien()`, `lay(int $id)` (404), `danhSach(User)`, `chiTiet(User, stdClass)`: chép cách làm của `BaiDoc`.

### 1.3 Loại AI mới `write`

- Thêm vào `SoanLoiNhac::THAM_SO` (`'write' => ['level', 'task', 'points', 'criteria', 'text']`), `CaiDatAi::LOAI_GOI_MODEL`, `PromptAi::LOAI` (`'write' => 'Chấm bài viết'`), `KhuonAi::KHUON`, `BoNoiGia::mau()`. **Không** thêm vào `BoNhoAi::DUOC_LUU` (chữ riêng của người học) và **không** thêm vào `DUONG_AI` của `tests/Pest.php` (thân trả về khác khuôn, nộp lại y hệt bị từ chối).
- Khuôn:

```php
'write' => [
    'criteria' => ['ds', 6, ['code' => ['chu', 20, true], 'score' => ['so', 0, 10], 'comment' => ['chu', 600, true]], 1],
    'errors' => ['ds', 15, self::LOI],
    'corrected' => ['chu', 4000, true],
    'summary' => ['chu', 800, true],
    'tips' => ['ds', 3, ['chu', 300, true]],
],
```

- Dòng `ai_prompts`: migration `2027_02_23_000002_prompt_cham_viet.php`, chép `prompt_rut_tu` (`kind` `write`, `version` 1, đang dùng, `model` của dòng `lookup` đang dùng, `max_tokens` 4000, `temperature` 0.20; đã có dòng `write` thì không thêm; `down()` xoá); `seed.sql` thêm cùng dòng.
  - `system_prompt`: `PromptBan2::DAU` nối `{"criteria":[{"code":"","score":0,"comment":""}],"errors":[{"wrong":"","right":"","why":""}],"corrected":"","summary":"","tips":[""]}`
  - `user_template`: `Chấm một bài viết tiếng Đức theo đề và bảng tiêu chí, người viết ở trình độ {level}; chấm đúng mức của trình độ đó, không đòi cao hơn. Đề bài: {task} Các ý bài cần có: {points} Bảng tiêu chí, mỗi dòng "mã | tên | tối đa N | mô tả": {criteria} Với mỗi tiêu chí trả đúng một phần tử trong criteria: code là mã của tiêu chí, score là số nguyên từ 0 đến điểm tối đa của tiêu chí đó, comment một hai câu nêu lý do và chỉ chỗ cụ thể trong bài. errors: tối đa 15 lỗi quan trọng nhất; wrong chép nguyên văn chỗ sai trong bài, right là chỗ đã sửa, why ngắn gọn. corrected: cả bài sau khi sửa lỗi, giữ ý và giọng của người viết, không viết lại hay hơn mức cần. summary: hai ba câu nhận xét chung, nêu một điểm làm tốt trước. tips: tối đa ba việc nên làm khi viết lại. Bài lạc đề, không phải tiếng Đức hoặc chỉ chép lại đề thì mọi tiêu chí 0 điểm và nói rõ ở summary. Bài viết: <input>{text}</input>`
- Tham số gửi đi (`ChamBaiViet` soạn): `level` là cấp của đề (`BaiDoc::cap`, đang `private`: đổi thành `public`), đề chưa xếp cấp thì `TrinhDoAi::cua($user)`; `task` là `prompt`; `points` nối bằng `"; "`, không có thì `(không có)`; `criteria` mỗi tiêu chí một dòng `{code} | {name} | tối đa {max} | {desc}`.
- `BoNoiGia::mau()` cho `write`: đọc mã và điểm tối đa từ `thamSo['criteria']` (`/^([a-z][a-z0-9_]*) \| .*? \| tối đa (\d+)/mu`); bài có chữ `deshalb` (không phân biệt hoa thường) thì mọi tiêu chí đủ điểm và `errors` rỗng, không thì mỗi tiêu chí `tối đa − 1` và một lỗi `{wrong: "ich habe gegangen", right: "ich bin gegangen", why: "gehen đi với sein."}`; `comment` `"Nhận xét (AI giả) cho {code}."`; `corrected` là nguyên bài; `summary` `"Nhận xét chung của AI giả."`; `tips` `["Thêm từ nối như deshalb."]`.

### 1.4 Chấm (`App\Support\Viet\ChamBaiViet`)

`nop(User $user, stdClass $de, string $chu): array` theo đúng thứ tự:

1. `BaiNghe::chanKhach($user)`.
2. `$chu = BaiDoc::chuanThan($chu)`; dưới 10 từ (`BaiDoc::soTu`) thì `ValidationException` ở `text` với `__('api.viet_ngan', ['n' => 10])`.
3. `TrangThaiAi::kiem($user, CaiDatAi::tatCa())` (để lỗi cổng ra trước lỗi lượt).
4. Bài giống hệt lần nộp gần nhất của người này cho đề này: `TuChoiAi('viet_chua_sua', 422)`.
5. Lượt ngày: `luot(User): array{limit, used, reset_at}` (`limit` từ `QuyenLoi::so($user, 'writing_daily')`; `used` đếm `writing_submissions` của người này, `kind` `exam_writing`, từ `LapLich::dauNgay`). Hết thì `TuChoiAi('viet_het_luot', 429, ['limit' => …, 'reset_at' => …])`. `-1` là không giới hạn.
6. `HoiAi::hoiKem($user, 'write', […], 'đề viết #'.$de->id, 'writing_task', (int) $de->id)`. Phần trích ghi nhật ký **không bao giờ** chứa bài viết.
7. Ghép kết quả theo thứ tự tiêu chí của đề: tìm phần tử cùng `code` (lấy cái đầu); thiếu tiêu chí nào thì `TuChoiAi('ai_tra_loi_hong', 502)`, không lưu; `score = min(score, max)`; bỏ phần tử có mã lạ.
8. Trong một `DB::transaction`: thêm dòng `writing_submissions` (`kind` `exam_writing`, `card_id` NULL, `verdict` NULL, `content`, `task_id`, `attempt` = lần lớn nhất + 1, `score`, `score_max`, `word_count`, `ai_request_id`, `result`), rồi xoá các lần cũ của người này cho đề này, chỉ giữ `LAN_GIU` dòng mới nhất.

`result` lưu **ảnh chụp tiêu chí** để sửa đề sau này không làm hỏng bài cũ: `{criteria: [{code, name, max, score, comment}], errors, corrected, summary, tips}`.

`ChamBaiViet::baiNop(stdClass $dong): array` trả một bài nộp cho API: `{id, attempt, created_at, text, words, score, max, criteria, errors, corrected, summary, tips}`.

### 1.5 API (`BaiVietController`, trong nhóm đăng nhập như các route học)

| Route | Việc | Lỗi |
| --- | --- | --- |
| `GET viet` | `data`: danh sách (tối đa 300), xếp `level` (NULL cuối), `sort`, `id` | |
| `GET viet/{id}` | đề, các lần nộp của người này | 404 |
| `GET viet/{id}/bai/{bai}` | một bài nộp đầy đủ của chính mình cho đề này | 404 |
| `POST viet/{id}/nop` (`throttle:10,1,viet`) | `text`: `ChuNhap::luat(2500)`; chấm và lưu | 404; 422; 403; 429; lỗi của `HoiAi` |

- `whereNumber('id')`, `whereNumber('bai')`. Chỉ đề `published`, chưa xoá, `lang = NoiDung::LANG`; đề nháp, ẩn, xoá: 404 ở cả ba route có `{id}`.
- Một đề trong danh sách: `id`, `title`, `level`, `min_words`, `attempts` (số lần nộp còn giữ), `last` (`{score, max}` của lần mới nhất, hoặc null).
- Chi tiết: `id`, `title`, `level`, `prompt`, `note`, `points` (mảng), `min_words`, `criteria` (`[{code, name, max, desc}]`), `max` (tổng điểm tối đa), `sample` (chuỗi hoặc null), `submissions` (`[{id, attempt, created_at, words, score, max}]`, mới nhất trước), `latest` (bài nộp đầy đủ mới nhất hoặc null), `quota` (`{limit, used, reset_at}`).
- `bai/{bai}`: phải là của người gọi, đúng `task_id`, `kind` `exam_writing`; không thì 404. Trả `{data: bài nộp}`.
- `nop`: 201 `{data: bài nộp, meta: (meta của HoiAi), quota}`.
- Thêm 4 route vào `RouteBaoVeTest` và 3 route có tham số vào `ROUTE_THAM_SO` của `DuLieuNguoiKhacTest` (tên test ở mục 3, dòng 3 và 4).

Mã lỗi mới (`lang/vi/api.php`, `lang/en/api.php`):

| Mã | HTTP | Tiếng Việt | English |
| --- | --- | --- | --- |
| `viet_ngan` | 422 (ô `text`) | Bài cần ít nhất :n từ. | Your text needs at least :n words. |
| `viet_chua_sua` | 422 | Bài chưa đổi so với lần nộp gần nhất. Hãy sửa rồi nộp lại. | Your text is unchanged since the last submission. Revise it, then submit again. |
| `viet_het_luot` | 429 | Hôm nay bạn đã dùng hết :limit lượt chấm bài viết. | You have used all :limit writing checks for today. |

### 1.6 Quản trị (`DeVietResource`, slug `de-viet`, nhóm "Nội dung", `navigationSort` 6, nhãn "Đề viết"; quyền như `BaiDocResource`)

- Form: Tiêu đề; Cấp; Nguồn (bắt buộc khi xuất bản bằng `required(fn (Get $get) => …)` như `BaiDocResource`, thêm luật `DeViet::loiNguon`); Trạng thái (`QuyenNoiDung::oTrangThai`); Thứ tự; Số từ gợi ý (10 đến 500); Đề bài (`Textarea`, bắt buộc, 2000); Giải thích tiếng Việt (`Textarea`, 1000); Các ý cần có (`Textarea`, chú giải "Mỗi dòng một ý, tối đa 6."); Bảng tiêu chí (`Textarea`, bắt buộc, mặc định `TIEU_CHI_MAC_DINH`, chú giải "Mỗi dòng: mã | tên | điểm tối đa | mô tả. Mã viết thường không dấu, ví dụ grammar."); Bài mẫu (`Textarea`, 4000).
- Hai ô nhiều dòng (`points`, `criteria`) là chữ ở form, là mảng ở model: đổi qua lại bằng `formatStateUsing` và `dehydrateStateUsing`, lỗi báo ở đúng ô bằng luật closure gọi `DeViet::docTieuChi`, `DeViet::docY`. Nếu vướng cast thì đổi ở `mutateFormDataBeforeFill`, `mutateFormDataBeforeCreate`, `mutateFormDataBeforeSave` của hai trang; ghi cách đã chọn vào mục 5.
- Bảng: Đề, Cấp, Số tiêu chí, Số bài nộp (đếm bằng `DB::table` trong `state()`, không `withCount`), Trạng thái, Sửa lần cuối; lọc Cấp, Trạng thái. Xoá mềm; bài nộp của người học **giữ nguyên** (người học hết xem được qua API, vẫn có trong file tải dữ liệu).
- Trang quản trị không xem được bài nộp của người học.

### 1.7 Màn hình

- Route trong `App.tsx`: `viet` (`screens/viet/DanhSachViet.tsx`), `viet/:id` (`screens/viet/BaiViet.tsx`, `export default`, nạp `lazy` trong `<Cho>` như `TuVungBaiNghe`). `Shell`: thêm `'/viet'` vào `cung` của `/bai-tap`. `BaiTap.tsx`: trong khối `coAi`, thêm `<O to="/viet" Icon={NotebookPen} …>` ngay sau ô Viết câu.
- `lib/viet.ts`: kiểu dữ liệu, `apiViet.bai(deId, baiId)`, `apiViet.nop(deId, text)` (gọi `quenDaTai()`), `NHAP = 'viet-nhap:'`, `layNhap(id)`, `luuNhap(id, chu)`, `xoaNhap(id)` (`localStorage`, bọc `try/catch`). `donMay` xoá mọi khoá bắt đầu bằng `viet-nhap:`.
- `lib/soSanh.ts`: `soSanhTu(truoc: string, sau: string): { loai: 'giu' | 'bo' | 'them'; chu: string }[]`. Tách theo khoảng trắng (dấu câu dính vào từ), dãy con chung dài nhất, gộp các từ liền nhau cùng loại thành một mảnh; mỗi bên quá 600 từ thì trả `[]` (không so).
- **`DanhSachViet.tsx`** (chép `DanhSachDoc`): đầu trang, lọc Cấp (chỉ hiện khi có từ hai cấp); mỗi đề: tên (`lang="de"`, link), dòng phụ "A1 · Khoảng 30 từ · Chưa nộp" hoặc "… · 2 lần nộp · gần nhất 16/20". Hai câu báo trống.
- **`BaiViet.tsx`**, từ trên xuống:
  1. Link về danh sách, tên đề (`h1`, `lang="de"`), dòng phụ (cấp, số từ gợi ý).
  2. **Đề bài** (`h2`): `prompt` (`lang="de"`, giữ xuống dòng bằng `whitespace-pre-line`), `note` nếu có, "Bài viết cần có" là `<ul lang="de">` nếu có ý.
  3. `<details>` "Tiêu chí chấm": mỗi tiêu chí tên, "tối đa N điểm", mô tả. `<details>` "Xem bài mẫu…" nếu có `sample`.
  4. **Ô viết:** `<label>` + `<textarea lang="de" rows={10}>`; giá trị ban đầu là nháp trong máy, không có thì `latest.text`, không có thì rỗng. Dưới ô: số từ đang có (`aria-describedby`, không `aria-live`) và câu "Bản nháp được lưu trong máy này."; gõ thì `luuNhap` (trễ 500 ms). Quá 2.500 ký tự: báo và tắt nút (như `OHoiAi`).
  5. **Nộp:** tài khoản không dùng được AI (`!coTabAi(toi?.ai)`, gồm khách xem thử): câu `khongAi`, không có nút. Còn lại bọc trong `CongAi`: nút "Nộp cho AI chấm" (đã có bài nộp thì "Nộp lại"), `Ctrl+Enter` trong ô cũng nộp; nút tắt khi đang nộp, ô rỗng, quá dài, hoặc chữ (sau `trim`) giống `latest.text` (kèm câu `chuaSua`). Dòng "Hôm nay còn n lượt chấm bài viết." khi `quota.limit >= 0`. `TrangThaiHoi` cho đang chấm và lỗi; lỗi 422 của ô `text` hiện dưới ô. Thêm `viet_het_luot` vào `KHONG_THU_LAI`.
  6. Nộp xong: `xoaNhap`, cập nhật `latest`, `submissions`, `quota` từ kết quả, chuyển sang xem lần mới, đưa tiêu điểm tới tiêu đề kết quả (`tabIndex={-1}`).
  7. **Kết quả lần đang xem** (`h2` "Kết quả lần n"): nhãn chữ "AI chấm, chỉ để tham khảo"; "Tổng điểm: x/m"; `<table>` có `<caption>` ẩn, ba cột Tiêu chí, Điểm (`x/max`), Nhận xét (trên điện thoại bảng vẫn là bảng, không tràn ngang: cột nhận xét xuống dòng); Nhận xét chung; Lỗi cần sửa (`DsLoi`, không có lỗi thì câu `khongLoi`); Bài đã sửa lỗi (`lang="de"`, `whitespace-pre-line`); "Lần sau nên" (`<ul>`). `ConLuotAi` ở cuối.
  8. **So với lần trước** (chỉ khi lần đang xem có lần liền trước còn trong `submissions`; tải lần đó bằng `apiViet.bai`, đang tải thì chưa hiện): bảng Tiêu chí, Lần trước, Lần này, Thay đổi; cột Thay đổi là **chữ** "tăng 1", "giảm 2", "giữ nguyên" (không chỉ màu hay mũi tên); so theo `code`, tiêu chí chỉ có ở một bên thì bỏ qua; dòng cuối là tổng. Dưới bảng "Chữ đã đổi": các mảnh của `soSanhTu(trước.text, này.text)`; mảnh thêm là `<ins>` kèm chữ ẩn "(thêm)", mảnh bỏ là `<del>` kèm chữ ẩn "(bỏ)" (`sr-only`), cả hai có kiểu khác nhau ngoài màu (gạch chân, gạch ngang); `soSanhTu` trả rỗng thì bỏ phần này.
  9. **Các lần nộp** (khi có từ hai lần): danh sách nút "Lần 2 · 16/20 · 05/12/2026" (`Intl.DateTimeFormat(ngonNgu(), { dateStyle: 'short' })`), lần đang xem có `aria-current="true"`; bấm thì tải `apiViet.bai` (lần mới nhất dùng `latest`) và hiện kết quả lần đó. Ô viết không đổi khi chuyển lần xem.
  - `nop` hay `bai` trả 404 (đề vừa bị gỡ): thay cả phần thân bằng câu `daGo` và link về danh sách, như `BaiDoc.tsx`.
- Dùng lớp và token đang có (`DESIGN.md`); không thêm màu, cỡ chữ mới. Không chạy `prettier` (repo không có cấu hình, lần trước làm lệch cả file): chỉ `eslint` và `tsc`.

### 1.8 Dữ liệu riêng và quyền riêng tư

- `XoaTaiKhoan`, `XuatDuLieu`: không cần sửa code (bảng đã có, xuất mọi cột); thêm ca kiểm vào test (mục 3, dòng 7).
- Trang Quyền riêng tư (vi, en), không tăng phiên bản: thêm vào danh sách dữ liệu lưu "bài viết bạn nộp và kết quả AI chấm" / "the texts you submit and their AI scoring".
- Nhật ký AI (`ai_requests.input_excerpt`) chỉ ghi "đề viết #mã".

### 1.9 Chữ giao diện

App (`vi.ts`, `en.ts`): `baiTap.baiViet`, `baiTap.baiVietMoTa`, và nhóm `baiViet`. Lọc cấp dùng lại `doc.locCap`, `doc.tatCaCap`. Số nhiều tiếng Anh viết kiểu `một||nhiều`.

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `baiTap.baiViet` | Bài viết | Writing |
| `baiTap.baiVietMoTa` | Viết theo đề, AI chấm từng tiêu chí | Write to a prompt, AI scores each criterion |
| `tieuDe` | Bài viết | Writing |
| `moTa` | Viết theo đề. AI chấm từng tiêu chí, bạn sửa rồi nộp lại. | Write to a prompt. The AI scores each criterion; revise and submit again. |
| `soTu` | Khoảng {n} từ | About {n} word\|\|About {n} words |
| `chuaNop` | Chưa nộp | Not submitted yet |
| `daNop` | {n} lần nộp · gần nhất {x}/{m} | {n} submission · latest {x}/{m}\|\|{n} submissions · latest {x}/{m} |
| `trong` | Chưa có đề viết nào. | No writing tasks yet. |
| `khongKhop` | Không có đề nào khớp bộ lọc. | No tasks match the filter. |
| `veDanhSach` | Về danh sách đề viết | Back to the writing tasks |
| `de` | Đề bài | Task |
| `cacY` | Bài viết cần có | Your text should cover |
| `tieuChi` | Tiêu chí chấm | Scoring criteria |
| `toiDa` | tối đa {n} điểm | up to {n} point\|\|up to {n} points |
| `baiMau` | Xem bài mẫu (nên viết xong rồi mới xem) | Show a sample answer (best after you have written yours) |
| `oViet` | Bài viết của bạn | Your text |
| `demTu` | {n} từ | {n} word\|\|{n} words |
| `nhapDaLuu` | Bản nháp được lưu trong máy này. | Your draft is saved on this device. |
| `nop` | Nộp cho AI chấm | Submit for AI scoring |
| `nopLai` | Nộp lại | Submit again |
| `chuaSua` | Bài chưa đổi so với lần nộp gần nhất. | Your text is unchanged since the last submission. |
| `conLuot` | Hôm nay còn {n} lượt chấm bài viết. | {n} writing check left today.\|\|{n} writing checks left today. |
| `khongAi` | Tài khoản này chưa dùng được AI nên chưa nộp bài để chấm được. | AI is not available for this account yet, so texts cannot be scored. |
| `ketQua` | Kết quả lần {n} | Result of attempt {n} |
| `nhanAi` | AI chấm, chỉ để tham khảo | Scored by AI, for reference only |
| `tong` | Tổng điểm: {x}/{m} | Total: {x}/{m} |
| `bangDiem` | Điểm từng tiêu chí | Score per criterion |
| `cotTieuChi` | Tiêu chí | Criterion |
| `cotDiem` | Điểm | Score |
| `cotNhanXet` | Nhận xét | Comment |
| `nhanXet` | Nhận xét chung | Overall comment |
| `cacLoi` | Lỗi cần sửa | Mistakes to fix |
| `khongLoi` | AI không thấy lỗi nào. | The AI found no mistakes. |
| `daSua` | Bài đã sửa lỗi | Corrected text |
| `goiY` | Lần sau nên | Next time |
| `soSanh` | So với lần {n} | Compared with attempt {n} |
| `cotTruoc` | Lần trước | Before |
| `cotSau` | Lần này | Now |
| `cotDoi` | Thay đổi | Change |
| `tang` | tăng {n} | up {n} |
| `giam` | giảm {n} | down {n} |
| `giu` | giữ nguyên | no change |
| `tongDong` | Tổng | Total |
| `chuDoi` | Chữ đã đổi | What changed in the text |
| `chuThem` | (thêm) | (added) |
| `chuBo` | (bỏ) | (removed) |
| `lichSu` | Các lần nộp | Submissions |
| `lan` | Lần {n} · {x}/{m} · {ngay} | Attempt {n} · {x}/{m} · {ngay} |
| `daiQua` | Bài dài quá {n} ký tự. | Your text is longer than {n} characters. |
| `canMang` | Cần có mạng để xem đề và nộp bài. | You need a connection to open tasks and submit. |
| `daGo` | Đề này vừa được gỡ. | This task has just been removed. |

Chữ của trang quản trị chỉ có tiếng Việt, đã ghi ở 1.2 và 1.6.

### 1.10 Bài mẫu và tài khoản thử

`NoiDungThuSeeder::deVietMau()`, gọi trong `run()` sau `baiDocMau()`; chạy lại không nhân đôi (theo `title`); nguồn `tu-soan`; tiêu chí mặc định.

- **"E-Mail: Einladung zum Geburtstag"** (A1, `sort` 1, `min_words` 30, đã xuất bản)
  - `prompt`: `Sie haben am Samstag Geburtstag und machen eine Party. Schreiben Sie eine E-Mail an Ihre Freundin Lena.`
  - `prompt_note`: `Viết email mời bạn dự sinh nhật. Nhớ có lời chào và lời kết.`
  - `points`: `Warum schreiben Sie?` · `Wann und wo ist die Party?` · `Was soll Lena mitbringen?`
  - `sample`: `Liebe Lena,\n\nich habe am Samstag Geburtstag und mache eine Party. Ich lade dich herzlich ein. Die Party beginnt um 18 Uhr bei mir zu Hause. Kannst du bitte einen Salat mitbringen?\n\nViele Grüße\nAnna`
- **"Meine Wohnung"** (A2, `sort` 2, `min_words` 50, đã xuất bản, không có ý, không có ghi chú, không có bài mẫu)
  - `prompt`: `Beschreiben Sie Ihre Wohnung oder Ihr Zimmer. Was gefällt Ihnen, was gefällt Ihnen nicht?`

Tài khoản 30: `TAI_KHOAN_G5_TUAN_6 = [30]`, `SO_TAI_KHOAN_HOC = 30`; làm như tài khoản 28 (`datLaiAi`, ngày sinh 1990, `DongYAi::ghi`, `goiPremium`), mỗi lần chạy xoá `writing_submissions` của nó. Sửa số đếm ở `NguoiHocThuSeederTest` (60 thành 62) và chú thích ở `phien.ts`.

Helper Pest trong `tests/Pest.php`: `taoDeViet(array $doi = []): int` (đề đã xuất bản, nguồn `nguonDuocDung()`, tiêu chí mặc định đã đọc thành mảng, `level` 1) và `BAI_VIET_MAU` (một bài 12 từ trở lên, không có chữ `deshalb`).

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: máy chủ

- [x] 1.1: hai migration, `schema.sql`, `seed.sql`, hai số đếm.
- [x] 1.2: `WritingTask`, `DeViet` (đọc và viết tiêu chí, các ý, thư viện).
- [x] 1.3: loại AI `write` ở năm chỗ, AI giả. 1.4: `ChamBaiViet`.
- [x] 1.5: `BaiVietController`, 4 route, ba mã lỗi hai tiếng, hai bảng route của test.
- [x] 1.6: `DeVietResource`, trang danh sách, tạo, sửa.
- [x] 1.8: trang Quyền riêng tư. Helper và test Pest ở mục 3 (dòng 1 đến 7). `php -l`, đẩy, đọc CI.

### Đợt 2: app

- [x] 1.7: `lib/viet.ts`, `lib/soSanh.ts`, hai màn, route, ô ở `BaiTap.tsx`, `Shell`, `donMay`, `KHONG_THU_LAI`; chữ ở 1.9.
- [x] Test Vitest ở mục 3 (dòng 8 đến 10); sửa test cũ so nguyên danh sách ô của Bài tập khi có AI (nếu có). `eslint`, `tsc`, `vitest`, đẩy, đọc CI.

### Đợt 3: kiểm

- [x] Seeder: tài khoản 30, `deVietMau()` (1.10).
- [x] `tests/e2e/g5-tuan6.spec.ts` (mục 3 dòng 11); thêm `/app/viet` vào danh sách trang ở `tests/e2e/bao-mat.spec.ts`.
- [x] `dien-tap` trên nhánh (để trống ô `lenh`): migration chạy xong; `writing_tasks` 0 dòng; `writing_submissions` và các bảng người học khác không đổi số dòng.
- [x] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính trên hai màn mới, hai cỡ màn hình (cảnh báo font của bản DOM đã lưu là nền, bỏ qua); `nightly`.
- [x] `huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 6 của G5"; bẫy mới nếu gặp), `lo-trinh-g5.md`, `viec-cua-nguoi-dung.md` (việc mới: đưa 2 đề viết mỗi cấp A1 đến B1; thử nộp bằng tài khoản trong danh sách thử AI), dòng "Việc đang làm" của `CLAUDE.md`, ghi chú mục 5.

## 3. Tự kiểm tuần 6 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Đọc tiêu chí: bảng mặc định đọc ra 4 tiêu chí tổng 20 điểm; `vietTieuChi` rồi `docTieuChi` ra đúng mảng cũ; mô tả có dấu `\|`; lỗi có số dòng cho: 0 dòng, 7 dòng, mã sai dạng, mã trùng, tên rỗng, điểm 0, điểm 11, điểm không phải số, thiếu cột. Các ý: bỏ dòng trống, 7 dòng lỗi, dòng 201 ký tự lỗi | `DeVietTest` (mới, test đơn vị) |
| 2 | Quản trị: tạo, sửa (tiêu chí và các ý lưu thành mảng, mở lại form thấy đúng chữ); tiêu chí sai báo ở ô `criteria`; xuất bản thiếu nguồn, nguồn `unknown`, nguồn không giấy phép báo ở `source_id`; nháp không cần nguồn; người không có `content.publish` không đổi được trạng thái; vai trò không có quyền nội dung 403; xoá đề giữ bài nộp | `DeVietQuanTriTest` (mới) |
| 3 | Thư viện: test tên **"đề nháp, đã ẩn, đã xoá: không có trong danh sách và 404 ở cả ba route có {id}"**; xếp đúng thứ tự; `attempts`, `last` theo từng người; chi tiết đủ khoá, `max` đúng, `quota` đúng theo gói (`datGoiMo(false)` để thử gói miễn phí); khách xem thử xem được đề, `submissions` rỗng | `BaiVietApiTest` (mới) |
| 4 | Bài nộp: test tên **"bài nộp của người khác, của đề khác, của Viết câu: 404"**; bài của mình trả đủ khoá | `BaiVietApiTest` |
| 5 | Nộp (AI giả): 201, điểm từng tiêu chí và tổng đúng (16/20, có `deshalb` thì 20/20), `attempt` tăng dần, dòng lưu đúng cột, `result` có ảnh chụp tiêu chí; AI nhận đúng đề, các ý, bảng tiêu chí, cấp của đề, bài nằm trong `<input>`; `ai_requests` đúng loại, `context_type`, phần trích không có bài viết; không vào `ai_cache`; AI trả điểm vượt tối đa thì cắt về tối đa; mã lạ bị bỏ; thiếu một tiêu chí thì 502 và không lưu; JSON hỏng thì 502 và không lưu; lần thứ 11 xoá lần cũ nhất | `BaiVietNopTest` (mới) |
| 6 | Từ chối, không gọi AI, không lưu: ô rỗng, toàn ký hiệu, 2.501 ký tự, 9 từ (422 ở `text`); bài y hệt lần trước (`viet_chua_sua`; khác khoảng trắng cuối dòng vẫn tính là y hệt); hết `writing_daily` (`viet_het_luot`, có `limit`, `reset_at`; qua ngày mới của người học thì nộp được); khách xem thử 403; năm ca cổng AI như `AiCongTest` (`ai_tam_tat`, `ai_chua_mo`, `ai_can_ngay_sinh`, `ai_chua_du_tuoi`, `ai_can_dong_y`); hết `ai_daily` (`ai_het_luot`); sửa tiêu chí của đề sau khi nộp thì bài cũ vẫn trả tiêu chí cũ | `BaiVietNopTest` |
| 7 | Dữ liệu riêng: xoá tài khoản xoá bài viết của người đó, không đụng người khác; file tải dữ liệu có `task_id`, `attempt`, `score`, `content` của bài viết; `ROUTE_THAM_SO` đủ; `RouteBaoVeTest` đạt; `seed.sql` chạy hai lần ra `5 60 12` | `XoaTaiKhoanTest`, `XuatDuLieuTest`, `DuLieuNguoiKhacTest` |
| 8 | `soSanhTu`: giống hệt (một mảnh `giu`); thêm ở cuối; bỏ ở đầu; thay một từ giữa câu (một `bo`, một `them`); mảnh liền nhau được gộp; chuỗi rỗng; quá 600 từ trả `[]` | `lib/soSanh.test.ts` (mới) |
| 9 | Danh sách: dòng phụ ba dạng (chưa nộp, một lần, nhiều lần), lọc cấp, hai câu báo trống; Bài tập có ô Bài viết khi dùng được AI, không có khi không | `screens/viet/DanhSachViet.test.tsx` (mới) |
| 10 | Màn viết: đề, các ý, tiêu chí, bài mẫu trong `details`; ô lấy nháp trong máy trước `latest.text`; đếm từ; nút tắt khi rỗng, quá dài, chưa sửa; nộp gọi đúng API, xong thì xoá nháp, hiện bảng điểm, lỗi, bài đã sửa, gợi ý, tiêu điểm tới tiêu đề kết quả; lần hai có bảng so sánh với chữ "tăng 1", "giữ nguyên", "giảm 1" và mảnh `ins`, `del` có chữ ẩn; chuyển lần xem tải đúng bài; lỗi 422 hiện dưới ô và giữ chữ; `viet_het_luot` không có nút Thử lại; 404 khi nộp hiện câu đề đã gỡ; tài khoản không có AI thấy câu `khongAi`, không có nút | `screens/viet/BaiViet.test.tsx` (mới) |
| 11 | Trình duyệt (tài khoản 30, hai cỡ màn hình): từ Bài tập vào Bài viết; lọc A2 còn một đề; mở "E-Mail: Einladung zum Geburtstag"; gõ bài bằng bàn phím, `Ctrl+Enter` nộp, thấy "Tổng điểm: 16/20" và một lỗi; sửa bài cho có "deshalb", nộp lại, thấy "20/20", bảng so sánh có "tăng 1" và phần "Chữ đã đổi" có "deshalb"; bấm "Lần 1" thấy lại 16/20; tải lại trang thì ô viết còn bài lần hai; về danh sách thấy "2 lần nộp · gần nhất 20/20". Hai màn đạt axe WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console (lọc 4xx chờ sẵn), không vi phạm CSP; `chupDu` hai màn (màn viết chụp khi đã có so sánh) | `tests/e2e/g5-tuan6.spec.ts` (mới) |

## 4. Xong tuần 6 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `dien-tap` và `nightly` đạt; Impeccable 0 lỗi chính.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g5-tuan6`.
4. Báo người dùng tối đa 8 dòng: mười một mục tự kiểm kèm số test; kết quả `dien-tap`; việc lệch ở mục 5; hỏi đưa lên `main` (có migration: một bảng mới, 5 cột thêm vào `writing_submissions`, một quyền lợi, một lời nhắc AI); việc của người dùng sau deploy: vào quản trị → Đề viết, đưa 2 đề mỗi cấp A1 đến B1, rồi nộp thử một bài bằng tài khoản trong danh sách thử AI và xem AI thật chấm có hợp lý không (lời nhắc sửa được ở quản trị → Prompt → Chấm bài viết); việc kế tiếp theo `docs/lo-trinh-g5.md`.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: bảng tiêu chí nằm ngay trong đề (JSON), nhập bằng chữ từng dòng, chưa có bảng tiêu chí dùng chung; tuần 8 (đề theo dạng kỳ thi) cần thì tách sau. Kết quả lưu ảnh chụp tiêu chí nên tách sau không hỏng bài cũ.
- Fable, lúc soạn: một lượt chấm trừ cả `ai_daily` (đi qua `HoiAi`) lẫn `writing_daily` (đếm bài đã lưu). Lượt AI hỏng không trừ `writing_daily`.
- Fable, lúc soạn: lời nhắc `write` chưa chạy với Gemini thật (CI dùng AI giả; `ai-thu` không có câu cho loại này). Thời gian chờ chung là `config('ai.cho_toi_da', 20)` giây; nếu người dùng báo bài dài hay hết giờ thì nâng riêng cho loại này ở việc sau, không tự sửa tuần này.
- Fable, lúc soạn: bẫy của tuần 5 đã ghi ở `huong-dan-lam-viec.md` mục 5 (luật closure không chạy khi ô trống; `assertActionExists` thay `assertSee`; dataset closure của Pest; không `withCount` qua quan hệ ở bảng Filament).
- Opus, 05/12: hai ô nhiều dòng đổi chữ, mảng ở `mutateFormDataBeforeFill`, `BeforeCreate`, `BeforeSave` của hai trang (gọi `DeVietResource::chuThanhMang`, `mangThanhChu`), không dùng `formatStateUsing`.
- Opus, 05/12: `BaiDoc::cap` đổi thành `public`. Thêm `viet_chua_sua` vào `KHONG_THU_LAI` cùng `viet_het_luot`. `BoNoiGia::mau` cho `write` khi không đọc được tiêu chí nào thì trả một tiêu chí `task` (để `AiKhuonTest` qua). `khongKhop` của danh sách đề không bao giờ hiện (chỉ lọc theo cấp có sẵn), giữ chữ cho tuần sau.
- Opus, 05/12: phần "Chữ đã đổi" mảnh thêm là `<ins>` gạch chân đậm trên nền `bg-sunken`, mảnh bỏ là `<del>` gạch ngang chữ nhạt; chữ ẩn theo tiếng giao diện.
