# Đức–Anh đợt 7a: bài nghe từ hội thoại và lời thoại của khoá học (mọi thứ trừ việc tạo âm thanh)

Viết 18/12/2026 cho Opus. Lộ trình: `docs/lo-trinh-de-en.md` (đợt 7). Nhánh `work/du-lieu-de-en`, làm tiếp trên đợt 8. **Không đưa lên `main`** (người dùng 18/12: code xong hết các đợt rồi mới đưa lên).

**Vì sao tách 7a:** người dùng chưa chọn giọng (quyết định 8 của lộ trình), nên **đợt này không tạo một giây âm thanh thật nào và không gọi Piper, Azure hay Gemini**. Đợt này làm hết phần không phụ thuộc giọng: tách lời thoại thành từng câu có người nói, dựng 288 bài nghe (nháp, chưa có file), nối với khoá học, hai lệnh "hỏi phần thiếu" và "ghi file đã tạo", chỗ phát trong app. Sau khi người dùng chọn giọng, đợt 7b chỉ còn viết script đọc và chạy workflow.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và file ở cột "Đọc làm mẫu" (đọc đúng khoảng dòng ghi kèm). Không đọc lại lộ trình, không dò lại dữ liệu: số liệu ở mục 1.3 đã đo trên dữ liệu thật ngày 18/12.
2. Gói `nghe` **đọc từ database** (thân khối `dialog`, `script` mà gói `khoa-hoc` đã nhập), không đọc lại `raw_v7/`. Không sửa `GoiKhoaHoc.php`, không sửa mẫu `tests/fixtures/lernweb/raw_v7/**` (test đợt 2, 3 đếm đúng số khối).
3. PHP chỉ kiểm bằng CI: gom việc theo bốn lần đẩy ghi trong bảng việc, chạy `php -l` trước mỗi lần đẩy, xem bằng `python3 tools/ci/xem_ci.py --cho` (job web khoảng 25 phút: trong lúc chờ làm bước kế).
4. Bẫy đã gặp ở đợt 5, 6, 8: Pint đòi `use` theo thứ tự chữ cái và dòng trống trước `return` trong closure nhiều dòng; Larastan không nhận `is_int`, `is_array`, `array_values`, `=== null` thừa, và `@var class-string<…>` của `NhapLernweb::GOI` phải kể đủ lớp; `assertJsonPath` so kiểu chặt (số nguyên khác số thực); file dùng chung (`i18n/{vi,en}.ts`, `schema.sql`, `routes/api.php`, seeder) chỉ thêm ở cuối nhóm của mình; không chạy prettier lên file cũ.
5. Không sửa: `design/**`, `resources/css/**`, `HomNay.tsx`, `welcome.blade.php`, `app/Support/NhapNoiDung/XoaNoiDung.php`. Không mở thư mục "Luyện thi". Mẫu test tự viết, không chép câu từ dữ liệu thật (repo công khai); script đếm dữ liệu thật chỉ in số.

### Bảng việc

| # | Việc | Sửa | Đọc làm mẫu | Test |
| --- | --- | --- | --- | --- |
| 0 | ✅ `git fetch -q origin && git rebase origin/main`; sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 7a; file giữ thêm ở mục 8) | `docs/phoi-hop.md` | | |
| 1 | ✅ A: migration, `schema.sql` | `database/migrations/2027_06_01_000001_bai_nghe_khoa_hoc.php` (mới), `database/sql/schema.sql` (bốn bảng, sửa tại chỗ như đợt 8) | `2027_05_25_000001_de_luyen_chung_chi.php` | CI (so schema, `down`) |
| 2 | ✅ B: lớp thuần tách lời thoại. **Đẩy lần 1** | `app/Support/NhapLernweb/ChuyenLoiThoai.php` (mới) | `ChuyenDuLieuNoi::luot` (cách trả `{…, loi}`) | `tests/Unit/ChuyenLoiThoaiLernwebTest.php` |
| 3 | ✅ C: gói `nghe` | `app/Support/NhapLernweb/GoiNghe.php` (mới), `NhapLernweb.php` (dòng 13, 14), `GhiBang.php` (dòng 14: `COT_NGAY` thêm `listening_clips`), `app/Console/Commands/NhapLernweb.php` (dòng 15, 24), `.github/workflows/nhap-lernweb.yml` (dòng 15) | `GoiViet::ghiDeLuyen` (đồng bộ dòng con theo `(cha, sort)`), `GoiNoi::chay` (khung một gói) | `tests/Feature/NhapLernwebNgheTest.php` |
| 4 | ✅ D: hai lệnh âm thanh và script im lặng. **Đẩy lần 2** | `app/Console/Commands/{NgheCanTao,NgheDangKy}.php` (mới), `tools/audio/bai_nghe_im_lang.py` (mới), `.github/scripts/php-checks.sh` (dòng 52) | `AudioCanTao.php`, `AudioDangKy.php` | `tests/Feature/NgheAmThanhLenhTest.php`, `tools/audio/test_bai_nghe.py` |
| 5 | ✅ E: API | `app/Support/Nghe/BaiNghe.php` (32, 154), `app/Support/LuyenTap/BaiTap.php` (266 đến 271, 334), `app/Support/KhoaHocChuong.php` (144 đến 170) | | thêm vào `NgheApiTest.php`, `KhoaHocApiTest.php`, test API bài tập đang kiểm `set.script` (`grep -rn "set_script\|'script'" tests/Feature`) |
| 6 | ✅ F: app. **Đẩy lần 3** | `lib/{nghe,baiTap,khoaHoc}.ts`, `screens/luyenTap/{LamBai,ChayBai}.tsx` (112; 59, 377 đến 381), `screens/khoaHoc/PhanKhoaHoc.tsx` (139 đến 146), `screens/nghe/LoiThoai.tsx` (204, 256), `i18n/{vi,en}.ts` | | thêm vào `luyenTap/CauMo.test.tsx`, `nghe/LoiThoai.test.tsx`, `khoaHoc/KhoaHoc.test.tsx` |
| 7 | ✅ G: quản trị, tài khoản thử 44, test trình duyệt | `app/Filament/Resources/BaiNghes/BaiNgheResource.php`, `database/seeders/NguoiHocThuSeeder.php` (47, sau 127, 244), `tests/Feature/NguoiHocThuSeederTest.php` (35 đến 37: 88 → 90), `.github/scripts/web-checks.sh` (dòng 26), `tests/e2e/nghe-khoa-hoc.spec.ts` (mới) | `tests/e2e/khoa-hoc.spec.ts` (80 dòng) | `BaiNgheQuanTriTest.php` |
| 8 | ✅ Đếm trên dữ liệu thật (mục 7), tài liệu (mục 8). **Đẩy lần 4**, báo người dùng (mục 9) | | | |

**Không làm đợt này:** tạo âm thanh thật và workflow tạo âm thanh (đợt 7b, sau quyết định 8); chọn giọng cho 161 tên người nói; âm thanh cho 7.000 câu đọc theo (7b); thêm `type`, `items` vào `listening_questions` (488 câu hỏi nghe của khoá học đã nằm trong bộ bài tập từ đợt 2, không chép sang bảng thứ hai); bài thi thử trong `appendix` (đợt 8b); đổi cách chấm chép chính tả; phát bằng giọng của trình duyệt cho bài nghe chưa có file (bài chưa có file thì giữ nháp).

## 1. Quyết định và số liệu

### 1.1 Quyết định

1. Mỗi khối `dialog` (216) và `script` (72) của khoá học thành **một dòng `listening_clips`** thư viện (`owner_user_id` null, `kind = file`, `lang = de`), khoá nhập `code` = mã khối (`K01.S01.B02`). Khối `listening` (câu hỏi) không thành bài nghe: bộ bài tập của nó trỏ tới bài nghe của khối `script` đi kèm.
2. **Bài nghe mới luôn là nháp** (`status = draft`, `audio_path` null), kể cả khi nguồn cho xuất bản: bài không có file thì người học không làm được gì. Lệnh `app:nghe-dang-ky` mới là chỗ xuất bản (khi file đã lên). Cờ `--ban-nhap` của gói vì thế không đổi gì; vẫn nhận.
3. Câu của bài nghe có thêm **người nói** và **bản dịch tiếng Anh** (hội thoại có cột English; lời thoại Hörtext không có).
4. Lượt lời dài hơn 400 ký tự (cột `text` là VARCHAR(400)) được tách ở cuối câu; chỉ 12 lượt trên dữ liệu thật.
5. Chữ không đọc lên thì không vào câu: lời dẫn sân khấu dạng `*(nach zehn Minuten)*` bỏ hẳn; dấu `*` còn lại bỏ, giữ chữ.
6. Hợp đồng âm thanh, không phụ thuộc nhà cung cấp giọng: máy chủ in **mỗi bài một dòng JSON** (mã, các câu kèm người nói); bên tạo trả **mỗi bài một file** và một dòng manifest có mốc từng câu. `tools/audio/bai_nghe_im_lang.py` là bản tham chiếu của hợp đồng (tạo file WAV im lặng), dùng cho CI; đợt 7b thay phần im lặng bằng giọng thật.
7. Lời thoại đổi sau khi bài đã có file: gói `nghe` **không sửa câu** của bài đó, ghi cảnh báo (âm thanh và mốc sẽ lệch). Muốn đổi thì gỡ file ở Quản trị rồi nhập lại.

### 1.2 Hình dạng thân khối (đã đo, đủ mọi trường hợp)

- Khối `dialog`: vài dòng chữ thường hoặc nghiêng (bối cảnh, tiếng Anh; **bỏ qua**), rồi một bảng markdown tiêu đề `| Wer | Deutsch | English |`.
- Khối `script`: một bảng `| Wer | Deutsch |` (71 khối) hoặc `| Text | Deutsch |` (2 bảng, cột đầu dạng `1 · Anrufbeantworter`); một khối có hai bảng, trước mỗi bảng một dòng đậm (`**Hörtext 1 — …:**`, bỏ qua).
- Ô người nói có thể có đậm và dấu ` · ` (`**Gespräch 1** · Kellner`, `**Ansage 2**`, `Ausschnitt 1 · Moderatorin`). Không có ô người nói rỗng, không có ô tiếng Đức rỗng, không có dấu `|` trong ô.
- Ô tiếng Đức có thể có `*nghiêng*`, `*(lời dẫn)*`, ngoặc kép „…“, `…`, số, ` – `.

### 1.3 Số phải ra trên dữ liệu thật (sau khi gói `khoa-hoc` đã nhập)

288 bài nghe (216 `dialog`, 72 `script`); 3.317 lượt lời (2.666 + 651); 12 lượt bị tách; **3.329 câu**; bài nhiều câu nhất 21, ít nhất 1; 0 câu dài quá 400; 161 tên người nói khác nhau (sau khi bỏ dấu `*`); 72 bộ bài tập nối được bài nghe; 288 khối nối được bài nghe; bản dịch dài nhất 364 ký tự. Tổng chữ tiếng Đức sau làm sạch khoảng 340.000 ký tự (hội thoại 252.000, lời thoại 88.000): ghi số này vào báo cáo cho người dùng, đợt 7b cần để ước lượng chi phí và dung lượng.

## 2. Database (bước 1)

Một migration; `schema.sql` sửa đúng thứ tự cột và chú thích; số bảng vẫn 124; `down` gỡ hết.

- `listening_clips`: `code` VARCHAR(24) ascii_bin NULL sau `lang` (chú thích "mã nhập: mã khối khoá học"), `UNIQUE KEY uq_lclips_code (code)`; `voice` VARCHAR(80) ascii NULL sau `audio_bytes` (chú thích "giọng đã tạo file").
- `listening_segments`: `speaker` VARCHAR(60) NULL và `translation` VARCHAR(400) NULL, sau `text`.
- `exercise_sets`: `clip_id` BIGINT UNSIGNED NULL sau `script` (chú thích "bài nghe của bộ"), `KEY ix_exsets_clip (clip_id)`.
- `course_blocks`: `clip_id` BIGINT UNSIGNED NULL sau `topic_id`, `KEY ix_cblocks_clip (clip_id)`.

Model nào có `@property` cho các bảng này thì thêm (Larastan).

## 3. Tách lời thoại (bước 2): `ChuyenLoiThoai`, lớp thuần

- `luot(?string $md): array{luot: list<array{speaker: string, de: string, en: ?string}>, loi: list<string>}`. Duyệt từng dòng: dòng không bắt đầu bằng `|` thì bỏ và đóng bảng đang mở; dòng `|` đầu tiên của một bảng là tiêu đề (bỏ); dòng chỉ gồm `-`, `:`, khoảng trắng, `|` là dòng kẻ (bỏ); còn lại là một lượt: cắt hai đầu `|`, tách theo `|`, ô 0 người nói, ô 1 tiếng Đức, ô 2 (nếu có) tiếng Anh. Làm sạch: người nói bỏ mọi `*`, gộp khoảng trắng, cắt 60 ký tự; tiếng Đức bỏ `/\*\([^)]*\)\*\s*/u`, rồi bỏ mọi `*`, gộp khoảng trắng; tiếng Anh bỏ `*`, rỗng thì `null`, cắt 400. Tiếng Đức rỗng sau làm sạch: bỏ lượt, không phải lỗi. Lỗi: thân rỗng hoặc không ra lượt nào; dòng bảng không đủ hai ô.
- `cau(array $luot): list<array{speaker: string, text: string, translation: ?string}>`. Lượt ≤ 400 ký tự (`mb_strlen`) giữ nguyên. Dài hơn: tách ở `/(?<=[.!?…])\s+/u`, gom các câu liền nhau sao cho mỗi mảnh ≤ 400; một câu đơn vẫn dài quá 400 thì cắt ở khoảng trắng cuối cùng trước ký tự 400. Bản dịch chỉ gắn vào mảnh đầu.
- `soTach(array $luot): int`: số lượt bị tách (cho báo cáo).

Test đơn vị, chuỗi tự viết, đủ: bảng ba cột có dòng bối cảnh phía trên; bảng hai cột `Wer`, `Text`; hai bảng trong một thân có dòng đậm xen giữa; người nói `**Gespräch 1** · Kellner` → `Gespräch 1 · Kellner`; `*(lời dẫn)* Chữ` → `Chữ`; `mit *ai*` → `mit ai`; lượt chỉ có lời dẫn bị bỏ; lượt 900 ký tự gồm nhiều câu → các mảnh ≤ 400, nối lại bằng dấu cách ra đúng chữ gốc, bản dịch ở mảnh đầu; một câu 500 ký tự không có dấu chấm; thân `null`, thân không có bảng, dòng bảng một ô (lỗi).

## 4. Gói `nghe` (bước 3): `GoiNghe`

Đăng ký trong `NhapLernweb::GOI` (`'nghe' => GoiNghe::class`, sửa `@var`), chữ ký lệnh và danh sách `goi` của workflow. Đối số thư mục vẫn phải truyền nhưng gói **không đọc** (ghi rõ trong docblock và mô tả lệnh).

1. **Đọc**: `course_blocks` chưa xoá, `kind IN (dialog, script)`, nối `course_chapters` (`code`, `level`, `title_de`, thứ tự) và `course_sections` (`lesson_code`, `title_de`); xếp theo chương, phần, `sort`. Không có khối nào: `RuntimeException` "Chưa có khối hội thoại nào: chạy gói khoa-hoc trước." (mã 2). Khối `ChuyenLoiThoai::luot` báo lỗi: ghi lỗi kèm mã khối, bỏ khối đó.
2. **Dòng bài nghe**: `code` = mã khối; `title` = `"<lesson_code> · <tên phần> · Dialog"` với khối `dialog`, `"<mã chương> · <tên chương> · Hörtext"` với khối `script`, cắt 120 ký tự (xem một dòng `course_sections` thật trong test đợt 2 để biết `title_de` đã bỏ tiền tố `K01A · ` chưa; chưa thì đừng lặp); `level` của chương; `access_tier` 2; `kind` `file`; `lang` `de`; `sort` = số chương × 100 + thứ tự khối trong chương; `source_id` của nguồn `lernweb-kurs` (`NguonMacDinh::bao`, như gói `khoa-hoc`).
3. **Đếm** (chạy thử cũng in): `bai_nghe`, `bai_nghe dialog`, `bai_nghe script`, `luot_loi`, `luot_tach`, `cau_nghe`, `nguoi_noi` (số tên khác nhau), `bo_noi_bai_nghe`, `khoi_noi_bai_nghe`. Thêm tên tiếng Việt cho các mục có tạo, sửa (`bai_nghe`, `cau_nghe`) vào `TEN` của lệnh.
4. **Ghi** (trong transaction, theo lô chương để không giữ khoá lâu):
   - `ghiBang('listening_clips', ['code'], …, [], 'bai_nghe', false, true)`: `$xuatBan` **luôn false** (quyết định 2); bài đang xuất bản giữ xuất bản. `$hang` **không** chứa `audio_path`, `audio_bytes`, `voice`, `timed`, `segment_count` (để chạy lại không xoá file đã ghi).
   - Câu: bài **chưa có file** thì đồng bộ `listening_segments` theo `(clip_id, sort)` (thêm, sửa `text`, `speaker`, `translation`; xoá `sort` thừa cùng dòng `listening_progress` của chúng), cập nhật `segment_count`, `timed = 0`. Bài **đã có file**: so chữ; khác thì không sửa, thêm cảnh báo "`<mã>`: lời thoại đổi sau khi đã có âm thanh, giữ nguyên" (quyết định 7); giống thì thôi.
   - Nối: `course_blocks.clip_id` cho chính khối `dialog`, `script`. Với mỗi khối `listening` có `exercise_set_id`: lấy mã khối lời thoại ở `meta.script` (không có thì khối `script` cùng phần), đặt `exercise_sets.clip_id`. Chỉ cập nhật dòng có giá trị khác.
   - Một dòng nhật ký `noi_dung.nhap_lernweb` (gói `nghe`) như các gói khác.
5. Chạy lại: 0 tạo, 0 sửa.

Test `NhapLernwebNgheTest` (dùng `nhapGoiLw(goi: 'khoa-hoc')` rồi `nhapGoiLw(goi: 'nghe')`; mẫu K01 có sẵn một `dialog` một lượt và một `script` một lượt nối với khối `listening`): chưa nhập khoá học → mã 2; chạy thử không ghi; `--ghi` ra 2 bài nháp đúng tên, cấp, nguồn, câu có người nói và bản dịch, bộ `listening` và hai khối có `clip_id`; chạy lại 0 thay đổi; sửa `course_blocks.body` trong test (thêm lượt, lượt 900 ký tự, lời dẫn) rồi nhập lại → câu được đồng bộ, `sort` thừa bị xoá; bài đã có `audio_path` mà thân đổi → câu giữ nguyên, có cảnh báo, mã thoát 0; khối thân hỏng → lỗi, mã 1, khối khác vẫn ghi; `--ghi` không làm bài nào thành `published`.

## 5. Hai lệnh âm thanh và script im lặng (bước 4)

- `app:nghe-can-tao {--tat-ca} {--gioi-han=0}`: in ra stdout **mỗi bài một dòng JSON** (dùng `OutputInterface::OUTPUT_RAW` như `AudioCanTao`): `{"code", "level", "segments": [{"sort", "speaker", "text"}]}` cho bài thư viện có `code`, chưa xoá, có ít nhất một câu, và `audio_path` null (`--tat-ca`: cả bài đã có file). Số liệu in ra stderr.
- `app:nghe-dang-ky {manifest} {--ban-nhap}`: mỗi dòng `{"code", "path", "bytes", "duration_ms", "voice", "segments": [{"sort", "start_ms", "end_ms"}]}`. Kiểm từng dòng, sai thì bỏ dòng đó, báo, cuối cùng trả mã lỗi (dòng đúng vẫn ghi): JSON hỏng; không có bài `code`; `path` không khớp `#^lernweb/[A-Za-z0-9._-]+\.(mp3|m4a|ogg|wav)$#`; file không có trên ổ `BaiNghe::O`; kích thước thật khác `bytes` hoặc quá `BaiNghe::FILE_TOI_DA_KB`; `voice` rỗng hoặc dài quá 80; tập `sort` khác tập `sort` của bài; mốc không phải số nguyên ≥ 0, `start_ms ≥ end_ms`, mốc lùi, `end_ms > duration_ms`. Dòng đúng (một transaction mỗi bài): ghi mốc từng câu, `audio_path`, `audio_bytes`, `voice`, `timed = 1`; **xuất bản** (`status = published`, `published_at` nếu trống) khi không có `--ban-nhap` và `NguonMacDinh::duocXuatBan` với quyền dùng của nguồn bài; nguồn không cho thì giữ nháp và báo. Chạy lại cùng manifest: không đổi gì.
- `tools/audio/bai_nghe_im_lang.py <thư mục ổ nghe> <manifest ra>` (chỉ thư viện chuẩn, module `wave`): đọc các dòng của `nghe-can-tao` từ stdin; mỗi bài ghi `<thư mục>/lernweb/<code>.wav` (8 kHz, 8 bit, một kênh, mẫu `0x80`), mỗi câu 1,0 giây, nghỉ 0,6 giây giữa hai câu; in một dòng manifest đúng hợp đồng (`voice` = `im-lang`); tự tạo thư mục `lernweb/` nếu chưa có. `code` không khớp `^[A-Za-z0-9._-]+$` thì dừng, mã lỗi (không ghi ra ngoài thư mục). Test `tools/audio/test_bai_nghe.py` (thêm vào dòng 52 của `php-checks.sh`): hai bài → hai file đúng độ dài, mốc liền nhau và cách 600 ms, `bytes` đúng; mã bài xấu; stdin rỗng.

Test `NgheAmThanhLenhTest`: `can-tao` in đúng bài thiếu file, không in bài riêng của người học, bài không có `code`, bài đã có file (trừ `--tat-ca`); `dang-ky` với file WAV tự dựng trong test (cách dựng: `NoiDungThuSeeder::baiNgheMau`, dòng 218 đến 222) → bài thành `published`, `timed`, có mốc, `GET /nghe/{id}` trả `audio_url`; từng ca lỗi ở trên; `--ban-nhap`; nguồn `forbidden` giữ nháp; chạy lại không đổi.

## 6. API và app (bước 5, 6)

**Máy chủ.**

- `BaiNghe::THU_VIEN_TOI_DA` 200 → 500 (thư viện sẽ có khoảng 290 bài; màn Nghe đã có lọc theo cấp).
- `BaiNghe::cacCau`: thêm `speaker`, `translation` **chỉ khi khác null** (test cũ so nguyên mảng không đổi).
- `BaiTap` (`COT_CAU` thêm `exercise_sets.clip_id as set_clip_id`): `set` thêm `audio` = `{clip_id, url}` khi bài nghe của bộ còn xem được (`BaiNghe::thuVien()`) và có `audio_path`; không thì không có khoá `audio`. Một truy vấn cho mọi `clip_id` khác nhau của lô câu, không truy vấn theo từng câu. Sửa cả hai chỗ dựng `set` nếu có hai (`grep -n "set_script" app/Support/LuyenTap/BaiTap.php`).
- `KhoaHocChuong::phan`: thêm `clip_id` vào cột lấy; khối có bài nghe xem được và có file thì thêm `clip` = `{id, audio_url}`; một truy vấn cho cả phần.

**App** (chỉ một giao diện; dùng lớp và token sẵn có).

- `lib/nghe.ts` `CauNghe` thêm `speaker?`, `translation?`; `lib/baiTap.ts` dòng 114 `set.audio?`; `lib/khoaHoc.ts` `KhoiKhoaHoc.clip?`.
- `ChayBai.tsx`: bộ có `audio` thì hiện `<audio controls preload="none">` có nhãn (`aria-label`) ngay trên `<details>` lời thoại (dòng 377). Âm thanh **không được dừng khi sang câu kế**: xem component này có bị dựng lại theo từng câu không (`key` ở chỗ gọi); có thì đưa trình phát lên component cha, chỉ dựng lại khi đổi bộ; dòng "Chưa có âm thanh cho bài nghe này" chỉ còn khi không có `audio`; `<details>` lời thoại giữ như cũ (đóng sẵn).
- `PhanKhoaHoc.tsx`: khối có `clip` thì dưới tiêu đề có `<audio controls preload="none">` và một `NutLink` "Luyện chép chính tả bài này" tới `/nghe/<id>`. Khối `script` vẫn nằm trong `<details>`, trình phát đặt **ngoài** `<details>`.
- `LoiThoai.tsx` (hai chỗ vẽ câu, dòng 204 và 256): có `speaker` thì hiện trước câu, chữ đậm, kèm dấu hai chấm; có `translation` thì một dòng nhỏ `lang="en"` dưới câu. Không đổi màn chép chính tả.
- i18n ở cuối nhóm `lamBai`, `khoaHoc`, `nghe` (vi và en).
- Test Vitest: bộ có và không có `audio` (trình phát, dòng "chưa có âm thanh", sang câu kế vẫn là cùng một phần tử `<audio>`); khối có `clip`; lời thoại có người nói và bản dịch, bài cũ không có thì không đổi.

## 7. Quản trị, tài khoản, test trình duyệt, đếm thật (bước 7, 8)

- `BaiNgheResource`: ô `code`, `voice` chỉ xem, hiện khi có; cột "Mã nhập" ẩn được. Test: sửa tên một bài nhập giữ nguyên `code`.
- Tài khoản thử 44: `SO_TAI_KHOAN_HOC = 44`, `TAI_KHOAN_NGHE_KHOA_HOC = [44]` (Premium; xoá `listening_progress`, `user_block_progress`, `exercise_runs` mỗi lần chạy). `NguoiHocThuSeederTest` 88 → 90.
- `web-checks.sh` dòng 26, thêm vào cuối chuỗi lệnh: `php artisan app:nhap-lernweb nghe tests/fixtures/lernweb --ghi -n --no-ansi && php artisan app:nghe-can-tao -n --no-ansi | python3 tools/audio/bai_nghe_im_lang.py public/audio/nghe /tmp/nghe-manifest.jsonl && php artisan app:nghe-dang-ky /tmp/nghe-manifest.jsonl -n --no-ansi`. Thư viện Nghe của máy thử có thêm hai bài: `grep -n "toHaveCount" tests/e2e/*.ts` gần `/app/nghe` và sửa số nếu có.
- `tests/e2e/nghe-khoa-hoc.spec.ts` (hai cỡ màn hình, WCAG hai nền, không tràn ngang, không lỗi console): mở chương K01 của khoá học, phần có khối Dialog → thấy trình phát và nút "Luyện chép chính tả bài này"; bấm nút → màn bài nghe đúng tên; mở lời thoại → thấy tên người nói và dòng tiếng Anh; quay lại khoá học, vào bộ câu hỏi Hören → thấy trình phát, không còn dòng "Chưa có âm thanh".
- Đếm thật: file ở `/mnt/user-data/uploads/DU LIEU WEB/lo trinh hoc/raw_v7/chapters/`; không có thì bỏ bước và ghi lại. Script PHP trần ở `/tmp` (không commit) `require` `ChuyenLoiThoai.php`, ghép `lines` của khối tiêu đề bắt đầu bằng `Dialog` hoặc `Hörtext` bằng xuống dòng, **chỉ in số**. Phải ra đúng mục 1.3; lệch thì ghi vào "Ghi chú khi làm" kèm lý do, không sửa số cho khớp.

## 8. Tài liệu (bước 8)

- `docs/nhap-noi-dung.md`: đoạn "Gói `nghe`" sau gói `noi` (chạy sau `khoa-hoc`; số ở mục 1.3; bài ở dạng nháp tới khi có âm thanh; hai lệnh âm thanh).
- `docs/huong-dan-lam-viec.md`: đoạn "Có thêm từ Đức–Anh đợt 7a" sau đoạn đợt 8.
- `docs/lo-trinh-de-en.md` dòng đợt 7; `CLAUDE.md`; `docs/viec-cua-nguoi-dung.md`: việc 62 (sau khi lên web: chạy `nhap-lernweb` gói `nghe`, `chay-thu` rồi `ghi`; bài chưa hiện cho tới đợt 7b).
- `docs/phoi-hop.md`: dòng của mình giữ thêm `app/Support/Nghe/BaiNghe.php`, `app/Console/Commands/Nghe*.php`, `screens/nghe/LoiThoai.tsx`, `lib/nghe.ts`, `app/Filament/Resources/BaiNghes/**`, `tools/audio/bai_nghe_im_lang.py`; mục "Yêu cầu": báo phiên Xoá nội dung rằng file bài nghe nhập nằm ở `audio/nghe/lernweb/` và `exercise_sets`, `course_blocks` có thêm `clip_id`.
- Đánh dấu ✅ các bước; ghi chỗ làm khác vào cuối file này.

## 9. Báo người dùng (ngắn, tiếng Việt)

Đợt 7a xong trên nhánh, CI xanh, chưa lên `main`. Kể: 288 bài nghe đã sẵn khung nhưng **còn nháp vì chưa có âm thanh**; số đếm thật có khớp không; tổng số ký tự cần đọc (để chọn nhà cung cấp giọng); chỗ làm khác file này. Nhắc: việc còn chặn là nghe thử và chọn giọng (`docs/viec-nghe-thu-giong.md`, chưa chạy); sau đó là đợt 7b.

## Ghi chú khi làm

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Mục 1.3 đếm lại trên dữ liệu thật bằng chính `ChuyenLoiThoai` (script ở `/tmp`, chỉ in số): khớp đủ, 0 lỗi: 288 bài (216 + 72), 3.317 lượt, 12 lượt tách, 3.329 câu, ít nhất 1 nhiều nhất 21 câu một bài, 0 câu quá 400, 161 người nói, bản dịch dài nhất 364, 339.988 ký tự tiếng Đức.
- Mục 4, ý 2: `access_tier` của bài nghe lấy theo chương (không cố định 2), để chương mở cho gói Free thì bài nghe của chương cũng mở.
- Mục 4, ý 4: báo cáo có thêm hai mục ghi `noi_khoi`, `noi_bo` (số khối, bộ được nối hoặc giữ nguyên) để chạy lại thấy 0 thay đổi.
- Mục 6: trình phát của bộ đặt ở `ChayBai` (ngoài `MotCau`), vì `MotCau` có `key` theo từng câu nên đặt bên trong sẽ dựng lại và dừng âm thanh khi sang câu kế.
- Mục 7: quản trị bài nghe đổi ô và bộ lọc cấp từ `NguPhapResource::CAP` (A1 đến B2) sang `NoiDung::CAP` (tới C2), vì bài nhập có cấp C1, C2.
- Giới hạn còn lại: sửa lời thoại của bài nhập ở Quản trị → Bài nghe sẽ ghi lại câu bằng `BaiNghe::ghiLoiThoai` và mất người nói, bản dịch (giữ nguyên lời thoại thì không mất). Chạy lại gói `nghe` (khi bài chưa có file) sẽ điền lại.
