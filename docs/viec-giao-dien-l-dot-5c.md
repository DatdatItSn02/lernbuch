# Giao diện L, đợt 5c: trang Tiến độ theo chủ đề leo núi Alps

Viết 12/12/2026, `main` ở `f77d7ea` (đợt 1 đến 5b đã lên `main`, công tắc giao diện vẫn tắt). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 5c. Không dò lại, không tra web, không bàn lại quyết định.

**Người dùng đã chốt (12/12):** giữ lịch 14 ngày và sáu mức thẻ; đổi chủ đề của sáu mức từ "cây lớn lên" sang **leo núi Alps** với sáu chặng có độ cao tăng dần; bấm vào một chặng thì mở phiếu có **ảnh thật chụp trên đường leo** ở chặng đó; trang Tiến độ tương tác nhiều hơn.

**Xong đợt này thì có gì (chỉ ở giao diện L; giao diện cũ giữ hình cây và hộp thẻ):**

- Hình của sáu mức (mọi chỗ có `LevelIcon`) là sáu chặng leo núi; tên chặng thay tên giai đoạn cây.
- Tiến độ: "Đường lên đỉnh" thay hộp thẻ. Sáu chặng xếp từ đỉnh xuống thung lũng, mỗi chặng là một nút có số từ, số đến hạn, thanh dài theo số từ.
- Bấm một chặng: phiếu có ảnh nền của chặng, tên, độ cao, tới 12 từ đang ở chặng đó, nút "Ôn N từ này".
- Lịch 14 ngày vẽ thành biểu đồ cột (vẫn bấm từng ngày như cũ).
- Dòng "Hôm nay N từ lên chặng cao hơn" và mốc kế tiếp ("Còn N từ nữa là đủ M từ lên đỉnh").
- Cột mọc lên và số đếm chạy khi mở trang; tắt khi máy hoặc Cài đặt đặt giảm chuyển động.

**Đưa lên `main`:** hỏi người dùng như thường lệ (lần này lời giao việc chưa cho phép trước).

## 0. Tình trạng lúc soạn

- Phiên kia không còn giữ file nào. Đầu lượt: `git fetch -q origin && git rebase origin/main`, sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 5c; giữ thêm `lib/srs.ts`, `lib/chang.ts`, `components/LevelIcon.tsx`, `components/HomNayChung.tsx`, `components/TienDoHoc.tsx`, `components/DuongLenNui.tsx`, `components/PhieuChang.tsx`, `app/Http/Controllers/Api/V1/TienDoController.php`, `app/Support/Hoc/TienDoChang.php`, `public/img/chang/`), commit, đẩy.
- Không migration. Không gói composer hay npm mới.
- **Không sửa test cũ**, trừ ba file test của chính các đợt L: `screens/TienDoL.test.tsx` (tên mục đổi), `tests/Feature/HocCacTuTest.php` và `screens/HocCacThe.test.tsx` (trần số thẻ đổi từ 3 thành 12).
- Lỗi chập chờn trên CI đã biết, không phải do code: `tuan8.spec.ts:74`, `quan-tri.spec.ts` bản điện thoại nền tối, `DeLuyen.test.tsx` (tiêu điểm vào `h2`), job không kéo được ảnh `mariadb`. Chỉ gặp các lỗi này thì `gh run rerun <id> --failed`.

## 1. Quyết định đã chốt

### 1.1 Sáu chặng (`lib/chang.ts`, mới)

| Mức | Mã | Tên (vi / en) | Tiếng Đức | Độ cao | Tên mức giữ nguyên |
| --- | --- | --- | --- | --- | --- |
| 0 | `tal` | Thung lũng / Valley | das Tal | 700 m | Mới |
| 1 | `wald` | Rừng thông / Pine forest | der Wald | 1.200 m | Đang học |
| 2 | `wiese` | Đồng cỏ / Meadow | die Wiese | 1.700 m | Quen |
| 3 | `fels` | Sườn đá / Rock face | der Fels | 2.200 m | Khá |
| 4 | `schnee` | Tuyết / Snow | der Schnee | 2.600 m | Thuộc |
| 5 | `gipfel` | Đỉnh núi / Summit | der Gipfel | 2.962 m | Thành thạo |

```ts
export type Chang = { muc: number; ma: string; duc: string; cao: number };
export const CHANG: Chang[];                       // sáu dòng trên
export const tenChang = (i: number) => t(`chang.ten.${CHANG[i].ma}`);
export const anhChang = (i: number, co: 800 | 1600) => `/img/chang/${i}-${co}.jpg`;
/** Mốc kế tiếp của số từ ở đỉnh: mốc nhỏ nhất lớn hơn n trong 10, 25, 50, 100, 250, 500, 1000, rồi mỗi 1000. */
export function mocKe(n: number): number;
```

- `lib/srs.ts`: `stageName(i)` ở L trả `tenChang(i)`; giao diện cũ trả tên cây như cũ. `levelName` không đổi. Nhãn trên thẻ khi học (`KhungTheL`) không đổi chữ, chỉ đổi hình.
- `components/LevelIcon.tsx`: ở L vẽ sáu hình nét khác (cùng khung 24×24, cùng `strokeWidth`, cùng cách đặt tên đọc ra, giữ nét mặt đất): 0 hai sườn núi thành chữ V có một nét suối; 1 một cây thông; 2 bụi cỏ có một bông hoa; 3 khối đá góc cạnh; 4 sườn dốc có bông tuyết sáu cánh; 5 đỉnh nhọn cắm cờ. Mỗi hình phải phân biệt được ở cỡ 16px.

### 1.2 Ảnh sáu chặng

Fable đã chọn và kiểm giấy phép 12/12/2026 (mỗi trang ghi "Free to use under the Unsplash License"); Fable **không xem được ảnh**, chỉ chọn theo mô tả "đang trên đường leo".

`design/anh-chang.json` (ghi đúng như sau):

```json
[
    { "muc": 0, "url": "https://images.unsplash.com/photo-1757261781109-b38a83098e9c", "nguon": "Irvin Aloise, unsplash.com/photos/YIRq0rG7Uj8 (thung lũng xanh, lối mòn uốn quanh, Seealpsee)" },
    { "muc": 1, "url": "https://images.unsplash.com/photo-1760479099643-b37a52e7c094", "nguon": "Ingmar, unsplash.com/photos/R9tPheZuGnA (nắng xuyên qua lối mòn trong rừng có sương)" },
    { "muc": 2, "url": "https://images.unsplash.com/photo-1756156263665-8e4aa121b642", "nguon": "Luca Bravo, unsplash.com/photos/SMs35Rc8kDg (lối mòn qua đồng cỏ, lán gỗ, Trentino)" },
    { "muc": 3, "url": "https://images.unsplash.com/photo-1664613258969-293c23d835a5", "nguon": "Wowa Helbling, unsplash.com/photos/dBQ2ekqWL00 (lối đá trên đường lên Zugspitze)" },
    { "muc": 4, "url": "https://images.unsplash.com/photo-1684615717030-ab52b7c59059", "nguon": "Marek Piwnicki, unsplash.com/photos/rMFg44ul1c4 (dấu chân trên sườn núi phủ tuyết, Nam Tirol)" },
    { "muc": 5, "url": "https://images.unsplash.com/photo-1734545503371-9a45282044d8", "nguon": "Filip Kvasnak, unsplash.com/photos/LUrr8X4RDw4 (người đứng trên đỉnh núi dưới dải Ngân Hà)" }
]
```

Môi trường của Claude không tải được từ `images.unsplash.com`, và CSP của web chỉ cho ảnh cùng nguồn, nên ảnh phải nằm trong repo. Làm bằng một workflow chạy trên nhánh:

- `tools/anh-chang/tai.py`: đọc `design/anh-chang.json`; với mỗi mục tải `url + "?fm=jpg&q=78&w=1600"` và `…&w=800` (urllib, timeout 30 giây, thử lại 2 lần) vào `public/img/chang/<muc>-1600.jpg`, `<muc>-800.jpg`; kiểm ba byte đầu là `FF D8 FF` và file ≥ 20 KB, sai thì thoát mã 1 và in mục lỗi. In bảng tên file và dung lượng.
- `.github/workflows/tai-anh-chang.yml`: `on: push` với `branches: ['work/**']`, `paths: ['design/anh-chang.json']`; `permissions: contents: write`; các bước: checkout nhánh, chạy `tai.py`, nếu `git status --porcelain public/img/chang` có đổi thì commit bằng `github-actions[bot]` với thông điệp `Ảnh sáu chặng leo núi (tải theo design/anh-chang.json) [skip ci]` và `git push`.
- Opus đẩy commit có `anh-chang.json`, `tai.py`, workflow; chờ workflow xong (`gh run list --workflow tai-anh-chang.yml`); `git pull --rebase`.
- **Opus xem từng ảnh** (`Read` file `-800.jpg`): mỗi ảnh phải đúng cảnh của chặng và có cảm giác đang đi trên đường leo. Ảnh nào sai chủ đề, có chữ lớn hay khuôn mặt cận cảnh: **không tự tìm ảnh khác**; vẫn làm tiếp, ghi ở mục 5 và nói rõ trong báo cáo để Fable tìm lại. Với mỗi ảnh chọn `object-position` (ghi trong `CHANG` thành trường `tam: string`, mặc định `50% 50%`) sao cho phần chính của ảnh không bị cắt ở khung 16:10.
- Tổng dung lượng 12 file dự tính dưới 4 MB; vượt 6 MB thì hạ `q` xuống 70.

### 1.3 Máy chủ

`routes/api.php` (trong nhóm đã đăng nhập, cạnh `hom-nay`): `GET tien-do` → `TienDoController@tongQuan`; `GET tien-do/chang/{muc}` → `TienDoController@chang` (`whereNumber`, ngoài 0 đến 5 thì 404). Logic đặt ở `app/Support/Hoc/TienDoChang.php`.

- `tongQuan`: `{ data: { moved_up_today: int } }`: số **thẻ khác nhau** có ít nhất một dòng `review_logs` của người học trong hôm nay với `box_after > box_before`. "Hôm nay" dùng đúng mốc đầu ngày mà `app/Support/Hoc/HomNay.php` dùng cho `reviewed_today`.
- `chang`: `{ data: { level, total, due, cards: TheTomTat[] } }`.
  - `total`: số thẻ ở mức đó, cùng cách xếp mức với `PhienHoc::demTheoMuc` (`COALESCE(p.box, 0)`), để bằng `levels[muc]` của `/hom-nay`.
  - `due`: số thẻ của mức đó đang đến hạn (cùng điều kiện với `due_by_level` trong `HomNay.php`).
  - `cards`: tối đa 12 thẻ, dạng `NoiDung::tomTat` như các danh sách khác; bỏ thẻ ở chủ đề khoá theo gói (`KhoaNoiDung::chuDeKhoa`) và thẻ tạm ngưng; mức 1 đến 5 xếp theo hạn ôn gần nhất trước, mức 0 xếp theo thứ tự học của từ mới (cùng thứ tự `PhienHoc` lấy từ mới; không rõ thì theo `cards.id`).
- `HocController::taoPhien`: luật `cards` đổi `max:3` thành `max:12`.

### 1.4 App

**`Hoc.tsx`:** biểu thức kiểm `?the=` đổi `{0,2}` thành `{0,11}`.

**`components/TienDoHoc.tsx`** (ở L; file này chỉ dùng ở L): thứ tự mới:

1. Dòng tóm tắt (`<p>`): khi `moved_up_today > 0`: `tienDo.lenHomNay` ("Hôm nay {n} từ đã lên chặng cao hơn."); và mốc: `tienDo.moc` ("Còn {con} từ nữa là đủ {moc} từ lên đỉnh.") với `moc = mocKe(levels[5])`, kèm thanh `progressbar` nhỏ (`scaleX`). `/tien-do` lỗi thì chỉ bỏ câu đầu, không báo lỗi.
2. `MuoiBonNgay` (mục dưới).
3. `<DuongLenNui … />` thay `CardBox` và tiêu đề "Sáu mức thẻ".
4. `ThemHomNay`, `DenHanTheoChuDe` như cũ.

**`MuoiBonNgay` ở L** (`components/HomNayChung.tsx`): giữ nguyên `tablist`, phím mũi tên, `aria-*`, câu `sr-only`, khối `tabpanel`. Chỉ đổi phần nhìn của mỗi nút khi `laGiaoDienL()`:

- Hàng nút: `grid grid-cols-14 items-end gap-1`, không viền; mỗi nút cao cố định (`h-36`), xếp dọc từ dưới lên: nhãn thứ (hôm nay in đậm), số ngày, **cột**.
- Cột: cao theo `count / max(count của 14 ngày)` (tối thiểu 6% khi `count > 0`; `count === 0` là một vạch mỏng `bg-line`), `rounded-t-sm`. Ngày đã qua và hôm nay: `bg-tim`; ngày sắp tới: `bg-tim-tint` có viền `border-tim` (dự báo); ngày nghỉ: `bg-sunken`. Số `count` ghi trên cột khi `> 0` (`aria-hidden`).
- Nút đang chọn: nền `bg-sunken`, `rounded-md`. Không vẽ `PenTick`, `TodayRing`.
- Cột mọc lên: lớp mới `lb-moc` trong `resources/css/app.css` (cạnh `lb-reveal`): `transform-origin: bottom; animation: lb-moc var(--dur-reveal) var(--ease-out) both` với `@keyframes lb-moc { from { transform: scaleY(0) } to { transform: none } }`; thêm `.lb-moc` vào **cả hai** khối giảm chuyển động có sẵn (`prefers-reduced-motion` và `[data-motion="reduce"]`).

**`components/DuongLenNui.tsx`** (`{ levels, due, fresh }`, như `CardBox`):

- `section` có `h2` `tienDo.duongLen` ("Đường lên đỉnh") và một câu nhỏ `tienDo.duongLenMoTa` ("Mỗi từ bắt đầu ở thung lũng và lên dần mỗi lần bạn nhớ đúng. Bấm một chặng để xem các từ ở đó.").
- `ol` sáu mục, **đỉnh ở trên cùng, thung lũng ở dưới cùng**; bên trái có một đường nét đứt chạy dọc nối sáu chấm tròn (trang trí, `aria-hidden`).
- Mỗi mục là `button` (`aria-haspopup="dialog"`, cao ít nhất 64px, rộng hết): `LevelIcon` cỡ 24; tên chặng in đậm; dòng nhỏ `{levelName} · {cao} m` (số có dấu chấm ngăn nghìn theo `so()`); bên phải số từ (chữ lớn, `tabular-nums`, chạy bằng `useDemLen`) và nhãn bo tròn "{n} đến hạn" khi `due[i] > 0` (mức 0: "{n} sắp học" khi `fresh > 0`); dưới tên một thanh mảnh dài theo `levels[i] / max(levels)` (`scaleX`, `origin-left`, `transition-transform`).
- Tên đọc ra của nút: `tienDo.changDoc` ("{ten}, {cao} mét: {n} từ" cộng ", {d} đến hạn" khi có).
- Bấm: mở `<PhieuChang muc={i} onDong />`; đóng thì tiêu điểm về nút đã bấm.
- `useDemLen(dich: number, ms = 600)` (đặt trong `lib/chang.ts`): chạy số từ 0 tới `dich` bằng `requestAnimationFrame`; trả `dich` ngay khi không có `window.matchMedia`, khi `prefers-reduced-motion: reduce`, hoặc khi `document.documentElement.dataset.motion === 'reduce'`.

**`components/PhieuChang.tsx`** (`{ muc, onDong }`):

- Hộp `role="dialog"`, `aria-modal="true"`, `aria-labelledby` là tên chặng. Điện thoại: phủ kín màn. Từ `md`: hộp giữa màn `max-w-lg`, bo góc, nền mờ phía sau bấm vào thì đóng. Esc đóng. Mở: tiêu điểm vào nút Đóng. Nội dung dài thì cuộn trong hộp.
- Phần đầu (cao khoảng 40% hộp, tỉ lệ 16:10 ở `md`): `<img>` `srcSet` hai cỡ (`anhChang(i, 800) 800w, anhChang(i, 1600) 1600w`), `sizes="(min-width: 768px) 512px, 100vw"`, `alt=""`, `object-cover`, `object-position` theo `tam`; phủ một lớp đen đậm dần từ dưới lên (dưới cùng khoảng 70%) rồi chữ trắng ở góc dưới trái: `h2` tên chặng, dòng `{duc} · {cao} m` (`lang="de"` cho phần tiếng Đức). Nút Đóng (X) ở góc trên phải trên nền tròn tối, cỡ 44px.
- Phần thân, `useApi('/tien-do/chang/' + muc)`:
  - Câu mô tả chặng `chang.moTa.<ma>` (mục 1.5).
  - Dòng đếm: "{total} từ" và "{due} đến hạn" khi có.
  - Danh sách `ul` tới 12 từ: `TuDuc` là link tới `/tu/{id}`, nghĩa theo ngôn ngữ giao diện (cách `TraTu.tsx` hiện nghĩa đầu). `total > cards.length`: câu `chang.vaKhac` ("và {n} từ khác").
  - Nút chính (link) tới `/hoc?the=<các mã>`: mức 0 chữ `chang.hocCacTu` ("Học {n} từ này"), mức khác `chang.onCacTu` ("Ôn {n} từ này"); không có thẻ thì không có nút, hiện `chang.trong` ("Chưa có từ nào ở chặng này.").
  - Đang tải: khung chờ; lỗi: `LoiTai`.

### 1.5 Chữ (thêm vào cuối `vi.ts`, `en.ts`; tiếng Anh viết tự nhiên, số nhiều theo cách file đang làm)

- `chang.ten.*`: như bảng 1.1.
- `chang.moTa`: `tal` "Từ chưa học. Mọi chuyến đi bắt đầu từ đây."; `wald` "Từ vừa học, còn dễ quên. Ôn lại sớm để qua khỏi rừng."; `wiese` "Từ đã nhớ được vài ngày."; `fels` "Từ đã nhớ được khoảng một tuần. Đường bắt đầu dốc."; `schnee` "Từ đã nhớ được vài tuần. Gần tới nơi rồi."; `gipfel` "Từ đã nhớ lâu. Thỉnh thoảng ôn lại để giữ chỗ trên đỉnh."
- `chang`: `vaKhac`, `hocCacTu`, `onCacTu`, `trong`, `dong` ("Đóng").
- `tienDo`: `duongLen`, `duongLenMoTa`, `changDoc`, `denHanN` ("{n} đến hạn"), `sapHocN` ("{n} sắp học"), `lenHomNay`, `moc`.
- Khoá `tienDo.sauMuc` không còn dùng: xoá ở cả hai file.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt đẩy 1: ảnh và máy chủ

- [x] 1. `docs/phoi-hop.md`.
- [x] 2. `design/anh-chang.json`, `tools/anh-chang/tai.py`, `.github/workflows/tai-anh-chang.yml` (mục 1.2). Đẩy; chờ workflow; `git pull --rebase`; xem sáu ảnh; ghi nhận xét từng ảnh ở mục 5.
- [x] 3. `TienDoChang.php`, `TienDoController.php`, route, `max:12` (mục 1.3). `tests/Feature/TienDoChangTest.php`, sửa `HocCacTuTest.php` (mục 3). Đẩy, đọc CI php.

### Đợt đẩy 2: app

- [x] 4. `lib/chang.ts`, `stageName`, `LevelIcon` ở L, chữ. `lib/chang.test.ts`, `components/LevelIconL.test.tsx`.
- [x] 5. `MuoiBonNgay` ở L và `lb-moc`. `components/MuoiBonNgayL.test.tsx`.
- [x] 6. `DuongLenNui.tsx`, `PhieuChang.tsx`, `TienDoHoc.tsx`, `Hoc.tsx`. `components/DuongLenNui.test.tsx`; sửa `TienDoL.test.tsx`, `HocCacThe.test.tsx`. Chạy `npm run typecheck`, `npm run lint`, `npm test`. Đẩy, đọc CI.

### Đợt đẩy 3: trình duyệt, tài liệu

- [x] 7. `tests/e2e/giao-dien-l.spec.ts` (mục 3).
- [x] 8. Tài liệu: bảng "**Có thêm từ đợt 5c của giao diện L**" trong `docs/huong-dan-lam-viec.md` (ba dòng: sáu chặng và ảnh; API `tien-do`; `DuongLenNui`, `PhieuChang`, biểu đồ 14 ngày), bảng đợt trong `docs/viec-giao-dien-l.md`, `docs/phoi-hop.md`. Đẩy với `[anh]`, đọc CI (php và web).

## 3. Test

**`TienDoChangTest` (Pest; dựng thẻ như `HocCacTuTest`):** chưa đăng nhập 401; mức 6 và mức chữ: 404; người có thẻ ở mức 0, 2, 5: `total` của từng mức bằng `levels` của `/hom-nay`; `cards` không quá 12 (dựng 15 thẻ ở một mức); mức ≥ 1 xếp theo hạn gần nhất; thẻ tạm ngưng và thẻ ở chủ đề khoá theo gói không có trong `cards`; `due` đúng với thẻ quá hạn; `moved_up_today`: hai lượt chấm làm một thẻ lên mức đếm 1, thẻ xuống mức không đếm, lượt của hôm qua không đếm, lượt của người khác không đếm.

**`HocCacTuTest`:** ca "4 mã: 422" đổi thành 13 mã: 422, thêm 12 mã: 201.

**Vitest (đặt `data-skin="l"` ở `beforeEach`, xoá ở `afterEach`):**

- `chang.test.ts`: `CHANG` có sáu mục, độ cao tăng dần; `mocKe` (0 → 10, 10 → 25, 999 → 1000, 1000 → 2000); `stageName(2)` ở L là "Đồng cỏ", giao diện cũ là "Lá"; `useDemLen` trả ngay giá trị đích khi không có `matchMedia`.
- `LevelIconL.test.tsx`: ở L tên đọc ra của mức 5 chứa "Đỉnh núi"; sáu mức ra sáu `innerHTML` khác nhau; giao diện cũ tên đọc ra chứa "Quả".
- `MuoiBonNgayL.test.tsx`: ở L vẫn có `tablist` "Chọn ngày" với 14 `tab`; mũi tên phải đổi tab chọn; mỗi tab có một phần tử `[data-cot]`, ngày có `count` lớn nhất có chiều cao `100%`; giao diện cũ không có `[data-cot]`.
- `DuongLenNui.test.tsx` (dựng `/thanh-tich` như `TienDoL.test.tsx`, thêm `GET /tien-do` và `GET /tien-do/chang/2`): sáu nút theo thứ tự Đỉnh núi … Thung lũng; tên đọc ra đúng; bấm "Đồng cỏ": có `dialog` tên "Đồng cỏ", ảnh có `srcset` `/img/chang/2-800.jpg 800w, /img/chang/2-1600.jpg 1600w`, chữ "die Wiese", danh sách từ, link "Ôn 2 từ này" tới `/hoc?the=<a>,<b>`; Esc đóng, tiêu điểm về nút; chặng không có thẻ: câu "Chưa có từ nào ở chặng này.", không có link; API chặng lỗi 500: có `role="alert"`; `moved_up_today: 3` hiện câu "Hôm nay 3 từ đã lên chặng cao hơn."; `/tien-do` lỗi: không có câu đó, trang vẫn đủ; câu mốc đúng với `levels[5]`.
- `TienDoL.test.tsx`: tiêu đề mục đổi thành "Đường lên đỉnh"; giao diện cũ như cũ.
- `HocCacThe.test.tsx`: thêm ca 12 mã được gửi, 13 mã thì như không có.

**Trình duyệt (`giao-dien-l.spec.ts`, thêm một test, người học thử, chỉ đọc):** ở L mở `/app/thanh-tich`: `kiemMan`; bấm chặng "Thung lũng": hộp thoại hiện, ảnh tải xong (`naturalWidth > 0`), `axe` không lỗi, `chupDu` `l-phieu-chang`; Esc đóng, tiêu điểm về nút; khung 320px: `kiemMan`, mở lại hộp thoại, không tràn ngang; `chupDu` `l-tien-do-nui`.

## 4. Xong đợt 5c khi

1. Mọi ô ở mục 2 đã tích.
2. CI: php và web đạt trên commit code cuối.
3. Chỉ đẩy `work/giao-dien-l`.
4. Báo người dùng tối đa 8 dòng: xong gì, CI, số test mới, **nhận xét từng ảnh** (ảnh nào chưa đúng "đang trên đường leo" hay chưa đúng chặng), việc lệch ở mục 5; không migration, giao diện cũ không đổi, công tắc vẫn tắt; hỏi đưa lên `main`.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này, nhận xét từng ảnh, và lý do.)

- Opus, xem ảnh (12/12): cả sáu đúng chặng và có lối đi. 0 Thung lũng: lối mòn nhỏ ở giữa đáy ảnh, cảnh thung lũng hồ Seealpsee rõ (`tam` 50% 60%). 1 Rừng thông: lối đất trong rừng, nắng xiên, hơi tối ở mép (`tam` 50% 55%). 2 Đồng cỏ: lối sỏi giữa đồng cỏ, lán gỗ, núi đá phía sau (`tam` 50% 50%). 3 Sườn đá: ảnh **dọc**, lối đá vụn giữa hai vách đá, trời xanh; **có dây điện vắt ngang trời** (`tam` 50% 70% để cắt bớt phần trời). 4 Tuyết: dấu chân trên tuyết lúc hoàng hôn hồng tím (`tam` 50% 60%). 5 Đỉnh núi: ảnh **dọc**, người đứng trên đỉnh dưới Ngân Hà, đá dưới chân ánh đỏ (`tam` 50% 70%). Gợi ý Fable tìm lại ảnh 3 nếu người dùng thấy dây điện vướng.
- Opus, lúc làm: đơn vị "m" của độ cao đặt trong từ điển (`chang.doCao`) vì test chữ viết thẳng không cho chữ trong JSX; thêm khoá `tienDo.changDocDenHan` (tên đọc ra khi có thẻ đến hạn) và `tienDo.mocNhan` (tên thanh mốc), `chang.soTu`.
- Opus, lúc làm: nút mỗi chặng lấy tên từ chữ nhìn thấy (thêm chữ "từ" ẩn sau số) thay cho `aria-label` riêng, vì axe báo `label-content-name-mismatch`; bỏ khoá `tienDo.changDoc*`, thêm `tienDo.tuO`.
- Opus, lúc làm: `useDemLen` không đặt state trong effect khi giảm chuyển động (luật ESLint của dự án): trả thẳng giá trị đích.

- Fable, lúc soạn: tên mức (Mới, Đang học, Quen, Khá, Thuộc, Thành thạo) giữ nguyên, chỉ tên giai đoạn (Hạt … Quả) đổi thành tên chặng; nhờ vậy nhãn trên thẻ khi học và các test của đợt 4b không đổi.
- Fable, lúc soạn: ảnh nằm trong repo (không tải lúc chạy, không nới CSP) để web và test không phụ thuộc Unsplash.
- Fable, lúc soạn: trần 12 thẻ cho `cards` để nút "Ôn N từ này" học được hết các từ đang hiện trong phiếu.
- Fable, lúc soạn: ảnh đỉnh núi chụp ở Slovakia, ảnh thung lũng ở Thuỵ Sĩ, ảnh đồng cỏ và tuyết ở Ý; chỉ ảnh sườn đá là ở Zugspitze. Người dùng yêu cầu cảnh trên đường leo, không yêu cầu đúng một ngọn núi.
