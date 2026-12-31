# Lời giải thích sau khi làm bài và bản sửa 31/12/2026

Người dùng gửi file `Lernbuch-EN-VI.json` và gói tiện ích `Lernbuch-Web.zip` (vá đè lên trang trong trình duyệt), đồng ý 31/12 23:30 và 23:34:
đợt 1 làm trên nhánh `work/giai-thich`, đợt 2 làm bản mẫu trước. Không cài tiện ích: nó dò từng câu chữ trên màn hình, web đổi chữ là hỏng.

## Đợt 1 (nhánh `work/giai-thich`, chưa lên `main`)

- **Lời giải thích**: `database/data/lernweb-giai-thich.json` (mã câu → tiếng Anh, 415 câu), tiếng Việt ở `ban-dich/vi/giai-thich.jsonl`.
  `SuaKhoaHoc` gắn vào câu lúc đọc chương, `ChuyenBaiTap` đưa vào `exercises.explanation`; màn làm bài đã có chỗ hiện. Mã lạ thì báo lỗi; chương phải
  có trong mục `chuong` của `lernweb-sua.json`. Sửa đề câu nào thì soát lại lời giải thích của câu đó.
- **Đề hai nghĩa**: 16 câu thay đề ("Sie ___" thành "Lea ___"); chín câu mình đã sửa hay đã nhận hai đáp án thì giữ bản của mình.
- **Trọng âm của số**: bài cũ dạy sech-**ZEHN**, sai: *dreizehn* đến *neunzehn* nhấn ở âm tiết đầu, phân biệt với *-zig* bằng phần đuôi. Sửa ở K02.S04,
  K36.S04, K53.S04 cùng năm câu hỏi (K02.S04.B00.Ü16.01, .02, K36.S04.B00.Ü34.03, K53.S04.B00.Ü34.05 và lời giải thích của .04).
- **Chữ**: du, ihr, Sie (K01.S01.B03), Konjunktiv II (K20.S01.B03), đuôi -ig (K02.S04), lời dặn K01.S01.B04.Ü1 và K01.S02.B04.Ü6.
- **Lỗi màn hình**: dấu `*` lộ ra khi câu nghiêng mở đầu bằng chữ đậm (`lib/md.ts`); từ Bài nói sang Đọc theo, Bộ đề nói giữ cấp đang xem; số câu ở
  tên chặng của bài đọc chỉ tính câu có chấm; 17 bài `lesen-b2-*` có kiểu mới `article` (Bài báo), nên cấp B1 có thêm hàng lọc thể loại.

Lên `main` xong thì ghi ba gói `khoa-hoc`, `ban-dich`, `doc` (đều hỏi người dùng trước), rồi tạo và chép giọng cho câu tiếng Đức đã đổi
(`giong-doc`: `tao` với `nguon=may-chu`, `chep`).

Còn sót: chừng mười dòng dữ liệu gốc lồng nghiêng trong nghiêng (K11, K12, K22, K28, K38, K42, K56, K66) vẫn lộ dấu sao.

## Đợt 2

Người dùng 01/01/2027 01:07: phiên Nội dung chỉ làm hệ thống và dữ liệu, phần giao diện giao phiên khác theo kế hoạch.

- **Dữ liệu và API** (nhánh `work/du-lieu-dot-2`): `database/data/goi-y-bai-hoc/{ngu-phap,doc,noi,viet,ngu-lieu,dien-cau}.json`, đọc thẳng từ mã nguồn bằng
  `App\Support\GoiYBaiHoc`: không có bảng, không phải nhập, lên `main` là có. Chữ giải thích là `{en, vi}`; thêm tiếng thứ ba thì thêm khoá. 151 câu ví dụ thiếu
  bản dịch trong file gốc đã dịch đủ hai tiếng. Trường mới: `cards` (ngữ pháp), `focus` (đọc), `plan` (nói, viết), `refs` (câu bài tập), `quick` (Điền câu khi rỗng).
- **Giao diện**: `docs/viec-giao-dien-goi-y-bai-hoc.md`.

## Đợt 3 (chưa duyệt chi tiết)

Từ file `Cap_nhat_bai_hoc_A0-C2.json`: 10 bài mở đầu cho người chưa biết gì, 13 bài đọc nhanh, 17 tình huống nói.
