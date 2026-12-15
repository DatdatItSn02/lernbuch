# Giao diện L, đợt 5f: bảng điểm Viết và Nói trên điện thoại, nút có biểu tượng, đường quay lại ở Hỏi AI

Viết 16/12/2026, `main` ở `7eae216` (đợt 1 đến 5e đã lên `main`, công tắc giao diện vẫn tắt). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 5f. Không dò lại, không tra web, không bàn lại quyết định. Đây là đợt nhỏ: làm gọn, một lần đẩy.

**Xong đợt này thì có gì:**

- Kết quả chấm bài viết và bài nói (giao diện L): bảng điểm trên điện thoại không còn ba cột chen nhau; tên tiêu chí và điểm nằm một dòng, nhận xét nằm dưới.
- Nút có biểu tượng ở các chức năng AI ("Bắt đầu nói", "Dừng và nộp", "Nói lại"…): biểu tượng không còn dính sát chữ. **Sửa ở cả hai giao diện** (đây là lỗi, không phải kiểu dáng).
- Màn một cuộc trò chuyện và một bài học AI (giao diện L): đường quay lại dùng mũi tên giống mọi màn khác.

**Đưa lên `main`:** người dùng đã đồng ý trong lời giao việc. Khi CI trên nhánh xanh ở commit code cuối thì đưa lên `main` (tiến thẳng), chờ deploy xong rồi mới báo; không hỏi lại.

**Không làm đợt này:** trang công khai, thư, màn Đơn, kết quả đề luyện, bật công tắc.

## 0. Tình trạng lúc soạn

- Phiên Xoá nội dung giữ: `app/Console/Commands/XoaNoiDung.php`, `app/Support/NhapNoiDung/XoaNoiDung.php`, `tests/Feature/XoaNoiDungLenhTest.php`, `.github/workflows/xoa-noi-dung.yml`, `docs/nhap-noi-dung.md`, `playwright.config.ts`. Đợt này không đụng file nào trong đó.
- Đầu lượt: `git fetch -q origin && git rebase origin/main`, sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 5f; giữ thêm `components/BangDiemL.tsx`, `components/ai/KetQuaAi.tsx`, `screens/noi/BaiNoi.tsx`, `screens/ai/CuocTroChuyen.tsx`, `screens/ai/XemBaiHocAi.tsx`; `screens/viet/BaiViet.tsx` đã giữ từ 5e), commit có `[skip ci]`, đẩy.
- Không migration, không sửa PHP, không gói mới, không chữ mới trong `i18n`.
- **Không sửa test cũ.** Nếu một test cũ hỏng vì quyết định ở mục 1 thì sửa đúng dòng đó và ghi vào mục 5.
- **CI chậm:** job web khoảng 25 phút, trần 30 phút. Gộp code, test, tài liệu vào **một lần đẩy**; chờ bằng `python3 tools/ci/xem_ci.py --cho --toi-da 570` (gọi lại tới khi có kết quả). Không đẩy commit nào có `[anh]`. Test trình duyệt mới không được chờ bằng `waitForTimeout` quá 3 giây tổng cộng (lần khảo sát 16/12 làm job vượt 30 phút và bị huỷ).
- Lỗi chập chờn trên CI đã biết, không phải do code: `tuan8.spec.ts:74` (`target-size`), `quan-tri.spec.ts` bản điện thoại nền tối, `DeLuyen.test.tsx` (tiêu điểm ở `h2`), `HieuNangG5Test.php` (p95 dưới 200 ms), job không kéo được ảnh `mariadb`. Chỉ gặp các lỗi này thì `gh run rerun <id> --failed -R DatdatItSn02/lernbuch`.
- Sửa bằng công cụ Edit hoặc script thay chuỗi. Không chạy prettier lên file có sẵn.

## 1. Quyết định đã chốt

### 1.1 Nút AI có khoảng cách giữa biểu tượng và chữ (cả hai giao diện)

`components/ai/KetQuaAi.tsx`, hằng `NUT_AI`: thêm `gap-2` ngay sau `items-center`. Không đổi gì khác.

### 1.2 `components/BangDiemL.tsx` (mới)

```tsx
/** Giao diện L: bảng điểm theo tiêu chí. Điện thoại: tên và điểm một dòng, nhận xét bên dưới; từ sm: ba cột. */
export function BangDiemL({
    nhan,
    cot,
    dong,
}: {
    nhan: string;
    cot: [ten: string, diem: string, nhanXet: string];
    dong: { ma: string; ten: string; diem: string; mo?: boolean; nhanXet: string }[];
}) {
    const luoi = 'grid grid-cols-[1fr_auto] gap-x-3 sm:grid-cols-[1.2fr_5rem_2fr]';
    return (
        <div role="table" aria-label={nhan}>
            <div role="rowgroup" className="max-sm:sr-only">
                <div role="row" className={`${luoi} border-b border-line-strong py-2 text-label font-semibold text-ink-2`}>
                    {cot.map((c) => (
                        <span key={c} role="columnheader">
                            {c}
                        </span>
                    ))}
                </div>
            </div>
            <div role="rowgroup" className="max-sm:border-t max-sm:border-line-strong">
                {dong.map((d) => (
                    <div key={d.ma} role="row" className={`${luoi} border-b border-line py-2`}>
                        <span role="rowheader" className="font-semibold break-words">
                            {d.ten}
                        </span>
                        <span role="cell" data-mo={d.mo ? '' : undefined} className={`tabular-nums max-sm:text-right ${d.mo ? 'text-ink-2' : 'max-sm:font-semibold'}`}>
                            {d.diem}
                        </span>
                        <span role="cell" className="col-span-full break-words text-ink-2 max-sm:empty:hidden sm:col-span-1 sm:text-ink">
                            {d.nhanXet}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}
```

Dùng ở hai chỗ, chỉ khi `laGiaoDienL()`; `<table>` cũ giữ nguyên ở nhánh giao diện cũ:

- `screens/viet/BaiViet.tsx`, hàm `KetQua` (bảng ở dòng 274 đến 302): `nhan={t('baiViet.bangDiem')}`, `cot={[t('baiViet.cotTieuChi'), t('baiViet.cotDiem'), t('baiViet.cotNhanXet')]}`, mỗi tiêu chí `{ ma: c.code, ten: c.name, diem: `${so(c.score)}/${so(c.max)}`, nhanXet: c.comment ?? '' }` (kiểu của `comment` không cho `null` thì bỏ `?? ''`). Bảng so sánh hai lần (`SoSanh`) không đụng.
- `screens/noi/BaiNoi.tsx`, hàm `KetQua` (bảng ở dòng 388 đến 414): `nhan={t('baiNoi.bangDiem')}`, `cot={[t('baiNoi.cotPhan'), t('baiNoi.cotDiem'), t('baiNoi.cotNhanXet')]}`, mỗi dòng của mảng `dong` có sẵn `{ ma: ten, ten: t(ten), diem: diemChu(d), mo: d === null, nhanXet: nx }`. Câu `baiNoi.duPhongKq` dưới bảng giữ nguyên.

### 1.3 Đường quay lại ở `screens/ai/CuocTroChuyen.tsx` (dòng 55) và `screens/ai/XemBaiHocAi.tsx` (dòng 50)

Ở L, `Link` có lớp `inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink`, bên trong là `<ChevronLeft size={18} aria-hidden="true" />` rồi `{VE.label}` (không có chữ "←"). Giao diện cũ giữ nguyên lớp và chữ `← {VE.label}`.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

- [x] 1. `docs/phoi-hop.md` (mục 0), đẩy với `[skip ci]`.
- [x] 2. Mục 1.1, 1.2, 1.3.
- [x] 3. Test ở mục 3. Chạy `npm run typecheck`, `npm run lint`, `npm test`.
- [x] 4. Tài liệu: một dòng "**Có thêm từ đợt 5f của giao diện L**" trong `docs/huong-dan-lam-viec.md` (`BangDiemL`: bảng điểm xếp lại trên điện thoại, dùng ở kết quả Viết và Nói; `NUT_AI` có `gap-2`), bảng đợt trong `docs/viec-giao-dien-l.md`, `docs/phoi-hop.md`. Đẩy một lần (không `[anh]`, không `skip ci`), đọc CI (php và web).
- [x] 5. CI xanh: đưa lên `main` (thông điệp commit không có chữ `skip ci`), chờ job deploy đạt, ghi "lên `main`" vào `docs/viec-giao-dien-l.md` và `docs/phoi-hop.md` trong chính commit đưa lên.

## 3. Test

Vitest ở L đặt `document.documentElement.dataset.skin = 'l'` ở `beforeEach`, xoá ở `afterEach`.

**`components/BangDiemL.test.tsx`:** `table` có tên theo `nhan`; ba `columnheader` đúng chữ và thứ tự; số `row` là số dòng cộng một; mỗi dòng có một `rowheader` và hai `cell` đúng chữ; dòng `mo` có ô điểm mang `data-mo`, dòng thường không; nhận xét rỗng thì ô thứ hai rỗng (vẫn có mặt); `dong` rỗng thì chỉ còn hàng đầu.

**`screens/viet/BaiVietL.test.tsx`** (chép `TIEU_CHI`, `bai`, `lanTom`, `DE`, `BAI_1`, `mo` từ `BaiViet.test.tsx`; dựng như ca "lần hai" để kết quả hiện mà không cần nộp, hoặc nộp như ca "nộp"): ở L, `table` tên "Điểm từng tiêu chí" có `rowheader` đúng tên các tiêu chí và ô điểm dạng `x/y` đúng theo dữ liệu giả; trong trang không có `caption` nào chữ "Điểm từng tiêu chí". Giao diện cũ, một ca: có `caption` đó.

**`screens/noi/BaiNoiL.test.tsx`** (chép `luot`, `tom`, `DE`, `L1`, `mo` từ `BaiNoi.test.tsx`; dựng như ca "chuyển lượt xem tải đúng lượt" để kết quả hiện ngay): ở L, `table` tên "Điểm từng phần" có bốn `rowheader` "Phát âm", "Trôi chảy", "Từ vựng", "Ngữ pháp" theo thứ tự; dòng "Từ vựng" có nhận xét đúng chữ; điểm `null` (ca bản dự phòng) thì ô điểm có `data-mo`. Thêm một dòng: `expect(NUT_AI).toContain('gap-2')`.

**`screens/ai/VeLaiL.test.tsx`** (chép dữ liệu cuộc trò chuyện từ `TroChuyen.test.tsx`, bài học từ `BaiHocAi.test.tsx`): ở L, màn một cuộc có link tên đúng bằng "Về danh sách trò chuyện" tới `/hoi-ai?tab=tro-chuyen`, trong link có `svg`; màn một bài học có link "Về danh sách bài" tới `/hoi-ai?tab=bai-hoc`. Giao diện cũ, một ca: chữ của link bắt đầu bằng "←".

**Trình duyệt (`giao-dien-l.spec.ts`, thêm một `test.describe` cuối file):** `test.use({ storageState: { cookies: [], origins: [] } })`; đăng nhập `emailHoc(info.project.name, 15)` (tài khoản có AI; `hoi-ai.spec.ts` dùng tài khoản này ở các màn khác, không đụng Viết và Nói), rồi `batL(page)`, khung 320 × 720:

- `/app/viet`, bấm `main li a` đầu tiên; điền ô `textarea` một email khoảng 35 từ tiếng Đức; `press('Control+Enter')`; `table` tên "Điểm từng tiêu chí" thấy được (chờ tối đa 15 giây); `kiemMan('viet-kq-l-320')`.
- `/app/noi`, bấm `main li a` đầu tiên; nút tên khớp `/Bắt đầu nói|Nói lại/`: `getComputedStyle(nut).columnGap` là `'8px'`; bấm; chờ chữ khớp `/Đang ghi 2\//` (tối đa 6 giây); bấm "Dừng và nộp"; `table` tên "Điểm từng phần" thấy được (chờ tối đa 20 giây); `kiemMan('noi-kq-l-320')`.

## 4. Xong đợt 5f khi

1. Mọi ô ở mục 2 đã tích.
2. CI trên `main`: php, web, deploy đạt.
3. Báo người dùng tối đa 6 dòng: xong gì, đã lên `main` bản nào, số test mới, việc lệch ở mục 5; không migration, công tắc vẫn tắt; nói rõ khoảng cách ở nút AI sửa cho cả giao diện cũ.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Opus, lúc làm: `comment` của tiêu chí bài viết có kiểu `string` nên bỏ `?? ''`. Test L của Viết và Nói dựng kết quả bằng `latest` trong dữ liệu đề (không nộp), dữ liệu giả viết gọn trong file test mới.

- Fable, lúc soạn: chọn việc theo lần chụp thứ hai ngày 16/12 (tài khoản có AI, nền sáng; test tạm `tests/e2e/giao-dien-l-khao-sat.spec.ts` ở commit `0b3fad5`, đã xoá). 18 màn, hai cỡ: Hỏi AI bốn tab và kết quả, cuộc trò chuyện, bài học AI, Luyện tập có AI, bài viết và bài nói trước và sau khi chấm, chép chính tả sau khi kiểm, từ vựng bài nghe, Đơn, Gói, Lộ trình. **Màn nào cũng không tràn ngang và không có lỗi axe.** Ngoài ba việc của đợt này không thấy chỗ nào cần sửa: các màn Hỏi AI và làm bài đã theo đúng kiểu L.
- Fable, lúc soạn: chưa chụp được bài đọc sau khi nộp, màn đang làm đề và kết quả đề (test khảo sát hết giờ trước khi tới). Ba màn này dùng lại khung của các màn đã xem; để đợt 6 (cổng giao diện) chụp nốt.
- Fable, lúc soạn: màn Đơn có dòng "Dùng tới" trống khi đơn đã thanh toán mà `plan_ends_at` là `null` (`Don.tsx` dòng 227). Có ở cả hai giao diện, chưa rõ là dữ liệu mẫu hay lỗi; không sửa trong đợt này, đã báo người dùng.
- Fable, lúc soạn: các trang tài khoản (đăng ký, quên mật khẩu, điều khoản) đã theo giao diện L. Trang công khai (`/vi/wort/…`, `/vi/grammatik`, `/vi/preise`) vẫn màu tím cũ và không theo cookie xem thử: đó là đợt 5g, cần người dùng duyệt hướng trước.
