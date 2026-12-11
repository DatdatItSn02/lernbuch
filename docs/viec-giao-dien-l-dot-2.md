# Giao diện L, đợt 2: khung app (4 mục, ô tài khoản) và trang chủ

Viết 11/12/2026, `main` ở `1443b6d` (đợt 1 đã lên `main`, công tắc đang tắt). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 2. Không dò lại, không tra web, không bàn lại quyết định.

**Xong đợt này thì có gì (chỉ khi `<html data-skin="l">`):**

- App học có khung mới: thanh trên nền ngà với logo, **4 mục** (Hôm nay, Chủ đề, Luyện tập, Tra từ) và **ô Tài khoản** (Sổ tay, Hỏi AI, Thành tích, Cài đặt, Góp ý); điện thoại có thanh dưới 4 mục.
- Màn Bài tập có thêm ô "Ngữ pháp" (vì Ngữ pháp không còn là mục riêng trên thanh).
- Trang chủ mới: khối đầu trang phủ kín (có ảnh nền nếu có file ảnh), thanh logo nổi, một nút chính màu mơ.
- Trang tài khoản và trang công khai: đầu trang nền ngà, bỏ lề vở.
- **Giao diện cũ không đổi một điểm ảnh nào**; test và ảnh chụp đang có đạt mà không sửa.

**Không làm đợt này:** nội dung các màn (Hôm nay, phiên học…: đợt 4, 5); ảnh mỗi ngày và nhãn từ trên ảnh (đợt 3); logo của người dùng (chưa có file: dùng chữ "Lernbuch", mục 1.1); đổi tên Thành tích thành Tiến độ (đợt 4); chuyển nút Đăng xuất (vẫn ở Cài đặt); trang quản trị; `manifest.webmanifest`.

## 0. Tình trạng lúc soạn

- Phiên kia đã nhả mọi file (`docs/phoi-hop.md` trên `main`). Đầu lượt làm, sửa dòng của mình trong bảng "Ai đang giữ gì": thêm `components/Shell.tsx`, `components/ShellL.tsx`, `screens/luyenTap/BaiTap.tsx`, `TrangChuController.php`, `views/trang-chu-l.blade.php`, `layouts/*.blade.php`; commit, đẩy ngay.
- Không có migration. Không có gói npm hay composer mới.
- Token `nhan`, `nhan-strong`, `on-nhan` (đợt 1) được dùng lần đầu ở nút chính của trang chủ L.
- `Shell.tsx` chưa có file test riêng; các test màn hình dựng qua `App` ở giao diện cũ, không bị ảnh hưởng.
- Chân trang chủ có dòng `Bản {{ config('app.release') }}`: **bước deploy dò đúng chữ này**, trang chủ L phải giữ nguyên.
- Chưa có ảnh nền: `public/anh/trang-chu-l.jpg` chưa tồn tại. Trang chủ L phải đẹp cả khi không có ảnh (mục 1.4). Không tự tìm ảnh.
- Đợt 1 chưa chạy bộ dò Impeccable trên các trang `l-*` (bản DOM nằm ở `ket-qua/web/dom` của nhánh `ci-results` sau lần đẩy `[anh]`; nếu lần chạy của nhánh khác ghi đè thì đẩy `[anh]` lại lúc không ai đẩy). Đợt này chạy (việc 10).
- File mẫu:

| Việc | File mẫu |
| --- | --- |
| Khung cũ: nút bỏ qua, cuộn và tiêu điểm khi đổi màn, dòng mất mạng, `ChoGui`, `coTabAi` | `resources/js/app/components/Shell.tsx` (chép các phần này sang `ShellL`, không sửa bản cũ) |
| Ô luyện nhanh ở Bài tập | thành phần `O` trong `screens/luyenTap/BaiTap.tsx`, dòng 93 và 299 |
| Biến và nhánh nút của trang chủ (`$daVao`, `$dangNhapBat`, `TranDangKy::conCho()`, `$cacTieng`, `$so`, `$diem`) | `resources/views/welcome.blade.php` |
| Test trang chủ | `tests/Feature/TrangChuTest.php` |
| Test trình duyệt của giao diện L | `tests/e2e/giao-dien-l.spec.ts` (`batL`, `kiemMan`, `chupDu`) |

## 1. Quyết định đã chốt

### 1.1 Logo tạm và hàm nhận biết giao diện

- `resources/js/app/lib/giaoDien.ts` (mới): `export const laGiaoDienL = (): boolean => document.documentElement.dataset.skin === 'l';`
- Logo đợt này là chữ "Lernbuch" mang lớp `lb-logo`. Thêm vào cuối `resources/css/app.css`:

```css
/* Giao diện L, đợt 2: chữ logo; đầu trang nền ngà và bỏ lề vở ở trang tài khoản, trang công khai */
[data-skin="l"] .lb-logo {
    font-family: var(--font-display);
    font-weight: 800;
    letter-spacing: -0.03em;
}

[data-skin="l"] .lb-dau {
    background: var(--color-paper);
    color: var(--color-ink);
    border-bottom: 1px solid var(--color-line);
}

[data-skin="l"] .lb-dau :focus-visible {
    outline-color: var(--color-focus);
}

[data-skin="l"] .lb-vo {
    padding-left: 1.5rem;
}
```

Khi người dùng gửi file logo (sẽ nằm ở `design/logo/`), chỉ thay ba chỗ có `lb-logo`.

### 1.2 Khung app: `components/ShellL.tsx` (mới)

`Shell.tsx`: đổi tên hàm `Shell` hiện có thành `ShellCu` (không `export`, **không sửa thân hàm**), thêm:

```tsx
export function Shell({ children }: { children: ReactNode }) {
    return laGiaoDienL() ? <ShellL>{children}</ShellL> : <ShellCu>{children}</ShellCu>;
}
```

`Sheet` giữ nguyên. `ShellL` không nhập gì từ `Shell.tsx` (tránh nhập vòng).

**Bốn mục** (hằng `NAV_L` trong `ShellL.tsx`; "đang mở" tính như `dangMo` của khung cũ):

| Mục | Tới | Khoá chữ | Biểu tượng | Cũng sáng ở |
| --- | --- | --- | --- | --- |
| Hôm nay | `/hom-nay` | `khung.homNay` | `Sunrise` | `/lo-trinh` |
| Chủ đề | `/chu-de` | `khung.chuDe` | `Library` | `/cap-do`, `/giao-tiep`, `/tu/` |
| Luyện tập | `/bai-tap` | `khung.luyenTap` (mới) | `PencilLine` | `/ngu-phap`, `/dong-tu`, `/so-nhieu`, `/nghe`, `/doc`, `/viet`, `/noi`, `/de-luyen` |
| Tra từ | `/tra-tu` | `khung.traTu` | `Search` | |

**Ô Tài khoản** (`MUC_TAI_KHOAN`): Sổ tay `/so-tay` (`khung.soTay`, `Star`, cũng `/bo-the`), Hỏi AI `/hoi-ai` (`khung.hoiAi`, `MessageCircleQuestion`, chỉ khi `coTabAi`), Thành tích `/thanh-tich` (`thanhTich.tieuDe`, `Trophy`), Cài đặt `/cai-dat` (`khung.caiDat`, `Settings`, cũng `/goi`, `/don/`), Góp ý `/lien-he` (`khung.gopY`, `MessageSquareText`, cũng `/tro-giup`).

Bố cục (lớp Tailwind đang có; không màu, cỡ chữ mới):

- Gốc: `min-h-dvh bg-paper text-ink`. Nút bỏ qua, dòng mất mạng, `<main id="noi-dung" tabIndex={-1} className="mx-auto max-w-[var(--sheet-max)] pb-24 md:px-6 md:pt-6 md:pb-12">` chép từ khung cũ.
- Thanh trên: `<header className="sticky top-0 z-20 border-b border-line bg-paper print:hidden">`, bên trong `mx-auto flex h-14 max-w-[var(--sheet-max)] items-center gap-6 px-4 md:h-16 md:px-6`.
  - Logo: `<NavLink to="/hom-nay" className="lb-logo text-title text-ink">` chữ `t('chung.tenApp')`, kế bên nhãn Beta (`rounded-sm border border-line-strong px-1.5 text-[calc(0.75rem*var(--type-scale))] leading-5 font-semibold text-ink-2`).
  - `<nav aria-label={t('khung.dieuHuong')} className="hidden items-center gap-1 md:flex">`: mỗi mục là `Link` `flex min-h-11 items-center gap-2 rounded-pill px-4 text-label font-semibold whitespace-nowrap transition-colors duration-200`; đang mở: `bg-tim-tint text-ink` và `aria-current="page"`; còn lại `text-ink-2 hover:bg-sunken hover:text-ink`. Biểu tượng 18px, `hidden lg:block`.
  - Phải (`ml-auto flex items-center gap-1`): `<ChoGui />`, rồi nút Tài khoản.
- Nút Tài khoản: `<button type="button" aria-expanded aria-controls="o-tai-khoan">`, lớp `flex min-h-11 items-center gap-2 rounded-md border border-line bg-sheet px-3 text-label font-semibold`; biểu tượng `CircleUserRound` 20px, chữ `t('khung.taiKhoan')` có `hidden md:inline` (điện thoại chỉ biểu tượng, khi đó nút có `aria-label`). Đường dẫn hiện tại thuộc một mục của ô thì nút thêm `bg-tim-tint`.
- Bảng mở ra: `<nav id="o-tai-khoan" aria-label={t('khung.taiKhoan')}>` đặt `absolute right-4 top-full mt-2 w-64 rounded-lg border border-line bg-sheet p-2 shadow-raised md:right-6` (thanh trên là `relative` qua phần tử bọc), bên trong `<ul>` các `Link` `flex min-h-11 items-center gap-3 rounded-md px-3 text-body`, đang mở: `bg-tim-tint font-semibold` và `aria-current="page"`, còn lại `hover:bg-sunken`. **Không dùng `role="menu"`.** Chỉ dựng bảng khi mở.
- Đóng bảng khi: bấm một mục, đổi đường dẫn, bấm ra ngoài (`pointerdown` trên `document`), phím Escape (đưa tiêu điểm về nút).
- Thanh dưới (điện thoại): `<nav aria-label={t('khung.dieuHuong')} className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">`, `<ul className="grid grid-cols-4">`, mỗi `Link` `flex min-h-16 flex-col items-center justify-center gap-1 text-[calc(0.75rem*var(--type-scale))] leading-tight`; biểu tượng 22px nằm trong `<span className="flex h-7 w-14 items-center justify-center rounded-pill">`, đang mở thì span thêm `bg-tim-tint` và link `font-semibold text-ink`; còn lại `text-ink-2` (không dùng `font-medium`: phông L không nạp nét 500).

Chữ mới (thêm vào `vi.ts`, `en.ts`, cuối nhóm `khung`): `luyenTap`: "Luyện tập" / "Practice"; `taiKhoan`: "Tài khoản" / "Account". Nhóm `baiTap`: `nguPhapMoTa`: "Bài học theo chương, từ A1 đến B2" / "Lessons by chapter, A1 to B2".

### 1.3 Bài tập: ô Ngữ pháp

`BaiTap.tsx`: khi `laGiaoDienL()`, thêm `<O to="/ngu-phap" Icon={BookOpen} ten={t('khung.nguPhap')} moTa={t('baiTap.nguPhapMoTa')} />` làm **ô đầu tiên** của lưới ô luyện nhanh (trước ô Số nhiều, dòng 299), và `useTitle(t('khung.luyenTap'))` thay cho `khung.baiTap`. Không sửa gì khác trong file.

### 1.4 Trang chủ L: `resources/views/trang-chu-l.blade.php` (mới)

`TrangChuController`: hai hàm chọn view bằng `GiaoDien::cuaRequest($request) === GiaoDien::L ? 'trang-chu-l' : 'welcome'` (`goc` nhận thêm `Request $request`). **Không sửa `welcome.blade.php`.**

Phần `<head>` chép nguyên từ `welcome.blade.php` (title, description, og, canonical, hreflang, manifest, `theme-color`, `@vite`), thẻ `<html … data-skin="l">` viết thẳng. Khối `@php` chép từ `welcome`, thêm:

- `$anh = is_file(public_path('anh/trang-chu-l.jpg')) ? asset('anh/trang-chu-l.jpg') : null;`
- `$nutChinh`: `inline-flex min-h-12 items-center rounded-md bg-nhan px-6 text-body font-semibold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-box`
- `$nutPhu`: `inline-flex min-h-12 items-center rounded-md border border-on-box/70 px-5 text-body font-semibold text-on-box transition-colors duration-200 hover:bg-on-box/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-box`
- `$nutThanh` (nút nhỏ trên thanh nổi): `inline-flex min-h-11 items-center rounded-md bg-tim px-4 text-label font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`

Thân trang, từ trên xuống:

1. `<header class="relative isolate flex min-h-[34rem] flex-col justify-end overflow-hidden bg-box text-on-box md:min-h-[44rem]">`
   - Có `$anh`: `<img src="{{ $anh }}" alt="" fetchpriority="high" class="absolute inset-0 -z-10 size-full object-cover">` và một lớp phủ `<span aria-hidden="true" class="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-linear-to-t from-box to-transparent"></span>`. Không có `$anh`: chỉ nền `bg-box`.
   - Thanh nổi: `<div class="absolute inset-x-4 top-4 flex min-h-16 items-center gap-4 rounded-lg bg-paper px-4 text-ink shadow-raised md:inset-x-8 md:top-6 md:px-5">`: chữ logo `<p class="lb-logo text-title">Lernbuch <span class="ml-1 align-middle text-label font-semibold text-ink-2">Beta</span></p>`; `<nav aria-label="{{ __('Điều hướng chính') }}" class="ml-auto flex items-center gap-1">` gồm hai link chữ `hidden md:inline-flex min-h-11 items-center rounded-md px-3 text-label font-semibold text-ink hover:bg-sunken` ("Xem ngữ pháp tiếng Đức" tới `CongKhai::duongMucLuc(...)` chỉ khi `CongKhai::bat()`; `__('gia.tieuDe')` tới `cong-khai.gia`) và một nút `$nutThanh`: `$daVao` thì "Mở app học" (`route('app')`); `! $dangNhapBat` thì "Xem thử ngay" (`route('app')`); còn lại "Đăng nhập" (`route('login')`).
   - Khối chữ: `<div class="mx-auto w-full max-w-5xl px-6 pt-32 pb-10 md:px-8 md:pb-14">`: `<h1 class="text-display font-extrabold text-balance">{{ __('Sáng mai ở Đức, bạn sẽ nói gì?') }}</h1>`, `<p class="mt-4 max-w-2xl text-title">{{ __('Học tiếng Đức từ A1 đến B2: thẻ từ hiện lại đúng lúc bạn sắp quên, ngữ pháp theo chương, bài tập có chấm.') }}</p>`, rồi hàng nút `mt-7 flex flex-wrap items-center gap-3` **đúng các nhánh của `welcome`**: `$daVao` một nút chính "Mở app học"; `! $dangNhapBat` một nút chính "Xem thử ngay"; còn lại nút chính "Tạo tài khoản" (hoặc dòng `data-du-cho` khi hết chỗ, chữ `text-on-box`) và nút phụ "Đăng nhập".
2. `<main class="mx-auto max-w-5xl px-6 py-14 md:px-8">`
   - `<h2 class="text-headline font-bold">{{ __('Có gì trong sổ') }}</h2>`, danh sách `$diem` (chữ đang có) `mt-6 grid gap-x-10 gap-y-4 text-body md:grid-cols-2`, mỗi dòng có dấu tích SVG `text-pen` như `welcome` (đặt trong dòng, không treo ra lề).
   - Số liệu: `<dl data-so-lieu class="mt-12 grid gap-6 border-y border-line py-6 sm:grid-cols-3">`, ba cặp `<div><dd class="text-headline font-bold">{{ $s($so['the']) }}</dd><dt class="text-label text-ink-2">{{ __('thẻ từ') }}</dt></div>`, tiếp `bai` với `__('bài ngữ pháp')`, `cau` với `__('câu bài tập')`.
   - `<p class="mt-8 text-body font-semibold">` dòng beta đang có.
3. `<footer class="mx-auto max-w-5xl px-6 pb-8 text-label text-ink-2 md:px-8">`: chép nguyên chân trang của `welcome` (đổi tiếng, ba link pháp lý, dòng `Bản {{ config('app.release') }}`).

Chuỗi mới phải có trong `lang/en.json`: "Sáng mai ở Đức, bạn sẽ nói gì?" → "Tomorrow morning in Germany, what will you say?"; câu phụ → "Learn German from A1 to B2: flashcards that return just before you forget, grammar by chapter, graded exercises."; "thẻ từ" → "flashcards"; "bài ngữ pháp" → "grammar lessons"; "câu bài tập" → "exercise sentences"; "Điều hướng chính" → "Main navigation" (nếu chưa có). Các chuỗi khác đã có.

### 1.5 Trang tài khoản, trang công khai

`layouts/tai-khoan.blade.php`, `layouts/cong-khai.blade.php`: thêm lớp `lb-dau` vào thẻ `<header>`, `lb-logo` vào link chữ "Lernbuch", `lb-vo` vào `<main>` (và `<footer>` của `cong-khai`); `cong-khai`: thêm `lb-le` vào `span` lề đỏ. Chỉ thêm lớp, không đổi gì khác. CSS ở mục 1.1.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

Đầu lượt: `git fetch -q origin && git rebase origin/main`, đọc và sửa `docs/phoi-hop.md` (mục 0), đẩy.

### Đợt đẩy 1: khung app

- [x] 1. `lib/giaoDien.ts`, CSS mục 1.1, ba khoá chữ (`vi.ts`, `en.ts`).
- [x] 2. `ShellL.tsx`; `Shell.tsx` (đổi tên, thêm hàm chọn); `BaiTap.tsx` (mục 1.3).
- [x] 3. `ShellL.test.tsx`, test ô Ngữ pháp (mục 3). `npm run typecheck && npm run lint && npm test`. Đẩy.

### Đợt đẩy 2: trang chủ, hai layout

- [x] 4. `trang-chu-l.blade.php`, `TrangChuController`, `lang/en.json`.
- [x] 5. Hai layout (mục 1.5).
- [x] 6. `tests/Feature/TrangChuLTest.php` (mục 3). `php -l`. Đẩy, đọc CI.

### Đợt đẩy 3: test trình duyệt, bộ dò, tài liệu

- [x] 7. Thêm vào `tests/e2e/giao-dien-l.spec.ts` (mục 3).
- [x] 8. `DESIGN.md` (mục "Giao diện L": thêm 4 dòng về khung và trang chủ); bảng "**Có thêm từ đợt 2 của giao diện L**" trong `docs/huong-dan-lam-viec.md` (ba dòng: `ShellL` và `laGiaoDienL`, `trang-chu-l` và file ảnh tuỳ chọn, các lớp `lb-*`); bảng đợt trong `docs/viec-giao-dien-l.md`; dòng của mình trong `docs/phoi-hop.md`.
- [ ] 9. Đẩy với `[anh]`.
- [x] 10. Chạy `tools/tu-kiem/chay_impeccable.py` trên các trang `l-*` của `ket-qua/web/dom` (lệnh ở đầu file đó), `--out docs/impeccable-l.json`. Phát hiện chính thì sửa trong phạm vi file của đợt này; cái nào thuộc màn chưa làm lại thì ghi vào mục 5, không sửa.

## 3. Test

**`components/ShellL.test.tsx`** (Vitest; `beforeEach` đặt `document.documentElement.dataset.skin = 'l'`, `afterEach` xoá; dựng `Shell` trong `MemoryRouter`):

1. Có đúng 4 mục ở mỗi thanh điều hướng, đúng thứ tự và đường dẫn; không có link "Ngữ pháp", "Bài tập", "Sổ tay", "Cài đặt" trên thanh.
2. Luyện tập mang `aria-current="page"` ở `/bai-tap`, `/ngu-phap/akkusativ`, `/dong-tu`, `/nghe/3`, `/de-luyen`; Chủ đề ở `/tu/abc`; Hôm nay ở `/lo-trinh/2`; ở `/cai-dat` không mục nào của thanh sáng.
3. Nút Tài khoản: lúc đầu `aria-expanded="false"`, bảng không có trong DOM; bấm thì hiện 4 link (không có Hỏi AI khi tài khoản chưa mở AI), `aria-expanded="true"`.
4. Tài khoản mở AI (giả `useTaiKhoan` như các test đang có): có thêm Hỏi AI, tổng 5 link.
5. Escape đóng bảng và tiêu điểm về nút; `pointerdown` ngoài bảng đóng; bấm một link thì đóng và đổi đường dẫn.
6. Ở `/goi`, `/don/5`, `/so-tay`, `/bo-the/1`, `/tro-giup`: mở bảng thì đúng mục tương ứng mang `aria-current="page"`.
7. Không có `data-skin`: `Shell` dựng khung cũ (có link "Ngữ pháp" và "Bài tập", không có nút Tài khoản).
8. Mất mạng (giả `useCoMang` trả `false`): có dòng `role="status"`.

**Bài tập** (thêm vào `screens/luyenTap/LuyenTap.test.tsx` hoặc file riêng): có `data-skin="l"` thì ô đầu của lưới là link tới `/ngu-phap`; không có thì không có ô đó.

**`tests/Feature/TrangChuLTest.php`** (Pest, `seed()`):

1. Giao diện cũ: `/` vẫn là `welcome` (có `Học tiếng Đức từ A1 đến B2: từ vựng, ngữ pháp và bài tập trong một cuốn sổ.` trong `h1`), không có `lb-logo`.
2. Cookie `giao_dien=l`: `/` có `data-skin="l"`, `h1` mới, `data-so-lieu` với ba số của `TrangChu::soLieu()`, dòng `Bản `, đủ `canonical` và `hreflang` như bản cũ; không có thẻ `<img`.
3. `/en` với cookie `l`: `h1` tiếng Anh, `lang="en"`; `/vi`: tiếng Việt.
4. Ba nhánh nút: khách và đăng nhập bật (Tạo tài khoản, Đăng nhập); đăng nhập tắt (Xem thử ngay, không có link `/dang-nhap`); người đã đăng nhập (Mở app học). Hết chỗ đăng ký: có `data-du-cho`, không có link đăng ký.
5. Có file ảnh (tạo `public/anh/trang-chu-l.jpg` tạm trong test, xoá ở `afterEach`): có đúng một `<img` với `alt=""`.
6. Trang `/dang-nhap` và một trang công khai: thẻ `header` có lớp `lb-dau`; ở giao diện cũ các lớp này vô hại (trang vẫn 200, test cũ đạt).
7. Mọi chuỗi `__()` của `trang-chu-l` có trong `lang/en.json` (test `BanDichMayChuTest` đang quét view: chạy lại, phải đạt).

**`tests/e2e/giao-dien-l.spec.ts`**, thêm:

1. Máy tính: thanh trên có 4 link; Tab tới nút Tài khoản, Enter mở, mũi tên không cần; Escape đóng và tiêu điểm ở nút; mở lại, bấm Cài đặt thì tới `/app/cai-dat` và bảng đóng. Axe khi bảng đang mở, sáng và tối. `chupDu` tên `l-o-tai-khoan-<sang|toi>`.
2. Điện thoại: thanh dưới có 4 mục, mỗi mục cao ít nhất 44px; bấm Luyện tập tới `/app/bai-tap`, ô đầu là Ngữ pháp. `chupDu` `l-bai-tap-<sang|toi>`.
3. Trang chủ L: `h1` mới; ở bề rộng 320px không tràn ngang; nút chính có màu nền khác màu nền của nút trên thanh nổi (bắt trường hợp `bg-nhan` không sinh lớp); axe. Ảnh `l-trang-chu-sang` chụp lại.
4. Các test đang có trong file phải đạt nguyên (Hôm nay, Chủ đề, thẻ từ, Cài đặt chụp lại với khung mới).

## 4. Xong đợt 2 khi

1. Mọi ô ở mục 2 đã tích.
2. CI: php và web đạt trên commit code cuối; không test cũ nào bị sửa; Impeccable không còn phát hiện chính ở khung và trang chủ L.
3. Chỉ đẩy `work/giao-dien-l`.
4. Báo người dùng tối đa 8 dòng: xong gì, CI, số test mới, việc lệch ở mục 5, ảnh `l-*` mới; nhắc còn chờ **file logo** và **một ảnh nền trang chủ** (đặt ở `public/anh/trang-chu-l.jpg`, hoặc chờ ảnh mỗi ngày của đợt 3); hỏi đưa lên `main` (không có migration, công tắc vẫn tắt).

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: thanh điều hướng 4 mục nên Luyện tập trỏ tới màn Bài tập đang có (đã chứa Nghe, Đọc, Viết, Nói, Đề luyện, Số nhiều), thêm ô Ngữ pháp. Màn Luyện tập xếp lại theo nhóm làm ở đợt 5.
- Fable, lúc soạn: bảng Tài khoản là danh sách link trong `nav`, không phải `role="menu"`: ít mã hơn và đúng với trình đọc màn hình cho điều hướng.
- Fable, lúc soạn: ảnh nền trang chủ để ngỏ vì người dùng không muốn ghi nguồn ảnh, còn các ảnh trong mẫu vẽ buộc ghi tên tác giả. Không ảnh thì khối đầu trang là nền xanh mực.
- Fable, lúc soạn: chữ trên ảnh nền nằm trên lớp phủ `from-box`; axe không đo được tương phản trên ảnh, nên khi có ảnh thật phải nhìn bằng mắt ở ảnh chụp.
- Opus, lúc làm: tiêu đề `h1` của màn Bài tập cũng đổi thành "Luyện tập" ở giao diện L (không chỉ `useTitle`), để khớp tên mục trên thanh.
- Opus, lúc làm: đóng ô Tài khoản khi đổi đường dẫn bằng cách so đường dẫn ngay lúc vẽ, không dùng effect (ESLint `react-hooks/set-state-in-effect` cấm).
- Opus, lúc làm: test ô Ngữ pháp ở file riêng `screens/luyenTap/BaiTapL.test.tsx`; Vitest 1058 test đạt.
- Opus, lúc làm: số liệu trang chủ L viết `<dt>` trước `<dd>` (đúng HTML) và đảo thứ tự hiển thị bằng `flex-col-reverse`, để số lớn nằm trên nhãn.
- Opus, lúc làm: bộ dò Impeccable trên 12 trang `l-*` (DOM của run #365, commit `2df65e0`), kết quả `docs/impeccable-l.json`: 64 lỗi ở hai cỡ màn hình, không cái nào thuộc phạm vi sửa của đợt 2. `design-system-font` (48): phần đầu `DESIGN.md` mới khai Be Vietnam Pro; sửa ở đợt 6 như đã định. `cream-palette` (14): bộ dò gắn cờ chính nền ngà của mẫu L mà người dùng đã duyệt; cần người dùng quyết có ghi "bỏ qua có lý do" vào `.impeccable/config.json` không. `repeated-container-text` (2): màn thẻ từ lặp chữ "Brötchen" (từ đang học), màn chưa làm lại (đợt 5); quy tắc này đã được bỏ qua có lý do ở các trang bài học khác. Khung L và trang chủ L không có phát hiện riêng nào khác.
- Opus, lúc làm: lần đẩy `[anh]` đầu (`2df65e0`) hỏng một test do bộ chọn: Cài đặt có nút "Xoá tài khoản" cũng khớp tên "Tài khoản"; đã thêm `exact: true`.
