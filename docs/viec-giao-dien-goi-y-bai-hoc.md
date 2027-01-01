# Kế hoạch giao diện: gợi ý trong bài học

Cho **phiên Giao diện**. Người dùng 01/01/2027 01:07 chia việc: phiên Nội dung chỉ làm hệ thống và dữ liệu, mọi phần giao diện do phiên Giao diện làm
theo file này. Phần máy chủ và dữ liệu đã có trên `main` (01/01/2027): các API có sẵn được thêm trường, không có API mới, không có bảng mới.

**Bản mẫu** (bảy khung, chạm từng khung để xem lớn): https://claude.ai/artifact/MGSVDkCiS9qKBVFxYx1dDP

Bản mẫu là gợi ý của phiên Nội dung về **chỗ đặt và lượng chữ**, không phải bản vẽ cuối. Hình thức theo `DESIGN.md`; nếu làm khác bản mẫu thì cho người
dùng xem trước khi lên `main`.

## Luật chung cho mọi việc

- Trường nào không có trong JSON thì **không hiện gì**: không khung rỗng, không câu "chưa có gợi ý".
- Chữ đã theo tiếng giao diện sẵn (`vi` hoặc `en`), không cần dịch ở app. Chữ tiếng Đức luôn có `lang="de"`.
- Người dùng muốn ít chữ. Không thêm câu dẫn, không ghi số lượng. Tiêu đề lấy đúng chữ ở bảng cuối.
- Không thêm nút màu mơ thứ hai trên màn.
- Mỗi việc làm riêng được, lên `main` riêng được. Thứ tự dưới đây là thứ tự ích lợi cho người học.

## Việc 1. Xem lại hội thoại khi làm bài tập (283 nhóm câu)

Bây giờ câu "Linh würde eine Weltreise machen. Richtig oder falsch?" hỏi về hội thoại của bài, nhưng màn làm bài không có cách mở lại hội thoại đó.

**Dữ liệu.** Câu trong `GET bai-tap/phien` và `GET bai-tap/tai/{bo}` có thêm `refs`:

```json
"refs": { "dialog": "K20.S01.B02" }
```

Khoá là `dialog` (hội thoại) hoặc `text` (bài đọc), có câu có cả hai. Giá trị là mã khối. Nội dung lấy từ API có sẵn: `K20.S01.B02` →
`GET khoa-hoc/K20/S01`, rồi tìm trong `data.blocks` khối có `code` bằng mã đó, `body` là markdown như bước Hội thoại đang vẽ. Trong trình học từng bước
(`/khoa-hoc/K20/S01/hoc`) phần này đã tải sẵn, không gọi lại.

**Màn.** `screens/luyenTap/ChayBai.tsx` (dùng chung cho bài tập và bước Bài tập của trình học), kiểu ở `lib/` của bài tập.

- Điện thoại: nút viền "Xem lại hội thoại" nằm trong phần đầu tối, ngay dưới câu hỏi. Bấm thì tấm trượt lên từ dưới, câu hỏi vẫn thấy ở trên. Đóng bằng
  dấu X, nút "Về câu hỏi", phím Esc, nút Quay lại của máy. Đóng xong tiêu điểm về nút vừa bấm.
- Máy tính (từ 56rem): hội thoại là cột trái, câu hỏi cột phải, không cần nút.
- Các câu liền nhau có cùng `refs`: tấm hay cột giữ nguyên chỗ đang cuộn.
- Vẽ hội thoại bằng thành phần của bước Hội thoại (`hocBai/BuocHoiThoai.tsx`), có nút nghe từng câu.

**Trường hợp lỗi.** Chương khoá với gói (403) hay mất mạng: nút hiện dòng lỗi ngắn có Thử lại, vẫn làm bài được. Đáp án câu đang làm không được mất khi mở, đóng.

**Không làm** ở bài tự kiểm cuối chương và trong đề thi: `refs` không có ở đó, đừng tự suy ra.

**Test.** Có `refs` thì có nút; không có thì không; mở rồi đóng còn nguyên đáp án đã chọn; 403 và mất mạng; có cả `dialog` và `text` thì hai nút.

## Việc 2. Tóm tắt ở đầu bài ngữ pháp (216 bài, 224 thẻ)

**Dữ liệu.** `GET ngu-phap/{slug}` có thêm `cards`:

```json
"cards": [{ "title": "Mong muốn ở hiện tại", "rule": "Hätte gern diễn tả điều đang muốn có. …",
            "examples": [{ "de": "Ich hätte gern mehr Zeit für meine Familie.", "gloss": "Tôi muốn có nhiều thời gian hơn cho gia đình." }] }]
```

212 bài có một thẻ, bốn bài có hai đến bốn thẻ. Thẻ có một đến ba ví dụ. `rule` dài nhất chừng 220 ký tự, là chữ trơn (không có markdown).

**Màn.** Trang bài ngữ pháp và bước Ngữ pháp của trình học. Một khung "Tóm tắt" trước mục 1; trên máy tính là mục đầu trong cột bên trái. Mỗi ví dụ có nút nghe.
Bản mẫu vẽ `rule` thành ba dòng ngắn để dễ nhìn; dữ liệu thật là một đoạn văn, hãy vẽ đúng đoạn văn. Bài nhiều thẻ thì các thẻ nối nhau trong cùng khung, có `title`; bài
một thẻ thì không cần hiện `title`.

**Test.** Có thẻ, không có thẻ, bài bốn thẻ (`lw-k01c-grammatik`), tiếng Anh và tiếng Việt.

## Việc 3. Điền câu có bài ngay từ ngày đầu (60 câu)

Bây giờ ô Điền câu ở Kỹ năng mở ra "Chưa có câu nào để điền." với người mới.

**Dữ liệu.** `GET bai-tap/dien-cau` khi `data` rỗng thì trả thêm `quick`, mười câu theo cấp đang lọc hoặc trình độ của người học:

```json
{ "data": [], "quick": [{ "id": "a1-02", "level": "A1", "sentence": "Wir treffen uns ____ Samstag um halb zehn …",
  "options": ["im", "am", "um"], "correct": 1, "feedback": "Am đi với ngày. Um đi với giờ. …" }] }
```

**Màn.** `DienCau` trong `screens/luyenTap/LamBai.tsx`: có `quick` thì chạy bằng `ChayBai` như câu trắc nghiệm, `feedback` hiện ở chỗ lời giải thích. Trả lời xong,
chữ đúng điền vào chỗ trống. **Không gửi kết quả lên máy chủ**: các câu này không phải thẻ của người học, không tính vào ôn tập. Không thêm ô mới ở màn Kỹ năng.

**Test.** `data` rỗng có `quick`; `data` có câu thì như cũ; làm hết mười câu không có lời gọi `POST`; làm lại câu sai.

## Việc 4. Gợi ý dàn ý cho Nói và Viết (30 đề nói, 32 đề viết, A1 và A2)

**Dữ liệu.** `GET noi/{id}` và `GET viet/{id}` có thêm `plan`; `example` chỉ có ở đề nói:

```json
"plan": { "text": "Tả nơi ở hiện tại và người ở cùng trước khi nói điều bạn mong muốn.", "example": "Ich wohne in einer WG, aber …" }
```

**Màn.** `screens/noi/BaiNoi.tsx`, `NoiDai.tsx` và màn làm bài viết. Một dòng gập "Gợi ý dàn ý" cạnh "Tiêu chí chấm" và "Xem bài mẫu", **gập sẵn** như luật 31/12.
Bản mẫu tách thành hai dòng đánh số; dữ liệu thật là một đoạn, vẽ đúng đoạn. `example` có nút nghe.

**Không hiện trong trình thi** (`/de-luyen/:id/thi`).

**Test.** Có và không có `plan`; đề viết không có `example`; trong trình thi không hiện.

## Việc 5. Điều cần tìm khi đọc (100 bài)

**Dữ liệu.** `GET doc/{id}` có thêm `focus`, một hoặc hai câu ngắn: `"focus": "Ai đang học gì? Chuyện gì xảy ra với cà phê?"`.

**Màn.** `screens/doc/BaiDoc.tsx`, chặng Bài đọc, ngay trên đoạn đầu. Không hiện ở chặng Từ vựng và Câu hỏi. Người dùng 30/12 đã bỏ dòng mục tiêu (`objective`) ở màn này vì nhiều
chữ, nên giữ khung này thật gọn: một tiêu đề nhỏ và một câu.

**Test.** Có và không có `focus`; chỉ hiện ở chặng Bài đọc.

## Việc 6. Lối vào "Bắt đầu từ số 0" cho người chưa biết gì

Bộ bài tập `bat-dau` (10 bài ngắn, 20 câu: chào hỏi, đánh vần, ei và ie, ö, z, ch, mạo từ, chia động từ, trật tự câu) đã có và chạy được ở
`/bai-tap/lam?bo=bat-dau`, nhưng đang nằm sâu trong Bài tập → A1 → Tổng hợp.

**Màn.** Một dòng "Bắt đầu từ số 0" ở đầu lộ trình A1, trước chương 1. Tiến độ: bộ có `slug` là `bat-dau` trong `sets` của `GET bai-tap` (`done`, `count`). Làm xong
thì nút cuối đưa sang chương 1. Người chọn trình độ từ A2 thì không hiện. Ở màn làm bài, bảng "Neu / A / B" là phần dạy của mỗi bài: nên có nút nghe từng dòng.

**Test.** A1 thì có, A2 thì không; làm xong thì sang chương 1.

## Việc 7. Đóng vai và viết sau hội thoại đời thường (17 bài nghe)

**Dữ liệu.** `GET nghe/{id}` của các bài này có thêm `talk`:

```json
"talk": { "you": "Thanh", "write": "Hỏi lại tên người đối diện.", "example": "Und wie heißen Sie?" }
```

**Màn.** Bài có `talk` thì thêm chặng "Đóng vai": máy đọc câu của người kia, tới câu của `you` thì dừng, ẩn câu đó, người học tự nói rồi bấm hiện câu. Không chấm điểm,
không ghi âm gửi đi. Cuối chặng là việc viết `write`, một ô nhập và nút xem `example`.

**Test.** Có và không có `talk`; dừng đúng trước câu của người học; bấm hiện câu rồi đi tiếp.

## Việc 8. Nhãn của bài đọc ngắn

Kiểu `article` nay gồm cả tin nhắn, thông báo, rao bán: đổi nhãn "Bài báo" (`doc.baiBao`) thành "Bài viết", tiếng Anh giữ "Article" hoặc "Short text".
Bài `minutes` là 1 chỉ có một câu hỏi: cân nhắc mở thẳng chặng Bài đọc thay vì Từ vựng.

## Chữ mới (thêm vào `vi.ts`, `en.ts`)

| Chỗ | Tiếng Việt | Tiếng Anh |
| --- | --- | --- |
| Nút xem hội thoại | Xem lại hội thoại | Read the dialogue again |
| Nút xem bài đọc | Xem lại bài đọc | Read the text again |
| Nút đóng tấm | Về câu hỏi | Back to the question |
| Khung ngữ pháp | Tóm tắt | In short |
| Nói, Viết | Gợi ý dàn ý | Plan your answer |
| Bài đọc | Đọc để tìm | What to look for |
| Lộ trình A1 | Bắt đầu từ số 0 | Start from zero |
| Chặng của bài nghe | Đóng vai | Role-play |

## Trước khi giao

1. Soát sáu câu ở `DESIGN.md` mục "Luật thiết kế từ 23/12/2026"; xem ở 390px và 1280px, bản tối, cỡ chữ lớn, cả hai tiếng.
2. Thử ở vai khách (web thật tắt đăng nhập nên ai cũng là khách): `tests/e2e/khach.spec.ts`.
3. Câu tiếng Đức mới có nút nghe (ví dụ của `cards`, `example` của `plan`) cần file giọng. Lấy chữ qua `lib/gomGiong.ts` rồi nhắn ở `docs/phoi-hop.md` mục "Yêu cầu":
   phiên Nội dung sẽ tạo và chép giọng. Chưa có file thì nút nghe dùng giọng của máy như bây giờ.
4. Hỏi người dùng trước khi đưa lên `main`.
