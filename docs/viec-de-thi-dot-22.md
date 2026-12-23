# Đề thi thử, đợt 22: B1 Goethe-Format, 5 bộ × 4 mô-đun

**Kết quả (Opus, 23/12): xong, lên web thật (bản `aa4c77e`).** 20 đề luyện, 75 phần, 300 câu; nhập lại 0 mới 0 sửa; không cảnh báo thiếu bảng tiêu chí; so trùng cụm 6 từ với ba file PDF B1 đọc được chữ: không trùng (hai cuốn sách nghe lớn chưa so). Bản duyệt gửi người dùng 23/12, chờ người giỏi tiếng Đức đọc.

Fable viết 22/12 (23:30). Người làm: Opus. Nhánh `work/giao-dien-l`. Làm **sau đợt 21** (không có tự chấm thì mô-đun Schreiben, Sprechen chỉ dùng được với tài khoản có AI).

## 1. Kết quả cần có

20 đề luyện trên web thật: năm bộ, mỗi bộ bốn mô-đun, mỗi mô-đun một đề riêng có đồng hồ riêng (kỳ thi B1 thật cũng thi theo mô-đun, mỗi mô-đun 100 điểm, đạt từ 60). Đợt chỉ thêm nội dung cùng ba thay đổi nhỏ ở bộ nhập: CI xanh thì tự đẩy `main` và xuất bản (mục 1 của `docs/lo-trinh-de-thi.md`).

## 2. Đọc gì trước

Chỉ đọc: file này; mục 3, 4, 5 của `docs/lo-trinh-de-thi.md`; `app/Support/De/DeThi.php`; khung nội dung `tools/de-thi/mau/noi_dung_b1_khung.py` (bộ dựng `tools/de-thi/mau/tao_b1.py` đã viết và có test, không cần đọc code của nó); bảng "Ai đang giữ gì" của `docs/phoi-hop.md` trên `origin/main`. Không đọc các file đề A1, A2.

## 3. Khung file (mỗi mô-đun một file `database/data/de-thi/goethe-b1-0N-<m>.json`)

`m` là `l`, `h`, `s`, `p` (đợt 21c gom thẻ theo đuôi này; `ma` dài nhất 18 ký tự, `goethe-b1-01-l` là 14). Chung: `cap: 3`, `gioi_thieu` có câu "Das ist keine offizielle Prüfung.", `chung_chi: "Format Goethe-Zertifikat B1 · <Modul>"`, `ten: "Goethe-Format B1 · Übungstest N · <Modul>"`.

Thang điểm như thi thật, mỗi mô-đun 100 điểm, đạt từ 60:

- Lesen, Hören: mỗi câu 1 điểm, `diem` của phần bằng số câu, `thang: {"raw_max": 30, "scaled_max": 100, "factor": 3.33, "pass_points": 60}` (18 câu đúng ra 60).
- Schreiben, Sprechen: `thang: {"raw_max": 100, "scaled_max": 100, "factor": 1, "pass_points": 60}`.

| File | `phut` | Phần (`ma`, `ten`, điểm) | Nội dung mỗi phần |
| --- | --- | --- | --- |
| `-l` Lesen | 65 | `l1` Lesen, Teil 1: Ein Blog (6) | blog hay e-mail riêng 280 đến 320 từ; câu 1 đến 6 Richtig/Falsch |
| | | `l2` Lesen, Teil 2: Zwei Zeitungstexte (6) | hai bài báo, mỗi bài 170 đến 200 từ, mở bằng `## Text 1: …`, `## Text 2: …`; câu 7 đến 9 và 10 đến 12 dạng a/b/c (mỗi bài một câu ý chính, hai câu chi tiết) |
| | | `l3` Lesen, Teil 3: Anzeigen (7) | mười quảng cáo `## Anzeige A: …` tới `J`, mỗi cái 30 đến 45 từ; câu 13 đến 19: bảy tình huống, đáp án `Anzeige X` hoặc `Keine Anzeige passt.` (đúng một câu, `"ev": null`); mỗi quảng cáo dùng nhiều nhất một lần; lựa chọn sai là mười cái còn lại |
| | | `l4` Lesen, Teil 4: Meinungen (7) | một câu hỏi tranh luận và bảy ý kiến độc giả `## <Tên>`, mỗi ý 40 đến 60 từ; câu 20 đến 26 "Ist <Tên> für …?" Ja/Nein |
| | | `l5` Lesen, Teil 5: Regeln (4) | nội quy hay hướng dẫn 180 đến 220 từ, chia mục; câu 27 đến 30 dạng a/b/c |
| `-h` Hören | 40 | `h1` Hören, Teil 1: Kurze Texte (10) | năm đoạn (tin nhắn thoại, thông báo, radio), mỗi đoạn 50 đến 70 từ, mở bằng lượt `Ansage: Nummer k.`; mỗi đoạn hai câu: một Richtig/Falsch, một a/b/c (câu 1 đến 10) |
| | | `h2` Hören, Teil 2: Eine Führung (5) | một người nói (hướng dẫn tham quan, giới thiệu) 250 đến 300 từ; câu 11 đến 15 dạng a/b/c |
| | | `h3` Hören, Teil 3: Ein Gespräch (7) | hai người quen nói chuyện, khoảng 300 từ; câu 16 đến 22 Richtig/Falsch |
| | | `h4` Hören, Teil 4: Eine Diskussion (8) | người dẫn và hai khách, khoảng 400 từ; câu 23 đến 30 "Wer sagt das?" kèm một ý diễn đạt lại; ba lựa chọn là đúng ba tên người nói |
| `-s` Schreiben | 60 | `s1` Schreiben, Aufgabe 1: E-Mail (40) | e-mail riêng, `so_tu` 80, ba ý, `bang` `G-B1-P1` |
| | | `s2` Schreiben, Aufgabe 2: Meinung (40) | đề có một ý kiến ngắn của người khác trên diễn đàn (30 đến 40 từ); viết ý kiến của mình, `so_tu` 80, `bang` `G-B1-P2`, ý: "Ihre Meinung", "Begründung oder Beispiel" |
| | | `s3` Schreiben, Aufgabe 3: Formelle E-Mail (20) | e-mail trang trọng (xin lỗi, xin đổi lịch), `so_tu` 40, `bang` `G-B1-P3` |
| `-p` Sprechen | 30 | `p1` Sprechen, Teil 1: Etwas planen (33) | `kieu: long`; tình huống và bốn gạch ý; `giay_min` 90, `giay_max` 180, `so_tu` 60; bài mẫu khoảng 120 từ |
| | | `p2` Sprechen, Teil 2: Ein Thema präsentieren (48) | `kieu: long`; chủ đề và năm trang chiếu (Thema und Aufbau; eigene Erfahrung; Situation in meinem Heimatland; Vor- und Nachteile, meine Meinung; Abschluss und Dank); `giay_min` 120, `giay_max` 210, `so_tu` 120; bài mẫu 180 đến 220 từ |
| | | `p3` Sprechen, Teil 3: Über ein Thema sprechen (19) | đề in sẵn tóm tắt bài trình bày của "Partnerin" (60 đến 80 từ); người học nêu một nhận xét và hỏi một câu; `giay` 30; bài mẫu khoảng 40 từ |

- `-p` để 30 phút: 15 phút chuẩn bị như thi thật cộng 15 phút nói; ghi điều này trong `gioi_thieu`.
- Đề viết kèm `tieu_chi` dự phòng khi thiếu bảng: bốn tiêu chí `task` Erfüllung, `coherence` Kohärenz, `vocab` Wortschatz, `grammar` Strukturen, mỗi cái 10 điểm (đề `s3`: mỗi cái 5).
- Giới hạn của bộ nhập: đoạn bài đọc tối đa 2.000 ký tự (bài dài thì chia nhiều đoạn), lượt lời 400 (lời dài thì cùng người nói nhiều lượt liền nhau), tên người nói 60, câu hỏi 300, lựa chọn 200, câu chứng minh (`ev`) 300, mỗi bài đọc tối đa 20 câu, đề viết và đề nói 1.000 (tính cả câu dặn bộ dựng thêm vào), bài mẫu 4.000, 1 đến 6 ý. Bộ dựng kiểm hết các giới hạn này.
- Câu hỏi không được trùng chữ với câu khác cùng cấp (test đã kiểm): câu "Wer sagt das?" phải kèm ý diễn đạt lại, câu "Ist … für …?" khác nhau ở tên người.

## 4. Sửa bộ nhập trước khi soạn (`app/Support/De/DeThi.php`)

1. `LUA_CHON_TOI_DA` 9 → 11 (mười quảng cáo và "Keine Anzeige passt.").
2. Đề nói `kieu: "long"`: `kiem` đòi `giay_min` 30 đến 600, `giay_max` từ `giay_min` tới 900, `so_tu` 20 đến 400, `bang` là chuỗi; không đòi `giay`. Ghi `speaking_tasks`: `kind = long`, `max_seconds = 30`, `min_seconds`, `long_seconds`, `min_words`, `rubric_id` (bảng `rubrics` có `skill = speak` theo mã `bang`; trên web thật đã có sáu bảng `LW-LONG-TEXT-A1` tới `C2` của gói `noi`). Thiếu bảng: cảnh báo, `rubric_id` null (AI không chấm được, người học tự chấm). Đề `short` ghi rõ `kind = short` và ba cột kia null.
3. Test `tests/Feature/NhapDeThiTest.php`: đề nói dài nhập đủ cột, `GET noi/{id}` trả `kind: long`; có dòng `rubrics` (tự tạo trong test) thì `rubric_id` nối đúng, không có thì có cảnh báo; `giay_max` nhỏ hơn `giay_min` báo lỗi; câu 11 lựa chọn đạt, 12 lựa chọn báo lỗi. Bộ dữ liệu "mỗi cấp năm đề": thêm bốn dòng B1, mỗi mô-đun một dòng (mẫu tên `goethe-b1-*-l.json`…; Lesen 150 câu, Hören 150 câu, phần đúng/sai kiểm ở `l1`, `l4`, `h3`).

Kiểm bằng CI (đẩy riêng bước này trước khi viết nội dung).

## 5. Soạn nội dung

Theo mục 4 và 5 của lộ trình. Riêng đợt này:

- Bộ dựng có sẵn: `python3 tools/de-thi/mau/tao_b1.py tools/de-thi/noi-dung/b1 database/data/de-thi` đọc `d1.py` … `d5.py` (mỗi file một biến `DE` theo `noi_dung_b1_khung.py`), tự đánh số câu, ghép lựa chọn, thêm câu dặn, kiểm số câu, câu chứng minh, độ dài, câu trùng, tỉ lệ đúng/sai, rồi ghi bốn file cho mỗi bộ; có lỗi thì không ghi file nào, số từ lệch khung thì chỉ cảnh báo. Câu dặn và tên phần nằm trong bộ dựng: muốn đổi thì sửa ở đó. Test của bộ dựng: `python3 tools/de-thi/mau/test_tao_b1.py`.
- Một bộ đề (bốn mô-đun) khoảng 3.000 từ tiếng Đức: mỗi lượt viết **một** file `tools/de-thi/noi-dung/b1/dN.py`, chạy bộ dựng, sửa lỗi nó báo, commit `[skip ci]` (mất phiên không mất bài), rồi mới viết bộ kế. Năm bộ, năm lượt. File nội dung B1 được commit (khác A1, A2): sau này người duyệt tiếng Đức góp ý thì sửa ở đây rồi dựng lại.
- Chủ đề mỗi bộ khác nhau và không lặp chủ đề của bài cùng loại ở bộ khác (blog, bài báo, thảo luận, trình bày). Gợi ý: (1) chuyển nhà và hàng xóm, (2) học nghề và việc làm thêm, (3) sức khoẻ và thể thao, (4) du lịch và giao thông, (5) phương tiện số và thời gian rảnh.
- So trùng với `B1/B1 Goethe/*.pdf` và `B1/B1 Telc/*.pdf` (lấy về bằng `device_stage_files`); hai cuốn sách nghe lớn thì thử, không đọc được chữ thì ghi lại.
- Bản duyệt hai file: Lesen và Hören (`goethe-b1-*-[lh].json`), Schreiben và Sprechen (`goethe-b1-*-[sp].json`).

## 6. Giao

- CI xanh → đẩy `main` → workflow `nhap-de-thi` (`chay-thu`, `xuat-ban`, `xuat-ban` lần nữa 0 mới 0 sửa; chờ đợi 20 đề luyện, 75 phần). Cảnh báo thiếu bảng tiêu chí trong log thì ghi lại và báo người dùng.
- `docs/lo-trinh-de-thi.md` dòng 22, `docs/phoi-hop.md`, đoạn "Có thêm" của `docs/huong-dan-lam-viec.md` (đề nói dài trong file đề).
- Báo người dùng: số đề, cách vào, khác đề thật (Nghe không giới hạn số lần, Nói một mình, Viết và Nói do AI chấm hoặc tự chấm), hai bản duyệt, nhắc nhờ người giỏi tiếng Đức đọc.
