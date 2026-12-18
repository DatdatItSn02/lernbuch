# Đức–Anh đợt 8: Đề luyện theo chứng chỉ (90 đề luyện Viết, tự chấm 60 bộ đề Nói)

Viết 18/12/2026 cho Opus, theo lộ trình `docs/lo-trinh-de-en.md` (người dùng duyệt 17/12). Nhánh `work/du-lieu-de-en`, làm tiếp trên đợt 6 (đợt 2 đến 6 **chưa lên `main`**). Đợt 7 (Nghe) chờ người dùng chọn giọng nên làm đợt 8 trước.

**Người dùng 18/12: code xong hết các đợt rồi mới đưa lên `main`.** Cuối đợt không hỏi đưa lên `main`, chỉ đẩy nhánh và báo. Không chạy lệnh nhập trên web thật. Đợt này không có âm thanh.

Sau đợt này người học có:

1. **90 đề luyện Viết theo chứng chỉ Goethe A1 đến C2** trong mục Đề luyện: làm trong giờ, mỗi phần là một đề viết đã nhập ở đợt 5; kết quả có điểm thô, điểm quy đổi theo thang của kỳ thi, ngưỡng đạt (B1 đến C2: 60/100; A1, A2 không có ngưỡng riêng cho phần Viết).
2. **Tự chấm ở 60 bộ đề Nói** theo bảng điểm của kỳ thi (mức A đến E từng tiêu chí): điểm từng phần, điểm thô, điểm quy đổi.
3. Đề viết có thang mức của kỳ thi (đề DTZ) hiện thêm dòng "theo thang của kỳ thi: mức B1".

Mọi kết quả kèm dòng "kết quả luyện tập, không phải điểm thi chính thức".

## 0. Cách làm cho ít tốn token

1. Chỉ đọc: file này; mục 1 và 2 của `docs/huong-dan-lam-viec.md`; bảng "Ai đang giữ gì" và mục "Yêu cầu" của `docs/phoi-hop.md` trên `origin/main`. **Không đọc lại lộ trình và file việc các đợt trước. Không mở thư mục dữ liệu của người dùng** (kể cả `appendix/`, và tuyệt đối không mở thư mục "Luyện thi"): hình dạng và con số ở mục 1.2, 1.3 đã đếm trên dữ liệu thật 18/12. Ngoại lệ: bước 9 chạy script đếm (chỉ in số).
2. Mỗi bước chỉ mở file ở cột "Sửa" và "Đọc làm mẫu", chỉ đoạn quanh số dòng đã ghi (số dòng theo commit `b2c0af7a`; lệch thì `grep` tên hàm). `LamDe.php` 306 dòng: đọc `chot` (95), `luot` (191), `danhSach` (244), `chiTietDe` (276). `DeLuyen.tsx` 373 dòng: chỉ đọc dòng 125 đến 135, `KetQua` (277 đến 295), `CacLuot` (350 đến 368).
3. Đẩy bốn lần (sau bước 3, 5, 7, 9), chỉ đẩy nhánh. Job web của CI mất khoảng 25 phút: không ngồi chờ, làm bước kế rồi xem bằng `python3 tools/ci/xem_ci.py`. PHP chỉ `php -l` tại chỗ; Vitest (`--maxWorkers=1`), `tsc`, `eslint` chạy trên đúng file vừa sửa.
4. Một migration (bước 1), sửa `schema.sql` cùng lúc (CI so cả thứ tự cột, chú thích; chạy `down`). Không thêm bảng (vẫn 124). Không đổi kiểu, không đổi chú thích cột đang có.
5. **Khoá mới của API chỉ xuất hiện khi có dữ liệu** (đề có `scoring`, bộ đề có bảng điểm, bộ đã tự chấm đủ): test cũ so đúng mảng (`DeLuyenApiTest`, `LamDeTest`, `BoDeNoiApiTest`, `BaiVietApiTest`) không phải sửa. Đề luyện cũ (không có `scoring`) chạy y như trước.
6. Mẫu test tự viết, **không chép câu nào từ dữ liệu thật** (repo công khai).
7. Không thêm loại AI, không sửa `KhuonAi`, `SoanLoiNhac`, `ai_prompts`, `BoNoiGia`.
8. Pint: closure nhiều lệnh trong dataset phải xuống dòng, dòng trống trước `return`, `use` xếp theo bảng chữ cái (`Ai\` đứng trước `AmThanh`). Larastan: không `is_array`, `array_values`, `=== null` trên biến đã chắc kiểu; thêm `@property` cho cột mới của model; hằng có `@var class-string<…>` phải kể đủ lớp.
9. Route mới có tham số phải thêm vào bảng `ROUTE_THAM_SO` của `tests/Feature/DuLieuNguoiKhacTest.php` (dòng 22 đến 62).
10. Màn mới chỉ viết cho giao diện L. Thiếu chi tiết thì chọn cách giống code đang có và ghi vào "Ghi chú khi làm". Không hỏi người dùng. Không agent phụ, không prettier cả file đang có. Không sửa `HomNay.tsx`, `design/**`, `resources/css/**`, `welcome.blade.php`, `app/Support/NhapNoiDung/XoaNoiDung.php`.

### Bảng việc

| # | Việc | Sửa | Đọc làm mẫu | Test |
| --- | --- | --- | --- | --- |
| 0 | ✅ `git fetch -q origin && git rebase origin/main`. Sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 8; giữ thêm file ở mục 8) | `docs/phoi-hop.md` | | |
| 1 | ✅ A: migration, `schema.sql`, model | `database/migrations/2027_05_25_000001_de_luyen_chung_chi.php` (mới), `database/sql/schema.sql`, `app/Models/ExamSet.php` | `2027_05_18_000001_noi_lernweb.php` | CI |
| 2 | ✅ B1: lớp thuần: quy đổi điểm đề luyện, chuyển bộ đề viết, chuyển bảng điểm thi nói, tính tự chấm | `app/Support/De/QuyDoiDiem.php` (mới), `app/Support/Noi/TuChamNoi.php` (mới), `app/Support/NhapLernweb/ChuyenDeViet.php` (thêm `boDe`), `ChuyenDuLieuNoi.php` (thêm `bangThi`; `boDe` 192 thêm `rubric_code`) | `ChuyenDeViet::de` (89), `ChuyenDuLieuNoi::bang` (82) | `tests/Unit/{QuyDoiDiem,TuChamNoi,ChuyenBoDeVietLernweb,ChuyenBangThiNoiLernweb}Test.php` |
| 3 | ✅ B2: đề luyện có quy đổi; gộp truy vấn danh sách. **Đẩy lần 1** | `app/Support/De/DeLuyen.php` (`cacPhan` 64), `LamDe.php` (95, 191, 244, 276) | | `tests/Feature/DeLuyenChungChiTest.php` |
| 4 | ✅ C1: gói `viet` nhập bộ đề thành đề luyện; mẫu test; thang mức ở đề viết | `GoiViet.php` (`chay` 47, `dem` 131, `ghi` 151, `baoKhongConTrongFile` 194), `GhiBang.php` dòng 14, `Commands/NhapLernweb.php` (dòng 31), `tests/fixtures/lernweb/schreiben/*.json` (`mock_sets`), `app/Support/Viet/DeViet.php` dòng 260 | | `NhapLernwebVietTest.php`, `BaiVietLernwebTest.php` |
| 5 | ✅ C2: gói `noi` nhập bảng điểm thi nói; API tự chấm; workflow; tài liệu nhập. **Đẩy lần 2** | `GoiNoi.php` (`TEP` 23, `chay` 66, `dem` 196, `ghi` 242), `app/Support/Noi/BoDeNoi.php` (38, 73, 97), `BoDeNoiController.php`, `routes/api.php`, `tests/fixtures/lernweb/sprechen/{speaking_exam_rubrics,speaking_exams}.json`, `.github/workflows/nhap-lernweb.yml` (7, 98 đến 108), `docs/nhap-noi-dung.md` (dòng 118), `docs/viec-cua-nguoi-dung.md` (việc 60, dòng 357 đến 359) | `BoDeNoi::danhDau` (97) | `NhapLernwebNoiTest.php`, `tests/Feature/TuChamNoiApiTest.php` |
| 6 | ✅ D1: app đề luyện có quy đổi; dòng thang mức ở bài viết | `lib/deLuyen.ts`, `screens/de/DeLuyen.tsx` (130, 285 đến 289, 361), `DanhSachDe.tsx` (17, nhánh `l`), `lib/viet.ts`, `screens/viet/BaiViet.tsx` (`KetQua` 280), `i18n/{vi,en}.ts` | | `screens/de/DeLuyenChungChi.test.tsx`, thêm vào `BaiVietLernweb.test.tsx` |
| 7 | ✅ D2: app tự chấm bộ đề nói. **Đẩy lần 3** | `lib/noi.ts`, `screens/noi/TuChamNoi.tsx` (mới), `BoDeNoiChiTiet.tsx` (`TaiBo` 27, `Phan` 100), `BoDeNoi.tsx`, `i18n/{vi,en}.ts` | `screens/viet/VietLai.tsx` (ô tự kiểm) | `screens/noi/TuChamNoi.test.tsx` |
| 8 | ✅ E, F: quản trị; tài khoản thử; test trình duyệt | `app/Filament/Resources/DeLuyens/DeLuyenResource.php` (61 đến 98), `database/seeders/NguoiHocThuSeeder.php` (47, 124, 231), `tests/Feature/NguoiHocThuSeederTest.php` (35 đến 37: 86 → 88), `tests/e2e/de-luyen-chung-chi.spec.ts` (mới) | `tests/e2e/viet-lernweb.spec.ts` | `DeLuyenQuanTriTest.php` |
| 9 | ✅ Đếm trên dữ liệu thật (mục 7), kiểm chung, tài liệu (mục 8). **Đẩy lần 4**, báo người dùng (mục 9) | | | |

**Không làm đợt này:** bài thi thử đầy đủ trong `appendix/03_*.md` (phần Nghe cần âm thanh của đợt 7; để đợt 8b); thư mục "Luyện thi" (người dùng chưa cho xem); ghép phần Nói vào đề luyện có giờ (bộ đề nói vẫn là tự luyện, chỉ thêm tự chấm); ngưỡng của telc, ÖSD, TestDaF, DSH, DTB (`exam_registry.json`: không có bộ đề nào dùng); AI chấm phần của bộ đề nói; điểm lẻ ở đề luyện (điểm phần vẫn là số nguyên như đang có).

## 1. Quyết định và số liệu

### 1.1 Quyết định

1. **Bộ đề viết (`mock_sets`) thành đề luyện sẵn có** (`exam_sets`, `exam_parts` với `skill = write`), dùng nguyên máy làm đề: đồng hồ, nộp từng phần qua `POST /viet/{id}/nop`, chỉ lần nộp đầu của phần được tính. Điểm tối đa của phần = `max_points` của bảng tiêu chí của đề viết đó.
2. **Quy đổi nằm trong `exam_sets.scoring`** = `{raw_max, scaled_max, factor, pass_points}`:
   - `raw_max` = `max_raw_points`; `factor` = `reporting_score.factor` ?? `reporting_score.factor_for_overall_exam` ?? 1; `scaled_max` = `reporting_score.scaled_max` ?? `round(raw_max × factor)`; `pass_points` = `reporting_score.module_pass_points` ?? `module_pass_points` ?? `reporting_score.standalone_pass_threshold` ?? `null`.
   - Điểm quy đổi = `min(scaled_max, round(điểm thô × factor))` (số nguyên). Có `pass_points` thì đạt khi quy đổi ≥ `pass_points`; **không có thì không có kết luận đạt hay chưa** (`passed = null`).
   - Đề không có `scoring` (đề cũ, đề tạo tay): giữ luật `pass_percent` như đang có.
3. Điểm phần của đề luyện vẫn là số nguyên (`round(points × tỉ lệ)`): nửa điểm của bài viết làm tròn ở từng phần. Kết quả là ước lượng luyện tập, ghi rõ ở "Ghi chú khi làm", không thêm cột điểm lẻ.
4. **Bảng điểm thi nói** (`speaking_exam_rubrics.json`, file thứ bảy của gói `noi`, bắt buộc) vào bảng `rubrics` với `skill = speak_exam`: `criteria` = `[{code, part, name, levels: [{band, points}]}]` (`part` là số phần, hoặc `null` cho tiêu chí chấm cả bài); `max_points` = tổng điểm thô; `multiplier` = 1 (hệ số 2,5 của C2 không vừa cột số nguyên); `rules` = `{scaled_max, guide, pass_rule, status}`. Điểm quy đổi = `round(thô × scaled_max / max_points, 1)`.
5. **Tự chấm**: người học chọn mức cho từng tiêu chí của một phần (hoặc nhóm "cả bài"), máy chủ tính điểm theo bảng. Không có kết luận đạt; hiện nguyên văn luật đạt của kỳ thi (`pass_rule`, tiếng Anh) và lời hướng dẫn mức (`guide`). Tự chấm một phần thì phần đó tính là đã luyện. Bỏ dấu "đã luyện" xoá luôn tự chấm của phần.
6. Bảng A1 không có dòng điểm trong file: dựng ba dòng từ hằng `DIEM_PHAN_A1 = [1 => 3, 2 => 6, 3 => 6]` (cấu trúc Sprechen của Goethe A1, 15 điểm thô nhân lên 25), mỗi phần một tiêu chí ba mức `[đủ, nửa, 0]` với band `A`, `B`, `C`, `guide` lấy `official_a1_rule_en`. Bảng cấp khác mà không có dòng: không lỗi, cảnh báo, bộ đề cấp đó không có tự chấm.
7. Dòng có `points_A_to_E = null` (cả bảng B1): dựng năm mức đều `[max, 0,75 max, 0,5 max, 0,25 max, 0]` từ `max_points` của dòng (các bảng có lưới đều theo đúng tỉ lệ này).
8. Mã: đề luyện `schreiben-<id viết thường>` (vd `schreiben-goethe-a1-mock-01`); tên đề `"<certificate> · Schreiben <NN>"` (NN: hai chữ số cuối của id); bảng điểm thi nói giữ mã gốc. Đề luyện nhập `access_tier = 2`, `sort = cấp × 1000 + vị trí`, `pass_percent = 60` (cột bắt buộc; không dùng khi có `scoring`), `intro = null`.

### 1.2 Hình dạng dữ liệu

**`mock_sets` trong `Lernweb_Schreiben*.json` (90 bản ghi):** `id` (`GOETHE-A1-MOCK-01`), `level`, `certificate`, `task_ids` (2 hoặc 3 id của `tasks`, theo thứ tự phần), `duration_minutes`, `max_raw_points`, `module_pass_points` (số hoặc `null`), `reporting_score` `{raw_max, scaled_max?, factor?, factor_for_overall_exam?, module_pass_points?, standalone_pass_threshold?, round_raw_to_integer?, practice_result_only?, source_url?}`; bỏ qua `source_type`, `task_reuse_possible`, `format_variant`, `is_official_exam`, `score_status_policy`, `official_result`.

**`speaking_exam_rubrics.json` (`{records: [...]}`, 6 bản ghi, nằm ở `server/`):** `id` (`LW-A1-GOETHE-2026-v3`), `provider`, `level`, `source_url`, `criteria_de` (mảng chuỗi), `official_max_points`, `raw_multiplier` (1 hoặc 2.5), `point_rows` `[{part: số | "all", criterion, points_A_to_E: [5 số giảm dần] | null, max_points?}]`, `scoring_status`, `official_pass_rule_en`, `official_a1_rule_en`, `grade_description_en`; bỏ qua `results_url`, `audio_required`, `auto_score_enabled`, `model_score`. Bản ghi bộ đề trong `speaking_exams.json` có `rubric_id` trỏ tới đây (đợt 6 đang bỏ qua trường này).

**Ngưỡng mức ở bảng tiêu chí viết:** đợt 5 đã lưu `rubrics.rules.thresholds` = `{"B1": [15, 20], "A2": [7, 14], "below_A2": [0, 6]}` (chỉ bảng DTZ có).

### 1.3 Số phải ra trên dữ liệu thật

- Đề luyện viết: **90** (mỗi cấp 15), **195 phần** (A1 30, A2 30, B1 45, B2 30, C1 30, C2 30), dùng 94 đề viết khác nhau; tổng điểm phần của mỗi đề đúng bằng `max_raw_points`. Theo cấp A1 đến C2: phút 20, 30, 60, 75, 75, 80; `raw_max` 15, 20, 100, 100, 100, 100; `scaled_max` 25, 25, 100, 100, 100, 100; `factor` 1.66, 1.25, 1, 1, 1, 1; `pass_points` `null`, `null`, 60, 60, 60, 60. 0 lỗi.
- Bảng điểm thi nói: **6**, **50 dòng** (47 trong file, 3 dòng A1 dựng từ hằng; 10 dòng B1 dựng mức đều); điểm thô tối đa A1 đến C2: 15, 25, 100, 100, 100, 40; `scaled_max` 25, 25, 100, 100, 100, 100; nhóm "cả bài" có ở A2, B1, B2, C1 (không có ở A1, C2). Cả **60 bộ đề** nối được bảng; số phần của bộ khớp các phần của bảng. 0 lỗi, 0 cảnh báo.

## 2. Database (bước 1)

Một migration `2027_05_25_000001_de_luyen_chung_chi.php`, không thêm bảng:

- `exam_sets`, sau `pass_percent`: `code` VARCHAR(40) ascii NULL (chú thích: mã nhập, vd schreiben-goethe-a1-mock-01); `certificate` VARCHAR(120) NULL; `scoring` JSON NULL (chú thích: `{raw_max, scaled_max, factor, pass_points}`; trống thì dùng pass_percent). Chỉ mục `uq_esets_code (code)`.
- `speaking_sets`, sau `meta`: `rubric_id` SMALLINT UNSIGNED NULL (chú thích: bảng điểm kỳ thi, rubrics skill speak_exam); chỉ mục `ix_ssets_rubric`.
- `user_speaking_progress`, sau `best`: `rating` JSON NULL (chú thích: tự chấm: mã tiêu chí → bậc, 0 là mức cao nhất); `score` DECIMAL(5,1) NULL. Dòng tự chấm nhóm "cả bài" dùng `kind = set`, `item_id` = id bộ đề (không sửa chú thích cột `kind`).

`ExamSet`: `casts` thêm `scoring => array`; `@property` cho ba cột; **không** thêm vào `fillable` (chỉ lệnh nhập ghi).

## 3. Máy chủ: đề luyện (bước 2, 3, 4)

**3.1 Lớp thuần.**

- `QuyDoiDiem::tinh(?array $scoring, int $diem): ?array{raw, raw_max, scaled, scaled_max, pass_points, passed}` theo quyết định 2 (`$scoring` null hoặc thiếu `raw_max` thì trả `null`). Test: A1 (15 × 1.66 → 25, 9 → 15), A2 (17 × 1.25 → 21), B1 đạt ở 60 và chưa đạt ở 59, không vượt `scaled_max`, `pass_points` null thì `passed` null.
- `ChuyenDeViet::boDe(array $m, array $diemDe, int $viTri): array{dong, phan, loi}`. `$diemDe`: id đề gốc → điểm tối đa (GoiViet dựng từ `tasks` và `rubrics` đã chuyển được). Lỗi: mã sai mẫu `^[A-Z0-9-]{3,31}$`, cấp lạ, thiếu `certificate`, `task_ids` rỗng hoặc quá 12, id đề không có trong `$diemDe`, `duration_minutes` ngoài 5 đến 240, `max_raw_points` khác tổng điểm các phần. `dong`: `code, lang, title, intro, level, minutes, pass_percent, certificate, scoring (JSON), access_tier, sort`. `phan`: `[{sort (từ 1), skill: 'write', task_code: 'schreiben-<id thường>', points}]`.

**3.2 `DeLuyen`, `LamDe` (bước 3).**

- `DeLuyen::cacPhanNhieu(array $setIds): array<int, list<phần>>`: một truy vấn `exam_parts`, mỗi kỹ năng một truy vấn tên nội dung; `cacPhan($id)` gọi qua nó. `LamDe::danhSach` dùng bản gộp (hiện mỗi đề tốn tới 5 truy vấn; thêm 90 đề thì quá chậm).
- `chot`: đề có `scoring` thì `passed` theo `QuyDoiDiem` (`null` ghi `NULL`); không thì như cũ.
- `luot()`: lượt đã xong của đề có `scoring` thêm `scaled` = `{score, max, pass_points}`; `passed` trả `null` khi cột `NULL`.
- `danhSach`: đề có `certificate` thêm khoá `certificate`; `best.passed` có thể `null`.
- `chiTietDe`: đề có `scoring` thêm `certificate`, `scoring` = `{raw_max, scaled_max, pass_points}`; `attempts[].passed` có thể `null`.
- Test `DeLuyenChungChiTest` (dựng bằng `taoDeLuyen` và `taoDeViet` trong `tests/Pest.php`, `scoring` truyền qua tham số `$doi`; AI giả cho mỗi tiêu chí điểm tối đa trừ 1, bài có "deshalb" thì cho tối đa): đề B1 `raw_max 20, scaled_max 100, factor 5, pass_points 60` đạt (nộp phần viết) và chưa đạt (nộp đề khi chưa làm phần nào); đề A1 `factor 1.66`, `pass_points null` → `passed` null ở lượt, ở danh sách, ở các lượt đã làm; đề cũ không có khoá mới; số truy vấn của danh sách không tăng theo số đề (đếm bằng `DB::enableQueryLog` với 3 đề rồi 30 đề: bằng nhau).

**3.3 Gói `viet` (bước 4).**

- Lượt 1: sau khi chuyển `tasks`, chuyển `mock_sets` (không có khoá này thì coi là rỗng). Đếm: `de_luyen`, `de_luyen A1` …, `phan_de_luyen`.
- Lượt 2 (trong cùng transaction, sau `writing_tasks`): `ghiBang('exam_sets', ['code'], …, ['scoring'], 'de_luyen', $xuatBan, true)` (thêm `exam_sets => published_at` vào `GhiBang::COT_NGAY`; bảng không có `source_id`). **`exam_parts` không dùng được `ghiBang`** (không có `deleted_at`, không có khoá duy nhất): viết hàm riêng so theo `(set_id, sort)`: chưa có thì thêm, khác `skill`, `content_id`, `points` thì sửa tại chỗ, giống thì giữ, **không bao giờ xoá** (kết quả của người học trỏ tới `part_id`); phần thừa của đề đã nhập thì cảnh báo. Ghi nhận vào mục `phan_de_luyen`. Thêm tên hai mục vào `Commands/NhapLernweb.php`.
- `baoKhongConTrongFile`: thêm đề luyện `schreiben-%` không còn trong file (chỉ báo).
- Mẫu test: điền `mock_sets` của file mẫu (đang là `[]`) hai bộ:
  - `GOETHE-A1-MOCK-01`: A1, `task_ids` `[GOETHE-A1-NEW-02, GOETHE-A1-NEW-01]` (biểu mẫu 5 điểm, viết tự do 10 điểm), 20 phút, `max_raw_points` 15, `module_pass_points` null, `reporting_score` `{raw_max: 15, factor_for_overall_exam: 1.66}`;
  - `GOETHE-B1-MOCK-01`: B1, `[GOETHE-B1-NEW-01]` (20 điểm), 60 phút, `max_raw_points` 20, `module_pass_points` 60, `reporting_score` `{raw_max: 20, scaled_max: 100, factor: 5, module_pass_points: 60}`.
  - Số phải ra: `de_luyen` 2, `phan_de_luyen` 3. Thêm vào `NhapLernwebVietTest`: ghi (đề luyện xuất bản, phần trỏ đúng đề viết, `scoring` đúng), chạy lại không tạo không sửa, sửa `duration_minutes` thì đúng một dòng sửa, bộ có id đề lạ thì mã 1 và không ghi gì, làm trọn đề A1 qua API (biểu mẫu đủ 5, bài viết có "deshalb") ra thô 15, quy đổi 25, `passed` null.
- Thang mức (điểm 3 ở đầu file): `DeViet::chiTiet` dòng 260, khối `rubric` thêm `thresholds` = `[{label, min, max}]` xếp `min` giảm dần, `label` thay `_` bằng khoảng trắng, **chỉ khi** `rules.thresholds` có. Test trong `BaiVietLernwebTest` với bảng chèn tay.

## 4. Máy chủ: tự chấm bộ đề nói (bước 2, 5)

**4.1 Lớp thuần.**

- `ChuyenDuLieuNoi::bangThi(array $r): array{dong, loi, canh_bao}` theo quyết định 4, 6, 7. Mã tiêu chí: `p<phần>_<thứ tự trong nhóm>` hoặc `all_<thứ tự>` (thứ tự từ 1). `certificate` = `"<provider> <level> Sprechen"`. Lỗi: mã sai, `part` không phải 1 đến 9 hay `"all"`, lưới không đủ 5 số hoặc không giảm dần hoặc số cuối khác 0, dòng không có lưới mà cũng không có `max_points` dương, tổng thô không nguyên, `|tổng thô × raw_multiplier − official_max_points| > 0,01` (trừ bảng A1 dựng từ hằng). `ChuyenDuLieuNoi::boDe` thêm `rubric_code` (chuỗi hoặc `null`) vào `dong`.
- `TuChamNoi::nhom(array $criteria): list<{part: int|null, criteria: list}>` (phần tăng dần, nhóm "cả bài" cuối); `TuChamNoi::tinh(array $criteria, ?int $part, array $ratings): array{rating, score}` ném `InvalidArgumentException` khi nhóm không có tiêu chí, thiếu hoặc thừa mã, bậc không phải số nguyên trong khoảng; `TuChamNoi::tong(array $criteria, int $rawMax, int $scaledMax, array $diemNhom): array{raw, raw_max, scaled, scaled_max, rated, groups, complete}` (`$diemNhom`: khoá `p<n>` hoặc `all` → điểm).

**4.2 Gói `noi`.** `TEP` thêm `speaking_exam_rubrics.json => server` (thiếu thì mã 2 như các file khác). Bảng thi nói ghi chung một lần `ghiBang('rubrics', …)` với bảng nói dài. `speaking_sets.rubric_id` lấy từ `rubric_code` (bảng không có hoặc không tự chấm được thì `null`). Đếm thêm: `bang_thi_noi`, `dong_diem_thi_noi`, `bo_de_co_bang`. Mẫu test: file `speaking_exam_rubrics.json` hai bảng, và sửa `rubric_id` của hai bộ trong `speaking_exams.json` (đang là `"X"`) trỏ tới chúng:

- `LW-A1-TEST-v1`: A1, `official_max_points` 25, `raw_multiplier` 1, `point_rows` `[]`, `criteria_de` một chuỗi.
- `LW-B1-TEST-v1`: B1, `official_max_points` 100, `raw_multiplier` 2, năm dòng: phần 1 `Erfüllung` (lưới `null`, `max_points` 8) và `Interaktion` `[4, 3, 2, 1, 0]`; phần 2 `Erfüllung` `[12, 9, 6, 3, 0]`; phần 3 `Erfüllung` `[10, 7.5, 5, 2.5, 0]`; `"all"` `Aussprache` `[16, 12, 8, 4, 0]`. Thô tối đa 50.
- Số phải ra: `bang_thi_noi` 2, `dong_diem_thi_noi` 8, `bo_de_co_bang` 2; `bang_tieu_chi` vẫn 2 (không đổi test đợt 6).

**4.3 API (`BoDeNoi`).**

- `GET /noi/bo-de/{ma}`, bộ có bảng thì thêm: `rubric` = `{code, guide, pass_rule, raw_max, scaled_max, groups: [{part, criteria: [{code, name, levels: [{band, points}]}]}]}`; mỗi phần thêm `rating` (`{mã: bậc}` hoặc `null`) và `self_score`; cấp bộ thêm `self` = `{all: {rating, score} | null, raw, raw_max, scaled, scaled_max, rated, groups, complete}`.
- `PUT /noi/bo-de/{ma}/tu-cham` (throttle `120,1,bo-de-noi`): `{part: số nguyên 0 đến 9 (0 là nhóm "cả bài"), ratings: {mã: bậc 0 đến 4}}`. Khách 403; khoá gói 403; bộ không có bảng, nhóm không có tiêu chí, phần lạ: 404; `ratings` sai: 422. Ghi dòng `kind = part` (đặt `done_at` nếu trống) hoặc `kind = set`. Trả `{data: {part, rating, score, self}}`.
- `GET /noi/bo-de`: bộ đã tự chấm đủ mọi nhóm thêm `score` = `{scaled, max}`. Hai truy vấn thêm cho cả danh sách (bảng điểm, dòng tiến độ có `score`), không truy vấn theo từng bộ.
- Test `TuChamNoiApiTest` trên mẫu, bộ B1: phần 1 `{p1_1: 1, p1_2: 0}` → 10; phần 2 `{p2_1: 0}` → 12; phần 3 `{p3_1: 1}` → 7,5; nhóm chung `{all_1: 2}` → 8; thô 37,5/50, quy đổi **75/100**, `complete` true, danh sách có `score`. Bộ A1: ba phần mức cao nhất → 15/15, quy đổi 25/25, không có nhóm chung (PUT `part = 0` → 404). Lỗi: thiếu mã, mã lạ, bậc 5, bậc ở tiêu chí ba mức là 3 (422); khách; gói Free với bộ B1; chấm lại ghi đè; bỏ dấu "đã luyện" làm mất tự chấm; người khác không thấy tự chấm của mình.
- Workflow `nhap-lernweb.yml`: bước kiểm của gói `noi` và lệnh `scp` thành bảy file (`server\speaking_exam_rubrics.json`); `docs/nhap-noi-dung.md` và việc 60 sửa "sáu file" thành "bảy file", thêm tên file và số ở mục 1.3; đoạn gói `viet` thêm 90 đề luyện, 195 phần.

## 5. App (bước 6, 7)

**5.1 Đề luyện.** Kiểu trong `lib/deLuyen.ts`: `certificate?`, `scoring?`, `scaled?`, `passed: boolean | null` (ở `LuotDe`, `LuotDaLam`, `best`). `DeLuyen.tsx`:

- Dòng 130: đề có `scoring` hiện "Thời gian: n phút · Thang điểm của kỳ thi: 25 điểm" kèm "đạt từ 60/100" hoặc "phần này không có ngưỡng đạt riêng"; đề cũ giữ câu cũ.
- `KetQua`: có `scaled` thì dưới dòng tổng thêm "Điểm thô 15/15 · quy đổi 25/25" và dòng "Kết quả luyện tập, không phải điểm thi chính thức."; chữ Đạt / Chưa đạt và "mức đạt" chỉ hiện khi `passed` khác `null` (đề có `scoring` thì ghi "đạt từ x/m" thay cho phần trăm).
- `CacLuot` và `dongPhuDeLuyen`, nhánh `l` của `DanhSachDe`: `passed` null thì không ghi kết luận (khoá chữ mới `luotKhongKq`), `dat` chỉ khi `passed === true`.
- Chữ mới thêm cuối nhóm `deLuyen` (dòng 1138), cả `vi.ts` và `en.ts`.

**5.2 Thang mức ở bài viết.** `lib/viet.ts`: `rubric.thresholds?`. `BaiViet.tsx` `KetQua`: có thang thì thêm dòng "Theo thang của kỳ thi: B1 (15–20 điểm)" (mức có `min ≤ điểm ≤ max`; không khớp mức nào thì không hiện). Chữ mới cuối nhóm `baiViet` (dòng 255).

**5.3 Tự chấm bộ đề nói.** `TuChamNoi.tsx`: thành phần `TuChamNhom` nhận `ma`, `part`, `criteria`, `rating`, `score`, `onLuu(self)`: mỗi tiêu chí một `label` và `select` ("Chọn mức", rồi "A · 8 điểm", "B · 6 điểm"…; tên tiêu chí `lang="de"`), nút "Lưu tự chấm" tắt tới khi chọn đủ, lưu xong hiện "Phần này: 10/12 điểm", lỗi hiện `role="alert"` và giữ lựa chọn. `BoDeNoiChiTiet.tsx`: trong mỗi phần, sau bài mẫu, một `details` "Tự chấm phần này" (chỉ khi bộ có `rubric` và phần có nhóm); lưu xong thì ô "Đã luyện phần này" tự đánh dấu; bỏ dấu thì xoá lựa chọn tự chấm trên màn. Trước mục đề nói dài thêm `section` "Kết quả tự chấm": lời hướng dẫn mức (`guide`, `lang="en"`), nhóm "Cả bài" (nếu có), "Đã chấm 2/4 nhóm" hoặc khi đủ "Điểm thô 37,5/50 · quy đổi 75/100", luật đạt của kỳ thi (`pass_rule`, `lang="en"`), dòng "Tự chấm để luyện tập, không phải điểm thi chính thức." `BoDeNoi.tsx`: bộ có `score` hiện "tự chấm 75/100" thay cho "đã luyện x/n". Chữ mới thêm cuối nhóm `boDeNoi` (dòng 1898).

Test Vitest có: đề cũ không đổi; đề A1 không có kết luận; đề B1 đạt và chưa đạt; dòng lượt không kết luận; thang mức khớp và không khớp; chọn thiếu thì nút tắt; lưu đúng thân gửi; lỗi 422 và lỗi mạng; nhóm chung; đủ nhóm thì hiện quy đổi; bộ không có bảng thì không có mục tự chấm.

## 6. Quản trị, tài khoản, test trình duyệt (bước 8)

- `DeLuyenResource`: cấp tới C2 (`QuyenNoiDung::CAP`); ô `code`, `certificate` chỉ xem (hiện khi có); cột "Chứng chỉ" ẩn được; ô "Mức đạt (%)" có dòng nhắc "đề nhập theo chứng chỉ dùng thang điểm riêng". Test: sửa tên một đề nhập giữ nguyên `code`, `certificate`, `scoring`.
- Tài khoản thử 43: `SO_TAI_KHOAN_HOC = 43`, `TAI_KHOAN_DE_CHUNG_CHI = [43]`: AI dùng được và Premium như tài khoản 42 (dòng 231 đến 240), mỗi lần chạy xoá `exam_attempts`, `exam_part_results`, `writing_submissions`, `user_speaking_progress` của tài khoản. `NguoiHocThuSeederTest`: 86 → 88. `web-checks.sh` không phải sửa (hai lệnh nhập mẫu đã có).
- `tests/e2e/de-luyen-chung-chi.spec.ts` (hai cỡ màn hình, WCAG hai nền, không tràn ngang, không lỗi console):
  1. Đề luyện → đề "… · Schreiben 01" cấp A1 → Bắt đầu làm → phần biểu mẫu: Peter, Lang, 5.3.1990, 030 12345, Bonn → quay lại đề → phần viết: một đoạn có "deshalb" → nộp → quay lại → Nộp đề → thấy "Điểm thô 15/15 · quy đổi 25/25", dòng luyện tập, **không** có chữ "Đạt" hay "Chưa đạt".
  2. Bộ đề nói "Arbeit": tự chấm đủ ba phần và nhóm cả bài theo các bậc ở mục 4.3 → "quy đổi 75/100"; danh sách bộ đề hiện "tự chấm 75/100".
- Danh sách Đề luyện của máy thử có thêm hai đề: `tests/e2e/g5-tuan8.spec.ts` chọn theo tên nên không đổi; vẫn `grep -n "toHaveCount" tests/e2e/*.ts` gần `/app/de-luyen` cho chắc.

## 7. Đếm trên dữ liệu thật (bước 9)

File đã nằm sẵn ở `/mnt/user-data/uploads/DU LIEU WEB/` (`Schreiben_viết/data/Lernweb_Schreiben_A1-C2_v4.json`, `Sprechen_nói/server/speaking_exam_rubrics.json`, `Sprechen_nói/public/data/speaking_exams.json`); không có thì bỏ bước này và ghi lại. Script PHP trần ở `/tmp` (không commit) `require` `ChuyenDeViet.php`, `ChuyenDuLieuNoi.php`, `QuyDoiDiem.php`, `TuChamNoi.php`, **chỉ in số**. Phải ra đúng mục 1.3. Thêm hai phép kiểm: mỗi đề luyện, điểm thô tối đa quy đổi ra đúng `scaled_max`; mỗi bảng thi nói, chọn mức cao nhất ở mọi tiêu chí thì quy đổi ra đúng `scaled_max`.

## 8. Kiểm chung và tài liệu (bước 9)

- `php -l`, `tsc`, `eslint`, Vitest trên file đã sửa. CI php, web xanh (test chập chờn cũ như `DeLuyen.test.tsx`, `tuan8.spec.ts` thì chạy lại job).
- `docs/huong-dan-lam-viec.md`: đoạn "Có thêm từ Đức–Anh đợt 8" sau đoạn đợt 6. `docs/lo-trinh-de-en.md` dòng đợt 8: phần Viết và Nói xong trên nhánh; còn bài thi thử `appendix/03_*.md` (sau đợt 7) và thư mục "Luyện thi". `CLAUDE.md`: đợt 8 xong; kế tiếp theo lộ trình.
- `docs/viec-cua-nguoi-dung.md`: việc 59 thêm "chạy lại gói `viet` sẽ có thêm 90 đề luyện"; việc 60 thành bảy file; việc 61 (sau khi các đợt lên `main`): mở một đề luyện Viết mỗi cấp A1 và B1, thử tự chấm một bộ đề nói.
- `docs/phoi-hop.md`: dòng của mình giữ thêm `app/Support/De/**`, `app/Models/ExamSet.php`, `app/Filament/Resources/DeLuyens/**`, `screens/de/**`, `lib/deLuyen.ts`.
- Đánh dấu ✅ các bước trong bảng việc.

## 9. Báo người dùng (ngắn, tiếng Việt)

Đợt 8 xong trên nhánh, CI xanh, **chưa lên `main`**. Kể: hai thứ người học thấy; số đếm trên dữ liệu thật có khớp không; chỗ làm khác file này. Nhắc: điểm quy đổi là ước lượng luyện tập; A1, A2 không có kết luận đạt cho riêng phần Viết; điểm Nói là tự chấm; bài thi thử đầy đủ (Nghe, Đọc) và thư mục "Luyện thi" chưa làm; đợt 7 vẫn chờ người dùng chọn giọng (`docs/viec-nghe-thu-giong.md`).

## Ghi chú khi làm

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Mục 4.2: bảng điểm thi nói ghi bằng một `ghiBang('rubrics', …)` **riêng** (mục đếm `bang_thi_noi`), không gộp với bảng nói dài, để số `bang_tieu_chi` của đợt 6 giữ nguyên là 2 và báo cáo của hai loại bảng tách bạch.
- Điểm phần ở tự chấm được làm tròn 1 chữ số thập phân theo từng nhóm (`TuChamNoi::tinh`), tổng quy đổi tính từ tổng thô (không làm tròn từng phần trước khi quy đổi).
- Dòng tiêu chí có lưới `null` được dựng lưới năm mức chia đều (tối đa, ¾, ½, ¼, 0).
- Đề viết: dòng thang mức chỉ hiện khi điểm rơi vào một khoảng của `rules.thresholds`; điểm ngoài mọi khoảng thì không hiện.
- Mục 7 (đếm dữ liệu thật): làm ở bước 5 (sau khi xong lớp thuần), khớp đủ mục 1.3, 0 lỗi, 0 cảnh báo; quy đổi tối đa đúng `scaled_max` cho cả 90 đề và 6 bảng.
