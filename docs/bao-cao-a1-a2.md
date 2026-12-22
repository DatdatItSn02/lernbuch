# Báo cáo soát nội dung A1, A2

Kế hoạch: `docs/viec-hoan-thien-a1-a2.md`. Phần 1 do máy đếm, phần 2 do Claude đọc từng chương (chặng 2). Danh sách đầy đủ của phần 1: `tools/lernweb/soat/may.json`; chạy lại bằng `python3 -I tools/lernweb/soat_a1_a2.py <raw_v7> tools/lernweb/soat database/data/anh-tu.json`.

## Phần 1. Soát bằng máy (22/12/2026)

### 1.1 Kết luận

- **Không có bài hỏng về cấu trúc**: 805 bộ, 3.447 câu đều có đề và đáp án; đáp án trắc nghiệm đều nằm trong lựa chọn; không lựa chọn trùng; câu điền đều có chỗ trống; mảnh câu xếp đều ghép ra đáp án; mọi lời dặn có tiếng Anh. Máy **không** biết đáp án có đúng tiếng Đức hay không: việc đó là chặng 2.
- **Khung lộ trình đủ**: 24 chương, chương nào cũng có 3 bài (mục tiêu, từ vựng, hội thoại, ngữ pháp, bài tập), Phát âm, Văn hoá, Bốn kỹ năng, Tự kiểm.
- **Tiếng Việt: chưa có gì** (0 nghĩa, 0 ví dụ, 0 tên chương). Tiếng Anh đủ 100% ở thẻ từ và ví dụ.

### 1.2 Mục cần xem

| Loại | Số | Ý nghĩa, việc làm |
| --- | --- | --- |
| `tu_kiem_lap_bai_tap` | 45 | Câu tự kiểm chép nguyên câu đã có ở bài tập của chương (K01 1, K05 1, K07 5, K08 3, K09 4, K10 2, K11 1, K12 2, K13 4, K15 1, K16 2, K17 3, K18 3, K19 4, K20 1, K22 4, K23 3, K24 1). Người học nhớ đáp án nên điểm tự kiểm cao hơn thật. Chặng 2: quyết giữ hay đổi câu |
| `cau_trung` | 2 | Trùng ngoài phần tự kiểm: `K01.S03.B04.Ü13.05`, `K11.S06.B01.S2.04` |
| `the_tranh_chi_co_chu` | 9 | Đề nói theo "thẻ tranh" của kỳ thi, ở đây thẻ chỉ có chữ: `K04.S06.B04.S5`, `K06.S06.B04.S5`, `K07.S06.B04.S5`, `K08.S06.B04.S6`, `K09.S06.B04.S5`, `K10.S06.B04.S5`, `K11.S06.B04.S5`, `K12.S02.B04.Ü17`, `K12.S06.B04.S6`. Làm được, nhưng lời dặn nhắc tới tranh |
| `order_khong_co_manh` | 5 | Bài xếp theo bảng chữ cái `K12.S02.B04.Ü13`: app hiện thành ô gõ chữ tự chấm |
| `nhieu_tu_la` | 36 | Câu có từ hai từ chưa gặp tới chương đó (K01 8, K02 5, K03 5, K04 4, K05 3, K08 5, K09 1, K10 2, K18 2, K20 1). Nhiều câu chỉ là tên riêng; đáng xem nhất là phần Phát âm, Văn hoá, Tự kiểm của A1 (đề viết về ngữ pháp bằng tiếng Đức: Silbe, Betonung, Wortstellung) |
| `tu_trung_trong_cap` | 23 | Cùng một từ có hai thẻ trong một cấp, 10 cặp ghi cùng nghĩa: người học gặp hai lần |
| `danh_tu_thieu_mao_tu` | 2 | Weihnachten, Ostern: đúng tiếng Đức, không phải lỗi |
| `phan_khong_khoi` | 1 | `K18.S08` Mini-Test A2.1: chỉ có bảng tự chấm điểm, không có bài |
| `cau_co_tieng_anh` | 182 | Tiếng Anh nằm **trong câu hỏi hay lựa chọn** (vd gợi ý "(me)", lựa chọn "never"): không dịch thì người không biết tiếng Anh không làm được. Dịch ở chặng 4 (ít nhất; máy có thể sót) |

### 1.3 Bài tự chấm

Viết và Nói (`write`, `say`) chiếm 17 đến 26% số bộ mỗi chương; thêm dạng viết lại câu (máy so với đáp án mẫu, lệch thì người học tự chấm) là 31 đến 41%, cao nhất ở K20 đến K23. Không cần sửa, nhưng chặng 2 nên xem dạng viết lại câu có đủ các đáp án đúng khác không.

### 1.4 Theo chương

| Chương | Phần | Bài | Khối | Bộ | Câu | Bộ tự chấm (viết, nói) | Kể cả viết lại câu | Từ của bài |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| K01 (A1) | 8 | 3 | 23 | 25 | 114 | 5 (20%) | 9 (36%) | 100 |
| K02 (A1) | 8 | 3 | 23 | 26 | 129 | 5 (19%) | 9 (34%) | 99 |
| K03 (A1) | 8 | 3 | 23 | 26 | 126 | 5 (19%) | 10 (38%) | 91 |
| K04 (A1) | 8 | 3 | 23 | 28 | 124 | 6 (21%) | 9 (32%) | 120 |
| K05 (A1) | 8 | 3 | 23 | 28 | 122 | 5 (17%) | 9 (32%) | 115 |
| K06 (A1) | 8 | 3 | 23 | 29 | 124 | 6 (20%) | 10 (34%) | 92 |
| K07 (A1) | 8 | 3 | 23 | 29 | 122 | 6 (20%) | 9 (31%) | 83 |
| K08 (A1) | 8 | 3 | 23 | 31 | 126 | 7 (22%) | 10 (32%) | 87 |
| K09 (A1) | 8 | 3 | 23 | 30 | 130 | 7 (23%) | 10 (33%) | 66 |
| K10 (A1) | 8 | 3 | 23 | 29 | 114 | 7 (24%) | 11 (37%) | 84 |
| K11 (A1) | 8 | 3 | 23 | 31 | 128 | 7 (22%) | 10 (32%) | 105 |
| K12 (A1) | 8 | 3 | 23 | 35 | 165 | 9 (25%) | 13 (37%) | 101 |
| K13 (A2) | 8 | 3 | 23 | 33 | 147 | 8 (24%) | 12 (36%) | 120 |
| K14 (A2) | 8 | 3 | 23 | 35 | 156 | 7 (20%) | 11 (31%) | 99 |
| K15 (A2) | 8 | 3 | 23 | 37 | 164 | 7 (18%) | 12 (32%) | 102 |
| K16 (A2) | 8 | 3 | 23 | 33 | 132 | 8 (24%) | 12 (36%) | 95 |
| K17 (A2) | 8 | 3 | 23 | 34 | 147 | 7 (20%) | 12 (35%) | 93 |
| K18 (A2) | 9 | 3 | 23 | 34 | 135 | 9 (26%) | 13 (38%) | 80 |
| K19 (A2) | 8 | 3 | 23 | 34 | 134 | 8 (23%) | 11 (32%) | 88 |
| K20 (A2) | 8 | 3 | 23 | 34 | 133 | 8 (23%) | 14 (41%) | 66 |
| K21 (A2) | 8 | 3 | 23 | 45 | 189 | 10 (22%) | 18 (40%) | 103 |
| K22 (A2) | 8 | 3 | 23 | 45 | 184 | 10 (22%) | 18 (40%) | 83 |
| K23 (A2) | 8 | 3 | 23 | 45 | 189 | 10 (22%) | 18 (40%) | 76 |
| K24 (A2) | 8 | 3 | 23 | 49 | 213 | 10 (20%) | 19 (38%) | 56 |

### 1.5 Từ vựng

| Từ vựng | A1 | A2 |
| --- | --- | --- |
| Từ | 1208 | 1144 |
| Có IPA | 841 | 791 |
| Danh từ | 593 | 602 |
| Có ảnh (lô đã có) | 260 | 0 |
| Danh từ chưa có ảnh (kể cả trừu tượng) | 333 | 602 |

### 1.6 Trên web (bản sao database thật, `app:soat-cap`, run 50937387381)

| | A1 | A2 |
| --- | --- | --- |
| Thẻ từ (kể cả mẫu đi với giới từ) | 1.217 | 1.168 |
| Có nghĩa Anh, có ví dụ, ví dụ có tiếng Anh | đủ | đủ |
| Có nghĩa Việt, ví dụ có tiếng Việt | 0 | 0 |
| Danh từ, đã có ảnh | 619, 260 | 604, 0 |
| Chương, phần, khối | 12, 96, 276 | 12, 97, 276 |
| Bộ (mỗi khối một bộ), câu | 120, 1.524 | 120, 1.923 |
| Khối trống, bộ hết câu | 0 | 0 |

Khớp dữ liệu gốc; không có nội dung nào rơi khi nhập. Số thẻ hơn số từ ở 1.5 là 9 (A1) và 24 (A2) mẫu đi với giới từ của gói `cum-tu`: chặng 3 dịch cả các thẻ này.

## Phần 2. Soát bằng đọc (22/12/2026, người dùng đã duyệt cả loạt)

Đã đọc đủ 24 chương K01 đến K24: hội thoại, bài giảng, bài tập, đáp án, bài đọc, lời thoại nghe, bài mẫu. Bản sửa nằm ở `database/data/lernweb-sua.json`. Ghi chú gốc ở `tools/lernweb/soat/doc.txt`; bảng dưới dựng bằng `python3 -I tools/lernweb/soat/bao_cao.py <raw_v7> docs/bao-cao-a1-a2.md` (script kiểm mã và đoạn cũ có thật).

### 2.1 Kết luận

- **Nội dung dùng được.** Thứ tự chương hợp lý, chủ đề đúng A1, A2, mỗi chương đủ dạng bài, không có nội dung không phù hợp. Không cần xoá bài nào; không cần chuyển chỗ bài nào.
- **150 mục cần xem** (A1 74, A2 76): sửa 145, ẩn 2 (5 câu), giữ nhưng lưu ý 3. Tổng cả khoá là 3.447 câu.
- Lỗi cần sửa trước là nhóm "Đáp án hoặc bài giảng sai" và nhóm "Thiếu đáp án đúng khác", vì người mới học sẽ tin theo máy. Với nhóm thiếu đáp án: câu điền, câu xếp và trắc nghiệm bị chấm sai; câu viết lại thì rơi về tự chấm.

| Nhóm | Số mục |
|---|---|
| Đáp án hoặc bài giảng sai | 14 |
| Thiếu đáp án đúng khác | 71 |
| Đề hỏng, lộ đáp án hoặc lặp một đáp án | 15 |
| Lời dặn không khớp câu hỏi | 9 |
| Vượt cấp | 10 |
| Nhân vật mâu thuẫn giữa các chương | 10 |
| Câu gượng hoặc cần xem lại | 18 |

Sáu câu có đáp án sai hoặc đề hỏng: `K05.S07.B00.T2.01`, `K15.S07.B00.T2.02`, `K15.S07.B00.T3.04`, `K16.S07.B00.T4.02`, `K17.S02.B04.Ü12.05`, `K20.S03.B04.Ü19.04`. Ba chỗ ghi sai trọng âm: `K16.S04`, `K19.S04`, `K20.S04`.

### 2.2 Bốn việc sửa theo quy tắc chung (không liệt kê từng mã)

| Quy tắc | Phạm vi | Đề xuất |
|---|---|---|
| Đề bài hiện chữ "Model answer." | 93 câu viết | Bỏ chữ này, chỉ hiện lời dặn; bài mẫu giữ nguyên |
| Câu tự kiểm chép nguyên từ bài tập của chương | 45 câu | Giữ: tự kiểm là lúc ôn lại, lặp là có ích |
| Từ trùng trong cùng cấp | 23 từ, 10 từ trùng cả nghĩa | Gộp 10 từ trùng cả nghĩa ở chặng 3, lúc dịch |
| Đề và gợi ý còn chữ tiếng Anh | hơn 182 câu | Dịch ở chặng 4, không sửa bây giờ |

### 2.3 Năm lỗi hay gặp nhất

1. Chỉ nhận một đáp án trong khi tiếng Đức có hai cách nói đúng (trật tự khác, từ đồng nghĩa).
2. "Sie ___" không rõ là cô ấy, họ hay Ngài.
3. Lời dặn liệt kê từ để chọn nhưng thiếu dạng cần dùng (im, ins, zum, solltet).
4. Hồ sơ nhân vật đổi giữa các chương: Kofi 31 rồi 19 tuổi, Mateus đổi nghề, Jana là y tá rồi thành sinh viên.
5. Bài mẫu dùng ngữ pháp chưa học (đuôi tính từ tặng cách ở A1, `zu` với nguyên mẫu).

### 2.4 Mức hoàn chỉnh từng chương

Cả 24 chương đủ phần để học trọn. Điểm riêng:

- K05, K15, K16, K17, K20: sửa đáp án sai trước khi cho người học dùng.
- K02: một bài hỏi "nghe số" mà không có âm thanh, chỉ cần đổi lời dặn.
- K08, K22: trùng chủ đề đường đi và tàu xe, nhưng K22 nâng lên A2, nên giữ cả hai.
- K12, K18, K24: chương ôn cuối chặng, dài hơn các chương khác.
- K24: có thêm 20 câu ngữ pháp B1 (`Ü32` đến `Ü35`). Đề xuất giữ và ghi rõ "Làm thêm (B1), có thể bỏ qua"; `Ü31` (hỏi tên các thì của B1) thì ẩn.

### 2.5 Danh sách từng chương

Ký hiệu ở cột Đề xuất: `q=` đề mới, `a=` đáp án mới, `a+=` nhận thêm đáp án, `o.a=` đổi lựa chọn a, `cũ => mới` sửa một đoạn. Mục chỉ ghi mã bộ (vd `K10.S02.B04.Ü10`) là sửa cả bộ.

<!-- bang-chuong -->

#### K01 (9 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K01.S01.B04.Ü1.06` | sửa | Câu gượng hoặc cần xem lại | "einen Freund verlassen" nghĩa là bỏ, chia tay người yêu; ở đây muốn nói tạm biệt bạn | q=Sie gehen nach Hause. Ihr Freund bleibt da (informal). Sie sagen: |
| `K01.S01.B04.Ü5.02` | sửa | Nhân vật mâu thuẫn giữa các chương | bài mẫu ghi Sofia Costa, trùng tên nhân vật Sofia (Ý) nhưng quê khác (Bồ Đào Nha): gây lẫn | a=Ich heiße Ana Costa. |
| `K01.S03.B04.Ü12.04` | sửa | Thiếu đáp án đúng khác | đáp án có chữ trong ngoặc, gõ đúng vẫn bị coi là lệch | a=kah – öh – ell – enn; a+=kah – oh-Umlaut – ell – enn |
| `K01.S03.B04.Ü14.02` | sửa | Câu gượng hoặc cần xem lại | như trên | a=Ana |
| `K01.S03.B04.Ü14.05` | sửa | Câu gượng hoặc cần xem lại | như trên | a=ana.costa@example.org |
| `K01.S04.B00.Ü16` | sửa | Lời dặn không khớp câu hỏi | lời dặn hỏi cách đọc "ch" nhưng câu 3 hỏi tsch, câu 4 hỏi sp | prompt=Wie spricht man das? — How do you pronounce it? |
| `K01.S06.B04.S4.01` | sửa | Câu gượng hoặc cần xem lại | như trên | a=Ich heiße Ana Costa. |
| `K01.S07.B00.T1.06` | sửa | Thiếu đáp án đúng khác | "Sie ___ Italienisch" có thể là cô ấy, họ hay Ngài: sprechen cũng đúng mà bị chấm sai | q=Sofia ___ Italienisch. (sprechen) |
| `K01.S07.B00.T3.02` | sửa | Thiếu đáp án đúng khác | "In Leipzig wohne ich" cũng đúng | a+=In Leipzig wohne ich. |

#### K02 (7 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K02.S01.B04.Ü2` | sửa | Lời dặn không khớp câu hỏi | lời dặn "Welche Zahl hören Sie?" nhưng không có âm thanh | prompt=Welche Zahl ist das? — Which number is it? |
| `K02.S03.B04.Ü12` | sửa | Lời dặn không khớp câu hỏi | đáp án câu 3 là "im" mà lời dặn chỉ cho als, bei, in | prompt=Ergänzen Sie *als, bei, in* oder *im*. — Complete with *als*, *bei*, *in* or *im*. |
| `K02.S03.B04.Ü12.02` | sửa | Thiếu đáp án đúng khác | "in einer Firma" cũng đúng | a+=in |
| `K02.S03.B04.Ü12.05` | sửa | Thiếu đáp án đúng khác | "an einer Schule" cũng đúng | a+=an |
| `K02.S06.B04.S5.01` | sửa | Nhân vật mâu thuẫn giữa các chương | Sofia Costa trùng tên nhân vật | a=Ich heiße Ana Costa und bin 24 Jahre alt. Ich komme aus Portugal und wohne jetzt in Bonn. |
| `K02.S06.B04.S5.03` | sửa | Vượt cấp | "einen älteren Bruder" vượt cấp (đuôi tính từ học ở A2) | a=Ich bin ledig und habe einen Bruder. |
| `K02.S07.B00.T3.02` | sửa | Thiếu đáp án đúng khác | "In Bologna wohnen meine Eltern" cũng đúng | a+=In Bologna wohnen meine Eltern. |

#### K03 (3 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K03.S03.B04.Ü15.02` | ẩn | Đề hỏng, lộ đáp án hoặc lặp một đáp án | không phải câu hỏi: chỉ là dòng gợi ý cho câu trước |  |
| `K03.S07.B00.T1.06` | sửa | Câu gượng hoặc cần xem lại | không nói phải viết bằng chữ | q=Der Rucksack kostet ___. (24,50 €, in Worten) |
| `K03.S07.B00.T4.01` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | đề tự lộ đáp án ("Der Artikel von die Handtasche ist der") | q=*Handtasche* hat den Artikel *der*. |

#### K04 (9 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K04.S01.B04.Ü4.01` | sửa | Thiếu đáp án đúng khác | "ein Liter Wasser" cũng đúng | q=___ Wasser (0,5 l) |
| `K04.S01.B04.Ü4.04` | sửa | Thiếu đáp án đúng khác | "eine Flasche Milch" cũng đúng | q=___ Milch (1,0 l) |
| `K04.S01.B04.Ü4.05` | sửa | Thiếu đáp án đúng khác | "ein Kilo Tomaten" cũng đúng | q=___ Tomaten (2 × 400 g) |
| `K04.S01.B04.Ü5.01` | sửa | Thiếu đáp án đúng khác | thiếu cách viết đúng khác | a+=einhundertfünfundzwanzig |
| `K04.S01.B04.Ü5.03` | sửa | Thiếu đáp án đúng khác | thiếu cách viết đúng khác | a+=eintausend |
| `K04.S02.B04.Ü12.01` | sửa | Câu gượng hoặc cần xem lại | câu đúng nghe không tự nhiên ("gern den Kuchen") | o.c=Ich esse gern Kuchen. |
| `K04.S02.B04.Ü8.05` | sửa | Thiếu đáp án đúng khác | "Sie" có thể là số nhiều: essen cũng đúng | q=Sofia ___ viel Obst. (essen) |
| `K04.S03.B04.Ü13` | sửa | Câu gượng hoặc cần xem lại | giá 3,50 € mà khách đưa 12 €, lại nói "hier sind" như trả đủ | o.a=Danke, hier sind 3,50 Euro. |
| `K04.S04.B00.Ü17.05` | sửa | Thiếu đáp án đúng khác | gõ ä thường bị chấm sai | a+=ä |

#### K05 (3 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K05.S02.B04.Ü8.05` | sửa | Thiếu đáp án đúng khác | "Sie" có thể là số nhiều: sehen cũng đúng | q=Yuki ___ abends fern. (fernsehen) |
| `K05.S06.B03.S3.01` | sửa | Vượt cấp | bài mẫu dùng "fange ich an zu arbeiten" (zu + nguyên mẫu, chưa học) | a=Ich stehe um sechs Uhr auf und frühstücke. Um acht Uhr beginnt meine Arbeit. Um zwölf Uhr esse ich zu Mittag. Am Nachmittag lerne ich Deutsch. Abends koche ich oft. Um elf Uhr gehe ich ins Bett. |
| `K05.S07.B00.T2.01` | sửa | Đáp án hoặc bài giảng sai | ĐÁP ÁN SAI: 7:30 là "halb acht", bài ghi đáp án là "halb sieben" | a=a |

#### K06 (6 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K06.S01.B04.Ü4.03` | sửa | Thiếu đáp án đúng khác | "Sie" có thể là số nhiều: machen cũng đúng | q=Linh ___ Sport im Park. |
| `K06.S01.B04.Ü5.05` | sửa | Thiếu đáp án đúng khác | thiếu đáp án đúng khác | a+=Wir können nicht am Samstag kommen. |
| `K06.S02.B04.Ü10.03` | sửa | Thiếu đáp án đúng khác | thiếu cách nói gọn, tự nhiên hơn | a+=Wir gehen ins Kino oder in den Park. |
| `K06.S03.B04.Ü16.02` | sửa | Thiếu đáp án đúng khác | thiếu đáp án đúng khác | a+=Kann ich hier sitzen? |
| `K06.S03.B04.Ü16.04` | sửa | Thiếu đáp án đúng khác | thiếu đáp án đúng khác | a+=Kann ich Fotos machen? |
| `K06.S07.B00.T3.03` | sửa | Thiếu đáp án đúng khác | thiếu đáp án đúng khác | a+=Kann ich hier sitzen? |

#### K07 (10 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K07.S01.B04.Ü2.01` | sửa | Thiếu đáp án đúng khác | lời dặn cho cả keinen, nên keinen cũng đúng | a+=keinen |
| `K07.S01.B04.Ü2.02` | sửa | Thiếu đáp án đúng khác | như trên | a+=keine |
| `K07.S01.B04.Ü2.05` | sửa | Thiếu đáp án đúng khác | như trên | a+=kein |
| `K07.S01.B04.Ü2.06` | sửa | Thiếu đáp án đúng khác | như trên | a+=keine |
| `K07.S01.B04.Ü4.01` | sửa | Thiếu đáp án đúng khác | "sehr teuer" cũng hợp lý | q=Die Wohnung kostet 1.500 Euro. Das kann ich nicht bezahlen. Sie ist ___ teuer. |
| `K07.S01.B04.Ü4.05` | sửa | Thiếu đáp án đúng khác | "sehr laut" cũng đúng | a+=sehr |
| `K07.S01.B04.Ü5.02` | sửa | Câu gượng hoặc cần xem lại | đề "2. Stock" không cho biết phải viết cả "im" | q=im 2. Stock |
| `K07.S01.B04.Ü5.03` | sửa | Câu gượng hoặc cần xem lại | như trên | q=im 3. Stock |
| `K07.S01.B04.Ü5.04` | sửa | Câu gượng hoặc cần xem lại | như trên | q=im 1. Stock |
| `K07.S07.B00.T1.01` | sửa | Thiếu đáp án đúng khác | như trên | a+=keinen |

#### K08 (6 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K08.S01.B04.Ü5.01` | sửa | Thiếu đáp án đúng khác | trật tự khác cũng đúng | a+=Die Bank ist dem Bahnhof gegenüber. |
| `K08.S01.B04.Ü5.02` | sửa | Thiếu đáp án đúng khác | trật tự khác cũng đúng | a+=Es gibt hier eine Apotheke in der Nähe. |
| `K08.S02.B04.Ü11` | sửa | Lời dặn không khớp câu hỏi | lời dặn ghi 1–5 nhưng chỉ có bốn bước | prompt: đổi (1–5) thành (1–4), đánh lại chữ a, b, c, d (đang nhảy qua c) |
| `K08.S02.B04.Ü9` | sửa | Lời dặn không khớp câu hỏi | đáp án câu 6 là "ins" mà lời dặn chỉ cho "in" | prompt=Ergänzen Sie *zum, zur, nach, ins, aus* oder *mit*. — Complete with the right preposition. |
| `K08.S07.B00.T1.06` | sửa | Thiếu đáp án đúng khác | thiếu đáp án đúng khác | a+=gegenüber vom |
| `K08.S07.B00.T2.04` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | câu hỏi vô nghĩa: hỏi câu tiếng Đức "bằng tiếng Đức là gì", đáp án chép lại đề | q=Sie möchten wissen: 20 Minuten oder zwei Stunden? Was fragen Sie? |

#### K09 (3 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K09.S02.B04.Ü13.01` | sửa | Câu gượng hoặc cần xem lại | bài mẫu dùng "am billigsten" khi chỉ có hai món | a=Die Jacke ist billiger als der Mantel. Der Mantel ist teurer als die Jacke. Die Jacke ist nicht so teuer wie der Mantel. |
| `K09.S03.B04.Ü14.05` | sửa | Câu gượng hoặc cần xem lại | câu gượng ("Er schläft nicht gegen 12 Uhr") | q=Er kommt ___ 12 Uhr. (around 12) |
| `K09.S07.B00.T3.03` | sửa | Thiếu đáp án đúng khác | đề không nói phải dùng "mein" | a+=Der Bruder ist älter als die Schwester. |

#### K10 (8 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K10.S01.B04.Ü3.03` | sửa | Thiếu đáp án đúng khác | thiếu đáp án đúng khác | a+=Die Zähne tun mir weh. |
| `K10.S02.B03` | sửa | Đáp án hoặc bài giảng sai | ghi sollen là động từ khuyết thiếu "thứ tư", thật ra là thứ năm (sau können, wollen, müssen, dürfen); lặp lại ở S00 | fourth => fifth |
| `K10.S02.B04.Ü10` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | bốn câu cùng một đáp án "seit", lời dặn lại đòi điền đuôi | để sẵn "seit", bỏ trống đuôi: drei Tag___ (en) · ein___ Woche (er) · ein___ Monat (em) · ein___ Jahr (em) |
| `K10.S02.B04.Ü7.01` | sửa | Thiếu đáp án đúng khác | "Sie" có thể là "cô ấy": soll cũng đúng | a+=soll |
| `K10.S03.B04.Ü13.04` | sửa | Câu gượng hoặc cần xem lại | câu gượng ("nicht ohne Rezept kommen") | q=Das Medikament bekommen Sie nicht ___ Rezept. |
| `K10.S06.B02` | giữ, lưu ý | Câu gượng hoặc cần xem lại | cùng một phòng khám mà bài đọc và bài nghe ghi giờ chiều thứ Hai khác nhau |  |
| `K10.S07.B00.T1.02` | sửa | Thiếu đáp án đúng khác | "Sie" có thể là "cô ấy" | a+=soll |
| `K10.S07.B00.T2.03` | sửa | Vượt cấp | lựa chọn dùng mệnh đề quan hệ (học ở A2) | o.a=am Geburtstag; o.b=bei einer Krankheit; o.c=zum Abschied |

#### K11 (3 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K11.S01.B04.Ü2.05` | sửa | Thiếu đáp án đúng khác | gợi ý "cool" nên "kühl" cũng đúng | a+=kühl |
| `K11.S02.B04.Ü10.04` | sửa | Thiếu đáp án đúng khác | "Sie" có thể là số nhiều | a+=haben |
| `K11.S06.B03.S4.01` | sửa | Vượt cấp | "in einem kleinen Hotel": đuôi tính từ tặng cách chưa học | bỏ "kleinen" |

#### K12 (7 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K12.S01.B03` | sửa | Câu gượng hoặc cần xem lại | tiêu đề "werden with an infinitive" sai: ví dụ là danh từ nghề + werden | with an infinitive => with a job name |
| `K12.S01.B04.Ü2.02` | sửa | Thiếu đáp án đúng khác | "in einer Firma" cũng đúng | a+=in |
| `K12.S03.B04.Ü20.04` | sửa | Thiếu đáp án đúng khác | "mit meinen Eltern" cũng đúng | a+=mit |
| `K12.S03.B04.Ü22.01` | sửa | Nhân vật mâu thuẫn giữa các chương | bài mẫu ghi Linh 28 tuổi, làm y tá; các chương khác Linh 24 tuổi, đi học | đổi thành 24 Jahre alt và Studentin (hoặc dùng tên khác) |
| `K12.S03.B04.Ü23.01` | sửa | Nhân vật mâu thuẫn giữa các chương | "Amir Haddad" trùng hồ sơ của Omar Haddad | a=Ich heiße Omar Haddad. |
| `K12.S06.B00` | giữ, lưu ý | Câu gượng hoặc cần xem lại | lương 14 €/giờ sẽ thấp hơn mức tối thiểu từ 2027 | 14 Euro => 16 Euro (sửa cả S1.03) |
| `K12.S06.B03.S3` | sửa | Nhân vật mâu thuẫn giữa các chương | Mateus là Informatiker ở mọi chương khác, ở đây lại là Mechaniker; câu .06 đổi theo | Mechaniker => Informatiker |

#### K13 (4 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K13.S01.B04.Ü2.08` | sửa | Lời dặn không khớp câu hỏi | lời dặn hỏi Partizip II mà đáp án là "ist passiert" | q=Was ist ___? (passieren) ; a=passiert |
| `K13.S01.B04.Ü3.07` | sửa | Thiếu đáp án đúng khác | "Sie" có thể là số nhiều: sind cũng đúng | a+=sind |
| `K13.S01.B04.Ü6` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | năm câu cùng một đáp án "von" | để sẵn "von", bỏ trống đuôi tặng cách: von mein___ Bruder (em) · von d___ Wohnung (er) · von mein___ Schwester (er) · von d___ Nachbarn (en) · von unser___ Lehrerin (er) |
| `K13.S03.B04.Ü15` | sửa | Thiếu đáp án đúng khác | trúng số hợp cả "Wirklich?" lẫn "Das ist ja toll!" | thêm vào lời dặn: mỗi phản ứng dùng một lần |

#### K14 (10 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K14.S01.B03` | sửa | Đáp án hoặc bài giảng sai | ví dụ sai: "in den Zimmern" có thêm -n, lại nêu là không thêm | in den Zimmern => in den Betten |
| `K14.S02.B04.Ü13.02` | sửa | Thiếu đáp án đúng khác | trật tự khác cũng đúng | a+=Stell bitte den Karton hierhin. |
| `K14.S02.B04.Ü9.03` | sửa | Thiếu đáp án đúng khác | "dort" cũng đúng | a+=dort |
| `K14.S02.B04.Ü9.04` | sửa | Thiếu đáp án đúng khác | "dorthin" cũng đúng | a+=dorthin |
| `K14.S02.B04.Ü9.06` | sửa | Thiếu đáp án đúng khác | "dahin" cũng đúng | a+=dahin |
| `K14.S03.B04.Ü18.02` | sửa | Thiếu đáp án đúng khác | thiếu đáp án đúng khác | a+=Könnten Sie bitte die Musik leiser machen? |
| `K14.S03.B04.Ü18.03` | sửa | Thiếu đáp án đúng khác | thiếu đáp án đúng khác | a+=Könntest du mir bitte helfen? |
| `K14.S03.B04.Ü18.05` | sửa | Thiếu đáp án đúng khác | thiếu đáp án đúng khác | a+=Könnten Sie mich bitte anrufen? |
| `K14.S03.B04.Ü19` | sửa | Lời dặn không khớp câu hỏi | lời dặn chỉ cho mir, dir, ihm, ihr mà câu 5 cần "Uns" | thêm *uns* vào lời dặn |
| `K14.S07.B00.T1.03` | sửa | Thiếu đáp án đúng khác | "dorthin" cũng đúng | a+=dorthin |

#### K15 (10 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K15.S01.B04.Ü2.01` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | đáp án chép y từ trong ngoặc | q=Ich möchte zwei ___ Wasser. (Flasche) ; a=Flaschen |
| `K15.S01.B04.Ü2.06` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | đáp án chép y từ trong ngoặc | q=Kaufst du zwei ___ Nudeln? (Packung) ; a=Packungen |
| `K15.S02.B02` | sửa | Đáp án hoặc bài giảng sai | "sie" thay cho der Blumenstrauß phải là "ihn" | Ich stelle sie => Ich stelle ihn |
| `K15.S02.B04.Ü14.02` | sửa | Thiếu đáp án đúng khác | trật tự khác cũng đúng | a+=Man sagt „Guten Appetit" vor dem Essen. ; a+=Vor dem Essen sagt man „Guten Appetit". |
| `K15.S03.B04.Ü21.03` | sửa | Thiếu đáp án đúng khác | thiếu dạng đúng khác | a+=Misch den Teig. |
| `K15.S06.B04.S5.04` | sửa | Câu gượng hoặc cần xem lại | bài mẫu của Linh nói người Việt ăn bằng thìa và nĩa | Löffel und Gabel => Stäbchen |
| `K15.S07.B00.T1.01` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | đáp án chép y từ trong ngoặc | q=Ich hätte gern zwei ___ Tee. (Tasse) ; a=Tassen |
| `K15.S07.B00.T2.02` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | CÂU HỎI HỎNG: "Wie viel ... du Zucker?" không thành câu | q=Wie ___ Zucker nimmst du? |
| `K15.S07.B00.T3.02` | sửa | Thiếu đáp án đúng khác | thiếu dạng đúng khác | a+=Koche die Nudeln. |
| `K15.S07.B00.T3.04` | sửa | Đáp án hoặc bài giảng sai | ĐÁP ÁN SAI: Brötchen giống trung nên phải là "keins", bài ghi "keiner" | q=Es ist kein Brötchen mehr da. (mit *keins*) ; a=Es ist keins mehr da. |

#### K16 (6 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K16.S01.B03` | sửa | Đáp án hoặc bài giảng sai | "450-€-Basis", "12 €/Std." đã lỗi thời; giải thích sai: sau câu wenn, động từ chính đứng vị trí 2 (cả câu wenn là vị trí 1), không phải vị trí 1; S02.B03 lặp lại | 450-€-Basis => Minijob ; 12 €/Std. => 16 €/Std. ; (position 1) => (position 2) |
| `K16.S03.B04.Ü16` | sửa | Thiếu đáp án đúng khác | lời dặn chỉ cho solltest, könntest, würde mà đáp án câu 4, 5 là Sollen, solltet; câu 4 "Wollen" cũng đúng | thêm *sollen* vào lời dặn; .04 a+=Wollen |
| `K16.S04` | sửa | Đáp án hoặc bài giảng sai | PHÁT ÂM SAI: ghi trọng âm "BEwerbungsgespräch"; đúng là BeWERbungsgespräch (Ü22.02 cùng trang cũng ghi vậy) | BEwerbungsgespräch => beWERbungsgespräch |
| `K16.S06.B00` | sửa | Nhân vật mâu thuẫn giữa các chương | bài đọc ghi Kofi 19 tuổi; các chương khác Kofi 31 tuổi, có vợ con | 19-jährige => 31-jährige (cả ô từ mới) |
| `K16.S07.B00.T1.05` | sửa | Thiếu đáp án đúng khác | "Wollen" cũng đúng | a+=Wollen |
| `K16.S07.B00.T4.02` | sửa | Đáp án hoặc bài giảng sai | ĐÁP ÁN SAI theo ngữ pháp: động từ ở vị trí 2 | q=Bei „Wenn …, …" steht das Verb im Hauptsatz direkt nach dem Komma. |

#### K17 (3 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K17.S02.B04.Ü12.05` | sửa | Đáp án hoặc bài giảng sai | ĐÁP ÁN SAI: bác sĩ cho nghỉ đến thứ Sáu nên tuần sau Omar đi làm được, bài lại ghi "falsch" | q=Omar darf morgen wieder arbeiten. |
| `K17.S02.B04.Ü13.04` | sửa | Đáp án hoặc bài giảng sai | "Mir ist schlecht" nghĩa là buồn nôn, không cùng nghĩa với đề | a=Mir geht es schlecht. ; a+=Es geht mir schlecht. |
| `K17.S04` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | dòng đầu của bảng hỏng: hai ô không cùng một câu, còn sót ký hiệu | bỏ dòng "Hast du erlebt? / Er hat erlebt" |

#### K18 (4 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K18.S02.B04.Ü10.03` | sửa | Thiếu đáp án đúng khác | lựa chọn "weil" cũng đúng | o.c=obwohl |
| `K18.S03.B04.Ü21.04` | sửa | Câu gượng hoặc cần xem lại | hội thoại không nói mỗi người làm một kế hoạch | q=Jana möchte einen Plan machen. |
| `K18.S06.B02` | sửa | Nhân vật mâu thuẫn giữa các chương | Jana là y tá (K13) mà ở đây học đại học Sinh học; người là sinh viên là Yuki | câu "Ich studiere Biologie" chuyển cho Yuki nói; S2.03 q=Was macht Yuki? |
| `K18.S07.B00.T2.03` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | câu và lựa chọn tối nghĩa ("Dass" steht als Wort mit Verb am Ende) | q=Im *dass*-Satz steht das Verb … ; o.a=am Ende ; o.b=am Anfang ; o.c=auf Position 2 |

#### K19 (7 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K19.S01.B04.Ü5.02` | sửa | Thiếu đáp án đúng khác | lựa chọn a "Er zeigt das Buch dem Kind" vẫn là câu đúng ngữ pháp | o.a=Er zeigt das Kind dem Buch. |
| `K19.S01.B04.Ü7.05` | sửa | Câu gượng hoặc cần xem lại | hội thoại không nói rõ ngày nướng bánh | q=Omar backt den Kuchen für Jana. |
| `K19.S02.B04.Ü10` | sửa | Lời dặn không khớp câu hỏi | lời dặn cho "zu, für" mà đáp án là zum, zur | thêm *zum, zur* vào lời dặn |
| `K19.S03.B04.Ü17.04` | sửa | Lời dặn không khớp câu hỏi | lời dặn hỏi đuôi tính từ mà chỗ trống lại ở danh từ "Oster___" | q=Froh___ Ostern! ; a=e |
| `K19.S04` | sửa | Đáp án hoặc bài giảng sai | PHÁT ÂM SAI: ghi trọng âm "GEschenk"; đúng là GeSCHENK (Ü23.05 cùng trang cũng ghi vậy) | GEschenk => ARbeit |
| `K19.S06.B00.S1.03` | sửa | Nhân vật mâu thuẫn giữa các chương | Jana là y tá, không ở đại học | bài đọc: in der Uni => im Krankenhaus ; o.a=im Krankenhaus |
| `K19.S07.B00.T1.02` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | đề viết sẵn cả hai đáp án trong ngoặc | q=Gibst du Jana den Schal? — Ja, ich gebe ___ ihr. ; a=ihn |

#### K20 (9 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K20.S02.B04.Ü9.02` | sửa | Thiếu đáp án đúng khác | đề không có "bitte" | a+=Könnten Sie das wiederholen? |
| `K20.S02.B04.Ü9.03` | sửa | Thiếu đáp án đúng khác | thiếu đáp án đúng khác | a+=Könntest du bitte die Tür zumachen? |
| `K20.S03.B03` | sửa | Đáp án hoặc bài giảng sai | giải thích sai như K16: sau câu obwohl, động từ chính ở vị trí 2 | in position 1 => in position 2 |
| `K20.S03.B04.Ü17` | sửa | Thiếu đáp án đúng khác | nối bằng dấu phẩy cũng đúng (bài giảng có dạy) | thêm bản "Es regnet, trotzdem gehen wir spazieren." cho cả bốn câu |
| `K20.S03.B04.Ü18` | sửa | Thiếu đáp án đúng khác | đề không nói mệnh đề nào đứng trước, cả hai trật tự đều đúng | thêm trật tự còn lại cho cả bốn câu |
| `K20.S03.B04.Ü19.04` | sửa | Đáp án hoặc bài giảng sai | ĐÁP ÁN SAI: "weil" không đi với trật tự "ich habe viel gearbeitet" | q=Ich bin müde, … ich viel gearbeitet habe. |
| `K20.S04` | sửa | Đáp án hoặc bài giảng sai | PHÁT ÂM SAI: ghi trọng âm "OBwohl"; đúng là obWOHL | OBwohl => obWOHL |
| `K20.S06.B00.S1.05` | sửa | Vượt cấp | "Wer braucht sich … nicht anzumelden?" (brauchen + zu) vượt cấp | q=Wer muss sich für die Fahrradtour anmelden? ; o.a=Kinder ; o.b=Erwachsene ; o.c=niemand |
| `K20.S07.B00.T3.03` | sửa | Thiếu đáp án đúng khác | cả hai trật tự đều đúng | a+=Obwohl er krank ist, geht er zur Arbeit. |

#### K21 (9 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K21.S01.B04.Ü3` | giữ, lưu ý | Câu gượng hoặc cần xem lại | sáu câu cùng đáp án "en"; đúng quy tắc của tặng cách nên giữ |  |
| `K21.S02.B04.Ü13.01` | sửa | Thiếu đáp án đúng khác | "neuste" cũng đúng | a+=neuste |
| `K21.S02.B04.Ü15.01` | sửa | Thiếu đáp án đúng khác | "neuste" cũng đúng | a+=Das ist das neuste Modell. |
| `K21.S03.B04.Ü26.01` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | đề nói sẵn đáp án ("zurückgeben") | q=Das Hemd gefällt Ihnen zu Hause nicht mehr. Was sagen Sie im Geschäft? |
| `K21.S03.B04.Ü28.03` | sửa | Thiếu đáp án đúng khác | đề không có "die" | a+=Ich lese Nachrichten in der Zeitung. |
| `K21.S03.B04.Ü28.04` | sửa | Thiếu đáp án đúng khác | trật tự khác cũng đúng | a+=Ich schaue im Internet Videos an. |
| `K21.S03.B04.Ü29.01` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | đáp án chép y từ trong ngoặc | q=Er hat auf den Link ___. (klicken) ; a=geklickt |
| `K21.S03.B04.Ü29.02` | sửa | Đề hỏng, lộ đáp án hoặc lặp một đáp án | đáp án chép y từ trong ngoặc | q=Ich habe die App ___. (herunterladen) ; a=heruntergeladen |
| `K21.S07.B00.T2.05` | sửa | Câu gượng hoặc cần xem lại | hỏi trả hàng mà đáp án lại là đổi hàng (umtauschen) | o.c=Ich möchte das zurückgeben. |

#### K22 (1 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K22.S07.B00.T1.03` | sửa | Thiếu đáp án đúng khác | "Darum" cũng đúng (bài giảng có dạy) | a+=Darum |

#### K23 (3 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K23.S01.B04.Ü9.01` | sửa | Thiếu đáp án đúng khác | thiếu cách đọc đúng khác | a+=Eintausendzweihundertfünfzig Euro fünfzig. |
| `K23.S02.B04.Ü14.03` | sửa | Thiếu đáp án đúng khác | trật tự khác cũng đúng | a+=Pakete werden hier angenommen. |
| `K23.S07.B00.T3.04` | sửa | Thiếu đáp án đúng khác | thiếu cách đọc đúng khác | a+=Eintausendzweihundertfünfzig Euro fünfzig. |

#### K24 (10 mục)

| Mã | Loại | Nhóm | Lý do | Đề xuất |
|---|---|---|---|---|
| `K24.S02.B02` | sửa | Nhân vật mâu thuẫn giữa các chương | Kofi nói "mười năm nữa tôi 29 tuổi"; theo A1 Kofi 31 tuổi | 29 => 41 (hội thoại, bài giảng S02.B03, câu Ü19.04) |
| `K24.S03.B04.Ü23.08` | sửa | Thiếu đáp án đúng khác | "Darum" cũng đúng | a+=Darum |
| `K24.S03.B04.Ü27.04` | sửa | Thiếu đáp án đúng khác | "Sie" có thể là số nhiều | a+=gingen |
| `K24.S03.B04.Ü27.06` | sửa | Thiếu đáp án đúng khác | "Sie" có thể là số nhiều | a+=lernten |
| `K24.S03.B04.Ü31` | ẩn | Vượt cấp | hỏi tên thì của B1 (Futur, Plusquamperfekt) mà A2 không dạy; câu .04 trùng Ü39.04 |  |
| `K24.S03.B04.Ü32` | sửa | Vượt cấp | ngữ pháp B1 (Genitiv), sách ghi là phần mở rộng nhưng web không báo | thêm vào lời dặn: "Làm thêm (B1), có thể bỏ qua" |
| `K24.S03.B04.Ü33` | sửa | Vượt cấp | ngữ pháp B1 (während, bevor, nachdem) | như Ü32 |
| `K24.S03.B04.Ü34` | sửa | Vượt cấp | ngữ pháp B1 (um … zu) | như Ü32 |
| `K24.S03.B04.Ü35` | sửa | Vượt cấp | ngữ pháp B1 (um … zu) | như Ü32 |
| `K24.S06.B02` | sửa | Nhân vật mâu thuẫn giữa các chương | Jana ở chung với Linh (K13) mà lại nói bạn cùng nhà là nam và sắp dọn đi | weil mein Mitbewohner auszieht => weil ich näher an der Arbeit wohnen möchte |
