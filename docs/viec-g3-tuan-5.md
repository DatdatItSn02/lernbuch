# G3 tuần 5: Hôm nay và Cài đặt bổ sung, sổ tay câu sai, tạm ngưng thẻ (danh sách việc)

Viết 03/12/2026. Nhánh `work/g3-tuan5` (đã có, tách từ `work/g3-tuan4`). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 5: quyết định đã chốt, chỗ sửa đã ghi tên file và dòng, chữ giao diện hai tiếng đã soạn sẵn (mục 1.10), bảng màu tương phản cao đã tính và kiểm sẵn. Không dò lại, không tra web.

**Xong tuần này thì có gì:**

- **Cài đặt** thêm: cấp muốn đạt, ngày học trong tuần, số thẻ ôn tối đa mỗi ngày, tương phản cao, giảm chuyển động.
- **Hôm nay** biết ngày nghỉ, giới hạn ôn, số câu sai cần ôn, số thẻ tạm ngưng, tiến độ tới cấp muốn đạt.
- **Sổ tay** thêm hai mục: "Câu sai" (câu bài tập từng sai, kèm câu trả lời của mình, đáp án, giải thích, nút "Đã hiểu") và "Tạm ngưng".
- **Tạm ngưng một thẻ** từ trang thẻ hoặc ngay trong phiên flashcard: thẻ không vào phiên, không tính đến hạn, cho tới khi bấm "Học lại".

**Không làm tuần này:** chuỗi ngày bỏ qua ngày nghỉ, đóng băng chuỗi, ô chỉnh mục tiêu ngày, xu, huy hiệu, nhắc học (tuần 7); ghi chú riêng cho câu sai và bảng `user_notes` (khi cần); bộ thẻ tự tạo (G5); tạm ngưng trong các chế độ ngoài flashcard; tạm ngưng khi mất mạng; giới hạn ôn cho phiên lập trên máy lúc mất mạng; tương phản cao cho trang quản trị, trang chào, trang đăng nhập; sửa `Fsrs.php`, `fsrs.ts`, `tests/chung/*.json`, `tools/hoc/*`; gói PHP hay npm mới; đọc, ghi hay cầm khoá; chạy `chuyen-fsrs.yml`, `dich-may.yml`, `dien-goi.yml`; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- `main` ở `ebd12a3` (tuần 4, deploy 03/12). **FSRS-6 đang bật trên web thật** từ 03/12 06:30; 48 thẻ đã học của 4 người. Pest vẫn mặc định 6 mức, test trình duyệt chạy ở FSRS.
- Nhánh này hơn `main` hai commit chỉ sửa tài liệu, cộng commit của Fable: file này, hai khối màu tương phản cao trong `design/tokens.css`, phần kiểm của `design/palette_check.py` (94/94 cặp đạt 7:1 cho chữ và 4,5:1 cho viền, biểu tượng) và 3 test. **Không đổi số trong hai khối đó**; cần đổi thì chạy lại `python3 design/palette_check.py` và ghi mục 5.
- Đã có sẵn, dùng lại: `user_courses.level_goal` (chưa dùng), `user_exercise_stats` (đúng, sai từng câu), phiên "Ôn câu sai" (`BaiTap::phien` với `$chiSai`), Sổ tay sao và ghi chú (`SoTayController`), cột `user_settings.prefs` (JSON).
- Test Vitest "cài app: trình duyệt cho cài thì có nút mở hộp cài" (`CaiDat.test.tsx` dòng 234) hỏng một lần trên CI ở commit kế hoạch (commit đó không đụng mã app; chạy ở máy 3 lần đều đạt, chạy lại trên CI thì đạt): máy CI chậm làm `findByRole` ở dòng 247 hết 1 giây chờ. Gặp lại thì thêm `{ timeout: 5000 }` cho lần tìm đó, không dò thêm.
- Tuần này **có migration** (thêm 2 cột): cuối tuần chạy `dien-tap` trước khi hỏi đưa lên `main`.

## 1. Quyết định đã chốt

### 1.1 File mới, file sửa

| File | Việc |
| --- | --- |
| `database/migrations/2026_12_29_000001_tam_ngung_va_cau_sai.php`, `database/sql/schema.sql` | mới, sửa (1.2) |
| `app/Models/UserSetting.php`, `CaiDatController`, `ToiController` dòng 40 đến 70, `KhoaHoc::choApi`, `luuMucTieu` | sửa (1.3) |
| `app/Support/Hoc/TamNgung.php`, `HocController` (thêm `tamNgung`), `routes/api.php` | mới, sửa (1.4) |
| `PhienHoc.php` (`denHan` dòng 50, `demTheoMuc` dòng 161, `layOn` dòng 235, `conLai` dòng 119, `theChoPhien`), `HomNay.php` dòng 114, `DienCau.php` dòng 30, `VietCau.php` dòng 24, `NoiDungController::the` dòng 188 | sửa (1.4, 1.6) |
| `app/Support/LuyenTap/BaiTap.php` (`cauSai`, `demCauSai`, `daHieu` mới; `phien` dòng 196, `danhSach` dòng 112, `ghiKetQua` dòng 585 đến 595), `BaiTapController`, `SoTayController::index` | sửa (1.5) |
| `app/Support/Hoc/HomNay.php` | sửa (1.6) |
| `resources/js/app/state/store.tsx`, `state/taiKhoan.tsx`, `resources/views/app.blade.php` dòng 14 đến 17, `resources/css/app.css`, `design/tokens.css` (chỉ thêm khối `[data-motion]`) | sửa (1.7) |
| `screens/CaiDat.tsx`, `screens/HomNay.tsx`, `screens/SoTay.tsx`, `screens/soTay/CauSai.tsx` (mới), `screens/TheTu.tsx`, `screens/Hoc.tsx`, `lib/offline.ts` dòng 205 đến 232, `lib/hoc.ts`, `lib/noiDung.ts`, `i18n/vi.ts`, `en.ts` | sửa (1.8, 1.9, 1.10) |
| `database/seeders/NguoiHocThuSeeder.php` (tài khoản 20), `tests/e2e/tuan5.spec.ts` (mới), test ở mục 3 | sửa, mới |
| `docs/huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 5 của G3", bẫy mới) | sửa |

### 1.2 Migration (chỉ thêm)

Mẫu: `2026_12_08_000001_g3_ngu_phap_bai_tap.php`. Cùng nội dung trong `schema.sql`.

| Bảng | Cột | Ghi chú |
| --- | --- | --- |
| `card_progress` | `suspended_at INT UNSIGNED NULL`, sau `difficulty` | khác NULL = đang tạm ngưng |
| `user_exercise_stats` | `dismissed_at INT UNSIGNED NULL`, sau `last_at` | người học bấm "Đã hiểu"; về NULL khi câu đó lại sai |

Không thêm khoá. `down()` bỏ hai cột.

### 1.3 Cài đặt

Bốn khoá mới trong `UserSetting::MAC_DINH` và `TRONG_PREFS` (không có cột mới):

| Khoá | Mặc định | Luật ở `CaiDatController` |
| --- | --- | --- |
| `study_days` | `[1,2,3,4,5,6,7]` (1 = thứ Hai … 7 = Chủ nhật) | mảng 1 đến 7 phần tử, số nguyên 1 đến 7, không trùng; lưu đã xếp tăng |
| `review_limit` | `0` (không giới hạn) | một trong 0, 50, 100, 200 |
| `high_contrast` | `false` | boolean |
| `reduced_motion` | `false` (theo máy) | boolean; `true` = luôn giảm |

**Cấp muốn đạt** nằm ở hồ sơ, không ở `prefs`: `PUT toi/ho-so` nhận thêm `target_level` (null hoặc số trong `level_min` đến `level_max`), ghi vào `user_courses.level_goal`; `KhoaHoc::choApi` trả thêm `target_level`. Không ép phải lớn hơn trình độ đang chọn.

### 1.4 Tạm ngưng thẻ

`App\Support\Hoc\TamNgung`: `dat(User, int $theId, bool $ngung): bool` và `dem(User): int`.

- `PUT /api/v1/the/{id}/tam-ngung`, thân `{suspended: bool}` (bắt buộc), trả `{data: {suspended}}`. Thẻ không xem được (`NoiDung::cacThe`): 404. Khách xem thử: chặn như `BaoLoi` dòng 49 đang chặn (tài khoản khách dùng chung, một người ngưng là mọi người mất thẻ).
- Ngưng: thẻ chưa có dòng tiến độ thì thêm dòng `box = 0`, `suspended_at = now`; đã có thì chỉ đặt `suspended_at` nếu đang NULL.
- Học lại: dòng `box = 0` và `reps = 0` thì **xoá dòng** (để thẻ lại là từ mới: `chuaHoc` nhận từ mới bằng "không có dòng"); còn lại đặt `suspended_at = NULL`. Hạn ôn giữ nguyên, quá hạn thì đến hạn ngay.
- Thẻ tạm ngưng **không** đến hạn, không là từ mới, không tính trong hộp thẻ: thêm `whereNull('p.suspended_at')` vào `denHan`, `demTheoMuc`, câu truy vấn ở `HomNay` dòng 114, `DienCau` dòng 30, `VietCau` dòng 24. Với phép nối trái, điều kiện này vẫn giữ thẻ chưa có dòng.
- `GhiLuotCham` không đổi: lượt chấm tới trễ của thẻ đang ngưng vẫn ghi, `suspended_at` giữ nguyên (cột không nằm trong danh sách cập nhật của `upsert`).
- API: `theChoPhien` thêm `suspended: true` **chỉ khi** thẻ đang ngưng (gói tải về có thẻ ngưng; phiên thì không bao giờ có). `NoiDungController::the` luôn trả `suspended: bool`.

### 1.5 Sổ tay câu sai

Câu thuộc sổ khi: có dòng `user_exercise_stats` của người đó, `wrong_count > 0`, `correct_streak < BaiTap::DA_THUOC`, `dismissed_at IS NULL`, câu và bộ đang xuất bản (`BaiTap::cacCau()`).

- `GET /api/v1/so-tay/cau-sai?trang=` → `BaiTap::cauSai($user, $trang)`, 20 câu mỗi trang, mới sai trước (`last_at` giảm dần, rồi `id`). Mỗi câu: `id, kind, prompt, answer` (đáp án đầu trong `answers`), `last_answer, wrong_count, last_at, explanation`, `set: {slug, title}`, `lesson: {slug, title} | null`. Tên bộ, tên bài và bản dịch máy lấy như `phien` và `danhSach` đang làm (`tenBo`, `dichCau`: có cờ `mt`, `vi` khi giao diện tiếng Anh). `meta`: `page, pages, total`.
- `PUT /api/v1/bai-tap/cau/{id}/da-hieu`, thân `{dismissed: bool}`: đặt `dismissed_at = now` hoặc NULL. Chưa có dòng của người đó cho câu này: 404. Khách xem thử: chặn như 1.4.
- `ghiKetQua`: lượt mới hơn mà **sai** thì `dismissed_at = NULL` (thêm cột vào danh sách cập nhật của `upsert`).
- `phien` với `$chiSai` (dòng 196) và số `weak` của `danhSach` (dòng 112): thêm điều kiện `dismissed_at IS NULL`.
- `SoTayController::index`: `loc` nhận thêm `tam-ngung`; `meta.counts` thêm `suspended` (`TamNgung::dem`) và `mistakes` (`BaiTap::demCauSai`). `loc=tam-ngung`: thẻ nối `card_progress` có `suspended_at`, nối trái `user_card_notes`, mới ngưng trước; mỗi thẻ có `bookmark` như cũ và `suspended: true`; `tim` vẫn dùng được. Ba test đang so nguyên mảng `meta.counts` ở `SoTayApiTest` (dòng 75, 93) sửa thêm hai khoá.

### 1.6 Hôm nay và giới hạn ôn

`HomNay::cua` thêm (các khoá cũ **không đổi nghĩa**; `due` vẫn là tổng thật):

| Khoá | Nghĩa |
| --- | --- |
| `rest_day` | hôm nay (theo múi giờ người học, thứ ISO 1 đến 7) không nằm trong `study_days` |
| `review_limit`, `review_left` | giới hạn (0 = không); `review_left` = `max(0, giới hạn − user_daily_stats.reviews hôm nay)`, hoặc null khi không giới hạn |
| `suspended`, `mistakes` | số thẻ tạm ngưng; số câu trong sổ câu sai |
| `target` | `{level, learned, total}` hoặc null khi chưa chọn cấp: `total` = thẻ hệ thống xem được có `cards.level` từ 1 đến cấp đó; `learned` = trong số đó có `box ≥ 1` và không tạm ngưng. Một câu truy vấn với `SUM(CASE …)` |
| `days[].rest` | ngày đó là ngày nghỉ |

**Giới hạn ôn trong phiên:** `PhienHoc::onConLai(User): ?int`. `layOn` lấy tối đa `min(ON_TOI_DA, còn lại)`, còn 0 thì không lấy thẻ ôn; `conLai` cũng vậy. Áp cho mọi phiên máy chủ lập (chung, riêng chủ đề, chỉ ôn). Từ mới không bị giới hạn này. Phiên đang học dở không bị cắt.

### 1.7 Tương phản cao, giảm chuyển động (phần nền)

- `Settings` thêm `highContrast`, `reducedMotion`, `studyDays`, `reviewLimit`; sửa `defaultSettings`, `sanitizeSettings`, `tuApi`, `veApi`, `khacNhau`. `store.tsx` dòng 123: thêm `html.dataset.contrast = 'high'` và `html.dataset.motion = 'reduce'` (tắt thì **xoá** thuộc tính). `app.blade.php` dòng 14 đến 17: đặt hai thuộc tính đó trước khi vẽ, như `theme`.
- Giảm chuyển động: `tokens.css` thêm `[data-motion="reduce"] { --dur-reveal: 120ms; --dur-state: 120ms; }`; `app.css` dòng 85: mọi luật trong `@media (prefers-reduced-motion: reduce)` viết thêm cho `[data-motion="reduce"]`; `animate-pulse` ở `AudioButton.tsx` dòng 43 tắt khi giảm; `NguPhap.tsx` dòng 30 cuộn `behavior: 'auto'` khi giảm (máy yêu cầu hoặc cài đặt bật).
- Tương phản cao: chỉ bằng token (hai khối đã có). Không viết luật CSS riêng cho từng màn, trừ khi axe ở T11 báo.

### 1.8 Màn Cài đặt và Hôm nay

**Cài đặt** (`CaiDat.tsx`, dùng `Choice` và ô đánh dấu như mục "Nghĩa trên thẻ" dòng 100):

- Sau "Cảnh theo mùa": nhóm **Trợ năng** gồm hai ô đánh dấu Tương phản cao, Giảm chuyển động, mỗi ô một dòng mô tả. Khách xem thử cũng dùng được (lưu trên trình duyệt như sáng, tối).
- Mục mới **Lịch học**, chỉ khi `theoTaiKhoan`: 7 ô đánh dấu ngày học (tên thứ lấy bằng `Intl.DateTimeFormat` theo tiếng giao diện, nhãn ngắn, `aria-label` là tên đầy đủ; ô cuối cùng còn chọn thì khoá lại, không cho bỏ); `Choice` số thẻ ôn tối đa: 50, 100, 200, Không giới hạn.
- Mục "Mục tiêu học" (dòng 239 đến 260): thêm `Choice` **Cấp muốn đạt**, cùng danh sách cấp với "Trình độ", lưu bằng `luuHoSo({ target_level })`.

**Hôm nay** (`HomNay.tsx`): số thẻ ôn ở tiêu đề (dòng 73) và nút Học ngay (dòng 245) dùng `review_left === null ? due : min(due, review_left)`. Dưới thanh mục tiêu ngày của `TodayPanel` thêm một danh sách ngắn, **dòng nào không áp dụng thì không hiện** (người chưa đổi cài đặt, chưa có câu sai, chưa ngưng thẻ thì trang y như hôm nay):

1. ngày nghỉ (`rest_day`);
2. giới hạn ôn, khi `review_left !== null` và `due > review_left`: còn lượt thì dòng "còn ôn tối đa", hết lượt thì dòng "đã ôn đủ";
3. câu sai cần ôn (`mistakes > 0`), nối tới `/so-tay?loc=cau-sai`;
4. thẻ tạm ngưng (`suspended > 0`), nối tới `/so-tay?loc=tam-ngung`;
5. tiến độ tới cấp muốn đạt (`target`).

Dải 14 ngày: ngày nghỉ (`rest`) có chữ "nghỉ" cho trình đọc màn hình và nét nhạt hơn; không đổi bố cục.

### 1.9 Sổ tay, trang thẻ, phiên flashcard

- **Sổ tay** (`SoTay.tsx`): dãy lọc (dòng 67) thêm "Tạm ngưng (n)" và "Câu sai (n)"; dãy lọc hiện khi một trong các số lớn hơn 0 (hiện chỉ xét `counts.all`). `loc=tam-ngung`: danh sách thẻ như cũ, mỗi dòng thêm nút "Học lại". `loc=cau-sai`: vẽ `CauSai` (file mới), ô tìm ẩn.
- **`CauSai.tsx`**: một dòng mô tả; nút "Ôn các câu sai" tới `/bai-tap/lam?on=1&n=15`; mỗi câu: đề (`lang="de"`), "Bạn trả lời", "Đáp án đúng", giải thích (qua `GiaiThichViet` để có dòng dịch máy hoặc "chỉ có tiếng Việt"), "Sai N lần", nối tới bộ bài (`/bai-tap/lam?bo=<slug>`) và bài ngữ pháp (`/ngu-phap/<slug>`), nút "Đã hiểu" (bỏ dòng ngay, có `role="status"` kèm "Hoàn tác"). Phân trang như danh sách thẻ. Khách xem thử: không có nút "Đã hiểu".
- **Trang thẻ** (`TheTu.tsx`, cạnh nút sao dòng 140): nút bật tắt "Tạm ngưng thẻ này" / "Học lại thẻ này" (`aria-pressed`), dưới có một dòng mô tả khi đang ngưng. Khách xem thử: ẩn.
- **Phiên flashcard** (`Hoc.tsx`, trong `Card`): nút chữ "Tạm ngưng", không có phím tắt, ẩn khi đang xem lại thẻ đã chấm, khi phiên lập trên máy (`phien.offline`), khi là khách. Bấm: gọi API; được thì bỏ thẻ khỏi hàng (không ghi lượt chấm, tổng số thẻ giảm một), báo ở `role="status"`, gọi hàm mới `tamNgungTrenMay(id)` của `offline.ts` để gói đã tải cũng ghi `suspended`; lỗi mạng thì báo "cần có mạng", thẻ ở lại.
- `offline.ts` dòng 219 và 228: phiên lập trên máy bỏ thẻ có `suspended`.

### 1.10 Chữ giao diện (đặt khoá theo nhóm đang có của từng màn; thêm ở cả `vi.ts` và `en.ts`)

| Chỗ | Tiếng Việt | English |
| --- | --- | --- |
| Cài đặt: nhóm | Trợ năng | Accessibility |
| | Tương phản cao | High contrast |
| | Chữ và viền đậm hơn, dễ đọc hơn. | Darker text and borders that are easier to read. |
| | Giảm chuyển động | Reduce motion |
| | Bỏ hiệu ứng trượt và phóng to. Máy đã bật sẵn chế độ này thì app tự theo. | Turns off slide and zoom effects. If your device already asks for less motion, the app follows it. |
| Cài đặt: mục | Lịch học | Study schedule |
| | Ngày học trong tuần | Study days |
| | Ngày không chọn là ngày nghỉ: trang Hôm nay không nhắc mục tiêu. | Unselected days are rest days: Today will not ask for your daily goal. |
| | Số thẻ ôn tối đa mỗi ngày | Maximum reviews per day |
| | Không giới hạn | No limit |
| | Thẻ đến hạn vượt quá số này để sang ngày sau. | Due cards beyond this number wait until the next day. |
| | Cấp muốn đạt | Target level |
| Hôm nay | Hôm nay là ngày nghỉ theo lịch của bạn. Muốn học thì vẫn học được. | Today is a rest day in your schedule. You can still study if you like. |
| | Hôm nay còn ôn tối đa {n} thẻ; {de} thẻ để sang ngày sau. | Reviews left today: {n}. Waiting for later: {de}. |
| | Đã ôn đủ {n} thẻ của hôm nay; {de} thẻ để sang ngày sau. | Today's {n} reviews are done. Waiting for later: {de}. |
| | {n} câu sai cần ôn | Mistakes to review: {n} |
| | {n} thẻ đang tạm ngưng | Suspended cards: {n} |
| | Mục tiêu {cap}: đã học {da} / {tong} từ | Goal {cap}: {da} of {tong} words learned |
| | nghỉ | rest day |
| Sổ tay | Tạm ngưng ({n}) | Suspended ({n}) |
| | Câu sai ({n}) | Mistakes ({n}) |
| | Học lại | Resume |
| | Đã đưa {tu} trở lại lịch ôn. | {tu} is back in your reviews. |
| | Chưa có thẻ nào tạm ngưng. | No suspended cards. |
| Câu sai | Những câu bài tập bạn từng trả lời sai và chưa thuộc. Trả lời đúng hai lần liền thì câu tự rời khỏi đây. | Exercise questions you got wrong and have not mastered yet. A question leaves this list after two correct answers in a row. |
| | Ôn các câu sai | Review mistakes |
| | Bạn trả lời | Your answer |
| | Đáp án đúng | Correct answer |
| | Sai {n} lần | Wrong {n} time / Wrong {n} times |
| | Đã hiểu | Got it |
| | Đã bỏ câu này khỏi sổ tay. | Removed from your notebook. |
| | Hoàn tác | Undo |
| | Chưa có câu sai nào. Làm bài tập, câu nào sai sẽ được ghi lại ở đây. | No mistakes yet. Do some exercises and wrong answers will be kept here. |
| | Xem bài ngữ pháp | Open the grammar lesson |
| Trang thẻ | Tạm ngưng thẻ này | Suspend this card |
| | Học lại thẻ này | Resume this card |
| | Thẻ tạm ngưng không vào phiên học và không tính đến hạn. | A suspended card is left out of sessions and is never due. |
| Phiên học | Tạm ngưng | Suspend |
| | Đã tạm ngưng {tu}. Mở lại ở Sổ tay. | {tu} is suspended. Resume it from your Notebook. |
| | Cần có mạng để tạm ngưng thẻ. | You need a connection to suspend a card. |

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: máy chủ

- [x] **T1. Migration, `schema.sql`.** 1.2.
- [x] **T2. Cài đặt, cấp muốn đạt.** 1.3.
- [x] **T3. Tạm ngưng.** 1.4.
- [x] **T4. Sổ tay câu sai.** 1.5.
- [x] **T5. Hôm nay, giới hạn ôn.** 1.6.
- [x] **Đẩy đợt 1.**

### Đợt 2: app

- [x] **T6. Nền: store, tài khoản, blade, CSS.** 1.7.
- [x] **T7. Cài đặt.** 1.8.
- [x] **T8. Hôm nay.** 1.8.
- [x] **T9. Sổ tay và `CauSai`.** 1.9.
- [x] **T10. Trang thẻ, phiên flashcard, gói tải.** 1.9.
- [x] **Đẩy đợt 2.**

### Đợt 3: kiểm

- [x] **T11. Test trình duyệt** `tuan5.spec.ts`, tài khoản 20 của mỗi cỡ màn hình (`SO_TAI_KHOAN_HOC` lên 20): (a) Cài đặt bật Tương phản cao và Giảm chuyển động: `html` có `data-contrast="high"`, `data-motion="reduce"`, tải lại vẫn còn; axe ở Cài đặt, Hôm nay, thẻ học đã lật, sáng và tối, **có bật thêm luật `color-contrast-enhanced`**. Luật này báo lỗi thì sửa bằng token trong khối tương phản cao (chạy lại `palette_check.py`); hai lần không xong thì loại đúng phần tử đó khỏi phép kiểm và ghi mục 5. (b) Tạm ngưng thẻ đầu phiên: thẻ kế hiện ra, Sổ tay mục Tạm ngưng có thẻ đó, bấm Học lại thì hết. (c) Làm sai một câu bài tập: Sổ tay mục Câu sai có câu đó kèm câu trả lời và đáp án; bấm Đã hiểu thì hết; Hôm nay có rồi mất dòng câu sai. (d) Chọn giới hạn 50 và bỏ một ngày học: tải lại vẫn giữ.
- [x] **T12. Tài liệu.**
- [x] **Đẩy đợt 3**, thông điệp có `[anh]`. CI xanh rồi chạy bộ dò Impeccable và `nightly` như tuần 4. (03/12: CI xanh 19/19 + 10/10; Impeccable 171 trang, 0 lỗi; nightly đạt.)
- [x] **T13. Diễn tập:** `gh workflow run dien-tap.yml --ref work/g3-tuan5`. Đọc báo cáo: hai cột được thêm, thời gian migration, không bảng nào đổi số dòng, các trang trả 200. (03/12: migration 35 ms; chỉ `migrations` 22 → 23; 6 trang đều 200.)

## 3. Tự kiểm tuần 5 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Migration lên, xuống sạch; `schema.sql` khớp | test schema có sẵn |
| 2 | Bốn khoá cài đặt: mặc định đúng, lưu và đọc lại đúng, `study_days` rỗng, trùng, số 0 hoặc 8 thì 422, `review_limit` 75 thì 422; khách xem thử không bị ghi. `target_level`: lưu, xoá về null, ngoài khoảng thì 422, `toi` trả đúng | `CaiDatBoSungTest` (mới) |
| 3 | Tạm ngưng: thẻ đã học và thẻ chưa học đều ngưng được; sau đó thẻ không đến hạn, không là từ mới, không có trong phiên, Hôm nay, tiến độ chủ đề, Điền câu; gói tải về có `suspended`. Học lại: thẻ chưa học lại là từ mới (dòng bị xoá), thẻ đã học giữ mức và hạn. Thẻ không xem được 404; khách bị chặn; người khác không bị ảnh hưởng. Lượt chấm tới trễ không gỡ tạm ngưng | `TamNgungTest` (mới) |
| 4 | Câu sai: danh sách đúng điều kiện ở 1.5 (không có câu chưa từng sai, câu đã thuộc, câu của bộ nháp, câu của người khác); đủ trường; phân trang; giao diện tiếng Anh có cờ `mt`, `vi`. Đã hiểu: câu rời danh sách, rời phiên Ôn câu sai, số `weak` giảm; sai lại thì quay về; hoàn tác; câu chưa làm 404 | `CauSaiTest` (mới) |
| 5 | Hôm nay: `rest_day` đúng theo múi giờ (cùng một lúc, hai múi giờ khác thứ); `review_left` giảm theo lượt ôn (từ mới không tính); phiên chỉ lấy số thẻ ôn còn lại, hết lượt thì chỉ còn từ mới; `target` đúng số; người chưa đổi gì thì các khoá cũ **bằng hệt** trước tuần này | `HomNayBoSungTest` (mới), `HocApiTest` không sửa |
| 6 | `SoTayApiTest`: `counts` có `suspended`, `mistakes`; `loc=tam-ngung` trả đúng thẻ | `SoTayApiTest` |
| 7 | App: cài đặt mới qua `sanitizeSettings`, `tuApi`, `veApi`, `khacNhau`; bật tắt đặt và xoá hai thuộc tính trên `html`; màn Cài đặt lưu đúng, không bỏ được ngày học cuối | test của `store`, `taiKhoan`, `CaiDat.test.tsx` |
| 8 | Hôm nay: từng dòng mới hiện đúng điều kiện và không hiện khi không áp dụng; số trên nút Học ngay theo giới hạn | `HomNay.test.tsx` |
| 9 | Sổ tay: hai mục mới, Học lại, Đã hiểu và Hoàn tác, trạng thái trống; trang thẻ bật tắt tạm ngưng; phiên flashcard ngưng thì sang thẻ kế và không gửi lượt chấm, lỗi mạng thì thẻ ở lại; phiên lập trên máy bỏ thẻ ngưng; khách không có các nút này | `SoTay.test.tsx`, `CauSai.test.tsx` (mới), `TheTu.test.tsx`, `Hoc.test.tsx`, `offline.test.ts` |
| 10 | Trình duyệt: T11 đạt ở hai cỡ màn hình; các spec đang có đạt; Impeccable 0 lỗi; `palette_check` 94/94 ở cả hai mức; diễn tập đạt | `tuan5.spec.ts`, báo cáo `dien-tap` |

## 4. Xong tuần 5 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `nightly` đạt trên MySQL 8.4 và 9.7; Impeccable 0 lỗi; diễn tập đạt.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g3-tuan5`.
4. Báo người dùng tối đa 8 dòng: mười mục tự kiểm kèm số test; số liệu diễn tập; việc lệch ở mục 5; hỏi đưa lên `main` (có migration thêm 2 cột nên deploy tự sao lưu trước); việc đang chờ người dùng. Cập nhật `docs/viec-cua-nguoi-dung.md`, `docs/lo-trinh-g3.md`.

## 5. Ghi chú

Mỗi quyết định tự chọn ngoài file này ghi một dòng ở đây: ngày, việc, chọn gì, vì sao.

- 03/12 (Fable): sổ tay câu sai đọc thẳng từ `user_exercise_stats` (đã ghi đúng, sai, câu trả lời cuối từ G1), chỉ thêm cột `dismissed_at`. Không lập bảng `user_notes` như gói 29/11 gợi ý: tuần này chưa có ghi chú cho bài ngữ pháp hay ghi chú tự do nào cần chỗ chứa.
- 03/12 (Fable): cấp muốn đạt dùng cột `user_courses.level_goal` có sẵn từ G0, không thêm khoá `prefs.target_level`.
- 03/12 (Fable): ngày học trong tuần tuần này chỉ đổi cách trang Hôm nay nói (ngày nghỉ). Chuỗi ngày không gãy vì ngày nghỉ là luật của chuỗi, làm cùng đóng băng chuỗi ở tuần 7.
- 03/12 (Fable): giới hạn ôn mặc định là không giới hạn, để không ai bị đổi lịch ôn khi chưa tự chọn. Thẻ vừa Quên cũng tính vào giới hạn.
- 03/12 (Fable): tương phản cao là lựa chọn trong Cài đặt, không tự bật theo máy; giảm chuyển động thì máy yêu cầu là app theo, ô trong Cài đặt chỉ để bật thêm.
- 03/12 (Fable): khách xem thử không tạm ngưng, không bấm "Đã hiểu" được, vì web thật đang cho mọi khách dùng chung một tài khoản.
- 03/12 (Opus): khoá `rest` của `days[]` chỉ có khi ngày đó là ngày nghỉ (không có `rest: false`), để `HocApiTest` không phải sửa và người chưa đổi lịch nhận dải 14 ngày y như trước.
- 03/12 (Opus): `theVaTienDo` (dùng cho đếm theo mức, từ mới, tiến độ chủ đề) bỏ thẻ tạm ngưng ngay trong hàm, thay vì thêm điều kiện ở từng chỗ gọi; `HomNay` dòng 114 đi qua hàm này nên tự đúng.
- 03/12 (Opus): khách xem thử bị chặn bằng `TuChoiAi('khach_khong_gui', 403)` (mã lỗi đã có ở `BaoLoi`), không thêm mã lỗi mới.
- 03/12 (Opus): Hôm nay hết lượt ôn mà còn từ mới thì nút Học ngay vẫn hiện với số thẻ ôn 0; hết cả hai thì câu "Đã ôn hết" cũ hiện, kèm dòng "Đã ôn đủ … thẻ" giải thích.
- 03/12 (Opus): tài khoản 20 của test trình duyệt được seeder xoá `user_settings`, `card_progress`, `user_exercise_stats`, `user_daily_stats`, `review_logs`, `exercise_runs` mỗi lần chạy.

