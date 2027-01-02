# Kế hoạch giao diện: cho người học thấy "AI phân tích miễn phí" trước khi bấm

Cho **phiên Giao diện**. Người dùng 01/01/2027 19:20, kèm ảnh trang từ "die Wolke": bỏ khối "Thêm ví dụ"; lời giải thích AI lưu lại để người sau không mất
lượt; và người học phải biết là được dùng AI miễn phí **trước khi** bấm vào từ đã có lời giải thích.

**Bản mẫu** (bảy khung, chạm từng khung để xem lớn): https://claude.ai/artifact/1ptV3pPrz1tDFYFopQq7sh

**Người dùng 02/01/2027 14:19 chọn phương án 1**, thêm một ý: từ nào miễn phí thì bài **hiện ra sẵn, không phải bấm**, rồi đưa lên `main`. Phiên Nội dung làm luôn cả
giao diện (chỉ lần này). **Đã dựng xong, đã lên `main` và web thật 02/01/2027 (bản `3d9a46d`)**, xem ở vai khách: die Wolke hiện sẵn kèm nhãn; khác kế hoạch dưới đây ở bốn chỗ:

1. Trang từ: bài đã lưu mở sẵn trong khung ngay dưới nghĩa, nhãn "Miễn phí" ở đầu khung; không có hàng bấm để mở. Nhãn chỉ có khi bài đã có từ lúc mở trang, không có ở bài vừa viết xong.
2. Phiên học: thẻ có `ai_explained` thì trả lời xong (hay lật thẻ) là tự tải và hiện bài, không giành tiêu điểm; tải không được thì im lặng và còn nút để bấm.
3. Dấu AI ở danh sách ẩn với trình đọc màn hình và nối vào liên kết bằng `aria-describedby` (`moTaMienPhi`): tên liên kết vẫn chỉ là từ.
4. Màn hẹp từ 360px trở xuống bỏ ô ngôi sao của hàng mời, để chữ không gãy bốn dòng.

Phần máy chủ làm ở nhánh `work/ai-mien-phi` (`docs/viec-giai-thich-chung.md` mục 8). Không có API mới, không có bảng mới.

## Dữ liệu đã có

| Ở đâu | Trường | Nghĩa |
| --- | --- | --- |
| Mọi danh sách từ: `chu-de/{slug}`, `tra-tu`, `tra-chu`, `so-tay`, `bo-the/{id}`, phiên học, điền câu, viết câu | `ai_explained: true` (không có khoá là chưa có) | Từ này đã có bài lưu theo **đúng tiếng giao diện đang dùng**, mở ra không trừ lượt |
| `the/{id}` | `ai_explain: {id, meaning, usage, common_mistakes, examples, reviewed}` | Nội dung bài lưu. `examples` nay **luôn là danh sách rỗng** |
| `toi` | `ai: {state, limit, used, reset_at}` | Còn bao nhiêu lượt: `limit - used`; `limit = -1` là không giới hạn |

"Miễn phí" ở đây là sự thật, không phải lời quảng cáo: máy chủ trả bài lưu mà không hỏi AI, không trừ lượt, kể cả khi người đó đã hết lượt, chưa bật AI hay là
khách xem thử (có test). Vì vậy **chỉ ghi "Miễn phí" khi có `ai_explain` hoặc `ai_explained`**, không suy từ chỗ khác.

**Không giả cảnh AI đang viết** ("AI đang phân tích…", thanh chạy, chữ hiện từng chữ) cho bài đã lưu: bấm là chữ hiện ngay. Cảnh chờ chỉ dành cho lúc AI viết thật.

## Việc 1. Dọn khối "Thêm ví dụ" (làm trước, không cần chờ chọn phương án)

Trên app đang chạy khối này đã tự biến mất vì `examples` rỗng. Dọn nốt mã:

- `components/ai/GiaiThichAi.tsx`: bỏ `ThemViDu`, `viDuThem`, tham số `daCo` của `GiaiThichTrongPhien` và chỗ truyền nó ở `NutGiaiThichTu.tsx`; `lib/ai.ts`: bỏ `examples` khỏi
  kiểu `GiaiThichTu`; `vi.ts`, `en.ts`: bỏ `ai.themViDu`; sửa ca test tương ứng.
- `ai.giaiThichMoTa` đang ghi "Cách dùng, lỗi thường gặp, **ví dụ**": bỏ chữ "ví dụ" (bảng chữ ở dưới đã có câu mới).
- **Chưa bỏ khoá `examples` ở máy chủ**: app cũ còn nằm trong máy người học và đọc `d.examples.filter`. Bỏ sau khi bản app mới đã chạy vài tuần (`GiaiThichTu::KHONG_VI_DU`).

## Việc 2. Trang từ: hàng "AI phân tích từ này" có nhãn giá

`components/ai/GiaiThichAi.tsx` (`KhoiGiaiThichAi`), `screens/TheTu.tsx` (`MeaningTab`).

**Chỗ đặt**: ngay dưới nghĩa, trên mẹo và câu ví dụ. Bây giờ nó nằm cuối tab nên trên điện thoại phải cuộn qua ba câu ví dụ mới thấy.

**Hình**: đúng hàng mời đang có (ô biểu tượng AI, chữ đậm, dòng phụ), thêm nhãn ở cuối hàng. Một hàng cho mọi trạng thái:

| Trạng thái | Nhận biết | Nhãn | Dòng phụ | Bấm thì |
| --- | --- | --- | --- | --- |
| Đã có bài lưu | `the.ai_explain` | **Miễn phí** (nền `tim-tint`, chữ `gp-chu-y`) | Cách dùng, lỗi hay gặp | Mở ngay tại chỗ, **không gọi API** |
| Chưa có, còn lượt | `state = ready`, `limit - used > 0` | 1 lượt (chỉ viền) | Hôm nay còn {n} lượt | Hỏi AI như hiện nay |
| Chưa có, không giới hạn | `ready`, `limit = -1` | không nhãn | Cách dùng, lỗi hay gặp | Hỏi AI |
| Chưa có, hết lượt | `ready`, `limit - used <= 0` | Hết lượt (chỉ viền) | Có lượt mới lúc {gio} | Không hỏi AI; nút `aria-disabled` |
| Chưa khai ngày sinh, chưa đồng ý | `need_birth_date`, `need_consent` | 1 lượt | Cách dùng, lỗi hay gặp | Mở phiếu hai bước như hiện nay |
| AI không mở, chưa đủ tuổi, thẻ tự viết | `hidden`, `underage`, `the.own` | | | Không vẽ hàng (trừ khi đã có bài lưu: vẫn vẽ hàng Miễn phí, trừ thẻ tự viết) |

Nhãn giá ở từ chưa có là thứ làm chữ "Miễn phí" có nghĩa: người học thấy chỗ này tốn một lượt, chỗ kia thì không.

**Mở ra**: hàng thành đầu khung (giữ tên và nhãn, bỏ dòng phụ), nội dung hiện bên dưới trong cùng khung: đoạn nghĩa, đoạn cách dùng, ô cam "Lỗi thường gặp", dòng
"Nội dung do AI viết, có thể có sai sót." và nút Báo lỗi. Bản đã duyệt (`reviewed`) thì không có dòng đó. Bấm lại thì đóng. Sang từ khác thì về trạng thái đóng.

Bài vừa được AI viết xong thì mở sẵn. Từ lần sau, từ đó có nhãn Miễn phí với mọi người.

**Bàn phím, trình đọc màn hình**: hàng là `<button aria-expanded>`; tên đọc gồm cả nhãn ("AI phân tích từ này, miễn phí"). Mở ra thì tiêu điểm ở lại nút.

**Trong phiên học** (`GiaiThichTrongPhien`, `NutGiaiThichTu.tsx`): cùng chữ và nhãn. Thẻ có `ai_explained` thì nút ghi "Miễn phí"; bấm vẫn gọi `POST ai/giai-thich-tu` như cũ, máy chủ trả
bài lưu ngay. Ở `nenTuGiaiThich`: thẻ có `ai_explained` thì tự mở khi trả lời sai dù đã hết lượt, vì không tốn lượt.

## Việc 3. Danh sách từ: dấu AI cạnh từ xem miễn phí

`components/chuDe/OTu.tsx`, `components/theTu/DongThe.tsx` (Tra từ, Sổ tay, Bộ thẻ).

- Từ có `ai_explained`: biểu tượng AI (`Sparkles`, 17px, màu `lua`) ngay sau từ, `role="img"`, `aria-label` "AI phân tích miễn phí". Không thêm chữ "Miễn phí" ở từng dòng: sau này nhiều từ có dấu,
  chữ lặp lại sẽ rối.
- Trên đầu danh sách một dòng chú thích, chỉ khi danh sách đang hiện có ít nhất một từ như vậy: biểu tượng + "Từ có dấu này: **AI phân tích miễn phí**".
- Không đặt dấu ở thẻ đang học (mặt trước thẻ), đề thi, bài tập: ở đó người học đang tự nhớ.

## Chữ

| Khoá gợi ý | Tiếng Việt | Tiếng Anh |
| --- | --- | --- |
| `ai.phanTich` | AI phân tích từ này | AI explains this word |
| `ai.phanTichMoTa` | Cách dùng, lỗi hay gặp | Usage and common mistakes |
| `ai.mienPhi` | Miễn phí | Free |
| `ai.motLuot` | 1 lượt | 1 request |
| `ai.conLuotHomNay` | Hôm nay còn {n} lượt | {n} AI request left today \|\| {n} AI requests left today |
| `ai.hetLuot` | Hết lượt | None left |
| `ai.coLuotMoiLuc` (đã có) | Có lượt mới lúc {gio} | (giữ câu đang có) |
| `ai.dauMienPhi` | AI phân tích miễn phí | Free AI explanation |
| `ai.chuThichDau` | Từ có dấu này: {dam} | Words with this mark: {dam} |

## Test

- Trang từ: có `ai_explain` thì hàng đóng có nhãn Miễn phí, bấm hiện chữ ngay, **không có lần gọi API nào**; người `hidden`, khách, người hết lượt đều thấy và mở được.
- Từ chưa có: nhãn 1 lượt và số lượt còn; hết lượt thì không gọi AI; `limit = -1` không có nhãn; viết xong thì nhãn đổi thành Miễn phí và số lượt giảm một.
- Danh sách: dấu chỉ ở từ có `ai_explained`; không từ nào có thì không có dòng chú thích; đổi tiếng giao diện thì dấu theo dữ liệu mới.
- Trình duyệt (`tests/e2e/ai.spec.ts`, `ban-phim-g2.spec.ts`): ca "dreißig" nay phải bấm mở mới thấy chữ; đi hết bằng bàn phím; 390px và máy tính, sáng và tối, không tràn ngang; nhãn đạt tương phản
  (`gp-chu-y` trên `tim-tint` đo được 6,9:1).

## Nếu người dùng chọn phương án khác

- **Phương án 2, hé một câu**: khối ở cuối tab như bây giờ, hiện câu đầu, câu sau mờ dần, nút viền "Đọc hết, miễn phí". Không có dấu ở danh sách (bỏ việc 3).
- **Phương án 3, mở sẵn**: giữ như đang chạy, thêm nhãn "Miễn phí" cạnh tên khối. Không có dấu ở danh sách. Ít việc nhất, nhưng người học không biết trước khi mở từ.
- Cả hai vẫn làm việc 1 và bảng trạng thái của từ chưa có ở việc 2.
