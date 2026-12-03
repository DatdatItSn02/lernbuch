# G3 tuần 6: thẻ từ và tra từ mở rộng (danh sách việc)

Viết 03/12/2026. Nhánh `work/g3-tuan6` (đã có, tách từ `main` ở `616fec1`). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 6: quyết định đã chốt, chỗ sửa đã ghi tên file và dòng, số liệu dữ liệu thật đã đếm sẵn (mục 0), chữ giao diện hai tiếng đã soạn (mục 1.8), kết quả mong đợi của phần gợi ý đã tính sẵn (mục 1.5). Không dò lại, không tra web.

**Xong tuần này thì có gì:**

- **Dạng động từ ngay trên thẻ:** thẻ động từ hiện ba dạng chính `er fährt ab · fuhr ab · ist abgefahren` ở mọi nơi có dòng dạng từ (thẻ học, trang thẻ, tra từ, trang chủ đề, sổ tay), lấy từ bảng động từ.
- **Sắc thái:** thẻ có sắc thái hiện "Trang trọng" hoặc "Thân mật" theo tiếng giao diện, ở trang thẻ, tra từ, trang chủ đề, thẻ học.
- **Lọc theo tiến độ:** Tra từ và trang chủ đề lọc được Chưa học, Đang học, Đã thuộc, Đến hạn; dòng thẻ đã học có hình mức thuộc.
- **Gợi ý khi gõ sai:** tra không ra kết quả thì hiện "Có phải bạn muốn tìm: …" (tối đa 3 từ).
- Trang Kiểm tra chất lượng thêm một dòng: động từ chưa có dạng.

**Không làm tuần này:** cụm đi kèm, mức ưu tiên của từ, từ đồng nghĩa và trái nghĩa (`card_relations` chưa có dữ liệu); soạn dạng cho động từ còn thiếu (việc nội dung); đoán sắc thái từ loại từ `slang` hay từ chữ ghi chú; gợi ý cho chữ gõ nhiều từ, cho tiếng Việt, Anh, Trung; lọc tiến độ ở Sổ tay, Cấp độ, cây chủ đề; số đếm trên ô lọc của Tra từ; migration; gói PHP hay npm mới; sửa `Fsrs.php`, `fsrs.ts`, `tests/chung/*.json`, `tools/hoc/*`; đọc, ghi hay cầm khoá; chạy `chuyen-fsrs.yml`, `dich-may.yml`, `dien-goi.yml`, `dien-tap.yml`; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- `main` ở `616fec1` (tuần 5, deploy 03/12). FSRS-6 đang bật trên web thật. Vitest 633 test; tài khoản thử của test trình duyệt đang dùng tới số 20.
- **Tuần này không có migration, không có lệnh dữ liệu:** không cần diễn tập.
- Số liệu đếm 03/12 từ nguồn Lernbuch cũ (`seed.db`), web thật gần như vậy:

| Dữ liệu | Số | Ý nghĩa cho tuần này |
| --- | --- | --- |
| Thẻ có `extra.register` | 50, đều ở loại thẻ `pattern`: "Trang trọng" 33, "Thân mật" 17 | chỉ có đúng hai giá trị này |
| Thẻ loại từ `verb` 1.318, `sepverb` 472 | 1.790 | |
| … trong đó có `forms` | 1.016 | chữ không đều: `er backt · hat gebacken`, `nimmt auf · hat aufgenommen · bei sich`, `Rekord` (từ đi kèm) |
| … khớp bảng `verbs` (889 động từ) theo nguyên mẫu, kể cả bỏ "sich " | 1.133 | 201 thẻ trong số này đang không có `forms`: tuần này có dạng |
| … không có `forms` và không khớp `verbs` | 573 | vẫn trống; dòng mới ở Kiểm tra chất lượng đếm số này |
| `verbs.card_id` | chỉ nối tới thẻ loại `vocab` | thẻ loại `sepverb`, `phrase` phải khớp theo nguyên mẫu |

- Đã có sẵn, dùng lại: dòng dạng từ `DongDang`, `coDang` (`components/Article.tsx`, 7 chỗ gọi); bảng chia ở tab Ngữ pháp của trang thẻ (`NoiDungController::dongTu` dòng 195, chỉ tìm theo `card_id`); `extra.register` đang hiện nguyên chữ Việt ở trang thẻ (`TheTu.tsx` dòng 94, 159); `LevelIcon`; `Choice`; `card_progress.box` 0–5 vẫn được ghi ở cả hai lịch ôn; `PhienHoc::denHan` (định nghĩa "đến hạn"); `word_forms` kiểu `lemma` (chữ thường, `utf8mb4_bin`).

## 1. Quyết định đã chốt

### 1.1 File mới, file sửa

| File | Việc |
| --- | --- |
| `app/Support/LuyenTap/DongTu.php` (thêm `cuaThe`), `NoiDungController::dongTu` dòng 195 | sửa (1.2) |
| `app/Support/NoiDung.php` (`tomTat` dòng 192, `cotTomTat` dòng 270, hằng `SAC_THAI`, hàm `sacThai`) | sửa (1.2, 1.3, 1.4) |
| `app/Support/Hoc/TienDoThe.php` | mới (1.4) |
| `NoiDungController::moChuDe` dòng 99, `TraTuController::tim` dòng 22, `app/Support/TraTu.php` (`tim` dòng 23, thêm `goiY`) | sửa (1.4, 1.5) |
| `app/Support/QuanTri/KiemTraChatLuong.php` (sau dòng 45) | sửa (1.6) |
| `resources/js/app/lib/noiDung.ts`, `components/Article.tsx`, `i18n/vi.ts`, `en.ts` | sửa (1.7, 1.8) |
| `screens/TraTu.tsx`, `ChuDe.tsx`, `TheTu.tsx`, `Hoc.tsx` | sửa (1.7) |
| `database/seeders/NoiDungThuSeeder.php` (`themThe` thêm `extra`, `tienDoMau`), `NguoiHocThuSeeder.php` (tài khoản 21), `tests/e2e/tuan6.spec.ts` (mới), `tests/e2e/phien.ts` (chú thích), test ở mục 3 | sửa, mới |
| `docs/huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 6 của G3", bẫy mới), `docs/lo-trinh-g3.md`, `docs/viec-cua-nguoi-dung.md` | sửa |

### 1.2 Dạng động từ (`stems`)

- `DongTu::cuaThe(iterable $the, bool $du = false): array` trả `id thẻ → dòng verbs`. Đầu vào là các dòng thẻ có `id`, `front`, `pos`.
  - Một truy vấn trên `self::cacDongTu()`: `card_id` thuộc các id, **hoặc** `infinitive` thuộc danh sách tên. Tên chỉ lấy từ thẻ có `pos` là `verb` hoặc `sepverb`: `$goc` = mặt trước viết thường, bỏ "sich " ở đầu; hỏi cả `$goc` và `'sich '.$goc`.
  - Chọn cho từng thẻ: dòng có `card_id` bằng id thẻ trước; không có thì dòng có nguyên mẫu (bỏ "sich ") bằng `$goc`. Nhiều dòng thì lấy `id` nhỏ nhất.
  - `$du = false`: chỉ lấy `id, card_id, infinitive, form_er, preterite, perfect` (gói tải 500 thẻ không kéo theo bảng chia). `$du = true`: mọi cột.
- `NoiDung::tomTat` thêm khoá `stems` **chỉ khi** thẻ có dòng verbs và `perfect` khác rỗng: `['er' => form_er hoặc null, 'prat' => preterite hoặc null, 'perf' => perfect]`. Cột `forms` giữ nguyên.
- `NoiDungController::dongTu` gọi `DongTu::cuaThe([$t], true)` thay cho truy vấn riêng: thẻ `sepverb`, `phrase` khớp nguyên mẫu cũng có bảng chia ở tab Ngữ pháp. Kết quả cho thẻ đang có bảng chia không đổi.
- App, `DongDang` (một chỗ sửa, 7 chỗ gọi tự đúng): có `stems` thì hiện `er {er} · {prat} · {perf}` (bỏ phần null), rồi nối tiếp các mảnh của `forms` (tách bằng `' · '`) **không trùng** `er`, `'er '+er`, `prat`, `perf`. Ví dụ: `forms = 'nimmt auf · hat aufgenommen · bei sich'` → `er nimmt auf · nahm auf · hat aufgenommen · bei sich`; `forms = 'Rekord'` → `er schlägt · schlug · hat geschlagen · Rekord`; `forms = 'er backt · hat gebacken'` → `er backt · backte · hat gebacken`. Không có `stems` thì y như cũ. `coDang` trả `true` khi có `stems`. Kiểu tham số thành `Pick<TheTomTat, 'pos' | 'forms' | 'stems'>`.

### 1.3 Sắc thái (`register`)

- `NoiDung::SAC_THAI = ['trang trọng' => 'formal', 'thân mật' => 'informal']`; `NoiDung::sacThai(mixed $extra): ?string` đọc JSON của cột `extra`, lấy `register`, `mb_strtolower(trim())`, tra bảng; không nhận ra thì `null`.
- Thêm `'cards.extra'` vào `cotTomTat()`; `tomTat` đọc `$t->extra ?? null` và thêm khoá `register` (`'formal'` hoặc `'informal'`) **chỉ khi** nhận ra. Không đưa `extra` vào tóm tắt.
- App: thành phần nhỏ `SacThai` trong `Article.tsx`, trả chữ `t('sacThai.formal' | 'sacThai.informal')` hoặc `null`. Hiện ở: dòng phụ của kết quả tra từ, dòng phụ của bảng chủ đề, dòng chủ đề của thẻ học (`Hoc.tsx` dòng 331 đến 335: thêm điều kiện `|| card.register`), trang thẻ.
- Trang thẻ (`TheTu.tsx` dòng 94, 159): có `word.register` thì `t('theTu.sacThai', { ten: <chữ theo tiếng giao diện> })`; không có mà `extra.register` là chuỗi thì hiện nguyên chữ như hiện nay.

### 1.4 Lọc theo tiến độ, hình mức thuộc

`App\Support\Hoc\TienDoThe` (lớp `final`, hàm tĩnh):

- `LOC = ['chua-hoc', 'dang-hoc', 'da-thuoc', 'den-han']`.
- `loc(Builder $q, User $user, ?string $loc): Builder`: `null` thì trả nguyên. Còn lại dùng `whereExists` / `whereNotExists` trên `card_progress as tp` (`tp.card_id = cards.id`, `tp.user_id` = người học), không join (truy vấn gốc có chỗ đã join `p`, `so_tay`):

| Giá trị | Điều kiện |
| --- | --- |
| `chua-hoc` | **không có** dòng nào có `box > 0` hoặc `suspended_at` khác NULL |
| `dang-hoc` | có dòng `box` từ 1 đến 3, không tạm ngưng |
| `da-thuoc` | có dòng `box >= 4`, không tạm ngưng |
| `den-han` | có dòng `box > 0`, `due_at < LapLich::dauNgayMai(now, múi giờ người học)`, không tạm ngưng (như `PhienHoc::denHan`) |

- `muc(User $user, array $ids): array` trả `id thẻ → box` cho thẻ có `box > 0` và không tạm ngưng (một truy vấn).
- `NoiDung::tomTat` thêm khoá `box` **chỉ khi** thẻ có trong `muc()` (thẻ chưa học, thẻ tạm ngưng không có khoá). `theChoPhien`, `DienCau` vẫn tự đặt `box` của mình sau khi trải tóm tắt: không sửa.
- `moChuDe`: thêm luật `'tien_do' => ['sometimes', 'nullable', Rule::in(TienDoThe::LOC)]`, áp `TienDoThe::loc` trong `$loc` (dòng 112). `levels`, `pos`, `progress`, `card_count` vẫn tính trên cả chủ đề.
- `tra-tu`: thêm cùng luật; `TraTu::tim($user, $chu, $toiDa, ?string $tienDo = null)` áp `TienDoThe::loc` lên `$q` trước khi đếm (dòng 46).
- App: `TIEN_DO` và `docTienDo(chu)` (giá trị hợp lệ hoặc `''`) ở `lib/noiDung.ts`; tham số trên đường dẫn của app cũng tên `tien_do`.
  - **Trang chủ đề:** một `Choice` trong thanh lọc (khối `border-y`, dòng 195), `legend = t('tienDoThe.loc')`, 5 lựa chọn: Tất cả và bốn mục, mỗi mục kèm số trong `<span className="font-normal tabular-nums">`. Số lấy từ `dl.progress`, không hỏi thêm máy chủ: Chưa học = `levels[0]`, Đang học = `levels[1]+[2]+[3]`, Đã thuộc = `levels[4]+[5]`, Đến hạn = `due`, Tất cả = `topic.card_count`. Thêm `tien_do` vào đường dẫn hỏi máy chủ (dòng 54), `datLoc` (dòng 61), `filtered` (dòng 106), `clearFilters`, `pageLink` (dòng 113).
  - **Tra từ:** `Choice` có `hideLegend`, đặt dưới dòng trạng thái (sau dòng 132), không kèm số; chỉ hiện khi đã có kết quả và (`tong > 0` hoặc đang lọc). Ba chỗ `setParams` (dòng 40, 86 và chỗ mới) giữ `tien_do` khi còn chữ tra, bỏ khi ô trống. Đang lọc mà `tong === 0`: dòng trạng thái là `traTu.khongCoMuc`, không hiện khối Hỏi AI, không hiện gợi ý.
  - **Hình mức thuộc:** thẻ có `box` thì đặt `<LevelIcon level={the.box} size={16} className="mr-1 inline-block align-[-2px] text-tim" />` đầu dòng phụ của kết quả tra từ và của bảng chủ đề (nhãn có sẵn, vd "Lá: mức Quen"). Không thêm ở chỗ khác.

### 1.5 Gợi ý khi gõ sai

`TraTu::goiY(User $user, string $thuong): array` (danh sách chuỗi, tối đa `GOI_Y_TOI_DA = 3`). `tim()` gọi nó **chỉ khi** `$tong === 0` và không lọc tiến độ, trả thêm khoá `suggestions`. `TraTuController::tim` thêm `meta.suggestions` **chỉ khi** danh sách khác rỗng (có kết quả thì `meta` bằng hệt hiện nay).

1. `$tu` = chữ đã gõ, `NoiDung::catDauCau`, bỏ `der|die|das|sich` ở đầu (biểu thức như `dangTrungKhop` dòng 106). Điều kiện: 3 đến 40 ký tự và khớp `/^[\p{Latin}\-]+$/u` (không khoảng trắng, không số). Không đạt thì `[]`.
2. `$chuan = fn ($c) => mb_strtolower(Str::ascii($c))` (ä → a, ß → ss). `$n = strlen($chuan($tu))`; ngưỡng: `$n <= 3` → 1, `$n <= 8` → 2, còn lại 3.
3. Ứng viên, một truy vấn: `NoiDung::cacThe($user)` join `word_forms as w` (`w.card_id = cards.id`), `w.lang = 'de'`, `w.kind = 'lemma'`, `CHAR_LENGTH(w.form)` trong khoảng độ dài của `$tu` ± ngưỡng, `w.form LIKE '<chữ đầu>%'` (chữ đầu của `$tu`; a, o, u thì thêm ä, ö, ü và ngược lại), `orderBy('cards.id')`, `limit(3000)`, lấy `cards.id, cards.front, cards.article, cards.collection, w.form`.
4. `levenshtein($chuan($tu), $chuan($form))`; giữ dòng có khoảng cách ≤ ngưỡng. Xếp: khoảng cách, loại `vocab` trước, chênh độ dài nhỏ trước, `id`. Chữ hiện là `NoiDung::boMaoTu(front, article)`; bỏ trùng (không kể hoa thường), lấy 3.

Kết quả đã tính trên nội dung mẫu của `NoiDungThuSeeder` (dùng làm ca test):

| Gõ | `suggestions` |
| --- | --- |
| `brotchn` | `['Brötchen']` |
| `zalen` | `['zahlen', 'zählen']` |
| `bakken` | `['backen']` |
| `mehll` | `['Mehl']` |
| `acth` | `['acht']` |
| `teigg` (thẻ nháp), `hefezopff` với người không phải chủ thẻ riêng | không có khoá |
| `xyzabc`, `zwei brotchn`, `xq` | không có khoá |

App (`TraTu.tsx` dòng 137 đến 151): `tong === 0`, không lọc, có `meta.suggestions` thì hiện một dòng `t('traTu.coPhai')` kèm mỗi gợi ý một nút (cao tối thiểu `min-h-11`, chữ `text-tim` có gạch chân khi rê, `lang="de"`); bấm thì `setChu(tu)` và đặt `?q=` ngay. Khối Hỏi AI (khi `coAi`) vẫn hiện bên dưới. Bấm gợi ý không ghi lịch sử tra.

### 1.6 Kiểm tra chất lượng

Thêm mục `dong_tu_thieu_dang`, tên "Động từ chưa có dạng (thẻ không có dạng từ, bảng động từ cũng không có)", đặt sau `the_loai_adj_adv`: thẻ hệ thống đang xuất bản có `pos` là `verb` hoặc `sepverb`, `forms` rỗng, và `DongTu::cuaThe` không trả dòng nào. Lấy các thẻ đó (`id`, `front`, `pos`) rồi lọc bằng PHP theo từng lô 500 thẻ; ghép mục bằng tay như `chuong_trong` (dòng 59): `so` là số đếm, `mau` 10 dòng đầu theo `id` với hàm `$the`.

### 1.7 Kiểu ở app

`TheTomTat` (`lib/noiDung.ts` dòng 8) thêm ba khoá tuỳ chọn, máy chủ chỉ gửi khi áp dụng: `stems?: { er: string | null; prat: string | null; perf: string }`, `register?: 'formal' | 'informal'`, `box?: number`. `TheHoc.box` vẫn bắt buộc. Kết quả tra từ: `meta.suggestions?: string[]`. Dữ liệu giả trong `resources/js/test/*` không cần sửa hàng loạt: test nào cần thì tự thêm khoá.

### 1.8 Chữ giao diện (thêm vào cả `vi.ts` và `en.ts`)

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `sacThai.formal` | Trang trọng | Formal |
| `sacThai.informal` | Thân mật | Informal |
| `tienDoThe.loc` | Lọc theo tiến độ | Filter by progress |
| `tienDoThe.tatCa` | Tất cả | All |
| `tienDoThe.chuaHoc` | Chưa học | Not started |
| `tienDoThe.dangHoc` | Đang học | Learning |
| `tienDoThe.daThuoc` | Đã thuộc | Known |
| `tienDoThe.denHan` | Đến hạn | Due |
| `traTu.coPhai` | Có phải bạn muốn tìm: | Did you mean: |
| `traTu.khongCoMuc` | Không có kết quả ở mục này. | No results under this filter. |

`theTu.sacThai` giữ nguyên ("Sắc thái: {ten}", "Register: {ten}").

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: máy chủ

- [x] **T1. Dạng động từ.** 1.2. `DongTu::cuaThe`, `stems` trong `tomTat`, `dongTu` của trang thẻ dùng chung.
- [x] **T2. Sắc thái.** 1.3. `themThe` của `NoiDungThuSeeder` thêm tham số tên `?array $extra = null`; thẻ "Ich hätte gern zwei Brötchen." có `extra = ['register' => 'Trang trọng']`.
- [x] **T3. `TienDoThe`, `box`, `tien_do`** ở trang chủ đề và tra từ. 1.4.
- [x] **T4. Gợi ý gõ sai.** 1.5.
- [x] **T5. Kiểm tra chất lượng.** 1.6.
- [x] **Đẩy đợt 1.** Test PHP nào so đúng bộ khoá của thẻ `backen` (có `stems`) hay thẻ câu giao tiếp (có `register`) thì thêm khoá mới vào kết quả mong đợi, không đổi cách so.

### Đợt 2: app

- [x] **T6. Kiểu, `Article.tsx` (`DongDang`, `coDang`, `SacThai`), chữ giao diện.** 1.2, 1.3, 1.7, 1.8.
- [x] **T7. Tra từ:** dòng kết quả (dạng, hình mức, sắc thái; điều kiện hiện dạng ở dòng 171 thành `the.stems || (the.forms && the.forms !== '–')`), ô lọc, gợi ý. 1.4, 1.5.
- [x] **T8. Trang chủ đề:** ô lọc có số, dòng bảng (`Dong`, dòng 336). 1.4.
- [x] **T9. Trang thẻ, thẻ học.** 1.3.
- [x] **Đẩy đợt 2.**

### Đợt 3: kiểm

- [x] **T10. Tài khoản 21 và tiến độ mẫu.** `SO_TAI_KHOAN_HOC = 21`; thêm 21 vào `TAI_KHOAN_TUAN_5` (sửa chú thích: dùng cho tuần 5 và tuần 6); `NguoiHocThuSeederTest` 42 → 44. `NoiDungThuSeeder::run()`: có chủ đề rồi thì vẫn chỉ cảnh báo và không tạo nội dung, nhưng **cuối hàm luôn gọi** `tienDoMau()`: tìm chủ đề `banh-mi-tu-vung` (không có thì thôi), với tài khoản `hoc-<cỡ>-21` của từng cỡ màn hình (không có thì bỏ qua) xoá `card_progress` rồi ghi hai dòng: "das Brot" `box 2`, `due_at` = hôm qua, `reps 3`, `last_rating 2`; "das Mehl" `box 5`, `due_at` = 30 ngày nữa, `reps 8`, `last_rating 2`; cả hai có `first_seen_at`, `last_seen_at`. Chạy lại không nhân đôi. (`web-checks.sh` chạy `app:chuyen-fsrs --ghi` sau seeder: mức và hạn giữ nguyên.)
- [x] **T11. Test trình duyệt** `tests/e2e/tuan6.spec.ts`, tài khoản 21 của mỗi cỡ màn hình, chỉ đọc (không chấm thẻ). Mẫu axe sáng và tối: `noi-dung.spec.ts`. (a) `/app/tra-tu?q=brotchn`: có "Có phải bạn muốn tìm:" và nút "Brötchen"; bấm thì thấy "das Brötchen"; axe. (b) Tra `backen`: dòng kết quả có `er backt · backte · hat gebacken`; mở thẻ, đầu trang cũng có. (c) Tra `hätte gern`: dòng có "Trang trọng"; mở thẻ thấy "Sắc thái: Trang trọng". (d) `/app/tra-tu?q=bro`: 3 kết quả; chọn "Đang học" còn đúng "das Brot", có hình "Lá: mức Quen", đường dẫn có `tien_do=dang-hoc`; chọn "Chưa học" thì không còn "das Brot"; axe. (e) `/app/chu-de/banh-mi-tu-vung`: ô lọc ghi Chưa học 3, Đang học 1, Đã thuộc 1, Đến hạn 1; chọn "Đến hạn" bảng còn một dòng "das Brot" và tiêu đề "1/5 từ khớp bộ lọc"; chọn "Đã thuộc" còn "das Mehl"; "Bỏ lọc" về đủ 5 dòng; axe; không tràn ngang ở cỡ điện thoại.
- [x] **T12. Tài liệu.** `huong-dan-lam-viec.md`: bảng "Có thêm từ tuần 6 của G3" và bẫy mới; `phien.ts`: chú thích tài khoản 21.
- [x] **Đẩy đợt 3**, thông điệp có `[anh]`. CI xanh rồi chạy bộ dò Impeccable và `nightly` như tuần 5. (03/12: CI xanh 19/19 + 10/10 ở `f7dfbca`; Impeccable 174 trang, 0 lỗi; nightly đạt cả 5 database.)

## 3. Tự kiểm tuần 6 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | `stems`: thẻ nối bằng `card_id`; thẻ `sepverb` khớp nguyên mẫu (test tự thêm thẻ "anrufen" bằng `themThe`); thẻ "sich …" khớp động từ không có "sich" và ngược lại; thẻ loại từ khác (danh từ, cụm từ) trùng tên động từ mà không được nối bằng `card_id` thì **không** có; động từ nháp hoặc đã xoá thì không có; `perfect` rỗng thì không có. Trang thẻ: thẻ khớp nguyên mẫu có `verb`; thẻ đang có bảng chia nhận kết quả như cũ | `TheMoRongTest` (mới) |
| 2 | `register`: "Trang trọng", "Thân mật" (kể cả viết hoa khác, thừa khoảng trắng) ra đúng mã; chữ lạ, `extra` hỏng, `extra` là danh sách thì không có khoá và không lỗi | `TheMoRongTest` |
| 3 | `box` chỉ có ở thẻ đã học và không tạm ngưng; tiến độ của người khác không lộ sang | `TheMoRongTest` |
| 4 | `tien_do` ở tra từ và trang chủ đề: bốn giá trị ra đúng thẻ; thẻ tạm ngưng không thuộc mục nào; đến hạn tính theo múi giờ người học (cùng một lúc, hai múi giờ, một bên đến hạn một bên chưa; dùng `lucHoc`); giá trị lạ thì 422 đúng ô; `meta.total` theo bộ lọc; số đếm cả chủ đề không đổi khi lọc | `TraTuApiTest`, `NoiDungApiTest` |
| 5 | Gợi ý: đủ các dòng của bảng 1.5; có kết quả thì `meta` bằng hệt cũ; đang lọc tiến độ thì không gợi ý; gợi ý không lặp, không quá 3 | `TraTuApiTest` |
| 6 | Kiểm tra chất lượng: `dong_tu_thieu_dang` đếm đúng (thẻ động từ không dạng không khớp thì tính; có `forms` hoặc khớp `verbs` thì không), mẫu có liên kết sửa | `KiemTraChatLuongTest` |
| 7 | `DongDang`: ba ví dụ ở 1.2, thiếu `er` hoặc `prat`, không có `stems` thì như cũ (danh từ, "–"); `SacThai` | `Article.test.tsx` (mới) |
| 8 | Tra từ: gợi ý hiện và bấm được, có kết quả thì không hiện; ô lọc chỉ hiện đúng lúc, đổi lọc thì đường dẫn và câu hỏi máy chủ có `tien_do`, xoá chữ thì mất; đang lọc mà rỗng thì báo `khongCoMuc`, không có khối AI; dòng kết quả có dạng động từ, sắc thái, hình mức | `TraTu.test.tsx` |
| 9 | Trang chủ đề: năm lựa chọn kèm số đúng công thức; chọn thì đường dẫn, câu hỏi máy chủ, "khớp bộ lọc", phân trang đều mang `tien_do`; Bỏ lọc xoá cả `tien_do` | `ChuDe.test.tsx` |
| 10 | Trang thẻ: sắc thái theo tiếng giao diện (cả `en`), chữ lạ thì hiện nguyên; thẻ học có sắc thái | `TheTu.test.tsx`, `Hoc.test.tsx` |
| 11 | Seeder: 44 tài khoản; tài khoản 21 có đúng hai dòng tiến độ, chạy lại không nhân đôi; database chưa có chủ đề mẫu thì không lỗi | `NguoiHocThuSeederTest` |
| 12 | Trình duyệt: T11 đạt ở hai cỡ màn hình; các spec đang có đạt; Impeccable 0 lỗi | `tuan6.spec.ts` |

## 4. Xong tuần 6 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `nightly` đạt trên MySQL 8.4 và 9.7; Impeccable 0 lỗi.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g3-tuan6`.
4. Báo người dùng tối đa 8 dòng: mười hai mục tự kiểm kèm số test; việc lệch ở mục 5; hỏi đưa lên `main` (không có migration); việc đang chờ người dùng. Cập nhật `docs/viec-cua-nguoi-dung.md` (sau khi lên web: xem số "Động từ chưa có dạng" ở `/admin` → Kiểm tra chất lượng, ước chừng 570 thẻ, là việc nội dung), `docs/lo-trinh-g3.md`.

## 5. Ghi chú

Mỗi quyết định tự chọn ngoài file này ghi một dòng ở đây: ngày, việc, chọn gì, vì sao.

- 03/12 (Fable): dạng động từ lấy từ bảng `verbs` lúc đọc, không chép vào cột `cards.forms`: `forms` của thẻ động từ đang chứa cả từ đi kèm ("Rekord", "bei sich") nên không ghi đè; sửa bảng động từ thì thẻ tự đúng.
- 03/12 (Fable): ba dạng là ngôi thứ ba hiện tại, Präteritum, Perfekt (Stammformen), viết `er …` như 1.016 thẻ đang có.
- 03/12 (Fable): sắc thái chỉ nhận hai giá trị đang có trong dữ liệu. Không suy ra "khẩu ngữ" từ loại từ `slang` (206 thẻ): loại từ đó đã hiện ở dòng phụ.
- 03/12 (Fable): "Đang học" là mức 1 đến 3, "Đã thuộc" là mức 4 và 5 (tên mức 4 là "Thuộc", mức 5 là "Thành thạo"). Thẻ tạm ngưng chỉ có trong "Tất cả".
- 03/12 (Fable): gợi ý chỉ so với nguyên mẫu tiếng Đức cùng chữ đầu; bỏ được hầu hết lỗi gõ mà chỉ cần một truy vấn đi theo chỉ mục `(lang, form)`. Lỗi ở chữ đầu không được gợi ý.
- 03/12 (Fable): tiến độ mẫu của tài khoản 21 ghi trong `NoiDungThuSeeder` vì `NguoiHocThuSeeder` chạy trước khi có thẻ.
- 03/12 (Opus): sắc thái ở app là hàm `tenSacThai(the)` trả chữ (không phải thành phần `SacThai`): mọi chỗ dùng chỉ ghép chữ vào dòng phụ.
- 03/12 (Opus): test giao diện của tuần gom vào `Tuan6.test.tsx` (như `Tuan5.test.tsx`) và `components/Article.test.tsx`, không sửa dữ liệu giả dùng chung; `TraTu.test.tsx`, `ChuDe.test.tsx`, `TheTu.test.tsx`, `Hoc.test.tsx` không đổi và vẫn đạt.
- 03/12 (Opus): nhãn ô lọc ở trang chủ đề có dấu cách trước số ("Đang học 1") để trình đọc màn hình không đọc dính chữ với số.
- 03/12 (Opus): ca "extra hỏng" kiểm thẳng `NoiDung::sacThai('{hỏng')`: cột JSON không nhận chuỗi hỏng nên không ghi được vào database.

