# Lộ trình học đợt 3: kết quả bài tập, điểm đạt của bài tự kiểm, ôn câu sai ✅

Viết 19/12/2026 cho Opus. Lộ trình: `docs/lo-trinh-hoc.md`. Nhánh `work/lo-trinh-hoc` (đợt 1, 1c, 2 đã xong trên nhánh, CI xanh ở `e9d3dabc`, chưa lên `main`).

Sau đợt này: bước bài tập và màn "Xong bài" hiện **đúng bao nhiêu câu** và có nút **ôn câu sai**; bài tự kiểm cuối chương (Selbsttest) có **điểm đạt 70%**: chưa đạt thì khối chưa xong, chương chưa xong; trang chương hiện trạng thái đạt và nút ôn câu sai của cả chương. **Không migration.**

**Cuối đợt không đưa lên `main`**: đẩy nhánh, CI xanh, báo người dùng và hỏi.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và file ở cột "Đọc". Không đọc lại file việc đợt 1, 1c, 2; không mở artifact mẫu.
2. Đầu lượt: `git fetch -q origin`, rebase theo `origin/main`, đọc `docs/phoi-hop.md` trên `origin/main` và `origin/work/giao-dien-l`. **Không sửa** (chỉ import): `screens/luyenTap/chung.tsx`, `ChayBai.tsx`, `LamBai.tsx`, `components/ThuVienL.tsx`, `screens/HomNay.tsx`, `HomNayL.tsx`.
3. PHP không chạy được ở máy: `php -l` từng file, rồi CI (`python3 tools/ci/xem_ci.py --cho`). Viết PHP theo đúng kiểu của file đang sửa (Pint, Larastan mức hiện có: ép kiểu `(int)`, `(string)`, chú thích `@return` có hình mảng). Đẩy **một lần** khi mọi thứ ở máy đã xanh (job web khoảng 25 phút).
4. Trước khi đẩy: `npx tsc --noEmit -p .`, `npx eslint` cho file đụng tới, `npx vitest run --maxWorkers=1` cho thư mục `screens/khoaHoc` và `lib/hocBai.test.ts`, rồi cả bộ một lần (chạy nền, khoảng 4 phút). Không chạy prettier lên file cũ.
5. File dùng chung chỉ thêm ở cuối nhóm: `i18n/vi.ts`, `en.ts` (nhóm `hocBai`), `lang/vi/api.php`, `lang/en/api.php`, `config/lernweb.php`.

### Bảng việc

| # | Việc | Sửa | Đọc | Test |
| --- | --- | --- | --- | --- |
| 0 | Rebase, đọc phối hợp, ghi dòng của mình | `docs/phoi-hop.md` | | |
| 1 | Thống kê theo bộ | `app/Support/LuyenTap/BaiTap.php` (hàm mới `thongKeBo`) | mục 2.1; `BaiTap.php` dòng 69–83 (`cacBo`, `cacCau`), 378–388 (`locCauSai`), 725–770 (`chamCau`: câu `open`) | bước 5 |
| 2 | Kết quả bộ theo khối, luật đạt | `app/Support/KhoaHocChuong.php`, `config/lernweb.php` | mục 2.2, 2.3; `KhoaHocChuong.php` dòng 209–268 | bước 5 |
| 3 | Gắn vào lúc nộp bài và lúc đánh dấu tay | `BaiTap.php` (`ghiKetQua`, dòng 672–679), `KhoaHocChuong::danhDau`, `lang/vi/api.php`, `lang/en/api.php` | mục 2.4 | bước 5 |
| 4 | API trả `meta.sets` | `KhoaHocController.php` (`show`, `phan`) | mục 2.5 | bước 5 |
| 5 | Test máy chủ | `tests/Feature/HocBaiKetQuaTest.php` (mới) | mục 4; `tests/Feature/KhoaHocApiTest.php` dòng 12–32 và 150–170 (cách dựng, cách nộp lượt) | CI php |
| 6 | Kiểu và hàm thuần ở app | `lib/khoaHoc.ts` (kiểu), `lib/hocBai.ts` | mục 3.1 | `lib/hocBai.test.ts` |
| 7 | Bước bài tập và màn Xong bài | `screens/khoaHoc/hocBai/HocBai.tsx`, `BuocNoiDung.tsx`, `XongBai.tsx`, `i18n` | mục 3.2, 3.3 | `HocBai.test.tsx` |
| 8 | Trang chương, trang cả bài, dòng Hôm nay | `ChuongKhoaHoc.tsx`, `PhanKhoaHoc.tsx`, `components/HomNayChung.tsx` (một dòng) | mục 3.4 | `KhoaHoc.test.tsx` |
| 9 | Test trình duyệt | `tests/e2e/hoc-bai.spec.ts` (thêm một `test`), `NguoiHocThuSeeder.php` (một dòng) | mục 4 | CI web |
| 10 | Tài liệu, đẩy, CI xanh, báo người dùng | mục 5 | | |

**Không làm đợt này:** từ của bài vào hàng ôn thẻ (đợt 3b, `docs/viec-lo-trinh-hoc-dot-3b.md`); nhúng trình làm bài vào trình học (giữ cách mở `/bai-tap/lam` rồi quay về: file phiên kia giữ); vẽ lại Hôm nay (file phiên kia: chỉ ghi yêu cầu); đợt 1b.

## 1. Quyết định

1. **Điểm tính theo từng câu, lần trả lời gần nhất** (`user_exercise_stats.last_correct`), không theo lượt: bộ dài làm hai lượt hay ôn lại câu sai đều cộng dồn đúng.
2. **Câu tính điểm** = câu của bộ có `kind` khác `open` (câu mở máy không chấm). Câu tự chấm tính như câu thường.
3. **Điểm đạt**: `config('lernweb.diem_dat', 70)` phần trăm. `need = max(1, ceil(scored × diem_dat / 100))`; đạt khi `correct >= need`. Bộ không có câu tính điểm (`scored = 0`): đạt khi đã trả lời mọi câu (`answered >= items`).
4. **Chỉ khối có bộ nằm trong phần `kind = selftest` mới có điểm đạt.** Khối đó thành "đã xong" **chỉ khi đạt** (đã xong rồi thì giữ, không gỡ khi làm lại sai). Khối có bộ ở phần khác giữ luật cũ: nộp một lượt là xong.
5. Khối tự kiểm chưa đạt **không đánh dấu tay được** (API 422); bỏ đánh dấu thì vẫn được. Khoá mềm giữ nguyên: người học vẫn sang bài, chương khác được, chỉ là chương chưa tính xong.
6. Ôn câu sai dùng chức năng sẵn có: `/bai-tap/lam?bo=<slug,slug>&on=1&n=60&ve=…` (`LamBai` đã nhận nhiều bộ và `on=1`; máy chủ lọc câu đang sai trong các bộ đó).

## 2. Máy chủ

### 2.1 `BaiTap::thongKeBo(User $user, array $boIds): array`

Trả `array<int, array{items: int, scored: int, answered: int, correct: int, wrong: int}>` theo id bộ (bộ không có câu thì không có khoá). `$boIds` rỗng hoặc khách xem thử (`KhachXemThu::la`): `[]`. Một truy vấn: `self::cacCau()` (đã nối `exercise_sets`, chỉ câu và bộ đang xuất bản), `whereIn('exercise_sets.id', $boIds)`, `leftJoin('user_exercise_stats as s', …)` như ở `phien()` dòng 226, `groupBy('exercise_sets.id')`, `selectRaw`:

- `items` = `COUNT(*)`; `scored` = `SUM(exercises.kind <> 'open')`;
- `answered` = `SUM(s.exercise_id IS NOT NULL)`;
- `correct` = `SUM(exercises.kind <> 'open' AND s.last_correct = 1)`;
- `wrong` = `SUM(s.wrong_count > 0 AND s.correct_streak < DA_THUOC AND s.dismissed_at IS NULL)` (đúng điều kiện của `locCauSai`; dùng hằng `self::DA_THUOC`, truyền bằng tham số ràng buộc).

Loại câu mở là `open` (`chamCau` dòng 742); xem `cauCham` để chắc giá trị đó nằm nguyên trong cột `exercises.kind`, khác thì dùng đúng điều kiện tương đương. Ép `(int)` mọi số.

### 2.2 `KhoaHocChuong::ketQuaBo(User $u, int $chuongId, ?int $phanId = null): array`

Khối chưa xoá của chương (của phần, nếu có `$phanId`) có `exercise_set_id`, nối `course_sections` lấy `kind`, nối bộ qua `BaiTap::cacBo()` lấy `slug` (bộ không còn xuất bản thì bỏ khối đó). Gọi `BaiTap::thongKeBo`. Trả theo **mã khối**:

`['K01.S06.B00' => ['slug' => …, 'items' => …, 'scored' => …, 'answered' => …, 'correct' => …, 'wrong' => …, 'need' => …, 'passed' => …]]`

`need`, `passed` chỉ có ở khối của phần `selftest`. Bộ chưa có dòng thống kê: các số bằng 0 (`items`, `scored` vẫn phải đúng: thống kê trả cả bộ chưa làm vì `leftJoin`). Khách xem thử: mọi số 0 trừ `items`, `scored`… đơn giản nhất là để `thongKeBo` trả `[]` và ở đây điền `items` từ `item_count` của bộ, `scored` = `items`.

### 2.3 `KhoaHocChuong::dat(array $tk): bool` và `canDat(int $scored): int`

Theo quyết định 3. `config/lernweb.php`: thêm khoá `'diem_dat' => 70` kèm một dòng chú thích.

### 2.4 Gắn vào luồng ghi

- `xongTheoBo`: nối `course_sections`, **bỏ khối của phần `selftest`** (các khối khác như cũ).
- Hàm mới `xetTuKiem(User $u, array $boIds, int $luc): void`: khách thì thôi; lấy khối chưa xoá có `exercise_set_id` thuộc `$boIds` và phần `kind = selftest`; `thongKeBo`; khối nào `dat` thì `insertOrIgnore` vào `user_block_progress` như `xongTheoBo`.
- `BaiTap::ghiKetQua`: sau `ghiThongKeCau` (không phải lượt chia động từ), lấy các `set_id` của những câu vừa chấm (`DB::table('exercises')->whereIn('id', array_column($cham, 'id'))->distinct()->pluck('set_id')`) rồi gọi `KhoaHocChuong::xetTuKiem`. Lời gọi `xongTheoBo` giữ nguyên chỗ cũ. (Nhờ vậy lượt "ôn câu sai" nhiều bộ, không có `set`, cũng làm bài tự kiểm thành đạt.)
- `danhDau`: khi có `$khoi`, `$xong` là true, khối có `exercise_set_id`, phần `$p->kind === 'selftest'` và chưa đạt: `throw ValidationException::withMessages(['block' => __('api.chua_dat')])`. Kiểm **sau** đoạn 404, **trước** đoạn khách. Chuỗi `api.chua_dat` thêm ở cuối `lang/vi/api.php` và `lang/en/api.php`: "Bài tự kiểm chưa đạt: làm bài để đạt điểm." / "Self-check not passed yet: do the exercises to pass."

### 2.5 API

- `GET khoa-hoc/{ma}/{phan}`: `meta.sets = (object) KhoaHocChuong::ketQuaBo($user, $c->id, $p->id)`.
- `GET khoa-hoc/{ma}`: `meta.sets = (object) KhoaHocChuong::ketQuaBo($user, $c->id)` (cả chương, khoảng mười bộ).

Ép `(object)` để mảng rỗng ra `{}`. Không đổi gì khác trong hai câu trả lời.

## 3. App

### 3.1 Kiểu và hàm thuần

`lib/khoaHoc.ts`: `export type KetQuaBo = { slug: string; items: number; scored: number; answered: number; correct: number; wrong: number; need?: number; passed?: boolean }`; thêm `sets?: Record<string, KetQuaBo>` vào `meta` của `PhanChiTiet` và `ChuongChiTiet` (tuỳ chọn để dữ liệu giả cũ khỏi vỡ).

`lib/hocBai.ts`:

- `duongOnSai(slugs: string[], ve: string): string` → `/bai-tap/lam?bo=${slugs.map(encodeURIComponent).join(',')}&on=1&n=60&ve=${encodeURIComponent(ve)}`.
- `tongKetQua(sets: Record<string, KetQuaBo> | undefined, codes?: string[]): { correct: number; scored: number; wrong: number; slugSai: string[] }`: cộng các bộ **đã làm** (`answered > 0`), `slugSai` là slug của bộ có `wrong > 0`; `codes` để lọc theo khối.
- `trangThaiTuKiem(k: KetQuaBo | undefined): 'khong' | 'chua-lam' | 'chua-dat' | 'dat'` (`khong` khi không có `need`).

### 3.2 Bước bài tập (`HocBai.tsx`, `BuocNoiDung.tsx`)

`TrinhHoc` nhận thêm `sets` (từ `duLieu.meta.sets`), truyền `kq = sets?.[khoi.code]` xuống.

Thẻ bài tập ở thân (`BuocNoiDung`), dưới tên khối:

- chưa làm (`!kq || kq.answered === 0`): như cũ (`hocBai.soCau` · `hocBai.chuaLam`); khối tự kiểm thêm dòng `hocBai.canDat` ("Cần đúng {need} trên {n} câu để đạt.").
- đã làm: `hocBai.dung` ("Đúng {x} trên {n} câu", n = `scored`), thêm `hocBai.daLamMotPhan` ("đã làm {a} trên {m}") khi `answered < items`; khối tự kiểm thêm nhãn `hocBai.dat` ("Đạt") hoặc `hocBai.chuaDat` ("Chưa đạt: cần đúng {need} câu"). Nhãn là chữ, không chỉ màu.
- `kq.wrong > 0`: `NutLink` `hocBai.onSai` ("Ôn {k} câu sai") tới `duongOnSai([kq.slug], ve)`.

Thanh dưới (`HocBai.tsx`), ba trạng thái cho khối có `set`:

| Trạng thái | Nút |
| --- | --- |
| chưa làm (khối chưa xong, `answered` = 0 hoặc không có `kq`) | `Bỏ qua` · `Làm bài (n câu)` (như đợt 2) |
| tự kiểm đã làm mà chưa đạt (khối chưa xong, `answered > 0`) | `Bỏ qua` · nút chính `hocBai.lamLai` tới `duongLamBo(…)` |
| khối đã xong | dòng `Đã làm xong` · `Làm lại` · `Tiếp…` (như đợt 2) |

### 3.3 Màn Xong bài (`XongBai.tsx`)

Nhận thêm `sets`. Thêm ô số thứ tư **`hocBai.oDung` ("câu đúng")** = `correct/scored` của `tongKetQua` (chỉ hiện khi `scored > 0`); lưới ô đổi thành `grid-cols-2` ở màn hẹp, `sm:grid-cols-4`. Dưới các ô:

- `wrong > 0`: `NutLink` `hocBai.onSaiBai` ("Ôn {k} câu sai của bài") tới `duongOnSai(slugSai, toiBuoc('xong'))` (đổi chữ ký `toiBuoc` cho nhận `'xong'`, hoặc truyền sẵn địa chỉ).
- phần là bài tự kiểm và có khối `chua-dat`: đoạn `hocBai.tuKiemChuaDat` ("Bài tự kiểm chưa đạt: đúng {x} trên {n}, cần {need}.") kèm link `hocBai.lamLai` tới bước của khối đó; `dat`: `hocBai.tuKiemDat` ("Bài tự kiểm đã đạt.").

### 3.4 Trang chương, trang cả bài, Hôm nay

- `ChuongKhoaHoc.tsx`: dòng của phần `selftest` (cả khi là thẻ đang học) thêm nhãn theo `trangThaiTuKiem` của khối có `need` trong phần đó: `hocBai.canDatNgan` ("Cần đúng {need}/{n}"), `hocBai.chuaDatNgan` ("Chưa đạt {x}/{n}"), `hocBai.datNgan` ("Đạt {x}/{n}"). Ngay trên ô "Sau chương này": khi `tongKetQua(meta.sets).wrong > 0`, `NutLink` `hocBai.onSaiChuong` ("Ôn {k} câu sai của chương") tới `duongOnSai(slugSai, '/khoa-hoc/' + c.code)`.
- `PhanKhoaHoc.tsx` (`Khoi`): khối có `kq.need` và chưa xong thì **không hiện nút "Đánh dấu xong"**, thay bằng nhãn `hocBai.canDatNgan` hoặc `hocBai.chuaDatNgan`; khối khác không đổi. Truyền `kq` từ `duLieu.meta.sets`.
- `components/HomNayChung.tsx` dòng 228: link "Khoá học: học tiếp" thêm `/hoc` vào cuối đường (một dòng; sửa ca tương ứng ở cuối `KhoaHoc.test.tsx`, dòng có `'/khoa-hoc/K03/S01'`). `HomNayL.tsx` dòng 109 có cùng link nhưng **phiên Giao diện L đang giữ**: không sửa, ghi một dòng vào mục "Yêu cầu" của `docs/phoi-hop.md` (ngày, file, dòng, đổi thành `…/hoc`, và ý người dùng: Hôm nay lấy "Học tiếp" của lộ trình làm thẻ chính).

## 4. Test

**`tests/Feature/HocBaiKetQuaTest.php`** (dựng như `KhoaHocApiTest.php`; mẫu: `K01.S06` là Selbsttest, một khối bài tập một câu `gap`; `K01.S01.B04`, slug `lw-k01-s01-b04`, là bộ nhiều câu của bài thường; đếm số câu từ bảng, đừng ghi cứng). Lấy id câu và đáp án từ bảng `exercises` của bộ; nộp bằng `POST /api/v1/bai-tap/ket-qua` như dòng 154 của file mẫu.

- chưa làm gì: `meta.sets` của phần S06 có khối tự kiểm với `answered` 0, `need` 1, `passed` false; phần S01 có khối bộ không có `need`; phần không có bộ: `sets` là `{}` (kiểm bằng `assertJsonPath('meta.sets', [])` không được: dùng `expect(json)->toBeArray()->toBeEmpty()` sau khi giải mã, hoặc kiểm chuỗi thô có `"sets":{}`).
- tự kiểm trả lời sai: khối **không** vào `meta.done`, `passed` false, `correct` 0, `wrong` 1; đánh dấu tay khối đó → 422; bỏ đánh dấu (`done: false`) → 200.
- tự kiểm trả lời đúng: khối vào `done`, `passed` true; làm lại sai: vẫn trong `done`, `passed` false.
- sai rồi sửa bằng lượt `wrong_review` không có `set`: khối thành xong.
- khối bộ của bài thường: nộp sai hết vẫn thành xong (luật cũ); `correct`, `answered`, `wrong` đúng số; nộp một phần bộ: `answered < items`.
- đổi `config(['lernweb.diem_dat' => 100])` và một bộ nhiều câu (dựng tay hai câu trong bộ tự kiểm bằng `DB::table('exercises')->insert` chép dòng có sẵn): đúng một nửa thì chưa đạt; `diem_dat` 50 thì đạt.
- bộ chỉ có câu `open` (đổi `kind` của câu trong test): đạt khi đã trả lời.
- `GET khoa-hoc/K01`: `meta.sets` có mọi khối có bộ của chương kèm `slug`.
- khách xem thử (như ca khách trong `LoTrinhHocApiTest.php`): `sets` có số 0, nộp bài không tạo dòng tiến độ.
- "Xong phần này" (không có `block`) ở S06 không đánh dấu khối tự kiểm (luật cũ: bỏ khối có bộ).

Test cũ có thể vỡ: ca nào đánh dấu tay khối tự kiểm qua API, hoặc trông khối `K01.S06.*` xong sau một lượt sai. Sửa theo luật mới, không nới luật.

**Vitest.** `lib/hocBai.test.ts`: `duongOnSai` (mã hoá, nhiều bộ), `tongKetQua` (bỏ bộ chưa làm, lọc theo mã), `trangThaiTuKiem` bốn nhánh. `HocBai.test.tsx` (thêm `sets` vào dữ liệu giả): thẻ "Đúng 10 trên 14 câu" (số của dữ liệu giả), "đã làm một phần", nút "Ôn 3 câu sai" có `bo`, `on=1`, `ve` đúng; khối tự kiểm ba trạng thái (chữ ở thẻ và nút ở thanh dưới); Xong bài: ô "câu đúng", nút ôn câu sai của bài (nhiều slug), hai câu tự kiểm; không có `sets` thì như đợt 2. `KhoaHoc.test.tsx`: nhãn tự kiểm ở trang chương ba trạng thái, nút ôn câu sai của chương, trang cả bài ẩn nút đánh dấu ở khối tự kiểm chưa đạt, link Hôm nay tới `…/hoc`.

**e2e** `tests/e2e/hoc-bai.spec.ts`, thêm một `test` (cùng tài khoản 46, chạy sau ca cũ; `NguoiHocThuSeeder`: trong nhánh `TAI_KHOAN_LO_TRINH_HOC` xoá thêm `user_exercise_stats` của tài khoản): mở `/app/khoa-hoc/K01/S06/hoc`, thấy "Cần đúng 1 trên 1 câu để đạt", bấm "Làm bài", trả lời **sai** (câu `gap`: gõ chữ bất kỳ; xem một spec đang gõ đáp án vào ô, tìm `getByRole('textbox'` trong `tests/e2e/`), nộp, quay về bước: thấy "Chưa đạt"; bấm "Ôn 1 câu sai", trả lời đúng (đáp án trong `tests/fixtures/lernweb/raw_v7/chapters/K01.json`, phần Selbsttest), quay về: thấy "Đạt" và "Đã làm xong"; mở `/app/khoa-hoc/K01`: dòng Selbsttest có "Đạt 1/1". Axe hai nền ở bước tự kiểm "Chưa đạt". Không lỗi console.

## 5. Tài liệu và báo người dùng

- `docs/lo-trinh-hoc.md` (dòng đợt 3 ✅ ngày), `docs/huong-dan-lam-viec.md` (đoạn "lộ trình học đợt 3": `thongKeBo`, `ketQuaBo`, luật đạt và `lernweb.diem_dat`, `xetTuKiem`, `meta.sets`, `duongOnSai`), `CLAUDE.md`, `docs/phoi-hop.md` (dòng của mình và mục Yêu cầu). File việc đợt 1b (`docs/viec-lo-trinh-hoc-dot-1b.md`) chưa làm mà có số dòng của `KhoaHocChuong.php`: sửa lại số dòng cho khớp sau đợt này. Đánh dấu ✅ ở đầu file này, ghi chỗ làm khác vào cuối.

**Báo người dùng (ngắn):** bước bài tập và Xong bài giờ hiện gì; bài tự kiểm đạt từ 70% (tính lần trả lời gần nhất của từng câu), chưa đạt thì chương chưa xong nhưng vẫn học tiếp được; nút ôn câu sai ở ba chỗ (bước, Xong bài, trang chương); thẻ Hôm nay của giao diện mới chưa đổi (file phiên kia); CI; rồi hỏi ở đoạn cuối có đưa nhánh `work/lo-trinh-hoc` lên `main` không.

## Ghi chú khi làm

(Opus, 19/12)

- `danhDau` của khách xem thử ở khối tự kiểm cũng trả 422 (thống kê của khách rỗng nên không bao giờ đạt); khách không ghi gì nên không ảnh hưởng.
- `ketQuaBo`: bộ không có dòng thống kê (khách, hay bộ không còn câu xuất bản) lấy `items` = `scored` = `item_count`.
- Trang chương: nhãn tự kiểm nằm trong dòng phụ của phần (hoặc dưới tên bài ở thẻ đang học); nút "Ôn câu sai của chương" đặt ngay trên ô "Sau chương này".
- Màn Xong bài: link "Làm lại" của bài tự kiểm chưa đạt trỏ bước của khối đó (`?b=<n>`), không mở thẳng trình làm bài.
- Sau khi đạt nhờ ôn câu sai, câu đó vẫn trong sổ tay câu sai tới khi đúng liền hai lần (`DA_THUOC`), nên nút "Ôn 1 câu sai" có thể vẫn hiện cạnh nhãn "Đạt".
- e2e: trình làm bài ghi lần trả lời **đầu** của mỗi câu, câu sai quay lại cuối lượt; ca mới trả lời sai rồi đúng để kết thúc lượt.
- Không có `.prettierrc` trong kho: file mới của đợt 2 đã bị prettier mặc định (nháy kép, 80 cột); đợt này sửa theo kiểu sẵn có của từng file.
