# Giao diện L, đợt 10: sửa hai lỗi người dùng báo, làm gọn trang Chủ đề

Viết 19/12/2026, `main` ở `93d9fdb` (giao diện L là giao diện duy nhất từ đợt 9 lượt 1; dữ liệu Đức–Anh đã nhập trên web thật: 264 chủ đề, 8.495 từ, chỉ có bộ `vocab`). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước. File này đủ để làm hết đợt 10. Không dò lại, không tra web, không bàn lại quyết định.

**Người dùng báo 19/12 (ảnh chụp trên điện thoại):**

1. Chữ còn theo ẩn dụ trồng cây của giao diện cũ ("Cây lớn lên" ở màn Xong phiên, tên huy hiệu "Gieo hạt", "Một tuần tưới cây"...), trong khi giao diện L là leo núi.
2. Trang Hôm nay trên điện thoại: ảnh mỗi ngày hiện từ hai lần (nhãn theo vị trí và nhãn ở góc trái dưới, đè lên nhau).
3. Các trang Chủ đề, Cấp độ "quá rối rắm": làm lại cho gọn.

**Người dùng đã quyết 19/12 (07:04):** bỏ trang Cấp độ; thiết kế lại hẳn trang Chủ đề vì "có quá nhiều chữ trên màn hình"; sẽ dùng ảnh thật cho từ vựng (làm ở đợt 11, chưa làm ở đợt này). Lời giao việc đồng ý đưa lên `main` khi CI xanh thì không hỏi lại gì nữa.

**Không làm đợt này:** ảnh minh hoạ cho từ vựng (chờ người dùng quyết), lượt 2 của đợt 9 ngoài các file đợt này đụng tới, màn Khoá học, Tra từ, Sổ tay, trang Thẻ từ.

Bản xem thử: Fable dựng bằng CSS thật và gửi người dùng 19/12 (bản thứ hai, ít chữ); mục 2.2 và 3.1 mô tả đúng hai màn đó. **Luật chung của đợt này: mỗi dòng một ý, số liệu thành hình (vòng, thanh), nút phụ chỉ còn biểu tượng (có `aria-label` và `title`), chữ giải thích bỏ khỏi màn hình.** Người dùng muốn đổi gì thì ghi trong lời giao việc, lời đó thắng file này.

## 0. Tình trạng lúc soạn (đã kiểm trong code, không cần dò lại)

- **Lỗi 2, nguyên nhân:** `components/AnhNgay.tsx` dòng 48, lớp gốc của nút nhãn có `inline-flex`; dòng 71 thêm `hidden md:inline-flex` cho nhãn theo vị trí khi `kieu === 'the'`. Trong CSS dựng ra `.hidden` đứng trước `.inline-flex` nên `inline-flex` thắng: ở điện thoại mọi nhãn theo vị trí vẫn hiện, cộng thêm nhãn góc của từ chính (dòng 72). Ý ban đầu (đợt 3): điện thoại chỉ hiện một nhãn của từ chính ở góc, máy tính hiện nhãn theo vị trí.
- **Lỗi 1, chỗ có chữ:** `i18n/vi.ts` và `en.ts`: `hoc.cayLonLen` (dùng ở `screens/hoc/chung.tsx` dòng 263), khối `huyHieu` (10 mã), khối `giaiDoan` (Hạt, Mầm, Lá... chỉ còn dùng ở nhánh cũ của `stageName` trong `lib/srs.ts` dòng 31). Máy chủ: bảng `achievements` (`name_vi`, `description_vi`), nguồn `database/sql/seed.sql` dòng 243 đến 253. Test có chữ cũ: `tests/Feature/HuyHieuTest.php`, `screens/Tuan7.test.tsx`, `screens/Hoc.test.tsx`, `tests/e2e/tuan7.spec.ts`.
- **Trang Chủ đề hiện nay:** `screens/ChuDeIndex.tsx` (dùng cho `/chu-de` và `/giao-tiep`), `screens/CapDo.tsx` (`/cap-do`), `components/CayChuDe.tsx` (`CachXem`: dải ba tab; `CayChuDeView`: cây nhóm › chủ đề vừa › chủ đề nhỏ), `screens/ChuDe.tsx` (trang một chủ đề, 457 dòng). API `GET /api/v1/chu-de?bo=&cap=&loai_tu=` ở `NoiDungController::chuDe`, `GET /api/v1/bo-the` trả các bộ thẻ kèm `card_count`.
- **Vì sao rối:** với dữ liệu Đức–Anh, nhóm (tầng 1) chính là cấp A1 đến C2, nên trang Cấp độ lặp lại trang Chủ đề (hai dãy ô A1..C2 giống nhau trên một trang); bộ `comm` rỗng nên tab Giao tiếp trống; 264 chủ đề nằm trên một trang; mỗi chủ đề vừa có một nút lớn "Tải cả mục về máy"; tên chủ đề là một chuỗi "tiếng Đức — nghĩa" xuống hai dòng. Trang một chủ đề có bốn dãy ô lọc và ô tải nằm trước danh sách từ, ở điện thoại phải cuộn hai màn mới thấy từ.
- Tên chủ đề nhỏ của dữ liệu Đức–Anh có dạng `Guten Tag! — Greeting and introducing yourself` (gạch dài có dấu cách hai bên). Dữ liệu thử của test không có gạch dài.
- Các file trên phiên Giao diện L đã nhả 17/12; phiên Nội dung và luyện tập đã đưa hết lên `main`. Vẫn đọc cột "File đang giữ" trước khi sửa; `i18n/*.ts`, `routes`, `NoiDungController.php`, `PhienHoc.php` là file dùng chung: chỉ thêm, sửa tối thiểu.
- Đầu lượt: `git fetch -q origin && git rebase origin/main`, ghi dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 10, giữ: `components/AnhNgay.tsx`, `components/CayChuDe.tsx`, `screens/ChuDeIndex.tsx`, `screens/CapDo.tsx` (xoá), `screens/ChuDe.tsx`, `components/TaiVeMay.tsx`, `lib/srs.ts`, khối `huyHieu` và `noiDung`, `chuDe` của `i18n`, `NoiDungController::chuDe`), commit `[skip ci]`, đẩy.
- Luật cũ còn nguyên: chữ không viết thẳng trong JSX, khoá `vi.ts` và `en.ts` khớp nhau; không setState thẳng trong effect; không chạy prettier lên file có sẵn; Pest dùng `now()->getTimestamp()`; Pint xếp `use`, không dòng trống cuối file; PHP chỉ kiểm được bằng `php -l` và CI.
- CI: job web khoảng 25 phút, trần 40. Mỗi bước ở mục 5 một lần đẩy; chờ bằng `python3 tools/ci/xem_ci.py --cho --toi-da 570`. Không đẩy commit có `[anh]`. Lỗi chập chờn đã biết: `tuan8.spec.ts:74`, `quan-tri.spec.ts` nền tối, `DeLuyen.test.tsx`, `HieuNangG5Test`, `HieuNangAiTest`, `HieuNangHocTest`, không kéo được ảnh `mariadb`: `gh run rerun <id> --failed -R DatdatItSn02/lernbuch`.

## 1. Bước 1: hai lỗi (lên `main` riêng, trước bước 2)

### 1.1 Ảnh mỗi ngày: mỗi từ chỉ hiện một nhãn

`components/AnhNgay.tsx`: bỏ `inline-flex` khỏi lớp gốc ở dòng 48; lớp hiển thị do nơi gọi đưa vào qua `lop`:

- nhãn theo vị trí: `kieu === 'the'` → `hidden md:inline-flex`; `kieu === 'lon'` → `inline-flex`;
- nhãn góc của từ chính (chỉ `kieu === 'the'`): `inline-flex md:hidden`.

Không đổi gì khác (vị trí, phiếu từ, trả tiêu điểm).

Test:
- `AnhNgay.test.tsx`, thêm 2 test: với `kieu="the"` không nút nhãn nào có lớp `inline-flex` đứng cùng `hidden` mà thiếu tiền tố (`className.split(' ')` chứa `hidden` thì không chứa `inline-flex`); với `kieu="lon"` mọi nhãn có `inline-flex`, không có nhãn góc.
- `tests/e2e/giao-dien-l.spec.ts`, thêm 1 test ở màn Hôm nay (tài khoản có ảnh của ngày, như test ảnh có sẵn trong file): đếm nút nhãn **đang hiện** trong `[data-anh-ngay]` (`button[aria-haspopup="dialog"]:visible`): khung rộng 390 thì đúng 1; khung rộng 1280 thì bằng số từ của ảnh. Đây là test bắt đúng lỗi (Vitest không thấy thứ tự CSS).

### 1.2 Chữ theo leo núi

`i18n/vi.ts`, `en.ts`:

| Khoá | Tiếng Việt | Tiếng Anh |
| --- | --- | --- |
| `hoc.cayLonLen` (đổi tên khoá thành `hoc.lenChang`, đổi tên hàm `CayLonLen`, `CayMot` trong `hoc/chung.tsx` thành `LenChang`, `LenChangMot`, id `cay-lon` thành `len-chang`) | Lên chặng mới | Moved up |
| `huyHieu.first_session.ten` | Bước đầu tiên | First step |
| `huyHieu.streak_7.ten` | Một tuần trên đường | A week on the trail |
| `huyHieu.streak_30.ten` | Một tháng không nghỉ | A month on the trail |
| `huyHieu.streak_100.ten` | Trăm ngày leo núi | A hundred days of climbing |
| `huyHieu.mastered_100.ten` | Trăm từ lên đỉnh | A hundred words at the summit |
| `huyHieu.seen_100.ten` | Trăm bước đầu | First hundred steps |
| `huyHieu.seen_500.ten` | Năm trăm bước | Five hundred steps |
| `huyHieu.seen_1000.ten` | Nghìn bước chân | A thousand steps |
| `huyHieu.goal_7.ten` | Bảy ngày tới đích | Seven days on target |
| `huyHieu.exercises_100.ten` | Vững bước | Sure-footed |

`moTa` giữ nguyên, trừ `mastered_100`: "100 thẻ lên tới Đỉnh núi" / "Bring 100 cards to the Summit" nếu màn Tiến độ gọi mức 5 là Đỉnh núi (nó dùng `tenChang`); kiểm một lần ở `chang.ten.gipfel` rồi viết cho khớp.

Máy chủ:
- `database/sql/seed.sql`: đổi `name_vi` của 10 dòng `achievements` theo bảng trên.
- Migration mới (chỉ sửa dữ liệu, không đổi cấu trúc): `UPDATE achievements SET name_vi = ?, updated_at/updated_by theo cột bảng có` theo `code` cho 10 mã; `down()` trả tên cũ. Không đụng `icon`, `rule`.
- `lib/srs.ts`: `stageName` chỉ còn `tenChang(i)`; bỏ `TEN_GIAI_DOAN` và khối `giaiDoan` ở `vi.ts`, `en.ts` (nhánh cũ không còn chạy từ đợt 9). Test nào kiểm "Hạt", "Lá: mức…" của nhánh cũ thì bỏ hoặc đổi sang tên chặng.

Tìm thêm một lần rồi sửa nốt nếu có: `grep -rniE "cây|vườn|hạt|mầm|tưới|gặt|luống|plant|seed|garden|sprout|harvest|water" resources/js/app/i18n lang resources/views app/Notifications` (bỏ qua "cây chủ đề" trong chú thích code và chữ không phải ẩn dụ, vd từ vựng).

Test: sửa bốn file test ở mục 0 theo tên mới; `HuyHieuTest.php` thêm 1 test: sau khi chạy migration, 10 mã có đúng tên mới và không mã nào còn chữ "hạt", "cây", "vườn", "tưới", "mầm", "gặt", "luống".

## 2. Bước 2: trang danh sách Chủ đề

### 2.1 API: thêm số từ đã học

`NoiDungController::chuDe`: mỗi chủ đề nhỏ thêm `learned_count` (số thẻ của chủ đề, cùng bộ lọc `cap`, `loai_tu`, mà người đang xem có mức từ 1 trở lên; cùng nguồn với `PhienHoc::demTheoMuc`, khách và người chưa học thì 0); mỗi nhóm thêm `learned_count` (tổng). **Một truy vấn gộp theo `cards.topic_id`**, không truy vấn theo từng chủ đề. Kiểu `ChuDeNho`, `NhomChuDe` ở `lib/noiDung.ts` thêm trường này.

Test (`tests/Feature`, file test API chủ đề có sẵn): chưa học thì 0 ở mọi chủ đề; học 2 thẻ của một chủ đề thì chủ đề đó 2, nhóm 2, chủ đề khác 0; thẻ tạm ngưng theo đúng cách `demTheoMuc` đang đếm; người khác học không làm đổi số của mình; lọc `cap` thì chỉ đếm thẻ khớp. Test hiệu năng có sẵn phải còn đạt.

### 2.2 Bố cục mới (`screens/ChuDeIndex.tsx`, `components/CayChuDe.tsx`)

Từ trên xuống. Không còn dải ba tab `CachXem`, dòng mô tả, dòng đếm, dãy "Đến nhóm", mũi tên và ô số từ ở từng dòng:

1. `h1` "Chủ đề" (trang `/giao-tiep`: "Giao tiếp") chỉ cho trình đọc màn hình (`sr-only`); thanh điều hướng đã cho biết đang ở đâu.
2. Chỉ khi `GET /bo-the` cho thấy cả `vocab` và `comm` đều có thẻ: một công tắc hai ô (link) "Từ vựng | Giao tiếp" đứng trước dãy ô nhóm. Bộ nào rỗng thì không có công tắc.
3. **Một dãy ô nhóm, chọn một** (dùng `LocChip` như chỗ chọn nhánh ở `loTrinh/LoTrinh.tsx`; cuộn ngang khi không đủ chỗ): mỗi nhóm một ô, tên nhóm (A1..C2 với dữ liệu thật). **Trang chỉ hiện một nhóm.** Nhóm đang chọn nằm trên đường dẫn `?nhom=<slug>` (đổi bằng `replace`). Không có `nhom` hoặc `nhom` lạ: nhóm đầu tiên có chủ đề đang học dở (`0 < learned_count < card_count`); không có thì nhóm đầu tiên còn chủ đề chưa học xong; không có thì nhóm đầu. Chỉ có một nhóm thì không vẽ dãy ô.
4. Ô "Học tiếp" (nền `bg-tim`, chữ `text-on-tim`, bo `rounded-lg`): chủ đề đầu tiên của nhóm đang chọn có `0 < learned_count < card_count`; không có thì chủ đề đầu tiên có `learned_count === 0`; học hết cả nhóm thì không có ô. Trong ô chỉ có: tên tiếng Đức của chủ đề, một thanh tiến độ (màu `bg-nhan`), một nút tròn có hình tam giác "chạy" (nền `bg-nhan`). Cả ô là một link, tên cho trình đọc "Học tiếp: {tên}, đã học {x}/{n} từ", tới phiên học của chủ đề (`duongHocChuDe(toi, slug)`, hàm đang dùng ở `ChuDe.tsx`); chủ đề khoá thì tới trang chủ đề. (Đợt 11 sẽ thêm ảnh bìa bên trái khi chủ đề có ảnh; đợt này không có ảnh.)
5. **Danh sách chủ đề vừa, gập mở từng mục** (một cột; máy tính giữ `max-w-2xl`): mỗi dòng là một nút `aria-expanded`: số thứ tự (màu `text-ink-3`), tên (đậm), **vòng tiến độ** của cả mục, mũi tên (phải khi đóng, xuống khi mở). Tên chủ đề vừa tách ở ` · ` lần đầu, chỉ hiện phần trước (dữ liệu Đức–Anh: "Hallo! · Hello!" hiện "Hallo!"); phần sau thành `title`.
   - Mặc định mở đúng một mục: mục chứa chủ đề của ô "Học tiếp"; không có ô thì mục đầu. Bấm mục khác thì mở thêm (không tự đóng mục đang mở). Trạng thái mở không ghi vào đường dẫn.
   - Trong mục đang mở: mỗi chủ đề nhỏ một dòng là link tới trang chủ đề (cao tối thiểu 48px): tên tách ở ` — ` lần đầu, chỉ hiện phần trước (`lang="de"` khi có phần sau; phần sau thành `title`), bên phải là vòng tiến độ. Chủ đề đang học dở in đậm. Chủ đề khoá: `DauKhoa` thay vòng.
   - Cuối mục đang mở: nút tải của mục (2.3).
6. **Vòng tiến độ** (component mới `components/VongTienDo.tsx`, SVG 20 đến 22px, `role="img"`, `aria-label` "{x}/{n} từ" hoặc "đã học hết"): 0 thì vòng rỗng màu `line`; đang học thì cung theo tỉ lệ màu `tim`; hết thì hình tròn đặc màu `tim` có dấu tích. Màu lấy từ biến CSS (không ghi mã màu thẳng), đạt tương phản 3:1 ở cả nền sáng, tối, tương phản cao.

Hai hàm tách tên ở `lib/noiDung.ts`: `tachTen(name, dau)` trả `[truoc, sau | null]`, chỉ tách khi dấu có dấu cách hai bên; có test (có dấu, không dấu, hai dấu, dấu không có dấu cách thì không tách).

Trạng thái đang tải, lỗi, rỗng: giữ như cũ.

### 2.3 Nút tải gọn

`components/TaiVeMay.tsx`: thêm cách vẽ gọn (prop `gon`) cho cả `TaiCaMuc` và `TaiMotChuDe`: đủ các trạng thái đang có (chưa tải, đang tải có phần trăm, đã tải và xoá, không có quyền tải theo gói), không đổi cách tải.
- Ở cuối một mục đang mở của trang Chủ đề: một nút nhỏ không viền, biểu tượng tải và chữ "Tải về máy" (màu `text-ink-2`, cỡ `text-label`).
- Ở trang một chủ đề: chỉ biểu tượng (mục 3.1). Câu "n từ, kèm audio. Học được cả khi mất mạng." thành `aria-label`/`title`; tiến độ tải và lỗi hiện thành một dòng chữ nhỏ dưới dòng đầu danh sách **chỉ khi** đang tải hoặc có lỗi.

### 2.4 Bỏ trang Cấp độ (người dùng đã đồng ý 19/12)

- `/cap-do` thành `<Navigate to="/chu-de" replace />`; xoá `screens/CapDo.tsx`, test và khoá `i18n` chỉ nó dùng (`noiDung.capDoMoTa`, `noiDung.loaiThe`, `noiDung.locCap`...; khoá nào `ChuDe.tsx` còn dùng thì giữ). Xoá `CachXem` và `noiDung.cachXem`, `noiDung.denNhom`, `noiDung.chuDeMoTa`, `noiDung.giaoTiepMoTa` nếu không còn nơi dùng.
- Mất đi: lọc danh sách chủ đề theo nhiều cấp cùng lúc và theo loại từ. Lọc theo cấp, loại từ **trong một chủ đề** vẫn còn (mục 3). Tham số `cap`, `loai_tu` của API giữ nguyên (không bỏ ở máy chủ).
- `ShellL.tsx`: mục Chủ đề vẫn sáng ở `/giao-tiep`; bỏ `/cap-do` khỏi `cung` nếu có.

## 3. Bước 3: trang một chủ đề (`screens/ChuDe.tsx`)

### 3.1 Bố cục mới, từ trên xuống

1. Một link quay lại "‹ {nhóm}" tới `/chu-de?nhom=<slug nhóm>` (thay dải vị trí ba tầng; giữ `nav aria-label` vị trí).
2. `h1`: phần trước ` — ` của tên (`tachTen`), dòng dưới là phần sau (nghĩa), màu `text-ink-2`. Bỏ dòng "Từ vựng · n từ".
3. Khối học (`HocChuDe`): chỉ còn **một thanh tiến độ** (`role="img"`, `aria-label` "Đã học {x}/{n} từ, {d} đến hạn") và một hàng hai nút: nút chính (có thẻ đã học thì "Học tiếp", chưa thì "Bắt đầu học"; số ôn, số mới chuyển vào `aria-label`), bên phải là **nút vuông chỉ có biểu tượng** đổi chế độ (`aria-label` "Đổi chế độ, đang là {chế độ}", `aria-expanded`), bấm thì mở khối `DoiCheDo` đang có ngay dưới. Bỏ dòng chữ "Chế độ: … Đổi chế độ" và dòng "Tiến độ của bạn …".
4. **Danh sách từ ngay sau đó.** Dòng đầu: bên trái số từ (hoặc "khớp x/n" khi đang lọc; vẫn là `h2` nhận tiêu điểm như cũ); bên phải hai nút chỉ có biểu tượng: **Lọc** và tải (2.3).
5. Nút Lọc (`aria-label` "Lọc" hoặc "Lọc, đang có {n}", `aria-expanded`, `aria-controls`; đang lọc thì có chấm màu `nhan` ở góc nút): mở một khối ngay dưới (không phải hộp thoại) chứa **mọi thứ đang có**: lọc cấp, lọc tiến độ, loại từ, ô tìm trong chủ đề, che cột để tự kiểm, "Bỏ lọc". Mặc định đóng; tự mở khi đường dẫn có `cap`, `loai`, `tim`, `tien_do` hoặc đang che cột. Không bỏ bộ lọc nào, không đổi tham số đường dẫn.
6. Mỗi dòng từ: cột trái là từ (mạo từ có màu, biểu tượng mức giữ như cũ đứng sau từ), cột phải là nghĩa. **Bỏ dòng phụ** (số nhiều, dạng động từ, cấp, sắc thái) khỏi danh sách: các thứ đó vẫn có ở trang Thẻ từ và Tra từ. Cao tối thiểu 56px. Che cột để tự kiểm vẫn chạy như cũ. Đề bảng "Tiếng Đức | Tiếng Việt" chỉ cho trình đọc màn hình.
7. "Ngữ pháp liên quan" (nếu có): chuyển xuống sau danh sách và phân trang.

Chỗ cho ảnh (đợt 11, **không làm ở đợt này**, chỉ không làm gì cản nó): dòng từ sẽ có ảnh nhỏ 48px ở cuối dòng khi từ có ảnh; cột ảnh chỉ có khi trang có ít nhất một từ có ảnh; từ không có ảnh thì dòng chỉ có chữ, không có ô trống thay ảnh.

Phân trang: giữ nguyên.

### 3.2 Dọn nhánh cũ trong file đụng tới

Trong `CayChuDe.tsx`, `ChuDe.tsx`, `TaiVeMay.tsx`, `lib/srs.ts`: bỏ nhánh `!laGiaoDienL()` (giữ nhánh L, bỏ `import` thừa, vd `ChonCheDo` nếu hết nơi dùng). Không dọn file khác (lượt 2 của đợt 9 làm sau).

## 4. Test của bước 2 và 3

- Vitest: viết lại `ChuDeIndex.test.tsx` (một nhóm thì không có dãy ô; nhiều nhóm thì chỉ hiện nhóm đang chọn, bấm ô đổi `?nhom`; nhóm mặc định theo ba luật ở 2.2; ô Học tiếp theo ba trường hợp; mục mở mặc định và bấm mở thêm; ba trạng thái của `VongTienDo` kèm tên cho trình đọc; tên có ` — ` và ` · ` chỉ hiện phần trước; công tắc Giao tiếp chỉ khi `comm` có thẻ; `nhom` lạ trên đường dẫn; lỗi tải; chủ đề khoá). `ChuDe.test.tsx`: không còn dòng phụ trong danh sách; nút đổi chế độ mở đúng khối; khối Lọc đóng mặc định, mở khi có tham số, đếm số bộ lọc, mọi bộ lọc cũ còn chạy sau khi mở; link quay lại đúng nhóm; nút tải gọn có tên cho trình đọc. `tachTen` có test riêng. Mỗi test dùng dữ liệu riêng (bẫy cache của `useApi`).
- Trình duyệt: `grep -rn "cap-do\|Cấp độ\|Lọc theo\|Che cột\|Tải cả mục\|Tải để học\|Đến nhóm\|Cách xem\|Đổi chế độ\|Chế độ học\|mức Quen\|chủ đề ·" tests/e2e` rồi sửa từng chỗ theo bố cục mới (bấm "Lọc" trước khi dùng bộ lọc; bỏ bước vào `/cap-do`). `giao-dien-l.spec.ts`: `kiemMan` cho `/app/chu-de` và một trang chủ đề, sáng và tối, thêm khung 320px, cả khi khối Lọc đang mở.
- PHP: mục 2.1 và 1.2.

## 5. Thứ tự làm

- [x] Đầu lượt: rebase, ghi `docs/phoi-hop.md`, đẩy (`[skip ci]`).
- [x] Bước 1 (mục 1.1, 1.2 và test). Tài liệu: đánh dấu ở đây. Đẩy nhánh, CI xanh, `git merge-base --is-ancestor origin/main HEAD`, `git push origin HEAD:main`, chờ deploy. Migration tên huy hiệu chạy theo deploy.
- [x] Bước 2 (mục 2) và bước 3 (mục 3) cùng test mục 4: một hoặc hai lần đẩy nhánh tuỳ CI.
- [x] Tài liệu: file này (mục 6), `docs/viec-giao-dien-l.md` (dòng đợt 10), `docs/phoi-hop.md`, `docs/huong-dan-lam-viec.md` (đoạn "Có thêm từ đợt 10": không còn trang Cấp độ và dải ba tab; `?nhom=`; `learned_count`; `tachTen`; khối Lọc ở trang chủ đề; lớp hiển thị của nhãn ảnh), `DESIGN.md` (một gạch đầu dòng: danh sách dài thì chọn một nhóm, mỗi dòng một việc, bộ lọc nằm sau nút Lọc).
- [x] CI xanh thì lên `main`, chờ php, web, deploy (bước 1: `d096bad`; bước 2, 3: `dc7a162`, 19/12).
- [x] Báo người dùng (tiếng Việt, ngắn): đã lên `main`; nhờ xem lại trên điện thoại ba chỗ: ảnh ở Hôm nay, màn Xong phiên và Huy hiệu, trang Chủ đề; nhắc phần đã bỏ (trang Cấp độ; dòng phụ của từ trong danh sách; nghĩa của tên chủ đề ở trang danh sách).

## 6. Ghi chú khi làm

- 19/12, bước 1: lớp hiển thị nhãn ảnh đưa vào từ nơi gọi; chữ leo núi ở `vi.ts`, `en.ts`, `seed.sql`, migration `2027_06_15_000001_ten_huy_hieu_leo_nui.php` (đổi `name_vi` 10 mã và mô tả `mastered_100`); bỏ khối `giaiDoan`, `stageName` chỉ còn tên chặng. Test: 2 Vitest nhãn ảnh, 1 e2e đếm nhãn đang hiện (390 và 1280), 1 Pest migration hai chiều; sửa 7 test có chữ cũ (gồm `LevelIconL`, `chang.test.ts`).
- 19/12, bước 2 và 3: `learned_count` đếm `p.box > 0` qua `PhienHoc::theVaTienDo` (đã bỏ thẻ tạm ngưng), theo bộ lọc `cap`, `loai_tu` như `card_count`. Hàm chọn nhóm và chủ đề Học tiếp ở `CayChuDe.tsx` (`nhomMacDinh`, `chuDeHocTiep`). Ô Học tiếp có `data-testid="o-hoc-tiep"`; vòng có `data-vong` (`rong`, `dang`, `het`). Vòng rỗng vẽ bằng `line-strong` (màu `line` dưới 3:1 trên giấy). Nút đổi chế độ mở thẳng `ChonCheDo` (khối `DoiCheDo` có dòng "Chế độ: … Đổi chế độ" mà mục 3.1 bỏ, nên xoá `DoiCheDo.tsx` và test của nó). Nút "Bỏ lọc" trong khối Lọc ẩn khi không có từ khớp (ô báo rỗng đã có nút này). Trang bộ thẻ vẫn dùng `TaiVeMay` cách vẽ cũ và nhãn "Học bộ này".
- Mất thêm: loại thẻ khác Từ vựng và Giao tiếp (vd Cụm câu) không còn trang danh sách (trước ở Cấp độ); `trangCuaBo` đưa về `/chu-de`. Dữ liệu thật hiện chỉ có `vocab`.
- Test: `ChuDeIndex.test.tsx` viết lại (20 test), `ChuDe.test.tsx` (16), `TaiVeMay.test.tsx` thêm 3 (cách vẽ gọn), `noiDung.test.ts` thêm `tachTen`; xoá `CayChuDeL.test.tsx`, `DoiCheDo.test.tsx`. Pest `learned_count`. e2e: `noi-dung.spec.ts` (thay test Cấp độ bằng chọn nhóm, Lọc), `app.spec.ts`, `anh-app.spec.ts` (bỏ màn Cấp độ), `g4-tuan2`, `pwa`, `tuan6`, `giao-dien-l.spec.ts` (trang chủ đề sáng, tối, 320px có khối Lọc mở).
- Bẫy gặp: `git add <một file>` rồi `commit` vẫn đưa vào commit những file đã `git rm` trước đó (đang nằm trong index); bước 1 lỡ xoá `CapDo.tsx`, `DoiCheDo.tsx` nên CI đỏ, commit sau trả lại. Pint đòi file PHP không có dòng trống ở cuối (hai lần).
- Bẫy gặp: thay chuỗi bằng regex `'[^']*'` làm hỏng `'Gardener\'s hands'` (dấu nháy có gạch chéo); ở `i18n` nên thay cả dòng.
