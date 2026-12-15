# Giao diện L, đợt 5d: Luyện tập chia hai nhóm, thư viện bốn kỹ năng và đề luyện theo một kiểu

Viết 15/12/2026, `main` ở `d127548` (đợt 1 đến 5c đã lên `main`, công tắc giao diện vẫn tắt). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 5d. Không dò lại, không tra web, không bàn lại quyết định.

**Xong đợt này thì có gì (chỉ ở giao diện L; giao diện cũ không đổi gì):**

- Màn Luyện tập: các ô chia hai nhóm có tên, "Kỹ năng" (Nghe, Đọc, Viết, Nói, Đề luyện) rồi "Ngữ pháp và bài tập".
- Năm màn danh sách (Nghe, Đọc, Viết, Nói, Đề luyện): lọc bằng ô bấm bo tròn thay ô chọn thả xuống; mỗi bài là một dòng bấm được cả dòng, kết quả nằm trong một ô nhỏ bên phải, bài chưa làm không có ô nào; đường quay lại ghi "Luyện tập".
- Màn Nghe: form "Thêm đường dẫn" (dài 4 ô) nằm sau một nút.

**Đưa lên `main`:** người dùng đã đồng ý trong lời giao việc. Khi CI trên nhánh xanh ở commit code cuối thì đưa lên `main` (tiến thẳng), chờ deploy xong rồi mới báo; không hỏi lại.

**Không làm đợt này:** các màn làm bài (chép chính tả, bài đọc, bài viết, bài nói, làm đề), bảng gói trên điện thoại, Lộ trình, Hỏi AI, trang công khai, thư, bật công tắc.

## 0. Tình trạng lúc soạn

- Phiên Xoá nội dung giữ: `app/Console/Commands/XoaNoiDung.php`, `app/Support/NhapNoiDung/XoaNoiDung.php`, `tests/Feature/XoaNoiDungLenhTest.php`, `.github/workflows/xoa-noi-dung.yml`, `docs/nhap-noi-dung.md`, `playwright.config.ts`. Đợt này không đụng file nào trong đó.
- Đầu lượt: `git fetch -q origin && git rebase origin/main`, sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 5d; giữ thêm `components/ThuVienL.tsx`, `components/SauNut.tsx`, `screens/doc/DanhSachDoc.tsx`, `screens/viet/DanhSachViet.tsx`, `screens/noi/DanhSachNoi.tsx`, `screens/de/DanhSachDe.tsx`, `screens/nghe/Nghe.tsx`, `screens/luyenTap/VietCau.tsx`), commit, đẩy.
- Không migration, không đổi máy chủ, không gói mới, không sửa PHP.
- **Không sửa test cũ**, trừ `screens/luyenTap/BaiTapL.test.tsx` (test của đợt 2, sửa theo mục 1.5).
- **CI đã chậm hơn:** repo chuyển private nên chạy máy 2 nhân, job web mất khoảng 25 phút (trần 30). Chờ bằng `python3 tools/ci/xem_ci.py --cho --toi-da 1700`. **Đợt này không đẩy commit nào có `[anh]`**: lần đẩy `[anh]` ngày 15/12 chạy quá 30 phút và bị huỷ. `chupDu` vẫn gọi trong test (không có `[anh]` thì nó không làm gì).
- Lỗi chập chờn trên CI đã biết, không phải do code: `tuan8.spec.ts:74` (`target-size`), `quan-tri.spec.ts` bản điện thoại nền tối (`textareaFormComponent is not defined`), `DeLuyen.test.tsx` (tiêu điểm ở `h2`), job không kéo được ảnh `mariadb`. Chỉ gặp các lỗi này thì `gh run rerun <id> --failed -R DatdatItSn02/lernbuch`.

## 1. Quyết định đã chốt

Mọi thay đổi chỉ khi `laGiaoDienL()` (`lib/giaoDien.ts`). Nhánh giao diện cũ của từng màn giữ nguyên từng dòng (bọc `laGiaoDienL() ? <mới> : <cũ>`), không đổi API, không đổi đường dẫn. Chữ mới vào `i18n/vi.ts` và `en.ts` (mục 1.6), không viết chữ thẳng trong JSX.

### 1.1 `components/ThuVienL.tsx` (mới)

```tsx
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { LOP_CHIP } from '../screens/luyenTap/chung';
import { DauKhoa } from './Goi';

/** Lọc một giá trị bằng ô bấm: ô đầu là "tất cả" (giá trị ''), bấm ô nào thì chọn ô đó. */
export function LocChip<T extends string>({ nhan, tatCa, cac, gia, onDoi }: {
    nhan: string; tatCa: string; cac: { gia: T; ten: string }[]; gia: '' | T; onDoi: (g: '' | T) => void;
}) {
    return (
        <div role="group" aria-label={nhan} className="flex flex-wrap gap-1.5">
            {[{ gia: '' as const, ten: tatCa }, ...cac].map((o) => (
                <button key={o.gia} type="button" aria-pressed={gia === o.gia} onClick={() => onDoi(o.gia)} className={LOP_CHIP(gia === o.gia)}>
                    {o.ten}
                </button>
            ))}
        </div>
    );
}

/** Một dòng thư viện: cả dòng là một link; kết quả (nếu có) nằm trong ô bo tròn bên phải. */
export function DongThuVien({ to, ten, duc = true, khoa, phu, ketQua, dat = false }: {
    to: string; ten: string; duc?: boolean; khoa?: boolean; phu: string; ketQua?: string | null; dat?: boolean;
}) {
    return (
        <Link to={to} className="group flex min-h-14 items-center gap-3 py-3">
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-bold">
                    <span lang={duc ? 'de' : undefined} className="break-words underline-offset-2 group-hover:underline">{ten}</span>
                    {khoa && <DauKhoa />}
                </span>
                <span className="block text-label text-ink-2 tabular-nums">{phu}</span>
            </span>
            {ketQua && (
                <span data-ket-qua={dat ? 'dat' : 'chua'} className={`inline-flex min-h-7 shrink-0 items-center rounded-pill px-2.5 text-label font-semibold tabular-nums ${dat ? 'bg-tim-tint text-ink' : 'bg-sunken text-ink-2'}`}>
                    {ketQua}
                </span>
            )}
            <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-ink-2" />
        </Link>
    );
}
```

Tên đọc ra của link là toàn bộ chữ trong dòng (tên, dòng phụ, kết quả): test tìm bằng `name: /^Im Supermarkt/`.

### 1.2 Bốn màn danh sách giống nhau: Đọc, Viết, Nói, Đề luyện

Mỗi file sửa ba chỗ, chỉ ở L:

1. Link quay lại (dòng có `t('khung.baiTap')`): chữ thành `t('khung.luyenTap')`, `to` giữ `/bai-tap`.
2. Trong `ThuVien`: khối `<select>` lọc thay bằng `LocChip` (cùng điều kiện `cacCap.length > 1`, cùng state `cap`): `nhan={t('doc.locCap')}`, `tatCa={t('doc.tatCaCap')}`, `cac={cacCap.map((c) => ({ gia: c, ten: c }))}`.
3. Mỗi `<li>` (bỏ lớp `py-3`) chỉ chứa một `DongThuVien`; `<ul>` giữ `mt-3 divide-y divide-line`.

| File (dòng `khung.baiTap`; `ThuVien`) | `to` | `phu` | `ketQua` | `dat` |
| --- | --- | --- | --- | --- |
| `screens/doc/DanhSachDoc.tsx` (34; 56) | `/doc/${b.id}` | `dongPhu(b)` | có `b.quiz`: `t('doc.diem', { x: so(correct), n: so(total) })`; không thì `b.read`: `t('doc.daDoc')`; còn lại `null` | `true` |
| `screens/viet/DanhSachViet.tsx` (30; 52) | `/viet/${d.id}` | `[d.level, t('baiViet.soTu', { n: d.min_words })]` nối `' · '` | `d.last`: `t('thuVien.diem', { x: so(score), n: so(max) })` | `true` |
| `screens/noi/DanhSachNoi.tsx` (30; 52) | `/noi/${d.id}` | `[d.level, t('baiNoi.soGiay', { n: d.max_seconds })]` | `d.last`: `t('thuVien.diem', { x: so(overall), n: so(100) })` | `true` |
| `screens/de/DanhSachDe.tsx` (34; 56) | `/de-luyen/${d.id}` | `[d.level, t('deLuyen.soPhut', …), t('deLuyen.soPhan', …)]` | `d.doing`: `t('deLuyen.dangLam')`; không thì `d.best`: `t('thuVien.phanTram', { x: so(percent) })` | `!d.doing && d.best?.passed === true` |

- Mảng `phu` lọc `filter(Boolean)` rồi nối như các hàm `dongPhu*` đang làm. `khoa={b.locked}`. Đề luyện: `duc={false}` (tên đề không gắn `lang="de"` ở bản cũ).
- Riêng Đọc có hai nhóm ô lọc trong một `div className="flex flex-wrap gap-x-6 gap-y-2"`: cấp (như trên) rồi kiểu: `nhan={t('doc.locKieu')}`, `tatCa={t('doc.moiKieu')}`, `cac` là `story` (`doc.truyen`), `news` (`doc.tin`), state `kieu`.
- Các hàm `dongPhu`, `dongPhuDe`, `dongPhuDeNoi`, `dongPhuDeLuyen` giữ nguyên (giao diện cũ và test cũ dùng).

### 1.3 Màn Nghe (`screens/nghe/Nghe.tsx`)

- Link quay lại (dòng 35): như mục 1.2.
- `ThuVien` (dòng 117): `<select>` thành `LocChip` (`nhan={t('nghe.locCap')}`, `tatCa={t('nghe.tatCaCap')}`), đặt dưới `h2` thay vì bên phải (`div` bọc: ở L `flex flex-col gap-3`).
- `DongBai` (dòng 91), ở L trả về:
  - `DongThuVien` với `to={`/nghe/${b.id}`}`, `phu` là `[b.level, t('nghe.soCau', { n: b.segments })]`, `ketQua` là `t('nghe.daDat', { x: so(b.passed), n: so(b.segments) })` khi `b.passed > 0` (không thì `null`), `dat={b.passed >= b.segments}`;
  - rồi dòng link phụ như cũ (cùng điều kiện, cùng `to`, cùng `aria-label`), chỉ đổi lớp: `<p className="flex flex-wrap gap-2 pb-2">`, mỗi link `inline-flex min-h-11 items-center rounded-pill border border-line px-3 text-label font-semibold transition-colors duration-200 hover:border-line-strong hover:bg-sunken`. Không có link phụ nào thì không vẽ `<p>`.
- `<li>` chứa `DongBai` (dòng 155 và 196): ở L bỏ `py-2`. Trong `CuaToi`, `div className="min-w-0"` bọc `DongBai` (dòng 198): ở L thêm `flex-1`.
- Form thêm (dòng 239): bọc `<SauNut nhan={t('nghe.them')}>…</SauNut>` quanh `FormThem`. Câu `nghe.hetLuot` giữ như cũ.

### 1.4 `components/SauNut.tsx` (mới)

```tsx
/** Giao diện L: nội dung nằm sau một nút; mở thì tiêu điểm vào ô nhập đầu tiên, đóng lại vẫn giữ điều đã gõ. Giao diện cũ: hiện luôn. */
export function SauNut({ nhan, children }: { nhan: string; children: ReactNode })
```

- State `mo`, `daMo` (đã mở ít nhất một lần), `useId` cho vùng, `ref` trên `div` vùng. Bấm nút: đảo `mo`, đặt `daMo` là `true` (trong hàm bấm, không trong effect).
- `useEffect` theo `mo`: khi mở, `ref.current?.querySelector<HTMLElement>('input, textarea, select')?.focus()`.
- Giao diện cũ (hỏi sau các hook): trả `<>{children}</>`.
- L: `<button type="button" aria-expanded={mo} aria-controls={vung}>` chữ `nhan`, lớp `inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken`; rồi `<div id={vung} ref hidden={!mo} className="mt-4">{daMo && children}</div>`.
- **Không sửa `VietTheMoi` ở `BoTheChiTiet.tsx`** (đợt 5b, giữ bản đang có).

### 1.5 Màn Luyện tập (`screens/luyenTap/BaiTap.tsx`, `nav` ở dòng 289 đến 338)

Ở L, trong cùng `nav aria-label={t('baiTap.cachLuyen')}` vẽ hai nhóm, mỗi nhóm một `h2` (`id` từ `useId`, lớp `text-label font-semibold text-ink-2`) và một `ul aria-labelledby` lớp `mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5`; nhóm thứ hai có `mt-5` trên `h2`:

1. `t('baiTap.nhomKyNang')`: `/nghe`, `/doc`, `/viet` (khi `coAi`), `/noi` (khi `coAi`), `/de-luyen`.
2. `t('baiTap.nhomNguPhap')`: `/ngu-phap`, Luyện nhanh, Điền câu, Chia động từ, `/so-nhieu`, `/bai-tap/viet-cau` (khi `coAi`), Ôn câu sai (khi `sai > 0`).

Các `<O …>` chép nguyên từ bản cũ (cùng `to`, biểu tượng, chữ, `xu`). Giao diện cũ: một `ul` như đang có. `screens/luyenTap/VietCau.tsx` dòng 28: ở L nhãn quay lại là `t('khung.luyenTap')`.

`BaiTapL.test.tsx`, ca L sửa thành: trong `navigation` "Cách luyện" có hai `heading` cấp 2 theo thứ tự "Kỹ năng", "Ngữ pháp và bài tập"; `list` tên "Ngữ pháp và bài tập" có link đầu là `/ngu-phap`; `list` tên "Kỹ năng" có `/nghe`, `/doc`, `/de-luyen` và không có `/ngu-phap`; tiêu đề màn vẫn "Luyện tập". Ca giao diện cũ thêm: trong `navigation` không có `heading` nào.

### 1.6 Chữ mới (thêm ở cuối nhóm, cả `vi.ts` và `en.ts`)

| Khoá | vi | en |
| --- | --- | --- |
| `baiTap.nhomKyNang` | Kỹ năng | Skills |
| `baiTap.nhomNguPhap` | Ngữ pháp và bài tập | Grammar and exercises |
| `doc.moiKieu` | Mọi kiểu | All types |
| `thuVien.diem` (nhóm mới `thuVien`, cuối file) | `{x}/{n}` | `{x}/{n}` |
| `thuVien.phanTram` | `{x}%` | `{x}%` |

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

- [x] 1. `docs/phoi-hop.md` (mục 0), đẩy.
- [x] 2. Mục 1.6, 1.1, 1.4 và `components/ThuVienL.test.tsx`.
- [x] 3. Mục 1.2 và phần Đọc, Viết, Nói, Đề luyện của `screens/ThuVienL.test.tsx`.
- [x] 4. Mục 1.3 và phần Nghe của `screens/ThuVienL.test.tsx`.
- [x] 5. Mục 1.5. Chạy `npm run typecheck`, `npm run lint`, `npm test`. Đẩy, đọc CI.
- [x] 6. `tests/e2e/giao-dien-l.spec.ts` (mục 3).
- [x] 7. Tài liệu: bảng "**Có thêm từ đợt 5d của giao diện L**" trong `docs/huong-dan-lam-viec.md` (hai dòng: `LocChip`, `DongThuVien` và năm màn dùng; `SauNut` và hai nhóm ô ở Luyện tập), bảng đợt trong `docs/viec-giao-dien-l.md`, `docs/phoi-hop.md`. Đẩy (không `[anh]`), đọc CI (php và web).
- [x] 8. CI xanh: đưa lên `main` (thông điệp commit không có chữ `skip ci`), chờ job deploy đạt, ghi "lên `main`" vào `docs/viec-giao-dien-l.md` và `docs/phoi-hop.md` trong chính commit đưa lên.

## 3. Test

Vitest mới đặt `document.documentElement.dataset.skin = 'l'` ở `beforeEach`, xoá ở `afterEach`. Dữ liệu giả chép hàm `bai`, `ds`, `danhSach` từ test cũ của từng màn (`DanhSachDoc.test.tsx`, `DanhSachViet.test.tsx`, `DanhSachNoi.test.tsx`, `DanhSachDe.test.tsx`, `nghe/Nghe.test.tsx`).

**`components/ThuVienL.test.tsx`:**

- `LocChip`: ô "tất cả" đang `aria-pressed="true"` khi `gia` là `''`; bấm "A2" gọi `onDoi('A2')`; vẽ lại với `gia="A2"` thì chỉ "A2" được chọn; nhóm có tên theo `nhan`.
- `DongThuVien`: `href` đúng; tên có `lang="de"`, `duc={false}` thì không; `khoa` thì có chữ "Thuộc gói Premium"; `ketQua` `null` thì không có `[data-ket-qua]`; `dat` cho `data-ket-qua="dat"`, không `dat` cho `"chua"`.
- `SauNut`: ở L chưa bấm thì không có ô nhập, `aria-expanded="false"`; bấm: ô nhập đầu tiên giữ tiêu điểm; gõ chữ, bấm đóng rồi mở lại: chữ còn nguyên. Giao diện cũ: không có nút, ô nhập hiện sẵn.

**`screens/ThuVienL.test.tsx`:**

- Đọc: link `/^Im Supermarkt/` tới `/doc/1`, trong link có "Câu hỏi: 2/3"; bài chưa đọc không có `[data-ket-qua]`; bài chỉ `read` có "Đã đọc"; không có `combobox`; nhóm "Lọc theo cấp" và "Lọc theo kiểu": bấm "Tin" còn đúng bài tin, bấm thêm "A1" thì hiện câu "Không có bài nào khớp bộ lọc.", bấm "Mọi kiểu" thì về bài A1; chỉ một cấp thì không có nhóm "Lọc theo cấp"; link quay lại tên "Luyện tập" tới `/bai-tap`.
- Viết: đề đã nộp có "16/20" trong link; đề chưa nộp không có `[data-ket-qua]` và trang không có chữ "Chưa nộp"; lọc cấp bằng ô bấm.
- Nói: "78/100"; không có chữ "Chưa nói".
- Đề luyện: đề đang làm có "Đang làm" với `data-ket-qua="chua"`; đề đạt có "82%" với `"dat"`; đề làm rồi chưa đạt `"chua"`; đề chưa làm không có ô; đề khoá có "Thuộc gói Premium".
- Nghe: trong vùng "Thư viện" link `/^Im Café/` tới `/nghe/1` có "2/3 câu đạt"; bài `passed: 0` không có ô; link "Nghe hiểu (2 câu hỏi)" và link tên "Lời thoại: Im Café" vẫn đúng `href`; vùng "Đường dẫn của tôi": nút "Thêm đường dẫn" `aria-expanded="false"`, chưa có `textbox` "Link YouTube"; bấm thì ô đó giữ tiêu điểm; `can_create: false` thì thấy câu hết lượt, không có nút.
- Giao diện cũ, một ca: `/doc` có `combobox` "Lọc theo cấp", không có nhóm ô bấm, link quay lại tên "Bài tập"; `/nghe` thấy sẵn ô "Link YouTube".

**Trình duyệt (`giao-dien-l.spec.ts`, thêm một test cuối file, người học thử, chỉ đọc, không gửi form):** ở L mở `/app/bai-tap`: thấy hai `heading` "Kỹ năng" và "Ngữ pháp và bài tập", `kiemMan`, `chupDu` `l-luyen-tap`; mở `/app/doc`: bấm ô "A2" thì chỉ còn link `/^Neue Fahrradwege/`, bấm "Mọi cấp" thì đủ ba bài, `kiemMan`, `chupDu` `l-doc`; khung 320px: `kiemMan` ở `/app/doc`, `/app/viet`, `/app/noi`, `/app/de-luyen`; `/app/nghe` (320px): bấm "Thêm đường dẫn", ô "Link YouTube" giữ tiêu điểm, `kiemMan`, `chupDu` `l-nghe`.

## 4. Xong đợt 5d khi

1. Mọi ô ở mục 2 đã tích.
2. CI trên `main`: php, web, deploy đạt.
3. Báo người dùng tối đa 6 dòng: xong gì, đã lên `main` bản nào, số test mới, việc lệch ở mục 5; không migration, giao diện cũ không đổi, công tắc vẫn tắt.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Opus, lúc làm: link quay lại trong test tìm theo "link có biểu tượng nằm trong `main`", vì thanh điều hướng L cũng có link tên "Luyện tập".
- Opus, lúc làm: sửa thêm một dòng trong test cũ `giao-dien-l.spec.ts` (test khung L của đợt 2, bản điện thoại): nó đòi ô đầu của "Cách luyện" là Ngữ pháp; nay tìm ô đầu trong nhóm "Ngữ pháp và bài tập". Lỗi này là hệ quả của quyết định 1.5, file việc chưa ghi.
- Opus, lúc làm: gộp việc 5 đến 7 vào cùng lượt đẩy để bớt một lần chạy CI (job web khoảng 25 phút).

- Fable, lúc soạn: đợt 0 của lộ trình (người dùng duyệt mẫu vẽ các màn còn lại) vẫn chưa xong, nên đợt này lại chỉ sửa những chỗ thấy rõ trong ảnh chụp. Ảnh lấy từ một test khảo sát đẩy ngày 15/12 (commit `1a3d269`, file `tests/e2e/giao-dien-l-khao-sat.spec.ts`, đã xoá sau khi chụp; cần chụp lại ở đợt 6 thì lấy từ commit đó): 36 màn ở L, hai cỡ, **màn nào cũng không tràn ngang và không có lỗi axe**. Thấy: đường quay lại ghi "Bài tập" trong khi màn tên "Luyện tập"; năm danh sách lọc bằng ô thả xuống và chỉ là các dòng chữ; form thêm đường dẫn ở Nghe luôn mở; Luyện tập bày 9 đến 12 ô ngang hàng.
- Fable, lúc soạn: ba điều để dành đợt sau. Trang công khai (`/vi/wort/…`, `/vi/grammatik`, `/vi/preise`) không theo cookie xem thử nên chưa ai thấy chúng ở L. Người học thử không có AI nên `/app/hoi-ai` ra "Không tìm thấy trang" và Luyện tập không có ô Viết, Nói (test Hỏi AI dùng `emailHoc(may, 14)`). `/app/nghe/:id/tu-vung` với tài khoản không có AI là trang trống chỉ có tiêu đề.
