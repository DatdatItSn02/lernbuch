# Giao diện L, đợt 15: làm lại nội dung trang giới thiệu (trang chủ khi chưa đăng nhập)

Viết 21/12/2026 (Fable), `main` ở `cfd6bed`. Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước. File này đủ để làm hết đợt, không cần dò lại.

**Người dùng 21/12 (08:22):** "bạn hãy thiết kế lại nội dung trang giới thiệu khi mới vào website lernbuch cho thật bắt mắt". Ý cũ vẫn giữ (19/12): "Tôi muốn website có nhiều hình ảnh hơn là chữ rối mắt".

**Người dùng 21/12 (08:46), sau khi xem bản mẫu đầu:** "Tôi không thích phần cài lên điện thoại như một app và Tiếng việt hoạc english. Tôi muốn có các hiệu ứng UXUI khi cuộn trang và hover trên trang giới thiệu và thêm các hiệu ứng nào bạn thấy hay và hợp lý. Phần menu đầu trang hãy làm cho nội dung nằm trong tấm hình background và khi cuộn xuống thì mới nổi lên giống hiện tại (chỉnh chiều cao của menu hiện tại ngắn lại chút cho đẹp)." Bản mẫu và file này đã sửa theo (mục 3.1, 3.5, 3.7).

**Bản mẫu chạy được:** `design/mau/trang-gioi-thieu.html` (mở thẳng từ kho; đóng thành một file gửi người xem bằng `python3 design/mau/dong_goi.py <nguồn> <đích>`). Bản mẫu là chuẩn về bố cục, khoảng cách, cỡ chữ, chuyển động. Dữ liệu trong bản mẫu là dữ liệu thử (ảnh "hôm nay" là bìa `k04`, tên chương K03 đến K12 do bản mẫu đặt): trang thật lấy từ database như mục 2.

**Chưa được đưa lên `main`:** người dùng chưa duyệt bản mẫu thứ hai lúc viết file này. Chỉ làm khi người dùng giao "Làm đợt 15"; lên `main` khi họ nói đồng ý.

**Không làm đợt này:** trang giá, trang đăng nhập, trang công khai ngữ pháp; bản tối cho trang chủ (trang chủ hiện chỉ có bản sáng, giữ vậy); ảnh bìa A2 đến C2 (đợt 13).

## 0. Tình trạng lúc soạn (đã kiểm, không cần dò lại)

- Trang là `resources/views/trang-chu-l.blade.php` (151 dòng), `TrangChuController` trả về cho `/`, `/vi`, `/en`. Dưới khối đầu trang chỉ có một danh sách năm dòng chữ ("Có gì trong sổ"), ba con số (`dl[data-so-lieu]`) và câu beta. Đây là phần người dùng thấy nhạt.
- Câu chữ đã cũ so với nội dung thật: trang ghi "A1 đến B2", web thật có lộ trình 72 chương A1 đến C2; dòng "nghĩa của từ bằng tiếng Việt, Anh, Trung" không còn đúng với dữ liệu Đức–Anh (phần lớn thẻ chỉ có nghĩa tiếng Anh). Web thật 21/12: 16.064 thẻ, 216 bài ngữ pháp, 13.479 câu bài tập, 288 bài nghe; Đọc, Viết, Nói chưa nhập (việc 64 của người dùng).
- `AnhNgay::homNay()` trả `title`, `src` (480, 960, 1920), `focus` và `words`; mỗi từ có `front`, `meaning` (theo tiếng giao diện), `x`, `y` (phần trăm trên ảnh), `main`. Trang hiện mới dùng `front`, `meaning`.
- `course_chapters` có `code`, `level` (1 đến 6), `title_de`, `status`, `sort`. Ảnh bìa có sẵn cho K01 đến K12, bảy ô kỹ năng (`lt-nghe`, `lt-doc`, `lt-viet`, `lt-noi`, `lt-de`, `lt-ngu-phap`, `lt-bai-tap`) và `xong`, mỗi ảnh hai cỡ 600 và 1200 ở `public/anh/bia/`, có `mau` và `focus` trong `bia.json`.
- CSP: script trong trang phải có `nonce="{{ Vite::cspNonce() }}"` (như `app.blade.php` dòng 12). Trang chủ hiện không có script nào.
- Test đang có: `tests/Feature/TrangChuLTest.php` (10 test), `tests/e2e/trang-chu.spec.ts`, `tests/e2e/giao-dien-l.spec.ts` (dòng 154 và 245). `TrangChu::soLieu()` nhớ đệm một giờ, khoá `TrangChu::KHOA_NHO` (lệnh xoá nội dung đã xoá khoá này).

## 1. Ý chính của thiết kế

Trang kể một chuyện ngắn, mỗi khối một ý, ảnh nhiều hơn chữ:

1. **Đầu trang**: ảnh của ngày phủ kín; menu nằm thẳng trên ảnh, cuộn xuống mới thành thanh nổi. Câu hỏi "Sáng mai ở Đức, bạn sẽ nói gì?" giữ làm `h1` nhưng cỡ nhỏ; **câu trả lời tiếng Đức là chữ lớn nhất**, màu `nhan`, tự gõ ra từng chữ rồi đổi câu, kèm nghĩa bên dưới.
2. **Vài từ trong tấm ảnh hôm nay**: chính các từ của ảnh ngày thành thẻ lật được ngay trên trang. Mặt trước là một góc cận của tấm ảnh quanh vật đó và từ tiếng Đức; lật ra nghĩa. Dưới là dải bốn mốc "hôm nay, ngày mai, vài ngày sau, vài tuần sau" sáng lên sau lần lật đầu.
3. **Lộ trình** (khối tối): dải ảnh 12 chương A1 cuộn ngang, rồi sáu chặng A1 đến C2.
4. **Kỹ năng**: lưới ô ảnh lệch cỡ, mỗi ô một tên và một con số thật.
5. **Dải câu tiếng Đức**: hai hàng chữ lớn trôi ngang ngược chiều nhau theo độ cuộn (thay khối ba điều tiện mà người dùng không thích; ý "mất mạng vẫn học được" còn một dòng dưới lưới kỹ năng).
6. **Kết**: ảnh đỉnh núi, một nút.

Bỏ khỏi trang: danh sách "Có gì trong sổ" và khối ba con số (số chuyển vào khối 2 và khối 4). Giữ nguyên: các link và nút của menu, mọi nhánh nút (đã đăng nhập, xem thử, còn chỗ, đủ chỗ `data-du-cho`), chân trang (đổi tiếng, pháp lý, dòng "Bản …" mà bước deploy dò), canonical, hreflang, `og:*`.

## 2. Dữ liệu (`app/Support/TrangChu.php`)

Mở rộng `soLieu()` (cùng khoá nhớ đệm, cùng một giờ), thêm các khoá sau; bảng nào không có cột `status` thì đọc cấu trúc trong `database/sql/schema.sql` rồi đếm theo cách module đó coi là "đang xuất bản":

| Khoá | Đếm |
| --- | --- |
| `the`, `bai`, `cau` | như cũ |
| `nghe` | `listening_clips` đang xuất bản |
| `doc` | `reading_texts` đang xuất bản |
| `viet` | `writing_tasks` đang xuất bản |
| `noi` | `speaking_sentences` đang xuất bản |
| `chuong` | `course_chapters` đang xuất bản |
| `capCao` | `level` lớn nhất trong các chương đang xuất bản (0 khi không có) |
| `chuongDau` | 12 chương đầu của cấp thấp nhất có chương: `[['code' => 'K01', 'title' => title_de], …]`, xếp theo `sort`, `id` |

Ảnh của chương: `public/anh/bia/<code viết thường>-600.jpg`; chương không có file ảnh thì ô nền `bg-box` chỉ có chữ (kiểm `is_file` lúc dựng danh sách, nhớ đệm cùng). Không gọi database ở Blade.

## 3. Từng khối (lớp Tailwind sẵn có; CSS mới đặt ở `resources/css/app.css` với tiền tố `lb-tc-`)

Cỡ chữ theo thang sẵn có (`text-label`, `text-body`, `text-hand` 1,125rem, `text-title`, `text-headline`) trừ ba chỗ riêng của trang này, chép từ bản mẫu: câu trả lời tiếng Đức `clamp(2.4rem, 9.6vw, 5.5rem)`, `h2` của khối `clamp(1.75rem, 4.4vw, 2.75rem)`, `h2` khối kết `clamp(2rem, 6vw, 3.5rem)`. Khoảng cách dọc giữa các khối `clamp(56px, 9vw, 104px)`.

### 3.1 Đầu trang

- Cao `min(100svh, 56rem)`, nền `bg-box`. Ảnh: ảnh của ngày như hiện tại (ba cỡ, `fetchpriority="high"`, điểm giữ). **Không có ảnh của ngày** thì dùng `public/anh/trang-chu-l.jpg` nếu có, không nữa thì `anh/bia/k04-1200.jpg` (điểm giữ 50% 62%): trang luôn có ảnh. Lớp phủ: gradient bốn mốc của bản mẫu (`.dau::after`).
- Bỏ dòng "Ảnh hôm nay: …" và dãy ô từ khỏi đầu trang (chuyển xuống khối 2).
- `h1` (cỡ `clamp(1.25rem, 2.2vw, 1.625rem)`, đậm 700) → khối câu trả lời → đoạn giới thiệu → hàng nút (các nhánh như cũ).
- Câu trả lời: bốn câu cố định (mục 4). Dòng chạy chữ và dòng nghĩa `aria-hidden="true"`; ngay sau có `ul.sr-only` liệt kê đủ bốn câu kèm nghĩa (`lang="de"` cho phần tiếng Đức). Khối giữ chỗ cao bằng hai dòng chữ lớn ở điện thoại, một dòng từ `md` (bản mẫu: `.tra`), để trang không giật khi câu dài xuống dòng.
- Script (mục 5): gõ 62ms mỗi chữ, dừng 2,6 giây, xoá 28ms mỗi chữ, sang câu kế; nghĩa đổi lúc bắt đầu gõ câu mới. Con trỏ là một vạch nhấp nháy. `prefers-reduced-motion: reduce`: không gõ, không con trỏ, đứng ở câu đầu. Không có script thì cũng đứng ở câu đầu.
- Chuyển động lúc mở: ảnh thu từ 1,08 về 1 trong 1,8 giây; bốn phần chữ trượt lên lần lượt (dùng `lb-len`, trễ 80ms mỗi phần). Giảm chuyển động: không có cả hai.
- **Menu** (người dùng 21/12): một khối riêng đứng trước `header`, `position: absolute` ở đầu trang, script chạy thì `fixed` (lớp `js` trên `html`). Hai trạng thái, đổi bằng thuộc tính `data-cuon` trên `html` khi `scrollY > 24`:
  - **Ở đầu trang**: không nền, không bóng; logo, chữ và link màu `on-box` nằm thẳng trên ảnh; mép trái phải thẳng với khung nội dung; nút vào app là nút viền (`border-on-box/70`, không nền). Ảnh có thêm lớp phủ tối nhẹ từ trên xuống (`box` 46% tới trong suốt ở 24%) để chữ menu luôn đọc được.
  - **Đã cuộn**: thanh nổi nền `bg-paper`, chữ `text-ink`, bo `rounded-lg`, bóng `shadow-raised`, rộng hơn khung 14px mỗi bên; nút vào app nền `bg-tim`. Chuyển trong 400ms `ease-out` (nền, bóng, lề, màu).
  - Cao 56px (trước là 64px), nút và link vẫn cao 44px. Cách mép trên 10px (từ `md`: 14px).
  - Link có gạch chân 2px chạy ra từ trái khi rê chuột. Nút vào app `whitespace-nowrap`; chữ "Beta" ẩn dưới 360px.
  - Không có script: menu đứng yên ở đầu trang, không nền (không nổi theo).
- Nút chính có mũi tên bên phải. Góc dưới phải của khối chữ có nút vuông 48px viền mảnh, mũi tên xuống nhún nhẹ, `aria-label` "Xem tiếp", nhảy tới khối 2.

### 3.2 Từ trong tấm ảnh hôm nay

- Lấy tối đa bốn từ của ảnh ngày, từ `main` đứng đầu. `h2`: một từ thì "Một từ trong tấm ảnh hôm nay", từ hai trở lên thì ":n từ trong tấm ảnh hôm nay". Đoạn dưới: "Chạm vào thẻ để lật. Lernbuch có :n thẻ như thế." (`:n` là `the`).
- **Không có ảnh của ngày**: dùng ảnh `k04-1200.jpg` với ba từ cố định (mục 4), `h2` "Ba từ trong một tấm ảnh".
- Thẻ: `label.lb-tc-the` bọc một `input[type=checkbox].sr-only` (lật bằng CSS, không cần script; bàn phím: Tab tới, Space lật). Mặt trước: ô ảnh vuông là góc cận (`background-image` là ảnh cỡ 960, `background-size: 310%`, `background-position: {x}% {y}%`; từ không có `x`, `y` thì dùng điểm giữ của ảnh), dưới là từ tiếng Đức (`lang="de"`, 1,375rem, đậm 800; mạo từ `der`, `die`, `das` đứng đầu tô `text-der`, `text-die`, `text-das`) và dòng nhỏ "Chạm để xem nghĩa" có biểu tượng xoay. Mặt sau nền `bg-tim-tint`: từ tiếng Đức cỡ thường, nghĩa cỡ 1,75rem đậm 800. Lật `rotateY(180deg)` 600ms `ease-out`; giảm chuyển động: đổi mặt ngay, không xoay.
- Bố cục: điện thoại theo thứ tự chữ, dãy thẻ cuộn ngang có `scroll-snap` (thẻ rộng `min(66vw, 240px)`, thấy mép thẻ kế), dải nhịp ôn. Từ `md`: hai cột, chữ và dải nhịp bên trái, thẻ bên phải xếp lệch (thẻ hai thấp xuống 40px, thẻ ba nhô lên 24px).
- Dải nhịp ôn (`.nhip` ở bản mẫu): câu "Từ bạn vừa lật sẽ tự quay lại, mỗi lần một thưa hơn." và bốn mốc cách nhau xa dần. Bốn ô vuông bo 3px chuyển sang `bg-nhan` lần lượt (trễ 250ms mỗi ô) khi có thẻ đã lật: `.lb-tc-tu:has(input:checked)`.
- Giữ thuộc tính `data-tu-anh` trên dãy thẻ (test đang dò).

### 3.3 Lộ trình

- Chỉ hiện khi `chuong > 0`. Khối phủ kín ngang, nền `bg-box`, chữ `text-on-box`.
- `h2`: ":n chương, từ „:dau“ tới :cap" (`:n` là `chuong`, `:dau` là `title_de` của chương đầu, bọc `lang="de"`, `:cap` là tên cấp cao nhất, vd C2). Đoạn dưới như mục 4.
- Dải ảnh: `ul` cuộn ngang, `scroll-snap-type: x proximity`, ẩn thanh cuộn, lề trái thẳng với khung nội dung, tràn ra mép phải. Ô `clamp(150px, 42vw, 212px)`, tỉ lệ 3:4, bo `rounded-lg`, ảnh `loading="lazy"` có `width`, `height`, nền là `mau` của ảnh; lớp phủ tối từ dưới lên; chữ màu ngà cố định: mã chương (`text-label`, `tabular-nums`) và tên Đức (`lang="de"`, 1,125rem, đậm 700). Ô đầu có nhãn "Bắt đầu ở đây" (nền `bg-nhan`, bo `rounded-sm`). Rê chuột: ảnh phóng 1,05.
- Hai nút mũi tên 44px (chỉ từ `md`), `aria-label` "Chương trước", "Chương sau": cuộn 80% bề ngang dải (script mục 5). Không có script thì ẩn hai nút (thêm lớp hiện nút bằng script).
- Sáu chặng: `ol`. Điện thoại: cột dọc có đường nối và ô vuông mốc; từ `md`: sáu cột ngang. Chỉ liệt kê cấp có chương đang xuất bản. Mốc đầu `bg-nhan`. Mỗi chặng: tên cấp (1,25rem, đậm 800) và một dòng việc làm được (mục 4).
- Câu cuối: "Chưa biết mình đang ở chặng nào? Trong app có bài xếp trình độ."

### 3.4 Kỹ năng

- `h2` như mục 4. Lưới `ul`: chỉ hiện ô có số lớn hơn 0, theo thứ tự Nghe, Ngữ pháp, Bài tập, Đọc, Viết, Nói. Ít hơn ba ô thì ẩn cả khối.
- Điện thoại: hai cột, ô đầu và ô cuối (khi số ô lẻ hoặc đủ sáu) rộng hai cột. Từ `md`: lưới 6 cột, hàng cao 170px; ô đầu rộng 3 cột cao 2 hàng, ô hai và ba rộng 3 cột, các ô còn lại chia đều hàng dưới. Đủ sáu ô thì đúng như bản mẫu.
- Ô: ảnh phủ kín (`lt-*`, ô đầu dùng cỡ 1200 kèm `srcset`), lớp phủ, tên (1,375rem; ô đầu 2rem từ `md`) và một dòng số (mục 4). Ô không phải link.

### 3.5 Dải câu tiếng Đức

`div.lb-tc-bang`, `aria-hidden="true"`, `lang="de"`, tràn hai mép. Hai hàng chữ `clamp(2.25rem, 7.2vw, 5rem)`, đậm 800, không xuống dòng: hàng trên màu `ink`, hàng dưới màu `nhan` và bắt đầu lệch trái 38vw. Mỗi hàng là bảy câu (mục 4) lặp ba lần, cách nhau bằng dấu `·` mờ. Script đặt `--d` theo độ cuộn (0,32px cho mỗi px cuộn kể từ lúc dải vào màn hình): hàng trên trôi sang trái, hàng dưới sang phải. Giảm chuyển động hoặc không có script: đứng yên.

Dưới lưới kỹ năng (khối 4) có một dòng `text-ink-2`: "Mất mạng vẫn học được: tiến độ tự gửi khi có mạng lại."

### 3.6 Kết

Khối ảnh `xong-1200.jpg` cao `clamp(26rem, 70vh, 38rem)`, điểm giữ 52% 55%, lớp phủ từ dưới; `h2`, câu beta (giữ nguyên chữ hiện có), các nút theo cùng nhánh với đầu trang (đủ chỗ thì câu `auth.beta_du_cho` và nút Đăng nhập).

### 3.7 Chuyển động khi cuộn và khi rê chuột (người dùng 21/12)

Mọi thứ dưới đây tắt khi `prefers-reduced-motion: reduce` (nội dung hiện sẵn, không trôi, không nghiêng); hiệu ứng rê chuột chỉ nằm trong `@media (hover: hover)`. Không có script thì nội dung hiện sẵn (kiểu ẩn chờ chỉ áp khi `html` có lớp `js`).

**Khi cuộn**

| Chỗ | Hiệu ứng |
| --- | --- |
| Menu | nổi lên sau 24px (mục 3.1) |
| Ảnh đầu trang | trôi chậm hơn trang: `translate: 0 calc(var(--cuon) * .3px)`; khối chữ mờ dần tới 0 ở 560px và nhích lên 8% |
| Phần tử có `data-hien` | hiện dần khi vào màn hình: mờ → rõ, trượt lên 30px, 900ms `ease-out`, trễ `--i × 80ms` (thẻ 1 đến 4, 6 ô ảnh đầu của dải chương, sáu chặng, các ô kỹ năng lần lượt). `IntersectionObserver` một lần, ngưỡng 12%, lề dưới 8%. Hiện xong (1 giây) thì gỡ `data-hien` để hiệu ứng rê chuột không bị trễ theo |
| Sáu chặng | đường nối vẽ ra lần lượt từ A1 tới C2 (`scale` từ 0, mỗi đoạn 700ms, trễ `--i × 140ms`): ngang từ `md`, dọc ở điện thoại |
| Con số (`data-dem`) | đếm từ 0 lên trong 1,1 giây khi khối chứa nó hiện ra (số thẻ ở khối 2, số ở các ô kỹ năng); viết theo tiếng |
| Dải câu tiếng Đức | hai hàng trôi ngược chiều theo độ cuộn (mục 3.5) |
| Ảnh khối kết | thu từ 1,16 về 1 khi khối đi vào màn hình (`--vao` từ 0 tới 1) |

Bộ nghe cuộn dùng `requestAnimationFrame` (một lần mỗi khung), `passive: true`; chỉ đổi biến CSS, không đọc bố cục ngoài `getBoundingClientRect` của hai khối.

**Khi rê chuột**

| Chỗ | Hiệu ứng |
| --- | --- |
| Link menu | gạch chân chạy ra từ trái |
| Nút chính | nhấc lên 2px, có bóng màu mơ, mũi tên nhích phải 4px |
| Thẻ từ | nghiêng theo vị trí chuột (tối đa 6° ngang, 5° dọc; script đặt `--rx`, `--ry`), nhấc lên 6px, ảnh cận phóng thêm, biểu tượng xoay quay nửa vòng |
| Ô chương, ô kỹ năng | ảnh phóng 1,05; chữ nhích lên 6px; mã chương đổi màu `nhan`; các ô còn lại mờ xuống 62% (`:has(li:hover)`, không dùng `ul:hover` vì chuột ở khe giữa các ô sẽ làm mờ cả lưới) |
| Chặng | ô mốc và tên cấp đổi màu `nhan` |
| Nút mũi tên, nút "Xem tiếp" | nền sáng lên |

Màn chạm: thẻ có `:active` thu 0,98; không hiệu ứng rê.

## 4. Câu chữ (thêm bản tiếng Anh vào `lang/en.json`; test "mọi chuỗi `__()` có bản tiếng Anh" phải qua)

| Chỗ | Tiếng Việt | English |
| --- | --- | --- |
| `title`, `og:title` | giữ nguyên | giữ nguyên |
| `description` | Lộ trình tiếng Đức từ A1 đến C2: thẻ từ tự quay lại đúng lúc, nghe, ngữ pháp và bài tập có chấm. | A German course from A1 to C2: flashcards that come back on time, listening, grammar and graded exercises. |
| `h1` | giữ nguyên | giữ nguyên |
| Câu 1 | „Guten Morgen!“ · Chào buổi sáng! | Good morning! |
| Câu 2 | „Ein Brötchen, bitte.“ · Cho tôi một ổ bánh mì nhỏ. | A bread roll, please. |
| Câu 3 | „Wo ist der Bahnhof?“ · Nhà ga ở đâu? | Where is the station? |
| Câu 4 | „Ich komme aus Vietnam.“ · Tôi đến từ Việt Nam. | I am from Vietnam. |
| Giới thiệu | Lộ trình tiếng Đức từ A1 đến :cap. Mỗi ngày một bài ngắn, từ đã học tự quay lại đúng lúc bạn sắp quên. | A German course from A1 to :cap. One short lesson a day, and the words you learned come back just before you forget them. |
| Khối 2, `h2` | :n từ trong tấm ảnh hôm nay / Một từ trong tấm ảnh hôm nay / Ba từ trong một tấm ảnh | :n words in today's photo / One word in today's photo / Three words in one photo |
| Khối 2, đoạn | Chạm vào thẻ để lật. Lernbuch có :n thẻ như thế. | Tap a card to flip it. Lernbuch has :n cards like these. |
| Thẻ | Chạm để xem nghĩa | Tap to see the meaning |
| Nhịp ôn | Từ bạn vừa lật sẽ tự quay lại, mỗi lần một thưa hơn. · hôm nay · ngày mai · vài ngày sau · vài tuần sau | The words you flipped come back on their own, a little later each time. · today · tomorrow · a few days later · a few weeks later |
| Ba từ dự phòng | die Zimtschnecke: bánh cuộn quế (44% 70%) · der Teller: cái đĩa (96% 74%) · der Tisch: cái bàn (8% 98%) | cinnamon roll · plate · table |
| Khối 3, `h2` | :n chương, từ „:dau“ tới :cap | :n chapters, from „:dau“ to :cap |
| Khối 3, đoạn | Mỗi chương là một chuyện đời thường: chào hỏi, gia đình, bữa sáng, đi làm. | Each chapter is a piece of everyday life: greetings, family, breakfast, work. |
| Nhãn ô đầu | Bắt đầu ở đây | Start here |
| A1 đến C2 | chào hỏi, gọi món · kể chuyện hằng ngày · đi làm, đi học nghề · tranh luận, viết thư dài · học đại học · đọc, nghe gần như mọi thứ | greetings, ordering food · everyday stories · work and training · debating, long letters · university study · reading and hearing almost anything |
| Xếp trình độ | Chưa biết mình đang ở chặng nào? Trong app có bài xếp trình độ. | Not sure where you stand? The app has a placement test. |
| Khối 4, `h2` | Nghe, đọc, viết, nói ở cùng một chỗ | Listening, reading, writing and speaking in one place |
| Ô | Nghe: :n bài, chép chính tả từng câu · Ngữ pháp: :n bài · Bài tập: :n câu, máy chấm ngay · Đọc: :n bài · Viết: :n đề · Nói: :n câu đọc theo | Listening: :n clips, dictation sentence by sentence · Grammar: :n lessons · Exercises: :n questions, marked at once · Reading: :n texts · Writing: :n tasks · Speaking: :n sentences to repeat |
| Dưới lưới | Mất mạng vẫn học được: tiến độ tự gửi khi có mạng lại. | Keep learning offline: your progress syncs when you are back online. |
| Dải, hàng trên | Guten Tag! · Wie geht’s? · Danke schön! · Bis morgen! · Ich lerne Deutsch. · Alles klar! · Guten Appetit! | (giữ tiếng Đức) |
| Dải, hàng dưới | Entschuldigung! · Wie bitte? · Sehr gern! · Viel Erfolg! · Schönen Feierabend! · Bis bald! · Genau! | (giữ tiếng Đức) |
| Nút xuống | Xem tiếp | Scroll down |
| Khối 6, `h2` | Chương đầu tiên: „:dau“ (không có chương: "Bắt đầu từ hôm nay") | First chapter: „:dau“ / Start today |

`:cap` ở câu giới thiệu là tên cấp cao nhất đang có chương. Không có chương nào thì câu giới thiệu dùng bản không có cấp: "Mỗi ngày một bài tiếng Đức ngắn, từ đã học tự quay lại đúng lúc bạn sắp quên." ("One short German lesson a day, and the words you learned come back just before you forget them.").

Số viết theo tiếng (`16.064` ở tiếng Việt, `16,064` ở tiếng Anh), dùng hàm `$s` sẵn có.

## 5. Script

Một file `resources/js/trang-chu.ts` (khoảng 90 dòng, chép từ bản mẫu, viết kiểu chặt), thêm vào `input` của `vite.config` và nạp ở cuối `body` bằng `@vite('resources/js/trang-chu.ts')` (Vite tự gắn `nonce`; kiểm đầu `Content-Security-Policy` không chặn). Nếu thêm điểm vào Vite làm hỏng bước build hay danh sách file của service worker thì dùng khối `<script nonce="{{ Vite::cspNonce() }}">` trong Blade và ghi lại ở mục 8. Việc của script: (1) thêm lớp `js` vào `html`; (2) chạy chữ, đọc bốn câu từ `data-cau` (JSON); (3) bộ nghe cuộn: `data-cuon`, `--cuon`, `--d`, `--vao`; (4) hiện dần và đếm số; (5) nghiêng thẻ theo chuột; (6) hai nút cuộn dải chương. Thẻ lật không dùng script. Không `alert`, không gọi mạng. Hàm thuần (viết số theo tiếng, tính bước chạy chữ) tách ra để có test Vitest.

## 6. Test (viết cùng lúc, chạy trước khi giao)

`tests/Feature/TrangChuLTest.php` (sửa test cũ theo trang mới, thêm):

- Có ảnh của ngày: ảnh đầu trang ba cỡ; `[data-tu-anh]` có đúng số thẻ (tối đa bốn, từ `main` đứng đầu), mỗi thẻ có `lang="de"`, nghĩa theo tiếng, `background-position` theo `x`, `y`; tiếng Anh thì nghĩa tiếng Anh.
- Không có ảnh của ngày: ảnh đầu trang là `k04-1200.jpg`, ba thẻ dự phòng, `h2` dự phòng.
- Số liệu: ô kỹ năng nào có số 0 thì không hiện; ít hơn ba ô thì không có khối; số viết đúng theo tiếng.
- Lộ trình: có chương thì có dải ảnh đúng thứ tự `sort`, tên Đức có `lang="de"`, số chương và cấp cao nhất đúng; chỉ có chương A1 thì chỉ một chặng; không có chương thì không có khối 3 và `h2` khối kết là bản dự phòng.
- Bốn câu trả lời có trong `ul.sr-only`; khối chạy chữ `aria-hidden`.
- Script nạp được dưới CSP (có `nonce`); trang không còn `dl[data-so-lieu]`, danh sách "Có gì trong sổ", hai câu "Cài lên điện thoại như một app" và "Tiếng Việt hoặc English"; dải câu tiếng Đức có `aria-hidden`.
- Các test nhánh nút, canonical, hreflang, dòng "Bản" giữ nguyên và phải qua.

`tests/e2e/giao-dien-l.spec.ts` (trang chủ): ở đầu trang menu không nền (`html` không có `data-cuon`), cuộn 200px thì có `data-cuon` và thanh có nền, cuộn về 0 thì mất; phần tử `data-hien` dưới màn hình có `opacity: 0` rồi thành 1 sau khi cuộn tới; con số đếm xong đúng bằng số thật; giảm chuyển động thì mọi `data-hien` hiện ngay và ảnh không trôi; không còn phần tử nào `opacity: 0` sau khi cuộn hết trang (chụp ảnh cả trang phải cuộn qua một lượt trước, hoặc bật giảm chuyển động). `kiemMan` ở 1440px, 390px, 320px (giảm chuyển động bằng `page.emulateMedia`); lật một thẻ bằng bàn phím (Tab, Space) thấy nghĩa và dải nhịp đổi màu; không giảm chuyển động thì chữ câu trả lời đổi sau vài giây; giảm chuyển động thì đứng yên; nút "Chương sau" làm dải cuộn. `tests/e2e/trang-chu.spec.ts`: sửa chỗ dò chữ cũ.

## 7. Thứ tự làm

- [x] Đầu lượt: `git fetch`, cập nhật theo `main`, đọc `docs/phoi-hop.md`, ghi file đang giữ: `resources/views/trang-chu-l.blade.php`, `app/Support/TrangChu.php`, `resources/css/app.css` (khối `lb-tc-`), `resources/js/trang-chu.ts` (mới), `vite.config.*` (một dòng), `tests/Feature/TrangChuLTest.php`, `tests/e2e/trang-chu.spec.ts`, `lang/en.json` (chỉ thêm).
- [x] `TrangChu::soLieu()` và test số liệu.
- [x] Blade và CSS theo mục 3 (kể cả 3.7), câu chữ mục 4, script mục 5.
- [x] Test mục 6; đẩy nhánh; CI xanh (21/12, `8d77f9e`).
- [x] Người dùng đồng ý (21/12, 10:32) thì đưa lên `main`, chờ deploy, mở web thật xem ở điện thoại và máy tính.
- [x] Tài liệu: dòng "Trang chủ" trong `DESIGN.md` (mục Giao diện L), `docs/viec-giao-dien-l.md` dòng 15, `docs/phoi-hop.md` (nhả file), `docs/huong-dan-lam-viec.md` ("Có thêm từ đợt 15").

## 8. Ghi chú khi làm

- 21/12 (Opus): CSS của trang để ở file riêng `resources/css/trang-chu.css` (nạp bằng `import` trong `resources/js/trang-chu.ts`, Vite gắn thẻ `link` kèm `nonce`) thay vì khối `lb-tc-` trong `app.css`, để gói app học không mang thêm 17 kB. Script là điểm vào Vite `resources/js/trang-chu.ts` (đã thử build riêng: CSS 17 kB, JS 3 kB).
- Cột `x`, `y` của `daily_photo_words` mặc định 50 (không null), nên góc cận của thẻ luôn theo vị trí của từ; nhánh dùng điểm giữ của ảnh chỉ để phòng.
- Ô kỹ năng Đọc ghi ":n bài đọc" (không phải ":n bài") để khác ô Ngữ pháp.
- Số đếm lên lấy mốc thời gian từ khung hình (`requestAnimationFrame`), không từ `performance.now()`, để test Vitest dùng đồng hồ giả được.
- Dải chương cuộn ngang có `tabindex="0"` (axe `scrollable-region-focusable` ở 320px: dải không có phần tử nào nhận tiêu điểm).
- Nút "Xem tiếp" (mũi tên xuống) chỉ hiện từ `md`: ở điện thoại nó đè lên nút "Đăng nhập" khi hàng có hai nút (ảnh chụp CI 21/12).
- 21/12, lần deploy đầu (`1a33713`) tự quay lại: trang chủ trả 500 vì máy chủ còn nhớ đệm `trang-chu.so-lieu` dạng cũ (chỉ `the`, `bai`, `cau`, giữ một giờ) nên thiếu khoá `nghe`… Sửa: khoá mới `trang-chu.so-lieu.v2`, và `soLieu()` luôn ghép với `TrangChu::MAC_DINH` (thiếu khoá thì 0). Bài học: đổi dạng dữ liệu trong nhớ đệm thì đổi khoá.
- Phần tử `data-hien` trong dải vuốt ngang (thẻ từ, chương) hiện cả dải khi một ô vào màn hình: ở điện thoại, ô nằm ngoài màn hình theo chiều ngang không bao giờ giao với khung nhìn nên bị kẹt mờ (e2e điện thoại trên `main` bắt được, hôm đó ảnh của ngày có nhiều từ).
