# G3 tuần 1: nền dữ liệu của gói 29/11, ngữ pháp và bài tập sắp xếp lại (danh sách việc)

Viết 29/11/2026. Nhánh `work/g3-tuan1`, tách từ `work/g2-tuan5` (`4881b0b`: `main` cộng một commit tài liệu). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 1: không cần mở lộ trình, không cần mở gói 29/11 (phần được dùng đã trích sẵn vào `database/du-lieu/goi-2911.json`).

**Xong tuần này thì có gì:** bài ngữ pháp có vai trò (bài chính, tra cứu, giao tiếp), tên Đức và tên Việt tách riêng; khu Tra cứu cho 47 bài không thuộc chương; chương B2-6 chia 6 nhóm con; bộ bài lớn làm theo phiên ngắn; chương chưa có bài hiện "đang soạn bài luyện"; bộ dịch Việt→Đức chỉ hiện cho người học qua tiếng Việt; tên tiếng Anh nháp cho chủ đề, chương, bộ bài; trang quản trị Kiểm tra chất lượng. Tất cả điền bằng một lệnh có chạy thử, không đụng tiến độ của người học.

**Không làm tuần này:** giao diện tiếng Anh, dịch máy bài ngữ pháp, FSRS, sổ tay câu sai, Hôm nay và Cài đặt bổ sung, staging, sổ giấy phép, duyệt theo cổng (các tuần sau, bảng ở mục 0); soạn bài luyện cho 88 bài, giải thích cho 1.839 câu, phân loại lại loại từ, nối 104 bộ Ôn tập về chủ đề (tuần này chỉ đếm ở Kiểm tra chất lượng); cột `cards.register`, `priority`, `card_progress.suspended`, `mastery_level`; gói PHP hay npm mới; gõ, đọc hay đặt khoá; tự đưa lên `main`; tự chạy lệnh điền trên máy chủ.

## 0. G3 chia tuần (đề xuất của người soạn, chưa duyệt; chỉ tuần 1 là việc của file này)

**Bảng dưới đã cũ: bản đang dùng ở `docs/lo-trinh-g3.md` (cập nhật 03/12).**

| Tuần | Việc |
| --- | --- |
| 1 | nền dữ liệu của gói, ngữ pháp và bài tập sắp xếp lại, Kiểm tra chất lượng |
| 2 | giao diện mặc định tiếng Anh, tiếng Việt là lựa chọn; tên nội dung và câu trả lời AI theo tiếng đã chọn; staging |
| 3 | dịch máy 219 bài ngữ pháp và giải thích bài tập (gắn nhãn chưa duyệt); thẻ từ và tra từ mở rộng |
| 4 | FSRS: thử trên bản sao database ở staging, chuyển tiến độ đang có |
| 5 | Hôm nay và Cài đặt bổ sung, sổ tay câu sai, tạm ngưng thẻ |
| 6 | mục tiêu ngày, chuỗi, xu, huy hiệu; nhắc học qua email và web push |
| 7 | đăng nhập Google, tải dữ liệu, xoá tài khoản, điều khoản và quyền riêng tư; duyệt theo cổng, sổ giấy phép, đo việc học |
| 8 | học offline đầy đủ, Sentry, đo tải, khôi phục sao lưu ra máy mới, rà soát, tự kiểm, báo cáo, mở beta |

Tình trạng lúc soạn (đã kiểm 29/11): `main` ở `c5baba4`, web chạy bản đó; G2 còn 3 mục chờ khoá của người dùng (không chặn tuần này); chưa có khoá Gemini nên mọi việc cần AI thật để tuần sau.

## 1. Quyết định đã chốt

### 1.1 File mới, file sửa

| File | Việc |
| --- | --- |
| `database/du-lieu/goi-2911.json` | **đã có** (commit cùng file này), không sửa; dạng ở 1.3 |
| `database/migrations/2026_12_08_000001_g3_ngu_phap_bai_tap.php`, `database/sql/schema.sql`, `tools/schema/test_compare_schema.py` (92 → 93 bảng) | mới, sửa (1.2) |
| `app/Console/Commands/DienGoi.php`, `.github/workflows/dien-goi.yml` | mới (1.3) |
| `app/Support/LuyenTap/NguPhap.php`, `BaiTap.php`, `NguPhapController`, `NoiDungController::moChuDe`, `resources/js/app/lib/baiTap.ts` | sửa (1.4, 1.5) |
| `resources/js/app/screens/luyenTap/NguPhap.tsx`, `BaiTap.tsx`, màn một bài ngữ pháp, màn chủ đề, `i18n/vi.ts` | sửa (1.4, 1.5) |
| `app/Filament/Resources/NguPhaps/NguPhapResource.php`, `BoBaiTaps/BoBaiTapResource.php` | thêm ô (1.6) |
| `app/Support/QuanTri/KiemTraChatLuong.php`, `app/Filament/Pages/TrangKiemTraChatLuong.php`, view Blade | mới (1.7) |
| `database/seeders/NoiDungThuSeeder.php` | thêm dữ liệu thử (1.8) |
| Test ở mục 3; `docs/nhap-noi-dung.md` hoặc README (một mục "Điền dữ liệu gói 29/11"); `docs/huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 1 của G3", bẫy mới) | mới, sửa |

### 1.2 Migration (chỉ thêm, không đổi tên, không xoá)

| Bảng | Cột mới |
| --- | --- |
| `grammar_chapters` | `subgroups` JSON NULL: nhóm con của chương, `[{"code","name_vi","name_en"}]`, thứ tự mảng là thứ tự hiện |
| `grammar_lessons` | `role` VARCHAR(16) ascii NOT NULL DEFAULT `'core'` (`core` bài chính, `reference` tra cứu và ôn tổng hợp, `functional` giao tiếp); `subgroup` VARCHAR(16) ascii NULL (mã trong `subgroups` của chương); `title_de`, `title_vi`, `title_en` VARCHAR(200) NULL |
| `exercise_sets` | `title_en` VARCHAR(200) NULL; `group_name_en` VARCHAR(160) NULL; `needs_base_lang` VARCHAR(8) ascii NULL (chỉ hiện cho người học qua tiếng này; NULL là mọi người); `session_size` TINYINT UNSIGNED NULL |

Bảng mới `grammar_lesson_links`: `id` INT UNSIGNED, `lesson_id` INT UNSIGNED NOT NULL, `kind` VARCHAR(16) ascii NOT NULL (`topic`, `prerequisite`, `related`, `practice`; tuần này chỉ dùng `topic`), `target_lesson_id` INT UNSIGNED NULL, `target_topic_id` INT UNSIGNED NULL, `sort` SMALLINT NOT NULL DEFAULT 0, sáu cột audit. Chỉ mục: `(lesson_id, kind, sort)`, `(target_lesson_id)`, `(target_topic_id)`, ba chỉ mục audit. Không khoá ngoại.

- Cột `title` của bài và của bộ bài giữ nguyên, không ghi đè: app cũ đang lưu sẵn ngoại tuyến vẫn đọc cột này.
- `title_en` của bài và `group_name_en` tuần này để trống (tên tiếng Anh của gói cho hai chỗ này không dùng được); tuần 2 mới điền.
- `down()` bỏ đúng các cột và bảng trên. Sửa `schema.sql` cùng nội dung, có COMMENT tiếng Việt như các cột đang có.

### 1.3 Lệnh `app:dien-goi`

`php artisan app:dien-goi {--ghi} {--tep=} {--json=}`, làm theo `app:nhap-lernbuch`: không có `--ghi` thì chỉ in báo cáo; `--tep` mặc định `database/du-lieu/goi-2911.json`.

Dạng file: `topics` {slug: tên Anh} (224); `chapters` {mã: tên Anh} (33); `subgroups` {"B2-6": [6 nhóm]}; `lessons` {slug: {role, subgroup?, title_de?, title_vi}} (219: 170 `core`, 47 `reference`, 2 `functional`; 172 bài có `title_de`; 23 bài có `subgroup`); `lesson_topics` {slug bài: [slug chủ đề]} (2 bài); `sets` {slug: {session_size, title_en?, needs_base_lang?}} (364: 265 có `title_en`, 35 có `needs_base_lang: "vi"`).

Luật điền (đều theo `lang = 'de'`; bài và bộ bài thêm `base_lang = 'vi'`):

| Phần | Khoá | Điền khi |
| --- | --- | --- |
| `topics.name_en` | `slug` | `name_en` đang rỗng |
| `grammar_chapters.name_en` | `code` | đang rỗng |
| `grammar_chapters.subgroups` | `code` | đang NULL |
| `grammar_lessons.role`, `subgroup`, `title_de`, `title_vi` | `slug` | `title_vi` đang NULL (bài chưa từng được điền): điền cả bốn cột một lượt. Bài đã có `title_vi` thì bỏ qua cả bốn, nên người biên tập sửa vai trò sau này không bị lệnh chạy lại đè mất |
| `exercise_sets.title_en`, `needs_base_lang`, `session_size` | `slug` | từng cột, khi cột đó đang rỗng |
| `grammar_lesson_links` (kind `topic`) | bài + chủ đề | chưa có dòng đó; chủ đề phải ở tầng 3 và đang xuất bản |

- Mỗi phần in: sẽ điền bao nhiêu, đã có nên bỏ qua bao nhiêu, bao nhiêu khoá trong file không có trong database (liệt kê tối đa 20), bao nhiêu dòng trong database không có trong file. Cuối cùng một dòng `Chạy thử: không ghi gì.` hoặc `Đã ghi: <n> dòng.`
- `--ghi` chạy trong một transaction, ghi `updated_at`, và một dòng nhật ký `noi_dung.dien_goi` (số dòng từng phần, không có người thao tác).
- File không đọc được, không phải JSON, có khoá ngoài `ghi_chu` và sáu khoá trên, `role` lạ, `session_size` ngoài 5 đến 30: in `✘ <lý do>`, mã 1, không ghi gì.
- Lệnh chỉ `UPDATE` đúng các cột ở bảng trên và `INSERT` vào `grammar_lesson_links`. Không đụng bảng nào khác.
- Workflow `dien-goi.yml` (`workflow_dispatch`, ô `che_do`: `chay-thu` mặc định, `ghi`): nạp khoá SSH như `audio.yml` (chép đúng ba bước "Nạp khoá SSH", biến `SSH_USER`, `SSH_HOST`), chạy `php ~/lernbuch/current/artisan app:dien-goi [--ghi] -n`, in ra log và ghi kết quả lên `ci-results` bằng `report.sh` như các workflow khác. Tuần này không tự chạy workflow này.

### 1.4 Ngữ pháp

API (thêm trường, không bỏ trường nào):
- `GET ngu-phap`: mỗi bài thêm `role`, `subgroup`, `title_de`, `title_local` (tiếng Việt: `title_vi`; tiếng Anh: `title_en`, không có thì `null`; dùng `App::getLocale()`); mỗi chương thêm `subgroups: [{code, name}]` (`name` qua `NoiDung::tenTheoNgonNgu`).
- `GET ngu-phap/{slug}`: thêm `role`, `title_de`, `title_local`, `topics: [{slug, name}]` (liên kết `kind = topic`, chỉ chủ đề đang xuất bản). Bài không chương vẫn mở bằng slug cũ.
- `GET chu-de/{slug}`: thêm `grammar: [{slug, title_de, title_local, title}]` (bài đang xuất bản nối tới chủ đề này).

Màn:
- Danh sách và đầu trang bài: bài có `title_de` thì dòng chính là tên Đức (`lang="de"`), dòng phụ là `title_local`; không có `title_de` thì dòng chính là `title_local ?? title`. Tìm kiếm khớp cả hai tên.
- **Tra cứu:** bỏ mục "Giáo trình gốc (tham khảo)" trong từng cấp. Thêm một phần `h2` "Tra cứu và ôn tổng hợp" ở cuối trang, gồm các bài `role = reference` có cấp, chia theo cấp, kèm một câu mô tả ("Bài tổng hợp và bảng tra nhanh, không nằm trong lộ trình chương"); đầu trang có liên kết nhảy tới phần này kèm số bài. Lọc cấp và ô tìm áp dụng cho cả phần này. "Chuyên đề" (bài không có cấp) giữ nguyên. Số bài và số đã đọc của từng cấp chỉ tính bài theo chương.
- **Nhóm con:** chương có `subgroups` thì bài trong chương hiện dưới tiêu đề nhỏ của từng nhóm, theo thứ tự mảng; bài của chương đó không có `subgroup` hiện sau cùng, không tiêu đề. Chương khác không đổi.
- Trang bài: có `topics` thì hiện "Từ vựng liên quan" (liên kết tới chủ đề); bài `core` hoặc `functional` chưa có bộ bài thì hiện "Bài này chưa có bài luyện. Đang soạn." (bài `reference` không hiện câu này). Trang chủ đề: có `grammar` thì hiện "Ngữ pháp liên quan".

### 1.5 Bài tập

- `BaiTap::locBo` thêm điều kiện: `needs_base_lang` NULL hoặc bằng `App::getLocale()`. Áp dụng cho danh sách, phiên, Luyện nhanh, Ôn câu sai. Kết quả đã ghi của bộ bị ẩn không bị xoá.
- `GET bai-tap`: mỗi bộ thêm `session` (`session_size`, có thể `null`); `title` và `group` qua `tenTheoNgonNgu` với cột `_en`; thêm `empty_chapters: [{code, level, no, name, lessons}]`: chương có ít nhất một bài `core` hoặc `functional` đang xuất bản mà không bộ bài nào gắn vào bài của chương.
- Màn Bài tập: bộ có `count > session` thì nút chính là "Luyện {session} câu" (`n = session`, không `thu-tu`: máy chủ đã ưu tiên câu đang sai, rồi câu chưa làm), nút phụ "Cả bộ ({count})" giữ cách làm hiện nay. Bộ có `session` null hoặc `count ≤ session`: như hiện nay. Chương trong `empty_chapters` hiện ở đúng vị trí theo thứ tự chương, không bấm được, kèm chữ "Đang soạn bài luyện".
- Không đổi `N_TOI_DA`, cách chấm, cách tính xu.

### 1.6 Quản trị: ô mới

- Bài ngữ pháp: Vai trò (ba lựa chọn), Nhóm con (lấy từ `subgroups` của chương đang chọn; chương không có thì ẩn), Tên tiếng Đức, Tên tiếng Việt, Tên tiếng Anh; bảng thêm cột Vai trò và bộ lọc theo vai trò.
- Bộ bài tập: Tên tiếng Anh, Tên nhóm tiếng Anh, "Chỉ hiện cho người học qua" (Mọi người, Tiếng Việt), Cỡ phiên (5 đến 30, để trống được).
- Lưu thì có nhật ký trước, sau như các ô đang có. Chưa làm màn sửa `subgroups` của chương và màn sửa liên kết bài (tuần 3).

### 1.7 Trang Kiểm tra chất lượng

`/admin/kiem-tra-chat-luong`, nhóm Nội dung, quyền `content.edit`, chỉ đọc. `KiemTraChatLuong::tatCa()` trả danh sách `{ma, ten, so, mau: [{nhan, url}]}`; `mau` tối đa 10 dòng, `url` là trang sửa trong Filament nếu loại đó có resource. Chỉ tính nội dung đang xuất bản, `lang = 'de'`. Bảng vẽ theo mẫu `tu-hay-tra.blade.php` (đã đạt bộ dò Impeccable).

| `ma` | Đếm gì |
| --- | --- |
| `danh_tu_thieu_mao_tu` | thẻ `pos = 'noun'`, `article` rỗng |
| `danh_tu_thieu_so_nhieu` | thẻ `pos = 'noun'`, `forms` rỗng |
| `the_chua_co_cap` | thẻ `level` NULL |
| `the_loai_other`, `the_loai_adj_adv` | thẻ `pos = 'other'`; `pos = 'adj_adv'` (cần phân loại lại) |
| `cau_thieu_giai_thich` | câu bài tập `explanation` rỗng |
| `bo_lech_so_cau` | bộ bài có `item_count` khác số câu đang xuất bản |
| `bai_chua_co_bo` | bài `core`, `functional` không có bộ bài |
| `chuong_trong` | như `empty_chapters` ở 1.5 |
| `chu_de_duoi_10`, `chu_de_10_den_19` | chủ đề tầng 3 có `card_count` dưới 10; từ 10 đến 19 |
| `bo_on_tap_chua_noi` | bộ `section = 'review'` có `topic_id` NULL |
| `thieu_ten_anh_chu_de`, `_chuong`, `_bo_bai`, `_bai` | tên tiếng Anh rỗng, từng loại |

### 1.8 Dữ liệu thử cho test

`NoiDungThuSeeder::taoLuyenTap()` thêm (không đổi các dòng đang có, các test cũ đếm theo chúng): một bài `reference` không chương; chương `B2-6` có `subgroups` hai nhóm và ba bài (hai bài có `subgroup`, một bài không); một chương có một bài `core` không bộ bài; một bộ `needs_base_lang = 'vi'`; một bộ 40 câu có `session_size = 10`; một liên kết bài → chủ đề `banh-mi-tu-vung`. Nếu thêm vào `taoLuyenTap()` làm lệch test cũ thì đặt trong hàm mới `taoG3()` và chỉ test mới gọi.

## 2. Việc

Làm theo thứ tự. Mỗi đợt một lần đẩy; trong lúc CI chạy thì làm việc kế tiếp.

### Đợt 1: dữ liệu

- [x] **T1. Migration, `schema.sql`, test so khớp 93 bảng.** 1.2.
- [x] **T2. `app:dien-goi`, workflow `dien-goi.yml`, test.** 1.3.
- [x] **Đẩy đợt 1.** CI xanh (bước migrate lên, xuống, khớp `schema.sql`).

### Đợt 2: người học thấy gì

- [x] **T3. Ngữ pháp.** 1.4, dữ liệu thử 1.8.
- [x] **T4. Bài tập.** 1.5.
- [x] **Đẩy đợt 2.**

### Đợt 3: quản trị, kiểm

- [x] **T5. Ô mới trong quản trị.** 1.6.
- [x] **T6. Kiểm tra chất lượng.** 1.7; thêm màn vào `quan-tri.spec.ts`.
- [x] **T7. Tài liệu, rà lại.** README hoặc `docs/nhap-noi-dung.md`; bảng và bẫy trong `docs/huong-dan-lam-viec.md`.
- [x] **Đẩy đợt 3**, thông điệp có `[anh]`. CI xanh rồi chạy bộ dò Impeccable: `rm -rf /tmp/ci-results && git clone -q --depth 1 -b ci-results https://github.com/DatdatItSn02/lernbuch.git /tmp/ci-results`, rồi `python3 tools/tu-kiem/chay_impeccable.py --dom /tmp/ci-results/ket-qua/web/dom --impeccable /root/.claude/skills/impeccable/scripts/impeccable --out /tmp/impeccable.json` (mã 0 là hết lỗi; mã 2 thì sửa và đẩy `[anh]` lại). `gh workflow run nightly.yml --ref work/g3-tuan1` một lần: MySQL 8.4 và 9.7 phải đạt.

## 3. Tự kiểm tuần 1 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | migration lên, xuống sạch; sau migration và sau `app:dien-goi --ghi`, tám bảng tiến độ (`card_progress`, `review_logs`, `user_daily_stats`, `user_stats`, `user_card_notes`, `user_exercise_stats`, `user_lesson_progress`, `exercise_runs`) không đổi một dòng (so mã băm toàn bảng) | bước CI có sẵn, `DienGoiLenhTest` |
| 2 | chạy thử không ghi gì; `--ghi` điền đúng số dòng; chạy lại lần hai điền 0 dòng; tên Anh đã có, vai trò đã sửa tay không bị đè; ngoài các cột ở 1.3 không cột nào đổi (so cả dòng); khoá không có trong database được liệt kê; năm loại file hỏng đều mã 1 và không ghi; file thật `goi-2911.json` đọc được và đúng các con số ở 1.3 | `DienGoiLenhTest` |
| 3 | danh sách trả `role`, `subgroup`, `title_de`, `title_local`; bài `reference` không chương mở được bằng slug; bài trước, bài sau không đổi; liên kết bài và chủ đề hiện hai chiều, chủ đề nháp không lộ; màn có phần Tra cứu, tiêu đề nhóm con, tên Đức có `lang="de"` | `NguPhapSapXepTest`, test Vitest của `NguPhap.tsx` và màn bài |
| 4 | phiên `n = session` không lặp câu, lấy câu đang sai trước; bộ `needs_base_lang = 'vi'`: hiện khi tiếng Việt, ẩn ở danh sách, phiên, Luyện nhanh khi tiếng Anh (bật `['vi', 'en']`, `ui_locale = en`), xin phiên của bộ bị ẩn thì 0 câu; `empty_chapters` đúng; màn có "Luyện 10 câu", "Cả bộ (40)", "Đang soạn bài luyện" | `BaiTapPhienNganTest`, test Vitest của `BaiTap.tsx` |
| 5 | mỗi mã ở 1.7 cho đúng số với dữ liệu dựng sẵn (mỗi mã ít nhất một dòng dính và một dòng không dính); nội dung nháp không bị đếm; thiếu `content.edit` thì 403; trang đạt axe sáng và tối | `KiemTraChatLuongTest`, `quan-tri.spec.ts` |
| 6 | ô mới lưu được và có nhật ký; cỡ phiên 4 hoặc 31 bị từ chối; `luyen-tap.spec.ts` vẫn đạt sau khi đổi màn; Impeccable 0 lỗi | `QuanTriNoiDungTest` (đã có, thêm ca), Playwright |

Test cũ có chữ "Giáo trình gốc" (`LuyenTap.test.tsx` dòng 40, chú thích ở `LuyenTapApiTest` dòng 65) sửa theo màn mới; khoá `nguPhap.giaoTrinhGoc` bỏ khỏi `vi.ts`.

## 4. Xong tuần 1 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đều đạt trên commit code cuối; `nightly` đạt trên MySQL; Impeccable 0 lỗi.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g3-tuan1`, không chạy `dien-goi.yml`.
4. Báo người dùng tối đa 8 dòng: sáu mục tự kiểm đạt hay chưa kèm số test; việc lệch ghi ở mục 5; thứ tự đưa lên web thật (hỏi đưa lên `main`, lần deploy này có migration và sẽ sao lưu trước; deploy xong chạy workflow `dien-goi` ở chế độ `chay-thu`, đọc báo cáo cho người dùng, được đồng ý mới chạy `ghi`); ba việc của người dùng cho staging ở mục 5.

## 5. Ghi chú

Mỗi quyết định tự chọn ngoài file này ghi một dòng ở đây: ngày, việc, chọn gì, vì sao.

- 29/11 (Fable, lúc soạn): G3 chưa có kế hoạch chi tiết đã duyệt; bảng tám tuần ở mục 0 là đề xuất. Tuần 1 lấy các việc P0 của gói (vai trò bài, B2-6, cấp nguồn và cấp luyện, nội dung chỉ có tiếng Việt) vì các tuần sau đều dựa vào các cột này và không việc nào cần quyết định mới của người dùng.
- 29/11 (Fable): tên bài tách theo dấu ngăn có hai dấu cách mỗi bên (`"Đức  ·  Việt"`); dấu `·` một dấu cách là dấu liệt kê bên trong tên. Kết quả: 172 bài có tên Đức, đúng bằng 170 bài chính cộng 2 bài giao tiếp; 47 bài tra cứu chỉ có tên Việt.
- 29/11 (Fable): từ gói chỉ lấy 265 tên tiếng Anh của bộ bài (lộ trình ghi 272): bỏ thêm 7 tên dạng "Grammar practice · mã bộ". Không lấy tên nhóm tiếng Anh ("Chapter 1 · Grammar practice" làm mất phần "Artikel & Genus") và tên tiếng Anh của bài (gói chỉ chép lại tên gốc).
- 29/11 (Fable): nhóm con B2-6 lấy bản 6 nhóm trong JSON của gói (bản Markdown chia 5 nhóm, không có danh sách bài). Tên tiếng Việt của sáu nhóm do người soạn dịch, chưa duyệt.
- 29/11 (Fable): "chưa duyệt" không lưu thành cột: tên tiếng Anh nào chưa có dòng duyệt trong `content_reviews` (bảng của tuần 7) thì là chưa duyệt.
- 29/11 (Fable): gói không có dữ liệu bài cần học trước và bài liên quan (0 dòng); bảng `grammar_lesson_links` tuần này chỉ có 2 liên kết bài → chủ đề (g-A1-34 → Bộ phận cơ thể, g-A1-38 → Phương hướng & chỉ đường), do người soạn chọn theo tên.
- 29/11 (Fable): staging để tuần 2 vì cần người dùng tạo trước trên alwaysdata: (1) Web → Sites → thêm site, địa chỉ `staging.lernbuch.alwaysdata.net`, thư mục gốc `lernbuch-staging/current/public`, PHP 8.4; (2) Databases → MySQL → thêm database `lernbuch_staging`; (3) thêm Secret `STAGING_DB_PASSWORD` trên GitHub. Gói Free cho tạo nhiều site và database; staging tốn thêm khoảng 160 MB (đang dùng 503 MB trên 1 GB).

- 2026-11-29, đợt 1: Pest không gọi closure của dataset khi tham số test khai kiểu `Closure`, nên ca file hỏng dùng một lớp `fn () =>` (bọc hai lớp làm lệnh nhận Closure và chạy file mặc định).
- 2026-11-29, T3, T4: thêm trường mới vào mảng mong đợi của ba test cũ trong `LuyenTapApiTest` (so bằng `toBe`), không bỏ trường nào.
- 2026-11-29, T3: phần Tra cứu gồm mọi bài có cấp mà không thuộc chương nào (không riêng `role = reference`), để bài không chương còn vai trò mặc định `core` (dữ liệu thử cũ, bài chưa chạy `dien-goi`) không mất khỏi trang; trong gói 29/11 các bài đó đều là `reference`.
- 2026-11-29, T3: câu "Bài này chưa có bài luyện" chỉ hiện khi API có `role` (bản cũ chưa có trường này thì không hiện).
- 2026-11-29, T4: nút "Luyện {session} câu" không mang `cham=phieu` (phiên ngắn chấm từng câu); "Cả bộ" giữ đường cũ. Màn Bài tập vẫn tách tên bài từ `title` (API `bai-tap` chưa trả `title_de`), để tuần sau nếu cần.
- 2026-11-29: repo không có cấu hình Prettier; chạy `prettier --write` không kèm tuỳ chọn sẽ đổi cả file (nháy kép, độ rộng 80). Chỉ dùng cho file mới, kèm `--print-width 160 --single-quote --tab-width 4`.
- 2026-11-29, T5: ô "Chỉ hiện cho người học qua" dùng giá trị `moi` cho "Mọi người" (lưu NULL), vì ô chọn của Filament coi chuỗi rỗng là chưa chọn. Nhóm con không thuộc chương đang chọn được đặt NULL ở `EditNguPhap::mutateFormDataBeforeSave`.
- 2026-11-29, xong: CI php, web đạt ở `c0f894e`; nightly đạt cả MySQL 8.4, 9.7 và MariaDB 10.11, 11.4, 11.8; Impeccable 0 lỗi trên 154 trang.
