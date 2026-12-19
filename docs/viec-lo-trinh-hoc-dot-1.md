# Lộ trình học đợt 1: chọn trình độ và bản đồ lộ trình

Viết 19/12/2026 cho Opus. Lộ trình: `docs/lo-trinh-hoc.md`. Nhánh `work/lo-trinh-hoc` (tách từ `main` `5308c764`).

Sau đợt này: thanh điều hướng có mục **Lộ trình**; người mới vào màn đó được hỏi trình độ (A1 đến C2), chọn xong thấy bản đồ chương của cấp mình và một nút **Học tiếp** dẫn vào bài đầu tiên; người đang học thấy chương nào xong, chương nào đang học; trang chương có "Học tiếp" và bài đang học; tài khoản mới đăng ký vào thẳng Lộ trình. **Không có migration.** Trình học từng bước là đợt 2, không làm ở đây.

**Cuối đợt không đưa lên `main`**: đẩy nhánh, CI xanh, báo người dùng và hỏi.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và file ở cột "Đọc". Không đọc lại các file việc Đức–Anh, không mở dữ liệu của người dùng, không mở artifact mẫu (chỉ lấy chức năng; mọi thứ cần đã ghi ở đây).
2. **File phiên Giao diện L đang giữ (đợt 11), không sửa, chỉ import:** `components/ThuVienL.tsx` (`DongThuVien`, `LocChip`), `screens/luyenTap/chung.tsx` (`NutLink`, `LOP_NUT_CHINH`, `LOP_NUT_PHU`), `ChayBai.tsx`, `LamBai.tsx`, `HomNay.tsx`, `HomNayL.tsx`, `ThanhTich.tsx`, `ChuDe*.tsx`. Cần một thuộc tính mà các thành phần đó chưa có thì bọc ở ngoài (`<li aria-current>`), không thêm prop. Đầu lượt làm đọc lại `docs/phoi-hop.md` trên `origin/main`: danh sách giữ có thể đã đổi.
3. File dùng chung (`i18n/vi.ts`, `en.ts`, `routes/api.php`, `App.tsx`, `CLAUDE.md`, `docs/huong-dan-lam-viec.md`, `*ThuSeeder.php`): chỉ thêm ở cuối nhóm của mình, không xếp lại, không chạy prettier cả file.
4. PHP chỉ kiểm bằng CI (`python3 tools/ci/xem_ci.py --cho`); trước khi đẩy chạy `php -l` file đã sửa, `npx tsc --noEmit`, `npx eslint` và `npx vitest run --maxWorkers=1` cho các file test đụng tới. Bẫy cũ: Pint (`use` theo chữ cái, dòng trống trước `return` trong closure nhiều dòng), Larastan (không `is_int`, `is_array`, `=== null` thừa), `assertJsonPath` so kiểu chặt, JSON trả về escape `ö`.
5. Giao diện theo mẫu L sẵn có: dùng lớp và thành phần các màn `khoaHoc/*` đang dùng (`Sheet`, `LE`, `LINK_VE`, `NutLink`, `DongThuVien`, `LocChip`, `ThanhTienDo`, `DauKhoa`). Không thêm màu, phông, bóng mới. Không dùng viên tròn trạng thái (đợt 11 của phiên kia vừa bỏ).

### Bảng việc

| # | Việc | Sửa | Đọc | Test |
| --- | --- | --- | --- | --- |
| 0 | ✅ `git fetch -q origin && git rebase origin/main`; đọc `docs/phoi-hop.md` trên `origin/main`; sửa dòng của mình | `docs/phoi-hop.md` | | |
| 1 | ✅ Máy chủ: trình độ và "Học tiếp" theo trình độ | `app/Support/KhoaHocChuong.php` (thêm hàm; `hocTiep` dòng 251 đến 292), `app/Http/Controllers/Api/V1/KhoaHocController.php` (`index` dòng 18 đến 26, hàm mới), `routes/api.php` (sau dòng 165) | mục 2; `app/Support/KhoaHoc.php` dòng 66 đến 87 (`luuMucTieu`) | `tests/Feature/LoTrinhHocApiTest.php` (mới) |
| 2 | ✅ Tài khoản mới vào `/app/khoa-hoc` | `config/fortify.php` (dòng 17), nơi tạo tài khoản qua Google nếu có chuyển hướng riêng | mục 3 | thêm vào test đăng ký sẵn có |
| 3 | ✅ **Đẩy lần 1**, chờ CI php xanh | | | CI |
| 4 | ✅ App: thư viện, màn chọn trình độ | `resources/js/app/lib/khoaHoc.ts`, `screens/khoaHoc/ChonTrinhDo.tsx` (mới), `i18n/vi.ts`, `en.ts` (cuối nhóm `khoaHoc`, dòng 1875 của `vi.ts`) | mục 4.1, 4.2 | `screens/khoaHoc/ChonTrinhDo.test.tsx` (mới) |
| 5 | ✅ App: màn Lộ trình | `screens/khoaHoc/KhoaHoc.tsx` | mục 4.3 | `screens/khoaHoc/KhoaHoc.test.tsx` (sửa ca cũ, thêm ca mới) |
| 6 | ✅ App: trang chương | `screens/khoaHoc/ChuongKhoaHoc.tsx` | mục 4.4 | cùng file test |
| 7 | ✅ Thanh điều hướng | `components/ShellL.tsx` (`NAV_L`, dòng 15 đến 20), `i18n` (`khung.loTrinh`) | mục 4.5 | test của `ShellL` sẵn có |
| 8 | ✅ Test trình duyệt | `tests/e2e/lo-trinh-hoc.spec.ts` (mới); `khoa-hoc.spec.ts` chỉ sửa chỗ vỡ vì luồng đổi | mục 5 | CI web |
| 9 | ✅ Tài liệu, **đẩy lần 2**, CI xanh, báo người dùng | mục 6 | | |

**Không làm đợt này:** trình học từng bước; Selbsttest có điểm đạt; ôn câu sai theo chương; thẻ "Học tiếp" ở Hôm nay (file của phiên kia; đường link hiện có ở Hôm nay tự đúng theo `hocTiep` mới); bài kiểm tra xếp lớp; khoá cứng theo thứ tự; đổi màn Lộ trình cũ `/lo-trinh`; đổi ô "Trình độ" ở Cài đặt; khung cũ `Shell.tsx`.

## 1. Quyết định

1. Trình độ là số 1 đến 6 (A1 đến C2), lưu ở `user_courses.placement_level` **của khoá có chương** (`course_chapters.course_id` của chương đầu trong `KhoaHocChuong::cacChuong()`), không phải khoá của `KhoaHoc::hienTai()` (hai khoá có thể khác nhau; ô "Trình độ" ở Cài đặt ghi vào khoá `hienTai` và chỉ tới B2: để nguyên, ghi chú lại).
2. Chỉ nhận cấp có ít nhất một chương đã xuất bản.
3. Khách xem thử: không lưu (trả về như chưa chọn), app không hỏi trình độ, thấy bản đồ từ A1.
4. Khoá mềm (người dùng chốt 19/12): không khoá chương hay phần theo thứ tự. Khoá theo gói giữ nguyên (`KhoaHocChuong::khoa`); mọi chỗ trong đợt này chỉ đọc cờ `locked` của từng chương, không tự suy từ cấp (đợt 1b sẽ cho quản trị mở, khoá từng chương với gói Free).
5. Trạng thái chương tính ở app từ `blocks` và `meta.done`: **xong** (`done >= blocks > 0`), **đang học** (`0 < done < blocks`, hoặc là chương của `meta.next`), còn lại chưa học.

## 2. Máy chủ (bước 1)

### 2.1 `KhoaHocChuong`

- `khoaLoTrinh(): ?stdClass`: dòng `courses` của khoá có chương (`self::cacChuong()->value('course_chapters.course_id')` rồi lấy khoá); không có chương thì null.
- `cacCap(): array`: các cấp có chương, tăng dần (`list<int>`).
- `trinhDo(User $u): ?int`: khách hoặc không có khoá thì null; còn lại `user_courses.placement_level` của khoá đó.
- `datTrinhDo(User $u, int $cap): void`: khách thì thôi; còn lại `KhoaHoc::luuMucTieu($u, $khoa, ['placement_level' => $cap])`.
- `hocTiep(User $u, ?array $goi): ?array` (sửa): 
  1. `$cuoi` = chương của khối đánh dấu gần nhất (như cũ). `$cap` = `self::trinhDo($u)`.
  2. Chương bắt đầu: nếu có `$cuoi` và (`$cap` null hoặc cấp của chương đó `>= $cap`) thì là chương đó; ngược lại nếu `$cap` khác null thì là **chương đầu tiên có `level >= $cap`**; cả hai đều không có thì trả null.
  3. Từ chương bắt đầu trở đi, bỏ chương bị khoá theo gói, lấy phần đầu tiên còn khối chưa xong (đoạn truy vấn cũ, giữ nguyên thứ tự xếp).
  
  Nghĩa là: chưa học gì mà đã chọn B1 thì "Học tiếp" là bài đầu của chương B1 đầu tiên; đang học A1 rồi nâng trình độ lên B1 thì nhảy sang B1; đang học chương B1 mà hạ trình độ xuống A1 thì vẫn tiếp chương đang học (người học tự mở A1 trên bản đồ). Người Free chọn A2 trở lên: mọi chương từ đó bị khoá, trả null.

### 2.2 API

- `GET khoa-hoc`: `meta` thêm `level` (`int|null`, `KhoaHocChuong::trinhDo`) và `levels` (`cacCap()`). `next` như cũ (đã theo luật mới).
- `PUT khoa-hoc/trinh-do`, thân `{"level": 3}`: `level` bắt buộc, số nguyên, `Rule::in(KhoaHocChuong::cacCap())`; không có chương nào thì 404. Gọi `datTrinhDo`, trả `{"data": {"level": 3, "next": {...}|null}}` (khách: `level` null). Middleware `throttle:30,1,khoa-hoc-trinh-do`. Đặt route **trước** các route `khoa-hoc/{ma}` hay ngay sau dòng 165 đều được (mẫu `K[0-9]{2,3}` không khớp `trinh-do`).
- Không đổi `GET khoa-hoc/{ma}`, `{ma}/{phan}`, `xong`, `hom-nay`, `toi`.

### 2.3 Test `LoTrinhHocApiTest.php`

Dựng như `KhoaHocApiTest.php` dòng 12 đến 17 (seed, nhập gói `khoa-hoc` từ `tests/fixtures/lernweb`, `User::factory()`); mẫu có K01 (16 khối) và K03 (2 khối), cả hai cấp 1. Cần chương cấp 2 thì `DB::table('course_chapters')->where('code', 'K03')->update(['level' => 2])`; cần người Premium thì xem cách `KhoaHocApiTest` tạo. Dùng lại `khoiKh`, `xongCaChuong` của file đó nếu Pest cho (hàm toàn cục, đừng khai báo trùng tên).

1. Mặc định: `meta.level` null, `meta.levels` là `[1]`, `meta.next` null.
2. `PUT` level 1: 200, `data.level` 1, `data.next` là `K01` / `S01`; `GET` sau đó `meta.level` 1; dòng `user_courses` thuộc khoá `deutsch-a1-c2`.
3. `PUT` lại level khác: sửa dòng cũ, không tạo dòng thứ hai.
4. Lỗi: thiếu `level`, `0`, `7`, `"a"`, cấp không có chương (2 khi cả hai chương cấp 1): 422. Chưa đăng nhập: 401. Không có chương nào (xoá mềm hết): 404.
5. K03 cấp 2, người Free chọn 2: `next` null. Người Premium chọn 2: `next` là `K03`.
6. Đã xong một khối K01, trình độ null: `next` trong K01 (luật cũ không đổi). Nâng trình độ lên 2 (Premium): `next` sang K03. Đang có khối xong ở K03 (cấp 2), hạ trình độ về 1: `next` vẫn ở K03.
7. Xong hết K01 và K03: `next` null.
8. Khách xem thử (`KhachXemThu`, xem cách `KhoaHocApiTest` giả khách): `PUT` trả 200 với `level` null, không tạo dòng `user_courses`.
9. `GET hom-nay` của người chưa học gì, đã chọn cấp 1: `data.course.next.chapter` là `K01`.

## 3. Tài khoản mới vào Lộ trình (bước 2)

`config/fortify.php` dòng 17 có `'home' => '/app/hom-nay'`. Thêm `'redirects' => ['register' => '/app/khoa-hoc']` (Fortify đọc `fortify.redirects.register` trước `home`). Kiểm: (a) nếu kho có `RegisterResponse` riêng hoặc bắt xác nhận email trước, đặt đích sau bước cuối cùng của đăng ký; (b) tài khoản **mới tạo** qua Google (`grep -rn "DangNhapGoogle" app`) cũng về `/app/khoa-hoc`, tài khoản cũ đăng nhập lại vẫn về `home`. Đăng nhập thường không đổi. Thêm một ca vào test đăng ký sẵn có (`grep -rln "register" tests/Feature`): đăng ký xong chuyển tới `/app/khoa-hoc`; nếu có test Google thì thêm ca tài khoản mới.

## 4. App

### 4.1 `lib/khoaHoc.ts`

- `DanhSachKhoaHoc.meta` thêm `level: number | null`, `levels: number[]`.
- `datTrinhDo(level: number)`: `api.sua<{ data: { level: number | null; next: HocTiep | null } }>('/khoa-hoc/trinh-do', { level })`.
- `type TrangThaiChuong = 'xong' | 'dang' | 'chua'` và `trangThaiChuong(c: ChuongTomTat, done: number, next: HocTiep | null)` theo quyết định 5.
- `capMacDinh(meta, chapters)`: cấp của chương `meta.next`, không có thì `meta.level`, không có thì cấp nhỏ nhất trong `meta.levels`.
- `phanDangHoc(sections, done: Set<string>)`: mã phần đầu tiên (theo thứ tự mảng) còn khối chưa xong; mọi phần xong hoặc không có khối thì null.

### 4.2 `ChonTrinhDo.tsx` (mới)

`<ChonTrinhDo cac={number[]} dangChon={number | null} khoaCap={Set<number>} onXong={(level, next) => void} onHuy?={() => void} />`.

- `<form>` có `<fieldset>` và `<legend>` (`khoaHoc.chonTrinhDo`: "Bạn đang ở trình độ nào?"), dòng phụ (`khoaHoc.chonTrinhDoMoTa`: "Lộ trình sẽ bắt đầu từ cấp bạn chọn. Đổi lại được bất cứ lúc nào."). Mỗi cấp một `<label>` chứa `input type="radio"` thật (chạm tối thiểu 44 px): tên cấp (`TEN_CAP`) in đậm, một dòng mô tả (khoá i18n dưới). Cấp trong `khoaCap` có thêm `DauKhoa` và chữ `khoaHoc.capCanGoi` ("Cần gói Premium"); **vẫn chọn được**.
- Chưa chọn gì thì chọn sẵn `dangChon`, không có thì cấp nhỏ nhất.
- Nút chính `khoaHoc.batDauHoc` ("Bắt đầu học"; khi `dangChon` khác null thì `khoaHoc.luuTrinhDo` "Lưu"), đang gửi thì `disabled`; lỗi: `<p role="alert">` `khoaHoc.khongLuuDuoc` (khoá đã có), giữ lựa chọn. Có `onHuy` thì thêm nút phụ `chung.huy` (dùng khoá huỷ sẵn có, `grep -n "huy:" i18n/vi.ts`).
- Mô tả cấp (vi / en), nhóm `khoaHoc.capMoTa`:
  - 1: "Mới bắt đầu, chưa biết hoặc biết rất ít." / "Just starting: little or no German."
  - 2: "Chào hỏi, giới thiệu, mua bán đơn giản được rồi." / "You can greet, introduce yourself and handle simple shopping."
  - 3: "Nói được về việc hằng ngày, đọc tin nhắn và thông báo ngắn." / "You can talk about everyday life and read short messages and notices."
  - 4: "Trao đổi khá trôi chảy, hiểu ý chính của bài dài." / "You talk fairly fluently and follow the main points of longer texts."
  - 5: "Dùng tiếng Đức trong học tập và công việc." / "You use German for study and work."
  - 6: "Hiểu gần như mọi thứ, muốn diễn đạt thật chính xác." / "You understand almost everything and want precise expression."

### 4.3 `KhoaHoc.tsx`

Giữ: tải `/khoa-hoc`, lọc `?cap=` và `?tuyen=`, `phuChuong`, hằng `LE`, `LINK_VE`. Đổi:

1. Tiêu đề và mô tả: `khoaHoc.tieuDeLoTrinh` ("Lộ trình học"), `khoaHoc.moTaLoTrinh` ("Học theo thứ tự từng chương của cấp bạn chọn. Mỗi chương có ba bài, phát âm, văn hoá, bốn kỹ năng và bài tự kiểm."). Giữ khoá `khoaHoc.tieuDe` cho chỗ khác đang dùng; `useTitle` dùng khoá mới.
2. **Hỏi trình độ**: khi không phải khách (`useTaiKhoan().guest` không bật), `meta.level === null` và `Object.keys(meta.done).length === 0`: chỉ hiện đầu trang và `<ChonTrinhDo>` (không hiện danh sách). Chọn xong: `taiLai()` của `useApi`, bỏ `?cap` khỏi địa chỉ. Người đã có tiến độ mà chưa chọn trình độ: không chặn, hiện bản đồ, có nút "Chọn trình độ".
3. **Khối đầu bản đồ** (thay khối "Học tiếp" cũ, dòng 61 đến 72): 
   - dòng `khoaHoc.trinhDoCuaBan` ("Trình độ của bạn: {cap}") kèm nút phụ `khoaHoc.doiTrinhDo` ("Đổi"); chưa chọn thì nút `khoaHoc.chonTrinhDoNut` ("Chọn trình độ"). Bấm: hiện `<ChonTrinhDo onHuy>` ngay tại chỗ (`useState`), đưa focus vào `legend`/radio đầu; xong hoặc huỷ thì đóng và trả focus về nút.
   - có `meta.next`: `NutLink chinh` tới `/khoa-hoc/{chapter}/{section}`, chữ `khoaHoc.hocTiepDong` (khoá đã có: mã và tên), phía trên là tên chương của `next` (`lang="de"`).
   - không có `next`, đã chọn cấp và mọi chương có `level >= meta.level` đều `locked`: đoạn `khoaHoc.capBiKhoa` ("Các chương từ {cap} trở lên thuộc gói Premium.") kèm `NutLink` tới `/goi` (`khoaHoc.xemGoi`, hoặc khoá "xem gói" đã có); nếu còn chương không khoá thì thêm link `khoaHoc.xemChuongMo` ("Xem các chương đang mở") đặt `?cap=` về cấp nhỏ nhất có chương không khoá. Không viết cứng "A1": đợt 1b cho quản trị mở, khoá từng chương.
   - không có `next`, không bị khoá, có tiến độ: `khoaHoc.hocHet` ("Bạn đã học hết các chương đang mở.").
4. **Tab cấp**: `capChon` khi địa chỉ không có `?cap` là `TEN_CAP[capMacDinh(...)]` (trước đây là mọi cấp). `LocChip` giữ lựa chọn "mọi cấp" (`tatCa`); để phân biệt "mọi cấp" với "chưa chọn", dùng `?cap=tat-ca` cho mọi cấp. Chỉ hiện chip của cấp có trong `meta.levels`.
5. **Dòng chương**: `ketQua` = `khoaHoc.daXong` ("Đã xong") khi xong; `khoaHoc.dangHoc` + số khối ("Đang học · {x}/{n} mục") khi đang học; chưa học thì null. `dat` như cũ. `<li>` của chương `meta.next` có `aria-current="step"` và một lớp nền nhẹ sẵn có của mẫu L (ví dụ `bg-sunken`; chọn lớp đã dùng ở màn khác, kiểm tương phản bằng bước `tương phản` của CI).
6. Bộ lọc tuyến chủ đề: giữ, bọc trong `<details>` với `summary` `khoaHoc.locTheoChuDe` ("Lọc theo chủ đề") để bản đồ gọn; đang lọc (`tuyenChon` khác rỗng) thì `open`.
7. Link "Về Hôm nay" ở đầu màn: bỏ (màn này giờ là mục chính trên thanh điều hướng). Khoá `khoaHoc.veHomNay` để nguyên trong i18n.

### 4.4 `ChuongKhoaHoc.tsx`

- `dang = phanDangHoc(c.sections, xong)`. Dưới `ThanhTienDo`: có `dang` thì `NutLink chinh` tới phần đó, chữ `khoaHoc.hocTiepPhan` ("Học tiếp: {ten}", tên là `lesson_code · title_de` như dòng danh sách; chưa xong khối nào thì `khoaHoc.batDauChuong` "Bắt đầu chương"); mọi khối đã xong thì `khoaHoc.chuongXong` ("Bạn đã học xong chương này.") kèm `NutLink` sang chương sau (`c.next`) nếu có.
- Dòng phần: `ketQua` = "Đã xong" khi đủ; phần `dang` là `khoaHoc.dangHoc` kèm `x/n`; còn lại như cũ. `<li>` của phần `dang` có `aria-current="step"`.
- Không đổi `PhanKhoaHoc.tsx`.

### 4.5 `ShellL.tsx`

`NAV_L`: thêm `{ to: '/khoa-hoc', khoa: 'khung.loTrinh', icon: Route }` (biểu tượng `Route` của `lucide-react`; không có thì `Map`) **ngay sau Hôm nay**; bỏ `'/khoa-hoc'` khỏi `cung` của Hôm nay (giữ `'/lo-trinh'`). `khung.loTrinh`: "Lộ trình" / "Path" (kiểm `khung` chưa có khoá trùng tên; có thì dùng `khung.loTrinhHoc`). Thanh dưới của điện thoại thành 5 mục: kiểm ở bề rộng 360 px không tràn, không xuống dòng, vùng chạm mỗi mục đủ 44 px; chật thì giảm khoảng cách hoặc cỡ chữ nhãn bằng lớp sẵn có, không ẩn mục nào. Sửa test của `ShellL` đang đếm 4 mục. Không sửa `Shell.tsx` (khung cũ đang được dọn).

## 5. Test app và trình duyệt

- `ChonTrinhDo.test.tsx`: hiện đủ các cấp trong `cac` kèm mô tả; chọn sẵn `dangChon` hoặc cấp nhỏ nhất; cấp trong `khoaCap` có nhãn Premium và vẫn chọn được; gửi gọi `PUT /khoa-hoc/trinh-do` đúng thân và gọi `onXong`; máy chủ lỗi thì có `role="alert"`, nút bật lại, lựa chọn còn; nút huỷ gọi `onHuy`; `jest-axe` không lỗi (theo cách các test màn khác làm).
- `KhoaHoc.test.tsx`: (a) chưa chọn, chưa học: chỉ thấy câu hỏi trình độ, không thấy chương; (b) khách: không hỏi, thấy A1; (c) đã chọn B1, `next` ở K25: tab mặc định B1, nút "Học tiếp" đúng link, dòng K25 có `aria-current`; (d) `?cap=tat-ca` thấy mọi cấp; (e) Free chọn A2, mọi chương từ A2 khoá: thấy đoạn khoá kèm link gói và link về cấp còn chương mở; một chương A2 không khoá thì nó là `next` bình thường; (f) có tiến độ, chưa chọn: thấy bản đồ và nút "Chọn trình độ"; (g) đổi trình độ: mở, lưu, tải lại, focus về nút; (h) trạng thái "Đã xong", "Đang học"; (i) trang chương: nút "Học tiếp: …", phần đang học có `aria-current`, chương xong có câu chúc và link chương sau. Sửa các ca cũ đang trông vào "mặc định thấy mọi cấp" và link "Về Hôm nay".
- `tests/e2e/lo-trinh-hoc.spec.ts` (dựng như `khoa-hoc.spec.ts`: dòng 9 đến 38 về `storageState`, bắt lỗi console, đăng nhập; nếu cần người học chưa có tiến độ và chưa chọn trình độ thì thêm **tài khoản thử kế tiếp** ở `NguoiHocThuSeeder` và cập nhật số đếm trong `NguoiHocThuSeederTest`): mở app → bấm "Lộ trình" trên thanh điều hướng → thấy câu hỏi trình độ → chọn A1 → "Bắt đầu học" → thấy bản đồ A1 và "Học tiếp" → bấm → tới trang phần `K01/S01` → quay lại Lộ trình, đổi trình độ → tải lại trang vẫn giữ. Chạy thêm axe ở màn chọn trình độ và bản đồ như các spec khác; chụp ở 360 px để xem thanh dưới 5 mục.
- `khoa-hoc.spec.ts`, `nghe-khoa-hoc.spec.ts`: chỉ sửa chỗ vỡ (tài khoản thử của hai spec đó có thể gặp câu hỏi trình độ: tài khoản đã có tiến độ thì không gặp; chưa có thì cho spec chọn A1 trước, hoặc đặt sẵn `placement_level` trong seeder của tài khoản đó).

## 6. Tài liệu và báo người dùng (bước 9)

- `docs/lo-trinh-hoc.md`: dòng đợt 1 ghi ngày xong.
- `docs/huong-dan-lam-viec.md`: thêm cuối mục bản đồ code một đoạn "Lộ trình học đợt 1" (trình độ lưu ở đâu, luật `hocTiep`, API `khoa-hoc/trinh-do`, `ChonTrinhDo`, `?cap=tat-ca`).
- `CLAUDE.md`: sửa câu về lộ trình học ở cuối mục "Việc đang làm" (đợt 1 xong trên nhánh, chưa lên `main`).
- `docs/phoi-hop.md`: dòng của mình (nhánh `work/lo-trinh-hoc`, file giữ, đã sửa `ShellL.tsx`).
- Đánh dấu ✅ trong bảng việc; ghi chỗ làm khác vào cuối file này.

**Báo người dùng (tiếng Việt, ngắn):** đã có gì để thử (mục Lộ trình, chọn trình độ, Học tiếp, trạng thái chương, tài khoản mới vào thẳng Lộ trình), CI ra sao, chỗ nào làm khác file việc, bốn câu hỏi ở cuối `docs/lo-trinh-hoc.md` (nhất là khoá mềm hay cứng và người Free chọn A2 trở lên), rồi hỏi ở đoạn cuối: có đưa nhánh `work/lo-trinh-hoc` lên `main` (web thật deploy bản mới) không.

## Ghi chú khi làm

- Mục 3: `config/fortify.php` đã có mảng `redirects` (với `'register' => null`) ở dưới, đè lên khoá thêm ở trên: đặt `'register' => '/app/khoa-hoc'` vào mảng có sẵn. Google: `GoogleController` dùng `$user->wasRecentlyCreated` (tài khoản vừa tạo vào `/app/khoa-hoc`, tài khoản cũ vẫn `intended('/app')`). Sửa các test đăng ký đang trông vào `/app/hom-nay` (`PhapLyTest`, `TranDangKyTest`, `XoaTaiKhoanTest`, `NgonNguTest`) và ba ca Google tạo người mới.
- Mục 4.3: nút ở khối "Học tiếp" chỉ ghi "Học tiếp" (khoá `khoaHoc.hocTiep`), tên chương nằm ở dòng phía trên; câu `hocTiepDong` ("Khoá học: học tiếp …") để cho dòng ở Hôm nay. Khối "Học tiếp" luôn có (tiêu đề h2) để chứa dòng trình độ và nút đổi. Dòng chương đang học dùng nền `bg-tim-tint` (lớp nền mục đang chọn của thanh điều hướng). Link "Về Hôm nay" bỏ; trang chương có link "Về lộ trình" (khoá mới `khoaHoc.veLoTrinh`).
- Mục 4.2: kiểm axe chạy ở e2e (unit test của kho không có axe).
- Mục 5: thêm tài khoản thử 45; tài khoản 39 (`khoa-hoc.spec.ts`) cũng đặt lại `placement_level` mỗi lần chạy và spec bấm "Bắt đầu học" trước.
