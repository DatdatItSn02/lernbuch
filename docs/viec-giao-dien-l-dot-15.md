# Giao diện L, đợt 15: làm lại nội dung trang giới thiệu (trang chủ khi chưa đăng nhập)

Viết 21/12/2026 (Fable), `main` ở `cfd6bed`. Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước. File này đủ để làm hết đợt, không cần dò lại.

**Người dùng 21/12 (08:22):** "bạn hãy thiết kế lại nội dung trang giới thiệu khi mới vào website lernbuch cho thật bắt mắt". Ý cũ vẫn giữ (19/12): "Tôi muốn website có nhiều hình ảnh hơn là chữ rối mắt".

**Bản mẫu chạy được:** `design/mau/trang-gioi-thieu.html` (mở thẳng từ kho; đóng thành một file gửi người xem bằng `python3 design/mau/dong_goi.py <nguồn> <đích>`). Bản mẫu là chuẩn về bố cục, khoảng cách, cỡ chữ, chuyển động. Dữ liệu trong bản mẫu là dữ liệu thử (ảnh "hôm nay" là bìa `k04`, tên chương K03 đến K12 do bản mẫu đặt): trang thật lấy từ database như mục 2.

**Chưa được đưa lên `main`:** người dùng chưa xem bản mẫu lúc viết file này. Chỉ làm khi người dùng giao "Làm đợt 15"; lên `main` khi họ nói đồng ý.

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

1. **Đầu trang**: ảnh của ngày phủ kín. Câu hỏi "Sáng mai ở Đức, bạn sẽ nói gì?" giữ làm `h1` nhưng cỡ nhỏ; **câu trả lời tiếng Đức là chữ lớn nhất**, màu `nhan`, tự gõ ra từng chữ rồi đổi câu, kèm nghĩa bên dưới.
2. **Vài từ trong tấm ảnh hôm nay**: chính các từ của ảnh ngày thành thẻ lật được ngay trên trang. Mặt trước là một góc cận của tấm ảnh quanh vật đó và từ tiếng Đức; lật ra nghĩa. Dưới là dải bốn mốc "hôm nay, ngày mai, vài ngày sau, vài tuần sau" sáng lên sau lần lật đầu.
3. **Lộ trình** (khối tối): dải ảnh 12 chương A1 cuộn ngang, rồi sáu chặng A1 đến C2.
4. **Kỹ năng**: lưới ô ảnh lệch cỡ, mỗi ô một tên và một con số thật.
5. **Ba điều tiện**: ba dòng chữ lớn, không biểu tượng, không thẻ.
6. **Kết**: ảnh đỉnh núi, một nút.

Bỏ khỏi trang: danh sách "Có gì trong sổ" và khối ba con số (số chuyển vào khối 2 và khối 4). Giữ nguyên: thanh nổi trên cùng, mọi nhánh nút (đã đăng nhập, xem thử, còn chỗ, đủ chỗ `data-du-cho`), chân trang (đổi tiếng, pháp lý, dòng "Bản …" mà bước deploy dò), canonical, hreflang, `og:*`.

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
- Thanh nổi: như cũ. Thêm: nút trên thanh `whitespace-nowrap`; chữ "Beta" ẩn dưới 360px (ở 320px nút đang đè lên chữ này).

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

### 3.5 Ba điều tiện

`ul` kẻ ngang `border-line`, ba dòng; mỗi dòng một câu đậm (`clamp(1.25rem, 3vw, 1.625rem)`, phông tiêu đề) và một câu phụ `text-ink-2`; từ `md` hai cột 5:7.

### 3.6 Kết

Khối ảnh `xong-1200.jpg` cao `clamp(26rem, 70vh, 38rem)`, điểm giữ 52% 55%, lớp phủ từ dưới; `h2`, câu beta (giữ nguyên chữ hiện có), các nút theo cùng nhánh với đầu trang (đủ chỗ thì câu `auth.beta_du_cho` và nút Đăng nhập).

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
| Khối 5 | Mất mạng vẫn học được. · Tiến độ tự gửi khi có mạng lại. | Keep learning offline. · Your progress syncs when you are back online. |
| | Cài lên điện thoại như một app. · Mở từ màn hình chính, không cần cửa hàng ứng dụng. | Install it on your phone like an app. · Open it from the home screen, no app store needed. |
| | Tiếng Việt hoặc English. · Bản sáng, bản tối; đổi trong Cài đặt bất cứ lúc nào. | Vietnamese or English. · Light or dark; change it in Settings at any time. |
| Khối 6, `h2` | Chương đầu tiên: „:dau“ (không có chương: "Bắt đầu từ hôm nay") | First chapter: „:dau“ / Start today |

`:cap` ở câu giới thiệu là tên cấp cao nhất đang có chương. Không có chương nào thì câu giới thiệu dùng bản không có cấp: "Mỗi ngày một bài tiếng Đức ngắn, từ đã học tự quay lại đúng lúc bạn sắp quên." ("One short German lesson a day, and the words you learned come back just before you forget them.").

Số viết theo tiếng (`16.064` ở tiếng Việt, `16,064` ở tiếng Anh), dùng hàm `$s` sẵn có.

## 5. Script

Một khối `<script nonce="…">` cuối `body`, không thêm file vào Vite, dưới 50 dòng, chép từ bản mẫu: (1) chạy chữ, đọc bốn câu từ `data-cau` (JSON) trên khối câu trả lời; (2) hai nút cuộn dải chương, hiện nút khi script chạy. Thẻ lật không dùng script. Không `alert`, không gọi mạng.

## 6. Test (viết cùng lúc, chạy trước khi giao)

`tests/Feature/TrangChuLTest.php` (sửa test cũ theo trang mới, thêm):

- Có ảnh của ngày: ảnh đầu trang ba cỡ; `[data-tu-anh]` có đúng số thẻ (tối đa bốn, từ `main` đứng đầu), mỗi thẻ có `lang="de"`, nghĩa theo tiếng, `background-position` theo `x`, `y`; tiếng Anh thì nghĩa tiếng Anh.
- Không có ảnh của ngày: ảnh đầu trang là `k04-1200.jpg`, ba thẻ dự phòng, `h2` dự phòng.
- Số liệu: ô kỹ năng nào có số 0 thì không hiện; ít hơn ba ô thì không có khối; số viết đúng theo tiếng.
- Lộ trình: có chương thì có dải ảnh đúng thứ tự `sort`, tên Đức có `lang="de"`, số chương và cấp cao nhất đúng; chỉ có chương A1 thì chỉ một chặng; không có chương thì không có khối 3 và `h2` khối kết là bản dự phòng.
- Bốn câu trả lời có trong `ul.sr-only`; khối chạy chữ `aria-hidden`.
- Script có `nonce`; trang không còn `dl[data-so-lieu]` và danh sách "Có gì trong sổ".
- Các test nhánh nút, canonical, hreflang, dòng "Bản" giữ nguyên và phải qua.

`tests/e2e/giao-dien-l.spec.ts` (trang chủ): `kiemMan` ở 1440px, 390px, 320px (giảm chuyển động bằng `page.emulateMedia`); lật một thẻ bằng bàn phím (Tab, Space) thấy nghĩa và dải nhịp đổi màu; không giảm chuyển động thì chữ câu trả lời đổi sau vài giây; giảm chuyển động thì đứng yên; nút "Chương sau" làm dải cuộn. `tests/e2e/trang-chu.spec.ts`: sửa chỗ dò chữ cũ.

## 7. Thứ tự làm

- [ ] Đầu lượt: `git fetch`, cập nhật theo `main`, đọc `docs/phoi-hop.md`, ghi file đang giữ: `resources/views/trang-chu-l.blade.php`, `app/Support/TrangChu.php`, `resources/css/app.css` (khối `lb-tc-`), `tests/Feature/TrangChuLTest.php`, `tests/e2e/trang-chu.spec.ts`, `lang/en.json` (chỉ thêm).
- [ ] `TrangChu::soLieu()` và test số liệu.
- [ ] Blade và CSS theo mục 3, câu chữ mục 4, script mục 5.
- [ ] Test mục 6; đẩy nhánh; CI xanh.
- [ ] Người dùng đồng ý thì đưa lên `main`, chờ deploy, mở web thật xem ở điện thoại và máy tính.
- [ ] Tài liệu: dòng "Trang chủ" trong `DESIGN.md` (mục Giao diện L), `docs/viec-giao-dien-l.md` dòng 15, `docs/phoi-hop.md` (nhả file), `docs/huong-dan-lam-viec.md` ("Có thêm từ đợt 15").

## 8. Ghi chú khi làm

- (để trống cho lượt làm)
