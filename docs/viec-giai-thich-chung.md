# Lời giải thích AI lưu chung cho mọi người

Viết và làm 26/12/2026, nhánh `work/giai-thich-chung`. Người dùng xem ảnh rồi trả lời 26/12 23:59: "bỏ phần nguồn ở cuối sau đó đẩy lên main" (có đổi màn hình, có một migration).

## 1. Người dùng yêu cầu gì

26/12, 22:05, kèm hai ảnh chụp trang từ "die Eltern" (giao diện tiếng Anh): "Chức năng explain ai. Sau khi người dùng ấn thì hãy lưu nội dung AI trả lời của từ đó vào hệ thống để sau này không tốn token để explain lại và người khác có thể xem được. Và phần explain ai hãy đưa nó hiện chung trong tab meaning and examples (lưu ý phải chú ý giao diện đặc biệt UXUI trên cả pc và điện thoại)".

Trước việc này: câu trả lời chỉ nằm ở bộ nhớ đệm `ai_cache` 90 ngày, khoá theo trình độ của người bấm (năm trình độ là năm lần hỏi cho một từ); mở lại trang phải bấm lại; người không dùng được AI không thấy gì; và nằm ở tab "Hỏi AI" riêng.

## 2. Luật

1. **Một thẻ, một tiếng giao diện, một bản** (bảng `card_ai_explanations`, khoá `card_id` + `lang`). Người bấm bằng giao diện tiếng Anh thì lưu bản tiếng Anh, giao diện tiếng Việt lưu bản tiếng Việt.
2. **Đã có bản thì trả ngay**: không hỏi AI, không trừ lượt, không ghi `ai_requests`, không qua cổng AI. Người chưa bật AI, chưa khai ngày sinh, khách xem thử đều đọc được.
3. **Chưa có** thì đi đủ tám chặng của `HoiAi` như mọi chức năng AI, rồi lưu. Tốn một lượt của người bấm đầu tiên.
4. **Viết theo cấp của thẻ**, không theo trình độ của người bấm: nhiều người cùng đọc một bản.
5. **Thẻ đổi từ hay nghĩa** (`src_hash` khác) thì bản chưa duyệt hết hiệu lực, lần bấm sau AI viết lại, đè bản cũ. Bản quản trị đã duyệt thì giữ.
6. **Hai người bấm cùng lúc**: người sau chờ tối đa 20 giây rồi dùng luôn bản của người trước (`Cache::lock`), không hỏi AI hai lần.
7. **Không ghi ai đã bấm.** `created_by`, `updated_by` chỉ là nhân viên sửa ở trang quản trị.
8. **Thẻ tự viết** của người học không dùng AI, như trước.

## 3. Máy chủ

| Cần gì | Ở đâu |
| --- | --- |
| Đọc, hỏi, lưu | `app/Support/Ai/GiaiThichTu.php`: `lay()` (một thẻ), `coSan()` (nhiều thẻ, một truy vấn), `hoi()` (người học bấm) |
| Bảng | migration `2027_07_13_000001_loi_giai_thich_ai.php`, model `CardAiExplanation` |
| API | `GET noi-dung/the/{id}` thêm `ai_explain` `{id, meaning, usage, examples, common_mistakes, reviewed}`, chỉ khi đã có; `GET/POST` phiên học: thẻ có `ai_explained: true`; `POST ai/giai-thich-tu` trả thêm `id`, `reviewed` |
| Báo lỗi | loại mới `card_ai` (`App\Support\HoTro\BaoLoi`), mã là mã của lời giải thích; trang Báo lỗi có nút mở đúng trang sửa |
| Quản trị | "Lời giải thích AI" (`/admin/giai-thich-ai`, nhóm Nội dung): tìm theo từ, lọc theo trạng thái và tiếng, sửa, duyệt, duyệt nhiều dòng, xoá |
| Giọng Lernbuch | `NoiDungDoc::viDuAi()`: câu ví dụ AI viết đi vào lần tạo file giọng kế tiếp; trước đó đọc bằng giọng của máy |

Sửa chữ ở trang quản trị thì tính là đã duyệt. Bản đã duyệt hiện cho người học không còn nhãn AI và câu "AI viết, có thể sai". Xoá là xoá thật, kèm mục `ai_cache` của câu trả lời đó, nên lần bấm sau nhận bản viết mới chứ không phải bản vừa xoá.

## 4. Màn hình

- **Trang thẻ từ còn ba tab** (Nghĩa và ví dụ, Ngữ pháp, Ghi chú). Tab "Hỏi AI" bỏ; trò chuyện với AI vẫn ở trang Hỏi AI.
- **Chưa có bản nào**: một dòng "Giải thích từ này" ở cuối tab Nghĩa, sau nghĩa, mẹo, câu ví dụ và ghi chú. Chỉ hiện với tài khoản dùng được AI. Còn từ 5 lượt trở xuống thì dòng phụ nói còn mấy lượt.
- **Bấm**: khung chờ hiện đúng chỗ đó, chữ về thì mờ dần vào. Chưa khai ngày sinh hay chưa đồng ý thì hai bước đó mở trong phiếu, xong là AI viết luôn, không phải bấm lại.
- **Đã có bản**: hiện sẵn khi mở thẻ. Đoạn nghĩa và cách dùng, ô cam "Lỗi hay gặp", "Thêm ví dụ" (cùng kiểu ô câu của thẻ, có nút nghe, bấm từng chữ để tra; câu nào trùng câu của thẻ thì bỏ), cuối cùng là "AI viết, có thể sai." và nút Báo lỗi.
- **Dòng nguồn ở cuối tab đã bỏ** ("Phiên âm: Wiktionary, CC BY-SA 4.0"; người dùng 26/12 23:59). Giấy phép CC BY-SA vẫn đòi ghi công, nên phần ghi công nằm ở trang Nguồn và giấy phép (`/{tieng}/quellen`), link ở Cài đặt, Trợ giúp (nay luôn có, trước chỉ có khi web bật giọng Lernbuch) và ở Điều khoản. Đừng bỏ link đó.
- **Máy tính** (từ `56rem`): cột trái (từ, ảnh, nút nghe) đứng yên khi cuộn, vì cột phải nay dài hơn.
- **Trong phiên học**: nút phụ "Giải thích từ này" sau khi lật thẻ hay trả lời; thẻ đã có bản lưu thì ai cũng thấy nút, bấm là có ngay.

Code: `components/ai/GiaiThichAi.tsx` (`KhoiGiaiThichAi`, `GiaiThichTrongPhien`), `components/ai/NutGiaiThichTu.tsx`, `components/theTu/{OViDu,PhieuBaoLoi}.tsx`. `screens/ai/TabHoiAi.tsx` đã xoá.

## 5. Test

- Pest: `GiaiThichChungTest` (người đầu tốn lượt, người sau không; người không dùng AI, khách; khoá khi bấm cùng lúc; đổi nghĩa thì viết lại; bản đã duyệt giữ; hỏng khuôn; phiên học), `GiaiThichAiQuanTriTest`, `AiGiaiThichTuApiTest`, `BaoLoiQuanTriTest`.
- Vitest: `components/ai/GiaiThichAi.test.tsx`, `lib/ai.test.ts`.
- Trình duyệt: `ai.spec.ts` (ba ca), `ban-phim-g2.spec.ts`, `hoi-ai.spec.ts`, `quan-tri.spec.ts`. Lời giải thích lưu chung nên **mỗi ca và mỗi cỡ màn hình dùng một từ riêng**; "dreißig" có sẵn một bản từ `NoiDungThuSeeder::giaiThichAiMau`.
- CI trên nhánh 26/12 23:51 (run 51975319464): PHP 23/23 bước (2.733 test), web 11/11 (Vitest 2.092, Playwright 438). Sau đó cập nhật theo `main` (bản `7df9309`), Vitest 2.093 đạt.
- Test nào cần AI thật sự được gọi lại cho cùng một thẻ thì xoá dòng `card_ai_explanations` giữa hai lần, hoặc dùng chức năng khác (`hoiTraTuAi()` trong `AiCacheTest`).

## 6. Khi đưa lên `main`

1. Hỏi người dùng: đổi màn hình, thêm một bảng.
2. Deploy chạy migration (chỉ thêm bảng), không phải chạy lệnh nào khác.
3. Lời giải thích đã có trong `ai_cache` không chuyển sang bảng mới: từ nào có người bấm lại thì AI viết một lần nữa rồi lưu.

## 7. Kết quả

- **Lên `main` và web thật 27/12/2026, 00:33** (người dùng đồng ý 26/12 23:59), bản `d0e2c83`: CI trên `main` run 51980043229 đạt (PHP 23/23, web 11/11, Vitest 2.092, Playwright 438), migration 274 ms, "✔ Web đã chạy bản 20261226173253-d0e2c83", `/up` 200.
- Xem lại trên web thật ở vai khách, chỉ GET (thẻ "die Eltern", mã 12011; 1024px và 375px): ba tab, dòng "Explain this word" ở cuối tab, không còn dòng nguồn, không tràn ngang; trang `/en/quellen` vẫn ghi công Wiktionary. Chưa bấm thử trên web thật (bấm là gọi AI và ghi database): việc đó người dùng làm.
- **Hai chỗ sửa sau khi xem lại** (người dùng đồng ý đưa lên `main` 27/12 00:42): (1) hộp xin đồng ý dùng AI mở từ thẻ từ rộng và cao hơn trên máy tính, trước đó màn cao 800px chỉ thấy nửa nút "Tôi đồng ý" (cuộn được); (2) câu phụ của dòng "Giải thích từ này" ngắn hơn, để vừa một dòng từ màn 360px. **Đã lên `main` và web thật 27/12, 01:04**, bản `f8bed7e` (CI run 51984390662: PHP 23/23, web 11/11, Playwright 438; "✔ Web đã chạy bản 20261226180349-f8bed7e", `/up` 200, `giam-sat` 01:29 đạt). Chưa xem lại hai chỗ này bằng trình duyệt trên web thật (máy người dùng không mở ứng dụng lúc đó); đã đo ở bản xem thử.
