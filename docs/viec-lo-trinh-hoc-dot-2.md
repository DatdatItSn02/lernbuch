# Lộ trình học đợt 2: trình học từng bước ✅

Viết 19/12/2026 cho Opus. Lộ trình: `docs/lo-trinh-hoc.md`. Nhánh `work/lo-trinh-hoc` (đợt 1 và 1c đã xong trên nhánh, CI xanh ở `a584f011`, chưa lên `main`).

Sau đợt này: bấm "Học tiếp" là vào **trình học** của một bài (`/khoa-hoc/K01/S02/hoc`), chiếm cả màn hình như lúc làm bài tập: mỗi bước một màn (mục tiêu, từ vựng lật thẻ, hội thoại dạng bong bóng, ngữ pháp chia trang, bài tập), thanh tiến độ ở trên, nút "Tiếp" ở dưới tự đánh dấu bước đã xong, cuối bài có màn "Xong bài" dẫn sang bài kế. Người dùng đã xem và chốt bản mẫu (màn 4 đến 7). **Không đổi máy chủ, không migration.**

**Cuối đợt không đưa lên `main`**: đẩy nhánh, CI xanh, báo người dùng và hỏi.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và file ở cột "Đọc". Không mở artifact mẫu, không đọc lại file việc đợt 1, 1c.
2. File phiên Giao diện L đang giữ, **không sửa, chỉ import**: `screens/luyenTap/chung.tsx` (`NutLink`, `LOP_NUT_CHINH`, `LOP_NUT_PHU`, `duongVe`), `ChayBai.tsx`, `LamBai.tsx`, `components/ThuVienL.tsx`, `HomNay*.tsx`, `components/HomNayChung.tsx`. Đầu lượt đọc lại `docs/phoi-hop.md` trên `origin/main`.
3. File dùng chung: `App.tsx` chỉ thêm **một dòng route** (mục 2); `i18n/vi.ts`, `en.ts` thêm một nhóm mới `hocBai` ở cuối; không chạy prettier cả file cũ (file mới thì chạy).
4. Chỉ dùng token và thành phần sẵn có: `VanBanMd`, `ChuMd` (`components/VanBanMd.tsx`), `AudioButton` (`components/AudioButton.tsx`: `text`, `iconOnly`, `label`), `DocLoiThoai` (`components/nghe/DocLoiThoai.tsx`: `lines`, `label`), `ThanhDoan` (`screens/khoaHoc/DuongDi.tsx`), `gomBuoc`, `danhDauKhoi`, `duongLamBo`, `maCuoi`, `CAU_MOT_LUOT` (`lib/khoaHoc.ts`), lớp màu `text-der`, `text-die`, `text-das`, `bg-tim`, `bg-nhan`, `bg-line`, `bg-sheet`, `bg-sunken`, `bg-tim-tint`, `border-line`, `border-ink`, `shadow-sheet`. Không màu mới, không `text-pen` cho chữ.
5. Trước khi đẩy: `npx tsc --noEmit`, `npx eslint`, `npx vitest run --maxWorkers=1` cho file đụng tới, rồi cả bộ một lần. CI: `python3 tools/ci/xem_ci.py --cho` (job web khoảng 25 phút: đẩy một lần khi đã xanh ở máy).
6. Test giọng đọc dùng `resources/js/test/fakeSpeech.ts`; e2e không bấm phát (Chromium headless không có giọng).

### Bảng việc

| # | Việc | Sửa | Đọc | Test |
| --- | --- | --- | --- | --- |
| 0 | Rebase theo `main`, đọc `docs/phoi-hop.md`, sửa dòng của mình | `docs/phoi-hop.md` | | |
| 1 | Hàm thuần: bước, tách bảng từ, hội thoại, trang ngữ pháp | `resources/js/app/lib/hocBai.ts` (mới) | mục 1, 3 | `lib/hocBai.test.ts` (mới) |
| 2 | Khung trình học và route | `screens/khoaHoc/hocBai/HocBai.tsx` (mới), `App.tsx` (một dòng cạnh dòng 103), `i18n` | mục 2, 4; `screens/khoaHoc/PhanKhoaHoc.tsx` (cách tải, `gui`, khối `Khoi`) | `screens/khoaHoc/hocBai/HocBai.test.tsx` (mới) |
| 3 | Bước từ vựng | `hocBai/BuocTuVung.tsx` (mới) | mục 5.1 | cùng file test |
| 4 | Bước hội thoại | `hocBai/BuocHoiThoai.tsx` (mới) | mục 5.2 | cùng file test |
| 5 | Bước nội dung chung, ngữ pháp chia trang, bài tập | `hocBai/BuocNoiDung.tsx` (mới) | mục 5.3, 5.4 | cùng file test |
| 6 | Màn "Xong bài" | `hocBai/XongBai.tsx` (mới) | mục 6 | cùng file test |
| 7 | Lối vào | `screens/khoaHoc/KhoaHoc.tsx`, `ChuongKhoaHoc.tsx`, `PhanKhoaHoc.tsx` | mục 7 | sửa ca trong `KhoaHoc.test.tsx` đang trông link cũ |
| 8 | Test trình duyệt | `tests/e2e/hoc-bai.spec.ts` (mới); spec cũ chỉ sửa chỗ vỡ | mục 8 | CI web |
| 9 | Tài liệu, đẩy, CI xanh, báo người dùng | mục 9 | | |

**Không làm đợt này:** bài tập làm ngay trong trình học (đợt này chuyển sang trình làm bài sẵn có rồi quay về, xem quyết định 4); số câu đúng, câu sai và "làm lại câu sai" ở màn Xong bài (đợt 3); đưa từ của bài vào hàng ôn thẻ (đợt 3; "Chưa nhớ", "Nhớ rồi" ở đợt này chỉ là trạng thái trên màn); Selbsttest có điểm đạt (đợt 3); link ở Hôm nay (file phiên kia; nó vẫn mở trang cả bài, trang đó có nút sang trình học); đợt 1b.

## 1. Quyết định

1. **Bước** = một khối của phần (`PhanChiTiet.data.blocks`), theo thứ tự. Phần có `intro` khác rỗng thì có thêm **bước mở đầu** đứng trước (không gắn khối). Phần không khối, không intro: vào thẳng màn Xong bài.
2. **Nhóm bước** = các khối liền nhau cùng `kind` (như `gomBuoc`): thanh tiến độ và chữ "Bước x" đếm theo nhóm để khớp trang chương ("Học tiếp: bước 2 · Từ vựng"); nhóm nhiều khối ghi thêm "· i trên m". Bước mở đầu không tính là nhóm (hiện "Mở đầu").
3. Vị trí nằm ở địa chỉ: `?b=<n>` (n từ 1, đếm theo **bước**), `?b=xong` là màn Xong bài. Không có hoặc sai: bước đầu tiên có khối chưa xong; mọi khối đã xong thì bước 1. Chuyển bước bằng `navigate` thường (nút Back của trình duyệt lùi một bước).
4. **Bài tập** (khối có `set`): bước hiện thẻ giới thiệu và nút "Làm bài" dẫn tới `duongLamBo(slug, items, ve)` với `ve` = địa chỉ của **chính bước đó**; làm xong, máy chủ tự đánh dấu khối (luật sẵn có), quay về thì bước hiện "Đã làm xong" và nút "Tiếp". Không nhúng `ChayBai` (file phiên kia giữ; trình đó cũng là một câu một màn).
5. **Đánh dấu**: bấm "Tiếp" ở bước có khối **không có `set`** thì `danhDauKhoi(chuong, phan, true, maCuoi(khoi.code))` rồi mới sang bước kế; khối đã xong thì không gọi lại. Khối có `set` chưa làm: "Bỏ qua" sang bước kế, không đánh dấu (khoá mềm). Gọi lỗi: `role="alert"` (`khoaHoc.khongLuuDuoc`), ở lại bước.
6. Trang cả bài cũ (`/khoa-hoc/K01/S01`) giữ nguyên, thành lối "xem cả bài".

## 2. Route

`App.tsx`, trong `AppRoutes`, cạnh dòng `bai-tap/lam` (ngoài `ShellLayout`, không có thanh điều hướng): `<Route path="khoa-hoc/:chuong/:phan/hoc" element={<HocBai />} />`. `HocBai` kiểm mã như `PhanKhoaHoc` (`MA_CHUONG`, `/^S\d{2}$/`), sai thì `KhongThay`; bên trong đặt `key={chuong/phan}`. Tải `useApi<PhanChiTiet>('/khoa-hoc/{chuong}/{phan}')`; 404 → `KhongThay`; 403 `can_goi` → màn khoá như `PhanKhoaHoc`/`ChuongKhoaHoc` đang làm (xem file đó xử lý lỗi thế nào và làm giống).

## 3. `lib/hocBai.ts` (hàm thuần)

- `type Buoc = { loai: 'mo-dau' | 'khoi'; khoi?: KhoiKhoaHoc; nhom: number; soNhom: number; trongNhom: [number, number]; kind: string }` và `cacBuoc(p: PhanChiTiet['data']): Buoc[]` theo quyết định 1, 2 (`nhom` từ 1; bước mở đầu `nhom` 0).
- `buocMacDinh(buoc: Buoc[], done: Set<string>): number` và `docBuoc(b: string | null, soBuoc: number): number | 'xong' | null` (quyết định 3).
- `tachBang(body: string): { dau: string[]; dong: string[][]; truoc: string; sau: string } | null`: bảng markdown **đầu tiên** của `body` (các dòng liền nhau bắt đầu bằng `|`; dòng 2 là dòng gạch `|---|`; ô cắt khoảng trắng; bỏ ô rỗng ở hai mép do `|` đầu và cuối), kèm phần chữ trước và sau bảng. Không có bảng: null.
- `tachTuVung(body)`: `tachBang` có `dau[0]` bắt đầu bằng "Deutsch" → `{ tu: { de: string; nghia: string; ghiChu: string }[]; truoc; sau }`; không thì null. Bỏ dòng có `de` rỗng.
- `tachHoiThoai(body)`: `dau[0]` là "Wer" → `{ canh: string; luot: { ai: string; de: string; dich: string }[]; sau }` (`canh` = `truoc`); không thì null.
- `tachTrang(body: string): string[]`: cắt `body` thành trang tại các dòng khớp `/^\*\*\d+\.\s/`; phần trước mốc đầu gộp vào trang 1; dưới hai mốc thì một trang.
- `maoTu(de: string): { mao: 'der' | 'die' | 'das' | null; con: string }` (mạo từ đứng đầu, sau đó là khoảng trắng).
- `chuDoc(de: string): string`: chữ để đọc thành tiếng: bỏ phần số nhiều sau dấu phẩy cuối (`der Name, -n` → `der Name`; `die Stadt, ¨-e` → `die Stadt`), bỏ `(…)` và dấu `*`.

Ô của bảng có thể chứa markdown trong dòng (`*nghiêng*`, `**đậm**`): khi hiện dùng `ChuMd`.

## 4. Khung `HocBai.tsx`

Bố cục một cột cao hết màn (`min-h-dvh flex flex-col bg-paper`), nội dung rộng tối đa `max-w-xl mx-auto w-full`, lề `px-5`:

1. **Thanh trên**: link ✕ (`aria-label` `hocBai.thoat`, 44 px) về `/khoa-hoc/{chuong}`; `ThanhDoan` mỗi **nhóm** một đoạn (đã xong `bg-tim`, đang ở `bg-nhan`, chưa `bg-line`; `aria-label` `hocBai.buocThu`); chữ `x/n` (nhóm). Ở màn Xong bài mọi đoạn `bg-tim`.
2. **Dòng ngữ cảnh**: `{lesson_code hoặc mã phần} · {hocBai.buoc x} · {tên nhóm}` + `· i trên m` khi nhóm có nhiều khối; bước mở đầu: `hocBai.moDau`. Bên phải link nhỏ `hocBai.xemCaBai` tới `/khoa-hoc/{chuong}/{phan}`. Tên nhóm lấy từ `khoaHoc.buoc.<kind>` (hàm `tenBuoc` đang nằm trong `ChuongKhoaHoc.tsx`: chuyển sang `lib/hocBai.ts` hoặc xuất ra dùng chung, đừng chép hai bản).
3. **Thân** (`flex-1`, cuộn): `<h1 tabIndex={-1}>` của bước (đổi bước thì đưa focus vào đây), rồi thành phần bước (mục 5).
4. **Thanh dưới** (dính đáy, `bg-sheet border-t border-line`, lề an toàn `pb-[max(1rem,env(safe-area-inset-bottom))]`): nút lùi (biểu tượng, `aria-label` `hocBai.buocTruoc`; ở bước 1 thì không có) và nút chính:
   - bước thường: `hocBai.tiep` kèm tên bước kế ("Tiếp: Hội thoại"); bước cuối: `hocBai.xongBaiNut`;
   - bước ngữ pháp nhiều trang: chưa tới trang cuối thì nút chính sang trang kế (`hocBai.trangKe`), nút lùi về trang trước; có chỉ số `hocBai.trang` ("Trang 2 trên 4");
   - bước bài tập chưa làm: nút chính là link "Làm bài (n câu)" (`khoaHoc.lamBai`), thêm nút phụ `hocBai.boQua`; bộ hơn `CAU_MOT_LUOT` câu: thêm link `khoaHoc.cauTu` như trang cũ;
   - bước bài tập đã làm: dòng `hocBai.daLam`, nút chính "Tiếp…", link phụ `hocBai.lamLai`.
   Đang gửi thì các nút `disabled`.

Trạng thái "đã xong" giữ trong state (khởi từ `meta.done`, cập nhật bằng kết quả `danhDauKhoi`), như `PhanKhoaHoc`.

## 5. Các bước

### 5.1 Từ vựng (`kind === 'vocab'` và `tachTuVung` khác null), `BuocTuVung.tsx`

- Tiêu đề `hocBai.tuVung` ("Từ vựng của bài"). Hàng đếm: `hocBai.theThu` ("Thẻ i trên n") và `hocBai.daNho` ("Đã nhớ k").
- **Thẻ** là một `<button aria-pressed={đã lật}>` (`aria-label` `hocBai.latThe`), bo `rounded-lg`, viền, `shadow-sheet`, cao tối thiểu 240 px: mặt trước chữ Đức cỡ `text-study-word` (`lang="de"`, mạo từ tô màu bằng `maoTu`), dưới là `hocBai.chamDeXem`; đã lật thì thêm vạch ngắn, nghĩa (đậm) và ghi chú (`ChuMd`).
- Dưới thẻ: `AudioButton text={chuDoc(de)}`.
- Đã lật: hai nút phụ `hocBai.chuaNho` (đưa thẻ về cuối hàng) và `hocBai.nhoRoi` (tăng "Đã nhớ"); cả hai sang thẻ kế và úp lại. Hết hàng: câu `hocBai.hetThe` ("Đã xem hết {n} từ.") và nút phụ `hocBai.xemLai` (làm lại từ đầu).
- `<details>` `hocBai.xemBang` ("Xem cả bảng từ") chứa `VanBanMd` của `body`. Có `khoi.topic` thì link `khoaHoc.hocTuCuaBai` tới `/chu-de/{slug}`.
- Không ghi gì về máy chủ; nút "Tiếp" của khung luôn bấm được.
- `tachTuVung` null: dùng bước nội dung chung.

### 5.2 Hội thoại (`kind === 'dialog'` và `tachHoiThoai` khác null), `BuocHoiThoai.tsx`

- Tiêu đề `hocBai.hoiThoai`; `canh` in nghiêng (`ChuMd`).
- Hàng công cụ: có `clip.audio_url` thì `<audio controls>` như trang cũ; không thì `DocLoiThoai lines={clip.lines ?? luot đổi sang {speaker, text}} label={hocBai.ngheCa}`; ô đánh dấu thật `hocBai.hienDich` ("Hiện bản dịch", mặc định bật, chỉ là state).
- Mỗi lượt lời một **bong bóng**: người nói thứ nhất bên trái (`bg-sheet`), người thứ hai bên phải (`bg-tim-tint`), người thứ ba trở đi bên trái; vòng tròn chữ cái đầu tên (`aria-hidden`); tên người nói (nhỏ, đậm), câu Đức (`lang="de"`, `ChuMd`), bản dịch (`lang="en"`, nghiêng, ẩn khi tắt ô), `AudioButton text={chuDoc(de)} iconOnly`.
- Có `clip`: link `khoaHoc.chepChinhTa` tới `/nghe/{clip.id}`. `sau` khác rỗng: `VanBanMd`.

### 5.3 Nội dung chung, `BuocNoiDung.tsx`

Dùng cho mọi khối còn lại và bước mở đầu. Tiêu đề: `title_de` (`lang="de"`) kèm `title_en` nhỏ (bước mở đầu: tên phần). Thân theo đúng luật của `Khoi` trong `PhanKhoaHoc.tsx`: `clip` (audio hoặc `DocLoiThoai`, link chép chính tả), `body` (khối `hidden` nằm trong `<details>` `khoaHoc.loiThoai`), link `lesson` (`khoaHoc.moBaiNguPhap`), link `topic`. **Ngữ pháp** (`kind === 'grammar'`): `tachTrang(body)`, hiện một trang mỗi lần (state trang, về 0 khi đổi bước), khung điều khiển như mục 4.

### 5.4 Bài tập (khối có `set`)

Thân: `body` nếu có (đề bài, bài đọc đi kèm), rồi thẻ `rounded-lg border bg-sheet p-4`: tên khối, `hocBai.soCau` ("{n} câu"), trạng thái `hocBai.daLam` hoặc `hocBai.chuaLam`. Nút nằm ở thanh dưới (mục 4). `ve` = `/khoa-hoc/{chuong}/{phan}/hoc?b={n}` (`duongVe` nhận đường có `?`).

## 6. Màn "Xong bài" (`?b=xong`), `XongBai.tsx`

- `<h1 tabIndex={-1}>` `hocBai.xongBai` ("Xong bài"), dòng trên là tên bài (`lang="de"`).
- Ba ô số (chỉ ô có số): `x/n` bước đã xong (khối đã đánh dấu trên tổng khối), số từ của bài (tổng `tachTuVung` của các khối `vocab`), số bộ bài tập đã làm trên tổng (khối có `set`).
- Còn khối chưa xong: đoạn `hocBai.conBuoc` ("Còn {k} bước chưa xong.") kèm link `hocBai.veBuoc` tới bước đầu tiên chưa xong.
- Nút: có `p.next` thì `NutLink chinh` `hocBai.baiKe` ("Bài kế: {tên}") tới `/khoa-hoc/{chuong}/{next.section}/hoc`, và `NutLink` `hocBai.veChuong` tới `/khoa-hoc/{chuong}`; không có `next` thì "Về trang chương" là nút chính (trang chương có ô "Sau chương này").
- Không gọi API ở màn này.

## 7. Lối vào (bước 7)

- `KhoaHoc.tsx`: nút "Học tiếp" của thẻ "Bạn đang ở đây" trỏ `/khoa-hoc/{chapter}/{section}/hoc`.
- `ChuongKhoaHoc.tsx`: nút của thẻ bài đang học và **mọi dòng bài** trỏ `…/hoc`.
- `PhanKhoaHoc.tsx`: thêm ngay dưới đầu trang `NutLink chinh` `hocBai.hocTungBuoc` ("Học từng bước") tới `…/hoc`. Không đổi gì khác.
- Sửa các ca trong `KhoaHoc.test.tsx` đang trông `href` cũ của ba chỗ trên.

## 8. i18n nhóm `hocBai` và test

Chữ (vi / en; đặt nhóm `hocBai` ở cuối hai file): `thoat` "Thoát bài, về trang chương" / "Leave the lesson"; `buocThu` "Bước {x} trên {n}" / "Step {x} of {n}"; `buoc` "Bước {x}" / "Step {x}"; `moDau` "Mở đầu" / "Introduction"; `trongNhom` "{i} trên {m}" / "{i} of {m}"; `xemCaBai` "Xem cả bài" / "See the whole lesson"; `buocTruoc` "Bước trước" / "Previous step"; `tiep` "Tiếp: {ten}" / "Next: {ten}"; `xongBaiNut` "Xong bài" / "Finish lesson"; `trangKe` "Trang kế" / "Next page"; `trang` "Trang {x} trên {n}" / "Page {x} of {n}"; `boQua` "Bỏ qua" / "Skip"; `daLam` "Đã làm xong" / "Done"; `chuaLam` "Chưa làm" / "Not done yet"; `lamLai` "Làm lại" / "Do it again"; `soCau` "{n} câu" / "{n} questions"; `tuVung` "Từ vựng của bài" / "Words of this lesson"; `theThu` "Thẻ {i} trên {n}" / "Card {i} of {n}"; `daNho` "Đã nhớ {k}" / "Known: {k}"; `latThe` "Lật thẻ" / "Flip the card"; `chamDeXem` "Chạm để xem nghĩa" / "Tap to see the meaning"; `chuaNho` "Chưa nhớ" / "Not yet"; `nhoRoi` "Nhớ rồi" / "Got it"; `hetThe` "Đã xem hết {n} từ." / "You have seen all {n} words."; `xemLai` "Xem lại từ đầu" / "Start over"; `xemBang` "Xem cả bảng từ" / "See the word list"; `hoiThoai` "Hội thoại" / "Dialogue"; `ngheCa` "Nghe cả hội thoại" / "Listen to the dialogue"; `hienDich` "Hiện bản dịch" / "Show translation"; `xongBai` "Xong bài" / "Lesson done"; `oBuoc` "bước" / "steps"; `oTu` "từ mới" / "new words"; `oBo` "bộ bài tập" / "exercise sets"; `conBuoc` "Còn {k} bước chưa xong." / "{k} steps are not done yet."; `veBuoc` "Về bước chưa xong" / "Go to the first one"; `baiKe` "Bài kế: {ten}" / "Next lesson: {ten}"; `veChuong` "Về trang chương" / "Back to the chapter"; `hocTungBuoc` "Học từng bước" / "Learn step by step".

- `lib/hocBai.test.ts`: `tachBang` (bảng thường, ô có `*`, dòng gạch có `:`, chữ trước và sau, không có bảng, hai bảng chỉ lấy bảng đầu); `tachTuVung` (đầu "Deutsch", đầu khác → null, bỏ dòng rỗng); `tachHoiThoai` (có cảnh, đầu khác → null); `tachTrang` (0, 1, 3 mốc; chữ trước mốc đầu); `maoTu`, `chuDoc` (`, -n`, `, ¨-e`, `(Sg.)`, không dấu phẩy); `cacBuoc` (có và không có intro, gộp nhóm, `trongNhom`); `buocMacDinh`, `docBuoc` (thiếu, sai, quá số bước, `xong`).
- `HocBai.test.tsx` (dữ liệu giả tự viết, có khối `goals`, `vocab` có bảng, `dialog` có bảng và `clip.lines`, `grammar` ba mốc, hai khối `exercises` có `set`, một khối `script` `hidden`): mở không có `?b` vào bước chưa xong đầu tiên; thanh trên đúng số nhóm và nhãn; dòng ngữ cảnh có "· 1 trên 2" ở bài tập; "Tiếp" gửi PUT đúng `block` rồi sang bước kế, khối đã xong không gửi; PUT lỗi: `alert`, ở lại; nút lùi; từ vựng: lật, "Chưa nhớ" đưa về cuối, "Nhớ rồi" tăng đếm, hết thẻ, xem lại, mạo từ có lớp màu, bảng trong `details`; khối `vocab` không có bảng thì hiện markdown; hội thoại: bong bóng đúng thứ tự và bên, tắt bản dịch, có nút nghe cả hội thoại (fakeSpeech), link chép chính tả; ngữ pháp: ba trang, nút "Trang kế", lùi trang, trang cuối mới có "Tiếp"; bài tập chưa làm: link "Làm bài" có `ve` đúng (`…/hoc?b=n` đã mã hoá), "Bỏ qua" sang bước kế không PUT; bộ 73 câu có hai link; bài tập đã làm: "Đã làm xong" và "Tiếp"; khối `hidden` trong `details`; màn Xong bài: ba ô số, link bài kế tới `…/hoc`, cảnh báo còn bước chưa xong, phần cuối chương thì "Về trang chương" là nút chính; phần chỉ có intro; phần rỗng vào thẳng Xong bài; `?b` sai; 404 và 403; đổi bước thì focus vào `h1`.
- e2e `tests/e2e/hoc-bai.spec.ts` (tài khoản thử kế tiếp trong `NguoiHocThuSeeder`, xoá tiến độ mỗi lần chạy như tài khoản 45; cập nhật số đếm ở `NguoiHocThuSeederTest`): từ Lộ trình bấm "Học tiếp" → vào `…/hoc`; đi qua mục tiêu, từ vựng (lật một thẻ, "Nhớ rồi"), hội thoại (tắt bản dịch), ngữ pháp, tới một bước bài tập: bấm "Làm bài", làm xong bộ (theo cách `khoa-hoc.spec.ts` đang làm một bộ 1 câu; mẫu không có bộ ngắn ở bài này thì "Bỏ qua" và kiểm bước bài tập ở `K01/S03`), quay về thấy "Đã làm xong"; tới "Xong bài", bấm bài kế. Axe hai nền và không tràn ngang (kể cả 360 px) ở bước từ vựng, hội thoại và màn Xong bài; không lỗi console. `lo-trinh-hoc.spec.ts`, `khoa-hoc.spec.ts`: sửa chỗ vỡ vì "Học tiếp" giờ vào `…/hoc` (ở trang cả bài vẫn làm được như cũ).

## 9. Tài liệu và báo người dùng

- `docs/lo-trinh-hoc.md` (dòng đợt 2), `docs/huong-dan-lam-viec.md` (đoạn "lộ trình học đợt 2": route ngoài khung, `lib/hocBai.ts`, luật đánh dấu, `ve` của bài tập, `?b=`), `CLAUDE.md`, `docs/phoi-hop.md` (đã thêm một dòng route vào `App.tsx`). Đánh dấu ✅, ghi chỗ làm khác vào cuối file.

**Báo người dùng (ngắn):** vào trình học từ đâu, mỗi bước làm được gì, ba chỗ khác bản mẫu (bài tập mở trình làm bài sẵn có rồi quay về; màn Xong bài chưa có số câu đúng và câu sai; "Nhớ rồi" chưa đưa từ vào hàng ôn: cả ba để đợt 3), CI; rồi hỏi ở đoạn cuối có đưa nhánh `work/lo-trinh-hoc` lên `main` không.

## Ghi chú khi làm

(Opus, 19/12)

- `buocMacDinh`, `docBuoc` trả chỉ số **đếm từ 0** (địa chỉ `?b=` vẫn đếm từ 1). Chưa xong khối nào thì mở bước 1 (kể cả bước mở đầu), không nhảy qua mở đầu.
- Thẻ từ vựng không có `aria-label` "Lật thẻ": nhãn đó che mất chữ Đức trên thẻ với trình đọc màn hình; nút giữ nội dung (từ, "Chạm để xem nghĩa") và `aria-pressed`. Khoá `hocBai.latThe` không thêm.
- "Thẻ i trên n": n là số thẻ đã trả lời cộng số còn trong hàng (tăng khi bấm "Chưa nhớ").
- Thêm khoá `hocBai.trangTruoc` cho nút lùi khi đang ở trang 2 trở đi của bài ngữ pháp.
- Link "Câu 61–73" của bộ dài nằm trong thẻ bài tập ở thân, không ở thanh dưới (thanh dưới đã có Bỏ qua và Làm bài). Bài tập đã làm: "Làm lại" là link phụ ở thanh dưới cạnh nút Tiếp.
- Ở màn Xong bài thanh dưới ẩn; vẫn có ✕ và "Bước trước" không có (lùi bằng nút Back hay "Về bước chưa xong").
- Bộ nằm trong khối ngữ pháp có `set` thì không chia trang.
- `tenBuoc` chuyển sang `lib/hocBai.ts`, `ChuongKhoaHoc.tsx` import lại.
- Tài khoản thử 46 dùng chung luật xoá với 45 (`TAI_KHOAN_LO_TRINH_HOC = [45, 46]`).
