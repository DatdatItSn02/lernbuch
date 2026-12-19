# Lộ trình học đợt 4: bài kiểm tra xếp trình độ ✅

Viết 20/12/2026 cho Opus. Lộ trình: `docs/lo-trinh-hoc.md`. Nhánh `work/lo-trinh-hoc` (đợt 1, 1b, 1c, 2, 3, 3b đã xong trên nhánh, CI xanh ở `36bd3241`, chưa lên `main`).

Sau đợt này: người chưa biết mình ở cấp nào bấm "Làm bài kiểm tra xếp trình độ" ở chỗ chọn trình độ, trả lời câu trắc nghiệm đi từ A1 lên dần, bài dừng ở cấp chưa vững và gợi ý cấp bắt đầu; bấm "Bắt đầu ở A2" là lưu trình độ và về bản đồ lộ trình. **Không migration, không ghi gì ngoài trình độ** (API `PUT khoa-hoc/trinh-do` sẵn có).

**Cuối đợt không đưa lên `main`**: đẩy nhánh, CI xanh, báo người dùng và hỏi.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và file ở cột "Đọc". Không đọc lại file việc các đợt trước, không mở artifact mẫu (bản mẫu không có màn này: dùng lại kiểu của trình học đợt 2).
2. Đầu lượt: `git fetch -q origin`, rebase theo `origin/main`, đọc `docs/phoi-hop.md` trên `origin/main`. **Không sửa** (chỉ import): `screens/luyenTap/*`, `components/ThuVienL.tsx`, `screens/HomNay*.tsx`, `design/**`, `resources/css/**`.
3. PHP: `php -l` từng file rồi CI (`python3 tools/ci/xem_ci.py --cho`; job web khoảng 25 phút). Viết theo kiểu file đang sửa; **Pint**: kiểu trả về dùng tên đã `use` (không viết `Illuminate\…\Builder` đầy đủ trong chữ ký), `use` xếp theo chữ cái. Đẩy **một lần** khi ở máy đã xanh.
4. App: `npx tsc --noEmit -p .`, `npx eslint` cho file đụng tới, Vitest `--maxWorkers=1` cho `screens/khoaHoc` và `lib/xepTrinhDo.test.ts`, rồi cả bộ một lần (chạy nền, khoảng 4 phút). **Không chạy prettier** (kho không có cấu hình prettier; file mới viết theo kiểu `KhoaHoc.tsx`: nháy đơn, thụt 4, dòng dài).
5. File dùng chung chỉ thêm ở cuối: `i18n/vi.ts`, `en.ts` (nhóm mới `xepTrinhDo` sau nhóm `hocBai`), `config/lernweb.php`, `App.tsx` (một dòng import, một dòng route).

### Bảng việc

| # | Việc | Sửa | Đọc | Test |
| --- | --- | --- | --- | --- |
| 0 | Rebase, đọc phối hợp, ghi dòng của mình | `docs/phoi-hop.md` | | |
| 1 | Câu trắc nghiệm của bài tự kiểm theo cấp | `app/Support/LuyenTap/BaiTap.php` (hàm mới `cauTracNghiem`), `app/Support/KhoaHocChuong.php` (`boTuKiem`, `capKhoa`), `config/lernweb.php` | mục 2.1; `BaiTap.php` dòng 69–83 (`cacBo`, `cacCau`), 300–345 (`dungCau`: hình một câu) | bước 3 |
| 2 | API | `KhoaHocController.php` (`xepTrinhDo`), `routes/api.php` (một dòng, trước dòng 163) | mục 2.2 | bước 3 |
| 3 | Test máy chủ | `tests/Feature/XepTrinhDoApiTest.php` (mới) | mục 4; `tests/Feature/HocBaiKetQuaTest.php` dòng 1–30 (cách dựng, cách lấy câu của bộ) và ca "điểm đạt đổi theo…" (cách chép một dòng `exercises`) | CI php |
| 4 | Hàm thuần | `lib/xepTrinhDo.ts` (mới), `lib/khoaHoc.ts` (kiểu) | mục 3.1 | `lib/xepTrinhDo.test.ts` |
| 5 | Màn kiểm tra | `screens/khoaHoc/XepTrinhDo.tsx` (mới), `App.tsx`, `i18n` | mục 3.2, 3.4; `screens/khoaHoc/hocBai/HocBai.tsx` phần `return` của `TrinhHoc` (khung: thanh trên, thân, thanh dưới dính đáy; chép kiểu) | `XepTrinhDo.test.tsx` |
| 6 | Lối vào | `ChonTrinhDo.tsx`, `KhoaHoc.tsx` (dòng 148: nhánh khách) | mục 3.3 | `ChonTrinhDo.test.tsx`, `KhoaHoc.test.tsx` |
| 7 | Test trình duyệt | `tests/e2e/xep-trinh-do.spec.ts` (mới), `NguoiHocThuSeeder.php`, `NguoiHocThuSeederTest.php` | mục 4; `tests/e2e/hoc-bai.spec.ts` dòng 1–50 (hàm `ghiLoi`, `kiem`: chép sang) | CI web |
| 8 | Tài liệu, đẩy, CI xanh, báo người dùng | mục 5 | | |

## 1. Quyết định

1. **Nguồn câu**: câu trắc nghiệm (`exercises.kind = 'mc'`) có **từ 3 lựa chọn trở lên** của các bộ nằm trong phần `selftest` của chương đã xuất bản thuộc cấp đó, không có ngữ cảnh (câu không có `ctx`, bộ không có `context`, `script`, `clip_id`). Dữ liệu thật: 60 câu như vậy mỗi cấp, mỗi câu 3 lựa chọn, đứng một mình. Câu đúng/sai (2 lựa chọn) không lấy.
2. **Không xét gói**: người Free vẫn nhận câu của cấp chưa mở (mỗi lần gọi tối đa 8 câu một cấp, đã bỏ `hint` và `explanation`). Ghi chú thích ở hàm.
3. **Mỗi cấp một vòng**: `lernweb.xep_trinh_do.cau` câu (mặc định 8), vững khi đúng từ `lernweb.xep_trinh_do.dat` phần trăm (mặc định 75, tức 6 trên 8); `need = max(1, ceil(số câu × dat / 100))`. Vòng dừng sớm ngay khi đã đủ `need` câu đúng (vững, lên cấp kế) hoặc khi không còn đủ câu để đạt (chưa vững, kết thúc bài).
4. **Kết luận**: cấp gợi ý = cấp đầu tiên chưa vững; vững mọi cấp thì cấp cao nhất. Cấp kế không có câu nào thì gợi ý chính cấp đó.
5. **Chấm ở máy người dùng** bằng `chamCau` sẵn có (`lib/baiTap.ts`), như trình làm bài. Không gửi kết quả, không ghi `exercise_runs`, `user_exercise_stats`, không xu.
6. "Chưa biết" tính như sai. Không báo đúng sai từng câu (đây là bài kiểm tra); kết quả từng cấp hiện ở màn cuối.
7. Khách xem thử làm được bài; cuối bài không lưu mà mở bản đồ ở chặng gợi ý (`/khoa-hoc?cap=A2`).

## 2. Máy chủ

### 2.1 Hàm

- `config/lernweb.php`: `'xep_trinh_do' => ['cau' => 8, 'dat' => 75]` kèm một dòng chú thích.
- `KhoaHocChuong::boTuKiem(int $cap): array` (`list<int>`): `exercise_set_id` khác null của khối chưa xoá, phần `kind = selftest`, chương thuộc `self::cacChuong()->where('course_chapters.level', $cap)` (dùng lại `khoiTuKiem()` của đợt 3, thêm `whereIn('course_blocks.chapter_id', …)`).
- `KhoaHocChuong::capKhoa(?array $goi): array` (`list<int>`): `$goi` null → `[]`; cấp mà mọi chương đã xuất bản của cấp đó đều nằm trong `chuongTheoGoi($goi)['khoa']` (lấy `id`, `level` của `cacChuong()` một truy vấn).
- `BaiTap::cauTracNghiem(array $boIds, int $n): array` (công khai, `@param list<int>`, `@return list<array<string, mixed>>`): `$boIds` rỗng → `[]`. `self::cacCau()->whereIn('exercise_sets.id', $boIds)->where('exercises.kind', 'mc')->whereNull('exercise_sets.clip_id')->inRandomOrder()->limit(max(40, $n * 5))->get(self::COT_CAU)->all()` qua `self::dungCau(...)`; lọc bằng PHP: `count($c['options'] ?? []) >= 3`, `$c['ctx'] === null`, `$c['set']['context'] === null`, `$c['set']['script'] === null`; lấy `$n` câu đầu; mỗi câu đặt `hint` và `explanation` thành null. (`dungCau` đã trộn lựa chọn.)

### 2.2 API

`GET /api/v1/khoa-hoc/xep-trinh-do?cap=<n>` → `KhoaHocController::xepTrinhDo`:

- `$cac = KhoaHocChuong::cacCap()`; rỗng → 404. `validate(['cap' => ['required', 'integer', Rule::in($cac)]])` (sai → 422).
- `$cau = BaiTap::cauTracNghiem(KhoaHocChuong::boTuKiem($cap), max(1, (int) config('lernweb.xep_trinh_do.cau', 8)))`.
- Trả `['data' => ['level' => $cap, 'questions' => $cau], 'meta' => ['need' => $cau === [] ? 0 : max(1, (int) ceil(count($cau) * (int) config('lernweb.xep_trinh_do.dat', 75) / 100)), 'levels' => $cac, 'locked' => KhoaHocChuong::capKhoa(Goi::khiKhoa($user))]]`.
- Route: `Route::get('khoa-hoc/xep-trinh-do', [KhoaHocController::class, 'xepTrinhDo'])->middleware('throttle:60,1,khoa-hoc-xep');` (route không có tham số nên không cần thêm vào bảng của `DuLieuNguoiKhacTest`; `RouteBaoVeTest` đòi có giới hạn tần suất).

## 3. App

### 3.1 `lib/xepTrinhDo.ts` (hàm thuần) và kiểu

`lib/khoaHoc.ts`: `export type CauXepTrinhDo = { data: { level: number; questions: CauBaiTap[] }; meta: { need: number; levels: number[]; locked: number[] } }` (`CauBaiTap` từ `lib/baiTap.ts`).

`lib/xepTrinhDo.ts`:

- `type Vong = { level: number; dung: number; daLam: number; tong: number; need: number; dat: boolean }`.
- `trangThaiVong(dung: number, sai: number, tong: number, need: number): 'tiep' | 'dat' | 'truot'`: `tong === 0` → `'truot'`; `dung >= need` → `'dat'`; `sai > tong - need` → `'truot'`; hết câu (`dung + sai >= tong`) → `'truot'`; còn lại `'tiep'`.
- `capGoiY(vong: Vong[], levels: number[]): number | null`: `vong` rỗng → null; vòng đầu tiên không đạt → `level` của nó; đạt hết → `level` của vòng cuối.
- `capKe(level: number, levels: number[]): number | null`: cấp kế trong `levels` (đã xếp tăng), hết thì null.

### 3.2 `screens/khoaHoc/XepTrinhDo.tsx`

Route `khoa-hoc/xep-trinh-do`, **ngoài `ShellLayout`** (cạnh dòng `khoa-hoc/:chuong/:phan/hoc` trong `App.tsx`). Khung chép của `TrinhHoc` (`min-h-dvh flex flex-col bg-paper`, `KHUNG = 'mx-auto w-full max-w-xl px-5'`). `useTitle(t('xepTrinhDo.tieuDe'))`. Trạng thái trong bộ nhớ (thoát là mất, không lưu). Tải câu bằng **`api.lay<CauXepTrinhDo>('/khoa-hoc/xep-trinh-do?cap=' + cap)` trong hàm async** (không dùng `useApi`: nó giữ bản cũ theo đường dẫn, làm lại sẽ ra câu cũ).

Bốn màn theo `buoc: 'mo-dau' | 'dang-tai' | 'cau' | 'ket-qua'`:

1. **Mở đầu**: ✕ về `/khoa-hoc` (`aria-label` `xepTrinhDo.thoat`); `h1` `xepTrinhDo.tieuDe`; đoạn `moTa`; danh sách ba dòng `luuY1`–`luuY3`; nút chính `batDau`; link phụ `tuChon` về `/khoa-hoc`. Bấm bắt đầu: tải cấp thấp nhất. Chưa biết `levels` trước lần tải đầu: gọi với `cap=1`; máy chủ trả 422 (không có cấp 1) hay 404 thì hiện `chuaCo` kèm link `tuChon`. Lỗi mạng: `LoiTai` có nút thử lại.
2. **Đang tải** cấp kế: `DangTai`.
3. **Câu**: thanh trên = ✕, `ThanhDoan` (import từ `DuongDi.tsx`; mỗi cấp trong `meta.levels` một đoạn: cấp đã vững `bg-tim`, cấp đang làm `bg-nhan`, còn lại `bg-line`; `nhan` = `xepTrinhDo.thanh`), dòng `xepTrinhDo.viTri` ("A2 · Câu 3 trên 8"). Thân: `<fieldset>`; `<legend>` là đề, có `tabIndex={-1}` và nhận focus mỗi khi sang câu; lời dặn `c.instr` (nếu có) là dòng nhỏ `lang="de"` trên đề; đề vẽ bằng `tachDe(c.prompt)` (`lib/baiTap.ts`: mảnh `dam` → `<strong>`, `trong` → `<span aria-hidden="true">____</span><span className="sr-only">…</span>` với chữ đọc `xepTrinhDo.choTrong`), `lang="de"`, cỡ `text-title font-bold`. Lựa chọn: radio, kiểu nhãn chép của `ChonTrinhDo.tsx` (khung viền, `min-h-11`, viền đậm khi chọn), `lang="de"`. Thanh dưới dính đáy: nút phụ `chuaBiet`, nút chính `tiep` (khoá khi chưa chọn). Trả lời xong một câu: `chamCau(c, chon) === 2` là đúng; tính `trangThaiVong`: `'tiep'` → câu kế; `'dat'` → ghi vòng, có `capKe` thì tải cấp kế, không thì kết quả; `'truot'` → ghi vòng, kết quả. Cấp kế trả `questions` rỗng: ghi vòng `{tong: 0, dat: false}` rồi kết quả.
4. **Kết quả**: `h1` `xepTrinhDo.ketQua` với tên cấp (`TEN_CAP`), dòng `khoaHoc.capTen.<n>` và `khoaHoc.capMoTa.<n>` (khoá sẵn có); cấp gợi ý nằm trong `meta.locked` thì thêm dòng `DauKhoa` + `khoaHoc.capCanGoi`; vững mọi cấp thì thêm `xepTrinhDo.vungHet`. Danh sách các vòng (`<ul>`): `xepTrinhDo.dongVong` ("A1: đúng 6 trên 7 câu đã làm · vững"; nhãn `vung` / `chuaVung` bằng chữ; vòng `tong` 0: `xepTrinhDo.dongTrong`). Nút:
   - người có tài khoản: nút chính `batDauO` ("Bắt đầu ở A2") gọi `datTrinhDo(level)` (`lib/khoaHoc.ts`) rồi `navigate('/khoa-hoc')`; đang gửi thì khoá; lỗi: `role="alert"` `khoaHoc.khongLuuDuoc`;
   - khách (`useTaiKhoan().toi?.guest`): `NutLink chinh` tới `/khoa-hoc?cap=<TEN_CAP>` cùng chữ, không gọi API;
   - link phụ `tuChon` về `/khoa-hoc`; nút phụ `lamLai` về màn mở đầu (xoá vòng).
   Sang màn kết quả thì focus vào `h1`.

### 3.3 Lối vào

- `ChonTrinhDo.tsx`: dưới đoạn mô tả (trong `fieldset`, trước danh sách radio) một `<Link to="/khoa-hoc/xep-trinh-do">` chữ `xepTrinhDo.loiVao`, `inline-flex min-h-11 items-center font-semibold underline underline-offset-2`.
- `KhoaHoc.tsx` dòng 148: cạnh điều kiện `!khach && !moDoi` thêm nhánh khách: `{khach && <Link to="/khoa-hoc/xep-trinh-do" className="…như nút Đổi trình độ…">{t('xepTrinhDo.loiVaoKhach')}</Link>}`.

### 3.4 i18n, nhóm `xepTrinhDo` (vi / en)

| Khoá | vi | en |
| --- | --- | --- |
| `tieuDe` | Kiểm tra xếp trình độ | Placement test |
| `moTa` | Các câu trắc nghiệm đi từ A1 lên dần. Bài dừng ở cấp bạn chưa vững và gợi ý chỗ bắt đầu. | Multiple-choice questions go up from A1. The test stops at the first level you are not sure of and suggests where to start. |
| `luuY1` | Mỗi cấp vài câu, cả bài mất khoảng 5 phút. | A few questions per level, about 5 minutes in all. |
| `luuY2` | Không biết thì bấm "Chưa biết", đừng đoán: kết quả sẽ đúng hơn. | If you do not know, choose "I don't know" instead of guessing: the result will be more accurate. |
| `luuY3` | Bài này không tính xu và không ảnh hưởng tiến độ. | This test gives no coins and does not change your progress. |
| `batDau` | Bắt đầu | Start |
| `tuChon` | Tự chọn trình độ | Choose a level myself |
| `thoat` | Thoát bài kiểm tra | Leave the test |
| `thanh` | Đang kiểm tra cấp {cap} | Testing level {cap} |
| `viTri` | {cap} · Câu {i} trên {n} | {cap} · Question {i} of {n} |
| `choTrong` | chỗ trống | blank |
| `chuaBiet` | Chưa biết | I don't know |
| `tiep` | Tiếp | Next |
| `ketQua` | Gợi ý: bắt đầu ở {cap} | Suggestion: start at {cap} |
| `vungHet` | Bạn làm vững mọi cấp đã kiểm tra. | You were solid at every level tested. |
| `dongVong` | {cap}: đúng {x} trên {n} câu đã làm · {nhan} | {cap}: {x} of {n} answered right · {nhan} |
| `dongTrong` | {cap}: chưa có câu kiểm tra | {cap}: no test questions yet |
| `vung` | vững | solid |
| `chuaVung` | chưa vững | not yet |
| `batDauO` | Bắt đầu ở {cap} | Start at {cap} |
| `lamLai` | Làm lại bài kiểm tra | Take the test again |
| `chuaCo` | Chưa có câu kiểm tra. Bạn hãy tự chọn trình độ. | There are no test questions yet. Please choose a level yourself. |
| `loiVao` | Chưa chắc? Làm bài kiểm tra xếp trình độ | Not sure? Take the placement test |
| `loiVaoKhach` | Kiểm tra trình độ | Placement test |

## 4. Test

**`tests/Feature/XepTrinhDoApiTest.php`** (`beforeEach`: seed, nhập gói `khoa-hoc` mẫu, người dùng mới). Mẫu không có câu trắc nghiệm 3 lựa chọn: viết hàm `themTracNghiem(string $slugBo, int $soCau, array $doi = [])` chép dòng câu đầu của bộ (`DB::table('exercises')`, bỏ `id`), đặt `kind` `mc`, `choices` = JSON ba lựa chọn, `answers` = JSON một đáp án, `prompt`, `sig` khác nhau, `sort` tăng, `extra` = `'{}'` (xem tên cột thật ở `BaiTap::cauCham` và `extra()` nếu chèn lỗi). Bộ tự kiểm của mẫu: `lw-k01-s06-b00`; bộ bài thường: `lw-k01-s01-b04`.

- chưa đăng nhập 401 (kiểm **trước mọi request khác** trong ca); thiếu `cap`, `cap=9`, `cap=abc` → 422.
- 10 câu ở bộ tự kiểm: trả 8 câu, mọi câu `kind` mc, 3 lựa chọn (cùng tập với dữ liệu đã chèn), `hint` và `explanation` null, `meta.need` 6, `meta.levels` có 1, `data.level` 1.
- không lấy: câu 2 lựa chọn; câu có `ctx` trong `extra`; câu trắc nghiệm của bộ bài thường (chèn 5 câu vào `lw-k01-s01-b04`); câu đã xoá; bộ có `context` hay `clip_id` (đặt cột rồi gọi: rỗng).
- 3 câu: trả 3, `need` 3. Không có câu: `questions` rỗng, `need` 0.
- `config(['lernweb.xep_trinh_do' => ['cau' => 4, 'dat' => 50]])`: 4 câu, `need` 2.
- chương nháp (`course_chapters.status = draft` cho K01, K03 vẫn còn nên cấp 1 hợp lệ): rỗng.
- người Free, K01 đổi thành cấp 2 (mặc định khoá với Free): `cap=2` vẫn trả câu, `meta.locked` là `[2]`; người Premium (`capGoi`): `locked` rỗng; `GET khoa-hoc/K01` của người Free vẫn 403.
- không ghi gì: số dòng `exercise_runs`, `user_exercise_stats`, `user_block_progress` trước và sau bằng nhau.
- khách xem thử: 200.

**Vitest.** `lib/xepTrinhDo.test.ts`: `trangThaiVong` (đủ `need` thì đạt sớm; sai quá thì trượt sớm; hết câu; `tong` 0), `capGoiY` (trượt vòng đầu, trượt vòng hai, đạt hết, rỗng), `capKe`. `screens/khoaHoc/XepTrinhDo.test.tsx` (dữ liệu giả tự viết, `giaApi` trả theo `cap`; `need` nhỏ cho ngắn):

- mở đầu → Bắt đầu → cấp 1 đúng đủ → tự tải cấp 2 → hai lần "Chưa biết" tới lúc trượt sớm → kết quả "Gợi ý: bắt đầu ở A2", hai dòng vòng đúng chữ; focus ở `h1`;
- "Bắt đầu ở A2" gửi `PUT /api/v1/khoa-hoc/trinh-do` thân `{level: 2}` rồi sang `/khoa-hoc`; PUT lỗi: `role="alert"`, ở lại;
- khách: link `/khoa-hoc?cap=A2`, không có PUT;
- đạt mọi cấp: gợi ý cấp cao nhất, có câu `vungHet`; cấp gợi ý trong `locked`: có "Cần gói Premium";
- cấp kế không có câu: gợi ý cấp đó, dòng `dongTrong`;
- cấp 1 không có câu hoặc API 422: `chuaCo` kèm link tự chọn; API 500: thử lại được;
- nút Tiếp khoá khi chưa chọn; "Làm lại" về mở đầu và lần sau gọi API lại (đếm số lần gọi);
- không có thanh điều hướng của app.

`ChonTrinhDo.test.tsx`: có link tới `/khoa-hoc/xep-trinh-do`. `KhoaHoc.test.tsx`: khách thấy link "Kiểm tra trình độ".

**e2e** `tests/e2e/xep-trinh-do.spec.ts`, tài khoản thử **47** (`NguoiHocThuSeeder`: `SO_TAI_KHOAN_HOC` 47, thêm 47 vào `TAI_KHOAN_LO_TRINH_HOC`; `NguoiHocThuSeederTest.php` ba chỗ `toBe(94)` thành 96). Dữ liệu e2e không có câu trắc nghiệm 3 lựa chọn và chỉ có cấp 1, nên **giả câu trả lời của API** bằng `page.route('**/api/v1/khoa-hoc/xep-trinh-do*', …)` (đã có tiền lệ ở `tests/e2e/g4-tuan2.spec.ts` dòng 61): `meta` `{need: 2, levels: [1], locked: []}`, hai câu tự viết đủ trường của `CauBaiTap`. Luồng: đăng nhập → `/app/khoa-hoc` (màn chọn trình độ) → bấm link kiểm tra → Bắt đầu → trả lời đúng hai câu → "Gợi ý: bắt đầu ở A1" → "Bắt đầu ở A1" (PUT thật) → về `/app/khoa-hoc`, thấy bản đồ (không còn câu hỏi chọn trình độ). Axe hai nền, không tràn ngang (cả 360 px) ở màn câu hỏi và màn kết quả; không lỗi console.

## 5. Tài liệu và báo người dùng

- `docs/lo-trinh-hoc.md`: dòng đợt 4 ✅ ngày; bỏ "bài kiểm tra xếp trình độ" khỏi "Chưa có trong mô hình", thêm một câu ở phần chọn trình độ của mô hình. `docs/huong-dan-lam-viec.md` (đoạn "lộ trình học đợt 4": API, `cauTracNghiem`, `boTuKiem`, `capKhoa`, `lernweb.xep_trinh_do`, vì sao không xét gói, vì sao e2e giả API). `CLAUDE.md`, `docs/phoi-hop.md`. Đánh dấu ✅ ở đầu file này, ghi chỗ làm khác vào cuối.

**Báo người dùng (ngắn):** lối vào ở đâu; bài chạy thế nào (8 câu mỗi cấp, vững khi đúng 6, dừng sớm, "Chưa biết"); kết quả và nút bắt đầu; câu lấy từ bài tự kiểm, kể cả cấp gói Free chưa mở; không lưu gì ngoài trình độ; CI; rồi hỏi ở đoạn cuối có đưa nhánh `work/lo-trinh-hoc` lên `main` không.

## Ghi chú khi làm

(Opus, 20/12)

- Lời dặn `instr` của câu nằm ngay trên `<fieldset>`, không trong đó: `<legend>` phải là con đầu của `fieldset`.
- Cấp đầu tiên luôn gọi với cấp thấp nhất đã biết, lần đầu là `cap=1`; trả 422 hay 404 thì màn "Chưa có câu kiểm tra".
- Màn kết quả có thêm link "Tự chọn trình độ" dạng nút phụ (cùng hàng nút) thay vì link chữ.
- `ChonTrinhDo.test.tsx`: bọc `MemoryRouter` (component giờ có `Link`).
- Tài khoản thử 47 dùng chung luật xoá với 45, 46 (`TAI_KHOAN_LO_TRINH_HOC = [45, 46, 47]`).
