# Giao diện L, đợt 11: Luyện tập bằng ảnh, ẩn xu, bớt hình tròn ở Chủ đề

Viết 19/12/2026 (Fable), `main` ở `dc7a162` (đợt 10 đã lên). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước. File này đủ để làm hết đợt 11. Không dò lại, không tra web, không bàn lại quyết định, không tự chọn ảnh khác.

**Người dùng báo 19/12 (09:15, ảnh chụp trên máy tính):**

1. Trang Luyện tập "vẫn còn rối quá": 8 ô chữ có mô tả, dòng xu, dãy ô cấp, nút Bảng động từ, danh sách bộ bài.
2. Xu chưa dùng để làm gì: **ẩn đi**.
3. Thiết kế lại trang Luyện tập và các trang con.
4. Trang Chủ đề "còn quá nhiều thiết kế hình tròn" (ô cấp tròn, nút chạy tròn, vòng tiến độ) và **lỗi giao diện sáng tối**.
5. "Tôi muốn website có nhiều hình ảnh hơn là chữ rối mắt."

**Bản xem thử** Fable dựng bằng CSS thật và ảnh thật, gửi người dùng 19/12: `luyen-tap-chu-de-dien-thoai-xem-thu.png` (5 khung) và `luyen-tap-chu-de-may-tinh-xem-thu.png`. Mục 2 đến 4 mô tả đúng các khung đó. **Luật chung: ảnh thay chữ; mỗi ô một tên, không mô tả; không hình tròn (bo `rounded-md`, `rounded-lg`); tiến độ là thanh ngang mảnh.** Người dùng muốn đổi gì thì ghi trong lời giao việc, lời đó thắng file này.

**Không làm đợt này:** bìa cho 60 chương A2 đến C2 (đợt 12, Fable chọn ảnh trước), ảnh cho từng từ vựng (đợt 13), các màn làm bài bên trong (chép chính tả, bài đọc, bài viết, làm bài tập), Hôm nay, Tra từ, Sổ tay, Khoá học.

## 0. Tình trạng lúc soạn (đã kiểm, không cần dò lại)

- **Lỗi sáng tối**: `components/CayChuDe.tsx`, ô Học tiếp dùng `bg-tim` với thanh và nút `bg-nhan`. Ở bản tối `--color-tim` và `--color-nhan` là **cùng một màu mơ** (`design/tokens.css`), nên thanh và nút chìm vào nền. Sửa ở mục 4.2 (dùng `bg-box`, `text-on-box`: tối ở cả hai bản). Chỗ khác trong app không ghép `bg-tim` với `bg-nhan`.
- **Ảnh bìa đã có trong kho**: `public/anh/bia/` (38 file JPEG, 2,9 MB, chưa commit lúc soạn thì commit cùng bước 1) và `public/anh/bia/bia.json` (tên, `focus` [x, y] phần trăm, `alt_vi`, `alt_en`, nguồn, giấy phép; tất cả CC0 từ Wikimedia Commons). Mỗi ảnh hai cỡ: `<ten>-600.jpg`, `<ten>-1200.jpg` (tỉ lệ gốc, khoảng 3:2).
  - Ô Luyện tập: `lt-nghe`, `lt-doc`, `lt-viet`, `lt-noi`, `lt-de`, `lt-ngu-phap`, `lt-bai-tap`.
  - Bìa chương A1: `k01` đến `k12`.
  - Nguồn: `tools/anh-ngay/bia.json` (từ khoá) → workflow `tim-bia` → Fable xem, chọn vào `tools/anh-ngay/bia-chon.json` → workflow `tai-bia` → `ci-results:anh-bia/`. Đổi ảnh thì sửa `bia-chon.json`, đẩy nhánh, rồi `git show origin/ci-results:anh-bia/<file> > public/anh/bia/<file>`. Opus không đổi ảnh.
- Chủ đề vừa của dữ liệu thật là 72 chương `K01`..`K72`, 12 chương mỗi cấp; slug dạng `lw-k01-hallo` (`GoiTuVung.php` dòng 283). Mỗi cấp còn có thể có một mục "Extra vocabulary <cấp>" (slug `lw-x-a1`), không có bìa.
- Web thật chưa có bộ bài tập (`GET /bai-tap` trả `sets: []`) nên Luyện tập đang hiện câu "Chưa có bài tập…" dưới cùng.
- Xu đang hiện ở: `luyenTap/BaiTap.tsx` (ô `O`, `xuMoiCau`), `components/ChonCheDo.tsx` (`cheDo.xu`), `luyenTap/ChayBai.tsx` (dòng `lamBai.xu`, `lamBai.quaNhanh`), `screens/HomNay.tsx` (`homNay.xu`), `screens/ThanhTich.tsx` (mục Xu, nhật ký xu, `thanhTich.thuong` ở huy hiệu, **nút mua đóng băng chuỗi bằng xu**). Trước khi sửa: `grep -rnE "Coins|coins|\bxu\b|\.xu'" resources/js/app --include=*.tsx | grep -v test` để bắt chỗ còn sót (kể cả màn L của các trang đó).

## 1. Bước 1: ẩn xu, sửa lỗi sáng tối (lên `main` riêng, trước bước 2)

### 1.1 Ẩn xu

- File mới `lib/xu.ts`: `export const HIEN_XU = false;` kèm một dòng chú thích (người dùng 19/12: xu chưa có chỗ dùng, tạm ẩn; bật lại thì đổi thành `true`). **Máy chủ không đổi gì**: vẫn tính, vẫn trả xu trong API.
- Mọi chỗ hiện xu ở mục 0 bọc bằng `HIEN_XU`: số xu, biểu tượng đồng xu, dòng "+n xu", "làm quá nhanh nên không cộng xu", mục Xu và nhật ký xu ở Thành tích, phần thưởng xu ở huy hiệu.
- **Đóng băng chuỗi** (Thành tích): số lượt đang có và lời giải thích vẫn hiện; **nút mua bằng xu và câu "Chưa đủ xu" ẩn theo `HIEN_XU`**. Lượt đóng băng đang có vẫn tự dùng như cũ. (Người dùng được báo điều này trong lời nhắn kèm bản xem thử; lời giao việc nói khác thì theo lời giao việc.)
- Không xoá khoá `i18n`, không xoá code tính xu: chỉ ẩn.
- Test: mỗi màn một test "không còn chữ xu" (`queryByText(/xu/i)` là `null` ở các chỗ trên; Thành tích: không có nút mua, vẫn có số lượt đóng băng); test cũ kiểm chữ xu thì đặt `vi.mock('../lib/xu', () => ({ HIEN_XU: true }))` để giữ một test cho nhánh bật, còn lại sửa theo nhánh ẩn. e2e: `grep -rn "xu\b" tests/e2e` rồi sửa.

### 1.2 Ô Học tiếp ở bản tối

Sửa ngay phần màu (bố cục mới của ô ở mục 4.2 làm ở bước 3): `bg-tim` → `bg-box`, `text-on-tim` → `text-on-box`, `hover:bg-tim-strong` → `hover:bg-box/90`, rãnh thanh `bg-on-tim/25` → `bg-on-box/25`, bỏ nút chạy tròn. Test Vitest: lớp của ô có `bg-box`, không có `bg-tim`. e2e `giao-dien-l.spec.ts`: ở bản tối, màu nền của ô khác màu của thanh tiến độ (so `getComputedStyle` hai phần tử).

Đẩy nhánh, CI xanh, lên `main`.

## 2. Bước 2: trang Luyện tập (`/bai-tap`)

### 2.1 Thành phần dùng chung (làm trước, bước 3 dùng lại)

- `lib/bia.ts`: kiểu `Bia = { ten, focus: [number, number], alt_vi, alt_en }`, mảng chép từ `public/anh/bia/bia.json` (chỉ các trường đó; có test so với file JSON để hai bên không lệch), `bia(ten)`, và `biaChuDeVua(slug)`: lấy `kNN` từ `/^lw-(k\d\d)-/`, trả `Bia | null`.
- `components/OAnh.tsx` (ô ảnh): `Link` khối, bo `rounded-lg`, `overflow-hidden`, nền `bg-sunken`, tỉ lệ `aspect-[4/3]` (prop `rong` thì `col-span-2 aspect-[2/1]` ở điện thoại, từ `md` trở lên như ô thường). Bên trong: `<img>` phủ kín (`object-cover`, `object-position` theo `focus`, `srcSet` 600 và 1200, `sizes`, `loading="lazy"`, `decoding="async"`, `alt=""` vì tên ô đã nói đủ), lớp phủ tối dần từ dưới lên (từ 30% chiều cao; dưới cùng `rgb(15 18 28 / .92)`), **tên** ở góc trái dưới: chữ màu ngà cố định (không theo bản sáng tối), `font-bold`, phông tiêu đề, có bóng chữ nhẹ. Tuỳ chọn: `tienDo` (0 đến 100: vạch 4px màu `nhan` sát đáy ảnh, `aria-hidden`), `xong` (ô vuông nhỏ `rounded-sm` nền `nhan` có dấu tích ở góc phải trên), `khoa` (`DauKhoa` ở góc phải trên), `nhanDoc` (tên cho trình đọc khi cần thêm tiến độ). Không có ảnh (`bia` là `null`, hoặc ảnh lỗi tải: bắt `onError`): ô nền `bg-sunken` có viền `border-line`, tên màu `text-ink` ở góc trái dưới, không lớp phủ. Vòng tiêu điểm thấy rõ trên ảnh (`focus-visible:outline` lệch ra ngoài).
- `components/BannerTrang.tsx` (đầu trang con): khối bo `rounded-lg` cao 132px (từ `md`: 180px), ảnh phủ kín theo `focus`, lớp phủ tối, **nút quay lại** vuông 40px `rounded-md` nền tối trong suốt ở góc trái trên (`Link`, `aria-label` "Về {tên trang cha}"), `h1` màu ngà ở góc trái dưới (`lang="de"` khi là tên tiếng Đức). Không có ảnh: nền `bg-box`, chữ `text-on-box`. Thay cho cụm "link ‹ Luyện tập + h1 + đoạn mô tả" ở các trang con.
- `LOP_CHIP` (`luyenTap/chung.tsx`): `rounded-pill` → `rounded-md` (ô lọc khắp app thành chữ nhật bo góc), bỏ nhánh `laGiaoDienL()`.
- `LOP_TAB(on)` (cùng file): tab chữ có gạch chân, không viền, không nền: `min-h-11 px-4 font-semibold border-b-[3px] -mb-px`, đang chọn `border-tim text-ink`, còn lại `border-transparent text-ink-2 hover:text-ink`; hàng tab có `border-b border-line`, cuộn ngang khi thiếu chỗ. `LocChip` (`components/ThuVienL.tsx`) thêm prop `dang?: 'o' | 'tab'` (mặc định `o`): `tab` thì dùng `LOP_TAB` và hàng có gạch dưới. **Vai trò và tên không đổi** (`role="group"`, nút `aria-pressed`), nên test cũ tìm theo vai trò vẫn chạy.

### 2.2 Trang Luyện tập mới (khung 1 của bản xem thử)

Từ trên xuống, chỉ có hai khối:

1. `h1` "Luyện tập" `sr-only`.
2. **Lưới ô ảnh** (`nav aria-label` "Cách luyện"; `grid-cols-2 gap-2.5`, từ `md` `grid-cols-4 gap-3.5`), theo thứ tự: Nghe (`/nghe`, `lt-nghe`), Đọc (`/doc`, `lt-doc`), Viết (`/viet`, `lt-viet`, chỉ khi `coAi`), Nói (`/noi`, `lt-noi`, chỉ khi `coAi`), Đề luyện (`/de-luyen`, `lt-de`), Ngữ pháp (`/ngu-phap`, `lt-ngu-phap`), Bài tập (`/bai-tap/bo`, `lt-bai-tap`, **chỉ khi `sets` không rỗng**). Số ô lẻ thì ô đầu có `rong`. Mỗi ô chỉ có ảnh và tên.
3. **Luyện nhanh**: nhãn nhỏ "Luyện nhanh" (`h2`, `text-label text-ink-2`), rồi lưới ô vuông nhỏ (`grid-cols-4 gap-2`, từ `md` mỗi ô rộng 150px): ô `rounded-lg bg-sunken`, cao tối thiểu 76px, biểu tượng 22px màu `ink-2` trên, tên một đến hai chữ dưới (`text-label font-semibold`). Các ô: Trộn câu (`Shuffle`, `/bai-tap/lam?n=15`, chỉ khi có bộ bài), Điền câu (`PencilLine`, `/bai-tap/dien-cau`), Động từ (`Table2`, `/bai-tap/chia-dong-tu`), Số nhiều (`Tally5`, `/so-nhieu`, chỉ khi có bộ `section === 'plural'`), Viết câu (`MessageSquareText`, `/bai-tap/viet-cau`, chỉ khi `coAi`), Câu sai (`RefreshCcw`, `/bai-tap/lam?on=1&n=15`, chỉ khi `sai > 0`; số câu sai vào `aria-label`). Ô phụ thuộc `GET /bai-tap` chỉ vẽ sau khi có dữ liệu (không vẽ rồi rút lại); lỗi tải thì coi như không có bộ bài, không báo lỗi ở trang này.

Bỏ khỏi trang: mô tả từng ô, dòng xu, hai đề nhóm "Kỹ năng", "Ngữ pháp và bài tập", dòng "đã thuộc x/y", dãy ô cấp và ô Ôn tập, nút Bảng động từ, danh sách bộ bài, câu "Chưa có bài tập…". Bỏ nhánh `!giaoDienL` (lưới cũ) trong `BaiTap.tsx`.

Chữ mới ở `i18n` (khối `luyenTapL`, hai tiếng): Nghe/Listening, Đọc/Reading, Viết/Writing, Nói/Speaking, Đề luyện/Practice tests, Ngữ pháp/Grammar, Bài tập/Exercises, Luyện nhanh/Quick practice, Trộn câu/Mixed, Điền câu/Fill in, Động từ/Verbs, Số nhiều/Plurals, Viết câu/Sentences, Câu sai/Mistakes, "Câu sai, {n} câu"/"Mistakes, {n} questions", "Về {ten}"/"Back to {ten}". Khoá cũ hết nơi dùng thì xoá ở cả hai file.

### 2.3 Trang con mới "Bài tập" (`/bai-tap/bo`)

- Màn mới `BaiTapBo` (cùng file hoặc file riêng): `BannerTrang` (ảnh `lt-bai-tap`, tên "Bài tập", về `/bai-tap`), rồi hàng tab (`LOP_TAB`): A1, A2, B1, B2 (chọn nhiều như `LocCap` hiện có, giữ `?cap=`) và "Ôn tập" (`?tab=on-tap`), rồi **đúng phần danh sách đang có** (`TheoCap`, `PhanOnTap`, ô chọn cách chấm khi Ôn tập, câu rỗng, lỗi tải). Dòng "đã thuộc x/y" thành một dòng nhỏ dưới hàng tab.
- Đường quay về trong danh sách: `ve="/bai-tap"` → `/bai-tap/bo`, `/bai-tap?tab=on-tap` → `/bai-tap/bo?tab=on-tap`. Chỗ khác trong app dẫn tới `/bai-tap?tab=on-tap` hay `/bai-tap?cap=` (`grep -rn "bai-tap?\|/bai-tap'" resources/js/app`) thì đổi sang `/bai-tap/bo…`; `/bai-tap` có `tab` hoặc `cap` trên đường dẫn thì `Navigate` sang `/bai-tap/bo` giữ nguyên tham số.
- Link "Bảng động từ" (`/dong-tu`): một dòng link ở đầu trang Ngữ pháp (đang có sẵn `NutLink`) và ở màn Chia động từ; không nằm ở trang Luyện tập nữa.
- `ShellL.tsx`: mục Luyện tập sáng ở mọi đường con như cũ (kiểm `cung`).

### 2.4 Test của bước 2

- Vitest: viết lại `BaiTapL.test.tsx`, sửa `LuyenTap.test.tsx`, `G3.test.tsx`, `TiengAnh.test.tsx` theo bố cục mới: thứ tự và đường dẫn các ô; không `coAi` thì không có Viết, Nói, Viết câu; `sets` rỗng thì không có ô Bài tập, Trộn câu, Số nhiều và không có câu "Chưa có bài tập"; có câu sai thì có ô Câu sai kèm số trong tên; ô ảnh có `img` với `srcset` hai cỡ; không còn mô tả, không còn xu; `/bai-tap?tab=on-tap` chuyển sang `/bai-tap/bo?tab=on-tap`; `BaiTapBo` giữ mọi test cũ của danh sách bộ (lọc cấp, Ôn tập, cách chấm, đường làm bộ có `ve` mới). `OAnh`, `BannerTrang`, `bia.ts` có test riêng (có ảnh, không có ảnh, tiến độ, xong, khoá; `biaChuDeVua('lw-k01-hallo')`, `('lw-x-a1')` là `null`, `k13` chưa có là `null`).
- e2e: `grep -rn "bai-tap\|Luyện nhanh\|Chép chính tả\|Kỹ năng\|Ngữ pháp và bài tập\|Bảng động từ\|xu mỗi câu" tests/e2e` rồi sửa. `giao-dien-l.spec.ts`: `kiemMan` cho `/app/bai-tap` sáng và tối, thêm 320px; chờ ảnh đầu tiên tải xong (`naturalWidth > 0`) rồi mới chụp; `/app/bai-tap/bo`.

## 3. Bước 3: các trang con của Luyện tập

Áp cùng một khuôn (khung 2 của bản xem thử) cho: `nghe/Nghe.tsx` (ảnh `lt-nghe`), `doc/DanhSachDoc.tsx` (`lt-doc`), `viet/DanhSachViet.tsx` (`lt-viet`), `noi/DanhSachNoi.tsx` (`lt-noi`), `de/DanhSachDe.tsx` (`lt-de`), `luyenTap/NguPhap.tsx` màn danh sách (`lt-ngu-phap`), `SoNhieu` (`lt-bai-tap`), `luyenTap/DongTu.tsx` màn Bảng động từ (`lt-ngu-phap`):

1. Đầu trang: `BannerTrang` thay link quay lại, `h1` và đoạn mô tả. Đoạn mô tả bỏ khỏi màn hình (khoá `i18n` hết nơi dùng thì xoá).
2. Lọc cấp: `LocChip dang="tab"` ngay dưới banner. Bộ lọc khác của trang (kiểu bài ở Đọc…) giữ ô `LOP_CHIP` ở hàng thứ hai. Không bỏ bộ lọc nào.
3. Dòng thư viện (`DongThuVien`): chỉ còn **tên** và **kết quả**. Dòng phụ (`phu`) không vẽ ra màn hình nữa, thành `title` của link và chữ `sr-only`; bỏ mũi tên cuối dòng; ô kết quả bo `rounded-md`; `dat` mà không có điểm số thì hiện dấu tích (biểu tượng `Check`, màu `tim`, tên cho trình đọc là chữ kết quả cũ). Thanh `thanh` giữ. Cao tối thiểu 56px.
4. Đề mục phụ trong trang (`h2` "Thư viện", "Chưa đạt", "Của tôi" ở Nghe; đề cấp ở Ngữ pháp): giữ, nhưng cỡ `text-label font-semibold text-ink-2` thay cho `text-title` và gạch đậm `border-b-2 border-ink`. Nút phụ đứng cạnh `h1` cũ (vd "Bảng động từ", "Số nhiều", "Luyện bài tập" ở Ngữ pháp; "Bài lý thuyết", "Ôn trộn" ở Số nhiều) thành một hàng dưới banner, giữ nguyên chức năng.
5. Bỏ nhánh `!laGiaoDienL()` trong các file đụng tới (giữ nhánh L).

Không đổi: form thêm bài nghe, mọi màn làm bài, API.

Test: Vitest của từng trang (`ThuVienL.test.tsx`, `Nghe*.test.tsx`, `DanhSachDoc.test.tsx`, `DanhSachDe.test.tsx`, `DanhSachViet*.test.tsx`, `DanhSachNoi*.test.tsx`, `NguPhap*.test.tsx`…) sửa theo: có banner với `h1` và link về `/bai-tap`; không còn đoạn mô tả; dòng thư viện không còn dòng phụ nhìn thấy nhưng `title` có; dấu tích có tên. e2e: các spec đang tìm chữ của dòng phụ (`toContainText('A1 · Khoảng 30 từ')`…) đổi sang `title` hoặc bỏ; `giao-dien-l.spec.ts` "Luyện tập L…" sửa theo tab và banner, giữ kiểm 320px.

## 4. Bước 4: trang Chủ đề (khung 3, 4, 5 của bản xem thử)

### 4.1 Dãy cấp

`CayChuDe.tsx`: dãy ô nhóm dùng `LOP_TAB` thay `LOP_CHIP` (vẫn `role="group"` tên "Nhóm", nút `aria-pressed`, `?nhom=`).

### 4.2 Ô Học tiếp

Khối ngang bo `rounded-lg`, `bg-box text-on-box`, cao tối thiểu 92px, tối đa rộng 520px từ `md`: bên trái là ảnh bìa của chương chứa chủ đề (`biaChuDeVua(slug chủ đề vừa)`, rộng 112px, phủ kín chiều cao; không có bìa thì không có cột ảnh), bên phải là chữ nhỏ "Học tiếp" (`chuDe.hocTiep`), tên chủ đề (phông tiêu đề, `lang="de"`), thanh tiến độ 5px (rãnh `bg-on-box/25`, phần đã học `bg-nhan`). Không nút chạy. Cả khối là một link, `aria-label` và đích như đợt 10.

### 4.3 Lưới chủ đề vừa

- Thay danh sách gập mở bằng **lưới `OAnh`** (`grid-cols-2`, `md:grid-cols-3`, `lg:grid-cols-4`): mỗi chủ đề vừa một ô: ảnh `biaChuDeVua(slug)`, tên là phần trước ` · ` (`lang="de"`), `tienDo` = phần trăm số từ đã học của cả mục (chỉ vẽ khi lớn hơn 0), `xong` khi học hết, `nhanDoc` "{tên}, đã học {x}/{n} từ". Mục không có bìa (A2 đến C2 cho tới đợt 12, "Extra vocabulary"): ô chữ như mục 2.1.
- Bấm một ô: **không gập mở tại chỗ**, mà thêm `?muc=<slug chủ đề vừa>` vào đường dẫn (`push`, giữ `nhom`). Khi có `muc` hợp lệ, trang hiện **màn của mục đó** thay cho dãy cấp, ô Học tiếp và lưới (khung 4): `BannerTrang` cao 168px (ảnh bìa của mục, tên trước ` · `, nút về `?nhom=` với `aria-label` "Về {tên nhóm}"), rồi danh sách chủ đề nhỏ: mỗi dòng là link tới `/chu-de/<slug>` cao tối thiểu 56px: tên (phần trước ` — `, `lang="de"`, phần sau thành `title`; đang học dở thì `font-bold`), bên phải là **thanh nhỏ** 44×5px (`role="img"`, `aria-label` "{x}/{n} từ"; học hết thì thay bằng dấu tích có tên "đã học hết"; chủ đề khoá thì `DauKhoa`). Cuối danh sách: `TaiVeMay slugs gon` như đợt 10. `muc` lạ thì bỏ qua (hiện lưới).
- Xoá `VongTienDo.tsx` và test của nó (hết nơi dùng). Thanh nhỏ viết thành component `ThanhTienDoNho` (hoặc dùng lại `ThanhNho` ở `luyenTap/chung.tsx` nếu đủ: kiểm trước).
- Trang một chủ đề (`screens/ChuDe.tsx`): link quay lại trỏ `/chu-de?nhom=<nhóm>&muc=<slug chủ đề vừa>` (API đã trả `parent`), chữ là tên chủ đề vừa (trước ` · `); không có `parent` thì như đợt 10.
- Trang Giao tiếp (`/giao-tiep`) dùng chung code: giữ chạy được (không có bìa thì ô chữ).

### 4.4 Test của bước 4

- Vitest `ChuDeIndex.test.tsx`: sửa các test gập mở thành lưới và màn mục: lưới có đủ ô theo thứ tự, ô có bìa có `img`, ô không bìa không có `img`; bấm ô thì đường dẫn có `muc`, hiện banner và các chủ đề nhỏ, không còn lưới; nút về bỏ `muc`; `muc` lạ; thanh nhỏ ba trạng thái (0, dở, hết) kèm tên; chủ đề khoá; ô Học tiếp có `bg-box`, có ảnh khi chương có bìa; nút tải ở cuối màn mục (ba test "Tải cả mục về máy" mở màn mục trước). `ChuDe.test.tsx`: link quay lại có `muc`.
- e2e: `noi-dung.spec.ts` (test "Chủ đề (đợt 10)…": bấm ô chủ đề vừa rồi mới bấm chủ đề nhỏ; link quay lại có `muc`), các spec khác bấm qua cây chủ đề (`grep -rn "app/chu-de'" tests/e2e`). `giao-dien-l.spec.ts`: `kiemMan` cho `/app/chu-de` và `/app/chu-de?nhom=…&muc=…`, sáng, tối, 320px.

## 5. Thứ tự làm

- [x] Đầu lượt: `git fetch`, rebase theo `main`, ghi `docs/phoi-hop.md` (giữ: `screens/luyenTap/BaiTap.tsx`, `chung.tsx`, `NguPhap.tsx`, `DongTu.tsx`, `nghe/Nghe.tsx`, `doc/DanhSachDoc.tsx`, `viet/DanhSachViet.tsx`, `noi/DanhSachNoi.tsx`, `de/DanhSachDe.tsx`, `components/ThuVienL.tsx`, `CayChuDe.tsx`, `ChonCheDo.tsx`, `screens/ChuDe.tsx`, `ChuDeIndex.tsx`, `ThanhTich.tsx`, `HomNay.tsx`, `public/anh/bia/**`, `tools/anh-ngay/bia*.json`, `tai_bia.py`), đẩy (`[skip ci]`).
- [x] Bước 1 (mục 1) kèm commit `public/anh/bia/`. CI xanh, `git merge-base --is-ancestor origin/main HEAD`, `git push origin HEAD:main`, chờ deploy.
- [x] Bước 2 (mục 2), bước 3 (mục 3), bước 4 (mục 4): mỗi bước một lần đẩy nhánh; chạy đủ Vitest, ESLint, `tsc` trước khi đẩy. Có thể lên `main` sau từng bước khi CI xanh (người dùng đã đồng ý trong lời giao việc) hoặc gộp bước 2 đến 4.
- [x] Tài liệu: file này (mục 6), `docs/viec-giao-dien-l.md` (dòng đợt 11), `docs/phoi-hop.md` (nhả file), `docs/huong-dan-lam-viec.md` (đoạn "Có thêm từ đợt 11": `HIEN_XU`; ảnh bìa ở `public/anh/bia/`, `lib/bia.ts`, cách đổi ảnh; `OAnh`, `BannerTrang`, `LOP_TAB`, `LocChip dang`; `/bai-tap` là trang ô ảnh, danh sách bộ ở `/bai-tap/bo`; trang Chủ đề là lưới, `?muc=`; không còn `VongTienDo`), `DESIGN.md` (gạch đầu dòng: ảnh thay chữ ở trang mục lục; ô ảnh có lớp phủ tối và chữ ngà cố định; không hình tròn: ô lọc `rounded-md`, tab gạch chân cho cấp, tiến độ là thanh; khối tối dùng `box`, không ghép `tim` với `nhan`).
- [x] Lên `main` 19/12 (bước 1 `a6aaedd`; bước 2 đến 4 `5308c76`).
- [x] Báo người dùng (tiếng Việt, ngắn): đã lên `main`; nhờ xem trên điện thoại và máy tính, sáng và tối: Luyện tập, một trang con, Chủ đề; nhắc phần đã ẩn hay dời (xu và nút mua đóng băng; danh sách bộ bài sang "Bài tập"; nút Bảng động từ sang Ngữ pháp; dòng phụ của bài trong thư viện; mô tả đầu trang con); nhắc A2 đến C2 chưa có ảnh bìa (đợt 12).

## 6. Ghi chú khi làm

- 19/12, bước 1 (`a6aaedd`, lên `main`): `lib/xu.ts` (`HIEN_XU = false`) bọc xu ở `ChonCheDo`, `ChayBai` (dòng xu, làm quá nhanh), `BaiTap` (ô cũ), `HomNay` (bản cũ), `ThanhTich` (mục Xu, nhật ký, nút mua và dòng trạng thái mua, thưởng xu ở huy hiệu). Test nhánh bật giữ bằng `vi.mock('../lib/xu', () => ({ HIEN_XU: true }))` ở `Tuan7`, `HomNay`, `LuyenTap`; nhánh ẩn ở `screens/AnXu.test.tsx`. e2e `tuan7`, `luyen-tap` đổi theo nhánh ẩn. Ô Học tiếp `bg-box`; e2e so màu nền ô và thanh.
- Bước 2 đến 4 (cùng một commit): `lib/bia.ts` chỉ giữ `ten`, `focus` (mô tả ảnh là chữ viết thẳng, `tests/js/chuVietThang.test.ts` không cho; ảnh trang trí nên `alt=""`); test đọc `bia.json` bằng `import` và kiểm đủ hai cỡ bằng `import.meta.glob`. `components/OAnh.tsx` có `OAnh` và `BannerTrang`; ô bo `rounded-md` (12px, như bản xem thử) thay vì `rounded-lg` (20px). `LOP_TAB`, `LOP_HANG_TAB` ở `luyenTap/chung.tsx`; `Choice` cũng thôi bo tròn. Luyện tập: `BaiTap` (lưới, Luyện nhanh), `BaiTapBo` (`/bai-tap/bo`); `/bai-tap?tab=`/`?cap=` chuyển sang `/bai-tap/bo`. Trang con: `BannerTrang` ở Nghe, Đọc, Viết, Nói, Đề luyện, Ngữ pháp (lọc cấp thành `LocChip dang="tab"`, nút "Làm bài tập" tới `/bai-tap/bo`), Số nhiều, Bảng động từ (về Ngữ pháp). Bỏ nhánh `!laGiaoDienL()` ở năm trang thư viện bằng `/tmp/cong/bo_l.py` (thay `l ? (A) : (B)` bằng `(A)`). `DongThuVien` (cũng dùng ở Khoá học): dòng phụ thành `title` và `sr-only`, kết quả không có số mà đạt thì dấu tích. Chủ đề: `CayChuDe.tsx` viết lại (tab, ô Học tiếp có ảnh, lưới `OAnh`, `?muc=` mở `ManMuc`, `ThanhTienDoNho`), `timMuc` dùng ở `ChuDeIndex` để chỉ có một `h1`; xoá `VongTienDo.tsx`; link quay lại ở trang một chủ đề tới `?nhom=&muc=`.
- Bẫy gặp: ô có `aria-label` khác chữ nhìn thấy ("Học tiếp: tên…" so với "Học tiếp" + tên) bị axe báo `label-content-name-mismatch`; dùng chữ `sr-only` nối sau chữ nhìn thấy. Bỏ dòng "+n xu" khiến e2e phiếu kiểm axe trước khi gửi xong (nút còn đổi màu); chờ dòng "Đang tải…" mất.
- Chưa làm: link "Bảng động từ" trong màn Chia động từ (màn làm bài dùng chung `ChayBai`, không thêm); Bảng động từ vẫn tới được từ Ngữ pháp.
- Test: Vitest viết lại `ChuDeIndex.test.tsx`, phần Bài tập của `LuyenTap.test.tsx`, test thư viện (`ThuVienL`, `DanhSachDoc`, `DanhSachViet`, `DanhSachNoi`, `DanhSachDe`, `Nghe`, `GoiKhoa`, `KhoaHoc`), `ChoiceL.test.tsx`; mới `OAnh.test.tsx`, `lib/bia.test.ts`; xoá `BaiTapL.test.tsx`. e2e: `giao-dien-l` (Luyện tập, `/bai-tap/bo`, Ngữ pháp 320px; màn mục sáng, tối, 320px; chờ ảnh đầu tải xong), `noi-dung`, `app`, `luyen-tap`, `g5-tuan3`, `g5-tuan5` đến `g5-tuan8`.

- Bẫy đã gặp ở đợt 10: `git add <file>` rồi `commit` vẫn kèm các file đã `git rm` trước đó; Pint không cho dòng trống cuối file PHP; `useApi` nhớ dữ liệu giữa các lần vẽ trong một test (mỗi test dữ liệu riêng); test dùng `TaiVeMay` cần `import 'fake-indexeddb/auto'`.
- Điền câu (`/bai-tap/dien-cau`) và Chia động từ (`/dong-tu/luyen`) lấy dữ liệu từ thẻ và bảng động từ, không phụ thuộc bộ bài tập: luôn hiện.
- Chữ đặt trên ảnh: axe không tính được tương phản (báo "cần xem", không phải lỗi); lớp phủ dưới chữ phải đủ tối với cả ảnh sáng nhất (`k04`, `lt-doc`): kiểm bằng mắt ở ảnh chụp CI (`[anh]` chỉ dùng trên nhánh, không đưa commit có `[anh]` lên `main`).
- Ảnh bìa là file tĩnh trong `public/`, không qua service worker riêng; mất mạng hay ảnh lỗi (`onError`) thì ô chuyển sang dạng chữ của mục 2.1 (nền `bg-sunken`, tên màu `text-ink`), không để chữ ngà trên nền sáng.
