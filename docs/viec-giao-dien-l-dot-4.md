# Giao diện L, đợt 4: Hôm nay mới, màn Ảnh hôm nay, Tiến độ, đổi chế độ học

Viết 11/12/2026. Đợt 3 xong trên nhánh, chưa lên `main` (`main` ở `aa414ea`). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 4. Không dò lại, không tra web, không bàn lại quyết định.

**Xong đợt này thì có gì (chỉ ở giao diện L; giao diện cũ không đổi gì):**

- Hôm nay chỉ còn lời chào, thẻ chính (ảnh của ngày, số thẻ, nút Bắt đầu học, dòng chế độ học) và thanh mục tiêu ngày.
- Bắt đầu học mở chế độ dùng lần trước; nút "Đổi chế độ" mở 7 ô chế độ ngay dưới nút học.
- Màn mới `/anh-hom-nay`: ảnh lớn, danh sách từ (nghe, lưu Sổ tay, mở thẻ), nút "Học N từ này".
- Bấm nhãn từ trên ảnh mở phiếu từ nhỏ (nghe, nghĩa, lưu Sổ tay, mở thẻ).
- `/thanh-tich` thành màn **Tiến độ**: 14 ngày, sáu mức thẻ, đến hạn theo chủ đề, các dòng nhắc (câu sai, thẻ tạm ngưng, lộ trình, kỹ năng, mục tiêu cấp), rồi phần Thành tích cũ (chuỗi, xu, huy hiệu).
- "Số từ mới mỗi lượt" chuyển sang Cài đặt, mục lịch học.
- Máy chủ: `POST /hoc/phien` nhận thêm `cards` (tối đa 3 mã thẻ) cho nút "Học N từ này".

**Không làm đợt này:** phiên học theo mẫu mới, tức 7 chế độ học (đợt 4b, file riêng); lưu ảnh hôm nay cho lúc mất mạng (Hôm nay hiện cũng không chạy khi mất mạng: không có ảnh thì thẻ chính hiện không ảnh); kéo thả nhãn; logo (chưa có file).

## 0. Tình trạng lúc soạn

- Phiên kia không còn giữ file nào. Đầu lượt: `git fetch -q origin && git rebase origin/main` (nếu `main` đã có đợt 3 thì rebase êm), sửa dòng của mình trong `docs/phoi-hop.md` (thêm các file ở mục 2), commit, đẩy.
- Không migration, không gói composer hay npm mới.
- Mọi phần mới chỉ hiện khi `laGiaoDienL()` (`lib/giaoDien.ts`). **Không sửa test cũ của giao diện cũ**; test nào của giao diện cũ đỏ nghĩa là đã làm đổi giao diện cũ, phải sửa code.
- Ngoại lệ duy nhất: `components/ShellL.test.tsx` (test của đợt 2) đổi nhãn "Thành tích" thành "Tiến độ" ở hai chỗ (dòng 99, 145).

## 1. Quyết định đã chốt

### 1.1 Chia file (để không phá giao diện cũ, không vi phạm luật hook)

- `screens/HomNay.tsx`: đổi tên hàm hiện có thành `HomNayCu` (không xuất), thêm `export function HomNay() { return laGiaoDienL() ? <HomNayL /> : <HomNayCu />; }`. Chuyển ra file mới `components/HomNayChung.tsx`, xuất ra và dùng lại ở cả hai nơi, **không đổi hành vi**: `dayLabel`, `phanNgay`, `MuoiBonNgay` (kèm `TodayRing`), `ThemHomNay`, `DaiDieuKhoan`, `DaiBaoMoBan`. `HomNayCu` import lại từ đó.
- File mới: `screens/HomNayL.tsx`, `screens/AnhHomNay.tsx`, `components/AnhNgay.tsx` (`AnhCuaNgay`, `PhieuTu`), `components/TienDoHoc.tsx`, `lib/anhNgay.ts`, `lib/cheDoGanNhat.ts`.
- `App.tsx`: thêm một dòng `<Route path="anh-hom-nay" element={<AnhHomNay />} />` cạnh `hom-nay`. Route có ở cả hai giao diện; chỉ giao diện L có link tới.

### 1.2 `lib/anhNgay.ts`

```ts
export type TuAnh = { front: string; meaning: string; x: number; y: number; main: boolean; card: TheTomTat | null };
export type AnhNgay = { day: number; title: string; place: string | null; alt: string; src: Record<'480' | '960' | '1920', string>;
  width: number; height: number; focus: { x: number; y: number }; words: TuAnh[] };
export const useAnhHomNay = () => useApi<{ data: AnhNgay | null }>('/anh-hom-nay');
/** Link học các từ có thẻ của ảnh; null khi không từ nào có thẻ. */
export function duongHocCacTu(a: AnhNgay): string | null; // '/hoc?the=12,34'
export const tuChinh = (a: AnhNgay) => a.words.find((w) => w.main) ?? a.words[0];
```

`TheTomTat` lấy từ `lib/noiDung.ts`. Khoá `src` từ JSON là chuỗi (`'480'`), PHP trả số nhưng JSON thành chuỗi.

### 1.3 `lib/cheDoGanNhat.ts`

- Khoá `localStorage` `lernbuch.cheDoGanNhat`; `docCheDo(): CheDo` (đọc lỗi hay giá trị lạ thì `'flashcard'`, dùng `laCheDo`), `ghiCheDo(m: CheDo)` (lỗi thì bỏ qua), mỗi hàm bọc `try/catch`.
- `Hoc.tsx` gọi `ghiCheDo(cheDo)` khi phiên lập xong (cả khi mất mạng lập từ máy). Không ghi khi phiên theo `?the=`.
- `duongBatDau(toi)`: chế độ đọc được mà `coCheDo(toi, m)` sai thì dùng `'flashcard'`; trả `'/hoc'` hoặc `` `/hoc?che-do=${m}` ``.

### 1.4 Hôm nay L (`screens/HomNayL.tsx`)

Dữ liệu: `useApi('/hom-nay')` như cũ (kể cả `khiNhanLo`) và `useAnhHomNay()`. Ảnh lỗi hay chưa về thì thẻ chính vẫn vẽ, chỉ không có ảnh; không hiện lỗi cho ảnh. Đang tải `/hom-nay`: `DangTai` như cũ.

Thứ tự, trên cùng một cột ở điện thoại (`< md`), hai cột ở máy tính (`md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]`, ảnh bên trái):

1. `DaiDieuKhoan`, `DaiBaoMoBan` (giữ nguyên, trên đầu, rộng hết).
2. Dòng ngày `dayLabel(d.date)` (chữ nhỏ, `text-ink-2`) và `h1` lời chào theo giờ ở `d.timezone`: 4 giờ tới trước 11 giờ "Chào buổi sáng", 11 giờ tới trước 18 giờ "Chào buổi chiều", còn lại "Chào buổi tối". Tính giờ bằng `Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone })`; múi giờ sai thì dùng giờ máy.
3. **Ảnh** (`<AnhCuaNgay anh kieu="the" />`, mục 1.5), chỉ khi có ảnh.
4. **Thẻ chính** (nền `bg-sheet`, `rounded-lg`, `shadow-raised`, đệm 20 đến 24px):
   - Số lớn `t('homNayL.soThe', { n: on + newNext })` ("21 thẻ"), phông tiêu đề.
   - Câu `homNayL.chiTiet` ("12 thẻ cần ôn và 9 từ mới"), có chủ đề thì thêm `homNayL.chuDe` (", chủ đề Ở siêu thị", tên là link tới `/chu-de/{slug}`). `on`, `newNext` tính như `HomNayCu` (giữ `soOnHomNay`, `settings.newPerSession`).
   - Nút chính `Link` tới `duongBatDau(toi)`, chữ "Bắt đầu học", cao ít nhất 52px, rộng hết, `bg-tim text-on-tim`. Không còn gì để học (`on === 0 && newNext === 0`): không có nút, hiện câu `homNay.daOnHet` và `homNay.chonThemO` (đã có).
   - Dòng nhỏ dưới nút: "Chế độ: Flashcard." (`t('homNayL.cheDo', { ten: t(\`cheDo.${m}\`) })`) và nút chữ "Đổi chế độ" (`button`, `aria-expanded`, `aria-controls`). Mở: hiện `<ChonCheDo nhan={t('homNay.cheDoHoc')} />` ngay dưới (có sẵn, đã có dấu khoá theo gói). Esc trong khối thì đóng và trả tiêu điểm về nút.
5. **Mục tiêu ngày**: thanh `progressbar` như `TodayPanel` cũ nhưng dùng `transform: scaleX()` trên phần đầy (`origin-left`, `transition-transform`), không đổi `width`.
6. Một link chữ "Xem tiến độ" tới `/thanh-tich`. Không có gì khác: không `CardBox`, không 14 ngày, không đến hạn theo chủ đề, không 7 ô chế độ, không chọn số từ mới, không `ThemHomNay`.

Bản điện thoại: ảnh nằm **trong** thẻ chính, ở trên số thẻ (như mẫu `N-HomNay`); máy tính: ảnh ở cột trái, thẻ chính ở cột phải (mẫu `N-Dashboard`). Làm bằng một cây DOM, chia cột bằng CSS grid. Không dùng hai cây cho hai cỡ.

### 1.5 Ảnh và phiếu từ (`components/AnhNgay.tsx`)

`AnhCuaNgay({ anh, kieu }: { anh: AnhNgay; kieu: 'the' | 'lon' })`:

- `<img>` có `srcSet` ba cỡ, `sizes` (`'the'`: `(min-width: 768px) 58vw, 100vw`; `'lon'`: `(min-width: 768px) 720px, 100vw`), `width`, `height` (chống nhảy bố cục), `alt={anh.alt}`, nền chờ `bg-sunken`, `rounded-lg`, `loading="eager"` ở `'the'`, `decoding="async"`.
- **Không cắt ảnh**: khung theo đúng tỉ lệ `anh.width / anh.height` (`aspect-ratio`), để toạ độ nhãn đúng.
- Điện thoại (`< md`), kiểu `'the'`: chỉ một nhãn là từ chính, đặt cố định ở góc dưới trái ảnh (không theo toạ độ). Dưới ảnh một link rộng hết "Ảnh hôm nay có N từ" kèm mũi tên, tới `/anh-hom-nay`.
- Máy tính, và kiểu `'lon'` ở mọi cỡ: mọi từ là một nút nhãn đặt tại `left: x%; top: y%` với `translate(-50%, -50%)`, chặn trong khung (`max-width` và kẹp toạ độ 8% đến 92%). Kiểu `'the'` ở máy tính thêm dưới ảnh dòng "Ảnh hôm nay: {title}, {place}" và link "Xem N từ trong ảnh" tới `/anh-hom-nay`.
- Nhãn: `button`, nền `bg-paper`, `rounded-pill`, cao ít nhất 44px, `<b lang="de">front</b> meaning`; `aria-haspopup="dialog"`. Bấm thì mở `PhieuTu`.

`PhieuTu({ tu, onDong })`: hộp `role="dialog"` có `aria-modal`, `aria-labelledby` là từ tiếng Đức; điện thoại là tấm trượt từ đáy, máy tính là hộp nhỏ cạnh nhãn (đơn giản: hộp cố định giữa dưới màn, `max-w-sm`). Nội dung: từ (`lang="de"`), nghĩa, nút Nghe (`nghe(tu.front, { url: tu.card?.audio ?? null })` từ `lib/amThanh.ts`), nút sao Sổ tay chỉ khi có `card` (`aria-pressed`, gọi `api.sua('/the/${id}/so-tay', { starred })` như `CauBamDuoc.tsx` dòng 85 đến 95, cập nhật lạc quan, lỗi thì trả lại và báo `role="alert"`), link "Mở thẻ" tới `/tu/${card.id}` khi có `card`, nút Đóng. Esc đóng; mở thì tiêu điểm vào nút Đóng; đóng thì trả tiêu điểm về nhãn đã bấm. Khách xem thử (`toi.guest`): không có nút sao.

### 1.6 Màn Ảnh hôm nay (`screens/AnhHomNay.tsx`, `/anh-hom-nay`)

- `useTitle(t('anhNgay.tieuDe'))`. Đầu màn: link quay lại `/hom-nay` (`aria-label` "Quay lại Hôm nay"), `h1` "Ảnh hôm nay", dòng ngày.
- `<AnhCuaNgay kieu="lon" />`, rồi dòng `title, place`.
- Danh sách `ol` các từ theo thứ tự: số thứ tự, `lang="de"` từ, nghĩa; nút Nghe; nút sao khi có `card` (như phiếu từ); từ có `card` thì từ là link `/tu/{id}`.
- Nút chính "Học N từ này" (`t('anhNgay.hocCacTu', { n })`, N là số từ có thẻ) tới `duongHocCacTu(anh)`; không từ nào có thẻ thì không có nút.
- `data` null: câu `anhNgay.chuaCo` ("Hôm nay chưa có ảnh.") và link về Hôm nay. Lỗi mạng: `LoiTai`.
- Giao diện cũ mở thẳng đường này vẫn chạy (cùng màn), không cần link.

### 1.7 Học các từ của ảnh (`?the=`)

**Máy chủ** (`HocController::taoPhien`): luật thêm `'cards' => ['sometimes', 'array', 'min:1', 'max:3']`, `'cards.*' => ['integer', 'distinct', 'min:1']`; có `cards` cùng `topic` hay `review_only` thì 422 (`prohibits`). Có `cards`: kiểm chế độ theo gói như cũ (`KhoaNoiDung::canCheDo`), rồi gọi hàm mới `PhienHoc::taoTuThe(User $user, array $ids, string $cheDo, ?array $goi): array`:

- Chỉ giữ thẻ người học xem được (`NoiDung::cacThe($user)->whereIn('cards.id', $ids)->whereNull('cards.owner_user_id')`), bỏ thẻ ở chủ đề khoá theo gói (`KhoaNoiDung::chuDeKhoa($goi)` khi `$goi !== null`), giữ thứ tự của `$ids`.
- Thẻ đã có tiến độ là ôn (kể cả chưa tới hạn), thẻ chưa học là từ mới; `xenKe($on, $moi)`.
- Ghi `study_sessions` như `tao` (`topic_id` null) và trả cùng dạng mảng như `tao` (`topic` null, `new_topic` null). Không đổi "chủ đề đang học". Không thẻ nào còn lại: phiên 0 thẻ (app đã có màn `Empty`).

**App** (`Hoc.tsx`): đọc `the` (chuỗi số cách bằng dấu phẩy, tối đa 3, sai dạng thì bỏ qua như không có); có thì gửi `cards` thay cho `topic` và `review_only`; không gọi `giuPhien`; mất mạng thì vào trạng thái `mat-mang` (không lập phiên từ máy). Tổng kết giữ nguyên ("Học tiếp" mở phiên thường, chấp nhận).

### 1.8 Tiến độ (`/thanh-tich` ở giao diện L)

- `ThanhTich.tsx`: khi `laGiaoDienL()`, `h1` và `useTitle` là "Tiến độ" (`khung.tienDo`), và ngay dưới `h1` chèn `<TienDoHoc />`; phần còn lại (chuỗi, xu, huy hiệu) giữ nguyên.
- `components/TienDoHoc.tsx`: `useApi('/hom-nay')`; đang tải thì khung chờ đúng chiều cao (không vòng xoay), lỗi thì `LoiTai`. Thứ tự: `MuoiBonNgay`, mục "Sáu mức thẻ" (`CardBox` với `counts`, `due`, `fresh` như cũ), mục "Đến hạn theo chủ đề" (chép khối `due_topics` của `HomNayCu` vào một hàm xuất từ `HomNayChung.tsx` và dùng ở cả hai nơi), `ThemHomNay`. Mỗi mục là `section` có `h2`.
- `ShellL.tsx`: mục `/thanh-tich` trong ô tài khoản dùng khoá `khung.tienDo`, biểu tượng `ChartNoAxesColumn` (lucide). Giao diện cũ giữ "Thành tích".

### 1.9 Cài đặt

`CaiDat.tsx`, mục lịch học (dòng 210): khi `laGiaoDienL()`, thêm `Choice` "Số từ mới mỗi lượt" (chép khối `Choice` ở `HomNayCu` dòng 95 đến 102) ngay sau mục tiêu ngày, kèm dòng giải thích `caiDat.soTuMoiGiaiThich` ("Số từ chưa học đưa vào mỗi lượt học. Thẻ cần ôn không tính vào số này."). Giao diện cũ không đổi (ô này vẫn ở Hôm nay cũ).

### 1.10 Chữ

Thêm vào cuối `i18n/vi.ts` và `en.ts` (chỉ thêm, không xếp lại; khoá đã có thì dùng lại):

- `khung.tienDo`: "Tiến độ" / "Progress".
- `homNayL`: `chaoSang` "Chào buổi sáng", `chaoChieu` "Chào buổi chiều", `chaoToi` "Chào buổi tối", `soThe` "{n} thẻ", `chiTiet` "{on} thẻ cần ôn và {moi} từ mới", `chuDe` ", chủ đề {ten}", `batDau` "Bắt đầu học", `cheDo` "Chế độ: {ten}.", `doiCheDo` "Đổi chế độ", `xemTienDo` "Xem tiến độ".
- `anhNgay`: `tieuDe` "Ảnh hôm nay", `coNTu` "Ảnh hôm nay có {n} từ", `xemNTu` "Xem {n} từ trong ảnh", `tieuDeDong` "Ảnh hôm nay: {ten}", `hocCacTu` "Học {n} từ này", `chuaCo` "Hôm nay chưa có ảnh.", `veHomNay` "Quay lại Hôm nay", `nghe` "Nghe từ {tu}", `luu` "Lưu {tu} vào Sổ tay", `boLuu` "Bỏ {tu} khỏi Sổ tay", `moThe` "Mở thẻ", `dong` "Đóng".
- `tienDo`: `sauMuc` "Sáu mức thẻ", `denHan` "Đến hạn theo chủ đề".
- `caiDat.soTuMoiGiaiThich` như mục 1.9.

Tiếng Anh viết tự nhiên ("Good morning", "{n} cards", "{on} to review and {moi} new words", "Start learning", "Mode: {ten}.", "Change mode", "Today's photo has {n} words", "Learn these {n} words"…). Số nhiều tiếng Anh theo cách file `en.ts` đang làm.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt đẩy 1: máy chủ và phần dùng chung

- [x] 1. `docs/phoi-hop.md`: dòng của mình (file của mục 2).
- [x] 2. `PhienHoc::taoTuThe`, luật `cards` ở `HocController::taoPhien` (mục 1.7). `tests/Feature/HocCacTuTest.php` (mục 3).
- [x] 3. `components/HomNayChung.tsx` (chuyển, không đổi hành vi), `HomNay.tsx` chia `HomNayCu` và `HomNay`. Chạy Vitest: `HomNay.test.tsx` và `Tuan*.test.tsx` phải xanh mà không sửa.
- [x] 4. `lib/anhNgay.ts`, `lib/cheDoGanNhat.ts`, chữ (mục 1.10). Đẩy, đọc CI.

### Đợt đẩy 2: các màn

- [x] 5. `components/AnhNgay.tsx` (mục 1.5), `screens/HomNayL.tsx` (mục 1.4).
- [x] 6. `screens/AnhHomNay.tsx`, route trong `App.tsx`, `?the=` và `ghiCheDo` trong `Hoc.tsx` (mục 1.6, 1.7).
- [x] 7. `components/TienDoHoc.tsx`, `ThanhTich.tsx`, `ShellL.tsx` và hai dòng trong `ShellL.test.tsx`, `CaiDat.tsx` (mục 1.8, 1.9).
- [x] 8. Vitest mới (mục 3). Đẩy, đọc CI.

### Đợt đẩy 3: trình duyệt, tài liệu

- [x] 9. `tests/e2e/giao-dien-l.spec.ts` (mục 3).
- [x] 10. Tài liệu: bảng "**Có thêm từ đợt 4 của giao diện L**" trong `docs/huong-dan-lam-viec.md` (ba dòng: Hôm nay L và `HomNayChung`; ảnh, phiếu từ, màn Ảnh hôm nay, `?the=`; Tiến độ và chế độ gần nhất), bảng đợt trong `docs/viec-giao-dien-l.md`, `docs/phoi-hop.md`.
- [x] 11. Đẩy, đọc CI (php và web).

## 3. Test

**`HocCacTuTest` (Pest):** `cards` hai thẻ, một đã học một chưa: phiên 2 thẻ, `counts` 1 ôn 1 mới, có dòng `study_sessions` với `topic_id` null; thẻ chưa tới hạn vẫn vào; thẻ nháp, thẻ riêng của người khác, mã không có: bị bỏ, không lỗi; 4 mã: 422; `cards` cùng `topic`: 422; chế độ ngoài gói: 403 `can_goi` (theo cách `HocController` test cũ làm); thẻ ở chủ đề khoá theo gói: bị bỏ; "chủ đề đang học" không đổi; chấm một thẻ của phiên này qua `luot-cham` được nhận như phiên thường.

**Vitest (mỗi file đặt `document.documentElement.dataset.skin = 'l'` ở `beforeEach`, xoá ở `afterEach`, như `ShellL.test.tsx`):**

- `HomNayL.test.tsx`: có ảnh: một `img` có `srcset` ba cỡ và `alt`; số thẻ đúng `on + newNext`; nút "Bắt đầu học" tới `/hoc` khi chưa ghi chế độ, tới `/hoc?che-do=quiz` sau khi `ghiCheDo('quiz')`, về `/hoc` khi gói không có `quiz`; "Đổi chế độ" mở 7 ô (`aria-expanded` đổi), Esc đóng và tiêu điểm về nút; lời chào đúng ba khung giờ (giả giờ bằng `vi.setSystemTime`, múi giờ `Asia/Ho_Chi_Minh`); `/anh-hom-nay` trả `data: null`: không có `img`, thẻ chính vẫn có; `/anh-hom-nay` lỗi 500: như trên, không có `role="alert"`; không còn gì học: không có nút, có link Chủ đề; không có `CardBox`, không có tablist 14 ngày.
- `AnhNgay.test.tsx`: bấm nhãn mở `dialog` có từ `lang="de"`; nút sao gọi `PUT /the/{id}/so-tay` và đổi `aria-pressed`; lỗi thì trả lại và có `role="alert"`; từ không có `card` thì không có nút sao, không có "Mở thẻ"; Esc đóng và tiêu điểm về nhãn; khách không có nút sao.
- `AnhHomNay.test.tsx`: danh sách đủ từ theo thứ tự; nút "Học 2 từ này" tới `/hoc?the=a,b` (chỉ từ có thẻ); không từ nào có thẻ: không có nút; `data: null`: câu "Hôm nay chưa có ảnh." và link về Hôm nay.
- `TienDoL.test.tsx`: `/thanh-tich` ở L có `h1` "Tiến độ", có tablist 14 ngày, có phần chuỗi; ở giao diện cũ `h1` vẫn "Thành tích" và không có tablist.
- `cheDoGanNhat.test.ts`: đọc mặc định, ghi rồi đọc, giá trị lạ, `localStorage` ném lỗi.
- `Hoc` (thêm vào test có sẵn của màn học, không sửa ca cũ): `/hoc?the=3,5` gửi `cards: [3, 5]`, không gửi `topic`; `?the=abc` như không có; mở `/hoc?che-do=match` thì `docCheDo()` là `match`.
- `CaiDat`: ở L có "Số từ mới mỗi lượt"; ở giao diện cũ không có.

**Trình duyệt (`giao-dien-l.spec.ts`, người học thử như test dòng 95):** Hôm nay L có ảnh đã tải xong (`naturalWidth > 0`), axe, không tràn ngang ở 320px; máy tính: bấm một nhãn mở hộp thoại, Esc đóng; mở `/anh-hom-nay` (axe, 320px), bấm "Học N từ này" vào màn học có ít nhất một thẻ rồi thoát; `/thanh-tich` ở L có "Tiến độ", axe. Không ghi dữ liệu dùng chung ngoài lượt học của người học thử riêng của test.

## 4. Xong đợt 4 khi

1. Mọi ô ở mục 2 đã tích.
2. CI: php và web đạt trên commit code cuối; không test cũ nào bị sửa, trừ hai dòng ở `ShellL.test.tsx`.
3. Chỉ đẩy `work/giao-dien-l`.
4. Báo người dùng tối đa 8 dòng: xong gì, CI, số test mới, việc lệch ở mục 5; nói rõ lần này không có migration, giao diện cũ không đổi, công tắc vẫn tắt; nhắc đợt 3 và 4 có thể lên `main` cùng lúc; hỏi đưa lên `main`.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: lộ trình gốc gộp "bảy chế độ học theo mẫu mới" vào đợt 4. Tách ra đợt 4b vì đụng `Hoc.tsx`, `PhienLuyen.tsx`, `chung.tsx` (gần 1.500 dòng, nhiều test bàn phím và offline); để chung thì một lượt làm quá dài.
- Fable, lúc soạn: kế hoạch gốc ghi ảnh hôm nay được lưu cho lúc mất mạng "cùng dữ liệu Hôm nay của bản offline". Hôm nay hiện không có bản offline (chỉ phiên học có), nên chưa làm; khi mất mạng thẻ chính hiện không ảnh.
- Fable, lúc soạn: ảnh ở Hôm nay không cắt (khung theo tỉ lệ gốc) để nhãn nằm đúng chỗ; điện thoại chỉ hiện từ chính ở góc ảnh như mẫu, không theo toạ độ.
- Fable, lúc soạn: "Học N từ này" làm bằng tham số `cards` của phiên học có sẵn, không thêm bảng hay đường API mới.
- Opus, lúc làm: test của `?the=` và chế độ gần nhất ở màn học đặt trong file mới `screens/HocCacThe.test.tsx` thay vì thêm vào `Hoc.test.tsx`, để không đụng file test cũ; test Cài đặt ở `CaiDatL.test.tsx`. Fixture ảnh dùng chung ở `resources/js/test/anhNgayGia.ts`.
- Opus, lúc làm: câu chi tiết ghép từ hai khoá có sẵn (`homNay.theCanOn`, `homNay.tuMoiN`) để tiếng Anh có số nhiều đúng; `homNayL.chiTiet` chỉ là "{on} và {moi}".
- Opus, lúc làm: phiếu từ nhớ sao đã đổi trong lần mở trang (đóng rồi mở lại vẫn đúng), vì dữ liệu ảnh không tải lại sau khi lưu Sổ tay.
- Opus, lúc làm: `CoGoi` ở `lib/goi.ts` được xuất ra (trước là kiểu nội bộ) để `cheDoGanNhat.ts` dùng.
- Opus, lúc làm: CI trên `main` chạy sau 0 giờ giờ Việt Nam làm lộ hai lỗi theo giờ: `xepTruoc` chỉ xếp tới UTC + 14 nên trang Lịch ảnh (theo giờ Việt Nam) thiếu dòng cuối; sửa thành xếp tới UTC + 15 (test đợt 3 đổi 16 thành 17). Test trình duyệt giả định ảnh của ngày có từ trùng thẻ; ảnh mẫu thứ hai không có, nên nút học chỉ kiểm khi có.
