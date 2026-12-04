# G5 tuần 3: Nghe 1, chép chính tả chưa có AI (danh sách việc)

Viết 04/12/2026, trước khi tuần 2 làm xong. Làm **sau tuần 2**: nhánh `work/g5-tuan3`, tách từ `main` khi tuần 2 đã lên `main`. Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 3: quyết định đã chốt, bảng mới, luật chấm, giao thức trình phát, chữ giao diện hai tiếng. Không dò lại, không tra web. Tuần 2 sửa một số file chung nên file này chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng.

**Xong tuần này thì có gì:**

- **Thư viện bài nghe** do quản trị đưa lên: file audio (mp3, m4a) hoặc link YouTube, kèm lời thoại.
- **Đường dẫn của tôi:** người học dán link YouTube và lời thoại của video; chỉ mình họ thấy.
- **Chép chính tả:** nghe từng câu, gõ lại, máy tô từng từ đúng, sai, thiếu, thừa; bấm từng chữ của đáp án để tra; câu chưa đạt được ghi lại để luyện lại.
- Mục Nghe mở từ trang Bài tập và từ Sổ tay.

**Người dùng đã chốt 04/12:** tuần 3 **chưa có AI**. Phần Gemini tự chép lời thoại chuyển sang tuần 4, sau việc lẻ 0 (nền AI). Lối dán lời thoại làm ở tuần này được giữ lâu dài.

**Không làm tuần này:** gọi AI dưới bất kỳ dạng nào; người học tải file audio hay video lên; máy chủ tải hay lưu video; lấy tên video hay phụ đề từ YouTube; nạp script của YouTube vào trang (1.6); che hay phủ lớp lên trình phát YouTube; học chép chính tả khi mất mạng; xu, chuỗi ngày, mục tiêu ngày cho bài nghe; bản dịch từng câu; sửa từng câu riêng lẻ (sửa là dán lại cả lời thoại); chia sẻ đường dẫn giữa người học; menu chính mới cho bốn kỹ năng (để tuần sau); đọc, ghi hay cầm khoá; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- Chưa có bảng nào cho bài nghe: tuần này **có migration** (chỉ thêm ba bảng và một quyền lợi).
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Tài nguyên riêng của người học: chặn khách (`chanKhach`), hạn mức theo gói, 404 cho người khác, `TuChoiAi` → JSON: mẫu để chép | `app/Support/Hoc/BoThe.php`, `BoTheController.php`, test `BoTheApiTest.php` |
| Quyền lợi theo gói, -1 là không giới hạn; helper test `datGoiMo(bool)` | `QuyenLoi::so`, `tests/Pest.php` |
| Trang quản trị có tạo, sửa bản ghi; ô trạng thái và quyền sửa nội dung; ô tải file | `NguonResource`, `NguPhapResource`, `QuyenNoiDung`, `LuotNhaps/Pages/CreateLuotNhap.php` (`FileUpload`) |
| Thư mục audio dùng chung: `public/audio` là link tới `~/lernbuch/shared/audio`, còn nguyên qua các lần deploy; workflow audio chỉ giải nén thêm, không xoá | `deploy/remote-deploy.sh`, `app/Support/AmThanh.php` |
| Câu tiếng Đức bấm từng chữ để tra, `tachChu` | `resources/js/app/components/CauBamDuoc.tsx` |
| `fold` (viết thường, ä→ae, ß→ss, bỏ dấu câu), `lev` | `resources/js/app/lib/luyen.ts` |
| Ô dẫn tới một kiểu luyện (`<O to Icon ten moTa>`) | `resources/js/app/screens/luyenTap/BaiTap.tsx` |
| Link từ Sổ tay sang Bộ thẻ (tuần 1): mẫu cho link sang Nghe | `resources/js/app/screens/SoTay.tsx` |
| CSP của app (`cspDayDu`), hiện chưa có `frame-src` | `app/Http/Middleware/DauBaoMat.php` |
| Xoá tài khoản, tải dữ liệu, bảng route có tham số, route phải có đăng nhập và giới hạn | `XoaTaiKhoan::xoaDuLieu`, `XuatDuLieu`, `DuLieuNguoiKhacTest` (`ROUTE_THAM_SO`), `RouteBaoVeTest` |
| Migration chỉ thêm bảng: mẫu | `database/migrations/2027_01_12_000001_so_loi.php` |
| Tài khoản thử cho e2e, đặt lại mỗi lần chạy | `NguoiHocThuSeeder` (`TAI_KHOAN_G5_TUAN_1`), `tests/e2e/phien.ts` |

## 1. Quyết định đã chốt

### 1.1 Bảng mới (migration `2027_01_19_000001_bai_nghe.php`, sửa `schema.sql` và `seed.sql` cùng lúc)

Không khoá ngoại; thời gian `INT UNSIGNED`; có cột audit.

**`listening_clips`** (bài nghe của thư viện và đường dẫn riêng):

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | BIGINT, tự tăng | |
| `lang` | VARCHAR(8) ascii_bin, như `cards.lang` | luôn `de` lúc này |
| `owner_user_id` | BIGINT NULL | NULL: bài của thư viện; có giá trị: đường dẫn riêng của người đó |
| `kind` | VARCHAR(10) ascii | `file` hoặc `youtube` |
| `video_id` | VARCHAR(11) ascii_bin NULL | mã video YouTube |
| `audio_path` | VARCHAR(255) NULL | đường dẫn trong ổ `nghe` |
| `audio_bytes` | INT UNSIGNED NULL | |
| `title` | VARCHAR(120) | |
| `level` | TINYINT UNSIGNED NULL | 1 đến 6, như `cards.level` |
| `timed` | TINYINT(1), mặc định 0 | 1: lời thoại có mốc thời gian |
| `segment_count` | SMALLINT UNSIGNED, mặc định 0 | |
| `status` | cùng kiểu với `cards.status`, mặc định `draft` | đường dẫn riêng luôn `published` |
| `source_id` | SMALLINT UNSIGNED NULL | `content_sources.id`; bài thư viện muốn xuất bản phải có |
| `sort` | INT, mặc định 0 | |
| `created_by`, `updated_by`, `deleted_by` | BIGINT NULL | |
| `created_at`, `updated_at`, `published_at`, `deleted_at` | INT UNSIGNED NULL | |

Chỉ mục: `(owner_user_id, deleted_at)`, `(status, level, sort)`, `(source_id)`.

**`listening_segments`** (câu của lời thoại): `id`, `clip_id`, `sort` (SMALLINT, từ 0), `start_ms` INT NULL, `end_ms` INT NULL (NULL: tới hết), `text` VARCHAR(400). Chỉ mục duy nhất `(clip_id, sort)`.

**`listening_progress`** (kết quả gần nhất của từng người cho từng câu): `user_id`, `segment_id`, `clip_id`, `attempts` (SMALLINT), `passed` (TINYINT 1), `score` (TINYINT, 0 đến 100), `updated_at`. Khoá chính `(user_id, segment_id)`; chỉ mục `(user_id, clip_id)`, `(clip_id)`. Không lưu chữ người học đã gõ.

**Quyền lợi** `dictation_links` ("Đường dẫn nghe riêng", kiểu `int`, mặc định `0`, mô tả "-1 = không giới hạn", `sort` 9): thêm vào `entitlements` và `plan_entitlements` (gói `free`: `3`; các gói khác: `-1`; G4 đặt lại số). Migration chèn bằng `insertOrIgnore` để chạy lại không lỗi.

### 1.2 Lời thoại (`App\Support\Nghe\LoiThoai`)

`LoiThoai::doc(string $van): array{timed: bool, cau: list<array{start_ms: ?int, end_ms: ?int, text: string}>}`. Nhận bốn dạng, tự nhận ra:

1. **SRT:** dòng số thứ tự, dòng `00:00:01,000 --> 00:00:04,000`, các dòng chữ, dòng trống.
2. **WebVTT:** có thể có dòng đầu `WEBVTT`; mốc `00:01.000 --> 00:04.000` hoặc có giờ; bỏ phần cài đặt sau mốc.
3. **Dạng chép từ YouTube:** mốc `m:ss` hoặc `h:mm:ss` đứng riêng một dòng rồi tới dòng chữ, hoặc mốc và chữ cùng một dòng (`0:05 Guten Tag`).
4. **Chữ thường:** không có mốc nào. Tách câu sau `.`, `!`, `?`, `…` khi theo sau là khoảng trắng và chữ hoa hoặc hết dòng; mỗi dòng không trống cũng là ranh giới câu. `timed` là false, mọi mốc NULL.

Luật chung:

- Chuẩn hoá NFC, đổi mọi kiểu xuống dòng về `\n`, bỏ ký tự điều khiển (`\p{Cc}` trừ `\n`, `\p{Cf}`).
- Bỏ thẻ `<…>`, chú thích trong ngoặc vuông (`[Musik]`), dấu `>>` đầu câu; gộp khoảng trắng; bỏ câu rỗng.
- Dạng 3 không có mốc cuối: `end_ms` của một câu là `start_ms` của câu sau; câu cuối NULL.
- **Gộp mảnh** (dạng 1 đến 3): nối các mảnh liền nhau cho tới khi chữ kết thúc bằng `.`, `!`, `?`, `…`, hoặc mảnh gộp đã dài từ 10 giây, hoặc từ 160 ký tự.
- Câu dài hơn 400 ký tự: cắt ở khoảng trắng gần nhất trước ký tự 400; phần sau thành câu mới (cùng mốc cuối, mốc đầu NULL với dạng 4, bằng mốc cuối của phần trước với dạng có mốc).
- Giới hạn: lời thoại vào tối đa `LOI_THOAI_TOI_DA = 30000` ký tự; tối đa `CAU_TOI_DA = 300` câu. Vượt thì ném `ValidationException` ở trường `transcript` (chữ ở 1.10). Không còn câu nào sau khi đọc: lỗi "trống".
- Mốc lùi hoặc sai dạng trong một dòng: coi dòng đó là chữ thường của câu đang đọc, không ném lỗi.

`LoiThoai::xuat(iterable $cau, bool $timed): string` dựng lại chữ để sửa: có mốc thì mỗi câu một dòng `m:ss chữ` (từ một giờ thì `h:mm:ss`), không mốc thì mỗi câu một dòng.

### 1.3 Mã video (`App\Support\Nghe\YouTube::ma(string $url): ?string`)

Chỉ nhận `http://` hoặc `https://`; máy chủ `youtube.com`, `www.youtube.com`, `m.youtube.com`, `music.youtube.com`, `youtube-nocookie.com`, `www.youtube-nocookie.com`, `youtu.be`. Dạng: `/watch?v=ID`, `/shorts/ID`, `/embed/ID`, `/live/ID`, `youtu.be/ID`. `ID` khớp `[A-Za-z0-9_-]{11}`. Mọi thứ khác trả null. Máy chủ **không gọi** YouTube.

### 1.4 Bài nghe và API (`App\Support\Nghe\BaiNghe`, `NgheController`)

Hằng: `TEN_TOI_DA = 120`, `RIENG_TOI_DA = 50` (trần cứng dù gói không giới hạn), `KET_QUA_MOI_LAN = 50`, `FILE_TOI_DA_KB = 5120`.

- `BaiNghe::thuVien()`: bài `owner_user_id` NULL, `status = 'published'`, chưa xoá, `lang = NoiDung::LANG`.
- `BaiNghe::cua(User)`: bài riêng của người đó, chưa xoá.
- `BaiNghe::lay(User, int $id)`: thuộc một trong hai nhóm trên, không thì 404 (bài riêng của người khác, bài nháp, bài đã ẩn, bài đã xoá đều 404).
- `BaiNghe::soDuocTao(User)`: `QuyenLoi::so($user, 'dictation_links')`; -1 thành `RIENG_TOI_DA`; số lớn hơn cũng không vượt `RIENG_TOI_DA`.
- `BaiNghe::ghiLoiThoai(int $clipId, string $van)`: trong một transaction, đọc bằng `LoiThoai::doc`; nếu chữ dựng lại từ các câu đang có (`xuat`) giống hệt chữ dựng lại từ kết quả mới thì không làm gì; khác thì xoá câu cũ, chèn câu mới, đặt `timed`, `segment_count`, và **xoá mọi dòng `listening_progress` của bài đó**.

Route (trong nhóm đăng nhập như các route học; route ghi dùng `throttle:60,1,nghe`, nhớ tiền tố riêng):

| Route | Việc | Lỗi |
| --- | --- | --- |
| `GET nghe` | `data.library`, `data.mine`, `data.failed`; `meta.limit`, `meta.can_create` | |
| `GET nghe/{id}` | bài, các câu, `progress`; bài riêng của mình thì thêm `transcript` | 404 |
| `POST nghe` | tạo đường dẫn riêng: `url`, `title` (tuỳ chọn, trống thì `Video <mã>`), `transcript` | 403 `khach_khong_gui`; 422 trường `url`, `title`, `transcript`; 422 `nghe_du_so` kèm `limit` |
| `PUT nghe/{id}` | sửa `title`, `transcript` của bài riêng | 404 với bài thư viện và bài người khác |
| `DELETE nghe/{id}` | xoá mềm bài riêng, xoá câu và tiến độ của bài | 404 như trên |
| `POST nghe/{id}/ket-qua` | `results`: 1 đến 50 dòng `{segment_id, passed, score}` | 403 khách; 404; 422 khi `segment_id` không thuộc bài, `score` ngoài 0 đến 100 |

- Dạng một bài trong danh sách: `id`, `title`, `level` (`A1`… hoặc null), `kind`, `timed`, `segments`, `passed` (số câu người này đã đạt), `own`.
- Dạng chi tiết: thêm `audio_url` (bài `file`, từ ổ `nghe`) hoặc `video_id`; `segments`: `id`, `start_ms`, `end_ms`, `text`; `progress`: `segment_id → {passed, score}`.
- `data.failed`: các bài có câu mà kết quả gần nhất là chưa đạt: `id`, `title`, `count`. Chỉ tính bài người đó còn xem được.
- `ket-qua`: mỗi dòng tăng `attempts`, ghi `passed`, `score`, `updated_at` (upsert). Khách xem thử luyện được bài thư viện nhưng kết quả không lưu (app không gửi).
- Tạo bài riêng: khoá các bài của người đó (`lockForUpdate`) rồi đếm, như `BoThe::tao`.
- Thư viện trả tối đa 200 bài, xếp theo `level` (NULL cuối), `sort`, `id`.

### 1.5 Quản trị (`BaiNgheResource`, model `ListeningClip`)

- Model `ListeningClip`: `GhiNhatKy`, `SoftDeletes`, `$dateFormat = 'U'`; resource chỉ thấy bài `owner_user_id` NULL (bài riêng của người học **không hiện** trong quản trị).
- Resource: slug `bai-nghe`, tên "Bài nghe", nhóm "Nội dung", quyền `QuyenNoiDung::sua()`; tạo, sửa, xoá được.
- Form: Tiêu đề; Cấp (A1 đến B2, để trống được); Nguồn (`source_id`, chọn từ `content_sources`); Trạng thái (`QuyenNoiDung::oTrangThai()`); Kiểu (`file` hoặc `youtube`); ô tải file (hiện khi kiểu `file`): ổ `nghe`, nhận `audio/mpeg`, `audio/mp4`, `audio/x-m4a`, tối đa `FILE_TOI_DA_KB`; ô link YouTube (hiện khi kiểu `youtube`, lưu `video_id` qua `YouTube::ma`, sai thì báo lỗi ở ô); ô Lời thoại (textarea, lúc sửa điền bằng `LoiThoai::xuat`), dòng giải thích: "Dán SRT, WebVTT, lời thoại chép từ YouTube (có mốc phút:giây), hoặc chữ thường. Sửa lời thoại sẽ xoá tiến độ chép của bài này."
- Lưu: gọi `BaiNghe::ghiLoiThoai`. **Xuất bản cần đủ:** có nguồn, có ít nhất một câu, có file (kiểu `file`) hoặc mã video (kiểu `youtube`); thiếu thì báo lỗi ở ô tương ứng, không lưu.
- Ổ `nghe` (`config/filesystems.php`): `local`, gốc `public_path('audio/nghe')`, URL `/audio/nghe`. Thêm `/public/audio/nghe/` vào `.gitignore`.
- Trần đĩa: tổng `audio_bytes` của bài chưa xoá không vượt `config('nghe.tong_mb')` (file `config/nghe.php`, env `NGHE_TONG_MB`, mặc định 200). Vượt thì từ chối file mới, báo số MB đã dùng. Đầu trang danh sách ghi "Đã dùng x / y MB".
- Đổi file hoặc xoá bài: xoá file cũ khỏi ổ. Xoá bài: xoá mềm, xoá các câu và tiến độ của bài.
- Bảng: tiêu đề, cấp, kiểu, số câu, trạng thái, sửa lần cuối; lọc theo cấp, kiểu, trạng thái.

### 1.6 Trình phát (`components/nghe/TrinhPhat.tsx`, `lib/youtube.ts`)

Một giao diện chung cho hai nguồn: `phat(tuMs, denMs | null)`, `dung()`, `datTocDo(1 | 0.75)`, trạng thái `san-sang | dang-phat | dung | loi`.

- **File:** thẻ `<audio preload="metadata">`. `phat`: đặt `currentTime`, gọi `play()`, tới `denMs` thì `pause()` (nghe `timeupdate`). Tốc độ bằng `playbackRate`.
- **YouTube: không nạp script của YouTube.** Chỉ một `iframe` và `postMessage` (đã kiểm 04/12/2026: trình phát nhúng nhận lệnh qua `postMessage` khi có `enablejsapi=1`):
  - `src`: `https://www.youtube-nocookie.com/embed/<mã>?enablejsapi=1&playsinline=1&rel=0&origin=<origin của app>`; thuộc tính `allow="autoplay; encrypted-media"`, `title` có tên bài. Không đặt `referrerpolicy` (YouTube cần đầu Referer, thiếu thì báo lỗi cấu hình trình phát).
  - Sau sự kiện `load` của iframe: gửi `{"event":"listening","id":"<id>","channel":"widget"}`; lặp lại mỗi 250 ms cho tới khi nhận tin đầu tiên, tối đa 5 giây, quá thì trạng thái `loi`.
  - Lệnh: `{"event":"command","func":"seekTo","args":[<giây>,true]}`, `playVideo`, `pauseVideo`, `setPlaybackRate` (`args: [0.75]`).
  - Tin nhận về (chuỗi JSON): `onReady`; `infoDelivery` với `info.currentTime` (giây), `info.playerState` (1 đang phát, 2 dừng, 0 hết); `onError` với `info` là mã lỗi (2, 5, 100, 101, 150).
  - Mọi `postMessage` gửi đi dùng đích `https://www.youtube-nocookie.com`; chỉ nhận tin có `event.origin` đúng tên miền đó **và** `event.source` là cửa sổ của iframe. Tin không phải JSON thì bỏ qua.
  - `phat`: `seekTo` rồi `playVideo`; khi `currentTime` từ `denMs` thì `pauseVideo`.
  - **Bấm rồi mới tải:** iframe chỉ được tạo sau khi người học bấm "Tải video từ YouTube"; trước đó hiện câu báo ở 1.10. Trình phát rộng tối thiểu 200 × 200, không có lớp nào phủ lên.
- CSP: `cspDayDu` thêm đúng một mục `frame-src https://www.youtube-nocookie.com`. Không đổi `script-src`, `connect-src`, `img-src`. CSP của `/admin` không đổi.
- Bài không có mốc (`timed` false): hiện điều khiển của trình phát (`controls` với file; trình phát YouTube có sẵn), không có nút "Nghe câu này"; người học tự tua.

### 1.7 Chấm một câu (`lib/chepChinhTa.ts`, chấm ở máy người học)

`cham(dapAn: string, go: string): { manh: Manh[]; dat: boolean; diem: number }`.

- Tách từ bằng `tachChu` (chỉ lấy phần `laTu`); dấu câu không chấm.
- So hai dãy từ bằng bảng khoảng cách sửa (thêm, bớt, thay đều giá 1; hai từ coi là khớp khi `fold` bằng nhau), rồi lần ngược để ra từng mảnh theo thứ tự đáp án.
- Loại mảnh:

| Loại | Khi | Tính là đúng |
| --- | --- | --- |
| `dung` | khớp và giống hệt (sau NFC) | có |
| `chinhTa` | khớp nhưng khác chữ hoa, hoặc gõ ae, oe, ue, ss thay cho ä, ö, ü, ß | có, kèm nhắc |
| `saiGo` | thay, từ đáp án từ 4 chữ trở lên và `lev(fold)` bằng 1 | không |
| `sai` | thay, còn lại | không |
| `thieu` | có trong đáp án, không có trong bài gõ | không |
| `thua` | có trong bài gõ, không có trong đáp án | không |

- `diem` = làm tròn(100 × số mảnh `dung` và `chinhTa` / số từ của đáp án); đáp án không có từ nào thì 100.
- `dat` = không có mảnh `saiGo`, `sai`, `thieu`, `thua`.
- Bảng ca trong `lib/chepChinhTa.test.ts`, ít nhất: giống hệt; sai chữ hoa danh từ; `Strasse` cho `Straße`; `schoen` cho `schön`; một lỗi gõ ở từ dài; lỗi gõ ở từ 3 chữ (là `sai`); thiếu một từ giữa câu; thừa một từ; đổi chỗ hai từ; bài gõ rỗng (mọi từ `thieu`, điểm 0); đáp án có dấu câu và số; `geht's` và `E-Mail` là một từ.

### 1.8 Màn hình

- Route trong `App.tsx`: `nghe` (`screens/nghe/Nghe.tsx`), `nghe/:id` (`screens/nghe/ChepChinhTa.tsx`). `Shell`: mục `/bai-tap` thêm `'/nghe'` vào `cung`. `BaiTap.tsx`: thêm một ô `<O to="/nghe">`. `SoTay.tsx`: thêm link sang `/nghe`.
- **`Nghe.tsx`**, ba phần:
  1. Thư viện: lọc theo cấp; mỗi bài: tên, cấp, số câu, "x/y câu đạt". Trống thì có câu báo.
  2. Câu chưa đạt (chỉ hiện khi `failed` không rỗng): mỗi bài một dòng, nút "Luyện lại" dẫn tới `/nghe/<id>?on=1`.
  3. Đường dẫn của tôi (ẩn với khách xem thử): danh sách, nút xoá có hỏi lại ngay tại dòng (không dùng `confirm()`), form thêm: Link YouTube, Tên (tuỳ chọn), Lời thoại (textarea), dòng hướng dẫn và dòng nhắc quyền dùng ở 1.10. Lỗi 422 hiện ở đúng ô; `nghe_du_so` hiện câu của máy chủ. Hết lượt thì form đổi thành câu báo.
- **`ChepChinhTa.tsx`:**
  - Đầu trang: tên bài, link về `/nghe`, thanh "câu n/N".
  - Bài `timed`: nút "Nghe câu này", nút "Nghe chậm" (0,75); bài không mốc: điều khiển của trình phát.
  - Ô gõ: `lang="de"`, `autoCapitalize="off"`, `autoCorrect="off"`, `autoComplete="off"`, `spellCheck={false}`.
  - "Kiểm tra" (ô trống thì tắt nút); "Bỏ qua câu này" (tính chưa đạt, điểm 0, hiện đáp án).
  - Sau khi kiểm: dãy mảnh theo thứ tự đáp án, **mỗi loại có nhãn chữ hoặc ký hiệu riêng, không chỉ khác màu** (từ sai: chữ đã gõ gạch đi, đáp án bên cạnh; từ thiếu: đáp án trong khung nét đứt; từ thừa: gạch đi); một dòng tóm tắt có `aria-live="polite"` ("2 từ sai, 1 từ thiếu" hoặc "Đúng cả câu"); đáp án đầy đủ bằng `<CauBamDuoc>`; nút "Gõ lại câu này", "Câu tiếp".
  - Lời thoại **không hiện** trước khi kiểm hay bỏ qua câu đó.
  - Phím: Enter kiểm tra, Enter lần nữa sang câu tiếp, Shift+Enter nghe lại câu.
  - Hết bài: số câu đạt trên tổng, danh sách số thứ tự câu chưa đạt, nút "Luyện lại câu chưa đạt", link về `/nghe`.
  - `?on=1`: chỉ đi qua các câu có `progress.passed` là false; không còn câu nào thì báo và cho luyện cả bài.
  - Gửi kết quả sau mỗi câu (`POST …/ket-qua`, một dòng). Gửi hỏng thì giữ trong bộ nhớ, gửi kèm ở câu sau; hết bài còn dòng chưa gửi thì hiện câu báo và nút "Gửi lại". Khách xem thử: không gửi.
  - Bài riêng của mình: nút "Sửa lời thoại" mở form sửa (tên, lời thoại lấy từ `transcript`); lưu xong tải lại bài từ câu 1.
  - Mất mạng lúc mở trang: câu báo cần mạng. Trình phát báo `loi`: câu báo video không phát được, vẫn cho gõ nếu người học nghe ở nơi khác.
- `lib/nghe.ts`: kiểu dữ liệu và các lời gọi API.

### 1.9 Dữ liệu riêng và quyền riêng tư

- `XoaTaiKhoan::xoaDuLieu`: xoá bài riêng của người đó, các câu của chúng, và mọi dòng `listening_progress` của người đó. Đếm vào `$dem`.
- `XuatDuLieu`: thêm `listening_links` (bài riêng: tên, mã video, lời thoại dựng lại, ngày tạo) và `listening_progress` (mã bài, tên bài nếu còn xem được, số câu đã thử, số câu đạt).
- `DuLieuNguoiKhacTest` (`ROUTE_THAM_SO`): thêm bốn route có `{id}`.
- Trang quyền riêng tư (vi, en), không tăng phiên bản (cổng G5 mới tăng): thêm vào danh sách dữ liệu lưu "đường dẫn và lời thoại bạn dán, kết quả chép chính tả"; thêm vào danh sách bên thứ ba: "YouTube (Google): khi bạn bấm tải video trong bài nghe, trình duyệt của bạn nối thẳng tới YouTube để phát video và YouTube nhận địa chỉ IP của bạn. Chúng tôi không gửi cho YouTube thông tin tài khoản của bạn." Bản Anh cùng ý.

### 1.10 Chữ giao diện

Máy chủ (`lang/vi/api.php`, `lang/en/api.php`):

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `nghe_du_so` | Bạn đã có đủ :limit đường dẫn. Xoá bớt một đường dẫn để thêm mới. | You already have :limit links. Delete one to add another. |
| `nghe_link_la` | Chỉ nhận link video YouTube. | Only YouTube video links are accepted. |
| `nghe_loi_thoai_trong` | Chưa có lời thoại, hoặc lời thoại không có câu nào đọc được. | The transcript is missing or has no readable sentences. |
| `nghe_loi_thoai_dai` | Lời thoại quá dài (tối đa 30.000 ký tự và 300 câu). | The transcript is too long (at most 30,000 characters and 300 sentences). |

App (`vi.ts`, `en.ts`, nhóm `nghe`; thêm `baiTap.chepChinhTa`, `baiTap.chepChinhTaMoTa`, `soTay.nghe`):

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `baiTap.chepChinhTa` | Chép chính tả | Dictation |
| `baiTap.chepChinhTaMoTa` | Nghe từng câu rồi gõ lại | Listen to each sentence and type it |
| `soTay.nghe` | Bài nghe và câu chưa đạt | Listening and sentences to redo |
| `tieuDe` | Nghe chép chính tả | Dictation |
| `thuVien` | Thư viện | Library |
| `thuVienTrong` | Chưa có bài nghe nào. | No listening items yet. |
| `locCap` | Lọc theo cấp | Filter by level |
| `soCau` | {n} câu | {n} sentences |
| `daDat` | {x}/{n} câu đạt | {x}/{n} sentences passed |
| `chuaDat` | Câu chưa đạt | Sentences to redo |
| `chuaDatDong` | {n} câu chưa đạt | {n} sentences to redo |
| `luyenLai` | Luyện lại | Practise again |
| `cuaToi` | Đường dẫn của tôi | My links |
| `cuaToiTrong` | Bạn chưa thêm đường dẫn nào. | You have not added any links yet. |
| `them` | Thêm đường dẫn | Add a link |
| `link` | Link YouTube | YouTube link |
| `ten` | Tên (không bắt buộc) | Name (optional) |
| `loiThoai` | Lời thoại | Transcript |
| `loiThoaiHuongDan` | Trên YouTube, mở "Hiện bản chép lời" rồi chép cả phần đó vào đây, giữ nguyên các mốc phút:giây. Không có mốc thì bạn tự tua video khi luyện. | On YouTube, open "Show transcript" and paste all of it here, keeping the minute:second marks. Without marks you move through the video yourself. |
| `quyenDung` | Chỉ dán lời thoại bạn được phép dùng cho việc học của riêng mình. Chỉ bạn thấy đường dẫn này. | Only paste transcripts you may use for your own study. Only you can see this link. |
| `luu` | Lưu | Save |
| `xoa` | Xoá | Delete |
| `xoaHoi` | Xoá "{ten}" và kết quả chép của nó? | Delete "{ten}" and its results? |
| `hetLuot` | Bạn đã dùng hết {n} đường dẫn của gói. | You have used all {n} links in your plan. |
| `cauThu` | Câu {n}/{tong} | Sentence {n} of {tong} |
| `ngheCau` | Nghe câu này | Play this sentence |
| `ngheCham` | Nghe chậm | Play slowly |
| `oGo` | Gõ lại câu bạn nghe được | Type what you hear |
| `kiemTra` | Kiểm tra | Check |
| `boQua` | Bỏ qua câu này | Skip this sentence |
| `goLai` | Gõ lại câu này | Try this sentence again |
| `cauTiep` | Câu tiếp | Next sentence |
| `dungCa` | Đúng cả câu. | The whole sentence is correct. |
| `nhacChinhTa` | Chú ý chữ hoa và ä, ö, ü, ß. | Mind capital letters and ä, ö, ü, ß. |
| `tomTat` | {sai} từ sai, {thieu} từ thiếu, {thua} từ thừa. | {sai} wrong, {thieu} missing, {thua} extra. |
| `nhanSai`, `nhanThieu`, `nhanThua`, `nhanChinhTa` | sai, thiếu, thừa, chính tả | wrong, missing, extra, spelling |
| `dapAn` | Đáp án (bấm từng chữ để tra) | Answer (tap a word to look it up) |
| `hetBai` | Bạn đạt {x}/{n} câu. | You passed {x} of {n} sentences. |
| `luyenChuaDat` | Luyện lại câu chưa đạt | Redo the sentences you missed |
| `khongConCau` | Không còn câu nào chưa đạt. | No sentences left to redo. |
| `veNghe` | Về danh sách bài nghe | Back to the list |
| `suaLoiThoai` | Sửa lời thoại | Edit transcript |
| `taiVideo` | Tải video từ YouTube | Load the video from YouTube |
| `baoYouTube` | Video phát từ YouTube. Khi bạn bấm tải, YouTube nhận địa chỉ IP của bạn. | The video plays from YouTube. When you load it, YouTube receives your IP address. |
| `videoLoi` | Video không phát được ở đây (video riêng tư, đã xoá, hoặc không cho nhúng). | This video cannot play here (private, removed, or embedding is off). |
| `canMang` | Cần có mạng để nghe chép chính tả. | You need a connection for dictation. |
| `chuaGui` | Còn {n} kết quả chưa lưu được. | {n} results are not saved yet. |
| `guiLai` | Gửi lại | Send again |

Chữ của trang quản trị chỉ có tiếng Việt, đã ghi ở 1.5.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: máy chủ

- [x] 1.1: migration, `schema.sql`, `seed.sql`.
- [x] 1.2, 1.3: `LoiThoai`, `YouTube`. 1.4: `BaiNghe`, `NgheController`, route, chữ máy chủ.
- [x] 1.5: `ListeningClip`, `BaiNgheResource`, ổ `nghe`, `config/nghe.php`, `.gitignore`.
- [x] 1.6 phần CSP. 1.9: xoá tài khoản, tải dữ liệu, bảng route, trang quyền riêng tư.
- [x] Test Pest ở mục 3 (dòng 1 đến 9). `php -l`, đẩy, đọc CI.

### Đợt 2: app

- [x] 1.7: `lib/chepChinhTa.ts` và bảng ca. 1.6: `lib/youtube.ts`, `TrinhPhat.tsx`.
- [x] 1.8: `lib/nghe.ts`, `Nghe.tsx`, `ChepChinhTa.tsx`, route, ô ở `BaiTap.tsx`, link ở `SoTay.tsx`, `Shell`; chữ ở 1.10.
- [x] Test Vitest ở mục 3 (dòng 10 đến 12). Đủ ba lệnh kiểm, đẩy, đọc CI.

### Đợt 3: kiểm

- [x] Seeder: tài khoản 27 (`TAI_KHOAN_G5_TUAN_3 = [27]`, `SO_TAI_KHOAN_HOC = 27`; mỗi lần chạy xoá bài riêng và `listening_progress` của nó; sửa số đếm ở `NguoiHocThuSeederTest` và chú thích ở `phien.ts`). `NoiDungThuSeeder::run()` thêm hai bài thư viện đã xuất bản, có nguồn: bài `file` "Im Café" (3 câu có mốc; file WAV im lặng 3 giây, 8 kHz, 8 bit, một kênh, seeder tự ghi vào ổ `nghe`) và bài `youtube` "Am Bahnhof" (mã `aaaaaaaaaaa`, 2 câu có mốc).
- [x] `tests/e2e/g5-tuan3.spec.ts` (mục 3 dòng 13); thêm `/app/nghe` vào danh sách trang ở `tests/e2e/bao-mat.spec.ts`.
- [x] `dien-tap` trên nhánh (để trống ô `lenh`): migration chạy xong, ba bảng mới 0 dòng, bảng của người học không đổi số dòng.
- [x] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính trên hai màn mới, hai cỡ màn hình; `nightly`.
- [x] `huong-dan-lam-viec.md` (bảng "Có thêm từ G5 tuần 3"; bẫy: trình phát YouTube chỉ qua `postMessage`, không `referrerpolicy`, sửa lời thoại xoá tiến độ), `lo-trinh-g5.md`, ghi chú mục 5.

## 3. Tự kiểm tuần 3 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | `LoiThoai::doc`: bốn dạng ở 1.2 ra đúng câu và mốc; gộp mảnh theo dấu câu, theo 10 giây, theo 160 ký tự; bỏ thẻ, `[Musik]`, `>>`; câu 900 ký tự bị cắt đúng; quá 30.000 ký tự, quá 300 câu, toàn khoảng trắng đều ném lỗi đúng trường; mốc sai dạng không làm hỏng; `xuat` rồi `doc` lại ra cùng kết quả | `LoiThoaiTest` (mới) |
| 2 | `YouTube::ma`: mười dạng link đúng ra đúng mã; link trang khác, `javascript:`, mã 10 hay 12 ký tự, tên miền giả `youtube.com.evil.test`, chuỗi rỗng đều null | `YouTubeMaTest` (mới) |
| 3 | Đường dẫn riêng: tạo, xem, sửa, xoá; người B nhận 404 ở cả bốn route của bài người A và không thấy nó trong `GET nghe`; khách xem thử 403; link lạ, lời thoại trống, tên 121 ký tự báo đúng ô; sửa lời thoại xoá tiến độ của bài; sửa tên mà giữ lời thoại thì tiến độ còn | `NgheApiTest` (mới) |
| 4 | Hạn mức: gói mở (`datGoiMo(true)`) tạo được tới 50, bài thứ 51 báo `nghe_du_so`; gói `free` (`datGoiMo(false)`) bài thứ 4 báo `nghe_du_so` kèm `limit` 3; xoá một bài thì tạo lại được | `NgheApiTest` |
| 5 | Thư viện: chỉ bài đã xuất bản; bài nháp, đã ẩn, đã xoá không có trong danh sách và 404 khi mở; `passed` đúng theo từng người; `failed` đúng và không tính bài đã ẩn | `NgheThuVienTest` (mới) |
| 6 | Kết quả: ghi mới, ghi lại (tăng `attempts`, đổi `passed`); `segment_id` của bài khác, `score` 101, 51 dòng đều 422 và không ghi gì; bài không xem được 404; khách 403 | `NgheThuVienTest` |
| 7 | Quản trị (`Storage::fake('nghe')`): tạo bài `file` và bài `youtube`; file `.wav`, file 6 MB, link không phải YouTube bị từ chối; vượt `nghe.tong_mb` (đặt 1 trong test) bị từ chối; xuất bản thiếu nguồn, thiếu câu, thiếu file đều báo lỗi; sửa lời thoại thay các câu và xoá tiến độ; xoá bài thì file biến mất; vai trò không có quyền nội dung nhận 403; bài riêng của người học không hiện | `BaiNgheQuanTriTest` (mới) |
| 8 | Dữ liệu riêng: xoá tài khoản xoá bài riêng, câu, tiến độ của người đó và không đụng người khác; file tải dữ liệu có `listening_links`, `listening_progress`; bảng `ROUTE_THAM_SO` đủ; `RouteBaoVeTest` đạt | `XoaTaiKhoanTest`, `XuatDuLieuTest`, `DuLieuNguoiKhacTest` |
| 9 | CSP của app có đúng `frame-src https://www.youtube-nocookie.com`, `script-src` không đổi; CSP của `/admin` không đổi. Quyền lợi `dictation_links` có sau migration và sau seed | `DauBaoMatTest`, `QuyenLoiTest` |
| 10 | `cham`: đủ bảng ca ở 1.7 | `lib/chepChinhTa.test.ts` (mới) |
| 11 | Trình phát: YouTube gửi đúng `listening`, `seekTo`, `playVideo`, `pauseVideo` (khi `currentTime` qua mốc cuối), `setPlaybackRate`; bỏ qua tin sai `origin`, sai `source`, không phải JSON; 5 giây không có tin thì `loi`; `onError` thành `loi`. File: đặt `currentTime`, dừng ở mốc cuối, đổi `playbackRate`. Iframe chưa có trước khi bấm tải | `lib/youtube.test.ts`, `components/nghe/TrinhPhat.test.tsx` (mới) |
| 12 | Màn hình: danh sách ba phần, lọc cấp, form thêm và lỗi từng ô, `nghe_du_so`, xoá có hỏi lại, khách không thấy phần của tôi; chép: lời thoại không có trong DOM trước khi kiểm, nhãn từng loại mảnh, tóm tắt, Enter và Shift+Enter, bỏ qua, hết bài, `?on=1`, gửi kết quả, gửi hỏng rồi gửi lại, khách không gửi, mất mạng, trình phát lỗi | `screens/nghe/Nghe.test.tsx`, `ChepChinhTa.test.tsx` (mới) |
| 13 | Trình duyệt (tài khoản 27, hai cỡ màn hình): từ Bài tập vào Nghe; làm bài "Im Café" bằng bàn phím (một câu đúng, một câu sai thấy nhãn, một câu bỏ qua), hết bài, luyện lại câu chưa đạt; bài "Am Bahnhof" với iframe giả (`page.route` trả một trang nhỏ nói đúng giao thức ở 1.6): bấm tải mới có iframe, bấm "Nghe câu này" thì trang giả nhận `seekTo` đúng giây; thêm một đường dẫn riêng kèm lời thoại chép kiểu YouTube rồi xoá. Hai màn đạt axe WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console, không vi phạm CSP; `chupDu` hai màn | `tests/e2e/g5-tuan3.spec.ts` (mới) |

## 4. Xong tuần 3 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `dien-tap` và `nightly` đạt; Impeccable 0 lỗi chính.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g5-tuan3`.
4. Báo người dùng tối đa 8 dòng: mười ba mục tự kiểm kèm số test; kết quả `dien-tap`; việc lệch ở mục 5; hỏi đưa lên `main` (có migration, chỉ thêm bảng); việc của người dùng sau deploy: vào quản trị → Bài nghe, đưa 3 đến 5 bài có quyền dùng, và **thử tải một file khoảng 4 MB** (nếu máy chủ từ chối thì cần nâng giới hạn tải file của PHP trong trang quản lý alwaysdata); việc kế tiếp theo `docs/lo-trinh-g5.md`.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- 1.2: câu dài hơn 400 ký tự bị cắt ở khoảng trắng gần nhất; mốc giữa chia theo tỉ lệ số ký tự (không để hai nửa cùng mốc cuối) để "Nghe câu này" phát đúng đoạn.
- 1.2: YouTube dạng mốc và chữ cùng dòng ("0:05 Guten Tag.") không gộp: đây là dạng `xuat` dựng lại để sửa, nên `doc(xuat(x))` ra đúng các câu của x. Mốc lùi hay sai dạng thì chữ nối vào câu trước.
- 1.4: `LoiApi` nay truyền các giá trị đơn (`limit`) vào câu dịch, để `:limit` trong `nghe_du_so` có số.
- 1.4: route kết quả dùng `throttle:120,1,nghe-kq` (gửi sau từng câu, bài 300 câu), các route ghi khác `60,1,nghe`.
- 1.5: xoá bài thư viện (cả xoá mềm) làm trong sự kiện `deleted` của `ListeningClip`: xoá câu, tiến độ và file. Ô trạng thái mặc định "nháp".
- 1.1: thêm chỉ mục `ix_lprogress_segment (segment_id)` vì `test_schema.py` đòi mọi cột `*_id` có chỉ mục đứng đầu; `video_id` vào `NOT_REFERENCES`. Số dòng `plan_entitlements` của seed thành 45, quyền lợi thành 9 (`php-checks.sh`, `test_schema.py`).
- 1.7: lần ngược bảng khoảng cách: từ gõ gần giống (khác không quá một phần ba số chữ) thì ghép đôi; khác hẳn thì coi là thiếu hoặc thừa trước. Vì vậy "đổi chỗ hai từ" ra một từ thừa và một từ thiếu (điểm 67), không phải hai từ sai.
- 1.8: kết quả gửi lên thì app quên bản đã tải (`quenDaTai`), để mở lại bài hay danh sách thấy số câu đạt mới. Danh sách kết quả từng từ có nhãn "Chấm từng từ" (khoá `nghe.tungTu`); thêm khoá `tatCaCap`, `huy`, `xoaTen`, `daBoQua`, `cauChuaDatSo`, `luyenCaBai`, `trinhPhat`.
- Kiểm: `dien-tap` đạt (migration 2 giây; ba bảng mới 0 dòng; `entitlements` 8 → 9, `plan_entitlements` 40 → 45; bảng của người học không đổi). Impeccable trên hai màn mới, hai cỡ: 0 lỗi chính, 1 lưu ý (bo tròn thanh tiến độ, đã đổi sang `rounded-sm` như các thanh khác).
- 1.10: bản tiếng Anh dùng "Practice" (tiếng Anh Mỹ như cả app), số nhiều theo `một||nhiều`.
