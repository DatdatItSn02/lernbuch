# Giao diện L, đợt 5e: Gói của tôi trên điện thoại, Lộ trình bấm được cả dòng, mũi tên cho khối gập

Viết 16/12/2026, `main` ở `157b0e9` (đợt 1 đến 5d đã lên `main`, công tắc giao diện vẫn tắt). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 5e. Không dò lại, không tra web, không bàn lại quyết định.

**Xong đợt này thì có gì (chỉ ở giao diện L; giao diện cũ không đổi gì):**

- Gói của tôi: bảng Free và Premium trên điện thoại không còn ba cột chen nhau (tên quyền lợi nằm trên, hai giá trị nằm dưới); mỗi gói đang bán là một ô có giá to và nút Mua màu chính; "Đơn của tôi" là các dòng bấm được.
- Lộ trình: chọn nhánh bằng ô bấm (chỉ hiện nhánh có module); "Tiếp theo" có nút "Học tiếp"; mỗi module và mỗi mục trong module là một dòng bấm được cả dòng.
- Sáu khối gập (Tiêu chí chấm, Xem bài mẫu, Phím tắt, hướng dẫn phụ đề, danh sách đã tải, câu hỏi ở Trợ giúp) có mũi tên trước chữ để biết là bấm mở được.

**Đưa lên `main`:** người dùng đã đồng ý trong lời giao việc. Khi CI trên nhánh xanh ở commit code cuối thì đưa lên `main` (tiến thẳng), chờ deploy xong rồi mới báo; không hỏi lại.

**Không làm đợt này:** Hỏi AI, màn làm đề, các màn làm bài khác, trang công khai, thư, bật công tắc.

## 0. Tình trạng lúc soạn

- Phiên Xoá nội dung giữ: `app/Console/Commands/XoaNoiDung.php`, `app/Support/NhapNoiDung/XoaNoiDung.php`, `tests/Feature/XoaNoiDungLenhTest.php`, `.github/workflows/xoa-noi-dung.yml`, `docs/nhap-noi-dung.md`, `playwright.config.ts`. Đợt này không đụng file nào trong đó.
- Đầu lượt: `git fetch -q origin && git rebase origin/main`, sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 5e; giữ thêm `screens/Goi.tsx`, `screens/loTrinh/LoTrinh.tsx`, `screens/loTrinh/ModuleLoTrinh.tsx`, `screens/viet/BaiViet.tsx`, `components/nghe/BangPhimTat.tsx`, `screens/hoTro/TroGiup.tsx`), commit có `[skip ci]`, đẩy.
- Không migration, không đổi máy chủ, không gói mới, không sửa PHP.
- **Không sửa test cũ.** Nếu một test cũ hỏng vì quyết định ở mục 1 thì sửa đúng dòng đó và ghi vào mục 5.
- **CI chậm:** job web khoảng 25 phút. Gộp code, test, tài liệu vào **một lần đẩy** rồi chờ bằng `python3 tools/ci/xem_ci.py --cho --toi-da 570` (gọi lại tới khi có kết quả). Không đẩy commit nào có `[anh]`.
- Lỗi chập chờn trên CI đã biết, không phải do code: `tuan8.spec.ts:74` (`target-size`), `quan-tri.spec.ts` bản điện thoại nền tối, `DeLuyen.test.tsx` (tiêu điểm ở `h2`), `HieuNangG5Test.php` (p95 dưới 200 ms), job không kéo được ảnh `mariadb`. Chỉ gặp các lỗi này thì `gh run rerun <id> --failed -R DatdatItSn02/lernbuch`.
- Sửa bằng công cụ Edit hoặc script thay chuỗi. **Không chạy prettier** lên file có sẵn (nó đổi cả những dòng không liên quan).

## 1. Quyết định đã chốt

Mọi thay đổi chỉ khi `laGiaoDienL()` (`lib/giaoDien.ts`), viết dạng `l ? <mới> : <cũ>`; nhánh cũ giữ nguyên từng dòng. Không đổi API, không đổi đường dẫn. Chữ mới vào `i18n/vi.ts` và `en.ts` (mục 1.6).

### 1.1 `components/ThuVienL.tsx`: `DongThuVien` thêm hai tham số tuỳ chọn

- `ngon?: string`: nếu có thì `lang` của tên là `ngon`; không có thì như cũ (`duc ? 'de' : undefined`).
- `thanh?: number`: nếu có, ngay dưới dòng `phu` (trong cùng `span` `flex-1`) vẽ thanh trang trí:

```tsx
{thanh !== undefined && (
    <span aria-hidden="true" data-thanh className="mt-1.5 block h-1.5 overflow-hidden rounded-pill bg-sunken">
        <span className="block h-full bg-tim" style={{ width: `${Math.max(0, Math.min(100, Math.round(thanh)))}%` }} />
    </span>
)}
```

### 1.2 Lộ trình (`screens/loTrinh/LoTrinh.tsx`, trong `BanDoCua`)

Thêm `const l = laGiaoDienL();` và `const cacNhanh = CAC_NHANH.filter((n) => n === d.track || (d.tracks.find((x) => x.code === n)?.modules ?? 0) > 0);`.

**a. Chọn nhánh (khối dòng 71 đến 93).** Ở L, thay `label` và `select`:

- `cacNhanh.length > 1` thì vẽ `<p id={`${id}-nhanh`} className="text-label font-semibold">{t('loTrinh.nhanh')}</p>` rồi `<div role="group" aria-labelledby={`${id}-nhanh`} className="mt-2 flex flex-wrap gap-1.5">`, mỗi nhánh một `<button type="button" aria-pressed={d.track === n} disabled={dangGui || khach} onClick={() => { if (d.track !== n) void doi(n); }} className={`${LOP_CHIP(d.track === n)} disabled:opacity-60`}>` chữ `t(`loTrinh.nhanhNgan.${n}`)`.
- `cacNhanh.length <= 1` và không có `loi`: không vẽ cả khối `div` (không còn gì để chọn).
- Câu lỗi `loTrinh.doiLoi` giữ nguyên.

**b. Tiếp theo (dòng 104 đến 114).** Ở L, trong cùng `section`:

```tsx
<h2 id={`${id}-tiep`} className="text-label font-semibold text-ink-2">{t('loTrinh.tiepTheo')}</h2>
<p id={`${id}-tiep-ten`} className="mt-1 text-title font-bold break-words">{tGhep('loTrinh.mucTiep', …như cũ…)}</p>
<p className="text-label text-ink-2">{d.next.module_title}</p>
<Link to={d.next.to} aria-describedby={`${id}-tiep-ten`} className={`${LOP_NUT_CHINH} mt-3`}>
    {t('loTrinh.hocTiep')}
    <ArrowRight size={18} aria-hidden="true" />
</Link>
```

**c. Dòng module (dòng 122 đến 132).** Ở L, `<li key={m.id}>` (không `py-3`) chỉ chứa:

```tsx
<DongThuVien
    to={`/lo-trinh/${m.id}`}
    ten={m.title}
    duc={false}
    ngon={langTen(m.title_lang)}
    khoa={m.locked}
    phu={t('loTrinh.moduleTienDo', { x: so(m.done), n: so(m.items), p: so(m.percent) })}
    thanh={m.percent}
    ketQua={m.done === m.items ? t('loTrinh.xong') : null}
    dat
/>
```

Thanh tổng (dòng 102) và bảng "Theo kỹ năng" giữ nguyên. `LOP_CHIP`, `LOP_NUT_CHINH` lấy từ `../luyenTap/chung`.

### 1.3 Một module (`screens/loTrinh/ModuleLoTrinh.tsx`, dòng 77 đến 88)

Ở L, `<li key={…}>` (không có lớp nào) chỉ chứa `DongThuVien`: `to={it.to}`, `ten={it.title}`, `duc={it.de}`, `khoa={it.locked}`, `phu={t(`loTrinh.loai.${it.kind}`)}`, `ketQua` là `t('loTrinh.xong')` khi `it.done`, là chữ tiến độ (`tienDoTu` hay `tienDoCau`, như hàm `trangThai`) khi `it.progress` có `x > 0`, còn lại `null` (không hiện "Chưa làm"), `dat={it.done}`. Đầu trang giữ nguyên.

### 1.4 Gói của tôi (`screens/Goi.tsx`)

**a. Bảng so sánh (dòng 102 đến 130).** Ở L thay `<table>` bằng hàm mới trong cùng file:

```tsx
function BangSoSanhL({ d }: { d: BangGoi }) {
    const prem = d.compare.premium;
    const luoi = prem ? 'grid grid-cols-2 gap-x-3 sm:grid-cols-[2fr_1.5fr_1.5fr]' : 'grid grid-cols-1 gap-x-3 sm:grid-cols-[2fr_3fr]';
    return (
        <div role="table" aria-label={t('goi.soSanh')} className="mt-3">
            <div role="rowgroup">
                <div role="row" className={`${luoi} border-b border-line-strong py-2 font-semibold`}>
                    <span role="columnheader" className="text-label text-ink-2 max-sm:sr-only">{t('goi.cotQuyenLoi')}</span>
                    <span role="columnheader">{d.compare.free.name}</span>
                    {prem && <span role="columnheader">{prem.name}</span>}
                </div>
            </div>
            <div role="rowgroup">
                {cacHang().map((h) => (
                    <div key={h.ma} role="row" className={`${luoi} border-b border-line py-2`}>
                        <span role="rowheader" className="col-span-full text-label break-words text-ink-2 sm:col-span-1">{h.ten}</span>
                        <span role="cell" className="break-words">{h.o(d.compare.free.entitlements, false)}</span>
                        {prem && <span role="cell" className="font-semibold break-words">{h.o(prem.entitlements, true)}</span>}
                    </div>
                ))}
            </div>
        </div>
    );
}
```

**b. Gói đang bán (`GoiDangBan`, `ul` dòng 177 đến 206).** Ở L: `<ul className="grid gap-3 sm:grid-cols-2">`, mỗi `<li className="flex flex-col gap-2 rounded-md border border-line p-4">` gồm: `<span className="font-semibold">{g.name}</span>`; `<span className="text-title font-bold tabular-nums">{t('goi.gia', …)}</span>` kèm giá cũ gạch như bản cũ (cùng `sr-only`); khi `choMua` thì nút Mua (cùng `aria-label`, `disabled`, `aria-busy`, `onClick`) lớp `${LOP_NUT_CHINH} mt-1 disabled:opacity-60 sm:self-start`. Mọi thứ khác của `GoiDangBan` giữ nguyên.

**c. Nút dùng thử (`DungThu`, dòng 268).** Ở L lớp nút là `${LOP_NUT_CHINH} disabled:opacity-60` thay `NUT_MUA`.

**d. Đơn của tôi (`DonCuaToi`).** Ở L: `h2` có `id` (`useId`), rồi `<ul aria-labelledby={id} className="mt-3 divide-y divide-line">`, mỗi đơn `<li key={d.id}>` chứa `DongThuVien`: `to={`/don/${d.id}`}`, `ten={d.code}`, `duc={false}`, `phu={`${d.plan_name} · ${t('don.tien', { so: giaTien(d.total) })}`}`, `ketQua` là chữ trạng thái (cùng cách tính với bản cũ), `dat={d.status === 'paid'}`.

### 1.5 Mũi tên cho khối gập

Thêm lớp `lb-gap` vào đúng sáu `summary` (chỉ thêm chữ `lb-gap` vào `className`, không đổi gì khác; lớp này không có tác dụng ở giao diện cũ): `screens/viet/BaiViet.tsx` (dòng 167, 179), `components/nghe/BangPhimTat.tsx` (7), `screens/nghe/Nghe.tsx` (`nghe.huongDanPhuDe`), `screens/CaiDat.tsx` (`ngoaiTuyen.xemDanhSach`), `screens/hoTro/TroGiup.tsx` (30). Hai `summary` ở `BaiTap.tsx`, `NguPhap.tsx` đã có mũi tên riêng: không đụng.

`resources/css/app.css`, ngay sau khối `.lb-moc`:

```css
/* Giao diện L, đợt 5e: mũi tên trước chữ của khối gập (summary là flex nên không có dấu sẵn) */
[data-skin="l"] summary.lb-gap::before {
    content: "";
    flex: none;
    width: 0.5rem;
    height: 0.5rem;
    margin-inline: 0.125rem 0.625rem;
    border-right: 2px solid currentColor;
    border-bottom: 2px solid currentColor;
    transform: rotate(-45deg);
    transition: transform 200ms;
}

[data-skin="l"] details[open] > summary.lb-gap::before {
    transform: rotate(45deg);
}
```

Trong khối `@media (prefers-reduced-motion: reduce)` thêm `[data-skin="l"] summary.lb-gap::before { transition: none; }`; sau khối `[data-motion="reduce"]` thêm `[data-skin="l"][data-motion="reduce"] summary.lb-gap::before { transition: none; }`.

### 1.6 Chữ mới (cuối nhóm `loTrinh`, cả `vi.ts` và `en.ts`)

| Khoá | vi | en |
| --- | --- | --- |
| `loTrinh.hocTiep` | Học tiếp | Continue |
| `loTrinh.nhanhNgan` | `{ general: 'Tổng quát', daily: 'Đời sống', work: 'Công việc', academic: 'Học thuật', exam: 'Luyện thi' }` | `{ general: 'General', daily: 'Everyday', work: 'Work', academic: 'Academic', exam: 'Exam prep' }` |

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

- [x] 1. `docs/phoi-hop.md` (mục 0), đẩy với `[skip ci]`.
- [x] 2. Mục 1.6, 1.1 và phần thêm trong `components/ThuVienL.test.tsx`.
- [x] 3. Mục 1.2, 1.3 và `screens/loTrinh/LoTrinhL.test.tsx`.
- [x] 4. Mục 1.4 và `screens/GoiL.test.tsx`.
- [x] 5. Mục 1.5 và `tests/js/khoiGap.test.ts`.
- [x] 6. `tests/e2e/giao-dien-l.spec.ts` (mục 3). Chạy `npm run typecheck`, `npm run lint`, `npm test`.
- [x] 7. Tài liệu: bảng "**Có thêm từ đợt 5e của giao diện L**" trong `docs/huong-dan-lam-viec.md` (hai dòng: `DongThuVien` có `ngon`, `thanh` và dùng ở Lộ trình, Gói; `BangSoSanhL` và lớp `lb-gap`), bảng đợt trong `docs/viec-giao-dien-l.md`, `docs/phoi-hop.md`. Đẩy một lần (không `[anh]`, không `skip ci`), đọc CI (php và web).
- [x] 8. CI xanh: đưa lên `main` (thông điệp commit không có chữ `skip ci`), chờ job deploy đạt, ghi "lên `main`" vào `docs/viec-giao-dien-l.md` và `docs/phoi-hop.md` trong chính commit đưa lên.

## 3. Test

Vitest mới đặt `document.documentElement.dataset.skin = 'l'` ở `beforeEach`, xoá ở `afterEach`. Dữ liệu giả chép từ test cũ: `banDo`, `mo` (`loTrinh/LoTrinh.test.tsx`), `moduleMau`, `mo` (`loTrinh/ModuleLoTrinh.test.tsx`), `mo`, `BAN`, `DON` (`Goi.test.tsx`), `bangGoi` (`test/goiGia.ts`).

**`components/ThuVienL.test.tsx` (thêm):** `ngon="en"` thì tên có `lang="en"` dù `duc` mặc định; có `thanh={29.4}` thì `[data-thanh]` có `aria-hidden="true"` và ruột rộng `29%`; `thanh={140}` ra `100%`, `thanh={-5}` ra `0%`; không truyền `thanh` thì không có `[data-thanh]`.

**`screens/loTrinh/LoTrinhL.test.tsx`:**

- Lộ trình: không có `combobox`; nhóm "Nhánh" có đúng ba nút "Tổng quát", "Đời sống", "Luyện thi" (hai nhánh 0 module không hiện), chỉ "Tổng quát" `aria-pressed="true"`; bấm "Luyện thi" thì `PUT /api/v1/lo-trinh/nhanh` nhận `{ track: 'exam' }` và hiện "Đã xong 0/1 module · 29% nội dung"; bấm lại nút đang chọn thì không gọi PUT.
- Lỗi: PUT trả 500 thì có `alert` "Chưa đổi được nhánh. Thử lại." và "Tổng quát" vẫn đang chọn; khách xem thử (`toiMau({ guest: true, path: true })`) thì các nút `disabled`; chỉ một nhánh có module thì không có nhóm "Nhánh"; nhánh đang dùng 0 module (`track: 'work'`, `summary.modules: 0`) thì nút "Công việc" có mặt, đang chọn, và thấy câu "Nhánh này chưa có module nào. Hãy chọn nhánh khác."
- Tiếp theo: link "Học tiếp" tới `/doc/5`, phần tử ở `aria-describedby` có chữ "Đọc: Im Supermarkt"; `next: null` thì không có link "Học tiếp".
- Module: link `/^Thông tin cá nhân và giới thiệu/` tới `/lo-trinh/7`, trong link có "2/7 mục · 29%", không có `[data-ket-qua]`; link `/^Food, shopping and money/` có `[data-ket-qua="dat"]` chữ "Xong" và tên có `lang="en"`; cả trang chỉ còn một `progressbar` (thanh tổng).
- Một module (`/lo-trinh/7`): link `/^Genus: der, die, das/` đúng `href`, ô "Xong" là `dat`; "Bánh mì · bánh ngọt" có "2/5 từ đã học" là `chua`, tên không có `lang`; "Im Café" có "1/3 câu đã đạt"; "Übungstest A1" không có ô; trang không có chữ "Chưa làm".
- Giao diện cũ, một ca: `/lo-trinh` có `combobox` "Nhánh", không có link "Học tiếp".

**`screens/GoiL.test.tsx`:**

- `table` tên "Free và Premium" có 13 `row`; hàng đầu có ba `columnheader` ("Quyền lợi", "Free", "Premium"); hàng "Chế độ học" có `rowheader` và hai `cell` đúng chữ như bảng cũ (so với `cacHang` của test cũ); không có thẻ `<table>` nào trong trang.
- Không có Premium công khai (`compare.premium: null`): mỗi hàng chỉ một `cell`, hàng đầu hai `columnheader`.
- Gói đang bán, `can_buy: true`: hai `listitem` có tên và "99.000 đ / 1 tháng"; chữ cho trình đọc màn hình của giá cũ còn; bấm nút "Mua Premium 1 tháng" gọi `POST /api/v1/don` rồi sang màn Đơn (như test cũ); lỗi 409 hiện câu của máy chủ và nút bật lại. `can_buy: false`: không có nút Mua, còn câu "Mua gói ngay trong app: sắp có."
- Đơn của tôi: không có `table` tên "Đơn của tôi"; link `/^LB2612090042/` tới `/don/01JF0000000000000000000ABC`, trong link có "Premium 1 tháng · 89.100 đ" và `[data-ket-qua="dat"]` chữ "Đã thanh toán"; đơn `expired` là `chua` chữ "Hết hạn"; không có đơn thì không có tiêu đề "Đơn của tôi".

**`tests/js/khoiGap.test.ts`:** đọc `resources/css/app.css`: có dòng `[data-skin="l"] summary.lb-gap::before {`; mọi dòng chứa `lb-gap` đều bắt đầu (sau khi bỏ khoảng trắng) bằng `[data-skin="l"]`. Đọc năm file nguồn ở mục 1.5: số lần xuất hiện `lb-gap` lần lượt là 2, 1, 1, 1, 1 (BaiViet, BangPhimTat, Nghe, CaiDat, TroGiup).

**Trình duyệt (`giao-dien-l.spec.ts`, thêm một test cuối file, người học thử, chỉ đọc: không bấm Mua, không bấm ô nhánh):** ở L, khung 320 × 720:

- `/app/goi`: `table` "Free và Premium" có 13 `row`; `kiemMan`, `chupDu` `l-goi`.
- `/app/lo-trinh`: tiêu đề "Lộ trình học"; `const dong = page.getByRole('link', { name: /mục ·/ }).first()` thấy được; `kiemMan`, `chupDu` `l-lo-trinh`; bấm `dong`, URL khớp `/app/lo-trinh/\d+$`, `main ol li a` đầu tiên thấy được; `kiemMan`.
- `/app/viet`, bấm `main li a` đầu tiên: `summary` có chữ "Tiêu chí chấm" có `getComputedStyle(el, '::before').content` khác `'none'`; bấm vào thì `details` mở; `kiemMan`.

## 4. Xong đợt 5e khi

1. Mọi ô ở mục 2 đã tích.
2. CI trên `main`: php, web, deploy đạt.
3. Báo người dùng tối đa 6 dòng: xong gì, đã lên `main` bản nào, số test mới, việc lệch ở mục 5; không migration, giao diện cũ không đổi, công tắc vẫn tắt.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Opus, lúc làm: ca "không có next thì không có nút Học tiếp" tách thành test riêng: vẽ lại trong cùng test thì dữ liệu `/lo-trinh` cũ còn trong bộ nhớ đệm của `useApi`.
- Opus, lúc làm: `DonCuaToi` ở L gọi `useId` trước khi rẽ nhánh giao diện (luật hook); chữ trạng thái đơn tách thành hàm `chuTrangThai` dùng chung hai giao diện.

- Fable, lúc soạn: chọn việc theo ảnh khảo sát ngày 15/12 (xem mục 5 của `viec-giao-dien-l-dot-5d.md`). Thấy: bảng gói ba cột xuống dòng liên tục ở điện thoại, nút Mua gần như lẫn vào nền tối, mã đơn bị ngắt đôi; Lộ trình chọn nhánh bằng ô thả xuống, "Tiếp theo" chỉ là một dòng chữ gạch chân, module và mục chỉ bấm được vào chữ; các khối gập không có dấu nào cho biết là mở được.
- Fable, lúc soạn: ô nhánh ở L chỉ hiện nhánh có module (và nhánh đang dùng). Ô thả xuống cũ hiện cả nhánh 0 module; chọn vào chỉ ra câu "chưa có module nào". Đã báo người dùng.
- Fable, lúc soạn: Hỏi AI và màn làm đề chưa có ảnh (người học thử không có AI, khảo sát không bấm "Bắt đầu làm"), nên dời sang đợt 5f; đợt đó mở đầu bằng một lần chụp với tài khoản có AI (`emailHoc(may, 14)`).
