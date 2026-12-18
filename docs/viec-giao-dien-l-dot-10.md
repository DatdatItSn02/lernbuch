# Giao diện L, đợt 10: sửa hai lỗi người dùng báo, làm gọn trang Chủ đề

Viết 19/12/2026, `main` ở `93d9fdb` (giao diện L là giao diện duy nhất từ đợt 9 lượt 1; dữ liệu Đức–Anh đã nhập trên web thật: 264 chủ đề, 8.495 từ, chỉ có bộ `vocab`). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước. File này đủ để làm hết đợt 10. Không dò lại, không tra web, không bàn lại quyết định.

**Người dùng báo 19/12 (ảnh chụp trên điện thoại):**

1. Chữ còn theo ẩn dụ trồng cây của giao diện cũ ("Cây lớn lên" ở màn Xong phiên, tên huy hiệu "Gieo hạt", "Một tuần tưới cây"...), trong khi giao diện L là leo núi.
2. Trang Hôm nay trên điện thoại: ảnh mỗi ngày hiện từ hai lần (nhãn theo vị trí và nhãn ở góc trái dưới, đè lên nhau).
3. Các trang Chủ đề, Cấp độ "quá rối rắm": làm lại cho gọn.

**Cần có trong lời giao việc của người dùng:** đồng ý đưa lên `main` khi CI xanh, và đồng ý **bỏ trang Cấp độ** (mục 2.4, là bỏ một chức năng; Fable đã hỏi 19/12). Lời giao việc có cả hai thì không hỏi lại. Thiếu câu đồng ý bỏ trang Cấp độ thì làm hết các mục khác, riêng 2.4 dừng lại hỏi (tạm giữ `/cap-do` như cũ, thêm một link "Lọc theo cấp và loại từ" cuối trang Chủ đề dẫn tới nó).

**Không làm đợt này:** ảnh minh hoạ cho từ vựng (chờ người dùng quyết), lượt 2 của đợt 9 ngoài các file đợt này đụng tới, màn Khoá học, Tra từ, Sổ tay, trang Thẻ từ.

Bản xem thử bố cục mới: Fable dựng bằng CSS thật và gửi người dùng 19/12; mục 2.2 và 3.1 mô tả đúng hai màn trong ảnh đó. Người dùng muốn đổi gì thì ghi trong lời giao việc, lời đó thắng file này.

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

Từ trên xuống, không còn dải ba tab `CachXem`:

1. `h1` "Chủ đề" (trang `/giao-tiep`: "Giao tiếp"). Bỏ dòng mô tả.
2. Chỉ khi `GET /bo-the` cho thấy cả `vocab` và `comm` đều có thẻ: một công tắc hai ô (link) "Từ vựng | Giao tiếp". Bộ nào rỗng thì không có công tắc.
3. **Một dãy ô nhóm, chọn một** (dùng `LocChip` như chỗ chọn nhánh ở `loTrinh/LoTrinh.tsx`, cuộn ngang ở điện thoại): mỗi nhóm một ô, tên nhóm (A1..C2 với dữ liệu thật). **Trang chỉ hiện một nhóm.** Nhóm đang chọn nằm trên đường dẫn `?nhom=<slug>` (đổi bằng `replace`). Không có `nhom` hoặc `nhom` lạ: nhóm đầu tiên có chủ đề đang học dở (`0 < learned_count < card_count`); không có thì nhóm đầu tiên còn chủ đề chưa học xong; không có thì nhóm đầu. Chỉ có một nhóm thì không vẽ dãy ô.
4. Một dòng nhỏ: "{chuDe} chủ đề · đã học {x}/{n} từ" của nhóm đang chọn (`aria-live="polite"`).
5. Ô "Học tiếp" (nền `bg-tim-tint`, bo `rounded-lg`): chủ đề đầu tiên của nhóm đang chọn có `0 < learned_count < card_count`; nếu không có thì chủ đề đầu tiên có `learned_count === 0`; học hết cả nhóm thì không có ô. Trong ô: chữ "Học tiếp", tên tiếng Đức của chủ đề, `x/n`, một thanh tiến độ. Cả ô là link tới phiên học của chủ đề (`duongHocChuDe(toi, slug)`, hàm đang dùng ở `ChuDe.tsx`); chủ đề khoá thì link tới trang chủ đề.
6. Mỗi chủ đề vừa: một dòng đầu (`h2`, cỡ `text-label`, đậm, màu `text-ink-2`) với tên; bên phải là **nút tải chỉ có biểu tượng** (44px, `aria-label` "Tải cả mục về máy", xem 2.3). Dưới là danh sách chủ đề nhỏ, một cột ở điện thoại, hai cột từ `lg`.
7. Mỗi dòng chủ đề nhỏ (cả dòng là link, cao tối thiểu 64px, không có mũi tên):
   - trái: tên tách ở ` — ` lần đầu: phần trước đậm (`lang="de"` khi có phần sau), phần sau ở dòng dưới cỡ `text-label` màu `text-ink-2`. Không có ` — ` thì một dòng như cũ. Viết hàm `tachTen(name)` ở `lib/noiDung.ts`, có test (có gạch, không gạch, hai gạch, gạch không có dấu cách thì không tách).
   - phải: chưa học (`learned_count === 0`): "{n} từ" màu `text-ink-2`; đang học: `x/n` đậm và một thanh mảnh 4px; xong (`learned_count >= card_count`): dấu tích và `n` (có chữ cho trình đọc màn hình: "đã học hết"). Chủ đề khoá: giữ `DauKhoa` như cũ.

Trạng thái đang tải, lỗi, rỗng: giữ như cũ.

### 2.3 Nút tải gọn

`components/TaiVeMay.tsx`: thêm cách vẽ gọn cho `TaiCaMuc` (prop `gon`): chỉ biểu tượng, đủ các trạng thái đang có (chưa tải, đang tải có phần trăm, đã tải, không có quyền tải theo gói) bằng `aria-label` và một dòng chữ nhỏ dưới dòng đầu của chủ đề vừa **chỉ khi** đang tải hoặc vừa có lỗi. Không đổi cách tải.

### 2.4 Gộp trang Cấp độ (bỏ một chức năng: cần câu đồng ý trong lời giao việc)

- `/cap-do` thành `<Navigate to="/chu-de" replace />`; xoá `screens/CapDo.tsx`, test và khoá `i18n` chỉ nó dùng (`noiDung.capDoMoTa`, `noiDung.loaiThe`, `noiDung.locCap`...; khoá nào `ChuDe.tsx` còn dùng thì giữ). Xoá `CachXem` và `noiDung.cachXem`, `noiDung.denNhom`, `noiDung.chuDeMoTa`, `noiDung.giaoTiepMoTa` nếu không còn nơi dùng.
- Mất đi: lọc danh sách chủ đề theo nhiều cấp cùng lúc và theo loại từ. Lọc theo cấp, loại từ **trong một chủ đề** vẫn còn (mục 3). Tham số `cap`, `loai_tu` của API giữ nguyên (không bỏ ở máy chủ).
- `ShellL.tsx`: mục Chủ đề vẫn sáng ở `/giao-tiep`; bỏ `/cap-do` khỏi `cung` nếu có.

## 3. Bước 3: trang một chủ đề (`screens/ChuDe.tsx`)

### 3.1 Bố cục mới, từ trên xuống

1. Một link quay lại "‹ {nhóm} · {chủ đề vừa}" tới `/chu-de?nhom=<slug nhóm>` (thay dải vị trí ba tầng; giữ `nav aria-label` vị trí).
2. `h1`: phần tiếng Đức của tên (`tachTen`), dòng dưới là nghĩa. Bỏ dòng "Từ vựng · n từ".
3. Khối học (`HocChuDe`): một dòng "Đã học {x}/{n} từ" (trái) và "{n} đến hạn" (phải), thanh tiến độ, nút chính, dòng chế độ với "Đổi chế độ". Chữ nút: có thẻ đã học thì "Học tiếp", chưa thì "Bắt đầu học"; dòng phụ trong nút giữ như cũ (số ôn, số mới).
4. **Danh sách từ ngay sau đó.** Dòng đầu danh sách: bên trái số từ (hoặc "khớp x/n" khi đang lọc, vẫn là `h2` nhận tiêu điểm như cũ); bên phải nút **"Lọc"** và nút tải chỉ có biểu tượng (`TaiMotChuDe` cách vẽ gọn như 2.3; câu "n từ, kèm audio..." thành `aria-label`/tiêu đề).
5. Nút "Lọc" (`aria-expanded`, `aria-controls`): mở một khối ngay dưới (không phải hộp thoại) chứa **mọi thứ đang có**: lọc cấp, lọc tiến độ, loại từ, ô tìm trong chủ đề, che cột để tự kiểm, "Bỏ lọc". Mặc định đóng; tự mở khi đường dẫn có `cap`, `loai`, `tim`, `tien_do` hoặc đang che cột. Đang có n bộ lọc thì nút ghi "Lọc ({n})". Không bỏ bộ lọc nào, không đổi tham số đường dẫn.
6. "Ngữ pháp liên quan" (nếu có): chuyển xuống sau danh sách và phân trang.

Bảng từ, dòng từ (`Dong`), phân trang: giữ nguyên.

### 3.2 Dọn nhánh cũ trong file đụng tới

Trong `CayChuDe.tsx`, `ChuDe.tsx`, `TaiVeMay.tsx`, `lib/srs.ts`: bỏ nhánh `!laGiaoDienL()` (giữ nhánh L, bỏ `import` thừa, vd `ChonCheDo` nếu hết nơi dùng). Không dọn file khác (lượt 2 của đợt 9 làm sau).

## 4. Test của bước 2 và 3

- Vitest: viết lại `ChuDeIndex.test.tsx` (một nhóm thì không có dãy ô; nhiều nhóm thì chỉ hiện nhóm đang chọn, bấm ô đổi `?nhom`; nhóm mặc định theo ba luật ở 2.2; ô Học tiếp theo ba trường hợp; ba dạng cột phải; tên có gạch dài tách hai dòng; công tắc Giao tiếp chỉ khi `comm` có thẻ; `nhom` lạ trên đường dẫn; lỗi tải; chủ đề khoá). `ChuDe.test.tsx`: khối Lọc đóng mặc định, mở khi có tham số, đếm số bộ lọc, mọi bộ lọc cũ còn chạy sau khi mở; link quay lại đúng nhóm; nút tải gọn có tên cho trình đọc. `tachTen` có test riêng. Mỗi test dùng dữ liệu riêng (bẫy cache của `useApi`).
- Trình duyệt: `grep -rn "cap-do\|Cấp độ\|Lọc theo\|Che cột\|Tải cả mục\|Tải để học\|Đến nhóm\|Cách xem" tests/e2e` rồi sửa từng chỗ theo bố cục mới (bấm "Lọc" trước khi dùng bộ lọc; bỏ bước vào `/cap-do`). `giao-dien-l.spec.ts`: `kiemMan` cho `/app/chu-de` và một trang chủ đề, sáng và tối, thêm khung 320px, cả khi khối Lọc đang mở.
- PHP: mục 2.1 và 1.2.

## 5. Thứ tự làm

- [ ] Đầu lượt: rebase, ghi `docs/phoi-hop.md`, đẩy (`[skip ci]`).
- [ ] Bước 1 (mục 1.1, 1.2 và test). Tài liệu: đánh dấu ở đây. Đẩy nhánh, CI xanh, `git merge-base --is-ancestor origin/main HEAD`, `git push origin HEAD:main`, chờ deploy. Migration tên huy hiệu chạy theo deploy.
- [ ] Bước 2 (mục 2) và bước 3 (mục 3) cùng test mục 4: một hoặc hai lần đẩy nhánh tuỳ CI.
- [ ] Tài liệu: file này (mục 6), `docs/viec-giao-dien-l.md` (dòng đợt 10), `docs/phoi-hop.md`, `docs/huong-dan-lam-viec.md` (đoạn "Có thêm từ đợt 10": không còn trang Cấp độ và dải ba tab; `?nhom=`; `learned_count`; `tachTen`; khối Lọc ở trang chủ đề; lớp hiển thị của nhãn ảnh), `DESIGN.md` (một gạch đầu dòng: danh sách dài thì chọn một nhóm, mỗi dòng một việc, bộ lọc nằm sau nút Lọc).
- [ ] CI xanh thì lên `main`, chờ php, web, deploy.
- [ ] Báo người dùng (tiếng Việt, ngắn): đã lên `main`; nhờ xem lại trên điện thoại ba chỗ: ảnh ở Hôm nay, màn Xong phiên và Huy hiệu, trang Chủ đề; nhắc phần đã bỏ (trang Cấp độ).

## 6. Ghi chú khi làm

(Opus ghi: số test, lỗi gặp trên CI, chỗ làm khác file này và lý do.)
