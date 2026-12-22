# Đề thi thử tự soạn, đợt 20: Goethe-Format A1, đề 1

Opus làm 22/12. Nhánh `work/giao-dien-l`. Người dùng 22/12: chọn hướng (b) (soạn đề mới, không nhập đề trong thư mục "Luyện thi", xem `docs/viec-giao-dien-l-dot-19.md` mục 6), "bắt đầu từ A1".

## Đề

`database/data/de-thi/goethe-a1-01.json`: 11 phần, 80 phút, 60 điểm thô × 1,66 = 100, đạt từ 60.

| Kỹ năng | Phần | Điểm |
| --- | --- | --- |
| Nghe | h1: 6 hội thoại ngắn (a, b, c); h2: 4 thông báo (đúng, sai); h3: 5 tin nhắn điện thoại (a, b, c) | 6 + 4 + 5 |
| Đọc | l1: hai e-mail (đúng, sai); l2: chọn một trong hai quảng cáo; l3: biển báo, giấy dán (đúng, sai) | 5 + 5 + 5 |
| Viết | s1: điền 5 ô biểu mẫu (máy chấm); s2: e-mail khoảng 30 từ, 3 ý (AI chấm) | 5 + 10 |
| Nói | p1: tự giới thiệu; p2: hỏi và trả lời; p3: nhờ vả (mỗi phần tối đa 30 giây, AI chấm) | 3 + 6 + 6 |

- Mọi chữ tự viết. Đã so từng cụm 6 từ với đề mẫu Goethe A1 và đề luyện telc A1: không trùng.
- Khác đề thật: phần Nghe không có hình (câu 1 đến 6 lựa chọn bằng chữ), nghe lại bao nhiêu lần cũng được; phần Nói một mình (đề thật thi theo nhóm).

## Nhập

`php artisan app:nhap-de-thi [mã] [--ghi] [--xuat-ban]` (`App\Support\De\DeThi`). Không cờ: chỉ kiểm. `--ghi`: nháp. `--ghi --xuat-ban`: người học thấy. Trên web thật: workflow **nhap-de-thi** (`chay-thu`, `ghi-nhap`, `xuat-ban`), đọc file đi theo bản đang chạy.

- Mã nội dung `dt-<mã đề>-<mã phần>`; nguồn `lernbuch-de-thi`. Nội dung `dt-` không hiện ở thư viện Đọc, Nghe, Viết, Nói (`DeThi::boKhoiThuVien`), chỉ mở từ đề. Không có migration.
- Thêm đề mới: thêm một file JSON cùng khuôn; `DeThi::kiem` bắt lỗi (câu chứng minh phải có nguyên văn trong bài, tổng điểm bằng `thang.raw_max`).
- Phần Viết 2 dùng bảng tiêu chí `G-A1-P2` của gói `viet`; chưa có thì dùng tiêu chí trong file và báo.

## Màn làm đề (áp dụng cho mọi đề luyện)

- Đọc và Nghe hiểu khi mở từ đề: không chấm từng câu, không lộ đáp án; nút là "Câu tiếp", câu cuối "Nộp phần này", nộp xong mới thấy câu sai và câu chứng minh. Ngoài đề vẫn chấm từng câu như đợt 18c.
- Bài mẫu của đề viết ẩn tới khi nộp. Đề có phần Nói mà tài khoản chưa bật AI thì báo trước các phần AI chấm được 0 điểm.

- Người dùng 22/12 (22:04, ảnh chụp điện thoại): mở đề chỉ thấy danh sách phần, không thấy chỗ vào làm (nút Bắt đầu nằm sau 11 phần). Sửa: nút Bắt đầu làm (nền `nhan`, rộng hết màn trên điện thoại) và một dòng dặn cách làm nằm ngay dưới phần giới thiệu, trên danh sách phần; có kết quả rồi thì nút Làm lại đề vẫn ở sau kết quả.

## Còn lại

1. ✅ Lên `main` và web thật 22/12 (bản `db9de0d`), đề đã xuất bản bằng workflow `nhap-de-thi` (`xuat-ban`; chạy lại 0 mới, 0 sửa). Nên có người giỏi tiếng Đức đọc lại.
2. ✅ 22/12 lên `main` và web thật (bản `0d41938`), đã xuất bản: thêm bốn đề A1 (`goethe-a1-02` đến `05`, cùng khung với đề 1), đã so với ba đề Goethe A1 và đề telc A1. Người dùng 22/12 (19:10): soạn đủ đề rồi mới lên `main`, không cần hỏi lại từng lần.
3. ✅ A2 (22/12, bản `2b0747d`, đã xuất bản trên web thật): năm đề `goethe-a2-01` đến `05`, mỗi đề 13 phần, 105 phút, 80 điểm thô × 1,25 = 100: Đọc 4 phần × 5 câu, Nghe 4 phần × 5 câu, Viết 2 (SMS, e-mail; bảng `G-A2-P1`, `G-A2-P2`), Nói 3. Đã so với hai đề Goethe A2 và đề telc A2. Khác đề thật: Nghe phần 2, 3 chọn bằng chữ thay cho hình; phần Nói một mình; web chỉ xét tổng 60/100, đề thật còn đòi riêng phần viết 45/75 và phần Nói 15/25. Câu hỏi có hơn 4 lựa chọn thì xếp theo chữ (`BaiDoc::luaChon`), câu không khớp gì ghi `"ev": null`, đề tối đa 16 phần.
4. Việc kế tiếp nằm ở lộ trình `docs/lo-trinh-de-thi.md` (Fable viết 22/12): đợt 21 sửa màn làm đề (`docs/viec-de-thi-dot-21.md`, bản mẫu `design/mau/lam-de.html`), đợt 22 là B1 theo mô-đun (`docs/viec-de-thi-dot-22.md`), rồi B2, C1, telc.
