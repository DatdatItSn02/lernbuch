# Lời giải thích sau khi làm bài và bản sửa 31/12/2026

Người dùng gửi file `Lernbuch-EN-VI.json` và gói tiện ích `Lernbuch-Web.zip` (vá đè lên trang trong trình duyệt), đồng ý 31/12 23:30 và 23:34:
đợt 1 làm trên nhánh `work/giai-thich`, đợt 2 làm bản mẫu trước. Không cài tiện ích: nó dò từng câu chữ trên màn hình, web đổi chữ là hỏng.

## Đợt 1 (lên `main` và web thật 01/01/2027, bản `be069be`)

- **Lời giải thích**: `database/data/lernweb-giai-thich.json` (mã câu → tiếng Anh, 415 câu), tiếng Việt ở `ban-dich/vi/giai-thich.jsonl`.
  `SuaKhoaHoc` gắn vào câu lúc đọc chương, `ChuyenBaiTap` đưa vào `exercises.explanation`; màn làm bài đã có chỗ hiện. Mã lạ thì báo lỗi; chương phải
  có trong mục `chuong` của `lernweb-sua.json`. Sửa đề câu nào thì soát lại lời giải thích của câu đó.
- **Đề hai nghĩa**: 16 câu thay đề ("Sie ___" thành "Lea ___"); chín câu mình đã sửa hay đã nhận hai đáp án thì giữ bản của mình.
- **Trọng âm của số**: bài cũ dạy sech-**ZEHN**, sai: *dreizehn* đến *neunzehn* nhấn ở âm tiết đầu, phân biệt với *-zig* bằng phần đuôi. Sửa ở K02.S04,
  K36.S04, K53.S04 cùng năm câu hỏi (K02.S04.B00.Ü16.01, .02, K36.S04.B00.Ü34.03, K53.S04.B00.Ü34.05 và lời giải thích của .04).
- **Chữ**: du, ihr, Sie (K01.S01.B03), Konjunktiv II (K20.S01.B03), đuôi -ig (K02.S04), lời dặn K01.S01.B04.Ü1 và K01.S02.B04.Ü6.
- **Lỗi màn hình**: dấu `*` lộ ra khi câu nghiêng mở đầu bằng chữ đậm (`lib/md.ts`); từ Bài nói sang Đọc theo, Bộ đề nói giữ cấp đang xem; số câu ở
  tên chặng của bài đọc chỉ tính câu có chấm; 17 bài `lesen-b2-*` có kiểu mới `article` (Bài báo), nên cấp B1 có thêm hàng lọc thể loại.

Đã ghi ba gói trên web thật: `ban-dich` (426 mới, 1 sửa), `khoa-hoc` (420 câu, 2 bài ngữ pháp, 3 phần, 2 khối), `doc` (17 bài). Giọng: lượt tạo `53018952808`, 12 file, đã chép.

Còn sót: chừng mười dòng dữ liệu gốc lồng nghiêng trong nghiêng (K11, K12, K22, K28, K38, K42, K56, K66) vẫn lộ dấu sao.

## Đợt 2

Người dùng 01/01/2027 01:07: phiên Nội dung chỉ làm hệ thống và dữ liệu, phần giao diện giao phiên khác theo kế hoạch.

- **Dữ liệu và API** (lên `main` 01/01/2027): `database/data/goi-y-bai-hoc/{ngu-phap,doc,noi,viet,ngu-lieu,dien-cau}.json`, đọc thẳng từ mã nguồn bằng
  `App\Support\GoiYBaiHoc`: không có bảng, không phải nhập, lên `main` là có. Chữ giải thích là `{en, vi}`; thêm tiếng thứ ba thì thêm khoá. 151 câu ví dụ thiếu
  bản dịch trong file gốc đã dịch đủ hai tiếng. Trường mới: `cards` (ngữ pháp), `focus` (đọc), `plan` (nói, viết), `refs` (câu bài tập), `quick` (Điền câu khi rỗng).
- **Giao diện**: `docs/viec-giao-dien-goi-y-bai-hoc.md`.

## Đợt 3 (người dùng 01/01/2027 09:46: làm rồi đưa lên web thật)

Gói mới `bo-sung` (`GoiBoSung`), đọc `database/data/lernweb-bo-sung.json` trong mã nguồn; tiếng Việt ở `ban-dich/vi/bo-sung.jsonl`. Dùng bảng và màn có sẵn.

- **Bắt đầu từ số 0**: bộ bài tập `bat-dau`, 10 bài ngắn, 20 câu, gói Free làm được. Máy chủ luôn trả cả bộ đúng thứ tự (`BaiTap::BO_BAT_DAU`).
- **13 bài đọc nhanh** `kurz-01` đến `kurz-13` (A1 đến C2), mỗi bài một câu hỏi, đứng trước các bài dài cùng cấp. C1 và C2 lần đầu có bài đọc.
- **17 hội thoại đời thường** `alltag-01` đến `alltag-17` ở mục Nghe, xếp vào chương. Tên bài phải có chữ cái của bài ("K02B · …"): thiếu thì app lấy làm tên chương.
  `GET nghe/{id}` có thêm `talk` (vai người học đóng, việc viết, câu mẫu) từ `goi-y-bai-hoc/nghe.json`.
- So với file gốc: viết câu hỏi nghe bằng tiếng Đức, thêm lựa chọn sai thứ ba cho bài đọc và bài nghe, thêm người nói, bảng từ, và mọi bản dịch tiếng Anh.

Đã ghi trên web thật 01/01/2027 (bản `54ed878`): `ban-dich` 192 mới, `bo-sung` đủ số; giọng: lượt tạo `53082124700`, 147 file, đã chép. Giao diện: việc 6 đến 8 của `docs/viec-giao-dien-goi-y-bai-hoc.md`.
