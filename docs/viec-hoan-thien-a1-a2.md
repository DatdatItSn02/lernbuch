# Hoàn thiện lộ trình A1, A2: soát nội dung, bài tập, bản dịch, ảnh

Viết 22/12/2026 (Fable) cho Opus. Nhánh `work/a1-a2` (từ `main` `e60b5c5`). Người dùng 22/12: web cho người mới bắt đầu; soát toàn bộ nội dung và bài tập A1, A2; cái nào không hợp lý thì **báo để người dùng duyệt rồi mới xoá**; cái hợp lý thì bổ sung bản dịch Việt/Anh và ảnh còn thiếu; lộ trình A1, A2 phải hoàn thiện.

Làm theo **bốn chặng, mỗi chặng một lượt chat**, cuối chặng dừng và báo. Người dùng nói "làm chặng N của docs/viec-hoan-thien-a1-a2.md".

## Số liệu đã có (đếm 22/12 trên dữ liệu gốc, không đếm lại)

| | A1 (K01–K12) | A2 (K13–K24) |
| --- | --- | --- |
| Chương, phần, khối | 12, 96, 276 | 12, 97, 276 |
| Bộ bài tập, câu | 347 bộ, 1.524 câu | 458 bộ, 1.923 câu |
| Dạng bộ | gap 89, mc 79, write 52, transform 44, tf 28, order 23, say 23, match 9 | mc 81, gap 80, transform 68, tf 62, write 56, say 46, match 33, order 32 |
| Từ của khoá học | 1.208 | 1.144 |
| Chữ cần đọc khi soát (đã bỏ phần máy) | khoảng 290.000 ký tự | khoảng 383.000 ký tự |

- Dữ liệu gốc ghi `review_status: linguistic_review_pending` ở chương và `pending_independent_review` ở đáp án: **chưa ai soát ngôn ngữ**, nên phải soát thật, không coi là đã đúng.
- Bản dịch: thẻ từ Lernweb chỉ có nghĩa **tiếng Anh** (`card_translations` lang `en`), câu ví dụ chỉ có `translations.en`; **không có tiếng Việt**. Khối của khoá học (`course_blocks.body`, đề bài, lời dặn) là Đức kèm Anh trong cùng một chuỗi, bảng không có cột tiếng Việt (chỉ `course_chapters.title_vi`, đang null).
- Ảnh: phiên Ảnh thẻ từ đã nạp lô A1 260 ảnh (`database/data/anh-tu.json`, `cards.image = p-…`), phần hiện ảnh (đợt 14 giao diện L) đã lên `main`. A2 chưa có lô nào.
- Dữ liệu gốc: `raw_v7.tar.gz` ở nhánh `work/raw-lernweb` (`chapters/K01.json` … `K24.json`, `wortschatz/forms.jsonl`, `senses.jsonl`).

## Luật chung

- Đầu lượt: rebase theo `origin/main`, đọc `docs/phoi-hop.md`. Không đụng file phiên khác giữ; ảnh là việc của phiên Ảnh thẻ từ.
- **Không xoá, không ẩn gì khi chưa có lời duyệt của người dùng trong chat.** Sửa lỗi chính tả, đáp án sai rõ ràng thì ghi vào danh sách sửa và cũng chờ duyệt.
- Không sửa thẳng database: mọi thay đổi nội dung đi qua **file trong repo** mà bộ nhập đọc (mục Chặng 2), để nhập lại không làm mất.
- Kho công khai: báo cáo ghi mã (`K03.S02.B04.Ü2.03`) và lý do, không chép nguyên bài dài.
- Lên `main`, chạy `ghi` trên web thật: hỏi người dùng.

## ✅ Chặng 1: soát bằng máy (xong 22/12)

Viết `tools/lernweb/soat_a1_a2.py <thư mục raw_v7> <thư mục ra>` (chạy `python3 -I`), in **số đếm và mã**, ghi `docs/bao-cao-a1-a2.md` phần 1 và `tools/lernweb/soat/may.json`:

1. **Cấu trúc lộ trình** từng chương: số phần, khối, bộ, câu; phần không có khối; khối không có `lines` lẫn bài tập; phần không có bài tập nào; chương không có bài tự kiểm; phần không có từ vựng (đối chiếu `forms.jsonl` theo `lesson_id`).
2. **Bài tập hỏng về máy**: câu không có đề hoặc không có đáp án; `mc` dưới 2 lựa chọn, đáp án không nằm trong lựa chọn, lựa chọn trùng nhau; `gap` không có chỗ trống `___`; `order` mà các mảnh không ghép ra đáp án; `match` lệch số cặp; `tf` đáp án không phải đúng/sai; câu trùng nhau trong cùng chương (cùng đề và đáp án); bộ chỉ 1 câu; bộ trên 20 câu; đề thiếu phần tiếng Anh sau dấu "—".
3. **Độ khó so với cấp** (gợi ý, không kết luận): từ trong đề và đáp án không thuộc vốn từ A1 (với chương A1) hoặc A1+A2 (với chương A2) theo `forms.jsonl` cộng dồn tới chương đó; câu dài trên 18 từ ở A1; tỉ lệ bộ tự chấm (`write`, `say`) của từng chương.
4. **Từ vựng**: thẻ thiếu nghĩa Anh, thiếu ví dụ, thiếu IPA, thiếu mạo từ ở danh từ, trùng mặt chữ trong cùng cấp.
5. **Trên web thật** (chỉ đọc): thêm lệnh `app:soat-cap {cap*}` in số đếm theo cấp từ database (thẻ, thẻ có `vi`, có `en`, có ví dụ, ví dụ có `vi`, có `image`, có audio; khối, bộ, câu đang xuất bản, bộ rỗng, chương `free_access`); chạy qua workflow `dien-tap` (bản sao) để so với số của file gốc. Có test Pest cho lệnh.

Cuối chặng: báo người dùng bảng tóm tắt và số mục nghi vấn theo loại. Không cần duyệt gì ở chặng này.

## Chặng 2: soát bằng đọc (Opus đọc, mỗi chương một lần)

1. Script `tools/lernweb/xuat_gon.py` xuất mỗi chương ra một file chữ gọn trong `/tmp` (không commit): tựa, từng khối (`lines`), từng bộ (dạng, lời dặn, từng câu: mã ngắn, đề, đáp án, lựa chọn). Mỗi chương khoảng 25.000 đến 35.000 ký tự. **Đọc lần lượt K01 → K24, mỗi chương đọc một lần**, đọc xong ghi ngay nhận xét rồi mới sang chương kế (không giữ nhiều chương trong đầu).
2. Tiêu chí "không hợp lý" (người học là người Việt mới bắt đầu):
   - sai tiếng Đức (chính tả, ngữ pháp, mạo từ), đáp án sai, hoặc có đáp án đúng khác mà máy sẽ chấm sai;
   - đề không rõ, không làm được nếu không có tranh, âm thanh hay bảng mà dữ liệu không có;
   - vượt cấp rõ ràng (ngữ pháp, từ chưa học tới chương đó), hay lệch chủ đề của chương;
   - trùng lặp vô ích; nội dung không hợp người học (nhạy cảm, lỗi thời);
   - khối giải thích sai hoặc bản tiếng Anh dịch sai nghĩa;
   - thứ tự học không hợp lý (bài tập dùng kiến thức của phần sau).
3. Ghi vào `docs/bao-cao-a1-a2.md` phần 2, mỗi chương một bảng: mã, loại (**xoá** / **sửa** / **chuyển chỗ** / giữ nhưng lưu ý), lý do một dòng, với mục sửa thì ghi bản sửa đề xuất. Mục máy đã bắt ở chặng 1 thì xác nhận hay bác. Cuối file: tổng số theo loại và theo chương, năm lỗi hay gặp nhất, nhận xét về độ đủ của từng chương (thiếu kỹ năng nào).
4. **Dừng, báo người dùng** tóm tắt và đường dẫn báo cáo; hỏi duyệt (cả loạt, theo chương, hay từng mục).

Sau khi được duyệt (cùng lượt hoặc lượt sau):

5. `database/data/lernweb-sua.json`: `{"bo": ["K03.S02.B04.Ü2.03", "K05.S01.B02", …], "sua": {"<mã câu>": {"q": …, "a": …, "candidates": […]}, …}}`. `GoiKhoaHoc` đọc file này: mã trong `bo` (câu, bộ hay khối) không nhập, nếu đang có thì **ẩn** (`status = draft`, không xoá hẳn, tiến độ của người học giữ nguyên); mục trong `sua` đè lên dữ liệu gốc. Báo cáo nhập đếm `bo`, `sua`; mã trong file mà không có trong dữ liệu gốc: lỗi. Sửa `config/lernweb.php` `mong_doi` nếu số bộ, số câu đổi. Test Pest: bỏ câu, bỏ bộ (bộ rỗng thì ẩn, bước của trình học không còn), bỏ khối, sửa câu, mã lạ, chạy lại 0 sửa, người học đã làm bộ bị bỏ không lỗi ở trang chương và màn Xong bài.
6. Diễn tập trên bản sao (`dien-tap`), báo số, hỏi lên `main` và ghi web thật.

## Chặng 3: bản dịch và ảnh của từ vựng A1, A2

1. **Tiếng Việt cho 2.352 từ** và câu ví dụ đầu của mỗi từ: Opus dịch từ nghĩa Anh + câu Đức, theo lô 100 từ theo thứ tự chương, ghi `database/data/lernweb-vi/tu-a1.jsonl`, `tu-a2.jsonl` (mỗi dòng `{"k": "<card_key>", "vi": "…", "vd": ["…"]}`). Luật dịch: nghĩa ngắn như từ điển (1 đến 3 nghĩa, cách nhau dấu ";"), đúng nghĩa đang dùng trong câu ví dụ, không thêm giải thích; câu ví dụ dịch tự nhiên. Mỗi lô tự soát lại 10 dòng ngẫu nhiên trước khi ghi.
2. Bộ nhập: gói mới `tu-vi` (hoặc bước thêm của `tu-vung`) đọc các file này, ghi `card_translations` lang `vi` (`is_verified = 0`, nguồn mới `lernweb-vi-ai`, "dịch máy, chờ soát") và `card_examples.translations.vi`; không đụng bản dịch người quản trị đã sửa tay (`is_verified = 1`). `card_key` lạ: cảnh báo. Chạy lại 0 sửa. Test.
3. Tên chương tiếng Việt (`course_chapters.title_vi`) cho K01–K24: cùng file, cùng gói.
4. Thiếu tiếng Anh (nếu chặng 1 tìm ra): bổ sung theo cùng cách vào `lernweb-sua.json`.
5. **Ảnh**: từ kết quả chặng 1 lập danh sách danh từ cụ thể A1, A2 chưa có ảnh (bỏ từ trừu tượng), ghi `tools/anh-tu/can-anh-a1-a2.txt` và một dòng yêu cầu trong `docs/phoi-hop.md` cho phiên Ảnh thẻ từ (lô A1 còn lại, lô A2). Không tự tìm ảnh ở phiên này.
6. Diễn tập, báo số, hỏi lên `main` và ghi.

## Chặng 4: tiếng Việt cho bài học và bài tập (người dùng chốt 22/12: "phần nào có dịch sang tiếng Anh thì dịch sang tiếng Việt hết")

Phạm vi: mọi chỗ của khoá học A1, A2 đang có phần tiếng Anh, sau khi đã ẩn mục không hợp lý ở chặng 2 (không dịch mục đã ẩn): tên phần, tên khối, phần giải thích trong khối (`body`), lời dặn và đề có phần sau dấu "—", gợi ý và giải thích đáp án, tên bộ bài. Khoảng 550 khối và 800 lời dặn. Câu tiếng Đức của bài tập không dịch (đó là bài làm).

1. **Đọc trước rồi mới thiết kế** (ghi kết quả vào cuối file này): chuỗi Đức kèm Anh đang lưu thế nào ở `course_sections`, `course_blocks` (`title_en`, `body`), `exercise_sets`, `exercises` (đề, lời dặn, gợi ý, giải thích), và app tách phần Đức, phần Anh ra sao (`GoiKhoaHoc.php`, màn `screens/khoaHoc/**`, `ChayBai.tsx`). Bảng `exercises`, `exercise_sets`, bài ngữ pháp đã có cột hay khoá tiếng Việt cho nội dung Lernbuch cũ (xem `app/Support/DichMay/NguonDich.php`): **dùng lại chỗ có sẵn**, chỉ thêm cột khi không có chỗ (`course_sections.title_vi`, `course_blocks.title_vi`, `body_vi`: một migration, sửa `schema.sql`).
2. Bản dịch nằm trong repo: `database/data/lernweb-vi/khoa-k01.json` … `khoa-k24.json`, khoá là mã gốc (`K01.S01`, `K01.S01.B04`, `K01.S01.B04.Ü2`, mã câu) → chuỗi tiếng Việt. Opus dịch **mỗi chương một lần** từ file gọn của chặng 2 (đọc Đức và Anh, viết Việt), thuật ngữ ngữ pháp theo một bảng thống nhất `database/data/lernweb-vi/thuat-ngu.json` lập trước khi dịch (vd Nominativ: cách 1 (Nominativ), giữ tên Đức trong ngoặc). Ví dụ tiếng Đức trong lời giải thích giữ nguyên.
3. Bộ nhập `khoa-hoc` đọc các file này và ghi vào chỗ đã chọn ở bước 1; mã lạ: cảnh báo; chạy lại 0 sửa; nguồn "dịch máy, chờ soát".
4. Màn hình: người học đặt ngôn ngữ giao diện tiếng Việt thì thấy bản Việt ở chỗ đang hiện bản Anh; chưa có bản Việt thì hiện bản Anh như cũ. File màn hình nào phiên Giao diện L đang giữ thì ghi yêu cầu vào `docs/phoi-hop.md`, không tự sửa.
5. Test Pest (nhập, chạy lại, mã lạ, API trả bản Việt và dự phòng bản Anh), Vitest cho từng màn, e2e một phần của K01 bằng tài khoản tiếng Việt.
6. Việc còn lại của lộ trình, viết file riêng nếu cần: bù bài tập cho phần quá ít bài sau khi ẩn; chương mở cho gói Free; e2e đi hết A1 từ chọn trình độ tới bài tự kiểm cuối.
7. Diễn tập, báo số, hỏi lên `main` và ghi web thật.

## Quyết định

- **Đã chốt (người dùng 22/12 07:25):** dịch sang tiếng Việt mọi phần đang có tiếng Anh (chặng 3 và 4); mục không hợp lý thì **ẩn** (`status = draft`), không xoá hẳn. Vẫn phải báo danh sách và chờ duyệt trước khi ẩn.
- **Đã chốt (người dùng 22/12 07:28): không cần mẫu 50 từ**, chặng 3 dịch hết luôn.
- **Mặc định, chưa hỏi lại:** bản dịch xuất bản ngay sau khi nhập, đánh dấu chưa soát (`is_verified = 0`).

## Ghi chú khi làm

- **Chặng 1, 22/12 (Opus):** kết quả ở `docs/bao-cao-a1-a2.md` phần 1. CI php xanh; đếm trên bản sao database thật (run 50937387381). Làm khác: `app:soat-cap` nhận cấp bằng `--cap=A1 --cap=A2` (workflow `dien-tap` chỉ nhận tham số dạng `--`); không đếm audio (đang dùng giọng trình duyệt); thêm loại `cau_co_tieng_anh` cho chặng 4, `tu_kiem_lap_bai_tap`; script có test riêng `tools/lernweb/test_soat_a1_a2.py`. Lệnh `app:soat-cap` chưa lên `main` (đi cùng chặng 2).
- Cho chặng 3: dịch cả 33 thẻ mẫu giới từ `lw-g-…` cấp A1, A2 (tổng 2.385 thẻ).
- **Chặng 2, 22/12 (Opus), phần đọc xong, chờ người dùng duyệt:** đọc đủ K01 đến K24, 150 mục (sửa 145, ẩn 2, lưu ý 3), kết quả ở `docs/bao-cao-a1-a2.md` phần 2. Ghi chú gốc `tools/lernweb/soat/doc.txt`, dựng bảng bằng `tools/lernweb/soat/bao_cao.py`, xuất chương ra chữ gọn bằng `tools/lernweb/xuat_gon.py`. Chưa ẩn, chưa sửa gì; bước 5 và 6 làm sau khi duyệt.
- **Chặng 2, 22/12 (Opus), bước 5 và 6, người dùng duyệt cả loạt lúc 08:45:** `database/data/lernweb-sua.json` (130 câu, 16 bộ, 27 đoạn chữ, 5 câu ẩn) đọc bởi `App\Support\NhapLernweb\SuaKhoaHoc` lúc nhập gói `khoa-hoc`; dữ liệu gốc không đổi. Dạng file: `bo` (mã câu), `cau` (`q`, `a`, `them`, `lua_chon`), `nhom` (`loi_dan`, `lua_chon`), `doan` (`ma`, `cu`, `moi`), `chuong` (mã → số câu gốc, để mẫu thử trùng mã K01 không bị đụng). Khác file việc: không ẩn được cả bộ hay cả khối (chưa cần; ẩn hết câu của một khối thì báo lỗi). Chữ "Model answer." bỏ ở mọi cấp (387 câu, trong đó A1, A2 có 93). Diễn tập đạt (run 50951765451): khoa-hoc sửa 595 câu, 7 bài ngữ pháp, 13 khối; nghe sửa 4 câu lời thoại; nhập lại 0 sửa. Kèm: `--chi=nghe` của `app:nhap-lernweb-tat-ca` (trước báo không có gói), nâng league/commonmark 2.11.1. **Chờ người dùng đồng ý đưa lên `main`**, rồi chạy workflow `nhap-lernweb` ghi `khoa-hoc`, ghi `nghe`.
- **Chặng 3, 26/12 (Opus), phần thẻ từ có sẵn nghĩa của người dùng: xong trên nhánh `work/nghia-viet`, lên `main` 26/12** (người dùng đồng ý 09:45; nhánh gồm cả chặng 1 và 2). Web thật chạy bản `20261226040422-a17e325`. **Dữ liệu đã ghi vào database web thật 26/12** (người dùng đồng ý 11:19: "ghi đi"), mỗi gói một lượt `ghi`: `khoa-hoc` (run 51895843337) sửa 595 câu, 7 bài ngữ pháp, 5 phần, 6 bộ, 13 khối, ẩn 5 câu; `nghe` (run 51895984867) sửa 4 câu lời thoại; `tu-vi` (run 51896077238) 1.399 nghĩa, 1.339 câu ví dụ mới, 55 câu đang có nhận bản dịch, 574 mẹo. Chạy thử lại `tu-vi`: 0 tạo, 0 sửa. `app:soat-cap` sau khi ghi: A1 785 trên 1.217, A2 614 trên 1.168 thẻ có nghĩa Việt; đã xem một trang thẻ trên web thật ở vai khách, giao diện Việt và Anh. Chưa chạy `tat-ca` `kiem-lai` (lệnh đó ghi cả chín gói, người dùng mới đồng ý ba gói). Trước đó, chạy thử `tat-ca` trên web thật đạt (run 51894387341): đủ chín gói khớp số; `tu-vi` khớp 1.399 thẻ, sẽ tạo 1.399 nghĩa, 1.339 câu, 574 mẹo, 55 câu đang có nhận bản dịch, không đè nghĩa Việt nào (trước khi ghi A1, A2 có 0 thẻ có nghĩa Việt).
  - Người dùng 26/12 đưa bộ thẻ từ tự làm ("Wörte", 3.370 từ, bốn thứ tiếng) và chốt: **chỉ lấy nghĩa, ví dụ và mẹo** (không lấy hình minh hoạ, không lấy tiếng Trung). Khớp theo mạo từ và từ gốc, rồi đọc từng cặp nghĩa: 1.399 thẻ (A1 785 trên 1.217, A2 614 trên 1.168), 1.394 câu ví dụ, 574 mẹo giống từ (đuôi 293, từ ghép 204, nhóm nghĩa 56, ngoại lệ 20, người nam nữ 1).
  - Không lấy 13 thẻ vì bộ thẻ nói nghĩa khác: stehen, waschen, weit, klar, ausziehen, das Fach, der Anschluss, melden, einstellen, halten (von), gleich, sich verstehen, der Artikel. Bổ sung nghĩa cho 33 thẻ có thêm nghĩa trong bài học (alt, das Blatt, die Seite, die Maus, finden, treffen, besichtigen, anziehen, fehlen, mild, entschuldigen, vorstellen, leihen, die Aufgabe, gießen, die Geschichte, die Decke, der Nagel, verschieben, fühlen, ansehen, wünschen, der Gutschein, das Paar, lieb, ähnlich, die Bestellung, selbstständig, das Spiel, der Besuch, die Bewerbung, der Anfang, das Handtuch). Bỏ câu ví dụ của 5 thẻ vì câu nói nghĩa khác (mild, der Nagel, fühlen, das Paar, lieb).
  - Khác file việc: gói `tu-vi` đọc `{"k", "de", "vi", "vd": {"de", "vi"}, "meo"}`; nguồn `lernbuch-tu-vi` (người dùng tự soạn, được phép) thay cho `lernweb-vi-ai`; câu ví dụ là câu riêng có bản dịch Việt, không dịch câu tiếng Anh đang có. Cách nhập: `docs/nhap-noi-dung.md`, mục gói `tu-vi`.
  - Kèm theo để hai thứ tiếng nằm lẫn nhau không hỏng việc học: Quiz lấy bốn đáp án cùng một thứ tiếng (máy chủ `PhienHoc::dapAnNhieu`, app `dapAnQuiz`); câu ví dụ của phiên học, trang thẻ, trang từ công khai ưu tiên câu có bản dịch theo tiếng giao diện (`NoiDung::xepViDu`), trang thẻ ẩn câu không có bản dịch ở tiếng đang bật khi còn câu khác (`cauHien`). Người học chỉ bật tiếng Anh không thấy thay đổi, trừ dòng mẹo giống từ.
  - **Sửa sau khi ghi (26/12, lên `main` và web thật cùng ngày, bản `462422c`):** khách của web thật dùng chung một tài khoản bật cả ba tiếng nghĩa mà giao diện mặc định là tiếng Anh, nên từ lúc ghi, mặt sau thẻ Flashcard, đề của câu hỏi, thẻ khớp ở Tra từ và bước Từ vựng của trình học hiện nghĩa Việt chữ lớn, nghĩa Anh chữ nhỏ (trước đó thứ tự luôn là vi, en, zh). Nay mọi chỗ bày nhiều tiếng xếp bằng `thuTuTieng()` (`lib/luyen.ts`): tiếng giao diện đứng đầu; gồm cả câu ví dụ, bảng chữ bấm được và bài ngữ pháp (`CacTieng`). Giao diện tiếng Việt không đổi.
  - Diễn tập bằng dữ liệu thật trên máy của GitHub (workflow mới `lernweb-thu`, thay `dien-tap`): 1.399 thẻ khớp hết, nhập lại 0 tạo 0 sửa ở mọi gói. Lần chạy đầu bắt được một lỗi: chạy thử vẫn ghi câu ví dụ vào database; đã sửa, workflow nay so tổng kiểm của các bảng trước và sau khi chạy thử.
  - **Còn lại của chặng 3:** 953 thẻ từ và 33 thẻ mẫu giới từ của A1, A2 chưa có nghĩa Việt (bộ thẻ không có, phải dịch), tên chương tiếng Việt. Dịch xong thì thêm dòng vào chính hai file `tu-a1.jsonl`, `tu-a2.jsonl` và sửa `mong_doi` của gói trong `config/lernweb.php`; thẻ mẫu giới từ (`lw-g-…`) thì `DocTuVi` và `GoiTuVi` phải nhận thêm loại mã đó.
- **Phần còn lại của chặng 3 và chặng 4, 27/12:** làm ở nhánh `work/moi-tieng`, ghi chú ở `docs/viec-moi-tieng.md`.
