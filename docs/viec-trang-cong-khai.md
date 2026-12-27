# Trang giới thiệu, ngữ pháp công khai, bảng giá: làm lại

Viết và làm 27/12/2026, nhánh `work/may-ao` (phiên Giao diện L). Có đổi màn hình: đưa lên `main` phải hỏi người dùng. Không có migration, không đổi API của app.

## 1. Người dùng yêu cầu gì

27/12, 00:14, kèm ảnh khối "Quick practice" của trang Kỹ năng (Mixed, Fill in, Verbs một hàng, Sentences đứng lẻ ở hàng hai):

> tại trang giới thiệu. thiết kế lại chỗ lộ trình, bỏ phần K01 K02, v.v tại chỗ lộ trình. Thiết kế lại chỗ các kỹ năng ( tăng trải nghiệm UX UI ). thiết kế lại trang german gramma cho hút mắt và tăng trải nghiệm UX UI ( hiện tại đang rối mắt quá ). thiết kế lại trang pricing cho hút mắt và tăng trải nghiệm UX UI ( hiện tại đang rối mắt quá ) bỏ phần "Seller: Trần Thành Đạt, 192 Nguyễn Thị Định, Phường Bình Trưng. tại trang kỹ năng hãy sắp xếp 4 cái trên ảnh lại thành 1 hàng

## 2. Mỗi chỗ nay là gì

Một ý chung cho các trang trước khi vào app: **học tiếng Đức là leo núi**. Sáu chặng A1 đến C2 là sáu bậc ảnh, từ thung lũng lên đỉnh, bậc sau cao hơn bậc trước (`<x-bac-thang>`). Ba trang dùng cùng bậc thang đó: lộ trình ở trang giới thiệu, chọn chặng ở trang ngữ pháp, "gói này đi được tới đâu" ở bảng giá.

| Chỗ | Trước | Nay |
| --- | --- | --- |
| Lộ trình (trang giới thiệu) | Dải 72 ô ảnh ghi K01, K02… phải vuốt ngang, kèm đường chặng | Sáu bậc ảnh, không mã, không tên chương. Chọn bậc nào thì góc trên hiện **việc làm được** ở chặng đó, **một câu tiếng Đức** nói được, nghĩa, nút nghe. Rê chuột, bấm, kéo ngang ngón tay, phím mũi tên đều chọn được |
| Kỹ năng (trang giới thiệu) | Lưới ô ảnh có số lượng | **Một câu, sáu cách học**: câu "Ich nehme eine Zimtschnecke und einen Kaffee." dưới ảnh bánh cuộn. Chọn kỹ năng nào thì chính câu đó hiện theo cách học ấy và có một việc làm thử: Nghe (chữ hiện theo giọng đọc), Đọc (nghĩa dưới từng từ), Ngữ pháp (đưa "heute" lên đầu, động từ vẫn ở ô thứ hai), Bài tập (chọn ein, eine, einen), Viết (chấm một câu sai), Nói (kết quả chấm mẫu) |
| `/{tieng}/grammatik` | Danh sách 216 bài một mạch, cao 21.000px, tên dài kèm mã | Khối tối có ô tìm; tám mẫu câu tô màu, mỗi mẫu một chủ đề; rồi bài theo chặng, chọn chặng trên bậc thang. Cao khoảng 2.000px. Tên bài gọn: một ý làm tên, các ý sau là dòng phụ, bỏ mã K01A |
| Trang một bài ngữ pháp | Chữ một cột | Bài ở giữa, bên cạnh là "Trong bài này" và nút vào **đúng bài đó** trong app; mẹo, điều cần nhớ, chỗ dễ sai là ba màu; hai ô bài trước, bài sau. Mã chương trong bài ("see K20", 88 chỗ ở 59 bài) thành link "Kapitel 20" tới bài của chương đó; ghi chú soạn bài còn sót ("[book extension]") không hiện |
| `/{tieng}/preise` | Ảnh, ô giá, năm điều, bảng 12 hàng, ô tin cậy, người bán | Hai gói cạnh nhau, vừa một màn 1536 × 730: bậc thang sáng tới cấp gói mở, giá, bốn năm điều xếp thẳng hàng, **một nút màu mơ**. Dưới là ba điều về thanh toán, bảng đủ 12 mục gập lại. Trên điện thoại thẻ miễn phí thu gọn (bậc thang nhỏ đứng cạnh giá) để màn đầu thấy được giá của cả hai gói |
| Dòng người bán | Có ở bảng giá | **Bỏ khỏi bảng giá** (kể cả khi đã điền). Vẫn còn ở Điều khoản. Link "Đã thông báo Bộ Công Thương" giữ lại, chỉ hiện khi trang Thanh toán của quản trị đã điền đường dẫn |
| Luyện nhanh (app, `/app/bai-tap`) | Ba ô rồi một ô lẻ | Bốn ô một hàng, cả ở điện thoại. "Câu sai" (chỉ có khi có câu sai) là một dòng riêng bên dưới, nên bốn ô không bao giờ bị đẩy xuống hàng |

Sửa thêm vì gặp khi làm:

- **Chữ menu của trang giới thiệu khó đọc trên ảnh sáng.** Đo trên 91 ảnh của ngày: 60 ảnh cho tương phản dưới 4,5:1, thấp nhất 1,9:1 (chữ ngà trên tuyết, trời trắng). Menu nay tự mang một vệt tối phía sau (`.lb-tc-menu::before`), mọi ảnh đạt từ 5:1; cuộn xuống thì vệt mất. Nhãn menu ngắn lại: Ngữ pháp, Bảng giá.
- Trang ngữ pháp và bảng giá có đầu trang chung: logo, Ngữ pháp, Bảng giá, nút vào app.
- Thẻ từ của ảnh ngày ở trang giới thiệu: từ dài ("Sonnenstrahl", "Heißluftballon") nhỏ chữ lại, không còn bị cắt rời một chữ cuối xuống dòng.
- Ảnh sáu chặng: thuộc tính `sizes` tính lại, điện thoại và máy tính thường tải bản 800px (khoảng 1,2 MB cả trang giới thiệu thay vì 3 MB).

## 3. Ở đâu trong code

| Cần gì | Ở đâu |
| --- | --- |
| Sáu chặng: ảnh, câu tiếng Đức, việc, nghĩa, file đọc | `app/Support/Chang.php` |
| Bậc thang ảnh | `resources/views/components/bac-thang.blade.php`, `resources/css/bac-thang.css` (cả hai file CSS dưới đều nạp) |
| Trang giới thiệu | `resources/views/trang-chu-l.blade.php`, `resources/css/trang-chu.css`, `resources/js/trang-chu.ts` (`leoBac`, `nutNghe`, `tuDangDoc`, `daoCau`) |
| Khung trang công khai | `resources/views/layouts/cong-khai.blade.php`, `resources/css/cong-khai.css` (một mục vào riêng của Vite) |
| Mục lục ngữ pháp, tìm, chủ đề | `app/Support/CongKhai/MucLucNguPhap.php`, `CongKhaiController::mucLuc`, `cong-khai/ngu-phap.blade.php`, `_danh-sach-bai.blade.php` |
| Trang một bài | `cong-khai/bai.blade.php`, `_khoi.blade.php`, `CongKhai::bai` (thêm `parts`, `chuong`), `app/Support/CongKhai/ThanBai.php` (mã chương, ghi chú soạn bài) |
| Bảng giá | `cong-khai/gia.blade.php`, `app/Support/Goi/GiaGoi.php` (`kyMacDinh`, `cacDieu`), `lang/{vi,en}/gia.php` |
| Biểu tượng dùng ở Blade | `<x-hinh ten="…">` (hình Lucide, cùng bộ với app) |
| Luyện nhanh | `resources/js/app/screens/luyenTap/BaiTap.tsx` (`COT_NHANH`) |

**Trang ngữ pháp, bài, từ, bảng giá, nguồn không có thẻ `<script>`** (CSP chặt, ETag ổn định, nhớ đệm một giờ). Mọi tương tác là `<details>`, ô chọn với `:has()`, hay form GET. Trang giới thiệu có script nhưng vẫn đủ khi tắt script: chữ hiện sẵn, bậc thang và kỹ năng vẫn chọn được; chỉ nút nghe ẩn đi.

### Tìm và chủ đề ở trang ngữ pháp

- `?thema=<mã>` (tám mã trong `CHU_DE`) hay `?q=<chữ>` (cắt ở 60 ký tự). Trang kết quả có `noindex, follow` và link chuẩn về mục lục. Mã lạ, tham số dạng mảng, chữ rỗng thì như mở mục lục.
- So từng **ý** trong tên bài ("K01A · Sie or du? · Verb position" có hai ý), không dấu, không phân biệt hoa thường. Ý khớp đầu tiên thành tên bài trong kết quả, để người tìm "Dativ" thấy ngay bài nói về Dativ chỗ nào.
- Tên bài phần lớn là tiếng Anh, tiếng Đức nên chữ tiếng Việt, tiếng Anh hay gõ đi qua bảng `DONG_NGHIA` ("mạo từ", "câu phụ", "past tense"…). Nhập bài mới mà một chủ đề ra thừa hay thiếu bài thì sửa mẫu ở `CHU_DE`, thêm ca vào `tests/Unit/MucLucNguPhapTest.php`.
- Tám bài có ý đầu quá chung chung được đặt tên riêng (`TEN_RIENG`).

### File đọc của trang không đăng nhập

Tám câu của trang giới thiệu là file trong kho (`public/am-thanh/*.mp3`, giọng F4 của Giọng Lernbuch), không phụ thuộc thư mục audio của máy chủ. Đổi một câu thì tạo file mới và xoá file cũ: `docs/viec-giong-lernbuch.md` mục 10. Câu của phần Kỹ năng còn có mốc từng từ (`$tuMon` trong `trang-chu-l.blade.php`, mili giây): đổi file thì đo lại mốc.

### Bản bấm thử không cần máy chủ

`design/mau/trang-cong-khai/xuat.mjs` lấy đúng HTML, CSS, script của web đang chạy ở máy rồi gói thành một thư mục file tĩnh (bốn trang, hai tiếng, đủ 216 bài, 114 chữ tìm hay gặp), để người dùng bấm thử trên điện thoại trước khi đưa lên. `thu.js` làm thay phần máy chủ (chuyển trang, tìm, mở bài), `index.html` là khung có thanh đổi trang.

```bash
npx vite build
node design/mau/trang-cong-khai/xuat.mjs http://127.0.0.1:8001 /home/claude/thu-xem   # web ở 8001 có nội dung thật
```

## 4. Luật khi sửa tiếp

1. **Không đưa lại mã chương** (K01…) hay tên chương vào lộ trình của trang giới thiệu. Tên chương đầu chỉ có ở khối cuối trang.
2. **Không ghi người bán ở bảng giá.** Test giữ cả hai tiếng.
3. Mỗi trang đúng một nút màu mơ. Ở bảng giá: đang bán thì là "Mua Premium", chưa bán thì là nút của gói miễn phí.
4. Chữ không nằm trên ảnh: tên cấp đứng trên bậc, câu tiếng Đức đứng cạnh bậc thang. Thêm hay dài thêm câu ở `Chang::CAU` thì soát chữ không đè lên bậc ở mọi bề ngang (test trình duyệt đo cả sáu chặng).
5. Hình nào hiện dần từ dưới lên thì cắt ở vạch đất (`overflow: clip`), đừng để nó đi qua chữ bên dưới lúc đang hiện.
6. Khối Kỹ năng cao như nhau ở mọi kỹ năng và mọi lời nhắn (các lời nhắn xếp chồng một ô, `.lb-tc-nhan`): bấm thì trang không nhảy.
7. Không thêm script vào `layouts/cong-khai.blade.php`.
8. Trong Blade, `@php(…)` một dòng mà đứng trước một khối `@php … @endphp` trong cùng file thì hỏng cả file: viết `@php … ; @endphp`.

## 5. Test

- Pest: `TrangChuLTest` (lộ trình, kỹ năng), `ChangTest` (ảnh, file đọc, bản dịch), `CongKhaiNguPhapTest`, `MucLucNguPhapTest`, `ThanBaiTest`, `BangGiaCongKhaiTest`, `GiaGoiTest`, `CongKhaiNenTest` (không script, không cookie, ETag).
- Vitest: `resources/js/trang-chu.test.ts`, `LuyenTap.test.tsx`.
- Trình duyệt: `giao-dien-l.spec.ts` (sáu chặng bằng chuột, chạm, phím; sáu kỹ năng ở mọi trạng thái; nút nghe), `g5-tuan2.spec.ts` (tìm, chủ đề, phần của bài), `cong-mo-ban.spec.ts` (bảng giá, đúng một nút màu mơ), `trang-chu.spec.ts`.

## 6. Kết quả

- Người dùng duyệt 27/12 06:54 ("đưa lên main"). **Lên `main` và web thật 27/12, bản `ac0464a`** (run 52027894876: php, web, deploy đều đạt; `giam-sat` 4/4).
- Đã xem trên web thật ở vai khách, chỉ xem (1536 px, tiếng Anh): lộ trình sáu bậc, không còn mã K; trang ngữ pháp có ô tìm, tám chủ đề; bảng giá không còn người bán ở cả hai tiếng; bốn ô Luyện nhanh cùng một hàng.
- **Chờ người dùng quyết:** quyền lợi `levels` của gói Free trên web thật mở tới B2 (dữ liệu mẫu trong repo chỉ có A1), nên bậc thang của thẻ Free sáng bốn bậc, còn câu `gia.noiDungFree` ghi cố định "Mọi bài cấp A1 và các bài mẫu". Hoặc đặt lại cấp của gói Free trong trang quản trị, hoặc cho câu chữ đi theo `levels`.
