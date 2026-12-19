# Lộ trình học đợt 1c: bản đồ theo chặng và giai đoạn, trang chương theo bốn giai đoạn

Viết 19/12/2026 cho Opus. Lộ trình: `docs/lo-trinh-hoc.md`. Nhánh `work/lo-trinh-hoc` (đợt 1 đã xong trên nhánh, CI xanh ở `42b32742`, chưa lên `main`).

Người dùng 19/12, 15:14: hai màn của đợt 1 (danh sách chương, trang chương) "chưa tạo cảm giác học theo từng giai đoạn". Đã vẽ lại trên bản mẫu và người dùng **chốt** 15:19. Đợt này sửa đúng hai màn đó cho giống bản mẫu. Chọn trình độ, API trình độ, thanh điều hướng, luật "Học tiếp": **không đổi**.

**Cuối đợt không đưa lên `main`**: đẩy nhánh, CI xanh, báo người dùng và hỏi.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và file ở cột "Đọc". **Không mở artifact mẫu** (mọi thứ cần đã tả ở mục 3, 4). Không đọc lại file việc đợt 1.
2. File phiên Giao diện L đang giữ, **không sửa, chỉ import**: `components/ThuVienL.tsx`, `screens/luyenTap/chung.tsx` (`NutLink`, `LOP_NUT_CHINH`, `LOP_NUT_PHU`), `HomNay*.tsx`, `ChayBai.tsx`, `LamBai.tsx`. Đầu lượt đọc lại `docs/phoi-hop.md` trên `origin/main`.
3. File dùng chung (`i18n/vi.ts`, `en.ts`): chỉ thêm ở cuối nhóm `khoaHoc`; không chạy prettier cả file (file mới thì chạy).
4. Chỉ dùng token của mẫu L (`design/tokens.css`, chỉ đọc): `bg-box text-on-box` (khối đầu nền tối), `bg-nhan text-on-nhan` (điểm nhấn), `bg-tim text-on-tim`, `bg-tim-tint`, `bg-sunken`, `bg-sheet`, `border-line`, `border-line-strong`, `text-ink-2`, `shadow-sheet`, `rounded-md`/`lg`/`pill`, `text-label`/`title`/`headline`. Không màu mới, không viên tròn trang trí ngoài các chấm của đường đi tả dưới đây, không dùng `text-pen` cho chữ.
5. Trước khi đẩy: `npx tsc --noEmit`, `npx eslint` và `npx vitest run --maxWorkers=1` cho file đụng tới; PHP kiểm bằng CI (`python3 tools/ci/xem_ci.py --cho`, job web khoảng 25 phút: đẩy một lần cho cả máy chủ và app).

### Bảng việc

| # | Việc | Sửa | Đọc | Test |
| --- | --- | --- | --- | --- |
| 0 | ✅ Rebase theo `main`, đọc `docs/phoi-hop.md`, sửa dòng của mình | `docs/phoi-hop.md` | | |
| 1 | ✅ Máy chủ: vị trí của chương trong chặng | `app/Support/KhoaHocChuong.php` (hàm mới), `KhoaHocController.php` (`show`) | mục 2 | thêm ca vào `tests/Feature/LoTrinhHocApiTest.php` |
| 2 | ✅ Thư viện và đường đi dùng chung | `resources/js/app/lib/khoaHoc.ts`, `screens/khoaHoc/DuongDi.tsx` (mới), `i18n` | mục 3.1, 3.2 | `lib/khoaHoc.test.ts` (mới, hàm thuần) |
| 3 | ✅ Màn Lộ trình | `screens/khoaHoc/KhoaHoc.tsx` | mục 3.3 | `KhoaHoc.test.tsx` (nhóm "Lộ trình") |
| 4 | ✅ Trang chương | `screens/khoaHoc/ChuongKhoaHoc.tsx` | mục 4 | `KhoaHoc.test.tsx` (nhóm "Một chương") |
| 5 | ✅ Test trình duyệt | `tests/e2e/lo-trinh-hoc.spec.ts`, `khoa-hoc.spec.ts`, `nghe-khoa-hoc.spec.ts` (chỉ chỗ vỡ) | mục 5 | CI web |
| 6 | ✅ Tài liệu, đẩy, CI xanh, báo người dùng | mục 6 | | |

**Không làm đợt này:** trình học từng bước (đợt 2); điểm đạt của Selbsttest (đợt 3); chương mở, khoá với Free (đợt 1b, file riêng); mô tả riêng cho từng giai đoạn A1.1 … C2.2 (chưa có nội dung, xem quyết định 3); thời lượng từng bài (dữ liệu không có); Hôm nay.

## 1. Quyết định

1. Từ dùng trên giao diện: **chặng** = cấp (A1 … C2, 6 chặng); **giai đoạn** = nửa cấp (`sublevel`: A1.1, A1.2 …, dữ liệu thật có đúng 12 giai đoạn, mỗi giai đoạn 6 chương); trong một chương cũng có bốn **giai đoạn** theo loại phần (mục 4). Chương thiếu `sublevel` thì cả cấp là một giai đoạn.
2. Bản đồ chỉ hiện **một chặng mỗi lần** (`?cap=A1`); bỏ lựa chọn "mọi cấp" (`?cap=tat-ca` coi như không có `?cap`).
3. Tên chặng và câu "về đích" của chặng là chữ cố định trong i18n (mục 3.2). Giai đoạn chưa có mô tả riêng: dòng phụ tự tính (số chương, số giờ). Câu ở mốc cuối giai đoạn là câu chung. (Bản mẫu có mô tả viết tay cho A1; khi người dùng có đủ nội dung 12 giai đoạn sẽ thêm sau.)
4. Khoá mềm: chấm "chưa học" vẫn là link vào được. Chương khoá theo gói: chấm có dấu khoá, vẫn là link (trang chương tự hiện màn khoá như cũ).
5. Không thêm bảng, cột, migration.

## 2. Máy chủ (bước 1)

`GET khoa-hoc/{ma}` thêm vào `meta` (giữ `meta.done`):

- `position`: `{"index": 1, "total": 12, "stage": 1, "stages": 2}`: thứ tự của chương trong các chương đã xuất bản cùng `level` (theo thứ tự của `cacChuong()`), số chương của cấp, giai đoạn thứ mấy (thứ tự của `sublevel` trong các `sublevel` khác nhau của cấp, theo thứ tự xuất hiện; `sublevel` null: 1) và số giai đoạn của cấp (ít nhất 1).
- `after`: `{"code": "K02", "title_de": "…"}` của chương kế (chính là `data.next`), không có thì `null`.

Viết thành `KhoaHocChuong::viTri(object $c): array` (một truy vấn lấy `code, level, sublevel, title_de` của các chương cùng cấp và chương kế). Test thêm vào `LoTrinhHocApiTest.php`: K01 và K03 cùng cấp 1 → K01 `index` 1, `total` 2, `after.code` `K03`; K03 `after` null; đặt `sublevel` khác nhau (`A1.1`, `A1.2`) → `stage` 1 và 2, `stages` 2; `sublevel` null cả hai → `stage` 1, `stages` 1; đổi K03 sang cấp 2 → mỗi chương `total` 1. Chương khoá theo gói vẫn 403 như cũ (không lộ `meta`).

## 3. Màn Lộ trình (`KhoaHoc.tsx`)

### 3.1 `lib/khoaHoc.ts` (hàm thuần, có test)

- `ChuongChiTiet.meta` thêm `position: { index: number; total: number; stage: number; stages: number }` và `after: { code: string; title_de: string } | null`.
- `chiaGiaiDoan(chapters: ChuongTomTat[])`: gom các chương **của một cấp** theo `sublevel`, giữ thứ tự; trả `{ ten: string | null; ds: ChuongTomTat[]; gio: number }[]` (`gio` = tổng `hours`, bỏ null).
- `trangThaiPhan(sections, done: Set<string>)`: cho mỗi phần `'xong' | 'dang' | 'chua'` (`dang` = phần của `phanDangHoc`; phần không có khối: `xong` nếu đứng trước phần đang học, không thì `chua`).
- `NHOM_PHAN: Record<LoaiPhan, 1 | 2 | 3 | 4>`: `overview` 1; `lesson` 2; `pronunciation`, `culture`, `skills` 3; `selftest` 4. Loại lạ: 3.
- `gomBuoc(blocks, done)`: gộp các khối **liền nhau cùng `kind`** thành một bước `{ kind, tt: 'xong' | 'dang' | 'chua' }` (xong khi mọi khối của bước xong; `dang` = bước đầu tiên chưa xong).
- Bỏ `capMacDinh` nhánh "mọi cấp" nếu có; giữ `trangThaiChuong`, `phanDangHoc`.

### 3.2 i18n (cuối nhóm `khoaHoc`, vi / en)

- `capTen`: 1 "Người mới bắt đầu" / "Beginner"; 2 "Sơ cấp" / "Elementary"; 3 "Trung cấp" / "Intermediate"; 4 "Trung cấp cao" / "Upper intermediate"; 5 "Cao cấp" / "Advanced"; 6 "Thành thạo" / "Proficient".
- `capVeDich`: 1 "Bạn hiểu và dùng được những câu quen thuộc hằng ngày, tự giới thiệu và hỏi đáp đơn giản."; 2 "Bạn trao đổi được về những việc quen thuộc: gia đình, mua sắm, công việc, nơi ở."; 3 "Bạn xoay xở được trong hầu hết tình huống khi đi lại, học tập, làm việc bằng tiếng Đức."; 4 "Bạn nói chuyện trôi chảy với người bản xứ và hiểu ý chính của bài viết phức tạp."; 5 "Bạn dùng tiếng Đức linh hoạt trong học tập, công việc và đời sống xã hội."; 6 "Bạn hiểu gần như mọi thứ nghe và đọc được, diễn đạt trôi chảy và chính xác." (tiếng Anh: dịch sát nghĩa.)
- `changThu` "Chặng {x} trên {n}"; `changTomTat` "{g} giai đoạn · {c} chương · khoảng {h} giờ học"; `cacChang` "Các chặng"; `changNhan` "Chặng {cap}"; `changCanGoi` "Chặng {cap}, cần gói Premium".
- `giaiDoan` "Giai đoạn {n} · {ten}" (không có `ten`: `giaiDoanSo` "Giai đoạn {n}"); `giaiDoanPhu` "{c} chương · khoảng {h} giờ"; `giaiDoanXong` "{x}/{c} chương"; `xemChuong` "Xem {c} chương {dau} đến {cuoi}".
- `dangODay` "Bạn đang ở đây · chương {n}"; `baiThu` "Bài {x} trên {n}"; `xemChuongNut` "Xem chương"; `mocGiaiDoan` "Mốc {n} · Xong giai đoạn {ten}"; `mocPhu` "Học xong {c} chương của giai đoạn này."; `veDichChang` "Về đích {cap}"; `sangChang` "Sang chặng {cap}"; `changCuoi` "Đây là chặng cuối của lộ trình."
- Trang chương: `veChang` "Chặng {cap} · giai đoạn {n}"; `chuongThu` "Chương {x} trên {n}"; `xongBai` "Xong {x} trên {n} bài"; `dangOGiaiDoan` "đang ở giai đoạn {n}"; `nhomPhan.1` "Khởi động" / `nhomPhanPhu.1` "Biết chương này dạy gì"; `.2` "Học bài mới" / "{n} bài, mỗi bài đi từ mục tiêu tới bài tập"; `.3` "Luyện thêm" / "Phát âm, văn hoá, bốn kỹ năng"; `.4` "Về đích" / "Tự kiểm cuối chương"; `nhomPhanTen` "Giai đoạn {n} · {ten}"; `dangODayBai` "Bạn đang ở đây"; `hocTiepBuoc` "Học tiếp: bước {x} · {ten}"; `sauChuong` "Sau chương này".
- Tên bước theo loại khối, `buoc.<kind>`: `goals` "Mục tiêu", `vocab` "Từ vựng", `dialog` "Hội thoại", `grammar` "Ngữ pháp", `exercises` "Bài tập", `text` "Bài đọc", `reading` "Đọc", `listening` "Nghe", `script` "Lời thoại", `writing` "Viết", `speaking` "Nói", `khac` "Phần khác". Trước khi thêm: `grep -n "goals\|vocab" resources/js/app/i18n/vi.ts`; đã có nhãn loại khối thì dùng lại, và lấy đúng danh sách `kind` từ `app/Support/NhapLernweb/GoiKhoaHoc.php` (loại không có tên: `khac`).

### 3.3 Bố cục (từ trên xuống)

Giữ nguyên: tải `/khoa-hoc`, nhánh "người mới chỉ thấy `ChonTrinhDo`", nhánh chưa có chương, `khoaCap`, lọc `?tuyen=`.

**A. Khối đầu nền tối** (`<section aria-label={cacChang}>`, `bg-box text-on-box`, lề như `LE`, không bo góc, tràn hết chiều ngang):

1. Hàng đầu: `<h1>` "Lộ trình học" (cỡ `text-title` hoặc `headline`), bên phải nút "Đổi trình độ" / "Chọn trình độ" (chữ màu `text-nhan`, cao 44 px; khách: không có). Bấm thì `ChonTrinhDo` hiện **ngay dưới khối đầu** trên nền thường (không nằm trong nền tối); hành vi focus như đợt 1.
2. **Thanh chặng**: một hàng các nút tròn 44 px, mỗi cấp trong `meta.levels` một nút, nối nhau bằng vạch ngang 2 px (`aria-hidden`). Nút của chặng đang xem: `bg-nhan text-on-nhan`, `aria-current="true"`; các nút khác: viền `border-on-box/50`, chữ `text-on-box`. Cấp trong `khoaCap`: thêm dấu khoá nhỏ ở góc trên phải và `aria-label` `changCanGoi` (cấp thường: `changNhan`). Bấm: đặt `?cap=<tên cấp>`. Sáu nút phải vừa bề rộng 360 px (vạch nối co lại, `flex: 1; min-width: 4px`).
3. Ba dòng: `changThu` (thứ tự của chặng đang xem trong `meta.levels`), tên đậm "`A1 · Người mới bắt đầu`" (`TEN_CAP` + `capTen`), `changTomTat` tính từ các chương của chặng.

Chặng đang xem = `?cap` hợp lệ, không thì `capMacDinh`.

**B. Các giai đoạn của chặng** (`chiaGiaiDoan`; áp lọc tuyến lên `ds`, giai đoạn hết chương thì ẩn; không còn giai đoạn nào: câu `khongKhop`):

- Giai đoạn **mở sẵn** = giai đoạn chứa chương của `meta.next` (nếu chương đó thuộc chặng đang xem), không thì giai đoạn đầu. Các giai đoạn khác là `<details>` đóng (mở được), nền `bg-sunken`, bo `rounded-lg`: `<summary>` cao tối thiểu 44 px gồm `<h2>` `giaiDoan`, bên phải `giaiDoanXong` (xong hết: "Đã xong"), dòng phụ `giaiDoanPhu`, và chữ `xemChuong` (mã chương đầu, cuối). Giai đoạn mở sẵn cũng là `<details open>` cùng cấu trúc nhưng không nền, để bàn phím và trình đọc màn hình dùng như nhau.
- Trong giai đoạn: `<ol>` **đường đi dọc** (thành phần `DuongDi.tsx`, mục 3.4), mỗi chương một mục, số thứ tự là vị trí của chương **trong chặng** (1 … 12, không đếm lại ở giai đoạn 2):
  - **Chương của `meta.next`**: chấm `dang` và **thẻ "Bạn đang ở đây"** (`aria-current="step"` trên `<li>`): thẻ `bg-sheet border border-ink rounded-lg shadow-sheet`, bên trong lần lượt: nhãn nhỏ đậm `dangODay` (chữ hoa bằng `uppercase`, `text-ink-2`); tên chương `title_de` (`lang="de"`, đậm, `text-title`); dòng phụ (`code` · `title_en` · giờ); **thanh các bài** (mỗi phần của chương một đoạn: xong `bg-tim`, đang học `bg-nhan`, chưa `bg-line`; `role="img"` kèm `aria-label` `xongBai`); dòng `baiThu` + tên phần đang học (`lang="de"`); hai nút: `NutLink chinh` "Học tiếp" tới `/khoa-hoc/{chapter}/{section}` và `NutLink` `xemChuongNut` tới `/khoa-hoc/{chapter}`. Thanh các bài và `baiThu` lấy từ `useApi<ChuongChiTiet>` thứ hai, đường `/khoa-hoc/${meta.next.chapter}` (null khi không có `next`); đang tải hoặc lỗi thì ẩn hai dòng đó, thẻ vẫn hiện.
  - Chương xong: chấm `xong`; đang học dở mà không phải `next`: chấm số, dòng phụ thêm `dangHoc` (x/n); chưa học: chấm số. Mỗi mục là `<a>` tới `/khoa-hoc/{code}` cao tối thiểu 44 px: tên `title_de` đậm, dòng phụ `code · title_en · {h} giờ`. Chương khoá: chấm có `DauKhoa`, dòng phụ thêm chữ khoá sẵn có (`goi.khoa`).
  - Cuối `<ol>`: **mốc** (chấm `moc`): `mocGiaiDoan` đậm, `mocPhu`. Mọi chương của giai đoạn xong thì chấm mốc thành `xong`.
- Đoạn nối giữa hai chấm: `bg-tim` nếu chương phía trên đã xong, không thì `bg-line`.

**C. Ô cuối chặng** (viền đứt `border border-dashed border-line-strong rounded-lg`): vòng tròn ghi tên chặng kế; `veDichChang` đậm; câu `capVeDich` của chặng đang xem; nút phụ `sangChang` đặt `?cap=` chặng kế (chặng kế nằm trong `khoaCap`: thêm dòng `capBiKhoa` với link `/goi` như đợt 1). Chặng cuối: `changCuoi`, không nút.

**D.** `<details>` "Lọc theo chủ đề" (giữ như đợt 1) đặt sau ô cuối chặng.

Bỏ khỏi màn: `LocChip` cấp, khối "Học tiếp" riêng của đợt 1 (nút Học tiếp giờ nằm trong thẻ "Bạn đang ở đây"), các `<section>` theo cấp, `DongThuVien`. Trường hợp không có `next`: nếu chặng của trình độ bị khoá hết thì hiện đoạn `capBiKhoa` (kèm link gói và "Xem các chương đang mở") ngay dưới khối đầu; học hết thì câu `hocHet` ở đó.

### 3.4 `DuongDi.tsx` (mới)

- `ChamDuong({ loai, nhan })`: `loai` `'xong' | 'dang' | 'chua' | 'moc' | 'khoa'`, vuông 30 px, `aria-hidden`: `xong` tròn `bg-tim text-on-tim` có dấu tích (lucide `Check`); `dang` tròn `bg-nhan text-on-nhan` kèm vòng `ring-4 ring-tim-tint`, chữ `nhan`; `chua` tròn `bg-sheet border border-line-strong text-ink-2`, chữ `nhan`; `moc` bo `rounded-md`, viền đứt, biểu tượng lucide `Flag`; `khoa` như `chua` với `DauKhoa`.
- `MucDuong({ loai, nhan, noi, cuoi, dangO, children })`: một `<li className="flex gap-3">`: cột trái là chấm rồi đoạn nối (`w-[3px] flex-1 rounded-pill`, màu theo `noi: 'dam' | 'nhat'`, `cuoi` thì không có đoạn nối); cột phải `min-w-0 flex-1 pb-3` chứa `children`; `dangO` đặt `aria-current="step"`.
- Trạng thái phải đọc được bằng chữ, không chỉ bằng màu: mục xong có chữ ẩn (`sr-only`) "Đã xong" hoặc nhãn hiện; mục đang học có thẻ.

## 4. Trang chương (`ChuongKhoaHoc.tsx`)

Giữ: tải `/khoa-hoc/{ma}`, màn khoá, màn lỗi, `xong` (tập mã khối), thanh chương trước, sau ở cuối trang nếu đang có.

**A. Khối đầu nền tối** (`bg-box text-on-box`): link về `veChang` (tới `/khoa-hoc?cap=<cấp>`, mũi tên `ChevronLeft`, chữ `text-nhan`, cao 44 px); dòng nhỏ `chuongThu` (`meta.position`) · `code` · giờ; `<h1 lang="de">` tên chương; mô tả (`title_en` hoặc dòng sẵn có của trang); **thanh các bài** (mỗi phần một đoạn cao 8 px: xong `bg-nhan`, đang học `bg-on-box`, chưa `bg-on-box/30`; `role="img"` + `aria-label`); dòng `xongBai` · `dangOGiaiDoan` (nhóm của phần đang học; học hết: `chuongXong`).

**B. Đường đi** (`<ol>`, một danh sách liền cho cả chương): duyệt các phần theo thứ tự, mỗi khi `NHOM_PHAN` đổi thì chèn một **dòng đầu giai đoạn** (`<li>` không chấm, chỉ có đoạn nối ở cột trái): `<h2>` `nhomPhanTen` (chữ hoa, `text-label`, đậm, `text-ink-2`) và dòng phụ `nhomPhanPhu` (nhóm 2: `{n}` = số phần `lesson`). Nhóm không có phần thì không hiện.

- Phần xong: chấm `xong`, link tới phần, bên phải chữ "Đã xong".
- **Phần đang học** (`phanDangHoc`): chấm `dang` (nhãn: chữ cái cuối của `lesson_code` nếu có, không thì số thứ tự) và thẻ như ở bản đồ: nhãn `dangODayBai` (thêm "· bài B" nếu có chữ cái); tên phần (`lang="de"`); `title_en`; **hàng bước** từ `gomBuoc` (mỗi bước một nhãn `rounded-pill`, `flex-wrap`, chữ không xuống dòng: xong `bg-tim text-on-tim`, đang `bg-nhan text-on-nhan`, chưa `bg-sunken text-ink-2`; `role="img"` + `aria-label` "Bước x trên n: tên"); `NutLink chinh` `hocTiepBuoc` (bước đang học) tới trang phần `/khoa-hoc/{ma}/{phần}`; phần không có khối thì nút chỉ ghi "Học tiếp".
- Phần chưa học: chấm `chua` (nhãn chữ cái bài hoặc số), link, dòng phụ `title_en` · `loaiPhan`.
- Phần `selftest`: chấm `moc` (xong thì `xong`).
- Mục cuối không có đoạn nối.

**C. Ô "Sau chương này"** (viền đứt): `sauChuong`, rồi `meta.after` thành link "`K02 · tên`" tới chương kế; không có thì ẩn. Chương đã học hết: thêm câu `chuongXong` và `NutLink chinh` sang chương kế ở đầu ô.

Bỏ khỏi trang: `ThanhTienDo` và nút "Học tiếp: …" riêng của đợt 1 (đã nằm trong thẻ), danh sách `DongThuVien`.

## 5. Test

- `lib/khoaHoc.test.ts`: `chiaGiaiDoan` (hai giai đoạn, `sublevel` null gom một, tổng giờ bỏ null, giữ thứ tự); `trangThaiPhan` (phần không khối trước và sau phần đang học; học hết; chưa học gì); `gomBuoc` (gộp bốn khối `exercises`, bước đang học, mọi bước xong); `NHOM_PHAN`.
- `KhoaHoc.test.tsx`, nhóm Lộ trình (dữ liệu giả thêm `sublevel` hai giai đoạn và `GET /khoa-hoc/K01` cho thẻ): thanh chặng có đủ nút, nút đang xem `aria-current`, cấp khoá có `aria-label` Premium; bấm nút chặng đổi `?cap` và danh sách; ba dòng tóm tắt đúng số; giai đoạn chứa `next` mở, giai đoạn kia đóng và mở được; thẻ "Bạn đang ở đây" có `aria-current="step"`, thanh các bài đúng nhãn, hai nút đúng link; thẻ vẫn hiện khi `GET /khoa-hoc/K01` lỗi (không có thanh bài); chương xong, chương khoá; mốc cuối giai đoạn; ô cuối chặng và nút sang chặng kế; chặng cuối; lọc tuyến; không có `next`: bị khoá hết, học hết; `?cap=tat-ca` rơi về chặng mặc định. Giữ các ca chọn trình độ của đợt 1 (sửa chỗ trông vào `LocChip`, khối "Học tiếp" cũ).
- Nhóm Một chương: khối đầu đúng `chuongThu`, link về đúng `?cap`; bốn dòng đầu giai đoạn theo thứ tự, nhóm thiếu phần thì không có dòng đầu; phần đang học có thẻ, hàng bước gộp đúng, nút đúng link và chữ; phần xong, phần `selftest`; ô "Sau chương này" có và không có `after`; học hết chương.
- e2e `lo-trinh-hoc.spec.ts`: sau khi chọn A1 thấy thanh chặng, thẻ "Bạn đang ở đây", bấm "Học tiếp" vào bài; bấm "Xem chương" thấy bốn giai đoạn; axe hai nền và không tràn ngang ở 360 px cho cả hai màn (thanh chặng sáu nút). `khoa-hoc.spec.ts`, `nghe-khoa-hoc.spec.ts`: sửa chỗ đang bấm chip cấp hoặc tìm dòng chương theo cách cũ.

## 6. Tài liệu và báo người dùng

- `docs/lo-trinh-hoc.md`: dòng đợt 1c ghi ngày xong. `docs/huong-dan-lam-viec.md`: sửa đoạn "lộ trình học đợt 1" (bản đồ theo chặng và giai đoạn, `DuongDi.tsx`, `meta.position`, `meta.after`, không còn `?cap=tat-ca`). `CLAUDE.md`, `docs/phoi-hop.md`. Đánh dấu ✅, ghi chỗ làm khác vào cuối file.

**Báo người dùng (ngắn):** hai màn đã theo bản mẫu; chỗ khác bản mẫu (mô tả giai đoạn và câu ở mốc là câu chung, chưa có thời lượng từng bài, "đạt 85%" để đợt 3); CI; rồi hỏi ở đoạn cuối có đưa nhánh `work/lo-trinh-hoc` lên `main` không, hay làm tiếp đợt 1b trước.

## Ghi chú khi làm

- Mục 3.3: khối đầu không còn dòng "Trình độ của bạn: …" (bản mẫu chỉ có nút "Đổi trình độ"); chặng đang xem ghi ở dòng "A1 · Người mới bắt đầu". Ô về đích có `aria-label` "Về đích A1". Dòng chương trên đường đi ghi trạng thái bằng chữ trong dòng phụ ("· Đã xong", "· Đang học x/n", "· chữ khoá").
- Mục 4: nhãn chấm của phần không phải bài học là số thứ tự (Überblick là 1, phần luyện thêm 5, 6, 7 khi có ba bài); `selftest` dùng chấm mốc. Hàng bước là `role="img"` có `aria-label` "Bước x trên n: tên". Tiêu đề h1 của trang chương chỉ là tên chương (mã chương ở dòng nhỏ phía trên).
- Mục 5: e2e kiểm thêm tràn ngang ở 360 px bằng cách đổi cỡ khung trong `lo-trinh-hoc.spec.ts`.
