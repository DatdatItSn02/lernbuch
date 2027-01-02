# Kế hoạch giao diện: bài đọc chỉ tô từ khó, chạm mới hiện nghĩa

Cho **phiên Giao diện**. Người dùng 02/01/2027 17:17 chọn **phương án 1** và giao phần giao diện cho phiên này. Lý do và số đo: `docs/viec-tu-kho-bai-doc.md`.

**Bản mẫu**: https://claude.ai/artifact/QQLFeAZMNxce8W9amJRbsG, hàng đầu (khung 1a, 1b, 1c). Khung 2 và 3 không làm.

**Máy chủ và dữ liệu đã xong** (nhánh `work/doc-tu-can-biet`): 2.481 chỗ ở 113 bài, chọn tay, khoảng 20 đến 25 chữ một chỗ. Không có bảng mới. Bắt đầu làm khi nhánh đó đã lên `main`.

## Dữ liệu

`GET /doc/{id}`, mỗi mục của `glossary` vẫn có `de`, `en` (đã theo tiếng giao diện), `def?`, `focus?`. Mục nào được tô thì có thêm:

| Trường | Ví dụ | Dùng làm gì |
| --- | --- | --- |
| `mark.p` | `2` | số thứ tự đoạn trong `paragraphs` (từ 0) |
| `mark.at` | `[[16, 23], [28, 35]]` | các mảnh `[đầu, cuối)` theo ký tự trong đoạn, dùng thẳng với `slice`; cụm bị tách có nhiều mảnh |
| `mark.text` | `bleiben … stecken` | chữ trong bài |
| `head` | `bleiben … stecken` | chữ lớn đầu thẻ nghĩa (`de` đã dọn dấu thừa) |
| `base?` | `stecken bleiben` | nguyên mẫu, chỉ có khi khác chữ trong bài |
| `card?` | `{id, starred}` | từ điển có đúng từ đó (947 chỗ); không có thì không có nút lưu và link |

Máy chủ bảo đảm: vị trí khớp chữ của đoạn (bài bị sửa ở quản trị thì `mark` tự mất), các chỗ không chồng nhau, không nằm trong tiêu đề phụ, chỗ nào cũng có nghĩa.

`GET /tra-chu/co-nghia?cau[]=…` (tối đa 12 câu, mỗi câu 600 ký tự) → `data: [[1, 3], …]`: mỗi câu là thứ tự (từ 0) của các **chữ** bấm vào thì có nghĩa, đếm đúng như `tachChu` với `laTu`. Chữ không có trong danh sách là chữ không có nghĩa.

## Việc 1. Chỗ tô trong bài

`components/CauBamDuoc.tsx` (thêm prop, ví dụ `to: {at, muc}[]`; có prop này thì chỉ các chỗ đó chạm được), `screens/doc/BaiDoc.tsx` (`CacTrang`: lọc `glossary` theo `mark.p`, truyền xuống; cả chặng Bài đọc lẫn cột bài ở chặng Câu hỏi), `lib/doc.ts` (`MucTuDoc`).

- Chữ không được tô là chữ thường: không `button`, không đổi màu khi rê, bôi đen và chép được.
- Chỗ tô: nền `tim-tint`, gạch dưới 2px màu `nhan`, bo 3px ở trên, **không thêm đệm ngang** (đệm ăn mất khoảng trắng giữa hai chữ). Đang mở: nền `nhan`, chữ `on-nhan`. Một cụm nhiều mảnh thì mọi mảnh đổi màu cùng lúc, kể cả khi rê chuột.
- Dùng `<span role="button" tabIndex>` chứ không `<button>`: nút không xuống dòng được giữa cụm ("an die Reihe" ở điện thoại). Enter và Space phải chạy như nút.
- Một cụm là một chỗ dừng: mảnh đầu có `role="button"` và `aria-label` là `mark.text`; mảnh sau là `span` thường có `onClick`. Giữ cách đi bằng mũi tên trái, phải, Home, End đang có, nhưng nhảy giữa các chỗ tô.
- Câu đang nghe và câu chứng minh vẫn tô `but-da` như cũ; chỗ tô nằm trong đó giữ gạch dưới, nền nhường cho `but-da`.
- Dấu câu dính liền sau chữ không xuống dòng riêng (đang có, giữ nguyên).

## Việc 2. Thẻ nghĩa

Dùng lại khung, vị trí, cách đóng của `TheTraChu` (bấm ra ngoài, Esc, cuộn quá 80px), nhưng **không gọi mạng**: mọi chữ đã có trong mục, nên không có trạng thái đang tra hay không có nghĩa.

1. `head` (Display, `text-headline`), `lang="de"`.
2. Có `base` thì một dòng nhỏ: "Nguyên mẫu: stecken bleiben". Bản mẫu vẽ ngược (nguyên mẫu ở trên): làm theo dòng này, vì nghĩa viết cho đúng chữ trong bài.
3. Vạch kẻ, rồi `en` với `lang={tiengDich(m.en)}`. Chỉ một tiếng; dòng tiếng Anh thứ hai của bản mẫu không có trong dữ liệu. Có `def` thì thêm một dòng nhỏ tiếng Đức.
4. Nút nghe `head` (`useNghe`, bỏ dấu "…" trước khi đọc). Có `card` và không phải khách: nút "Lưu vào sổ tay" như `batSao` đang có, và `head` là link mở thẻ.

Chữ mới: `doc.nguyenMau` "Nguyên mẫu: {tu}" / "Base form: {tu}". Các chữ khác dùng lại khoá `theTu.*`.

## Việc 3. Bài không có chỗ tô, và các chỗ khác đang bấm từng chữ

Bài tự tạo ở quản trị, lời thoại (`screens/nghe/LoiThoai.tsx`), câu ví dụ (`components/theTu/OViDu.tsx`), chép chính tả (`ChepChinhTa.tsx`), câu chứng minh (`CauHoiTungCau.tsx`): không có bảng từ nên **không tô gì**, nhưng chỉ chữ có nghĩa mới bấm được.

- Gọi `/tra-chu/co-nghia` cho các câu đang hiện (gộp nhiều câu một lần, `useApi` nhớ lại). Chưa có kết quả hay lỗi mạng: cả câu là chữ thường, không báo lỗi.
- Chữ bấm được: giữ kiểu rê chuột và thẻ tra đang có.

## Test cần có

- Vitest: chữ ngoài chỗ tô không phải nút; chạm mảnh thứ hai của cụm cũng mở đúng thẻ và cả hai mảnh đổi màu; không có lời gọi `/tra-chu`; có và không có `base`, `card`, `def`; khách không thấy nút lưu; mũi tên nhảy giữa chỗ tô; `glossary` cũ không có `mark` (bản nhớ trong máy) không vỡ màn; câu không có chỗ tô dùng `co-nghia`, lỗi mạng thì im lặng. Sửa các ca của `CauBamDuoc.test.tsx`, `BaiDoc.test.tsx`, `BaiDocLernweb.test.tsx` đang bấm chữ bất kỳ.
- e2e `doc-lernweb.spec.ts`: bài mẫu `lesen-a1-01` có bốn chỗ tô, một cụm tách "hat … dabei" (`tests/fixtures/lernweb/lesen/tu-kho.json`); chụp cả bản tối, 320px, tiếng Anh.
- Soát sáu câu ở `DESIGN.md`. Đưa lên `main` thì hỏi người dùng.

## Đã làm (02/01/2027, nhánh `work/may-ao`)

- **Việc 1, 2**: `components/CauToTu.tsx` (đoạn có chỗ tô và thẻ nghĩa `TheTuKho`), tách khỏi `CauBamDuoc` vì hai bên khác nhau ở mọi bước, kể cả việc gọi mạng. Khung thẻ, cách đóng, chỗ đặt dùng chung: `components/KhungTheChu.tsx`. Lưu vào sổ tay thì mọi chỗ tô của từ đó trong bài đổi theo.
- **Việc 3**: `lib/coNghia.ts` gộp các câu đang hiện vào một lần gọi, nhớ tới khi tải lại app; đoạn dài hơn 600 ký tự cắt khúc theo chữ; địa chỉ không quá 6.000 ký tự vì Apache từ chối địa chỉ hơn 8 KB. Lời thoại xin trước cả bài, để đổi câu không phải chờ.
- **Khác kế hoạch**: khách vẫn có link mở thẻ từ (như thẻ tra cũ), chỉ không có nút lưu. Mũi tên đi giữa các chỗ tô của một đoạn, sang đoạn khác bằng Tab (như trước).
- **Giọng đọc**: nút nghe đọc `head` bỏ dấu "…". `NoiDungDoc::baiDoc` xuất thêm chữ này; file mới có sau khi chạy `giong-doc` `tao` rồi `chep`, chưa có thì giọng của máy đọc.
- **Chưa đụng**: câu ở trang giới thiệu "Trong bài đọc, chạm từ nào là thấy nghĩa của từ đó." nay không còn đúng hẳn; trang này chỉ sửa khi người dùng nói.
