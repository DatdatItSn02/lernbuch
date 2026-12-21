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
