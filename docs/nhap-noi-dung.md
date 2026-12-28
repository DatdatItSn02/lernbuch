# Nhập nội dung bằng file JSON

File nhập theo định dạng `lernbuch-import v1` (`import/lernbuch-import.schema.json`, ví dụ `import/vi-du-a1-essen.lernbuch.json`). Cách nhờ Claude soạn file: `import/huong-dan-claude.md`. Mọi bước làm trong trang quản trị, mục **Nội dung → Nhập nội dung** (`/admin/nhap-noi-dung`).

**File tiếng Anh (Đức–Anh đợt 1b):** ghi `"base_lang": "en"` ở gốc file (không ghi là tiếng Việt, file cũ không đổi gì). Trường của tiếng gốc bắt buộc ở mọi mục (`meanings.en`, `examples[].en`, `title_en` của chủ đề và bài ngữ pháp, khối `example` có `en`, `meanings_en` của động từ; thiếu thì lỗi mã `base_lang`), tiếng kia tuỳ. Ví dụ: `import/vi-du-a1-essen-en.lernbuch.json`. Nhập đè lên thẻ, câu ví dụ, động từ đã có tiếng Việt thì tiếng Việt được giữ (chạy thử không báo xoá); file tiếng Anh không ghi chú thì ghi chú cũ của thẻ được giữ. Bài ngữ pháp và bộ bài tập tách theo tiếng gốc: bài `en` cùng khoá với bài `vi` là bài thứ hai. Cột tên tiếng Việt bắt buộc (`topics.name_vi`, `grammar_chapters.name_vi`) nhận bản tiếng Anh.

## Sáu bước

1. **Kiểm tra.** Bấm "Tải file lên", chọn file `.json` (tối đa 2 MB), bấm "Kiểm tra và chạy thử". File sai định dạng thì lượt ở trạng thái "Có lỗi" và trang liệt kê từng lỗi kèm vị trí trong file; sửa file rồi tải lại.
2. **Chạy thử.** Không ghi gì vào nội dung. Trang xem cho biết từng mục sẽ **tạo mới**, **sửa** (kèm từng trường cũ → mới) hay **giữ nguyên**, và số mục theo loại.
3. **Duyệt.** Người duyệt có thể bấm "Chọn mục" để bỏ những thẻ, bài ngữ pháp, câu bài tập, động từ không nhận (chủ đề, chương, bộ bài tập tự đi theo mục dùng chúng), rồi bấm "Duyệt".
4. **Nhập nháp.** Bấm "Nhập": mục mới vào kho ở trạng thái nháp, người học chưa thấy; mục sửa chưa được áp dụng. Chạy trong nền, xong thì lượt thành "Đã nhập (nháp)". Có thể mở từng thẻ nháp để xem lại.
5. **Audio.** Dòng "Audio của từ mới" cho biết bao nhiêu từ đã có file và từ nào còn thiếu. Sau khi xuất bản, chạy workflow `giong-doc` trên GitHub (`tao`, nguồn `may-chu`, rồi `chep` lượt đó; mục 7 của `docs/viec-giong-lernbuch.md`): nó tạo giọng cho mọi chữ mới, cả câu ví dụ, bài ngữ pháp, lời thoại. Chữ chưa có file thì đọc bằng giọng của máy người học.
6. **Xuất bản.** Bấm "Xuất bản": nháp thành đã xuất bản, mục sửa được áp dụng (bản trước được giữ để hoàn tác), số thẻ của chủ đề được đếm lại.

Bước nào hỏng giữa chừng (ví dụ mất kết nối database) thì cả bước không ghi gì, lượt ở trạng thái "Hỏng": bấm lại đúng bước đó, hoặc Hoàn tác.

## Ai bấm được nút nào

| Nút | Quyền | Vai trò có sẵn |
| --- | --- | --- |
| Xem danh sách, tải file, xem lượt | `content.edit` | Biên tập viên, Người duyệt nội dung |
| Chọn mục, Duyệt, Nhập, Hoàn tác | `content.review` | Người duyệt nội dung |
| Xuất bản | `content.publish` | Người duyệt nội dung |

Mỗi lần bấm được ghi vào Nhật ký thao tác (`nhap.tai_len`, `nhap.duyet`, `nhap.nhap`, `nhap.xuat_ban`, `nhap.hoan_tac`). Trong lúc một lượt đang nhập, xuất bản hay hoàn tác, lượt khác phải chờ; còn một lượt dở dang của cùng nguồn thì chưa tải được lượt mới.

## Hoàn tác cả lượt

- **Trước khi xuất bản:** xoá hẳn mọi dòng nháp của lượt (kèm nghĩa, câu ví dụ, dạng từ) và nguồn do lượt tạo ra. Kho trở về đúng như trước lượt.
- **Sau khi xuất bản:** mục mới chuyển sang lưu trữ (người học không còn thấy, tiến độ học cũ vẫn giữ); mục sửa trở về đúng bản trước (từng cột, nghĩa, câu ví dụ, dạng từ).
- Dòng nào đã bị sửa tay sau khi nhập (đổi trạng thái) thì được giữ nguyên và đếm riêng ở kết quả hoàn tác.

## Từ hay được tra bằng AI

Trang **Nội dung → Từ hay được tra bằng AI** (`/admin/tu-hay-tra`) gộp các lượt Tra từ AI của người học theo từ gốc, xếp theo số lần tra, và ghi rõ từ nào đã có thẻ. Bấm "Tạo thẻ nháp" để tạo một thẻ nháp từ kết quả của AI (mạo từ, số nhiều, nghĩa, câu ví dụ, nguồn "AI soạn, người duyệt"), rồi sửa lại, chọn **chủ đề nhỏ** và xuất bản. Thẻ đã xuất bản bắt buộc có chủ đề nhỏ. AI không tự đưa gì vào kho thẻ.

## Điền dữ liệu gói 29/11

Lệnh `app:dien-goi` điền các cột mới của G3 từ `database/du-lieu/goi-2911.json`: tên tiếng Anh của chủ đề và chương, nhóm con của chương, vai trò và ba tên (Đức, Việt, Anh) của bài ngữ pháp, tên tiếng Anh, "chỉ hiện cho" và cỡ phiên của bộ bài, liên kết bài ngữ pháp với chủ đề từ vựng. Lệnh **chỉ điền ô đang trống**: tên, vai trò đã sửa tay không bị đè, chạy lại lần hai điền 0 dòng.

1. Chạy thử (không ghi gì): Actions → **dien-goi** → Run workflow, chế độ `chay-thu`. Log in từng phần: sẽ điền bao nhiêu, bao nhiêu đã có nên bỏ qua, khoá nào trong file không có trong database.
2. Đọc báo cáo. Khoá không có trong database thường là bài, bộ chưa nhập: nhập trước rồi chạy lại.
3. Đồng ý thì chạy lại với chế độ `ghi`. Lệnh chạy trong một transaction và ghi một dòng nhật ký `noi_dung.dien_goi`.

Trên máy dev: `php artisan app:dien-goi` (chạy thử), `php artisan app:dien-goi --ghi`; `--tep=<file>` để dùng file khác, `--json=<file>` để lưu báo cáo. File hỏng (không phải JSON, khoá lạ, vai trò lạ, cỡ phiên ngoài 5 đến 30) thì lệnh báo `✘ <lý do>`, trả mã 1 và không ghi gì.

## Kiểm tra chất lượng

Trang **Nội dung → Kiểm tra chất lượng** (`/admin/kiem-tra-chat-luong`, cần quyền sửa nội dung, chỉ đọc) đếm chỗ nội dung còn thiếu: danh từ thiếu mạo từ hay số nhiều, thẻ chưa xếp cấp, thẻ loại "khác" hay "tính từ / trạng từ", câu bài tập chưa có giải thích, bộ có số câu lệch, bài chính chưa có bộ bài, chương chưa có bài luyện, chủ đề nhỏ dưới 10 và từ 10 đến 19 thẻ, bộ Ôn tập chưa nối chủ đề, chỗ thiếu tên tiếng Anh, chuỗi tiếng Việt chưa có bản tiếng Anh (số này nhớ 10 phút), bản dịch máy chưa duyệt. Chỉ tính nội dung đang xuất bản. Mỗi dòng có tối đa 10 mẫu, bấm để mở trang sửa.

## Bản dịch máy

Nội dung chỉ có tiếng Việt (đoạn văn, tiêu đề, ô bảng của bài ngữ pháp; giải thích, gợi ý, lời dặn, nhãn, phần trong ngoặc của đề bài; tên, nhóm, ghi chú của bộ bài; mẹo, ghi chú của thẻ) được dịch sang tiếng Anh bằng AI cho người học dùng giao diện tiếng Anh. Giao diện tiếng Việt không đổi gì.

**Chạy dịch** (trên web thật, bằng khoá Gemini đã đặt):

1. Actions → **dich-may** → Run workflow, chế độ `chay-thu`. Không gọi AI, không ghi gì; log in số chuỗi còn phải dịch theo từng loại và số lượt gọi cần.
2. Đồng ý thì chạy lại với chế độ `ghi`, `toi_da` là số lô tối đa (1 đến 100, mỗi lô tối đa 30 chuỗi, 5.000 ký tự). Lệnh dừng khi đủ số lô hoặc khi đã dùng nửa hạn mức AI của ngày (nửa còn lại để dành cho người học); chạy lại hôm sau thì làm tiếp phần còn lại.
3. Bản dịch bị loại (rỗng, quá dài, còn chữ Việt, mất ký hiệu như `____`, `→`, mất từ tiếng Đức) không được lưu; log in vài mẫu. Mỗi lần chạy ghi một dòng nhật ký `noi_dung.dich_may`; mỗi lượt gọi AI có một dòng ở Nhật ký AI, loại "Dịch máy".

Trên máy dev: `php artisan app:dich-may` (chạy thử), `php artisan app:dich-may --ghi --toi-da=5`; `--loai=<loại>` để chỉ dịch một loại.

**Duyệt** ở **Nội dung → Bản dịch** (`/admin/ban-dich`, cần quyền sửa nội dung). Bản máy chưa duyệt hiện cho người học kèm dòng "Machine translation, not yet reviewed."; người học bấm "Show original (Vietnamese)" để xem bản gốc.

- Bản dịch đúng: bấm **Duyệt** (hoặc chọn nhiều dòng rồi **Duyệt các dòng đã chọn**). Chữ không đổi, dòng "chưa duyệt" không hiện nữa.
- Bản dịch sai: sửa ô Bản dịch rồi lưu; dòng đó tính là người sửa và đã duyệt.
- Xoá một dòng: chuỗi đó hiện lại tiếng Việt cho tới lần chạy dịch sau.
- **Tạo**: nhập chuỗi gốc đúng nguyên văn và bản dịch; chuỗi đã có bản dịch thì báo lỗi, tìm dòng đó mà sửa.

**Vì sao sửa nội dung xong lại thấy tiếng Việt?** Bản dịch gắn với nguyên văn chuỗi gốc (khoá băm). Sửa một chữ trong nội dung gốc là chuỗi mới: bản dịch cũ không còn khớp nên người học thấy tiếng Việt kèm dòng "Available in Vietnamese only for now." cho tới lần chạy `dich-may` sau (hoặc tạo tay bản dịch cho chuỗi mới). Nhờ vậy không bao giờ hiện bản dịch của câu đã đổi. Chuỗi giống nhau ở nhiều chỗ ("Ví dụ") chỉ dịch và duyệt một lần.

## Nhập theo từng module

Mười một trang danh sách nội dung có hai nút ở đầu trang:

- **Hướng dẫn cho AI**: tải file `huong-dan-ai-<mã>.md`. Đưa file này cùng tài liệu cho AI (Claude, ChatGPT…), AI trả về một file JSON. File sinh từ chính khuôn và ví dụ mà bộ nhập dùng để kiểm, nên luôn khớp với web.
- **Nhập JSON**:
  - Chủ đề, Thẻ, Ngữ pháp, Bộ bài tập, Động từ: nút là link tới **Tải file nhập lên** (sáu bước ở trên, file `lernbuch-import`). Hướng dẫn của mỗi trang chỉ có phần đó; trang Tải file nhập có bản đủ năm phần.
  - Bài đọc, Bài nghe, Đề viết, Đề nói, Đề luyện, Lộ trình: mở hộp tải file ngay tại trang (file `lernbuch-module`, tối đa 2 MB). Ô **Chỉ kiểm tra, chưa ghi** bật sẵn: kiểm xong báo "sẽ tạo n mục, bỏ qua m mục đã có". Tắt ô đó rồi nhập lại để ghi.

Luật của file `lernbuch-module`:

- Kiểm hết rồi mới ghi; có một lỗi là không ghi gì, thông báo liệt kê 20 lỗi đầu kèm đường dẫn (vd `items/3/questions/1/answer`).
- Chỉ tạo mới, luôn ở trạng thái nháp; không sửa, không xoá dòng đã có. Mục trùng (bài đọc, bài nghe, đề: theo tiêu đề; lộ trình: theo mã) thì bỏ qua và đếm riêng. Xuất bản bằng nút sẵn có của từng trang (luật xuất bản cũ vẫn áp dụng, vd nguồn có giấy phép).
- `source` (không bắt buộc) là mã một nguồn đã có ở trang Nguồn; có thì mọi mục gắn nguồn đó.
- Bài nghe chỉ nhập bài YouTube; bài dùng file âm thanh tạo tay.
- Mỗi lần nhập thật ghi một dòng nhật ký `nhap_module.<mã>` (số tạo, số trùng, tên file).

Thứ tự nhập khi dựng lại kho (vì đề luyện, lộ trình trỏ tới nội dung đã có): chủ đề, thẻ, ngữ pháp, bài tập, động từ → bài đọc, bài nghe, đề viết, đề nói → đề luyện → lộ trình. Ở đề luyện, `ref` là tên đúng của bài hay đề; ở lộ trình, ngữ pháp theo slug, chủ đề nhỏ theo `@mã`, loại khác theo tên.

## Xoá sạch để nhập lại

Lệnh `app:xoa-noi-dung` (workflow **xoa-noi-dung**, thêm 14/12/2026) xoá hẳn mọi dòng của bảng nội dung (chủ đề, thẻ kể cả thẻ riêng, nghĩa, câu ví dụ, dạng từ, động từ, bản dịch, ngữ pháp, bài tập, bài nghe, đọc, đề viết, đề nói, đề luyện, lộ trình, nguồn, lịch sử nhập, sổ audio) và dữ liệu học trỏ tới nội dung (tiến độ ôn, nhật ký ôn, lượt làm bài, bài nộp, bộ thẻ tự tạo, bài giao cho lớp), đặt chủ đề đang học về trống, rồi xoá thư mục audio đọc từ (các thư mục tên giọng) và audio bài nghe. Giữ: tài khoản, gói, đơn, ngôn ngữ, khoá học, loại thẻ, trang, thông báo, huy hiệu, prompt AI, ảnh mỗi ngày, số liệu tổng và xu của người học.

1. Actions → **xoa-noi-dung** → Run workflow, chế độ `dem`: chỉ đếm từng bảng, số người có dữ liệu học (tài khoản thử, nhân viên, khác) và audio. Không xoá gì.
2. Chế độ `xoa`, ô `xac_nhan` gõ `xoa-het`: sao lưu database ra `storage/app/sao-luu/giu/<ngày giờ>-truoc-xoa-noi-dung.sql.gz` và nén audio bài nghe ra `…-audio-nghe.tar.gz` cùng thư mục (không bị dọn theo lịch giữ 7 bản); bước nào hỏng thì dừng, chưa xoá gì. Rồi xoá các bảng trong một transaction (nhật ký `noi_dung.xoa_het`), xoá audio, đếm lại: còn dòng nào là báo `✘`.
3. Nhập lại theo thứ tự ở mục trên; chạy workflow `giong-doc` (`tao`, `chep`, `bat`; `docs/viec-giong-lernbuch.md` mục 7) để có lại giọng đọc, `dich-may` để dịch lại. Lệnh xoá bỏ luôn file đánh dấu của bộ giọng, nên trong lúc chờ web đọc bằng giọng của máy.

Xoá hẳn chứ không xoá mềm: bộ nhập so khớp thẻ chưa xoá theo `card_key`, còn khoá `uq_cards_key` tính cả dòng đã xoá mềm, nên thẻ xoá mềm làm lần nhập lại hỏng.

## Ảnh mỗi ngày

`php artisan app:nap-anh-ngay [file]` (mặc định `database/data/anh-ngay.json`) nạp ảnh kèm tối đa 3 từ: mỗi mục có `code`, `title_vi`, `url` (https hoặc đường dẫn trong repo), `words` (`front`, `vi`); chạy lại thì cập nhật theo `code`, không tải lại ảnh (trừ `--tai-lai`); `--bat` bật ảnh đủ điều kiện, `--thu` chỉ in sẽ làm gì. Ảnh tải tay và lịch 15 ngày ở trang quản trị "Ảnh mỗi ngày".

## Nhập dữ liệu Lernweb (Đức–Anh)

Dữ liệu Lernweb của người dùng (thư mục "DU LIEU WEB") nhập bằng lệnh `app:nhap-lernweb <gói> <thư mục>` (lộ trình `docs/lo-trinh-de-en.md`). Đợt 1 có gói `tu-vung`: 8.495 từ của `lo trinh hoc/raw_v7/vocabulary_forms.json` thành cây chủ đề cấp → chương → bài (mã `lw-a1`, `lw-k01`, `lw-k01a`; gói từ thêm `lw-x-a1`, `lw-x-a1-01`) và thẻ Từ vựng nghĩa tiếng Anh, có IPA, cụm từ, mẫu giới từ (`cards.extra`).

- **Mặc định xuất bản luôn** (người dùng quyết định 17/12/2026). Lệnh tự tạo nguồn khi chưa có: `lernweb-kurs` (tự soạn, được phép) và `wiktionary-de` (CC BY-SA 4.0, có lời ghi công hiện ở trang `/{tiếng}/quellen`). Dòng nguồn đã có thì không ghi đè: đổi quyền dùng ở trang Nguồn sang `unknown` hay `forbidden` thì lần nhập sau ghi nháp và báo. `--ban-nhap` để ghi nháp; `--nguon-ma=<mã>` để dùng nguồn khác.
- Chạy lại không nhân đôi (khoá `lw-v-…`, `lw-x-…` theo `form_id`): thẻ không đổi đếm "giữ nguyên", có đổi thì sửa. Thẻ `lw-*` không còn trong file chỉ được báo, không ẩn. Lệnh nhập Lernbuch cũ (`app:nhap-lernbuch`) không ẩn thẻ, chủ đề `lw-*`.
- Mã thoát: 0 đạt; 1 lỗi dữ liệu (không ghi gì); 2 tham số sai hay không đọc được thư mục; 3 database từ chối giữa lúc ghi.

**Gói `khoa-hoc` (Đức–Anh đợt 2, `docs/viec-de-en-dot-2.md`):** 72 file `raw_v7/chapters/K*.json` thành khoá học theo chương (dòng `courses` slug `deutsch-a1-c2`; bảng `course_chapters`, `course_sections`, `course_blocks`), 216 bài ngữ pháp tiếng Anh (slug `lw-k01a-grammatik`, chương ngữ pháp mã `A1-K01`) và 720 bộ bài `section = course` (slug `lw-k01-s01-b04`, không hiện ở thư viện Luyện tập, người học vào qua bài ngữ pháp) với 13.479 câu (mã `lw:<item_id>`). Chạy **sau** gói `tu-vung` để chương, phần và khối từ vựng nối với chủ đề `lw-k01…`; chạy trước thì báo cảnh báo, chạy lại sau là nối. Chạy lại an toàn: không nhân đôi; câu, bộ không còn trong file chỉ được báo, không xoá. Không cần chạy `audio`. Số mong đợi trong báo cáo trên dữ liệu ngày 18/12: chương 72, phần 577, bài ngữ pháp 216, bộ 720 (152 có ngữ cảnh, 72 có lời thoại), câu `mc` 6.423, `fill` 4.994, `order` 574, `open` 1.488, câu tự chấm 2.201.

**Gói `doc` (Đức–Anh đợt 4, `docs/viec-de-en-dot-4.md`):** `lesen.json` của gói Đọc V3 (thư mục nguồn chứa `lesen.json`, `lesen/lesen.json` hay `data/lesen.json`) thành `reading_texts` (mã `lesen-a1-01`, có mục tiêu, thời lượng, bảng từ) và `reading_questions` (mã `a1-01.r03`; cột `extra` cho dạng `match`, `open`). Nguồn mặc định `lernweb-lesen`. Có một lỗi thì không ghi gì. Số đúng trên dữ liệu 16/12: 100 bài (A1 20, A2 34, B1 39 gồm 9 bài "B1–B2", B2 7), 2.454 câu (`tfn` 973, `choice` 801 gồm 600 câu từ, `gap` 416, `order` 100, `match` 64, `open` 100), 4.729 mục từ (591 có định nghĩa tiếng Đức). Dữ liệu này không đưa lên nhánh công khai: tải `lesen.json` lên `~/lernbuch/shared/lernweb/lesen/` bằng `scp` (lệnh ở bước kiểm của workflow `nhap-lernweb`) rồi chạy workflow với `goi = doc`.

**Gói `viet` (Đức–Anh đợt 5, `docs/viec-de-en-dot-5.md`):** file `Lernweb_Schreiben*.json` của gói Viết (thư mục nguồn, `schreiben/` hay `data/`) thành bảng tiêu chí `rubrics` (mã `G-B1-P1`), đề viết `writing_tasks` (mã `schreiben-goethe-b1-new-01`; `kind` free, form, rewrite; `rubric_id`) và bộ dịch Anh → Đức (`exercise_sets` slug `lw-tr-a1-01`, `needs_base_lang = en`, 10 câu mỗi phiên; câu `lw:TR-A1-001` dạng `fill` tự chấm). Nguồn mặc định `lernweb-schreiben`. Có một lỗi thì không ghi gì. Số đúng trên dữ liệu 16/12: 16 bảng tiêu chí (51 tiêu chí, 244 mức), 97 đề (free 85, form 6, rewrite 6; A1 16, A2 16, B1 18, B2 17, C1 15, C2 15), 60 bộ dịch, 3.000 câu, 6.127 đáp án; đợt 8: 90 bộ đề viết (`mock_sets`) thành đề luyện `exam_sets` (mã `schreiben-goethe-a1-mock-01`, có `certificate` và quy đổi `scoring`) với 195 phần. Tải file lên `~/lernbuch/shared/lernweb/schreiben/` bằng `scp` (lệnh ở bước kiểm của workflow `nhap-lernweb`) rồi chạy workflow với `goi = viet`.

**Gói `noi` (Đức–Anh đợt 6, `docs/viec-de-en-dot-6.md`):** bảy file JSON của gói Nói 5.2 (`speaking_sentences.json`, `speaking_topics.json`, `speaking_exams.json`, `speaking_long_answers.json`, `speaking_long_rubrics.json`, `speaking_model_answers.json`, `speaking_exam_rubrics.json` (Đức–Anh đợt 8); tìm trong thư mục nguồn, `sprechen/`, hoặc thư mục con `content/`, `public/data/`, `server/` như trong gói) thành câu đọc theo `speaking_sentences` (mã gốc `LW-REP-A1-001-01`, nhóm `a1-daily-life`), bảng tiêu chí nói dài (`rubrics`, `skill = speak`), bộ đề nói `speaking_sets` (mã `lw-sp-goe-a1-01`) và phần `speaking_parts` (đề và bài mẫu thành dãy khối), đề nói dài `speaking_tasks` (`kind = long`, mã `sprechen-…`, nối bảng tiêu chí và bộ đề). Nguồn mặc định `lernweb-sprechen`. Có một lỗi thì không ghi gì. Không tạo âm thanh. Số đúng trên dữ liệu 16/12: 7.000 câu trong 60 nhóm, 6 bảng tiêu chí, 150 đề nói dài, 60 bộ đề, 150 phần (630 khối đề, 870 khối mẫu, 680 lượt thoại, 210 cặp hỏi đáp; đợt 8: 6 bảng điểm thi nói `skill = speak_exam` với 50 dòng điểm, cả 60 bộ đề nối được bảng, dùng cho tự chấm). Tải bảy file lên `~/lernbuch/shared/lernweb/sprechen/` bằng `scp` (lệnh ở bước kiểm của workflow `nhap-lernweb`) rồi chạy workflow với `goi = noi`.

**Gói `nghe` (Đức–Anh đợt 7a, `docs/viec-de-en-dot-7a.md`):** không đọc file; chạy **sau gói `khoa-hoc`**, đọc khối hội thoại (`dialog`) và lời thoại (`script`) đã nhập, mỗi khối thành một bài nghe thư viện (mã = mã khối, nguồn `lernweb-kurs`), câu có người nói và bản dịch tiếng Anh; nối khối và bộ câu hỏi Hören với bài nghe. Số trên dữ liệu thật: 288 bài (216 hội thoại, 72 lời thoại), 3.317 lượt lời, 12 lượt dài bị tách, 3.329 câu, 161 người nói, 72 bộ câu hỏi nối được bài nghe, khoảng 340.000 ký tự tiếng Đức. **Đức–Anh đợt 7b: bài nghe nhập là kiểu giọng máy (`tts`) và xuất bản ngay theo nguồn** (`--ban-nhap` giữ nháp): người học nghe lời thoại bằng giọng tiếng Đức có sẵn trên máy họ, không cần file. Khi có file, `app:nghe-dang-ky` đổi bài sang kiểu file. Âm thanh (đợt 7b, sau khi chọn giọng): `php artisan app:nghe-can-tao` in mỗi bài thiếu file một dòng JSON `{code, level, segments: [{sort, speaker, text}]}`; bên tạo ghi file vào `audio/nghe/lernweb/<mã>.<đuôi>` và một dòng manifest `{code, path, bytes, duration_ms, voice, segments: [{sort, start_ms, end_ms}]}`; `php artisan app:nghe-dang-ky <manifest>` ghi mốc và xuất bản (`--ban-nhap` để giữ nháp). Bản tham chiếu của hợp đồng: `tools/audio/bai_nghe_im_lang.py` (file im lặng, dùng ở CI). Lời thoại đổi sau khi bài đã có file thì gói không sửa câu và cảnh báo: gỡ file ở Quản trị → Bài nghe rồi nhập lại.

**Nhập mọi gói một lần (Đức–Anh đợt 9, `docs/viec-de-en-dot-9.md`):** `php artisan app:nhap-lernweb-tat-ca` chạy các gói theo thứ tự `tu-vung`, `tu-chu-de`, `cum-tu`, `tu-vi`, `khoa-hoc`, `doc`, `viet`, `noi`, `nghe`, `ban-dich` (gói `nghe` cần khoá học đã nhập, gói `tu-vi` cần thẻ từ đã nhập; ở chạy thử lần đầu hai gói này báo "chờ khoa-hoc", "chờ tu-vung", không tính là lỗi). Thư mục gốc: `--goc`, không có thì `LERNWEB_GOC`, không có thì `~/lernbuch/shared/lernweb`; mỗi gói đọc thư mục con `lo-trinh`, `lesen`, `schreiben`, `sprechen` nếu có, không thì chính thư mục gốc. Cờ: `--ghi`, `--ban-nhap` (như lệnh từng gói), `--kiem` (so số đọc được với `config/lernweb.php`, mục `mong_doi`; lệch thì in `✘ <gói>.<mục>`), `--khong-doi` (cùng `--ghi`: mọi mục phải 0 tạo, 0 sửa, tức database đã đủ và nhập lại không nhân đôi), `--bo-qua-thieu` (gói thiếu file không làm lệnh thất bại, vẫn kể tên), `--chi=<gói>`. Cuối lệnh in bảng tóm tắt và dòng `✔ Đủ các gói, số lượng khớp` hoặc `✘ Chưa đạt`; mã thoát 1 khi có gói lỗi, gói thiếu (trừ khi `--bo-qua-thieu`) hay số lệch. Trên web thật: workflow `nhap-lernweb`, `goi` = `tat-ca`, `che_do` = `chay-thu`, `ghi` hoặc `kiem-lai` (= `--ghi --khong-doi`).

**Gói `ban-dich` (27/12, `docs/viec-moi-tieng.md`):** bản dịch tiếng Việt của nội dung soạn bằng tiếng Anh (bài học, bài tập, tên). Dữ liệu nằm **trong mã nguồn**, `database/data/ban-dich/vi/*.jsonl`, mỗi dòng `{"en": "chữ gốc", "vi": "bản dịch"}`; thêm `"de"` khi cùng một chữ tiếng Anh cần dịch khác nhau theo câu tiếng Đức đứng cạnh trong bảng. Ghi chú cách dùng của thẻ viết `{"de": "chữ gốc của ghi chú", "en": "note", "vi": "…"}`. Ghi vào `content_translations` (`lang = 'vi'`); dòng người quản trị đã sửa hay duyệt ở trang Bản dịch thì giữ. Tên chương, bài, chủ đề (`ten.jsonl`) được các gói `khoa-hoc`, `tu-vung`, `tu-chu-de` đọc lúc nhập, nên sửa tên thì chạy lại các gói đó.

- `en` phải đúng nguyên văn một mảnh: một dòng (bỏ dấu đầu dòng, đầu mục), cả hàng của bảng nối bằng ` | `, hoặc một ô. `vi` không xuống dòng, khác `en`, cùng số ` | `, số dấu `*` cùng chẵn hay cùng lẻ. Một chữ gốc hai bản dịch khác nhau là lỗi. File có lỗi thì không ghi gì.
- Thêm hay bớt dòng thì sửa `manh_vi` ở `mong_doi` của `config/lernweb.php`. Sửa một chữ trong nội dung gốc là mảnh mới: phải sửa `en` theo.

**Trên web thật:**

1. Tải dữ liệu lên một lần, chạy trong PowerShell trên Windows (giữ ngoặc kép vì đường dẫn có dấu cách):

```powershell
ssh -i "$env:USERPROFILE\.ssh\lernbuch_mayao" lernbuch@35.198.247.83 "mkdir -p lernbuch/shared/lernweb/lo-trinh"
scp -i "$env:USERPROFILE\.ssh\lernbuch_mayao" -r "F:\CongViec\tài liệu test pdf\DU LIEU WEB-20261217T020924Z-1-001\DU LIEU WEB\lo trinh hoc\raw_v7" lernbuch@35.198.247.83:lernbuch/shared/lernweb/lo-trinh/
```

Cách khác (17/12): đẩy file `raw_v7.tar.gz` (nén cả thư mục `raw_v7`) lên nhánh `work/raw-lernweb`; workflow `nhap-lernweb` tự chép lên máy chủ và giải nén đè (bản cũ giữ ở `raw_v7.cu`) trước khi chạy. Claude làm được việc này khi thư mục DU LIEU WEB được kết nối với phiên.

**Bản Wortschatz V6 và Phrase (20/12):** hai file gốc `Lernweb_Wortschatz_Master_V6.json`, `course_forms.json` là JSON một dòng (19 MB), bộ nhập không đọc theo dòng được. Tách trước bằng `python3 tools/lernweb/tach_wortschatz.py <Master.json> <course_forms.json> <lernweb_de_en.json> <thư mục raw_v7>`: ra `raw_v7/wortschatz/{meta.json,senses.jsonl,forms.jsonl}` và `raw_v7/phrase/lernweb_de_en.json`, rồi nén lại `raw_v7.tar.gz` và đẩy lên `work/raw-lernweb` như trên. Gói nhập: `docs/viec-de-en-dot-10.md`, `viec-de-en-dot-11.md`.

**Gói `tu-vung` bản V6 và gói `tu-chu-de` (Đức–Anh đợt 10, `docs/viec-de-en-dot-10.md`):** có `raw_v7/wortschatz/` thì `tu-vung` đọc `forms.jsonl` thay cho `vocabulary_forms.json` (cùng mã thẻ, cùng chủ đề; số nhiều viết đủ "die Namen", "–" là chỉ số ít; tối đa 5 câu ví dụ; ghi chú dùng từ vào cột `note`; IPA chỉ còn ở từ có trong từ điển; khoá `patterns`, `register`, `article_variants` đang có ở thẻ được giữ). Gói `tu-chu-de` nhập các nghĩa `reference` (từ theo chủ đề, không cấp) thành thẻ `lw-s-…` dưới nhóm "Wortschatz nach Themen" (mã `lw-t`, chủ đề `lw-t01`…, bộ `lw-c-<băm>`), nguồn `lernweb-wortschatz`, bỏ nghĩa trùng (chữ Đức + nghĩa tiếng Anh) với từ khoá học. Chủ đề mới mặc định Premium. `app:nhap-lernweb-tat-ca` chạy `tu-chu-de` ngay sau `tu-vung`.

**Gói `cum-tu` (Đức–Anh đợt 11, `docs/viec-de-en-dot-11.md`):** `raw_v7/phrase/lernweb_de_en.json` thành 856 thẻ Giao tiếp (`lw-p-…`, nhóm "Redemittel"), 935 dòng `verbs` (dạng chia, nghĩa tiếng Anh, `verbs.extra` câu ví dụ, ghi chú, mẫu giới từ; dòng của nguồn khác chỉ được điền chỗ trống), 225 thẻ mẫu giới từ (`lw-g-…`, nhóm "Wörter mit Präpositionen") và khối "Đi với giới từ" (`extra.patterns`) trên thẻ từ nối được qua nghĩa Wortschatz. Chạy sau `tu-vung` và `tu-chu-de` (cần thẻ từ để nối), nguồn `lernweb-phrasen`.

**Sửa thẻ từ Lernweb mà không đụng dữ liệu gốc (27/12, `docs/viec-moi-tieng.md`):** `database/data/lernweb-tu-sua.json` (đọc bởi `App\Support\NhapLernweb\SuaTu`) đè lên thẻ của gói `tu-vung` và thẻ mẫu giới từ của gói `cum-tu` lúc nhập: `{"tu": {"lw-v-00794-1": {"de": "eng", "en": "tight; narrow", "note": "…", "vd": [{"cu": "câu Đức cũ", "de": "câu Đức mới", "en": "…"}]}}}`. `de` phải đúng mặt trước của thẻ, không thì dòng đó bị bỏ qua; `vd[].de` bỏ trống thì giữ câu Đức, chỉ đổi bản tiếng Anh. Thêm hay bớt thẻ thì sửa `sua_tu` ở `mong_doi` của `config/lernweb.php`. Lên `main` rồi chạy lại gói `tu-vung` (và `cum-tu` nếu có `lw-g-…`), sau đó `tu-vi`.

**Gói `tu-vi` (hoàn thiện A1, A2 chặng 3, `docs/viec-hoan-thien-a1-a2.md`; 27/12: `docs/viec-moi-tieng.md`):** nghĩa tiếng Việt, một câu ví dụ có bản dịch và mẹo giống từ cho thẻ từ, thẻ mẫu giới từ khoá học. Dữ liệu nằm **trong mã nguồn** (`database/data/lernweb-vi/tu-*.jsonl`, từ 28/12 đủ A1 đến C2, mỗi dòng một thẻ: `{"k": "lw-v-00121-1", "de": "die Hausnummer", "vi": "số nhà", "vd": {"de": "…", "en": "…", "vi": "…"}, "meo": {"kind": "compound", "first": "Haus", "last": "Nummer"}}`), nên muốn đổi thì sửa file, đưa lên `main`, deploy xong mới chạy gói; thư mục truyền vào không dùng. Chạy **sau `tu-vung` và `cum-tu`** (`app:nhap-lernweb-tat-ca` chạy đúng thứ tự này).

- `k` là mã thẻ, `de` phải đúng mặt trước của thẻ (khác thì bỏ qua và cảnh báo: bản dịch không gắn nhầm thẻ). `vd`, `cau`, `meo` không bắt buộc. **Câu mới (thẻ chưa có) phải có `en`**: web mặc định tiếng Anh, câu nào cũng phải có bản tiếng Anh (workflow `lernweb-thu` kiểm: 0 câu thiếu). `cau`: danh sách `{de, vi}` của câu **đang có** ở thẻ, chỉ gắn bản tiếng Việt; thẻ không có câu đó thì cảnh báo. Dạng của `meo` ở `App\Support\MeoGiong` (`compound`, `ending`, `group`, `exception`, `person`); app viết thành câu theo tiếng giao diện. File có một dòng sai thì không ghi gì (mã 1).
- Nghĩa vào `card_translations` tiếng `vi`; câu ví dụ là một dòng `card_examples` riêng (nguồn `lernbuch-tu-vi`), hoặc chỉ thêm bản dịch còn thiếu nếu thẻ đã có đúng câu đó (bản tiếng Anh đang có thì giữ); mẹo vào `cards.extra.gender_tip`. Chữ để tìm (`search_text`) tính lại.
- Nghĩa hay câu mà người quản trị đã sửa ở trang Thẻ (hoặc đã duyệt) thì giữ, chỉ đếm (`nguoi_sua_nghia_vi`, `nguoi_sua_vi_du_vi`). Gói `tu-vung` nhập lại không làm mất phần của gói này.
- Chạy thử (`chay-thu`) so với database và in "sẽ tạo", "sẽ sửa". Số đúng ngày 27/12: 2.385 thẻ, đủ A1 (1.217) và A2 (1.168), gồm 33 thẻ mẫu giới từ; 2.347 câu `vd` (1.339 câu riêng của gói, 1.008 câu đã có ở thẻ nhận bản dịch), 66 câu `cau`, 733 mẹo.

2. Actions → **nhap-lernweb** → Run workflow, chế độ `chay-thu`: đọc báo cáo (số từ theo cấp, chủ đề, cảnh báo, lỗi).
3. Chạy lại chế độ `ghi`. Rồi workflow **giong-doc** (`tao` nguồn `may-chu`, rồi `chep`) để chữ mới có giọng Lernbuch.

**Thử với dữ liệu thật trước khi lên `main`:** workflow `lernweb-thu` tự chạy khi đẩy nhánh `work/**` có sửa bộ nhập, `config/lernweb.php` hay `database/data/lernweb-*`: dựng database trống cùng bản MariaDB với máy chủ trên máy của GitHub, lấy `raw_v7` từ nhánh `work/raw-lernweb`, chạy thử (không được đổi dòng nào), ghi, ghi lại (0 tạo, 0 sửa) rồi đếm bằng `app:soat-cap`; khoảng một phút, kết quả ở `ci-results`, file `latest-lernweb-thu-nhap.txt`. Gói `doc`, `viet`, `noi` chỉ có dữ liệu trên máy chủ nên bỏ qua. (Workflow `dien-tap` không dùng được từ khi web chạy trên máy ảo: máy đó không có database diễn tập.)

**Trên máy mình:** `php artisan app:nhap-lernweb tu-vung "F:\…\lo trinh hoc"` (chạy thử), thêm `--ghi` để ghi.
