# Giao diện L, đợt 5b: ô lọc và nút sao bo tròn, học chủ đề và bộ thẻ gọn lại, sửa ô trùng ở Cài đặt

Viết 12/12/2026, `main` ở `bbe7c8e` (đợt 1 đến 5a đã lên `main`, công tắc giao diện vẫn tắt). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 5b. Không dò lại, không tra web, không bàn lại quyết định.

**Xong đợt này thì có gì (chỉ ở giao diện L; giao diện cũ không đổi gì):**

- Mọi nhóm ô chọn (lọc ở Tra từ, Sổ tay, Ngữ pháp, Bài tập; các lựa chọn ở Cài đặt) và nút sao trong danh sách bo tròn, cùng một kiểu trên mọi màn.
- Trang Chủ đề và trang Bộ thẻ: nút học mở chế độ dùng lần trước; bảy ô chế độ nằm sau nút "Đổi chế độ" (như Hôm nay).
- Trang Bộ thẻ: form "Viết thẻ mới" nằm sau một nút, không còn trải dài dưới danh sách thẻ.
- Cài đặt: chỉ còn **một** ô số từ mới mỗi lượt (sửa lỗi của đợt 4).

**Đưa lên `main`:** người dùng đã đồng ý trong lời giao việc. Khi CI trên nhánh xanh ở commit code cuối thì đưa lên `main` (tiến thẳng), chờ deploy xong rồi mới báo; không hỏi lại.

**Không làm đợt này:** bảng so sánh gói trên điện thoại, Hỏi AI, Lộ trình, bốn kỹ năng, trang công khai, thư, bật công tắc (các đợt sau).

## 0. Tình trạng lúc soạn

- Phiên kia không còn giữ file nào. Đầu lượt: `git fetch -q origin && git rebase origin/main`, sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 5b; giữ thêm `components/Choice.tsx`, `components/DoiCheDo.tsx`, `components/CauBamDuoc.tsx`, `screens/luyenTap/chung.tsx`, `screens/TraTu.tsx`, `screens/SoTay.tsx`, `screens/ChuDe.tsx`, `screens/BoTheChiTiet.tsx`, `screens/CaiDat.tsx`), commit, đẩy.
- Không migration, không đổi máy chủ, không gói mới.
- **Không sửa test cũ**, trừ `screens/CaiDatL.test.tsx` (test của đợt 4, sửa theo mục 1.5).
- Lỗi chập chờn trên CI đã biết, không phải do code: `tuan8.spec.ts:74` (`target-size`), `quan-tri.spec.ts` bản điện thoại nền tối (`textareaFormComponent is not defined`), job không kéo được ảnh `mariadb`. Chỉ gặp các lỗi này thì `gh run rerun <id> --failed`.

## 1. Quyết định đã chốt

Mọi thay đổi chỉ khi `laGiaoDienL()` (`lib/giaoDien.ts`). Không đổi props, hàm xử lý, tên đọc ra.

### 1.1 Ô chọn bo tròn

- `components/Choice.tsx`: lớp của `label`: ở L `rounded-pill` thay `rounded-md`.
- `screens/luyenTap/chung.tsx`, `LOP_CHIP`: ở L `rounded-pill` thay `rounded-md` (gọi `laGiaoDienL()` trong hàm).

### 1.2 Nút sao trong danh sách

Ba chỗ, lớp đang là `… rounded-md border border-line …`: `screens/TraTu.tsx` dòng 234, `screens/SoTay.tsx` dòng 195, `components/CauBamDuoc.tsx` dòng 132. Ở L đổi `rounded-md` thành `rounded-pill`. Không gom thành component mới.

### 1.3 `components/DoiCheDo.tsx` (mới) và `HocChuDe`

```tsx
/** Nút "Đổi chế độ" mở bảy ô chế độ; Esc đóng và trả tiêu điểm về nút. */
export function DoiCheDo({ chuDe, nhan }: { chuDe?: string; nhan: string })
```

- Vẽ: `<p className="mt-3 text-label text-ink-2">` gồm chữ `t('homNayL.cheDo', { ten: t(\`cheDo.${cheDoBatDau(toi)}\`) })`, một khoảng trắng và `<button type="button" aria-expanded aria-controls>` chữ `t('homNayL.doiCheDo')` (lớp như nút cùng tên ở `HomNayL.tsx`); rồi `<div id hidden={!mo} onKeyDown>` chứa `<ChonCheDo chuDe={chuDe} nhan={nhan} />` khi mở. Cách làm chép từ `TheChinh` trong `screens/HomNayL.tsx` (dòng 112 trở đi). `toi` lấy từ `useTaiKhoan()`.
- **Không sửa `HomNayL.tsx`** (giữ bản đang có).
- `lib/cheDoGanNhat.ts`: thêm `duongHocChuDe(toi: CoGoi, slug: string): string`: `/hoc?chu-de=${slug}`, thêm `&che-do=${m}` khi `cheDoBatDau(toi)` không phải `flashcard`.
- `HocChuDe` (`screens/ChuDe.tsx` dòng 412, dùng ở trang Chủ đề và trang Bộ thẻ): ở L, link học dùng `duongHocChuDe(toi, slug)`; khối `ChonCheDo` ở dưới thay bằng `<DoiCheDo chuDe={slug} nhan={t('cheDo.chon')} />` trong cùng `div` `max-w-2xl`. Giao diện cũ giữ nguyên cả hai.

### 1.4 Form "Viết thẻ mới" ở trang Bộ thẻ (`screens/BoTheChiTiet.tsx` dòng 226 đến 235)

Ở L: thay khối form bằng một nút `NUT_VIEN` chữ `t('boThe.vietThe')` có `aria-expanded`, `aria-controls`. Chưa mở: chỉ có nút. Mở: dưới nút là `FormTheRieng` như cũ (cùng `tieuDe`, `luu`); tiêu điểm vào ô nhập đầu tiên của form (`querySelector('input, textarea, select')` trên `div` bọc form, trong `useEffect` khi mở). Lưu xong form vẫn mở (viết tiếp thẻ khác). Giao diện cũ: form luôn hiện như cũ.

### 1.5 Cài đặt: bỏ ô trùng

- `screens/CaiDat.tsx`: xoá khối L thêm ở đợt 4 trong mục Lịch học (dòng 231 đến 243, ô `homNay.soTuMoi`). Dưới ô có sẵn `caiDat.tuMoiMoiLuot` (dòng 152 đến 158), ở L thêm `<p className="mt-1 text-label text-ink-2">{t('caiDat.soTuMoiGiaiThich')}</p>`.
- `screens/CaiDatL.test.tsx`: ở L có **đúng một** nhóm tên "Từ mới mỗi lượt học", có dòng giải thích, **không** có nhóm "Số từ mới mỗi lượt"; giao diện cũ: không có dòng giải thích.
- `docs/huong-dan-lam-viec.md` dòng 487: sửa câu "Số từ mới mỗi lượt ở L nằm trong Cài đặt, mục Lịch học" thành "Ở L, ô Từ mới mỗi lượt học ở Cài đặt có thêm dòng giải thích".

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

- [x] 1. `docs/phoi-hop.md`.
- [x] 2. Mục 1.1, 1.2 và `components/ChoiceL.test.tsx`.
- [x] 3. Mục 1.3 và `components/DoiCheDo.test.tsx`.
- [x] 4. Mục 1.4 và `screens/BoTheChiTietL.test.tsx`.
- [x] 5. Mục 1.5. Chạy `npm run typecheck`, `npm run lint`, `npm test`. Đẩy, đọc CI.
- [x] 6. `tests/e2e/giao-dien-l.spec.ts` (mục 3).
- [x] 7. Tài liệu: bảng "**Có thêm từ đợt 5b của giao diện L**" trong `docs/huong-dan-lam-viec.md` (hai dòng: ô chọn và nút sao bo tròn; `DoiCheDo`, `duongHocChuDe`, form viết thẻ sau nút), bảng đợt trong `docs/viec-giao-dien-l.md`, `docs/phoi-hop.md`. Đẩy với `[anh]`, đọc CI (php và web).
- [ ] 8. CI xanh: đưa lên `main` (thông điệp commit không có chữ `skip ci`), chờ job deploy đạt, ghi "lên `main`" vào `docs/viec-giao-dien-l.md` và `docs/phoi-hop.md` trong chính commit đưa lên.

## 3. Test

Vitest mới đặt `document.documentElement.dataset.skin = 'l'` ở `beforeEach`, xoá ở `afterEach`.

**`ChoiceL.test.tsx`:** vẽ `Choice` hai lựa chọn: ở L `label` có lớp `rounded-pill`, không có `rounded-md`; giao diện cũ ngược lại; bấm vẫn gọi `onChange`. `LOP_CHIP(true)` ở L chứa `rounded-pill`, giao diện cũ chứa `rounded-md`.

**`DoiCheDo.test.tsx`** (dựng trang chủ đề như `ChuDe.test.tsx`, tài khoản `toiBeta()` qua `renderAppCoTaiKhoan`):

- Ở L: không thấy `navigation` tên "Chế độ học" (`cheDo.chon`) cho tới khi bấm "Đổi chế độ"; bấm thì có 7 link, `aria-expanded` là `true`; Esc đóng, tiêu điểm về nút.
- Link học: chưa ghi chế độ thì `/hoc?chu-de=<slug>`; sau `ghiCheDo('quiz')` thì `/hoc?chu-de=<slug>&che-do=quiz`; gói Free với `ghiCheDo('listening')` thì về `/hoc?chu-de=<slug>`.
- Giao diện cũ: 7 ô hiện sẵn, không có nút "Đổi chế độ", link học luôn `/hoc?chu-de=<slug>`.
- `duongHocChuDe`: ba ca như trên, gọi thẳng hàm.

**`BoTheChiTietL.test.tsx`** (dựng như `BoTheChiTiet.test.tsx`): ở L chưa có ô "Từ hoặc câu tiếng Đức"; bấm nút "Viết thẻ mới": ô hiện và đang giữ tiêu điểm, `aria-expanded` là `true`; gửi form: gọi `POST` như ca cũ ở dòng 77, form vẫn mở; giao diện cũ: ô hiện sẵn, không có nút có `aria-expanded`.

**`CaiDatL.test.tsx`:** sửa theo mục 1.5.

**Trình duyệt (`giao-dien-l.spec.ts`, thêm một test, người học thử, chỉ đọc):** ở L mở `/app/chu-de/banh-mi-tu-vung`: nút "Đổi chế độ" hiện, bấm thì thấy 7 link chế độ, `kiemMan`, khung 320px `kiemMan`, `chupDu` `l-trang-chu-de`; mở `/app/tra-tu`, gõ "brot": `kiemMan` ở 320px, `chupDu` `l-tra-tu`; mở `/app/so-tay`: `kiemMan`, `chupDu` `l-so-tay`.

## 4. Xong đợt 5b khi

1. Mọi ô ở mục 2 đã tích.
2. CI trên `main`: php, web, deploy đạt.
3. Báo người dùng tối đa 6 dòng: xong gì, đã lên `main` bản nào, số test mới, việc lệch ở mục 5; không migration, giao diện cũ không đổi, công tắc vẫn tắt.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: đợt 0 của lộ trình (vẽ mẫu các màn còn lại để người dùng duyệt) vẫn chưa xong. Đợt này lại chỉ làm những chỗ thấy rõ trong ảnh chụp CI: ô lọc và nút sao vuông trong khi mọi thứ khác của L đã bo tròn; trang Bộ thẻ và trang Chủ đề bày sẵn bảy ô chế độ (Hôm nay L đã gom sau một nút); form viết thẻ dài 8 ô luôn mở dưới danh sách thẻ.
- Fable, lúc soạn: ô trùng ở Cài đặt là lỗi của file việc đợt 4 (Fable không biết Cài đặt đã có sẵn ô "Từ mới mỗi lượt học").
- Opus, lúc làm: dòng giải thích ở Cài đặt và ô có sẵn được bọc chung một `div` (khối đó dùng `space-y-6`, để dòng giải thích sát ô).
