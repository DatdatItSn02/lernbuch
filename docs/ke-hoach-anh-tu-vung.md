# Kế hoạch nạp ảnh chụp thật cho thẻ từ (chỉ Wikimedia, chỉ ảnh không cần ghi tên)

Soạn 21/12/2026. Người dùng 21/12: ảnh phải là ảnh chụp đời thật, miễn phí; chọn **chỉ dùng Wikimedia** (không Pixabay). Ảnh mỗi ngày đã chốt không hiện nguồn cho người học, nên ở đây chỉ nhận **CC0 hoặc phạm vi công cộng** (không buộc ghi tên). Đây là phần dữ liệu của "Đợt 14, ảnh thật cho từ vựng" (`docs/viec-giao-dien-l.md`); phần hiện ảnh trên app thuộc phiên Giao diện L.

Chưa có gì trên web thật. Nhánh thử `thu/anh-tu-vung` (không chạy CI chính), kết quả ở nhánh `ci-results`, thư mục `anh-tu-thu/`.

## 1. Kết quả hai lượt thử (120 danh từ ngẫu nhiên của gói tu-vung, 20 mỗi cấp)

| | Lượt 1 (21/12) | Lượt 2 (21/12) |
| --- | --- | --- |
| Cách tìm | Wikidata P18, Commons tìm thường, Openverse | Wikidata P18 tự do, Commons: ảnh gốc Unsplash, Pexels, ảnh gắn CC0, rồi tìm thường |
| Ảnh khớp nghĩa, không cần ghi tên (người xem bằng mắt) | 10 | khoảng 29 |
| Theo cấp (lượt 2) | | A1 9, A2 6, B1 6, B2 3, C1 khoảng 1, C2 khoảng 4 |

- Gộp hai lượt: khoảng 31/120 (một phần tư danh từ). Ước cho 5.297 danh từ của web: **khoảng 1.000 đến 1.200 thẻ**, nhiều nhất ở A1 đến B1. Mẫu nhỏ, sai số lớn.
- Khoảng 1.800 thẻ đáng có ảnh (danh từ cụ thể); phần còn thiếu ảnh tự do trên Wikimedia (bàn phím, bóng đá, ông chủ, băng gạc…) để không ảnh.
- Động từ, tính từ, cụm từ, từ trừu tượng: không gắn ảnh.

## 2. Bẫy đã gặp (vì vậy mọi ảnh phải có người duyệt)

- Sai nghĩa: Schild ra chai bia (hãng Schild), Werk ra nấm (lượt 1), Fußball ra bóng bầu dục Mỹ, Balken ("bar") ra quán bar, Konversion ra ảnh đen.
- Không hợp app học: Geschlecht ra ảnh khoả thân, Differenzierung ra ảnh mô ung thư, Gefängnis (Wikidata) ra nhà tù Abu Ghraib.
- Openverse không khoá bị chặn (429) sau khoảng 10 lượt tìm: không dùng.

## 3. Các bước

1. **Phạm vi:** danh từ A1, A2 (1.191 thẻ) trước, rồi B1 (816). B2 đến C2 sau cùng, tỉ lệ thấp.
2. **Tìm theo lô:** `tools/anh-tu/tim_tu.py` (lượt 2) chạy trên GitHub, mỗi lô 120 đến 200 từ (khoảng 10 đến 15 phút). Mẫu lô lấy từ `wortschatz/forms.jsonl`, khoá là `card_key` (`lw-v-…`) để nạp đúng thẻ.
3. **Duyệt:** Claude xem tờ ảnh từng lô, chọn ảnh rõ nghĩa, bỏ ảnh nhạy cảm, sai nghĩa, ảnh cũ mờ, ảnh có chữ hay logo lớn; ghi `tools/anh-tu/chon.json` (mỗi dòng: `card_key`, tên file Commons, giấy phép, trang mô tả, tác giả). Từ nhạy cảm (giới tính, bệnh, bạo lực, tội phạm) không gắn ảnh. Người dùng xem tờ ảnh đã chọn của lô A1 trước khi làm tiếp.
4. **Kho file:** thư mục dùng chung mới `shared/anh-tu` (nối vào `public/anh-tu`, như `anh-ngay`); mỗi ảnh một file JPEG rộng 480px (khoảng 35 KB), thêm 240px nếu thẻ nhỏ cần. Khoảng 1.100 ảnh ≈ 40 MB; trần riêng 100 MB (`config/anh_tu.php`). Máy chủ alwaysdata Free có 1 GB cho mọi thứ.
5. **Ghi vào database:** `cards.image` = `p-<mã>`, `image_quality` = 2 (khớp nghĩa); file ghi vào `media_assets` (`kind` image, `hash` sha1 nội dung, `source_id` trỏ nguồn Wikimedia); tên file Commons, giấy phép, tác giả, trang mô tả lưu để quản trị tra lại, không hiện cho người học. Các gói nhập lernweb không ghi cột `image`, nên nhập lại không mất ảnh.
6. **Code (nhánh `work/anh-tu-vung`, ghi vào `docs/phoi-hop.md` trước):** lệnh `app:nap-anh-tu {file} {--thu}` theo mẫu `app:nap-anh-ngay` (tải bằng User-Agent riêng, kiểm JPEG, thu nhỏ bằng GD, một ảnh hỏng thì bỏ qua, `--thu` chỉ kiểm); dòng `deploy/remote-deploy.sh` nối `shared/anh-tu`; test bằng `Http::fake`; diễn tập trên bản sao database.
7. **Hiện ảnh trên app:** đợt 14 của phiên Giao diện L (cách hiện Fable đề xuất 19/12: ảnh nhỏ cuối dòng ở danh sách, nửa trên thẻ học; từ không ảnh thì không có ô trống). Dữ liệu nạp trước cũng không hiện gì cho tới khi đợt 14 xong.
8. **Lên web thật (chờ người dùng đồng ý):** đưa code lên `main`, deploy, chạy `app:nap-anh-tu --thu`, rồi chạy thật cho lô đã duyệt.

## 4. Lô A1 (21/12, người dùng đồng ý làm lô A1)

- 591 danh từ A1 của gói tu-vung → lọc tay còn 305 từ cụ thể đáng có ảnh (`tools/anh-tu/a1.json`; bỏ thứ, tháng, đơn vị, từ ngữ pháp, từ trừu tượng).
- Tìm bằng `tools/anh-tu/tim_tu.py` (workflow `thu-anh-tu` trên nhánh `thu/anh-tu-vung`, chạy tuần tự vì Wikimedia trả 429 khi gọi song song): 282/305 từ có ít nhất một ứng viên.
- Duyệt: bốn lượt xem tờ ảnh theo luật ở mục 2 (ảnh chụp, đúng nghĩa, đúng giới cho từ chỉ người, hợp app học, rõ khi nhỏ), rồi xem lại toàn bộ ảnh đã chọn; bỏ thêm 13 ảnh (sai nghĩa như Umkleidekabine ra tủ khoá, Kaffeehaus ra quán Paris, Taxifahrer không có taxi; ảnh mờ, ảnh cũ; hai ảnh Wikidata có giấy phép "Attribution" và "No restrictions").
- Kết quả lần đầu: 134 thẻ A1 có ảnh (thay ở mục 5) (`database/data/anh-tu.json`: `card_key`, `de` để người đọc, `url` ảnh thu nhỏ của Commons, `giay_phep`, `file_commons`, `tac_gia`, `trang`).
- Lên web thật (chờ người dùng đồng ý): đưa nhánh `work/anh-tu-vung` lên `main`, deploy (tạo `shared/anh-tu`), chạy `php artisan app:nap-anh-tu --thu` rồi `php artisan app:nap-anh-tu` trên máy chủ. Khoảng 134 × 30 KB ≈ 4 MB.

## 5. Chuẩn "ảnh nghệ thuật" (người dùng 21/12, sau khi xem 134 ảnh: "hình ảnh có yếu tố nghệ thuật, ý nghĩa rõ ràng")

- Tìm lại 305 từ A1 (lượt 3): mỗi từ tới 6 ứng viên, ưu tiên ảnh gốc Unsplash, Pexels trên Commons (ảnh stock, CC0 lúc đăng); 288 ảnh stock mới.
- Duyệt theo chuẩn mới: ảnh đẹp kiểu stock hay tạp chí (bố cục có chủ ý, ánh sáng và màu đẹp, nền gọn, chủ thể nét), nghĩa nhìn là hiểu kể cả khi nhỏ 48px; bỏ ảnh chụp vội, ảnh tư liệu, ảnh cũ đen trắng, cảnh rối. Giữ thêm 23 ảnh của lần đầu đạt chuẩn này.
- Kết quả: **155 thẻ A1 có ảnh** (`database/data/anh-tu.json`), thay cho 134 ảnh lần đầu.
- Giới hạn của Wikimedia: ảnh stock CC0 trên Commons ít; từ chỉ người, nghề, đồ dùng văn phòng thường chỉ có ảnh tư liệu. Muốn nhiều ảnh đẹp hơn thì cần nguồn stock như Pixabay (người dùng 21/12 đã chọn chỉ Wikimedia).

## 6. Một khung cố định, thêm Pixabay (người dùng 21/12)

- Câu hỏi: "có cần phải chọn ảnh có chung 1 kích thước nhất định để khi bỏ lên hệ thống thì khi học từ vựng giao diện không bị nhảy không". Có: lệnh nạp cắt mọi ảnh về hai file cố định, không phụ thuộc ảnh gốc.
  - `<mã>.jpg` 640 × 480 (4:3): thẻ học rộng tối đa 640px, ảnh chiếm khoảng nửa trên; 4:3 đủ thấp để chữ vẫn nằm trong màn điện thoại (360px rộng → ảnh cao 270px) và gần tỉ lệ của phần lớn ảnh chụp, nên cắt mất ít.
  - `<mã>-v.jpg` 96 × 96: ảnh nhỏ cuối dòng danh sách (48px, màn 2x).
  - Cắt quanh điểm giữ `tam` = [x%, y%] của từng mục trong `anh-tu.json` (mặc định giữa ảnh), để vật chính không bị cắt mất. Máy không có GD thì giữ file gốc cho cả hai.
- Màn học **chưa hiện ảnh thẻ** (21/12): API đã trả `image`, nhưng app chưa vẽ. Phần hiện ảnh là đợt 14 của phiên Giao diện L; đã ghi khung đề nghị ở `docs/phoi-hop.md`.
- Pixabay: cần khoá API miễn phí, người dùng tự đăng ký và lưu thành secret `PIXABAY_KEY` của repo (không dán vào chat, không ghi vào mã). Điều khoản Pixabay không cho dùng thẳng link ảnh lâu dài, nên ảnh được chọn sẽ tải về lúc tìm và lưu trong `database/data/anh-tu/`, mục trong `anh-tu.json` có `"nguon": "pixabay"`, `url` là đường dẫn file đó; máy chủ không cần khoá. Giấy phép: Pixabay Content License (không bắt ghi tên, vẫn lưu tên tác giả và trang gốc).
- Lượt Pixabay 21/12 (khoá do người dùng lưu thành secret): 150 từ A1 còn thiếu, mỗi từ 6 ứng viên, duyệt theo chuẩn mục 5 → 109 ảnh, xem lại sau khi cắt khung bỏ thêm 4 (der Aufzug, der Boden, der Preis, das Gepäck) → **105 ảnh**. File ở `database/data/anh-tu/pixabay-<id>.jpg` (đã thu nhỏ, cạnh ngắn vẫn đủ cho khung 640 × 480; tổng khoảng 9 MB), mục trong `anh-tu.json` có `"nguon": "pixabay"`. Lô A1 nay có **260 ảnh** (155 Wikimedia + 105 Pixabay).
- 45 từ A1 vẫn chưa có ảnh: nghề có giống cái không có ảnh đúng giới (die Lehrerin, die Köchin, …), từ nhiều nghĩa mà Pixabay hiểu sai (der Schüler → con ngươi, der Weg → dải Ngân Hà, das Erdgeschoss → lá rừng), phòng không ra đúng (Kinderzimmer, Einzelzimmer, Umkleidekabine), bộ phận cơ thể chỉ ra ảnh thú, và vài món ăn.

## 7. Đợt 2 (người dùng 27/12 20:06: "bạn hãy tìm thêm hình cho các từ chưa có hình")

- Phạm vi: chọn tay 1.959 thẻ có nghĩa nhìn thấy được trong 14.948 thẻ chưa có hình (A1 đến B1, vài từ B2, từ theo chủ đề `lw-s`); lần này có cả động từ và tính từ khi ảnh nói rõ nghĩa (schwimmen, rot, müde). Từ trừu tượng, từ nhạy cảm, bộ phận máy móc và luật chơi quá chi tiết thì không ảnh.
- **Kết quả: 1.878 thẻ mới, tổng 2.138 thẻ có hình** (A1 510, A2 296, B1 135, B2 trở lên 30, theo chủ đề 1.167), dùng 1.785 ảnh khác nhau. 231 thẻ trong số đó là cùng một từ, cùng nghĩa ở bộ khác nên dùng chung ảnh.
- **Đừng dùng kho tìm kiếm của Commons cho danh sách dài:** nó trả 200 kèm lỗi `cirrussearch-too-busy-error`, ba tiếng chỉ được 240 từ. Cách nhanh: đi hết các file có bản mẫu `Unsplash`, `Pixabay`, `Pexels`, `Pexels-Cc-zero` (37.800 file, một job 5 phút: `tools/anh-tu/chi_muc.py lap` trên nhánh `thu/anh-tu-vung`), rồi khớp cụm từ với tên file, thể loại, mô tả ngay trên máy.
- Từ nào Wikimedia không có ảnh đạt thì tìm Pixabay bằng một cụm tiếng Anh (`tim_pixabay_dot2.py`, 560 từ, tải 444 ảnh đã chọn); ảnh cất trong repo đã cắt sẵn 640 × 480. Ảnh nền trong suốt của Pixabay (PNG) ra sọc màu khi đổi sang JPEG: bỏ.
- Mọi ảnh được xem hai lần: lúc chọn (tờ 5 ứng viên) và sau khi tải đúng địa chỉ, cắt đúng khung (loại thêm 22 ảnh: sai nghĩa như Eidechse ra tắc kè hoa, chữ hay thương hiệu to, vật quá nhỏ).
- Lệnh nạp: nghỉ 0,4 giây giữa hai lần tải, chờ theo Retry-After khi bị 429, hai thẻ liền nhau cùng ảnh chỉ tải một lần; trần kho 300 MB.

## 8. Soát lại 260 ảnh của đợt 1 (người dùng 28/12 10:19: "Hình cũ giữ nguyên, thay thế những hình chưa phù hợp nếu có")

- Xem cả 260 ảnh đúng khung thẻ, giữ 224 ảnh, **thay 36 ảnh** không nói rõ nghĩa của từ: der Schlüssel chỉ còn cái thân chìa, der Fluss là mũi thuyền kayak, der Zug là khoang tàu cũ, der Reis là cây lúa, die Kreuzung là nút giao đường cao tốc, die Hose chỉ có hai ống quần… Bảy thẻ của đợt 2 đang dùng chung các ảnh đó cũng đổi theo.
- Ảnh thay đều từ Pixabay, đã xem lại ở đúng khung 640 × 480.
- Mục có `thay_cho` (trang gốc của ảnh cũ): lệnh `app:nap-anh-tu` chỉ thay khi thẻ đang dùng đúng ảnh cũ đó. Thẻ đã thay rồi, hay người quản trị đã tự chọn ảnh khác, thì để yên; vì vậy chạy lại không ghi đè gì. Muốn thay thêm ảnh sau này thì cũng ghi như vậy, đừng dùng `--tai-lai` (nó tải lại cả hai nghìn ảnh).
- Tờ soát ảnh Wikimedia vẽ bằng `tools/anh-tu/kiem.py` trên nhánh `thu/anh-tu-vung` (môi trường của Claude không mở được Wikimedia).
- **Đã ghi vào web thật 28/12** (người dùng đồng ý 10:19; chạy thử run 52255988749, ghi run 52256166798, 15 phút): gắn 1.914 (1.878 mới, 36 thay), giữ 224, bỏ qua 0; kho ảnh 105 trên 300 MB, 3.562 file. Đã xem ở vai khách: 155 ảnh của tám phần A1 mở được hết.

## 9. Đợt 3 (người dùng 30/12 01:25: "bổ sung từ vựng chưa có hình ảnh đính kèm, tham khảo kho ảnh của bing wallpaper và image of the day")

- Ảnh của Bing có bản quyền của người chụp và hãng ảnh nên chỉ tham khảo phong cách (phong cảnh, ánh sáng, một chủ thể rõ); file lấy từ Wikimedia Commons (CC0) và Pixabay.
- Kết quả: **838 thẻ mới, tổng 2.976 thẻ có hình**. 910 cụm tìm cho 981 thẻ: 459 cụm chọn trong kho Commons đã lập ở đợt 2, 451 cụm tìm Pixabay. Lần này có tên nước, tháng, màu, và danh từ trừu tượng khi có hình quen thuộc (die Hoffnung, die Entscheidung).
- Xem hai lần như đợt 2. Bỏ thẻ mà ảnh đúng chữ nhưng sai nghĩa của thẻ (der Rock là nhạc rock, das Herz là chất cơ, die Säule là cột biểu đồ), ảnh quá tối, chủ đề nhạy cảm (tị nạn, biểu tình).
- **Đã ghi vào web thật 30/12** (người dùng đồng ý 04:52; chạy thử run 52629283909, ghi run 52629492168, 7 phút): gắn 838, giữ 2.138, bỏ qua 0; kho ảnh 149 trên 300 MB.

## 10. Đợt 4: mọi thẻ A1, A2 đều có hình (người dùng 30/12 05:50: "các từ đơn giản như thứ ngày tháng thời gian màu sắc đến giờ này vẫn chưa có", "A1 và A2 trong hôm nay phải bổ sung toàn bộ hình ảnh")

- **1.671 thẻ mới, tổng 4.647; 2.385 thẻ A1, A2 không thẻ nào thiếu.** Thêm các thẻ số, giờ, thứ, tháng, đơn vị đo của gói theo chủ đề (`tu-chu-de`).
- **305 thẻ dùng hình tự vẽ** (228 hình): số, số thứ tự, giờ trên mặt đồng hồ, thứ, hôm qua hôm nay ngày mai, tuần, tháng, phân số, giới từ chỉ chỗ, hướng đi, mức thường xuyên, nhiều ít. Ảnh chụp không nói rõ các nghĩa này. Danh sách `tools/anh-tu/ve-hinh.json`, vẽ lại bằng `node tools/anh-tu/ve_hinh.mjs <thư mục ra>`. Nguồn mới `lernbuch` của `app:nap-anh-tu` chỉ nhận file `database/data/anh-tu/ve-….jpg`.
- 1.366 thẻ dùng ảnh Pixabay: 1.361 cụm tìm, tờ duyệt dày (`tim_day.py`, nhánh `thu/anh-tu-vung`), 175 cụm tìm lại lần hai, xem lại lần cuối ở đúng khung cắt. Từ trừu tượng và câu nói (obwohl, Das kommt darauf an.) có ảnh gợi tình huống, không phải ảnh nói đúng từng chữ.
- Bẫy: ảnh PNG nền trong của Pixabay ra JPEG thành sọc màu; thấy sọc thì chọn ảnh khác.
- **Đã gắn vào database web thật 30/12** (run 52677330427: gắn 1.671, kho ảnh 217,1 trên 300 MB). Số 0 đến 20 chỉ vẽ con số, bỏ khung mười ô (người dùng 30/12 09:57).

## 11. Đợt 5: thẻ B1, B2 (người dùng 02/01/2027 14:44: "hãy tìm hình cho B1 và B2")

- **1.908 thẻ mới, tổng 6.555.** B1 còn 201 thẻ và B2 còn 451 thẻ chưa có hình trong 2.562 thẻ thiếu lúc bắt đầu. Các thẻ đó là từ không có ảnh nói đúng nghĩa (die Abmahnung thì có, der Anspruch, beruhen auf, die Amtszeit thì không) hoặc chỉ tìm ra ảnh nhạy cảm (người tị nạn, chính khách, nghèo đói): để trống tốt hơn ảnh sai.
- Nguồn Pixabay, hai lượt tìm (2.295 rồi 336 cụm), mỗi từ bốn ảnh để chọn; ảnh đã chọn xem lại lần hai ở đúng khung cắt 640 × 480, bỏ ảnh sọc màu (PNG nền trong), nhãn hiệu thấy rõ, ảnh nhạy cảm. Từ trừu tượng có ảnh gợi tình huống, không nói đúng từng chữ.
- Ba thẻ (`verspätet`, `jährlich`, `niemals`) dùng lại ảnh của thẻ cùng nghĩa ở A1, A2.
- Trần kho ảnh `anh_tu.tran_mb` nâng từ 300 lên 500 MB; thư mục ảnh trong kho mã nguồn 203 MB.
