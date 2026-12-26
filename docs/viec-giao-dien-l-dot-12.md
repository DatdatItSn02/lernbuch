# Giao diện L, đợt 12: hiệu ứng khi học xong, sửa các chỗ còn rối sau đợt 11

Viết 21/12/2026 (Fable), `main` ở `97bb548` (đợt 11 đã lên). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước. File này đủ để làm hết đợt 12. Không dò lại, không tra web, không bàn lại quyết định, không tự chọn ảnh khác.

**Người dùng 20/12 (23:56):** "kiểm tra lại các phần giao diện mới làm của lernbuch. tôi muốn cải thiện UXUI đặc biệt là hiệu ứng sau khi học xong 1 bài".

**Fable đã xem web thật 21/12** (trình duyệt của người dùng, điện thoại 375px và máy tính, sáng và tối). Kết quả ở mục 0. **Bản mẫu chạy được của hiệu ứng: `design/mau/xong-phien.html`** (đã gửi người dùng 21/12 cùng ảnh các khung hình). Mục 2 mô tả đúng file đó: bố cục, màu, thời gian, đường cong chuyển động lấy theo CSS trong file mẫu (mở file ra đọc phần `<style>`). Người dùng muốn đổi gì thì ghi trong lời giao việc, lời đó thắng file này.

**Không làm đợt này:** âm thanh (chưa có hạ tầng, người dùng chưa xin), màn "Xong bài" của Lộ trình (`screens/khoaHoc/hocBai/XongBai.tsx`, phiên Nội dung và luyện tập giữ: xem mục 2.6), ảnh bìa A2 đến C2 (đợt 13), ảnh cho từng từ (đợt 14), Hôm nay, Lộ trình.

## 0. Tình trạng lúc soạn (đã kiểm, không cần dò lại)

- **Ba màn kết thúc đang chỉ có chữ**: `Summary` (`screens/hoc/chung.tsx`, dùng ở `Hoc.tsx` và `hoc/PhienLuyen.tsx`), khối tổng kết trong `ChayBai` (`screens/luyenTap/ChayBai.tsx`, nhánh `muc` rỗng), `XongBai` của Lộ trình. Hiệu ứng duy nhất là `lb-grow` ở biểu tượng chặng.
- **Ảnh ô hiện chậm**: ô ảnh (`OAnh`) đều `loading="lazy"`; trên web thật các ô ở màn hình đầu trống (nền be, lớp phủ tối) vài giây rồi mới có ảnh. Sửa ở mục 3.1.
- **Trang Chủ đề**: hàng tab nhóm nay có 8 nhóm, hai nhóm tên dài hai thứ tiếng ("Wortschatz nach Themen · Vocabulary by topic", "Wörter mit Präpositionen · Words with prepositions"); trên máy tính hàng tab hiện thanh cuộn ngang.
- **Ngữ pháp**: ba nút đầu trang (Bảng động từ, Số nhiều, Làm bài tập) rớt thành hai hàng lệch nhau; tên chương hai thứ tiếng ("K02 · Ich und meine Familie · Me and my family") xuống ba dòng, bên phải còn chữ "3 bài · Đã đọc 0/3".
- **Nghe**: mỗi bài có một hàng nút "Lời thoại" (và "Hiểu") riêng dưới tên nên danh sách cao gấp đôi; tên bài có mã ("K01A · Guten Tag! · Dialog").
- Nút thoát của phiên học (`Header` ở `hoc/chung.tsx`) còn `rounded-pill` (hình tròn).
- **Ảnh mới đã có trong kho**: `public/anh/bia/xong-600.jpg`, `xong-1200.jpg` (người đứng trên đỉnh núi lúc bình minh, CC0), đã có trong `bia.json` và `lib/bia.ts` (`bia('xong')`). **26/12: ảnh này đã bỏ, thay bằng `bia('dinh-nui')`** (núi trên biển mây, không có người) ở mọi chỗ; dưới đây ghi `bia('xong')` thì hiểu là `bia('dinh-nui')`.
- `GET /hom-nay` trả `streak`, `days` (14 ngày, `kind`), `reviewed_today`, `goal`, `badges_today` (`lib/hoc.ts` dòng 56 đến 89). `GET /chu-de/<slug>` trả `topic.card_count`, `progress.levels` (`lib/noiDung.ts`). `giamChuyenDong()` ở `state/store.tsx`. Tên thứ ngắn: khoá `ngay.t2Ngan`… (`THU_NGAN` trong `components/HomNayChung.tsx`). `tenHuyHieu(ma)` ở `lib/thanhTich.ts`.
- Hai yêu cầu 20/12 của phiên Nội dung và luyện tập (mục "Yêu cầu" của `docs/phoi-hop.md`): hiện `example`, `note`, `patterns` ở bảng Động từ (mục 3.5); nhúng `ChayBai` vào trình học (mục 2.5 để sẵn tham số).

## 1. Thành phần dùng chung của hiệu ứng (làm trước)

### 1.1 CSS (`resources/css/app.css`, thêm sau khối `lb-moc`)

Chép từ file mẫu, đổi tên theo tiền tố `lb-`: `lb-bat` (nảy: scale 0.4 → 1.12 → 1), `lb-ve` (vẽ nét: `stroke-dashoffset` về 0), `lb-len` (trượt lên 14px, mờ → rõ), `lb-day` (thanh dài ra tới `--den`), `lb-roi` (mẩu giấy rơi 270px, xoay, mờ dần), `lb-anh` (ảnh thu từ scale 1.08 về 1). Đường cong `var(--ease-out)`. Thêm cả hai khối giảm chuyển động (media `prefers-reduced-motion` và `[data-motion="reduce"]`): các lớp trên đổi sang `lb-fade` 200ms, nét vẽ và thanh ở giá trị cuối ngay, lớp giấy `display: none`.

### 1.2 `lib/demLen.ts`

`useDemLen(den: number, tuyChon?: { tu?: number; ms?: number; cho?: number }): number`: đếm từ `tu` (mặc định 0) tới `den` trong `ms` (750) sau khi chờ `cho` (450), bằng `requestAnimationFrame`, đường cong `1 - (1 - p)^3`, số nguyên. `giamChuyenDong()` đúng thì trả `den` ngay. Huỷ khung hình khi gỡ component. `den` đổi thì đếm tiếp từ số đang hiện.

### 1.3 `components/MungXong.tsx`

- **`MungXong`** (đầu màn): khối ảnh cao 248px (từ `md`: 300px, bo `rounded-b-lg`), nền `bg-box`. Bên trong: ảnh (`bia`, `srcSet` hai cỡ, `loading="eager"`, `alt=""`, lớp `lb-anh`; `bia` là `null` hoặc ảnh lỗi thì chỉ còn nền `bg-box`); lớp phủ tối như file mẫu; **lớp giấy** (`aria-hidden`, xem dưới); nút đóng vuông 44px `rounded-md` nền tối trong suốt ở góc trái trên (prop `dong`: `{ onClick }` hoặc `{ to }`; tên cho trình đọc lấy từ prop `tenDong`); góc trái dưới: **ô dấu** 46px `rounded-md` nền `nhan`, chữ `on-nhan`, lớp `lb-bat` (biểu tượng `Check`, kiểu `lon` thì `Flag`; nét vẽ bằng `lb-ve`), `h1` (phông tiêu đề, 32px, đậm, màu ngà cố định như `OAnh`, `tabIndex={-1}` và nhận tiêu điểm khi hiện, lớp `lb-len`), dòng phụ (`phu`, `lang` tuỳ prop, lớp `lb-len` trễ hơn 80ms).
- Props: `bia: Bia | null`, `tua: string`, `phu?: string`, `langPhu?: string`, `kieu?: 'thuong' | 'lon'`, `dong`, `tenDong`.
- **Giấy rơi**: 30 mẩu (`lon`: 64), hình chữ nhật bo 2px, rộng 5 đến 9px, cao 8 đến 15px, năm màu của file mẫu (mảng `MAU`), vị trí, độ lệch, góc xoay, thời lượng (1300 đến 2400ms), độ trễ (150 đến 800ms) sinh bằng hàm giả ngẫu nhiên có hạt cố định như `rnd` trong file mẫu (test ổn định). Chỉ rơi trong khung ảnh (`overflow-hidden`). Không vẽ khi `giamChuyenDong()`. Gỡ khỏi DOM sau 3,5 giây. `kieu` đổi từ `thuong` sang `lon` thì rơi lại một lượt mới (đổi `key`).
- **Rung**: khi hiện lần đầu và không giảm chuyển động: `navigator.vibrate?.(18)` (`lon`: `[18, 60, 28]`), bọc `try/catch`. Không âm thanh.
- **`OSoLieu`**: lưới ba ô (`grid-cols-3 gap-2`), mỗi ô `rounded-md border border-line bg-sheet`, số lớn (phông tiêu đề, 28px, đậm, `tabular-nums`, đếm bằng `useDemLen`, `aria-hidden`) kèm phần sau nhỏ (vd "/16"), nhãn 13px `text-ink-2`. Giá trị cuối cho trình đọc màn hình và test nằm ở chữ `sr-only` ("16 thẻ đã học"). Props: `ds: { so: number; sau?: string; nhan: string }[]`. Ba ô hiện lần lượt (`lb-len`, trễ 420, 500, 580ms).
- **`TheTienDoXong`**: thẻ `rounded-md border border-line bg-sheet`: tên (đậm, `lang="de"` khi là tên Đức), bên phải "{x}/{n} từ" (số `x` đếm từ `tu` tới `den`, trễ 900ms) và ô nhỏ "+{k}" (`bg-tim-tint`, `rounded-sm`, `lb-bat` trễ 1650ms; `k` bằng 0 thì không vẽ); dưới là thanh 8px: phần cũ màu `ink-2` rộng `tu/n`, phần mới màu `nhan` chạy từ `tu/n` tới `den/n` (`lb-day` 900ms, trễ 900ms). `role="img"`, `aria-label` "{tên}: {den}/{n} từ, thêm {k}". **Không dùng `tim` cho phần cũ**: bản tối `tim` trùng `nhan`.
- **`TuanHoc`**: thẻ cùng kiểu: "Chuỗi {n} ngày" (đậm), bên phải "Hôm nay đã học"; dưới là bảy ô vuông bo `rounded-sm` cao 26px cho bảy ngày gần nhất tính tới hôm nay (lấy từ `days` của `/hom-nay`, bỏ `kind: 'future'`, lấy 7 phần tử cuối): ngày có học (`count > 0` hoặc `frozen`) màu `ink-2`, ngày không học `sunken`, hôm nay `nhan` kèm `lb-bat` (trễ 1250ms) và nhãn đậm; nhãn thứ ngắn dưới mỗi ô (khoá `ngay.*Ngan`, tính thứ từ `date`). Trình đọc: một câu `sr-only` "Chuỗi {n} ngày, hôm nay đã học"; các ô `aria-hidden`. `streak` bằng 0 thì không vẽ thẻ.

Chữ mới (`i18n`, khối `xongL`, hai tiếng): Xong chủ đề!/Topic complete!; thẻ đã học/cards studied; nhớ được/remembered; lên chặng/moved up; câu đúng/correct; câu cần ôn/to review; câu đã làm/answered; "{x}/{n} từ"; "{ten}: {den}/{n} từ, thêm {k}"/"{ten}: {den}/{n} words, {k} new"; Chuỗi {n} ngày/{n}-day streak; Hôm nay đã học/Studied today; "Chủ đề kế"/"Next topic"; "Huy hiệu mới: {ten}"/"New badge: {ten}"; "{n} thẻ lên chặng mới"/"{n} cards moved up"; Đóng/Close.

Test (`MungXong.test.tsx`, `lib/demLen.test.ts`): có `h1` nhận tiêu điểm; số mẩu giấy 30 và 64, `aria-hidden`; giảm chuyển động (đặt `document.documentElement.dataset.motion = 'reduce'`) thì không có mẩu giấy, số hiện ngay, không gọi `vibrate`; không giảm thì gọi `vibrate` một lần (giả `navigator.vibrate`); `bia` rỗng hay ảnh lỗi thì không có `img`; nút đóng có tên, gọi `onClick` hoặc có `href`; `OSoLieu` có chữ `sr-only` đúng; `TheTienDoXong`: `aria-label`, không vẽ "+0", độ rộng hai phần; `TuanHoc`: 7 ô, ô hôm nay, `streak` 0 thì không có gì; `useDemLen` tới đích (đồng hồ giả), giảm chuyển động trả ngay, gỡ thì huỷ.

## 2. Các màn kết thúc

### 2.1 `Summary` của phiên học (`screens/hoc/chung.tsx`)

Thêm prop `onExit`. Bố cục mới, từ trên xuống (khung giữa `max-w-[640px]`; trên điện thoại khối ảnh tràn hết bề ngang):

1. `MungXong`: `bia` theo chủ đề (`biaTheoChuDe(chuDe)`, mục 2.2), không có thì `bia('xong')`; `tua` = `hoc.xongPhien`; `phu` = phần trước ` — ` của `tenChuDe` (`tachTen`, `lang="de"` khi tách được); nút đóng gọi `onExit`.
2. `OSoLieu`: thẻ đã học (`stats.total`); nhớ được (`stats.total - stats.perGrade.quen`, phần sau `/{total}`); lên chặng (`stats.grown.length`).
3. Dòng `hoc.conChoGui` như cũ khi còn lượt chờ gửi.
4. Khi `daGui` và `chuDe` là chủ đề thật (`idBo(chuDe) === null`): gọi `GET /chu-de/<slug>`, có dữ liệu thì vẽ `TheTienDoXong`: `n = topic.card_count`, `den = n - (progress.levels[0] ?? 0)`, `tu = max(0, den - stats.fresh)`, tên như dòng phụ. Lỗi tải thì bỏ qua, không báo.
5. Khi `daGui`: gọi `GET /hom-nay`, có dữ liệu thì vẽ `TuanHoc`; `badges_today` có phần tử thì thêm một dòng link tới `/thanh-tich`: "Huy hiệu mới: {tên}" (`tenHuyHieu`, nhiều huy hiệu thì nối bằng dấu phẩy). Lỗi tải thì bỏ qua.
6. **Xong cả chủ đề**: khi bước 4 cho `den === n` và `stats.fresh > 0`: `MungXong` chuyển `kieu="lon"`, `tua` thành "Xong chủ đề!", `phu` thêm " · {n}/{n} từ". Gọi `GET /chu-de?bo=<topic.collection.code>`, tìm chủ đề nhỏ đứng ngay sau chủ đề này (duyệt nhóm, mục, chủ đề theo thứ tự; bỏ chủ đề `locked`); có thì nút chính là link "Chủ đề kế" kèm tên (phần trước ` — `) tới `/chu-de/<slug kế>`.
7. Khối gập `<details>` (lớp `lb-gap` có sẵn), đóng mặc định, chỉ vẽ khi có thẻ lên chặng: tiêu đề "{n} thẻ lên chặng mới"; bên trong là dòng đếm theo mức chấm (dòng `GRADES…` cũ) và danh sách `LenChang` cũ (giữ `lb-grow`).
8. Nút như cũ (Học tiếp / Ôn tiếp kèm số, Về chủ đề / Về bộ thẻ / Về Hôm nay; quy tắc nút chính như cũ, trừ trường hợp mục 6). Nút bấm được ngay, không chờ hiệu ứng. Câu `hoc.hetChoNay` giữ.

Bỏ khỏi màn hình: câu tổng kết dài (`sessionLine` + `theLenMuc`); `sessionLine` còn nơi khác dùng thì giữ hàm, hết nơi dùng thì xoá cùng khoá chữ.

Ở `Hoc.tsx` (`Phien`) và `hoc/PhienLuyen.tsx`: khi đang ở màn tổng kết (`finished && !reviewing`, hoặc điều kiện tương ứng) **không vẽ `Header` và dòng trạng thái** (nút đóng đã ở trên ảnh); truyền `onExit` cho `Summary`. `Header`: nút thoát đổi `rounded-pill` thành `rounded-md`, bỏ nhánh `laGiaoDienL()` trong hàm này.

### 2.2 `lib/bia.ts`

Thêm `biaTheoChuDe(slug: string | null): Bia | null`: lấy `kNN` từ `/^lw-(k\d\d)[a-z]?-/` (chủ đề nhỏ `lw-k01b-woher-kommst-du` và chủ đề vừa `lw-k01-hallo` đều ra `k01`). `biaChuDeVua` gọi lại hàm này. Thêm `biaChuong(ma: string)`: mã chương của Lộ trình (`K01`) ra `bia('k01')`. Test: hai dạng slug, `bo-12`, `null`, chương chưa có ảnh, `biaChuong('K01')`, `biaChuong('K13')`.

### 2.3 Tổng kết của `ChayBai` (`screens/luyenTap/ChayBai.tsx`)

Trong nhánh hết câu: `MungXong` (`bia('xong')`; `tua` = câu `h1` cũ; `phu` = `ghiChu`; `kieu="lon"` khi `sai.length === 0 && tinh.length > 0`; nút đóng là link tới `ve`, tên `lamBai.thoat`), rồi `OSoLieu` (câu đúng, câu cần ôn, câu đã làm; `tinh.length === 0` thì không vẽ), rồi `DongXu`, `DanhSachSai`, các nút như cũ. Khi hết câu không vẽ `header` (nút X và thanh tiến độ) của `ChayBai`. Không gọi thêm API ở đây.

### 2.4 Test của mục 2

- Vitest: sửa các test của `Summary` (`Hoc.test.tsx`, `PhienLuyen*.test.tsx`, `Tuan6.test.tsx`…: `grep -rn "Xong phiên\|Lên chặng mới\|lên mức\|Quên [0-9]" resources/js/app --include=*.test.tsx`): ba ô số liệu qua chữ `sr-only`; thẻ tiến độ chủ đề có `aria-label` đúng khi API trả (`tu`, `den`); không vẽ khi là bộ thẻ, khi chưa gửi xong, khi API lỗi; `TuanHoc` theo `/hom-nay`, có dòng huy hiệu mới; xong cả chủ đề: `h1` "Xong chủ đề!", nút "Chủ đề kế" đúng slug, không có chủ đề kế thì không có nút; khối gập đóng, mở ra có danh sách lên chặng và dòng đếm mức; không còn `Header` (không có `progressbar`) ở màn tổng kết, nút Đóng gọi thoát. `ChayBai` (`LuyenTap.test.tsx`, `G3.test.tsx`…): `h1` cũ nằm trong `MungXong`; đúng hết thì 64 mẩu giấy; ba ô; nút Đóng tới `ve`.
- e2e: `grep -rn "Xong phiên\|câu đúng\|Đúng hết\|Lên chặng\|progressbar" tests/e2e` rồi sửa (màn tổng kết không còn thanh tiến độ; danh sách lên chặng nằm trong khối gập). `giao-dien-l.spec.ts`: thêm `kiemMan` cho màn Xong phiên (sáng, tối, 320px) và màn tổng kết bài tập; trước khi kiểm chờ lớp giấy biến mất hoặc bật giảm chuyển động (`localStorage` cài đặt `reducedMotion`) để ảnh chụp ổn định; một test không giảm chuyển động kiểm có mẩu giấy rồi hết.

### 2.5 Tham số nhúng cho `ChayBai` (yêu cầu 20/12 của phiên kia)

Thêm prop tuỳ chọn `nhung?: { onXong: (kq: { dung: number; tong: number; sai: number }) => void }` cho `ChayBai`: có thì không vẽ `header`, và khi hết câu không vẽ màn tổng kết mà gọi `onXong` một lần (sau khi đã gửi kết quả như thường lệ). Không có thì chạy như mục 2.3. Test: có `nhung` thì không có nút thoát, hết câu gọi `onXong` đúng số. Ghi vào mục "Yêu cầu" của `docs/phoi-hop.md` rằng tham số đã có và file đã nhả.

### 2.6 Màn "Xong bài" của Lộ trình

Không sửa `screens/khoaHoc/**`. Ghi một dòng vào mục "Yêu cầu": phiên Nội dung và luyện tập đặt `<MungXong bia={biaChuong(chuong) ?? bia('xong')} …/>` và `OSoLieu` vào đầu `XongBai` (thay lưới `dl` hiện có), kèm tên file và props.

## 3. Sửa các chỗ còn rối sau đợt 11

1. **Ảnh ô** (`components/OAnh.tsx`, `lib/bia.ts`, `public/anh/bia/bia.json`): thêm trường `mau` (màu trung bình của ảnh, dạng `#rrggbb`) cho từng ảnh: viết `tools/anh-ngay/mau_bia.py` (Pillow: thu ảnh `-600.jpg` về 1×1, ghi `mau` vào `bia.json`), chạy một lần, chép `mau` vào `CAC_BIA` (test so `bia.json` thêm trường này). `OAnh`, `BannerTrang`, `MungXong`: nền khung là `mau` (style) thay `bg-sunken` khi có ảnh; ảnh mờ dần vào khi tải xong (`opacity-0` → `opacity-100`, 200ms, bằng `onLoad`; ảnh đã có sẵn trong bộ nhớ đệm, `complete` đúng lúc gắn, thì hiện ngay; giảm chuyển động thì không mờ dần). `OAnh` thêm prop `uuTien`: `loading="eager"` và `fetchPriority="high"`; Luyện tập đặt cho mọi ô ảnh, Chủ đề đặt cho 6 ô đầu của lưới.
2. **Tab nhóm ở Chủ đề** (`CayChuDe.tsx`): tên tab là phần trước ` · ` (`tachTen`), phần sau thành `title`. Hàng tab (`LOP_HANG_TAB`): ẩn thanh cuộn (`[scrollbar-width:none]` và `::-webkit-scrollbar` ẩn), vẫn cuộn ngang được; tab đang chọn tự cuộn vào tầm nhìn khi trang mở (`scrollIntoView({ inline: 'nearest', block: 'nearest' })`).
3. **Ngữ pháp** (`luyenTap/NguPhap.tsx`): ba nút đầu trang thành một hàng ba ô nhỏ kiểu "Luyện nhanh" của trang Luyện tập (ô `rounded-md bg-sunken`, biểu tượng trên, tên dưới; `grid-cols-3`, tối đa 150px mỗi ô từ `md`): Bảng động từ (`Table2`), Số nhiều (`Tally5`), Bài tập (`PencilLine`, tới `/bai-tap/bo`). Dòng chương trong danh sách: tên là phần trước dấu ` · ` cuối (bỏ bản dịch; bản dịch thành `title`), mã chương (`K02`) thành nhãn nhỏ `text-label text-ink-2` đứng trước; bên phải thay chữ "3 bài · Đã đọc 0/3" bằng thanh nhỏ 44×5px (`role="img"`, tên cho trình đọc là chữ cũ; đọc hết thì dấu tích). Tách hàm thanh nhỏ `ThanhTienDoNho` từ `CayChuDe.tsx` ra `components/ThanhTienDoNho.tsx` để dùng chung (props `x`, `n`, `nhan`).
4. **Nghe** (`nghe/Nghe.tsx`): hàng nút "Lời thoại", "Hiểu" dưới mỗi bài bỏ; thay bằng nút biểu tượng 44px ở cuối dòng (cùng hàng với tên): Lời thoại (`FileText`), Hiểu (`CircleHelp`), `aria-label` như cũ, `title` là tên nút. `DongThuVien` thêm prop `sau?: ReactNode` (vẽ sau kết quả, ngoài link) để đặt hai nút. Tên bài: mã đầu tên dạng `K01A · ` thành nhãn nhỏ đứng trước như mục 3 (chỉ khi tên khớp `/^K\d\d[A-Z]? · /`).
5. **Bảng động từ** (`luyenTap/DongTu.tsx`, yêu cầu 20/12): ở dòng mở rộng của một động từ, khi API có: câu ví dụ (`example.de` đậm, `lang="de"`; `example.en` dưới, `text-ink-2`), ghi chú (`note`), và danh sách mẫu (`patterns`: `pattern` đậm, `meaning`, `example`). Không có thì như cũ. Thêm kiểu vào `lib` tương ứng. Test: có và không có ba trường.

Test của mục 3: Vitest cho từng điểm (ảnh có nền `mau`, `uuTien`; tab tên ngắn có `title`; ba ô ở Ngữ pháp và dòng chương; nút biểu tượng ở Nghe; dòng mở rộng của động từ). e2e: sửa spec tìm chữ cũ (`grep -rn "Lời thoại\|Làm bài tập\|Đã đọc\|Wortschatz nach" tests/e2e`); `giao-dien-l.spec.ts` giữ kiểm 320px cho Ngữ pháp, Nghe, Chủ đề.

## 4. Thứ tự làm

- [x] Đầu lượt: `git fetch`, rebase theo `main`, ghi `docs/phoi-hop.md` (giữ: `screens/hoc/chung.tsx`, `Hoc.tsx`, `hoc/PhienLuyen.tsx`, `luyenTap/ChayBai.tsx`, `NguPhap.tsx`, `DongTu.tsx`, `nghe/Nghe.tsx`, `components/OAnh.tsx`, `CayChuDe.tsx`, `ThuVienL.tsx`, `MungXong.tsx` (mới), `ThanhTienDoNho.tsx` (mới), `lib/bia.ts`, `lib/demLen.ts` (mới), `resources/css/app.css`, `public/anh/bia/**`), đẩy (`[skip ci]`).
- [x] Bước 1 (mục 1 và 2.1 đến 2.4): đẩy nhánh, CI xanh, lên `main`, chờ deploy. Đây là phần người dùng nhấn mạnh.
- [x] Bước 2 (mục 2.5, 2.6 và mục 3): đẩy nhánh, CI xanh, lên `main`.
- [x] Tài liệu: file này (mục 5), `docs/viec-giao-dien-l.md` (dòng đợt 12), `docs/phoi-hop.md` (nhả file, trả lời hai yêu cầu 20/12), `docs/huong-dan-lam-viec.md` (đoạn "Có thêm từ đợt 12": `MungXong`, `OSoLieu`, `TheTienDoXong`, `TuanHoc`, `useDemLen`, các lớp `lb-*` mới và quy tắc giảm chuyển động; màn tổng kết không có `Header`; `ChayBai` có `nhung`; `mau` của ảnh bìa, `uuTien`), `DESIGN.md` (gạch đầu dòng: lúc xong việc có một lượt ăn mừng ngắn dưới 2,5 giây, chạy một lần, không chặn nút; giấy rơi chỉ trong khung ảnh; số đếm lên, thanh dài ra; giảm chuyển động thì chỉ mờ dần; không âm thanh).
- [ ] Báo người dùng (tiếng Việt, ngắn): đã lên `main`; nhờ học một phiên ngắn và làm một bộ bài tập trên điện thoại để xem hiệu ứng, cả nền tối; nhắc những gì đổi chỗ (danh sách lên chặng nằm trong khối gập, nút Lời thoại thành biểu tượng); nhắc màn Xong bài của Lộ trình do phiên kia làm.

## 5. Ghi chú khi làm

- Bẫy đã gặp: tên cho trình đọc khác chữ nhìn thấy bị axe báo `label-content-name-mismatch` (dùng chữ `sr-only` nối sau chữ nhìn thấy); `tests/js/chuVietThang.test.ts` không cho chữ tiếng Việt viết thẳng trong mã (đưa vào `i18n`); `git add <file>` rồi `commit` vẫn kèm file đã `git rm`; e2e kiểm axe khi hiệu ứng còn chạy thì màu chưa ổn định (chờ hiệu ứng xong hoặc bật giảm chuyển động).
- Số đếm đang chạy không được là nội dung trình đọc màn hình đọc (đã có chữ `sr-only`); không đặt `aria-live` lên số.
- 21/12 (Opus, làm): bước 1 (`63b422c2`, sửa e2e `adf5e05`, lên `main` 21/12): `MungXong`, `OSoLieu`, `TheTienDoXong`, `TuanHoc` ở `components/MungXong.tsx`; `useDemLen` ở `lib/demLen.ts`; lớp `lb-bat`, `lb-ve`, `lb-len`, `lb-day`, `lb-roi`, `lb-anh` ở `app.css` (giảm chuyển động: mờ dần 200ms, nét vẽ ngay, thanh ở giá trị cuối, không giấy). `Summary` (`screens/hoc/chung.tsx`) thay lời tổng kết bằng ba ô số (chữ `sr-only`), danh sách lên chặng và dòng đếm mức vào khối gập `[data-len-chang]`; `Hoc.tsx`, `PhienLuyen.tsx` ẩn `Header` ở màn tổng kết. `ChayBai`: tổng kết có ảnh `xong` (đúng hết: 64 mẩu giấy), prop `nhung={{ onXong }}` (không thanh trên, không nút thoát, gọi `onXong({dung, tong, sai})` một lần sau khi gửi xong, không màn tổng kết).
- Bẫy mới: e2e trên tài khoản dùng chung không đặt `reducedMotion` qua `localStorage` (cài đặt đồng bộ lên máy chủ, làm hỏng test khác); dùng `page.emulateMedia({ reducedMotion })`. Test giấy màu đọc `/toi` với `reduced_motion: false` để không phụ thuộc thứ tự test.
- Bước 2: `mau` của ảnh bìa (`tools/anh-ngay/mau_bia.py`, nền khung qua `nenBia`), ảnh mờ dần khi tải xong, `uuTien` (Luyện tập mọi ô, Chủ đề 6 ô đầu); tab nhóm tên ngắn có `title`, hàng tab ẩn thanh cuộn, tab đang chọn cuộn vào tầm nhìn; Ngữ pháp ba ô nhỏ, dòng chương có nhãn mã và `ThanhTienDoNho` (`components/ThanhTienDoNho.tsx`, `hetThiDau`); Nghe nút biểu tượng qua `DongThuVien` `sau`, nhãn mã qua `ma`; Động từ hiện `example`, `note`, `patterns` (dòng chỉ có phần thêm vẫn mở được). Lối "Tra cứu" ở Ngữ pháp giữ lại thành link chữ dưới ba ô.
