# Lộ trình đề thi thử tự soạn

Fable viết 22/12 (23:10). Người làm: Opus. Nhánh `work/giao-dien-l`. File việc đầu tiên: `docs/viec-de-thi-a1.md` (đợt 20, đã xong).

## 1. Đã chốt và đã kiểm

- Người dùng 22/12: **không nhập** đề trong thư mục "Luyện thi" (các file ghi rõ giữ bản quyền). Tự soạn đề mới theo đúng khung từng kỳ thi (số phần, số câu, thời gian, thang điểm); mọi chữ tự viết.
- Người dùng 22/12 (19:10): "thêm đề trước… không cần hỏi lại push main". Áp dụng: **đợt chỉ thêm nội dung đề** (22, 23, 24, 25) thì CI xanh là tự đẩy `main` rồi chạy workflow `nhap-de-thi`. **Đợt đổi màn hình hay cách tính điểm** (21, 26) thì hỏi trước khi lên `main`, trừ khi lời giao việc đã nói rõ.
- Trên web thật 22/12 (bản `074c91a`): A1 5 đề, A2 5 đề (350 câu Nghe và Đọc).
- Ràng buộc đã kiểm trong code và `database/sql/seed.sql`:
  - AI trên web thật chỉ mở cho tài khoản trong danh sách thử (việc 18 của người dùng, mặc định giữ). Tài khoản khác: `ai.state = hidden`.
  - Gói Free: chỉ cấp A1 (`levels = [1]`), mở được **1 đề** (`exam_prep = 1`, đếm số đề khác nhau đã từng bắt đầu), mỗi ngày 1 lượt AI chấm viết và 1 lượt AI chấm nói. Một đề A1 cần 1 lượt viết và 3 lượt nói.
  - Hệ quả: phần Viết tự do và Nói hiện được 0 điểm với hầu hết người học (A1: 25/60 điểm thô, A2: 40/80). **Đợt 21a sửa việc này trước khi thêm đề B1.**
  - Đồng hồ chạy liền từ lúc bấm Bắt đầu, không tạm dừng: từ B1 tách theo mô-đun như kỳ thi thật (mỗi mô-đun một đề luyện riêng).

## 2. Thứ tự

| Đợt | Việc | File việc | Trạng thái |
| --- | --- | --- | --- |
| 20 | A1 và A2 Goethe-Format, mỗi cấp 5 đề; lệnh `app:nhap-de-thi`; làm đề không lộ đáp án từng câu | `docs/viec-de-thi-a1.md` | xong, trên web thật |
| 21 | Màn làm đề: (a) tự chấm phần Viết tự do và Nói; (b) đi liền các phần, đồng hồ ở mọi màn; (c) danh sách đề theo nhóm, ngưỡng theo nhóm kỹ năng | `docs/viec-de-thi-dot-21.md` | lên `main` và web thật 23/12 (bản `dcae9f4`), đã nhập lại 5 đề A2 |
| 22 | B1 Goethe-Format: 5 bộ × 4 mô-đun (20 đề luyện) | `docs/viec-de-thi-dot-22.md` | lên `main` và web thật 23/12 (bản `aa4c77e`), 20 đề đã xuất bản |
| 23 | B2 Goethe-Format: 5 bộ × 4 mô-đun | viết theo mẫu đợt 22 và mục 3 | chưa viết |
| 24 | C1 Goethe-Format: 3 bộ × 4 mô-đun | như trên | chưa viết |
| 25 | telc: A2 (Start Deutsch 2), B1, B2, mỗi cấp 3 đề | như trên; B1, B2 có phần Sprachbausteine | chưa viết |
| 26 | **Chế độ thi** (người dùng 23/12: vào đề không làm được gì; muốn làm đề như thi thật): trình thi riêng, khách cũng làm được (chấm không lưu), đồng hồ từng phần thi, bài nghe tự phát đúng số lần, không trợ giúp, tự chấm Viết và Nói sau khi nộp, kết quả và xem lại | `docs/viec-de-thi-dot-26.md`, bản mẫu `design/mau/thi/` | **xong trên nhánh `work/may-ao` 25/12** (người dùng duyệt bản mẫu 25/12 12:34; khách làm được như tài khoản, lượt lưu ở tài khoản khách; Viết và Nói do AI chấm khi có AI); đưa lên `main` khi CI xanh |
| 27 | File âm thanh thay giọng máy cho phần Nghe; AI chấm Viết, Nói trong đề; lưu từng lựa chọn để xem lại từ máy khác | cần người dùng quyết (giọng đọc đang hoãn, `docs/viec-nghe-thu-giong.md`) | chưa viết |

## 3. Khung từng kỳ thi

Khung (định dạng) thì dùng; nội dung thì tự viết. B1 đã đối chiếu với đề mẫu 22/12. **B2, C1, telc là khung dự kiến: trước khi soạn, đọc lại khung trong file PDF của thư mục "Luyện thi" (chỉ đọc mục lục, lời dặn từng phần, bảng điểm; không chép nội dung).**

| Kỳ thi | Mô-đun, thời gian | Phần (số câu, dạng) | Điểm |
| --- | --- | --- | --- |
| Goethe B1 | Lesen 65' | 1 blog, 6 đúng/sai · 2 hai bài báo, 3 + 3 câu a/b/c · 3 bảy tình huống ↔ mười quảng cáo (một tình huống không khớp) · 4 bảy ý kiến, Ja/Nein · 5 nội quy, 4 câu a/b/c | mỗi mô-đun 100, đạt 60 |
| | Hören 40' | 1 năm đoạn ngắn, mỗi đoạn 1 đúng/sai + 1 a/b/c · 2 một người nói, 5 a/b/c · 3 hội thoại, 7 đúng/sai · 4 thảo luận ba người, 8 câu "ai nói" | |
| | Schreiben 60' | 1 e-mail riêng khoảng 80 từ, 3 ý (40) · 2 ý kiến trên diễn đàn khoảng 80 từ (40) · 3 e-mail trang trọng khoảng 40 từ (20) | |
| | Sprechen 15' | 1 cùng lên kế hoạch · 2 trình bày một chủ đề (5 trang chiếu) · 3 nhận xét và hỏi về bài trình bày | |
| Goethe B2 (dự kiến) | Lesen 65' | 1 bốn người viết, 9 phát biểu ↔ người · 2 bài có 6 chỗ trống, 8 câu để chọn · 3 bài báo, 6 a/b/c · 4 sáu ý kiến ↔ tiêu đề · 5 quy định, 3 câu ↔ đoạn | mỗi mô-đun 100, đạt 60 |
| | Hören 40' | 1 năm đoạn, mỗi đoạn 2 câu · 2 phỏng vấn, 6 a/b/c · 3 ba người, 6 câu "ai nói" · 4 bài nói, 8 a/b/c | |
| | Schreiben 75' | 1 bài diễn đàn từ 150 từ (60) · 2 tin nhắn công việc từ 100 từ (40) | |
| | Sprechen 15' | 1 trình bày khoảng 4 phút · 2 thảo luận | |
| Goethe C1 (dự kiến, bản mô-đun 2024) | Lesen 65', Hören 40', Schreiben 75', Sprechen 20' | đọc `C1/C1 Goethe/c1-modular_modellsatz.pdf` | mỗi mô-đun 100, đạt 60 |
| telc A2, B1, B2 (dự kiến) | một bài liền | B1, B2: Leseverstehen 3 phần (5 + 5 + 10), Sprachbausteine 2 phần (10 + 10), Hörverstehen 3 phần (5 + 10 + 5), một lá thư, nói 3 phần | 300 điểm, đạt 60% phần viết và 60% phần nói |

telc A1 là Start Deutsch 1, cùng khung với Goethe A1: không soạn riêng.

File gốc để đọc khung và để so trùng (thư mục người dùng đã nối 22/12, `F:\CongViec\tài liệu test pdf\DU LIEU WEB-20261217T020924Z-1-001\DU LIEU WEB\Luyện thi`; lấy về bằng `device_stage_files`, bản đã lấy nằm ở `/mnt/user-data/uploads/Luyện thi/`):

- B1: `B1/B1 Goethe/b1_modellsatz_erwachsene.pdf`, `B1/B1 Goethe/B1_Uebungssatz_Erwachsene.pdf`, `B1/B1 Telc/telc_deutsch_b1_zd_uebungstest_1.pdf`; hai cuốn sách nghe (`Zertifikat B1 neu 15 Übungsprüfungen.pdf` 92 MB, `Lösung& Transkription-Module B1.pdf` 71 MB) có thể là bản quét, không đọc được chữ thì bỏ qua và ghi lại.
- B2: `B2/B2 Goethe/b2_modellsatz_erwachsene.pdf`, `B2/B2 Telc/telc_deutsch_b2_uebungstest_1.pdf`. C1: `C1/C1 Goethe/c1-modular_modellsatz.pdf`. A2 telc: `A2/A2 Telc/telc_deutsch_a2_uebungstest_1-1_20241212_5090-B00-010107.pdf`.
- Không mở file `.mp3`, `.mp4`.

## 4. Quy trình soạn một cấp (để ít tốn)

1. Đọc file việc của đợt và mục 3, 5 của file này. Không đọc lại file việc các đợt trước, không đọc lại đề đã có.
2. Lấy các PDF của cấp đó về, `pdftotext -layout` ra `/tmp`, chỉ `grep` các dòng "Teil", "Minuten", "Punkte", "Aufgaben" để đối chiếu khung. Không đọc nội dung bài.
3. Viết bộ dựng `/tmp/<cấp>/tao.py` theo mẫu `tools/de-thi/mau/tao_a2.py`: nội dung viết gọn bằng bộ giá trị Python (mẫu `tools/de-thi/mau/noi_dung_a2_vi_du.py`), bộ dựng tự đánh số câu, ghép lựa chọn, kiểm câu chứng minh nằm nguyên văn trong bài, kiểm tổng điểm, rồi ghi `database/data/de-thi/<mã>.json`. Mỗi lượt viết một bộ đề (một file nội dung), chạy bộ dựng ngay.
4. So trùng: `python3 tools/de-thi/kiem_trung.py 'database/data/de-thi/goethe-b1-*.json' '/mnt/user-data/uploads/Luyện thi/B1/*/*.pdf'`. Còn cụm trùng thì viết lại câu đó (câu lệnh chung đã nằm trong `CHO_PHEP`).
5. Test: thêm cấp mới vào bộ dữ liệu của test "mỗi cấp năm đề" trong `tests/Feature/NhapDeThiTest.php` (cùng khung, mã khác nhau, câu đúng/sai không dồn một phía, không câu hỏi nào lặp).
6. Bản duyệt: `python3 tools/de-thi/ban_duyet.py '<mẫu tên file>' '/tmp/De thi thu <cấp> ban duyet.pdf'`, gửi người dùng bằng `SendUserFile`.
7. Đẩy nhánh, CI xanh, đẩy `main` (theo mục 1), chờ deploy, rồi workflow `nhap-de-thi`: `chay-thu` → `xuat-ban` → `xuat-ban` lần nữa (phải 0 mới, 0 sửa).
8. Ghi kết quả vào file việc của đợt, bảng mục 2 ở trên, `docs/phoi-hop.md`.

A1, A2: nội dung viết gọn không commit (file JSON là bản gốc). Từ B1: bộ dựng nằm ở `tools/de-thi/mau/tao_<cấp>.py` (B1 đã có `tao_b1.py`, khung `noi_dung_b1_khung.py`, test `test_tao_b1.py`; cấp sau chép rồi sửa), nội dung viết gọn commit ở `tools/de-thi/noi-dung/<cấp>/`. Không commit bản duyệt.

## 5. Luật viết đề

- Câu chứng minh (`ev`) là một đoạn con nguyên văn nằm trọn trong một đoạn văn hay một lượt lời; `DeThi::kiem` bắt lỗi này. Câu "không quảng cáo nào khớp" ghi `"ev": null`.
- Lựa chọn sai phải có nhắc tới trong bài (người làm phải hiểu mới loại được), không dài ngắn lệch hẳn so với đáp án đúng.
- Câu đúng/sai, Ja/Nein: mỗi phần số câu đúng không dưới 40% và không quá 60%. Không câu hỏi nào lặp giữa các đề của cùng cấp.
- Đúng trình độ: A1, A2 câu ngắn, thì hiện tại và Perfekt; B1 thêm Präteritum, câu phụ `weil`, `dass`, `obwohl`, `wenn`, câu quan hệ; B2 trở lên văn báo chí, bị động, Konjunktiv.
- Tên người tự đặt, đa dạng nước; không tên người thật, không nhãn hiệu thật. Địa danh thật thì được.
- Lời thoại: mỗi lượt lời tối đa 400 ký tự, có tên người nói (giọng máy đổi giọng theo người nói); số đọc bằng chữ khi cần nghe rõ ("neun Uhr zwanzig").
- Tên đề luôn có "Goethe-Format" hay "telc-Format" và giới thiệu ghi "Das ist keine offizielle Prüfung."
- Nội dung do AI soạn: mỗi cấp gửi bản duyệt, nhắc người dùng nhờ người giỏi tiếng Đức đọc.

## 6. Việc của người dùng

1. Nhờ người giỏi tiếng Đức đọc ba bản duyệt đã gửi 22/12 (A1 đề 1; A1 đề 2 đến 5; A2 đề 1 đến 5). Câu sai thì báo, sửa file rồi nhập lại (cập nhật tại chỗ, kết quả người học giữ nguyên).
2. Làm thử một đề trên điện thoại: giọng máy ở phần Nghe có rõ không.
3. Quyết định việc 18 (`docs/viec-cua-nguoi-dung.md`): AI vẫn chỉ cho danh sách thử hay mở rộng. Sau đợt 21a thì không có AI vẫn làm trọn đề được.
4. ~~Duyệt bản mẫu chế độ thi của đợt 26~~ (đã duyệt 25/12). Sau khi chế độ thi lên web thật: làm thử một đề A1 trên điện thoại thật (ở trang bìa bấm "Bật AI chấm" nếu muốn AI chấm Viết và Nói). Khi cần: có làm file âm thanh thay giọng máy không.
