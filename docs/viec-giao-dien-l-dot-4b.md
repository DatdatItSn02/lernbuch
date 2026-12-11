# Giao diện L, đợt 4b: phiên học theo mẫu mới (Flashcard và sáu chế độ luyện)

Viết 12/12/2026, `main` ở `bc2e212` (đợt 1 đến 4 đã lên `main`, công tắc giao diện vẫn tắt). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 4b. Không dò lại, không tra web, không bàn lại quyết định.

**Xong đợt này thì có gì (chỉ ở giao diện L; giao diện cũ không đổi gì):**

- Thẻ đang học là một tấm thẻ phẳng bo góc, không còn hình "thẻ rút từ hộp" (hai mép thẻ phía sau, tai thẻ ghi mức, lề đỏ của trang vở).
- Flashcard: từ lớn, hai nút nghe bên phải từ, các dạng từ mỗi dạng một dòng, đáp án dưới một đường kẻ liền; đáy màn có câu hỏi "Bạn nhớ từ này thế nào?" và bốn nút chấm, chỉ nút Tốt là nút chính.
- Quiz, Nghe, Gõ, Đặt câu, Hỗn hợp dùng cùng khung thẻ mới; phần đáp án dùng cùng cách trình bày dạng từ.
- Thanh tiến độ đầu phiên chạy bằng `transform`, không đổi `width`.

**Nguyên tắc của đợt:** chỉ đổi phần vẽ. **Không đổi** logic hàng thẻ, chấm, phím tắt, tiêu điểm, lưu khi mất mạng, và **không đổi tên đọc ra** của nút, nhóm, vùng (`aria-label`, chữ trên nút, `role`). Một phím hay một tên đổi là làm sai.

**Không làm đợt này:** ảnh trên thẻ (thẻ chưa có ảnh nào được vẽ trong app); bảng tổng kết cuối phiên, màn Ghép cặp, ô kéo thả của Đặt câu (đã đổi màu, bo góc theo biến chung, giữ nguyên bố cục); các màn khác (đợt 5).

## 0. Tình trạng lúc soạn

- Phiên kia không còn giữ file nào. Đầu lượt: `git fetch -q origin && git rebase origin/main`, sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 4b; giữ thêm `screens/hoc/PhienLuyen.tsx`, `screens/hoc/chung.tsx`, `screens/hoc/CardL.tsx`, `screens/hoc/KhungTheL.tsx`, `components/Article.tsx`), commit, đẩy.
- Không migration, không đổi máy chủ, không gói mới.
- **Không sửa test cũ nào.** Test cũ chạy ở giao diện cũ; đỏ nghĩa là đã làm đổi giao diện cũ.
- Test `tests/e2e/tuan8.spec.ts:74` (đăng ký, `target-size`) đã đỏ một lần trên một commit chỉ có tài liệu rồi tự xanh lại: nếu chỉ mình nó đỏ thì chạy lại job, không sửa.

## 1. Quyết định đã chốt

### 1.1 Chia file

| File | Việc |
| --- | --- |
| `components/Article.tsx` | Tách `cacDangDongTu(stems, forms): string[]` ra từ `dongDongTu` (`dongDongTu` thành `cacDangDongTu(...).join(' · ')`, kết quả y như cũ). Thêm `DangTungDong` (mục 1.3). |
| `screens/hoc/chung.tsx` | Thêm hook `useTieuDiemThe` (mục 1.2). `Header`: ở L đổi lớp (mục 1.5). |
| `screens/hoc/KhungTheL.tsx` (mới) | Khung thẻ L dùng chung (mục 1.4). |
| `screens/hoc/CardL.tsx` (mới) | Thẻ Flashcard L (mục 1.6). |
| `screens/Hoc.tsx` | Đổi tên `Card` thành `CardCu`; xuất kiểu `CardProps` (đúng kiểu props đang có); thêm `function Card(props: CardProps) { return laGiaoDienL() ? <CardL {...props} /> : <CardCu {...props} />; }`. `Phien` không đổi. |
| `screens/hoc/PhienLuyen.tsx` | Đổi tên `KhungThe` thành `KhungTheCu`; thêm `KhungThe` chọn `KhungTheL` hay `KhungTheCu` theo `laGiaoDienL()`. `DapAnThe`: mục 1.7. |

Vì `Hoc.tsx` nhập `CardL` và `CardL` cần `CardProps`: đặt `CardProps` trong `screens/hoc/chung.tsx` (xuất ra), cả `Hoc.tsx` và `CardL.tsx` nhập từ đó, để không nhập vòng.

### 1.2 `useTieuDiemThe` (chuyển nguyên, không đổi hành vi)

Hai `useEffect` giữ tiêu điểm trong `Card` hiện nay (dòng 337 đến 345 của `Hoc.tsx`: thẻ mới thì vào nút Lật thẻ, lật xong thì vào phần đáp án) chuyển thành:

```ts
export function useTieuDiemThe(revealed: boolean, focusReveal: boolean, reviewing: boolean): { revealRef: RefObject<HTMLButtonElement | null>; answerRef: RefObject<HTMLDivElement | null> }
```

`CardCu` và `CardL` cùng gọi hook này. Chạy `Hoc.test.tsx` ngay sau bước này: phải xanh mà không sửa.

### 1.3 `DangTungDong({ the })` (dạng từ, mỗi dạng một dòng)

Nhận `Pick<TheTomTat, 'pos' | 'forms' | 'stems'>`, trả `null` đúng những lúc `DongDang` trả `null`. Vẽ `<ul className="mt-2 space-y-0.5 text-ink-2">`:

- Có `stems`: mỗi phần tử của `cacDangDongTu(stems, forms)` một `<li lang="de">`.
- Danh từ có số nhiều (`pos === 'noun'`, `forms` bắt đầu bằng `die `): một `<li>`: chữ `t('hocL.soNhieu')` ("Số nhiều:") rồi `<span lang="de">` với `die` tô `font-bold text-plural` như `DongDang`.
- `forms === '–'`: một `<li>` chữ `t('loaiTu.chiSoIt')`.
- Còn lại: tách `forms` theo `' · '`, mỗi phần một `<li lang="de">`.

### 1.4 `KhungTheL`

```tsx
export function KhungTheL({ the, level, onLai, hoi, children, duoi }: { the: TheHoc; level: number; onLai: boolean; hoi?: string; children: ReactNode; duoi?: ReactNode })
```

- `<main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col px-4 pt-4 pb-48">`, trong đó `<article className="rounded-lg bg-sheet p-5 shadow-raised md:p-7" data-the-l>`; `duoi` (nút Tạm ngưng của Flashcard) vẽ ngay sau `article`.
- Dòng đầu thẻ: `<p className="mb-4 flex flex-wrap items-center gap-2 text-label text-ink-2">` gồm các nhãn bo tròn (`inline-flex min-h-7 items-center gap-1 rounded-pill bg-sunken px-2.5`), theo thứ tự: mức (`LevelIcon` cỡ 16 kèm chữ: mức 0 là `t('hoc.tuMoi')`, còn lại `levelName(level)`; **không** ghép `stageName` bằng dấu chấm giữa), tên chủ đề (nếu có), sắc thái (`tenSacThai`, nếu có), "Ôn lại" (`t('hoc.onLai')`, chữ `font-semibold text-danger`, nền `bg-danger-tint`) khi `onLai`.
- Có `hoi`: `<h1 className="mb-2 text-label font-semibold text-ink-2">{hoi}</h1>` (không viết hoa, không giãn chữ). Không có `hoi` (Flashcard): không vẽ `h1`, vì `h1` là từ đang học.
- Không có: hai `span` mép thẻ, tai thẻ `absolute -top-6`, đường lề `left-10`, đệm `pl-14`.

### 1.5 `Header` ở L

Chỉ đổi lớp khi `laGiaoDienL()`; cấu trúc, `aria-*`, số đếm `8/21` giữ nguyên:

- Nút thoát: `rounded-pill` thay `rounded-md`.
- Thanh: `rounded-pill`; phần đầy `h-full origin-left bg-tim transition-transform duration-200`, `style={{ transform: \`scaleX(${pct / 100})\` }}` (giao diện cũ giữ `width`).

### 1.6 `CardL` (Flashcard)

Nhận đúng `CardProps`, gọi `useTieuDiemThe`, giữ `bayGio` như `CardCu`. Vẽ:

```
<KhungTheL the={card} level={level} onLai={props.onLai} duoi={nút Tạm ngưng như CardCu}>
  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
    <h1 className="min-w-0 flex-1 basis-48 text-study-word font-extrabold break-words"><TuDuc the={card} /></h1>
    <div className="flex shrink-0 gap-2">hai AudioButton như CardCu (P, S, iconOnly)</div>
  </div>
  <DangTungDong the={card} />
  chưa lật: <p className="mt-6 text-label text-ink-2">{t('hoc.tuNho')}</p>
  đã lật:  <div ref={answerRef} tabIndex={-1} aria-label={t('hoc.dapAn')} className="lb-reveal mt-6 border-t border-line pt-5"> … </div>
</KhungTheL>
<footer> … </footer>
```

- Phần đáp án: chép nội dung của `CardCu` (các nghĩa, `GiaiThich`, câu ví dụ kèm `AudioButton` phím E, `NutGiaiThichTu`), chỉ đổi: nghĩa đầu `text-headline font-bold`; đường kẻ liền `border-line` (không `border-dashed`).
- Không vẽ `PenTick` khi xem lại (dòng trạng thái đã nói "Đang xem lại").
- `footer`: cùng vị trí và cùng ba trạng thái như `CardCu` (xem lại: nút "Về thẻ đang học"; chưa lật: nút "Lật thẻ" có `ref={revealRef}`; đã lật: nhóm `role="group"` `aria-label={t('hoc.tuCham')}` bốn nút). Khác:
  - Trên nhóm bốn nút thêm `<p className="mb-2 text-center text-label text-ink-2">{t('hocL.hoiNho')}</p>`.
  - Nút chấm `min-h-16 rounded-md`, hai dòng như cũ (chữ, rồi khoảng ôn kèm `Kbd`). Màu: `tot` là `bg-tim text-on-tim hover:bg-tim-strong`; ba nút kia `border border-line-strong bg-sheet text-ink hover:bg-sunken`. `aria-keyshortcuts`, `onClick`, chữ, cách tính khoảng ôn y như `CardCu`.

### 1.7 `DapAnThe` (đáp án của sáu chế độ)

Khi `laGiaoDienL()`: lớp ngoài `lb-reveal mt-6 border-t border-line pt-5` (kẻ liền) và thay `<p className="text-ink-2"><DongDang the={the} /></p>` bằng `<DangTungDong the={the} />`. Phần còn lại giữ nguyên.

### 1.8 Chữ

Thêm vào cuối `i18n/vi.ts`, `en.ts` (chỉ thêm): nhóm `hocL`: `soNhieu` "Số nhiều:" / "Plural:", `hoiNho` "Bạn nhớ từ này thế nào?" / "How well do you remember this word?".

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt đẩy 1: phần dùng chung và Flashcard

- [x] 1. `docs/phoi-hop.md` (mục 0).
- [x] 2. `Article.tsx`: `cacDangDongTu`, `DangTungDong`; thêm ca vào `Article.test.tsx` (mục 3). Chữ (mục 1.8).
- [x] 3. `chung.tsx`: `CardProps`, `useTieuDiemThe`, `Header`. `Hoc.tsx`: `CardCu` dùng hook. Chạy `npx vitest run resources/js/app/screens/Hoc.test.tsx resources/js/app/screens/hoc`: xanh, không sửa test.
- [x] 4. `KhungTheL.tsx`, `CardL.tsx`, `Card` chọn theo giao diện. `screens/hoc/CardL.test.tsx` (mục 3). Đẩy, đọc CI.

### Đợt đẩy 2: sáu chế độ, trình duyệt, tài liệu

- [x] 5. `PhienLuyen.tsx`: `KhungThe` chọn theo giao diện, `DapAnThe`. `screens/hoc/PhienLuyenL.test.tsx` (mục 3).
- [x] 6. `tests/e2e/giao-dien-l.spec.ts` (mục 3).
- [x] 7. Tài liệu: một dòng "Phiên học L" thêm vào bảng "Có thêm từ đợt 4 của giao diện L" trong `docs/huong-dan-lam-viec.md` (đổi tên bảng thành "đợt 4 và 4b"); bảng đợt trong `docs/viec-giao-dien-l.md`; `docs/phoi-hop.md`.
- [x] 8. Đẩy với `[anh]`, đọc CI (php và web).

## 3. Test

Test Vitest mới đặt `document.documentElement.dataset.skin = 'l'` ở `beforeEach`, xoá ở `afterEach`. Dựng phiên như `Hoc.test.tsx` dòng 28 đến 44 (`phienMau`, `theHoc`, `giaApi`, `renderApp`); chép các hàm nhỏ cần dùng (`key`, `word`, `nhan`) vào file mới, không sửa file cũ. Dữ liệu thử chưa có thẻ nào mang `stems`: ca động từ tự thêm, vd `{ ...theHoc(4), stems: { er: 'backt', prat: 'backte', perf: 'hat gebacken' } }`.

**`Article.test.tsx`, thêm:** `cacDangDongTu` với các bộ dữ liệu đang có ở dòng 18 đến 25 ra đúng mảng (nối bằng `' · '` bằng kết quả cũ); `DangTungDong`: động từ có `stems` ra 3 `li`; danh từ ra "Số nhiều:" và `die` có lớp `text-plural`; `forms` là `–` ra chữ của `loaiTu.chiSoIt`; thẻ mà `DongDang` trả `null` thì cũng `null`.

**`CardL.test.tsx`:**

- Thẻ hiện: `h1` là từ (vd "die Zahl"); có `[data-the-l]`; **không** có phần tử lớp `left-10` và không có chữ ghép mức kiểu "Mầm · Đang học"; nhãn mức đúng (thẻ mới: "Từ mới").
- Space lật: có vùng tên "Đáp án" đang giữ tiêu điểm; có câu "Bạn nhớ từ này thế nào?"; nhóm "Tự chấm" có 4 nút, mỗi nút có `aria-keyshortcuts` 1 đến 4.
- Phím `3` chấm: `POST /hoc/luot-cham` có `rating: 3`; sang thẻ kế; tiêu điểm vào nút "Lật thẻ".
- Phím `1` (Quên): thẻ quay lại sau, khi quay lại có nhãn "Ôn lại" và nút chấm ghi "lát nữa" / "xong" như giao diện cũ.
- `←` xem lại: có nút "Về thẻ đang học", không có nhóm "Tự chấm"; `→` về.
- Động từ (thẻ có `stems`): các dạng là `li` riêng, không có chuỗi `' · '` trong phần dạng từ.
- `Esc` gọi thoát (đường dẫn về `/hom-nay`).
- Giao diện cũ (không đặt `data-skin`): không có `[data-the-l]` (một ca, để chắc công tắc đúng).

**`PhienLuyenL.test.tsx`:** mở `/hoc?che-do=quiz` ở L: có `[data-the-l]`, `h1` là "Chọn nghĩa đúng", phím `1` đến `4` chọn được và sau khi chọn có đáp án với `DangTungDong` (`ul`); mở `?che-do=typing`: `h1` "Gõ từ tiếng Đức", có ô nhập; giao diện cũ: không có `[data-the-l]`.

**Trình duyệt (`giao-dien-l.spec.ts`, thêm một test cho mỗi nền sáng, tối; người học thử như test dòng 95):** ở L mở `/app/hoc`: `kiemMan` (axe, không tràn) lúc chưa lật; bấm Space: nhóm "Tự chấm" hiện, `kiemMan` lại; đổi khung 320px: `kiemMan`; `chupDu` `l-hoc-<nền>` và `l-hoc-lat-<nền>`; `Esc` về Hôm nay. Rồi `/app/hoc?che-do=quiz`: `h1` hiện, `kiemMan`, `chupDu` `l-quiz-<nền>`, `Esc`. **Không chấm thẻ nào** (không ghi tiến độ của người học thử dùng chung).

## 4. Xong đợt 4b khi

1. Mọi ô ở mục 2 đã tích.
2. CI: php và web đạt trên commit code cuối; không test cũ nào bị sửa.
3. Chỉ đẩy `work/giao-dien-l`.
4. Báo người dùng tối đa 6 dòng: xong gì, CI, số test mới, việc lệch ở mục 5; nói rõ không có migration, giao diện cũ không đổi, công tắc vẫn tắt; hỏi đưa lên `main`.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: mẫu phiên học trên canvas (`L-Hoc`) là của bản L cũ (nền tối, ảnh phủ sau thẻ). Bản L mới chưa có mẫu riêng cho phiên học, nên đợt này giữ bố cục của mẫu (dòng ngữ cảnh, từ lớn và nút nghe, dạng từ, đường kẻ, nghĩa, câu ví dụ, bốn nút ở đáy) trên nền sáng của L mới, không có ảnh.
- Fable, lúc soạn: mẫu tách mạo từ thành dòng riêng ("der, giống đực") và `h1` chỉ còn "Zug". Giữ `h1` là cả "der Zug" với mạo từ tô màu như mọi nơi khác trong app, để tên đọc ra và các test theo `h1` không đổi.
- Fable, lúc soạn: mẫu ghi số đếm "8 trên 21"; giữ "8/21" như đang có.
- Fable, lúc soạn: ba nút Quên, Khó, Dễ dùng cùng một kiểu viền, chỉ Tốt là nút chính (mỗi màn một nút chính); không còn phân biệt bằng màu đỏ, vàng.
- Opus, lúc làm: test dữ liệu chấm ghi `rating: 2` cho Tốt (máy chủ đếm 0 đến 3, `SO_CHAM`), file việc ghi 3 là nhầm phím với số gửi đi.
- Opus, lúc làm: `DangTungDong` có thuộc tính `data-dang-tung-dong` để test tìm phần dạng từ.
