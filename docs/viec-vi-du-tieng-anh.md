# Câu ví dụ trên thẻ hiện bản dịch tiếng Anh

Viết 21/12/2026 (Fable) cho Opus. Nhánh `work/vi-du-tieng-anh` (từ `main` `7e0d43d`). Người dùng 21/12 23:41 gửi ảnh màn học: câu ví dụ "Ich hätte gern hundert Gramm Wurst." không có dòng dịch.

**Nguyên nhân (đã tìm, không dò lại):** dữ liệu có đủ: cả 15.818 câu ví dụ của Wortschatz V6 đều có bản tiếng Anh, lưu ở `card_examples.translations = {"en": …}`, API đã trả `example.translations`. Màn hình chỉ hiện bản **tiếng Việt** (`langs.vi && example.translations.vi`), mà dữ liệu Đức–Anh không có tiếng Việt. Chỉ sửa app, không đổi máy chủ, không migration.

**Ảnh minh hoạ: không làm ở file này.** Dữ liệu ảnh do phiên Ảnh thẻ từ làm (`docs/ke-hoach-anh-tu-vung.md`, đã nạp ảnh vào `cards.image`); phần hiện ảnh trên thẻ là đợt 14 của phiên Giao diện L (`docs/viec-giao-dien-l.md` dòng "Đợt 14"), đang chờ người dùng duyệt cách hiện. Không đụng tới.

## Cách làm cho ít tốn token

Đầu lượt đọc `docs/phoi-hop.md` trên `origin/main` (bốn file dưới đây đã được phiên Giao diện L nhả 17/12; nếu nay có phiên đang giữ thì ghi yêu cầu, không sửa). Chỉ đọc đúng các dòng ghi ở bảng. Kiểm tại chỗ: `npx tsc --noEmit -p .`, `npx eslint <file>`, `npx vitest run --maxWorkers=1 <file test>`; rồi đẩy nhánh, `python3 tools/ci/xem_ci.py --cho`. Lên `main`: hỏi người dùng.

| # | Việc | File | Đọc |
| --- | --- | --- | --- |
| 1 | Hàm chọn bản dịch câu ví dụ | `resources/js/app/lib/luyen.ts` (+ `luyen.test.ts`) | dòng 95–118 (`nghiaChinh`, `cacNghiaHien`) |
| 2 | Thẻ học | `screens/hoc/CardL.tsx` dòng 64–73; `screens/Hoc.tsx` quanh dòng 388 | |
| 3 | Các chế độ luyện | `screens/hoc/PhienLuyen.tsx` dòng 226–232 và 606 | |
| 4 | Trang một thẻ | `screens/TheTu.tsx` quanh dòng 400 | |
| 5 | Test | file test cạnh từng màn | |

## 1. Hàm `dichViDu`

`dichViDu(translations, langs): { lang: NgonNguNghia; chu: string }[]`, cùng luật với `cacNghiaHien` của nghĩa:

- các tiếng đang bật (`langs[l]`) mà câu có bản dịch, theo thứ tự hiện nghĩa;
- không tiếng nào đang bật có bản dịch, nhưng người học có bật ít nhất một tiếng: lấy **một** bản theo thứ tự ưu tiên của `nghiaChinh` (để thẻ Đức–Anh vẫn có dòng dịch khi người học chỉ bật tiếng Việt, giống cách nghĩa của thẻ đang hiện "sausage; cold cuts");
- tắt hết tiếng: rỗng (người học đang tự kiểm, không lộ nghĩa).

## 2–4. Dùng ở các màn

Thay các chỗ `langs.vi && example.translations.vi` bằng vòng qua `dichViDu(...)`: mỗi bản một dòng `text-ink-2`, có `lang={l}`, tiếng Trung thêm `font-zh` như dòng nghĩa. Giữ nguyên bố cục, cỡ chữ, vị trí nút nghe. `TheTu.tsx` đang lọc theo `langs[l]` cho từng câu: đổi sang cùng hàm để có luật dự phòng. Chế độ luyện nào đang giấu bản dịch trước khi trả lời thì giữ nguyên lúc giấu (chỉ đổi phần chọn tiếng).

## 5. Test

- `luyen.test.ts`: bật vi, câu chỉ có en → một dòng en; bật vi và en, câu có cả hai → hai dòng đúng thứ tự; bật en, câu chỉ có vi → dòng vi; tắt hết → rỗng; `translations` rỗng → rỗng.
- Mỗi màn một ca: thẻ có ví dụ chỉ có `en`, người học mặc định (bật vi) → thấy câu tiếng Anh có `lang="en"`; tắt hết nghĩa → không thấy.
- e2e: không thêm (dữ liệu thử của e2e có ví dụ tiếng Việt; các ca cũ phải còn xanh).

## Ghi chú khi làm

(ghi chỗ làm khác ở đây)
